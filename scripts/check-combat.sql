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
    -- Aplicação transacional: monstro m e PC p no mesmo impacto.
    update public.encounters set state = jsonb_set(state, '{combatants,1}',
        '{"id":"m","kind":"npc","current":40,"temp":3,"shield":{"hp":20,"raised":true}}') where mesa='arton-1515' and map_key=mk;
    insert into public.character_state(mesa,slug,field,data,updated_at) values ('arton-1515','teste-combate','hp','{"current":30,"temp":0}',1);
    payload := '[{"kind":"npc","id":"m","before":{"current":40,"temp":3,"shieldHp":20},"after":{"current":33,"temp":0,"shieldHp":10}},
        {"kind":"pc","slug":"teste-combate","field":"hp","before":{"current":30,"temp":0},"after":{"current":22,"temp":0}}]';
    if public.apply_combat_changes('arton-1515',player,'teste-a',mk,payload)->>'status' <> 'forbidden' then raise exception 'jogador aplicou'; end if;
    answer := public.apply_combat_changes('arton-1515',gm,'teste-a',mk,payload);
    if answer->>'status' <> 'applied' or (answer #>> '{fields,teste-combate/hp}') is null then raise exception 'não aplicou: %', answer; end if;
    -- blockSpent nunca gravado compara como null.
    if public.apply_combat_changes('arton-1515',gm,'teste-d',mk,'[{"kind":"npc","id":"m","before":{"blockSpent":null},"after":{"blockSpent":true}}]')->>'status' <> 'applied'
        then raise exception 'campo ausente'; end if;
    if public.apply_combat_changes('arton-1515',gm,'teste-a',mk,payload)->>'status' <> 'duplicate' then raise exception 'reaplicou'; end if;
    if (select state #>> '{combatants,1,current}' || '/' || (state #>> '{combatants,1,shield,hp}') from public.encounters
        where mesa='arton-1515' and map_key=mk) <> '33/10' then raise exception 'monstro'; end if;
    if (select data->>'current' from public.character_state where mesa='arton-1515' and slug='teste-combate' and field='hp') <> '22'
        then raise exception 'personagem'; end if;
    -- Outro impacto calculado sobre o valor velho: conflito, nada muda.
    answer := public.apply_combat_changes('arton-1515',gm,'teste-b',mk,payload);
    if answer->>'status' <> 'conflict' or jsonb_array_length(answer->'targets') <> 2 then raise exception 'conflito: %', answer; end if;
    if exists (select 1 from public.combat_applications where key='teste-b') then raise exception 'registrou conflito'; end if;
    -- Cura concorrente no PC: o desfazer recusa e não mexe em ninguém.
    update public.character_state set data='{"current":25,"temp":0}' where mesa='arton-1515' and slug='teste-combate' and field='hp';
    if public.undo_combat_changes('arton-1515',gm,'teste-a')->>'status' <> 'conflict' then raise exception 'desfez sobre cura'; end if;
    if (select state #>> '{combatants,1,current}' from public.encounters where mesa='arton-1515' and map_key=mk) <> '33'
        then raise exception 'desfazer parcial'; end if;
    update public.character_state set data='{"current":22,"temp":0}' where mesa='arton-1515' and slug='teste-combate' and field='hp';
    if public.undo_combat_changes('arton-1515',gm,'teste-a')->>'status' <> 'applied' then raise exception 'não desfez'; end if;
    if public.undo_combat_changes('arton-1515',gm,'teste-a')->>'status' <> 'duplicate' then raise exception 'desfez duas vezes'; end if;
    if (select state #>> '{combatants,1,temp}' || '/' || (state #>> '{combatants,1,shield,hp}') from public.encounters
        where mesa='arton-1515' and map_key=mk) <> '3/20' then raise exception 'restauração do monstro'; end if;
    if (select data->>'current' from public.character_state where mesa='arton-1515' and slug='teste-combate' and field='hp') <> '30'
        then raise exception 'restauração do personagem'; end if;
    if public.apply_combat_changes('arton-1515',gm,'teste-c',mk,'[{"kind":"npc","id":"m","before":{"maxHp":1},"after":{"maxHp":999}}]')->>'status' <> 'invalid'
        then raise exception 'campo fora da lista'; end if;
    -- Memorial e fase da ação: dois impactos da mesma rolagem; desfeitos na ordem inversa.
    if public.apply_combat_changes('arton-1515',gm,rid||'.1',mk,'[{"kind":"npc","id":"m","before":{"current":40},"after":{"current":35}}]')->>'status' <> 'applied'
        or public.apply_combat_changes('arton-1515',gm,rid||'.2',mk,'[{"kind":"npc","id":"m","before":{"current":35},"after":{"current":30}}]')->>'status' <> 'applied'
        then raise exception 'impactos'; end if;
    if not exists (select 1 from public.combat_actions where roll_id=rid and phase='applied'
        and result->'applications' ? (rid||'.1') and result #>> array['applications',rid||'.2','changes','0','after','current'] = '30')
        then raise exception 'memorial'; end if;
    if public.undo_combat_changes('arton-1515',gm,rid||'.2')->>'status' <> 'applied' then raise exception 'desfazer impacto'; end if;
    if (select phase from public.combat_actions where roll_id=rid) <> 'applied' then raise exception 'fase parcial'; end if;
    if public.undo_combat_changes('arton-1515',gm,rid||'.1')->>'status' <> 'applied' then raise exception 'desfazer impacto 1'; end if;
    if not exists (select 1 from public.combat_actions where roll_id=rid and phase='undone'
        and result #>> array['applications',rid||'.1','undoneBy'] = gm::text) then raise exception 'fase desfeita'; end if;
    -- Resultado público: nome vem do encontro; jogador não grava; alvo fora da ação e grau inválido recusados.
    update public.encounters set state = jsonb_set(jsonb_set(state, '{combatants,1,name}', '"Ogro"'), '{combatants,0,name}', '"Ana"') where mesa='arton-1515' and map_key=mk;
    if public.note_combat_result('arton-1515',player,rid||'.1','[{"id":"m","degree":"success","damage":12}]') then raise exception 'jogador publicou'; end if;
    if public.note_combat_result('arton-1515',gm,rid||'.1','[{"id":"x","damage":12}]') then raise exception 'alvo fora'; end if;
    if public.note_combat_result('arton-1515',gm,rid||'.1','[{"id":"m","degree":"great","damage":12}]') then raise exception 'grau inválido'; end if;
    if not public.note_combat_result('arton-1515',gm,rid||'.1','[{"id":"m","degree":"success","damage":12},{"id":"p","damage":0}]')
        then raise exception 'não publicou'; end if;
    answer := public.combat_results('arton-1515',player);
    if answer #>> array['0','public',rid||'.1','0','name'] <> 'Ogro' or answer #>> array['0','public',rid||'.1','1','damage'] <> '0'
        or answer::text ~ '"current"|"ac"|"before"' then raise exception 'público: %', answer; end if;
    if jsonb_array_length(public.combat_results('arton-1515',gen_random_uuid())) <> 0 then raise exception 'estranho leu'; end if;
    -- Bloqueio pedido ao dono da ficha: monstro não é pedido; jogador não pede; primeira resposta vale; estranho não responde.
    if public.request_combat_block('arton-1515',gm,rid||'.1','m',10) then raise exception 'bloqueio de monstro'; end if;
    if public.request_combat_block('arton-1515',player,rid||'.1','p',10) then raise exception 'jogador pediu'; end if;
    if not public.request_combat_block('arton-1515',gm,rid||'.1','p',10) then raise exception 'pedido'; end if;
    if (select count(*) from public.combat_block_requests('arton-1515',player,'teste-combate',null)) <> 1
        or (select count(*) from public.combat_block_requests('arton-1515',gm,null,rid||'.1')) <> 1
        or (select count(*) from public.combat_block_requests('arton-1515',gen_random_uuid(),'teste-combate',null)) <> 0
        then raise exception 'lista de bloqueio'; end if;
    if public.answer_combat_block('arton-1515',gen_random_uuid(),rid||'.1','p','block') is not null then raise exception 'estranho respondeu'; end if;
    if public.answer_combat_block('arton-1515',player,rid||'.1','p','block') <> 'block'
        or public.answer_combat_block('arton-1515',gm,rid||'.1','p','take') <> 'block' then raise exception 'primeira resposta'; end if;
    -- Ataque de monstro (privado, sem combat_targets): título próprio, só ficha com dono, só GM.
    if public.request_combat_block('arton-1515',player,'abc-1','p',7,'teste-combate','Garra') then raise exception 'jogador pediu (monstro)'; end if;
    if public.request_combat_block('arton-1515',gm,'abc-1','p',7,'teste-sem-ficha','Garra') then raise exception 'sem ficha'; end if;
    if not public.request_combat_block('arton-1515',gm,'abc-1','p',7,'teste-combate','Garra') then raise exception 'pedido de monstro'; end if;
    if not exists (select 1 from public.combat_block_requests('arton-1515',player,'teste-combate',null) x where x.key='abc-1' and x.title='Garra' and x.damage=7)
        then raise exception 'pedido de monstro na ficha'; end if;
    if public.answer_combat_block('arton-1515',player,'abc-1','p','take') <> 'take' then raise exception 'resposta (monstro)'; end if;
    -- Salvaguarda contra monstro: só GM pede, só ficha com dono, CD só para o GM, primeira resposta vale, retirada poupa a respondida.
    if public.request_monster_saves('arton-1515',player,'mon-1','Sopro','reflex',30,'[{"id":"p","slug":"teste-combate"}]') is not null
        then raise exception 'jogador pediu salvaguarda'; end if;
    if public.request_monster_saves('arton-1515',gm,'mon-1','Sopro','reflex',30,
        '[{"id":"p","slug":"teste-combate"},{"id":"x","slug":"teste-sem-ficha"}]') <> 1 then raise exception 'pedido de salvaguarda'; end if;
    if not exists (select 1 from public.monster_saves('arton-1515',player,'teste-combate',null) x where x.roll_id='mon-1' and x.title='Sopro' and x.dc is null)
        or (select x.dc from public.monster_saves('arton-1515',gm,null,'mon-1') x) <> 30
        or exists (select 1 from public.monster_saves('arton-1515',player,null,'mon-1'))
        or exists (select 1 from public.monster_saves('arton-1515',gen_random_uuid(),'teste-combate',null)) then raise exception 'lista de salvaguarda'; end if;
    if public.answer_monster_save('arton-1515',gen_random_uuid(),'mon-1','p',5) is not null then raise exception 'estranho respondeu salvaguarda'; end if;
    answer := public.answer_monster_save('arton-1515',player,'mon-1','p',12);
    if answer is null or answer->>'bonus' <> '12' or (answer->>'die')::int not between 1 and 20
        or public.answer_monster_save('arton-1515',gm,'mon-1','p',99) is distinct from answer then raise exception 'resposta de salvaguarda'; end if;
    perform public.request_monster_saves('arton-1515',gm,'mon-2','Sopro','will',30,'[{"id":"p","slug":"teste-combate"}]');
    -- Rerrolagem: uma só, do dono ou do mestre, guarda o anterior; recusada depois de aplicada. Encerrar apaga o pedido.
    if public.reroll_combat_save('arton-1515',gen_random_uuid(),'mon-1','p',5) is not null
        or public.reroll_combat_save('arton-1515',player,'mon-2','p',5) is not null then raise exception 'rerrolagem indevida'; end if;
    if (public.reroll_combat_save('arton-1515',player,'mon-1','p',15)->'was') is distinct from answer
        or public.reroll_combat_save('arton-1515',player,'mon-1','p',15) is not null then raise exception 'rerrolagem'; end if;
    answer := public.reroll_combat_save('arton-1515',player,rid||'-save','p',11);
    if answer->>'bonus' <> '11' or answer->'was'->>'bonus' <> '10' then raise exception 'rerrolagem da ficha: %', answer; end if;
    perform public.request_monster_saves('arton-1515',gm,'mon-2',null,null,null,'[]');
    if exists (select 1 from public.combat_monster_saves where key = 'mon-2') then raise exception 'retirada'; end if;
    -- Cadeia: o segundo personagem só recebe depois de o primeiro responder sem sucesso crítico.
    insert into public.sheets(mesa,slug,owner_id,json,name,level,published_at) values ('arton-1515','teste-combate-2',player,'{}','Teste 2',1,42);
    perform public.request_monster_saves('arton-1515',gm,'mon-3','Raio','reflex',30,
        '[{"id":"p","slug":"teste-combate"},{"id":"q","slug":"teste-combate-2"}]',true);
    if exists (select 1 from public.monster_saves('arton-1515',player,'teste-combate-2',null))
        or (select count(*) from public.monster_saves('arton-1515',gm,null,'mon-3')) <> 2 then raise exception 'cadeia pediu cedo'; end if;
    update public.combat_monster_saves set response='{"die":10,"bonus":5}' where key='mon-3' and target_id='p';
    if not exists (select 1 from public.monster_saves('arton-1515',player,'teste-combate-2',null)) then raise exception 'cadeia não seguiu'; end if;
    update public.combat_monster_saves set response='{"die":20,"bonus":10}' where key='mon-3' and target_id='p';
    if exists (select 1 from public.monster_saves('arton-1515',player,'teste-combate-2',null)) then raise exception 'cadeia não parou'; end if;
    if public.save_is_critical('{"die":1,"bonus":50}',20) or not public.save_is_critical('{"die":10,"bonus":20}',20)
        or public.save_is_critical('{"die":9,"bonus":20}',20) then raise exception 'crítico'; end if;
    -- Cura no resultado público; o impacto desfeito some quando outro da mesma ação vale.
    if not public.note_combat_result('arton-1515',gm,rid||'.r1','[{"id":"p","damage":0,"healed":9}]')
        or public.note_combat_result('arton-1515',gm,rid||'.r1','[{"id":"p","damage":0,"healed":-1}]') then raise exception 'cura pública'; end if;
    if (select x->'public'->(rid||'.r1')->0->>'healed' from jsonb_array_elements(public.combat_results('arton-1515',player)) x
        where x->>'roll' = rid) is distinct from '9' then raise exception 'cura não apareceu: %', public.combat_results('arton-1515',player); end if;
    -- Pendências: a rolagem rid já tem aplicação e sai; uma nova do mesmo combate aparece; jogador não lê.
    insert into public.rolls(id,mesa,at,slug,roll) values (rid||'-p','arton-1515',50,'teste-combate',
        jsonb_build_object('id',rid||'-p','slug','teste-combate','targeting',jsonb_build_object('combatId',cid,'ids','["m"]'::jsonb)));
    if not exists (select 1 from jsonb_array_elements(public.combat_pending('arton-1515',gm,cid)) x where x->>'id' = rid||'-p' and (x->>'at')::int = 50)
        or exists (select 1 from jsonb_array_elements(public.combat_pending('arton-1515',gm,cid)) x where x->>'id' = rid)
        then raise exception 'pendências: %', public.combat_pending('arton-1515',gm,cid); end if;
    if jsonb_array_length(public.combat_pending('arton-1515',player,cid)) <> 0 then raise exception 'jogador leu pendências'; end if;
    -- Estatísticas: o impacto .1 foi desfeito e sai; o .3 conta com PV, temporários e grau.
    update public.rolls set in_session = true where mesa='arton-1515' and id=rid;
    if public.apply_combat_changes('arton-1515',gm,rid||'.3',mk,'[{"kind":"npc","id":"m","before":{"current":40,"temp":3},"after":{"current":35,"temp":0}}]')->>'status' <> 'applied'
        or not public.note_combat_result('arton-1515',gm,rid||'.3','[{"id":"m","degree":"success","damage":8}]') then raise exception 'impacto 3'; end if;
    answer := (select x from jsonb_array_elements(public.combat_stats('arton-1515')) x where x->>'slug' = 'teste-combate');
    if answer is null or (answer->>'damage')::int <> 8 or (answer->>'hpLost')::int <> 5 or (answer->>'tempLost')::int <> 3
        or (answer->>'overkill')::int <> 0 or (answer->>'saves')::int <> 1 or (answer->>'attacks')::int <> 0
        then raise exception 'estatísticas: %', answer; end if;
    delete from public.rolls where mesa='arton-1515' and id=rid;
    if exists (select 1 from public.combat_targets where roll_id=rid) then raise exception 'alvo órfão'; end if;
end
$$;
