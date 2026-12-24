-- Retirar a ficha da mesa: o contrário de "Aplicar na mesa". O personagem sai da lista da mesa e volta a ser só o
-- rascunho no Criador (`character_builds.published_rev` nulo), com o build e todas as escolhas intactos.
--
-- A versão que estava na mesa vai para `sheet_versions`, como em qualquer publicação, e o estado do personagem (PV,
-- condições, recursos) fica em `character_state`: aplicar de novo volta de onde parou.
--
-- Devolve 'ok', 'missing' (não há ficha com esse slug) ou 'no-build' (ficha importada, sem personagem no Criador: não há
-- rascunho para onde voltar, e retirá-la a deixaria sem caminho de volta pela tela).
create function public.withdraw_sheet(p_mesa text, p_slug text)
returns text
language plpgsql
set search_path = ''
as $$
declare
    v_build uuid;
begin
    select b.id into v_build
    from public.sheets s left join public.character_builds b on b.id = s.build_id and b.mesa = s.mesa
    where s.mesa = p_mesa and s.slug = p_slug
    for update of s;
    if not found then
        return 'missing';
    end if;
    if v_build is null then
        return 'no-build';
    end if;

    perform public.archive_sheet(p_mesa, p_slug);
    delete from public.sheet_drafts where mesa = p_mesa and slug = p_slug;
    delete from public.sheets where mesa = p_mesa and slug = p_slug;
    update public.character_builds set published_rev = null where id = v_build;
    -- "Fulano publicou a ficha" levaria a uma ficha que não existe mais.
    delete from public.mesa_events
    where mesa = p_mesa and kind in ('sheet-published', 'sheet-assigned') and data->>'slug' = p_slug;
    return 'ok';
end
$$;

revoke all on function public.withdraw_sheet(text, text) from public, anon, authenticated;
grant execute on function public.withdraw_sheet(text, text) to service_role;

-- Quem está com a ficha aberta, ou com a lista na tela, fica sabendo na hora.
create function public.broadcast_sheet_withdrawn()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    perform realtime.send(jsonb_build_object('slug', old.slug, 'name', old.name),
        'withdrawn', 'mesa:' || old.mesa || ':sheets', true);
    return null;
end
$$;

revoke all on function public.broadcast_sheet_withdrawn() from public, anon, authenticated;

create trigger sheets_withdrawn after delete on public.sheets
    for each row execute function public.broadcast_sheet_withdrawn();
