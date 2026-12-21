-- As ações do combate em andamento que ninguém aplicou ainda, para a lista "Conferir" do mestre além da janela
-- do feed e depois de recarregar. Só revisão: o automático nunca olha esta lista (não reaplica registro antigo).
create function public.combat_pending(p_mesa text, p_user uuid, p_combat uuid)
returns jsonb language sql stable set search_path = '' as $$
    select coalesce(jsonb_agg(x.roll || jsonb_build_object('at', x.at) order by x.at desc), '[]'::jsonb)
    from (select r.roll, r.at from public.combat_actions a join public.rolls r on r.mesa = a.mesa and r.id = a.roll_id
        where a.mesa = p_mesa and a.combat_id = p_combat and a.phase = 'captured' and not coalesce(a.result ? 'public', false)
            and not exists (select 1 from public.combat_applications c where c.mesa = p_mesa
                and (c.key = a.roll_id or c.key like a.roll_id || '.%'))
            and exists (select 1 from public.mesa_members m where m.mesa = p_mesa and m.user_id = p_user and m.role = 'gm')
        order by r.at desc limit 40) x
$$;
revoke all on function public.combat_pending(text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.combat_pending(text, uuid, uuid) to service_role;
