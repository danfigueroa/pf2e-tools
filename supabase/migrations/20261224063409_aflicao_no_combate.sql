-- Veneno na arma: a aflição de quem falhou na salvaguarda entra na mesma transação do Golpe, com desfazer. `afflictions` vale para
-- o monstro (no encontro) e para o personagem (na ficha), como `persistent`.
create or replace function public.combat_npc_path(p_field text) returns text[] language sql immutable set search_path = '' as $$
    select case p_field when 'current' then '{current}'::text[] when 'temp' then '{temp}'::text[]
        when 'shieldHp' then '{shield,hp}'::text[] when 'shieldRaised' then '{shield,raised}'::text[]
        when 'blockSpent' then '{blockSpent}'::text[] when 'persistent' then '{persistent}'::text[]
        when 'conditions' then '{conditions}'::text[] when 'durations' then '{durations}'::text[]
        when 'timers' then '{timers}'::text[]
        when 'afflictions' then '{afflictions}'::text[] end
$$;

create or replace function public.combat_apply_core(p_mesa text, p_user uuid, p_key text, p_map text, p_changes jsonb, p_by uuid)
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
                where x->>'id' = c->>'id' and (x->>'kind' = 'npc' or (c->'after') - 'timers' - 'durations' = '{}'::jsonb);
            if i is null or jsonb_typeof(c->'before') is distinct from 'object' or jsonb_typeof(c->'after') is distinct from 'object'
                then return '{"status":"invalid"}'; end if;
            for f in select jsonb_object_keys(c->'after') loop
                if public.combat_npc_path(f) is null or not (c->'before') ? f then return '{"status":"invalid"}'; end if;
                cur := coalesce((next_state->'combatants'->i) #> public.combat_npc_path(f), 'null');
                if f in ('conditions', 'durations', 'timers') and jsonb_typeof(c->'after'->f) not in ('object', 'null') then return '{"status":"invalid"}'; end if;
                if f in ('persistent', 'afflictions') then
                    if jsonb_typeof(c->'after'->f) <> 'array' or jsonb_typeof(c->'before'->f) <> 'array' then return '{"status":"invalid"}'; end if;
                    cur := coalesce(nullif(cur, 'null'), '[]');
                end if;
                if cur is distinct from c->'before'->f then
                    conflicts := conflicts || jsonb_build_array(c->>'id');
                    exit;
                end if;
                next_state := jsonb_set(next_state, array['combatants', i::text] || public.combat_npc_path(f), c->'after'->f);
            end loop;
        elsif c->>'kind' = 'pc' and c->>'field' in ('hp', 'shield', 'actions', 'persistent', 'conditions', 'uses', 'afflictions') and c->>'slug' ~ '^[a-z0-9-]{1,64}$'
            and c ? 'after' and jsonb_typeof(c->'after') = (case when c->>'field' in ('persistent', 'afflictions') then 'array' else 'object' end) then
            select data into cur from public.character_state where mesa = p_mesa and slug = c->>'slug' and field = c->>'field';
            if cur is distinct from (case when jsonb_typeof(c->'before') = 'null' then null else c->'before' end)
                then conflicts := conflicts || jsonb_build_array(c->>'slug'); end if;
        else
            return '{"status":"invalid"}';
        end if;
    end loop;
    if jsonb_array_length(conflicts) > 0 then return jsonb_build_object('status', 'conflict', 'targets', conflicts); end if;

    if next_state is distinct from e.state then
        update public.encounters set state = next_state, updated_at = greatest(now_ms, e.updated_at + 1), updated_by = p_by
            where mesa = p_mesa and map_key = p_map;
    end if;
    insert into public.character_state(mesa, slug, field, data, updated_at, updated_by)
        select p_mesa, x->>'slug', x->>'field', x->'after', now_ms, p_by
        from jsonb_array_elements(p_changes) x where x->>'kind' = 'pc'
        on conflict (mesa, slug, field) do update
            set data = excluded.data, updated_at = greatest(excluded.updated_at, public.character_state.updated_at + 1),
                updated_by = excluded.updated_by;
    insert into public.combat_applications(mesa, key, map_key, applied_by, changes) values (p_mesa, p_key, p_map, p_user, p_changes);
    return jsonb_build_object('status', 'applied',
        'encounter', (select updated_at from public.encounters where mesa = p_mesa and map_key = p_map),
        -- A versão de cada fatia gravada: o aparelho segue gravando sobre ela sem conflitar consigo mesmo.
        'fields', (select coalesce(jsonb_object_agg(s.slug || '/' || s.field, s.updated_at), '{}') from public.character_state s
            where s.mesa = p_mesa and (s.slug, s.field) in (select x->>'slug', x->>'field' from jsonb_array_elements(p_changes) x
                where x->>'kind' = 'pc')));
end
$$;
