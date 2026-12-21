-- Uma ação nasce na mesma transação da rolagem. Guardar o vínculo fora da
-- janela das 30 últimas rolagens permite retomar sem sortear outra vez.
-- captured é apenas registro: nunca reaplicar uma prévia manual antiga.
create table public.combat_actions (
    mesa text not null references public.mesas(id) on delete cascade,
    combat_id uuid not null,
    roll_id text not null references public.rolls(id) on delete cascade,
    source_id text not null,
    map_key text not null,
    encounter_version bigint not null,
    phase text not null default 'captured'
        check (phase in ('captured', 'waiting', 'review', 'applied', 'cancelled', 'undone')),
    revision integer not null default 1 check (revision > 0),
    result jsonb,
    primary key (mesa, roll_id),
    unique (roll_id)
);
create index combat_actions_pending on public.combat_actions(mesa, combat_id, phase);
create table public.combat_targets (
    mesa text not null,
    roll_id text not null,
    target_id text not null,
    ordinal integer not null check (ordinal between 1 and 80),
    defender_slug text,
    response jsonb,
    answered_by uuid references auth.users(id) on delete set null,
    primary key (mesa, roll_id, target_id),
    unique (mesa, roll_id, ordinal),
    foreign key (mesa, roll_id) references public.combat_actions(mesa, roll_id) on delete cascade
);
alter table public.combat_actions enable row level security;
alter table public.combat_targets enable row level security;
revoke all on public.combat_actions, public.combat_targets from public, anon, authenticated;
grant select, insert, update, delete on public.combat_actions, public.combat_targets to service_role;

create function public.capture_combat_action() returns trigger language plpgsql
set search_path = '' as $$
declare
    e public.encounters%rowtype;
    targeting jsonb := new.roll->'targeting';
    source_id text;
    n integer;
begin
    if new.slug is null or jsonb_typeof(targeting->'ids') is distinct from 'array'
        or coalesce(targeting->>'combatId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
        then return null; end if;
    n := jsonb_array_length(targeting->'ids');
    if n not between 1 and 80 then return null; end if;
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
    return null;
end
$$;
revoke all on function public.capture_combat_action() from public, anon, authenticated;
create trigger capture_combat_action after insert on public.rolls
    for each row when (new.roll ? 'targeting') execute function public.capture_combat_action();
