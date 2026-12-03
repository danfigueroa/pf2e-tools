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
