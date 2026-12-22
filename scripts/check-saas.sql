-- Executado apenas pelo check-migrations --saas, em BEGIN ... ROLLBACK.
do $$
declare
    gm uuid := gen_random_uuid();
    player uuid := gen_random_uuid();
    anon_id uuid := gen_random_uuid();
    request_key uuid := gen_random_uuid();
    table_id text;
    code text := replace(gen_random_uuid()::text,'-','');
    acc jsonb;
    reserved jsonb;
begin
    if exists(select from auth.users u left join public.account_access a on a.user_id=u.id
              where not coalesce(u.is_anonymous,false) and u.email_confirmed_at is not null and u.deleted_at is null and a.user_id is null) then
        raise exception 'Conta confirmada sem registro de acesso';
    end if;
    if has_any_column_privilege('authenticated','public.mesa_members','INSERT')
        or has_any_column_privilege('authenticated','public.mesa_members','UPDATE')
        or has_table_privilege('authenticated','public.account_access','UPDATE')
        or has_function_privilege('authenticated','public.create_owned_table(uuid,uuid,text)','EXECUTE') then
        raise exception 'Grant indevido';
    end if;
    insert into auth.users(id,email,is_anonymous) values
        (gm,'teste-'||gm||'@example.test',false),(player,'teste-'||player||'@example.test',false),(anon_id,null,true);
    if public.account_status(gm) is not null or public.account_status(anon_id) is not null then raise exception 'Conta não confirmada com acesso'; end if;
    update auth.users set email_confirmed_at=now() where id in (gm,player);
    update public.saas_settings set billing_test=true where singleton;
    acc := public.account_status(gm);
    if acc is null or not (acc->>'active')::boolean or (acc->>'lifetime')::boolean or
       (acc->>'trialUntil')::timestamptz <> now()+interval '168 hours' then raise exception 'Teste de sete dias incorreto'; end if;
    table_id := public.create_owned_table(gm,request_key,'teste-saas');
    if table_id is null or public.create_owned_table(gm,request_key,'teste-saas') <> table_id
       or not exists(select from public.mesa_members where mesa=table_id and user_id=gm and role='gm') then raise exception 'Criação transacional'; end if;
    insert into public.mesa_invites(code,mesa,role,expires_at) values(code,table_id,'player',now()+interval '1 day');
    perform * from public.accept_invite(code,player);
    perform * from public.accept_invite(code,player);
    if not exists(select from public.mesa_members where mesa=table_id and user_id=player and role='player') then raise exception 'Convite'; end if;
    if public.change_table_member(table_id,gm,gm,null) <> 'last' then raise exception 'Último GM'; end if;
    if public.change_table_member(table_id,player,gm,null) <> 'forbidden' then raise exception 'Papel da mesa'; end if;
    update public.account_access set trial_until=now()-interval '1 second' where user_id=gm;
    update auth.users set email_confirmed_at=now() where id=gm;
    if (public.account_status(gm)->>'active')::boolean or public.create_owned_table(gm,gen_random_uuid(),'teste-vencido') is not null then raise exception 'Acesso vencido'; end if;
    reserved := public.reserve_test_checkout(gm,'monthly');
    if reserved is null or reserved <> public.reserve_test_checkout(gm,'monthly') or public.reserve_test_checkout(gm,'annual') is not null then raise exception 'Reserva duplicada'; end if;
    update public.account_access set paid_until=now()+interval '1 month',plan='monthly' where user_id=gm;
    if not (public.account_status(gm)->>'active')::boolean then raise exception 'Assinatura paga'; end if;
    update public.account_access set lifetime_reason='teste-parceria',paid_until=null where user_id=gm;
    if not (public.account_status(gm)->>'lifetime')::boolean or not (public.account_status(gm)->>'active')::boolean
        or not exists(select from public.lifetime_history where user_id=gm and reason='teste-parceria') then raise exception 'Concessão vitalícia'; end if;
    update public.account_access set lifetime_reason=null where user_id=gm;
    if (public.account_status(gm)->>'active')::boolean then raise exception 'Revogação vitalícia'; end if;
    update public.saas_settings set billing_test=false where singleton;
    if not (public.account_status(gm)->>'active')::boolean then raise exception 'Piloto gratuito'; end if;
    raise notice 'OK: confirmação, 168 horas, GM, convites, tentativa repetida, vencimento, plano, vitalício, revogação e piloto.';
end $$;

-- Painel da plataforma (painel_da_plataforma).
do $$
declare
    admin_id uuid := (select user_id from public.platform_admins limit 1);
    target uuid := gen_random_uuid();
    stats jsonb;
    page jsonb;
begin
    insert into auth.users(id,email,is_anonymous,email_confirmed_at,raw_user_meta_data,raw_app_meta_data)
        values (target,'teste-'||target||'@example.test',false,now(),'{"username":"falso"}'::jsonb,'{}'::jsonb);
    if public.account_username('fulano@covil.local','{}') <> 'fulano' or public.account_username('a@b.com','{"username":"x"}') <> 'x'
       or public.account_username('a@b.com','{}') is not null then raise exception 'Nome de usuário'; end if;
    if public.admin_set_lifetime(target,target,'auto') then raise exception 'Não admin concedeu vitalício'; end if;
    if admin_id is null or not public.admin_set_lifetime(admin_id,target,'  parceria  ') then raise exception 'Admin não concedeu'; end if;
    if not exists(select from public.lifetime_history where user_id=target and reason='parceria' and operator='admin:'||admin_id) then
        raise exception 'Histórico sem o admin'; end if;
    perform public.admin_set_lifetime(admin_id,target,'');
    if (select lifetime_reason from public.account_access where user_id=target) is not null then raise exception 'Revogação pelo painel'; end if;
    stats := public.platform_stats();
    if (stats->'accounts'->>'total')::int < 1 or jsonb_array_length(stats->'signups') <> 30
       or (stats->'accounts'->>'trial')::int < 1 or jsonb_array_length(stats->'perTable') < 2 then raise exception 'Estatísticas: %', stats; end if;
    if exists(select from public.table_identities('arton-1515') where username='falso') then raise exception 'user_metadata virou usuário'; end if;
    page := public.platform_accounts(target::text,'all',0,50);
    if page->'accounts'->0->>'username' is not null then raise exception 'Usuário do user_metadata'; end if;
    if (page->>'total')::int <> 1 or page->'accounts'->0->>'email' is null or page->'accounts'->0->>'kind' <> 'trial' then raise exception 'Lista: %', page; end if;
    if (public.platform_accounts('','lifetime',0,500)->>'total')::int < 11
       or jsonb_array_length(public.platform_accounts('','all',0,500)->'accounts') > 100 then raise exception 'Filtro ou limite'; end if;
    if exists(select from jsonb_array_elements(public.platform_accounts('','lifetime',0,100)->'accounts') e where e->>'email' like '%@covil.local')
        then raise exception 'E-mail fictício exposto'; end if;
    raise notice 'OK: painel, vitalício pelo admin com histórico, filtros e nomes.';
end $$;

-- Conta e recuperação (conta_e_recuperacao).
do $$
declare
    gm uuid := gen_random_uuid(); player uuid := gen_random_uuid(); old uuid := gen_random_uuid(); alone uuid := gen_random_uuid();
    shared text; mine text; res jsonb; f text;
begin
    -- Toda conta antiga tem o nome reservado, no usuário certo.
    if exists(select from auth.users u where u.email like '%@covil.local' and u.email_confirmed_at is not null
        and public.account_login_email(split_part(u.email,'@',1)) is distinct from u.email::text) then raise exception 'Usuário antigo sem reserva'; end if;
    foreach f in array array['account_login_email(text)','account_email_taken(text)','check_account_password(uuid,text)','account_attempt(text,int,int)','account_deletion_blocks(uuid)','delete_account(uuid)'] loop
        if has_function_privilege('authenticated','public.'||f,'EXECUTE') or has_function_privilege('anon','public.'||f,'EXECUTE') then raise exception 'Grant em %', f; end if;
    end loop;
    if has_table_privilege('authenticated','public.account_usernames','SELECT') or has_table_privilege('authenticated','public.account_email_requests','SELECT') then raise exception 'Tabela exposta'; end if;
    insert into auth.users(id,email,is_anonymous,email_confirmed_at,encrypted_password) values
        (gm,gm||'@example.test',false,now(),extensions.crypt('senha-certa',extensions.gen_salt('bf'))),(player,player||'@example.test',false,now(),''),
        (alone,alone||'@example.test',false,now(),''),(old,'teste-reserva@covil.local',false,now(),'');
    if public.account_login_email('TESTE-reserva') <> 'teste-reserva@covil.local' then raise exception 'Reserva automática'; end if;
    update auth.users set email=old||'@example.test' where id=old;
    if public.account_login_email('teste-reserva') <> old||'@example.test' then raise exception 'Usuário depois do e-mail'; end if;
    if not public.check_account_password(gm,'senha-certa') or public.check_account_password(gm,'errada') or public.check_account_password(player,'') is not null then raise exception 'Senha'; end if;
    if not public.account_attempt('teste:a',2,60) or not public.account_attempt('teste:a',2,60) or public.account_attempt('teste:a',2,60) or not public.account_attempt('teste:b',2,60) then raise exception 'Limite'; end if;
    shared := public.create_owned_table(gm,gen_random_uuid(),'teste-dividida'); mine := public.create_owned_table(gm,gen_random_uuid(),'teste-sozinha');
    insert into public.mesa_members(mesa,user_id,role) values (shared,player,'player');
    res := public.delete_account(gm);
    if jsonb_array_length(res->'blocked') <> 1 or res->'blocked'->0->>'id' <> shared or not exists(select from public.mesas where id=mine) then raise exception 'Última GM: %', res; end if;
    update public.mesa_members set role='gm' where mesa=shared and user_id=player;
    res := public.delete_account(gm); -- comando à parte: na mesma expressão, os `exists` leriam o retrato de antes
    if not (res->>'deleted')::boolean or exists(select from public.mesas where id=mine) or not exists(select from public.mesas where id=shared)
        or exists(select from auth.users where id=gm) then raise exception 'Exclusão'; end if;
    insert into public.mesa_members(mesa,user_id,role) values ('arton-1515',alone,'player');
    res := public.delete_account(alone);
    if not (res->>'deleted')::boolean or not exists(select from public.mesas where id='arton-1515') then raise exception 'Exclusão de jogador'; end if;
    if not (public.delete_account((select user_id from public.platform_admins limit 1))->>'admin')::boolean then raise exception 'Admin excluído'; end if;
    raise notice 'OK: usuário reservado, senha, limite, última GM, exclusão e grants.';
end $$;
