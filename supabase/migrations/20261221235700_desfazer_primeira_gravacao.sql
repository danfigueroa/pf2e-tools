-- A primeira gravação de um personagem (PV, escudo ou reações nunca tocados) tem "antes" nulo, e o desfazer era recusado.
-- O aparelho manda em `restore` o valor equivalente ao campo ausente; o desfazer grava esse valor.
create or replace function public.undo_combat_changes(p_mesa text, p_user uuid, p_key text)
returns jsonb language plpgsql set search_path = '' as $$
declare
    a public.combat_applications%rowtype;
    inverse jsonb;
    result jsonb;
begin
    if not exists (select 1 from public.mesa_members where mesa = p_mesa and user_id = p_user and role = 'gm')
        then return '{"status":"forbidden"}'; end if;
    select * into a from public.combat_applications where mesa = p_mesa and key = p_key for update;
    if not found then return '{"status":"invalid"}'; end if;
    if a.undone_at is not null then return '{"status":"duplicate"}'; end if;
    select jsonb_agg((x - 'restore') || jsonb_build_object('before', x->'after',
            'after', coalesce(nullif(x->'before', 'null'::jsonb), x->'restore', 'null'::jsonb))) into inverse
        from jsonb_array_elements(a.changes) x;
    -- Reaplicar o inverso usa as mesmas conferências; a chave própria impede desfazer duas vezes.
    result := public.apply_combat_changes(p_mesa, p_user, left('undo.' || p_key, 80), a.map_key, inverse);
    if result->>'status' = 'applied' then
        update public.combat_applications set undone_at = now(), undone_by = p_user where mesa = p_mesa and key = p_key;
    end if;
    return result;
end
$$;
revoke all on function public.undo_combat_changes(text, uuid, text) from public, anon, authenticated;
grant execute on function public.undo_combat_changes(text, uuid, text) to service_role;
