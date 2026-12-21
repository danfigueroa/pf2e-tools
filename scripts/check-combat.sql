-- Apenas via check-migrations.mjs --combat, dentro do ROLLBACK.
do $$
declare
    cid uuid := gen_random_uuid();
    rid text := 'teste-' || cid;
    mk text := substr(md5(cid::text), 1, 12);
    payload jsonb;
begin
    insert into public.encounters(mesa, map_key, state, updated_at)
    values ('arton-1515', mk, jsonb_build_object('version',1,'combatId',cid,'round',2,'activeId','p',
        'combatants','[{"id":"p","kind":"pc","slug":"teste-combate"},{"id":"m","kind":"npc"}]'::jsonb), 42);
    payload := jsonb_build_object('id',rid,'slug','teste-combate','targeting',
        jsonb_build_object('combatId',cid,'ids','["m","p"]'::jsonb));
    insert into public.rolls(id,mesa,at,slug,roll)
        values (rid,'arton-1515',42,'teste-combate',payload);
    insert into public.rolls(id,mesa,at,slug,roll)
        values (rid,'arton-1515',42,'teste-combate',payload) on conflict do nothing;
    if not exists (select 1 from public.combat_actions where roll_id=rid and combat_id=cid
        and source_id='p' and phase='captured' and encounter_version=42) then raise exception 'origem inválida'; end if;
    if (select count(*) from public.combat_targets where roll_id=rid) <> 2 or not exists
        (select 1 from public.combat_targets where roll_id=rid and ordinal=2 and defender_slug='teste-combate')
        then raise exception 'alvos inválidos'; end if;
    insert into public.rolls(id,mesa,at,slug,roll)
        values (rid||'-old','arton-1515',43,'teste-combate',jsonb_set(payload,'{targeting,ids}', '["ausente"]'));
    if exists (select 1 from public.combat_actions where roll_id=rid||'-old') then raise exception 'alvo obsoleto'; end if;
    delete from public.rolls where mesa='arton-1515' and id=rid;
    if exists (select 1 from public.combat_targets where roll_id=rid) then raise exception 'alvo órfão'; end if;
end
$$;
