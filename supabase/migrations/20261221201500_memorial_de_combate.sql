-- O memorial de cada aplicação (antes/depois por alvo, quem e quando) e a fase da ação vinculada à rolagem.
-- A chave da aplicação é `<rolagem>` ou `<rolagem>.<impacto>`; `undo.<chave>` é o inverso e não conta como aplicação.
-- A fase vira 'applied' enquanto houver impacto aplicado e não desfeito, e 'undone' quando todos foram desfeitos.
create function public.note_combat_application() returns trigger language plpgsql set search_path = '' as $$
declare
    roll text := split_part(new.key, '.', 1);
begin
    if new.key like 'undo.%' then return null; end if;
    update public.combat_actions a set
        result = coalesce(a.result, '{}'::jsonb) || jsonb_build_object('applications', coalesce(a.result->'applications', '{}'::jsonb)
            || jsonb_build_object(new.key, jsonb_build_object('by', new.applied_by, 'at', new.applied_at, 'changes', new.changes,
                'undoneAt', new.undone_at, 'undoneBy', new.undone_by))),
        phase = case when exists (select 1 from public.combat_applications c where c.mesa = new.mesa and c.undone_at is null
                and (c.key = roll or c.key like roll || '.%')) then 'applied' else 'undone' end,
        revision = a.revision + 1
    where a.mesa = new.mesa and a.roll_id = roll;
    return null;
end
$$;
revoke all on function public.note_combat_application() from public, anon, authenticated;
create trigger combat_applications_note after insert or update of undone_at on public.combat_applications
    for each row execute function public.note_combat_application();
