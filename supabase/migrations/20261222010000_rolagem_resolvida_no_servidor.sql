-- A rolagem do jogador é resolvida pelo servidor, sem a tela do mestre: a rolagem entra já com o veredito, e o dano de
-- todos os impactos é aplicado na MESMA transação. Se um alvo mudou no meio, nada fica (nem a rolagem) e o servidor refaz.
--
-- O miolo de `apply_combat_changes` e de `note_combat_result` sai para funções sem a conferência de papel, que só estas
-- chamam. `p_by` é quem o aviso do Realtime aponta como autor: nulo no automático, porque a Iniciativa ignora o eco do
-- próprio usuário e o mestre também rola por personagem.

create function public.combat_apply_core(p_mesa text, p_user uuid, p_key text, p_map text, p_changes jsonb, p_by uuid)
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
                where x->>'id' = c->>'id' and x->>'kind' = 'npc';
            if i is null or jsonb_typeof(c->'before') is distinct from 'object' or jsonb_typeof(c->'after') is distinct from 'object'
                then return '{"status":"invalid"}'; end if;
            for f in select jsonb_object_keys(c->'after') loop
                if public.combat_npc_path(f) is null or not (c->'before') ? f then return '{"status":"invalid"}'; end if;
                if coalesce((next_state->'combatants'->i) #> public.combat_npc_path(f), 'null') is distinct from c->'before'->f then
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


create or replace function public.apply_combat_changes(p_mesa text, p_user uuid, p_key text, p_map text, p_changes jsonb)
returns jsonb language plpgsql set search_path = '' as $$
begin
    if not exists (select 1 from public.mesa_members where mesa = p_mesa and user_id = p_user and role = 'gm')
        then return '{"status":"forbidden"}'; end if;
    return public.combat_apply_core(p_mesa, p_user, p_key, p_map, p_changes, p_user);
end
$$;

create function public.combat_note_core(p_mesa text, p_key text, p_targets jsonb)
returns boolean language plpgsql set search_path = '' as $$
declare
    roll text := split_part(p_key, '.', 1);
    a public.combat_actions%rowtype;
    combatants jsonb;
    list jsonb := '[]'::jsonb;
    t jsonb;
    name text;
begin
    if p_key !~ '^[a-z0-9.-]{1,80}$' or jsonb_typeof(p_targets) is distinct from 'array'
        or jsonb_array_length(p_targets) not between 1 and 80 then return false; end if;
    select * into a from public.combat_actions where mesa = p_mesa and roll_id = roll for update;
    if not found then return false; end if;
    select state->'combatants' into combatants from public.encounters where mesa = p_mesa and map_key = a.map_key;
    for t in select * from jsonb_array_elements(p_targets) loop
        if jsonb_typeof(t->'damage') is distinct from 'number' or (t->>'damage')::numeric not between 0 and 99999
            or (t ? 'healed' and (jsonb_typeof(t->'healed') <> 'number' or (t->>'healed')::numeric not between 0 and 99999))
            or (t ? 'degree' and t->>'degree' not in ('critFail', 'fail', 'success', 'critSuccess')) then return false; end if;
        select left(x->>'name', 120) into name from jsonb_array_elements(combatants) x where x->>'id' = t->>'id';
        if name is null or not exists (select 1 from public.combat_targets c where c.mesa = p_mesa and c.roll_id = roll
            and c.target_id = t->>'id') then return false; end if;
        list := list || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('name', name, 'degree', t->>'degree',
            'damage', floor((t->>'damage')::numeric)::integer, 'healed', floor((t->>'healed')::numeric)::integer)));
    end loop;
    update public.combat_actions set result = jsonb_set(coalesce(result, '{}'::jsonb), '{public}',
        coalesce(result->'public', '{}'::jsonb) || jsonb_build_object(p_key, list))
        where mesa = p_mesa and roll_id = roll;
    return true;
end
$$;

create or replace function public.note_combat_result(p_mesa text, p_user uuid, p_key text, p_targets jsonb)
returns boolean language plpgsql set search_path = '' as $$
begin
    if not exists (select 1 from public.mesa_members where mesa = p_mesa and user_id = p_user and role = 'gm') then return false; end if;
    return public.combat_note_core(p_mesa, p_key, p_targets);
end
$$;

-- `p_impacts` = [{ "key", "changes", "targets" }], na ordem. Quem pode rolar por este personagem o servidor já conferiu;
-- aqui, só que é membro da mesa. Chave de outra rolagem não passa.
create function public.add_combat_roll(p_mesa text, p_user uuid, p_roll jsonb, p_map text, p_impacts jsonb)
returns jsonb language plpgsql set search_path = '' as $$
declare
    x jsonb;
    r jsonb;
    v_seq bigint;
    v_id text := p_roll->>'id';
begin
    if not exists (select 1 from public.mesa_members where mesa = p_mesa and user_id = p_user) then return '{"status":"forbidden"}'; end if;
    if jsonb_typeof(p_impacts) is distinct from 'array' or jsonb_array_length(p_impacts) not between 1 and 80
        or exists (select 1 from jsonb_array_elements(p_impacts) i where split_part(coalesce(i->>'key', ''), '.', 1) <> v_id)
        then return '{"status":"invalid"}'; end if;
    begin
        insert into public.rolls(id, mesa, at, author, roll, slug)
            values (v_id, p_mesa, (p_roll->>'at')::bigint, p_user, p_roll, p_roll->>'slug') returning seq into v_seq;
        if not exists (select 1 from public.combat_actions where mesa = p_mesa and roll_id = v_id) then
            raise exception using errcode = 'CA001', message = 'conflict';
        end if;
        for x in select * from jsonb_array_elements(p_impacts) loop
            if jsonb_array_length(x->'changes') > 0 then
                r := public.combat_apply_core(p_mesa, p_user, x->>'key', p_map, x->'changes', null);
                if r->>'status' <> 'applied' then
                    raise exception using errcode = 'CA001', message = case when r->>'status' = 'conflict' then 'conflict' else 'invalid' end;
                end if;
            end if;
            if not public.combat_note_core(p_mesa, x->>'key', x->'targets') then
                raise exception using errcode = 'CA001', message = 'invalid';
            end if;
        end loop;
        -- Resolvida mesmo sem dano (errou, sucesso crítico): nada a conferir nem salvaguarda a pedir.
        update public.combat_actions set phase = 'applied' where mesa = p_mesa and roll_id = v_id and phase in ('captured', 'waiting');
    exception
        when sqlstate 'CA001' then return jsonb_build_object('status', sqlerrm);
        when unique_violation then return '{"status":"duplicate"}';
    end;
    return jsonb_build_object('status', 'applied', 'seq', v_seq);
end
$$;

revoke all on function public.combat_apply_core(text, uuid, text, text, jsonb, uuid), public.combat_note_core(text, text, jsonb),
    public.add_combat_roll(text, uuid, jsonb, text, jsonb) from public, anon, authenticated;
grant execute on function public.combat_apply_core(text, uuid, text, text, jsonb, uuid), public.combat_note_core(text, text, jsonb),
    public.add_combat_roll(text, uuid, jsonb, text, jsonb) to service_role;
