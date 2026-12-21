-- Bloqueio com Escudo decidido por quem defende (decisão da mesa): o mestre pede, o dono da ficha responde
-- "bloquear" ou "receber", o mestre pode assumir, e a primeira resposta vale. O aviso no canal não leva número.
create table public.combat_blocks (
    mesa text not null,
    -- A proposta revisada: `<rolagem>` ou `<rolagem>.<raio>`.
    key text not null check (key ~ '^[a-z0-9.-]{1,80}$'),
    roll_id text not null,
    target_id text not null,
    defender_slug text not null,
    -- O dano antes do escudo (depois de fraqueza e resistência): é o que o defensor decide bloquear.
    damage integer not null check (damage between 1 and 99999),
    answer text check (answer in ('block', 'take')),
    answered_by uuid references auth.users(id) on delete set null,
    created_at timestamptz not null default now(),
    primary key (mesa, key, target_id),
    foreign key (mesa, roll_id, target_id) references public.combat_targets(mesa, roll_id, target_id) on delete cascade
);
alter table public.combat_blocks enable row level security;
revoke all on public.combat_blocks from public, anon, authenticated;
grant select, insert, update, delete on public.combat_blocks to service_role;

create function public.combat_block_notice() returns trigger language plpgsql set search_path = '' as $$
begin
    perform realtime.send('{}'::jsonb, 'block', 'mesa:' || new.mesa || ':combat', true);
    return null;
end
$$;
revoke all on function public.combat_block_notice() from public, anon, authenticated;
create trigger combat_block_notice after insert or update of answer on public.combat_blocks
    for each row execute function public.combat_block_notice();

create function public.request_combat_block(p_mesa text, p_user uuid, p_key text, p_target text, p_damage integer)
returns boolean language plpgsql set search_path = '' as $$
declare
    roll text := split_part(p_key, '.', 1);
    defender text;
begin
    if not exists (select 1 from public.mesa_members where mesa = p_mesa and user_id = p_user and role = 'gm') then return false; end if;
    if p_key !~ '^[a-z0-9.-]{1,80}$' or p_damage is null or p_damage not between 1 and 99999 then return false; end if;
    select defender_slug into defender from public.combat_targets where mesa = p_mesa and roll_id = roll and target_id = p_target;
    if defender is null then return false; end if;
    insert into public.combat_blocks(mesa, key, roll_id, target_id, defender_slug, damage)
        values (p_mesa, p_key, roll, p_target, defender, p_damage) on conflict do nothing;
    return true;
end
$$;

-- A ficha pede as suas (dono da ficha); o mestre pede as de uma proposta. Só os últimos 10 minutos.
create function public.combat_block_requests(p_mesa text, p_user uuid, p_slug text, p_key text)
returns table (key text, target_id text, title text, damage integer, answer text)
language sql stable set search_path = '' as $$
    select b.key, b.target_id, r.roll->>'title', b.damage, b.answer
    from public.combat_blocks b join public.rolls r on r.mesa = b.mesa and r.id = b.roll_id
    join public.mesa_members m on m.mesa = b.mesa and m.user_id = p_user
    where b.mesa = p_mesa and b.created_at > now() - interval '10 minutes'
        and ((p_key is not null and p_slug is null and m.role = 'gm' and b.key = p_key)
            or (p_key is null and b.defender_slug = p_slug and exists (select 1 from public.sheets s
                where s.mesa = p_mesa and s.slug = p_slug and s.owner_id = p_user)))
    order by b.created_at desc limit 20
$$;

create function public.answer_combat_block(p_mesa text, p_user uuid, p_key text, p_target text, p_answer text)
returns text language plpgsql set search_path = '' as $$
declare
    b public.combat_blocks%rowtype;
    result text;
begin
    if p_answer not in ('block', 'take') then return null; end if;
    select * into b from public.combat_blocks where mesa = p_mesa and key = p_key and target_id = p_target for update;
    if not found or b.created_at <= now() - interval '10 minutes' then return null; end if;
    if not exists (select 1 from public.mesa_members where mesa = p_mesa and user_id = p_user and role = 'gm')
        and not exists (select 1 from public.sheets s join public.mesa_members m on m.mesa = s.mesa and m.user_id = p_user
            where s.mesa = p_mesa and s.slug = b.defender_slug and s.owner_id = p_user) then return null; end if;
    -- A primeira resposta vale, inclusive com jogador e mestre ao mesmo tempo.
    if b.answer is not null then return b.answer; end if;
    update public.combat_blocks set answer = p_answer, answered_by = p_user
        where mesa = p_mesa and key = p_key and target_id = p_target returning answer into result;
    return result;
end
$$;
revoke all on function public.request_combat_block(text, uuid, text, text, integer), public.combat_block_requests(text, uuid, text, text),
    public.answer_combat_block(text, uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.request_combat_block(text, uuid, text, text, integer), public.combat_block_requests(text, uuid, text, text),
    public.answer_combat_block(text, uuid, text, text, text) to service_role;
