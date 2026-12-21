-- Cada defesa pertence a um alvo da ação. Só emitir um aviso de releitura.
create function public.combat_save_notice() returns trigger language plpgsql set search_path = '' as $$
begin
    if new.defender_slug is null then return null; end if;
    if tg_op = 'INSERT' then
        update public.combat_actions a set phase = 'waiting'
        from public.rolls r where a.mesa = new.mesa and a.roll_id = new.roll_id and r.id = a.roll_id
            and a.phase = 'captured' and r.roll #>> '{damage,basic}' = 'true'
            and r.roll #>> '{targeting,save}' in ('fortitude','reflex','will')
            and r.roll #>> '{targeting,dc}' ~ '^[1-9][0-9]{0,2}$'
            and jsonb_array_length(r.roll #> '{damage,parts}') = 1;
        if not found then return null; end if;
    end if;
    perform realtime.send('{}'::jsonb,'save','mesa:' || new.mesa || ':combat',true);
    return null;
end
$$;
revoke all on function public.combat_save_notice() from public, anon, authenticated;
create trigger combat_save_notice after insert or update of response on public.combat_targets
    for each row execute function public.combat_save_notice();

-- A ficha pede seu slug. Só o mestre pode pedir todos os defensores de uma rolagem.
create function public.combat_saves(p_mesa text, p_user uuid, p_slug text, p_roll text)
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
                select 1 from public.sheets s where s.mesa=p_mesa and s.slug=p_slug and s.owner_id=p_user)))
    order by r.at desc,t.ordinal limit 80
$$;

create function public.answer_combat_save(p_mesa text,p_user uuid,p_roll text,p_target text,p_bonus integer)
returns jsonb language plpgsql set search_path = '' as $$
declare
    defender text;
    answer jsonb;
begin
    if p_bonus is null or p_bonus not between -999 and 999 then return null; end if;
    -- Serializar inclusive a transição final com duas defesas simultâneas.
    perform 1 from public.combat_actions where mesa=p_mesa and roll_id=p_roll for update;
    select defender_slug into defender from public.combat_targets
        where mesa=p_mesa and roll_id=p_roll and target_id=p_target;
    if defender is null then return null; end if;
    if not exists (select 1 from public.combat_saves(p_mesa,p_user,null,p_roll) s where s.target_id=p_target)
       and not exists (select 1 from public.combat_saves(p_mesa,p_user,defender,null) s
           where s.roll_id=p_roll and s.target_id=p_target) then return null; end if;
    update public.combat_targets set answered_by=p_user,
        response=jsonb_build_object('die',floor(random()*20)::integer+1,'bonus',p_bonus)
        where mesa=p_mesa and roll_id=p_roll and target_id=p_target and response is null
        returning response into answer;
    if not found then
        select response into answer from public.combat_targets
            where mesa=p_mesa and roll_id=p_roll and target_id=p_target;
        return answer;
    end if;
    update public.combat_actions set revision=revision+1,
        phase=case when exists (select 1 from public.combat_targets
            where mesa=p_mesa and roll_id=p_roll and defender_slug is not null and response is null)
            then 'waiting' else 'review' end
        where mesa=p_mesa and roll_id=p_roll;
    return answer;
end
$$;
revoke all on function public.combat_saves(text,uuid,text,text), public.answer_combat_save(text,uuid,text,text,integer)
    from public, anon, authenticated;
grant execute on function public.combat_saves(text,uuid,text,text), public.answer_combat_save(text,uuid,text,text,integer)
    to service_role;
