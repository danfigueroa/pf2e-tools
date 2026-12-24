-- O gatilho só chamava `capture_combat_action` para rolagem com `targeting`: a magia de efeito resolvida (`versus`) não virava
-- ação de combate, e `add_combat_roll` a recusava.
create or replace trigger capture_combat_action after insert on public.rolls
    for each row when (new.roll ? 'targeting' or (new.roll ? 'versus' and new.roll #>> '{verdict,auto}' = 'true'))
    execute function public.capture_combat_action();
