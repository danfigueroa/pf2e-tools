-- Executado apenas pelo check-migrations --fichas, em BEGIN ... ROLLBACK: retirar a ficha da mesa.
do $$
declare
    who uuid := gen_random_uuid();
    build uuid;
begin
    if has_function_privilege('authenticated','public.withdraw_sheet(text,text)','EXECUTE')
        or not has_function_privilege('service_role','public.withdraw_sheet(text,text)','EXECUTE') then raise exception 'Grant indevido'; end if;
    insert into auth.users(id,email) values (who,'teste-'||who||'@example.test');
    insert into public.character_builds(mesa,slug,owner_id,name,level,state,rules_version,published_rev)
        values ('arton-1515','teste-retirar',who,'Teste Retirar',1,'{}','',1) returning id into build;
    insert into public.sheets(mesa,slug,json,name,level,published_at,build_id,owner_id)
        values ('arton-1515','teste-retirar','{}','Teste Retirar',1,1,build,who),
               ('arton-1515','teste-importada','{}','Teste Importada',1,1,null,who);
    insert into public.character_state(mesa,slug,field,data,updated_at) values ('arton-1515','teste-retirar','hp','{"current":3}',1);

    if public.withdraw_sheet('casa-do-gordo','teste-retirar') <> 'missing' then raise exception 'Outra mesa'; end if;
    if public.withdraw_sheet('arton-1515','teste-importada') <> 'no-build'
        or not exists(select from public.sheets where slug='teste-importada') then raise exception 'Importada'; end if;
    if public.withdraw_sheet('arton-1515','teste-retirar') <> 'ok' then raise exception 'Retirar'; end if;
    if exists(select from public.sheets where slug='teste-retirar') then raise exception 'A ficha ficou'; end if;
    if not exists(select from public.character_builds where id=build and published_rev is null and owner_id=who) then raise exception 'Rascunho'; end if;
    if (select count(*) from public.sheet_versions where slug='teste-retirar') <> 1 then raise exception 'Histórico'; end if;
    if exists(select from public.mesa_events where mesa='arton-1515' and data->>'slug'='teste-retirar') then raise exception 'Notificações'; end if;
    if not exists(select from public.character_state where slug='teste-retirar') then raise exception 'Estado do personagem'; end if;
    if public.withdraw_sheet('arton-1515','teste-retirar') <> 'missing' then raise exception 'De novo'; end if;
end $$;
\echo 'Retirar a ficha da mesa: conferido.'
