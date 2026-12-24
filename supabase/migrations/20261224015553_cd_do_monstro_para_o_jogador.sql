-- A CD da salvaguarda contra monstro passa a sair também para o dono da ficha: a mesa confere o grau (decisão do usuário).
create or replace function public.monster_saves(p_mesa text, p_user uuid, p_slug text, p_key text)
returns table (roll_id text, target_id text, title text, save_key text, dc integer, response jsonb)
language sql stable set search_path = '' as $$
    select b.key, b.target_id, b.title, b.save_key, b.dc, b.response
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
