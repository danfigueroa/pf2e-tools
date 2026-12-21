-- Cada impacto da ação: o índice do disparo (raio) ou da ocorrência, o alvo, o teste e o grupo de dano.
-- combat_targets segue com uma linha por defensor; aqui um defensor pode ter vários impactos.
-- A ordem é a da conjuração, não a da iniciativa nem a de chegada das respostas.
create table public.combat_hits (
    mesa text not null,
    roll_id text not null,
    hit smallint not null check (hit between 1 and 80),
    target_id text not null,
    test text not null check (test in ('attack', 'save', 'auto')),
    -- Impactos do mesmo grupo compartilham uma rolagem de dano (área); grupos diferentes, não (raios).
    damage_group smallint not null check (damage_group between 1 and 80),
    primary key (mesa, roll_id, hit),
    foreign key (mesa, roll_id, target_id) references public.combat_targets(mesa, roll_id, target_id) on delete cascade
);
alter table public.combat_hits enable row level security;
revoke all on public.combat_hits from public, anon, authenticated;
grant select, insert, update, delete on public.combat_hits to service_role;

create or replace function public.capture_combat_action() returns trigger language plpgsql
set search_path = '' as $$
declare
    e public.encounters%rowtype;
    targeting jsonb := new.roll->'targeting';
    source_id text;
    n integer;
    rays integer := coalesce(jsonb_array_length(case when jsonb_typeof(new.roll->'rays') = 'array' then new.roll->'rays' end), 0);
begin
    if new.slug is null or jsonb_typeof(targeting->'ids') is distinct from 'array'
        or coalesce(targeting->>'combatId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
        then return null; end if;
    n := jsonb_array_length(targeting->'ids');
    if n not between 1 and 80 then return null; end if;
    -- Raios: um índice por raio, todos dentro da lista (o servidor já validou; aqui só não grava o que não fecha).
    if rays > 0 and (jsonb_typeof(targeting->'shots') is distinct from 'array'
        or jsonb_array_length(targeting->'shots') <> rays
        or exists (select 1 from jsonb_array_elements_text(targeting->'shots') s(id)
            where not (targeting->'ids') ? s.id)) then return null; end if;
    -- Projéteis: um índice por parcela de dano, todos dentro da lista.
    if rays = 0 and jsonb_typeof(targeting->'shots') = 'array' and (new.roll ? 'check'
        or jsonb_typeof(new.roll #> '{damage,parts}') is distinct from 'array'
        or jsonb_array_length(targeting->'shots') <> jsonb_array_length(new.roll #> '{damage,parts}')
        or exists (select 1 from jsonb_array_elements_text(targeting->'shots') s(id)
            where not (targeting->'ids') ? s.id)) then return null; end if;
    -- Se a iniciativa mudou entre a validação e o INSERT, preservar só a rolagem.
    begin
        select * into strict e from public.encounters
            where mesa = new.mesa and state->>'combatId' = targeting->>'combatId'
            and state->>'activeId' is not null for share;
        select c->>'id' into strict source_id from jsonb_array_elements(e.state->'combatants') c
            where c->>'kind' = 'pc' and c->>'slug' = new.slug;
    exception when no_data_found or too_many_rows then return null;
    end;
    if source_id is null or (select count(distinct t.id) from jsonb_array_elements_text(targeting->'ids') t(id)
        where exists (select 1 from jsonb_array_elements(e.state->'combatants') c where c->>'id' = t.id)) <> n
        then return null; end if;
    insert into public.combat_actions(mesa, combat_id, roll_id, source_id, map_key, encounter_version)
        values (new.mesa, (targeting->>'combatId')::uuid, new.id, source_id, e.map_key, e.updated_at);
    insert into public.combat_targets(mesa, roll_id, target_id, ordinal, defender_slug)
        select new.mesa, new.id, t.id, t.ord, case when c->>'kind' = 'pc' then c->>'slug' end
        from jsonb_array_elements_text(targeting->'ids') with ordinality t(id, ord)
        join jsonb_array_elements(e.state->'combatants') c on c->>'id' = t.id;
    if rays > 0 then
        insert into public.combat_hits(mesa, roll_id, hit, target_id, test, damage_group)
            select new.mesa, new.id, s.ord, s.id, 'attack', s.ord
            from jsonb_array_elements_text(targeting->'shots') with ordinality s(id, ord);
    elsif jsonb_typeof(targeting->'shots') = 'array' then
        -- Projéteis automáticos: o dano soma por alvo antes da mitigação, então o grupo é o alvo.
        insert into public.combat_hits(mesa, roll_id, hit, target_id, test, damage_group)
            select new.mesa, new.id, s.ord, s.id, 'auto', t.ord
            from jsonb_array_elements_text(targeting->'shots') with ordinality s(id, ord)
            join jsonb_array_elements_text(targeting->'ids') with ordinality t(id, ord) on t.id = s.id;
    elsif new.roll ? 'check' then
        insert into public.combat_hits(mesa, roll_id, hit, target_id, test, damage_group)
            values (new.mesa, new.id, 1, targeting->'ids'->>0, 'attack', 1);
    else
        insert into public.combat_hits(mesa, roll_id, hit, target_id, test, damage_group)
            select new.mesa, new.id, t.ord, t.id, case when new.roll #>> '{damage,basic}' = 'true' then 'save' else 'auto' end, 1
            from jsonb_array_elements_text(targeting->'ids') with ordinality t(id, ord);
    end if;
    return null;
end
$$;
revoke all on function public.capture_combat_action() from public, anon, authenticated;
