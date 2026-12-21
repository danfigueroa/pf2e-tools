-- Cadeia (Chain Lightning) pede uma salvaguarda por vez; o defensor pode rerrolar uma vez antes de o dano ser aplicado
-- (Rewrite Fate e afins: vale o novo resultado); o resultado público ganha a cura e perde o que foi desfeito.

-- Dano de vários tipos também pede a salvaguarda ao jogador: o diálogo e o automático já repartem as parcelas.
create or replace function public.combat_save_notice() returns trigger language plpgsql set search_path = '' as $$
begin
    if new.defender_slug is null then return null; end if;
    if tg_op = 'INSERT' then
        update public.combat_actions a set phase = 'waiting'
        from public.rolls r where a.mesa = new.mesa and a.roll_id = new.roll_id and r.id = a.roll_id
            and a.phase = 'captured' and r.roll #>> '{damage,basic}' = 'true'
            and r.roll #>> '{targeting,save}' in ('fortitude','reflex','will')
            and r.roll #>> '{targeting,dc}' ~ '^[1-9][0-9]{0,2}$';
        if not found then return null; end if;
    end if;
    perform realtime.send('{}'::jsonb,'save','mesa:' || new.mesa || ':combat',true);
    return null;
end
$$;

-- Sucesso crítico pela conta da AON (2286), sem Evasion e afins: quem conhece a ficha é o aparelho do mestre.
create function public.save_is_critical(p_response jsonb, p_dc integer)
returns boolean language sql immutable set search_path = '' as $$
    select case (p_response->>'die')::integer
        when 20 then (p_response->>'die')::integer + (p_response->>'bonus')::integer >= p_dc
        when 1 then false
        else (p_response->>'die')::integer + (p_response->>'bonus')::integer >= p_dc + 10 end
$$;

create or replace function public.combat_saves(p_mesa text, p_user uuid, p_slug text, p_roll text)
returns table (roll_id text, target_id text, title text, save_key text, dc integer, response jsonb)
language sql stable set search_path = '' as $$
    select a.roll_id, t.target_id, r.roll->>'title', r.roll #>> '{targeting,save}',
        (r.roll #>> '{targeting,dc}')::integer, t.response
    from public.combat_actions a
    join public.combat_targets t using (mesa,roll_id)
    join public.rolls r on r.id=a.roll_id and r.mesa=a.mesa
    join public.encounters e on e.mesa=a.mesa and e.map_key=a.map_key
    join public.mesa_members m on m.mesa=a.mesa and m.user_id=p_user
    where a.mesa=p_mesa and a.phase in ('waiting','review') and t.defender_slug is not null
        and r.at >= extract(epoch from now())*1000 - 600000
        and e.state->>'combatId'=a.combat_id::text and e.state->>'activeId' is not null
        and exists (select 1 from jsonb_array_elements(e.state->'combatants') c
            where c->>'id'=t.target_id and c->>'slug'=t.defender_slug and c->>'kind'='pc')
        and (m.role='gm' or a.map_key='' or exists (select 1 from public.maps b
            where b.mesa=p_mesa and b.id=a.map_key and not b.private))
        and ((p_roll=a.roll_id and m.role='gm' and p_slug is null)
            or (p_roll is null and t.defender_slug=p_slug and exists (
                select 1 from public.sheets s where s.mesa=p_mesa and s.slug=p_slug and s.owner_id=p_user)
                -- Na cadeia, o jogador só recebe o pedido quando os personagens anteriores já responderam sem encerrá-la.
                and not (coalesce(r.roll #>> '{targeting,chain}' = 'true', false) and exists (
                    select 1 from public.combat_targets p where p.mesa=t.mesa and p.roll_id=t.roll_id and p.defender_slug is not null
                        and p.ordinal < t.ordinal and (p.response is null
                            or public.save_is_critical(p.response, (r.roll #>> '{targeting,dc}')::integer))))))
    order by r.at desc,t.ordinal limit 80
$$;

alter table public.combat_monster_saves add column ordinal integer not null default 0;
alter table public.combat_monster_saves add column chain boolean not null default false;

drop function public.request_monster_saves(text, uuid, text, text, text, integer, jsonb);
-- `p_targets` = [{ "id", "slug" }] na ordem dos saltos, se for cadeia. Lista vazia encerra os pedidos (prévia fechada).
create function public.request_monster_saves(p_mesa text, p_user uuid, p_key text, p_title text, p_save text, p_dc integer,
    p_targets jsonb, p_chain boolean default false)
returns integer language plpgsql set search_path = '' as $$
declare
    total integer;
begin
    if not exists (select 1 from public.mesa_members where mesa = p_mesa and user_id = p_user and role = 'gm') then return null; end if;
    if p_key is null or p_key !~ '^[a-z0-9-]{1,80}$' or jsonb_typeof(p_targets) is distinct from 'array'
        or jsonb_array_length(p_targets) > 80 then return null; end if;
    if jsonb_array_length(p_targets) = 0 then
        delete from public.combat_monster_saves where mesa = p_mesa and key = p_key;
        return 0;
    end if;
    if p_title is null or char_length(p_title) not between 1 and 120 or p_save is null or p_save not in ('fortitude', 'reflex', 'will')
        or p_dc is null or p_dc not between 1 and 999 then return null; end if;
    delete from public.combat_monster_saves where mesa = p_mesa and created_at < now() - interval '1 day';
    insert into public.combat_monster_saves(mesa, key, target_id, defender_slug, title, save_key, dc, ordinal, chain)
        select p_mesa, p_key, t->>'id', s.slug, p_title, p_save, p_dc, o, coalesce(p_chain, false)
        from jsonb_array_elements(p_targets) with ordinality x(t, o)
        join public.sheets s on s.mesa = p_mesa and s.slug = t->>'slug' and s.owner_id is not null
        where t->>'id' ~ '^[A-Za-z0-9_-]{1,80}$'
        on conflict do nothing;
    select count(*) into total from public.combat_monster_saves where mesa = p_mesa and key = p_key;
    return total;
end
$$;

create or replace function public.monster_saves(p_mesa text, p_user uuid, p_slug text, p_key text)
returns table (roll_id text, target_id text, title text, save_key text, dc integer, response jsonb)
language sql stable set search_path = '' as $$
    select b.key, b.target_id, b.title, b.save_key, case when p_key is not null then b.dc end, b.response
    from public.combat_monster_saves b
    join public.mesa_members m on m.mesa = b.mesa and m.user_id = p_user
    where b.mesa = p_mesa and b.created_at > now() - interval '10 minutes'
        and ((p_key is not null and p_slug is null and m.role = 'gm' and b.key = p_key)
            or (p_key is null and b.defender_slug = p_slug and exists (select 1 from public.sheets s
                where s.mesa = p_mesa and s.slug = p_slug and s.owner_id = p_user)
                and not (b.chain and exists (select 1 from public.combat_monster_saves p where p.mesa = b.mesa and p.key = b.key
                    and p.ordinal < b.ordinal and (p.response is null or public.save_is_critical(p.response, p.dc))))))
    order by b.created_at desc, b.ordinal, b.target_id limit 80
$$;

-- Uma rerrolagem por salvaguarda, depois de ver o resultado e antes da aplicação. Vale o novo, mesmo pior.
create function public.reroll_combat_save(p_mesa text, p_user uuid, p_key text, p_target text, p_bonus integer)
returns jsonb language plpgsql set search_path = '' as $$
declare
    old jsonb;
    answer jsonb;
    owner_slug text;
    monster boolean := false;
begin
    if p_bonus is null or p_bonus not between -999 and 999 then return null; end if;
    -- A mesma trava da aplicação: ou a rerrolagem entra antes, ou encontra o dano já aplicado e é recusada.
    perform pg_advisory_xact_lock(hashtext('combat-apply:' || p_mesa || ':' || p_key));
    if exists (select 1 from public.combat_applications where mesa = p_mesa and key = p_key and undone_at is null) then return null; end if;
    select t.response, t.defender_slug into old, owner_slug from public.combat_targets t
        join public.rolls r on r.mesa = t.mesa and r.id = t.roll_id
        where t.mesa = p_mesa and t.roll_id = p_key and t.target_id = p_target
            and r.at >= extract(epoch from now()) * 1000 - 600000 for update of t;
    if not found then
        select b.response, b.defender_slug into old, owner_slug from public.combat_monster_saves b
            where b.mesa = p_mesa and b.key = p_key and b.target_id = p_target
                and b.created_at > now() - interval '10 minutes' for update;
        monster := true;
    end if;
    if old is null or old ? 'was' then return null; end if;
    if not exists (select 1 from public.mesa_members where mesa = p_mesa and user_id = p_user and role = 'gm')
        and not exists (select 1 from public.sheets s join public.mesa_members m on m.mesa = s.mesa and m.user_id = p_user
            where s.mesa = p_mesa and s.slug = owner_slug and s.owner_id = p_user) then return null; end if;
    answer := jsonb_build_object('die', floor(random() * 20)::integer + 1, 'bonus', p_bonus,
        'was', jsonb_build_object('die', old->'die', 'bonus', old->'bonus'));
    if monster then
        update public.combat_monster_saves set response = answer, answered_by = p_user
            where mesa = p_mesa and key = p_key and target_id = p_target;
    else
        update public.combat_targets set response = answer, answered_by = p_user
            where mesa = p_mesa and roll_id = p_key and target_id = p_target;
    end if;
    return answer;
end
$$;

-- Como antes, mais `healed` (PV devolvidos) por alvo.
create or replace function public.note_combat_result(p_mesa text, p_user uuid, p_key text, p_targets jsonb)
returns boolean language plpgsql set search_path = '' as $$
declare
    roll text := split_part(p_key, '.', 1);
    a public.combat_actions%rowtype;
    combatants jsonb;
    list jsonb := '[]'::jsonb;
    t jsonb;
    name text;
begin
    if not exists (select 1 from public.mesa_members where mesa = p_mesa and user_id = p_user and role = 'gm') then return false; end if;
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

-- Impacto desfeito sai da lista quando a mesma ação tem outro que vale (refeito com ajuste). Sem outro, segue com a fase "desfeita".
create or replace function public.combat_results(p_mesa text, p_user uuid)
returns jsonb language sql stable set search_path = '' as $$
    select coalesce(jsonb_agg(jsonb_build_object('roll', r.roll_id, 'phase', r.phase, 'public',
        case when r.phase = 'undone' then r.result->'public' else (select coalesce(jsonb_object_agg(p.key, p.value), '{}'::jsonb)
            from jsonb_each(r.result->'public') p where not exists (select 1 from public.combat_applications c
                where c.mesa = p_mesa and c.key = p.key and c.undone_at is not null)) end)), '[]'::jsonb)
    from (select a.roll_id, a.phase, a.result from public.combat_actions a join public.rolls x on x.mesa = a.mesa and x.id = a.roll_id
        where a.mesa = p_mesa and a.result ? 'public'
            and exists (select 1 from public.mesa_members m where m.mesa = p_mesa and m.user_id = p_user)
        order by x.at desc limit 40) r
$$;

revoke all on function public.save_is_critical(jsonb, integer), public.combat_saves(text, uuid, text, text),
    public.request_monster_saves(text, uuid, text, text, text, integer, jsonb, boolean), public.monster_saves(text, uuid, text, text),
    public.reroll_combat_save(text, uuid, text, text, integer), public.note_combat_result(text, uuid, text, jsonb),
    public.combat_results(text, uuid) from public, anon, authenticated;
grant execute on function public.save_is_critical(jsonb, integer), public.combat_saves(text, uuid, text, text),
    public.request_monster_saves(text, uuid, text, text, text, integer, jsonb, boolean), public.monster_saves(text, uuid, text, text),
    public.reroll_combat_save(text, uuid, text, text, integer), public.note_combat_result(text, uuid, text, jsonb),
    public.combat_results(text, uuid) to service_role;
