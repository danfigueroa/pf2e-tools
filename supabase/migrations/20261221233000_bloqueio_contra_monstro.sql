-- O ataque de monstro é privado do mestre (não vai a `rolls` nem a `combat_targets`): o pedido de bloqueio leva
-- o próprio título e a ficha do defensor. Sem a FK, a limpeza é por idade (só os últimos 10 minutos valem).
alter table public.combat_blocks drop constraint combat_blocks_mesa_roll_id_target_id_fkey;
alter table public.combat_blocks add column title text check (char_length(title) <= 120);

create function public.request_combat_block(p_mesa text, p_user uuid, p_key text, p_target text, p_damage integer,
    p_slug text, p_title text)
returns boolean language plpgsql set search_path = '' as $$
begin
    if not exists (select 1 from public.mesa_members where mesa = p_mesa and user_id = p_user and role = 'gm') then return false; end if;
    if p_key !~ '^[a-z0-9.-]{1,80}$' or p_target !~ '^[A-Za-z0-9_-]{1,80}$' or p_damage is null or p_damage not between 1 and 99999
        or p_title is null or char_length(p_title) not between 1 and 120 then return false; end if;
    -- Só personagem com ficha (e dono) recebe o pedido.
    if not exists (select 1 from public.sheets where mesa = p_mesa and slug = p_slug and owner_id is not null) then return false; end if;
    delete from public.combat_blocks where mesa = p_mesa and created_at < now() - interval '1 day';
    insert into public.combat_blocks(mesa, key, roll_id, target_id, defender_slug, damage, title)
        values (p_mesa, p_key, split_part(p_key, '.', 1), p_target, p_slug, p_damage, p_title) on conflict do nothing;
    return true;
end
$$;
revoke all on function public.request_combat_block(text, uuid, text, text, integer, text, text) from public, anon, authenticated;
grant execute on function public.request_combat_block(text, uuid, text, text, integer, text, text) to service_role;

create or replace function public.combat_block_requests(p_mesa text, p_user uuid, p_slug text, p_key text)
returns table (key text, target_id text, title text, damage integer, answer text)
language sql stable set search_path = '' as $$
    select b.key, b.target_id, coalesce(b.title, r.roll->>'title'), b.damage, b.answer
    from public.combat_blocks b left join public.rolls r on r.mesa = b.mesa and r.id = b.roll_id
    join public.mesa_members m on m.mesa = b.mesa and m.user_id = p_user
    where b.mesa = p_mesa and b.created_at > now() - interval '10 minutes'
        and ((p_key is not null and p_slug is null and m.role = 'gm' and b.key = p_key)
            or (p_key is null and b.defender_slug = p_slug and exists (select 1 from public.sheets s
                where s.mesa = p_mesa and s.slug = p_slug and s.owner_id = p_user)))
    order by b.created_at desc limit 20
$$;
