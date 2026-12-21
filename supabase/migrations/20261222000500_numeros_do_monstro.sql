-- O PV do monstro e os campos de mapa privado só saem, crus, no canal do mestre (`mesa:<mesa>:gm:map:<id>`).
-- A mesa recebe o PV em doze avos, no evento `wound`: basta para a barra e a palavra ("Ferido"), sem o número.
-- Evento NOVO de propósito: um app antigo aberto pelo mestre leria os doze avos como PV e gravaria isso no encontro.
create function public.masked_hp(p_hp jsonb) returns jsonb language sql immutable set search_path = '' as $$
    select jsonb_build_object('max', 12, 'temp', 0, 'current',
        case when c <= 0 then 0 when c >= m then 12 else least(11, ceil(12 * c / m)) end)
    from (select coalesce((p_hp->>'current')::numeric, 0) c, greatest(1, coalesce((p_hp->>'max')::numeric, 1)) m) x
$$;
revoke all on function public.masked_hp(jsonb) from public, anon, authenticated;
grant execute on function public.masked_hp(jsonb) to service_role;

create or replace function public.broadcast_map_field()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    r public.map_fields%rowtype;
    v_rev bigint;
    v_private boolean;
    tok jsonb;
    message jsonb;
begin
    if tg_op = 'DELETE' then r := old; else r := new; end if;
    -- Apagar o mapa leva os campos junto (cascade): não há quem avisar campo a campo.
    select rev, private into v_rev, v_private from public.maps where id = r.map_id;
    if not found then return null; end if;
    message := case when tg_op = 'DELETE' then jsonb_build_object('field', r.field, 'value', null, 'rev', v_rev)
        else jsonb_build_object('field', r.field, 'value', r.value, 'updatedAt', r.updated_at, 'rev', v_rev) end;
    if v_private then
        perform realtime.send(message, 'field', 'mesa:' || r.mesa || ':gm:map:' || r.map_id, true);
    elsif r.field like 'hp:%' and tg_op <> 'DELETE' then
        select value into tok from public.map_fields where map_id = r.map_id and field = 'tok:' || substr(r.field, 4);
        if coalesce(tok->>'companionOf', '') <> '' then
            -- Companheiro de um personagem (Animated Armor) não é segredo do mestre.
            perform realtime.send(message, 'field', 'mesa:' || r.mesa || ':map:' || r.map_id, true);
        else
            perform realtime.send(message, 'field', 'mesa:' || r.mesa || ':gm:map:' || r.map_id, true);
            perform realtime.send(message || jsonb_build_object('value', public.masked_hp(r.value)),
                'wound', 'mesa:' || r.mesa || ':map:' || r.map_id, true);
        end if;
    else
        perform realtime.send(message, 'field', 'mesa:' || r.mesa || ':map:' || r.map_id, true);
    end if;
    -- O nome e a imagem aparecem na lista de mapas.
    if tg_op <> 'DELETE' and r.field = 'meta' then
        perform realtime.send(jsonb_build_object('id', r.map_id), 'changed', 'mesa:' || r.mesa || ':maps', true);
    end if;
    return null;
end
$$;

create policy "canal do mestre é só do mestre" on realtime.messages as restrictive for select to authenticated
    using (split_part((select realtime.topic()), ':', 3) <> 'gm' or exists (
        select 1 from public.mesa_members mm
        where mm.user_id = (select auth.uid()) and mm.role = 'gm' and mm.mesa = split_part((select realtime.topic()), ':', 2)));
