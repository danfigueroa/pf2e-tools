-- O que os jogadores veem de cada impacto: nome do alvo, grau e dano aplicado. Nunca CA, bônus, PV nem o memorial.
-- O mestre manda o grau e o dano de cada alvo (por id); o NOME sai do encontro, no banco, e não do pedido.
create function public.note_combat_result(p_mesa text, p_user uuid, p_key text, p_targets jsonb)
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
            or (t ? 'degree' and t->>'degree' not in ('critFail', 'fail', 'success', 'critSuccess')) then return false; end if;
        select left(x->>'name', 120) into name from jsonb_array_elements(combatants) x where x->>'id' = t->>'id';
        if name is null or not exists (select 1 from public.combat_targets c where c.mesa = p_mesa and c.roll_id = roll
            and c.target_id = t->>'id') then return false; end if;
        list := list || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('name', name, 'degree', t->>'degree',
            'damage', floor((t->>'damage')::numeric)::integer)));
    end loop;
    update public.combat_actions set result = jsonb_set(coalesce(result, '{}'::jsonb), '{public}',
        coalesce(result->'public', '{}'::jsonb) || jsonb_build_object(p_key, list))
        where mesa = p_mesa and roll_id = roll;
    return true;
end
$$;

-- Os resultados recentes da mesa, para qualquer membro: só a parte pública e a fase (aplicada, desfeita).
create function public.combat_results(p_mesa text, p_user uuid)
returns jsonb language sql stable set search_path = '' as $$
    select coalesce(jsonb_agg(jsonb_build_object('roll', r.roll_id, 'phase', r.phase, 'public', r.result->'public')), '[]'::jsonb)
    from (select a.roll_id, a.phase, a.result from public.combat_actions a join public.rolls x on x.mesa = a.mesa and x.id = a.roll_id
        where a.mesa = p_mesa and a.result ? 'public'
            and exists (select 1 from public.mesa_members m where m.mesa = p_mesa and m.user_id = p_user)
        order by x.at desc limit 40) r
$$;
revoke all on function public.note_combat_result(text, uuid, text, jsonb), public.combat_results(text, uuid) from public, anon, authenticated;
grant execute on function public.note_combat_result(text, uuid, text, jsonb), public.combat_results(text, uuid) to service_role;
