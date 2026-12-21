-- Magia ou habilidade de monstro é privada do mestre (não vai a `rolls` nem a `combat_targets`): o pedido de
-- salvaguarda leva o próprio título e a ficha do defensor. O jogador nunca recebe a CD; a primeira resposta vale.
create table public.combat_monster_saves (
    mesa text not null references public.mesas(id) on delete cascade,
    -- O id da prévia do mestre.
    key text not null check (key ~ '^[a-z0-9-]{1,80}$'),
    target_id text not null check (target_id ~ '^[A-Za-z0-9_-]{1,80}$'),
    defender_slug text not null,
    title text not null check (char_length(title) between 1 and 120),
    save_key text not null check (save_key in ('fortitude', 'reflex', 'will')),
    dc integer not null check (dc between 1 and 999),
    response jsonb,
    answered_by uuid references auth.users(id) on delete set null,
    created_at timestamptz not null default now(),
    primary key (mesa, key, target_id)
);
alter table public.combat_monster_saves enable row level security;
revoke all on public.combat_monster_saves from public, anon, authenticated;
grant select, insert, update, delete on public.combat_monster_saves to service_role;

-- Só um aviso de releitura, sem número. No DELETE, a ficha tira o pedido retirado.
create function public.combat_monster_save_notice() returns trigger language plpgsql set search_path = '' as $$
begin
    perform realtime.send('{}'::jsonb, 'save', 'mesa:' || coalesce(new.mesa, old.mesa) || ':combat', true);
    return null;
end
$$;
revoke all on function public.combat_monster_save_notice() from public, anon, authenticated;
create trigger combat_monster_save_notice after insert or update of response or delete on public.combat_monster_saves
    for each row execute function public.combat_monster_save_notice();

-- O mestre pede; `p_targets` = [{ "id", "slug" }]. Só ficha com dono recebe: sem dono, quem rola é o mestre.
-- Lista vazia retira o que ainda não foi respondido (prévia fechada). Devolve quantos pedidos valem.
create function public.request_monster_saves(p_mesa text, p_user uuid, p_key text, p_title text, p_save text, p_dc integer, p_targets jsonb)
returns integer language plpgsql set search_path = '' as $$
declare
    total integer;
begin
    if not exists (select 1 from public.mesa_members where mesa = p_mesa and user_id = p_user and role = 'gm') then return null; end if;
    if p_key is null or p_key !~ '^[a-z0-9-]{1,80}$' or jsonb_typeof(p_targets) is distinct from 'array'
        or jsonb_array_length(p_targets) > 80 then return null; end if;
    if jsonb_array_length(p_targets) = 0 then
        delete from public.combat_monster_saves where mesa = p_mesa and key = p_key and response is null;
        return 0;
    end if;
    if p_title is null or char_length(p_title) not between 1 and 120 or p_save is null or p_save not in ('fortitude', 'reflex', 'will')
        or p_dc is null or p_dc not between 1 and 999 then return null; end if;
    delete from public.combat_monster_saves where mesa = p_mesa and created_at < now() - interval '1 day';
    insert into public.combat_monster_saves(mesa, key, target_id, defender_slug, title, save_key, dc)
        select p_mesa, p_key, t->>'id', s.slug, p_title, p_save, p_dc
        from jsonb_array_elements(p_targets) t
        join public.sheets s on s.mesa = p_mesa and s.slug = t->>'slug' and s.owner_id is not null
        where t->>'id' ~ '^[A-Za-z0-9_-]{1,80}$'
        on conflict do nothing;
    select count(*) into total from public.combat_monster_saves where mesa = p_mesa and key = p_key;
    return total;
end
$$;

-- Mesma forma de `combat_saves`. A CD só sai para o mestre que pede a lista da prévia.
create function public.monster_saves(p_mesa text, p_user uuid, p_slug text, p_key text)
returns table (roll_id text, target_id text, title text, save_key text, dc integer, response jsonb)
language sql stable set search_path = '' as $$
    select b.key, b.target_id, b.title, b.save_key, case when p_key is not null then b.dc end, b.response
    from public.combat_monster_saves b
    join public.mesa_members m on m.mesa = b.mesa and m.user_id = p_user
    where b.mesa = p_mesa and b.created_at > now() - interval '10 minutes'
        and ((p_key is not null and p_slug is null and m.role = 'gm' and b.key = p_key)
            or (p_key is null and b.defender_slug = p_slug and exists (select 1 from public.sheets s
                where s.mesa = p_mesa and s.slug = p_slug and s.owner_id = p_user)))
    order by b.created_at desc, b.target_id limit 80
$$;

create function public.answer_monster_save(p_mesa text, p_user uuid, p_key text, p_target text, p_bonus integer)
returns jsonb language plpgsql set search_path = '' as $$
declare
    b public.combat_monster_saves%rowtype;
    answer jsonb;
begin
    if p_bonus is null or p_bonus not between -999 and 999 then return null; end if;
    -- Serializa jogador e mestre respondendo ao mesmo tempo: a primeira resposta vale.
    select * into b from public.combat_monster_saves where mesa = p_mesa and key = p_key and target_id = p_target for update;
    if not found or b.created_at <= now() - interval '10 minutes' then return null; end if;
    if not exists (select 1 from public.mesa_members where mesa = p_mesa and user_id = p_user and role = 'gm')
        and not exists (select 1 from public.sheets s join public.mesa_members m on m.mesa = s.mesa and m.user_id = p_user
            where s.mesa = p_mesa and s.slug = b.defender_slug and s.owner_id = p_user) then return null; end if;
    if b.response is not null then return b.response; end if;
    update public.combat_monster_saves set answered_by = p_user,
        response = jsonb_build_object('die', floor(random() * 20)::integer + 1, 'bonus', p_bonus)
        where mesa = p_mesa and key = p_key and target_id = p_target returning response into answer;
    return answer;
end
$$;
revoke all on function public.request_monster_saves(text, uuid, text, text, text, integer, jsonb), public.monster_saves(text, uuid, text, text),
    public.answer_monster_save(text, uuid, text, text, integer) from public, anon, authenticated;
grant execute on function public.request_monster_saves(text, uuid, text, text, text, integer, jsonb), public.monster_saves(text, uuid, text, text),
    public.answer_monster_save(text, uuid, text, text, integer) to service_role;
