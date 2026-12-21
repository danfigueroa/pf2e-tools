-- Apenas via check-migrations.mjs --combat, dentro do ROLLBACK.
do $$
declare
    cid uuid := gen_random_uuid();
    rid text := 'teste-' || cid;
    mk text := substr(md5(cid::text), 1, 12);
    payload jsonb;
    gm uuid := gen_random_uuid();
    player uuid := gen_random_uuid();
    answer jsonb;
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
    insert into auth.users(id) values (gm),(player);
    insert into public.mesa_members(mesa,user_id,role) values ('arton-1515',gm,'gm'),('arton-1515',player,'player');
    insert into public.maps(id,mesa) values (mk,'arton-1515');
    insert into public.sheets(mesa,slug,owner_id,json,name,level,published_at)
        values ('arton-1515','teste-combate',player,'{}','Teste',1,42);
    payload := payload || jsonb_build_object('damage','{"basic":true,"parts":[{}]}'::jsonb,
        'targeting',(payload->'targeting') || '{"save":"reflex","dc":20}'::jsonb);
    insert into public.rolls(id,mesa,at,slug,roll)
        values (rid||'-save','arton-1515',extract(epoch from now())*1000,'teste-combate',payload);
    if public.answer_combat_save('arton-1515',gen_random_uuid(),rid||'-save','p',9) is not null
        then raise exception 'não membro respondeu'; end if;
    answer := public.answer_combat_save('arton-1515',player,rid||'-save','p',10);
    if answer is null or (answer->>'die')::integer not between 1 and 20 or answer->>'bonus'<>'10'
        then raise exception 'resposta inválida'; end if;
    if public.answer_combat_save('arton-1515',gm,rid||'-save','p',99) is distinct from answer
        then raise exception 'segunda resposta sobrescreveu a primeira'; end if;
    if not exists (select 1 from public.combat_actions where roll_id=rid||'-save' and phase='review' and revision=2)
        then raise exception 'não avançou para revisão'; end if;
    if (select count(*) from public.combat_hits where roll_id=rid||'-save' and test='save' and damage_group=1) <> 2
        then raise exception 'impactos da área'; end if;
    -- Três raios em dois alvos: um impacto por raio, grupos de dano separados, ordem da conjuração.
    insert into public.rolls(id,mesa,at,slug,roll) values (rid||'-rays','arton-1515',44,'teste-combate',
        jsonb_build_object('id',rid||'-rays','slug','teste-combate','rays','[{},{},{}]'::jsonb,'targeting',
            jsonb_build_object('combatId',cid,'ids','["m","p"]'::jsonb,'shots','["p","m","m"]'::jsonb)));
    if (select string_agg(target_id||':'||damage_group, ',' order by hit) from public.combat_hits
        where roll_id=rid||'-rays' and test='attack') is distinct from 'p:1,m:2,m:3' then raise exception 'raios'; end if;
    insert into public.rolls(id,mesa,at,slug,roll) values (rid||'-bad','arton-1515',45,'teste-combate',
        jsonb_build_object('id',rid||'-bad','slug','teste-combate','rays','[{},{}]'::jsonb,'targeting',
            jsonb_build_object('combatId',cid,'ids','["m","p"]'::jsonb,'shots','["m"]'::jsonb)));
    if exists (select 1 from public.combat_actions where roll_id=rid||'-bad') then raise exception 'raio sem alvo'; end if;
    insert into public.rolls(id,mesa,at,slug,roll) values (rid||'-shards','arton-1515',46,'teste-combate',
        jsonb_build_object('id',rid||'-shards','slug','teste-combate','damage','{"parts":[{},{},{}]}'::jsonb,'targeting',
            jsonb_build_object('combatId',cid,'ids','["m","p"]'::jsonb,'shots','["m","p","m"]'::jsonb)));
    if (select string_agg(target_id||':'||damage_group, ',' order by hit) from public.combat_hits
        where roll_id=rid||'-shards' and test='auto') is distinct from 'm:1,p:2,m:1' then raise exception 'projéteis'; end if;
    delete from public.rolls where mesa='arton-1515' and id=rid;
    if exists (select 1 from public.combat_targets where roll_id=rid) then raise exception 'alvo órfão'; end if;
end
$$;
