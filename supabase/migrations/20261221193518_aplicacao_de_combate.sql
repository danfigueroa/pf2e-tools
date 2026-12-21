-- Aplicação de um resultado de combate numa transação só, com chave idempotente e desfazer compensatório.
-- O cliente manda o "antes" e o "depois" de cada alvo; o banco só grava se o "antes" ainda for o atual
-- (nada de sobrescrever cura ou dano de outro aparelho) e guarda tudo para o desfazer conferir o "depois".
-- Monstro: campos do combatente no encontro. Personagem: fatias hp, shield e actions de character_state.
create table public.combat_applications (
    mesa text not null references public.mesas(id) on delete cascade,
    -- `<rolagem>` ou `<rolagem>.<impacto>`; manual = id gerado pelo aparelho.
    key text not null check (key ~ '^[a-z0-9.-]{1,80}$'),
    map_key text not null,
    applied_by uuid references auth.users(id) on delete set null,
    applied_at timestamptz not null default now(),
    changes jsonb not null,
    undone_at timestamptz,
    undone_by uuid references auth.users(id) on delete set null,
    primary key (mesa, key)
);
alter table public.combat_applications enable row level security;
revoke all on public.combat_applications from public, anon, authenticated;
grant select, insert, update, delete on public.combat_applications to service_role;

-- Os campos do monstro que um resultado pode mudar, como chave → caminho no combatente.
create function public.combat_npc_path(p_field text) returns text[] language sql immutable set search_path = '' as $$
    select case p_field when 'current' then '{current}'::text[] when 'temp' then '{temp}'::text[]
        when 'shieldHp' then '{shield,hp}'::text[] when 'shieldRaised' then '{shield,raised}'::text[]
        when 'blockSpent' then '{blockSpent}'::text[] end
$$;

-- p_changes: [{ kind: 'npc', id, before: {current, temp, …}, after: {…} } | { kind: 'pc', slug, field, before, after }]
-- Resultado: { status: 'applied' | 'duplicate' | 'conflict' | 'forbidden' | 'invalid', … }.
create function public.apply_combat_changes(p_mesa text, p_user uuid, p_key text, p_map text, p_changes jsonb)
returns jsonb language plpgsql set search_path = '' as $$
declare
    e public.encounters%rowtype;
    c jsonb;
    i integer;
    f text;
    now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
    next_state jsonb;
    cur jsonb;
    conflicts jsonb := '[]'::jsonb;
begin
    if not exists (select 1 from public.mesa_members where mesa = p_mesa and user_id = p_user and role = 'gm')
        then return '{"status":"forbidden"}'; end if;
    if p_key !~ '^[a-z0-9.-]{1,80}$' or jsonb_typeof(p_changes) is distinct from 'array'
        or jsonb_array_length(p_changes) not between 1 and 80 then return '{"status":"invalid"}'; end if;
    -- A mesma chave serializa: o segundo toque espera o primeiro e recebe "duplicate".
    perform pg_advisory_xact_lock(hashtext('combat-apply:' || p_mesa || ':' || p_key));
    if exists (select 1 from public.combat_applications where mesa = p_mesa and key = p_key)
        then return jsonb_build_object('status', 'duplicate'); end if;

    -- Travas em ordem estável: o encontro, depois as fatias por slug e campo.
    select * into e from public.encounters where mesa = p_mesa and map_key = p_map for update;
    next_state := e.state;
    perform 1 from public.character_state s
        where s.mesa = p_mesa and (s.slug, s.field) in (select x->>'slug', x->>'field' from jsonb_array_elements(p_changes) x
            where x->>'kind' = 'pc') order by s.slug, s.field for update;

    for c in select * from jsonb_array_elements(p_changes) loop
        if c->>'kind' = 'npc' then
            if next_state is null then return '{"status":"invalid"}'; end if;
            i := null;
            select o - 1 into i from jsonb_array_elements(next_state->'combatants') with ordinality t(x, o)
                where x->>'id' = c->>'id' and x->>'kind' = 'npc';
            if i is null or jsonb_typeof(c->'before') is distinct from 'object' or jsonb_typeof(c->'after') is distinct from 'object'
                then return '{"status":"invalid"}'; end if;
            for f in select jsonb_object_keys(c->'after') loop
                if public.combat_npc_path(f) is null or not (c->'before') ? f then return '{"status":"invalid"}'; end if;
                if (next_state->'combatants'->i) #> public.combat_npc_path(f) is distinct from c->'before'->f then
                    conflicts := conflicts || jsonb_build_array(c->>'id');
                    exit;
                end if;
                next_state := jsonb_set(next_state, array['combatants', i::text] || public.combat_npc_path(f), c->'after'->f);
            end loop;
        elsif c->>'kind' = 'pc' and c->>'field' in ('hp', 'shield', 'actions') and c->>'slug' ~ '^[a-z0-9-]{1,64}$'
            and c ? 'after' and jsonb_typeof(c->'after') = 'object' then
            select data into cur from public.character_state where mesa = p_mesa and slug = c->>'slug' and field = c->>'field';
            if cur is distinct from (case when jsonb_typeof(c->'before') = 'null' then null else c->'before' end)
                then conflicts := conflicts || jsonb_build_array(c->>'slug'); end if;
        else
            return '{"status":"invalid"}';
        end if;
    end loop;
    if jsonb_array_length(conflicts) > 0 then return jsonb_build_object('status', 'conflict', 'targets', conflicts); end if;

    if next_state is distinct from e.state then
        update public.encounters set state = next_state, updated_at = greatest(now_ms, e.updated_at + 1), updated_by = p_user
            where mesa = p_mesa and map_key = p_map;
    end if;
    insert into public.character_state(mesa, slug, field, data, updated_at, updated_by)
        select p_mesa, x->>'slug', x->>'field', x->'after', now_ms, p_user
        from jsonb_array_elements(p_changes) x where x->>'kind' = 'pc'
        on conflict (mesa, slug, field) do update
            set data = excluded.data, updated_at = greatest(excluded.updated_at, public.character_state.updated_at + 1),
                updated_by = excluded.updated_by;
    insert into public.combat_applications(mesa, key, map_key, applied_by, changes) values (p_mesa, p_key, p_map, p_user, p_changes);
    return jsonb_build_object('status', 'applied',
        'encounter', (select updated_at from public.encounters where mesa = p_mesa and map_key = p_map));
end
$$;

-- Desfaz só se cada alvo ainda estiver exatamente no "depois"; senão lista quem mudou e não toca em nada.
create function public.undo_combat_changes(p_mesa text, p_user uuid, p_key text)
returns jsonb language plpgsql set search_path = '' as $$
declare
    a public.combat_applications%rowtype;
    inverse jsonb;
    result jsonb;
begin
    if not exists (select 1 from public.mesa_members where mesa = p_mesa and user_id = p_user and role = 'gm')
        then return '{"status":"forbidden"}'; end if;
    select * into a from public.combat_applications where mesa = p_mesa and key = p_key for update;
    if not found then return '{"status":"invalid"}'; end if;
    if a.undone_at is not null then return '{"status":"duplicate"}'; end if;
    select jsonb_agg(x || jsonb_build_object('before', x->'after', 'after', x->'before')) into inverse
        from jsonb_array_elements(a.changes) x;
    -- Reaplicar o inverso usa as mesmas conferências; a chave própria impede desfazer duas vezes.
    result := public.apply_combat_changes(p_mesa, p_user, left('undo.' || p_key, 80), a.map_key, inverse);
    if result->>'status' = 'applied' then
        update public.combat_applications set undone_at = now(), undone_by = p_user where mesa = p_mesa and key = p_key;
    end if;
    return result;
end
$$;
revoke all on function public.combat_npc_path(text), public.apply_combat_changes(text, uuid, text, text, jsonb),
    public.undo_combat_changes(text, uuid, text) from public, anon, authenticated;
grant execute on function public.combat_npc_path(text), public.apply_combat_changes(text, uuid, text, text, jsonb),
    public.undo_combat_changes(text, uuid, text) to service_role;
