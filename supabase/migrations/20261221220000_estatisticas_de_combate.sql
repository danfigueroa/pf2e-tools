-- Estatísticas de combate por dia de jogo e personagem que rolou, só de rolagens com a sessão iniciada.
-- Conta o que o mestre APLICOU (o resultado público de cada impacto) e desconta o desfeito: um impacto cuja aplicação
-- foi desfeita sai inteiro. Separa dano aplicado, PV realmente perdidos, temporários consumidos e excesso.
create function public.combat_stats(p_mesa text)
returns jsonb language sql stable set search_path = '' as $$
    with acts as (
        select a.roll_id, a.result, x.slug, x.roll, public.diary_day(x.at) as day,
            (x.roll ? 'check' or x.roll ? 'rays') as attack
        from public.combat_actions a join public.rolls x on x.mesa = a.mesa and x.id = a.roll_id
        where a.mesa = p_mesa and x.in_session and x.slug is not null and a.result ? 'public'
    ), impacts as (
        select acts.*, p.key, p.list from acts, jsonb_each(acts.result->'public') p(key, list)
        where not exists (select 1 from public.combat_applications c where c.mesa = p_mesa and c.key = p.key and c.undone_at is not null)
    ), targets as (
        select day, slug, attack, t->>'degree' as degree, coalesce((t->>'damage')::integer, 0) as damage
        from impacts, jsonb_array_elements(impacts.list) t
    ), lost as (
        select i.day, i.slug,
            sum(greatest(0, coalesce((ch->'before'->>'current')::integer - (ch->'after'->>'current')::integer, 0))) as hp,
            sum(greatest(0, coalesce((ch->'before'->>'temp')::integer - (ch->'after'->>'temp')::integer, 0))) as temp
        from impacts i join public.combat_applications c on c.mesa = p_mesa and c.key = i.key and c.undone_at is null,
            jsonb_array_elements(c.changes) ch
        where ch->>'kind' = 'npc' or ch->>'field' = 'hp'
        group by i.day, i.slug
    ), totals as (
        select day, slug,
            count(*) filter (where attack) as attacks,
            count(*) filter (where attack and degree in ('success', 'critSuccess')) as hits,
            count(*) filter (where attack and degree = 'critSuccess') as crits,
            count(*) filter (where not attack and degree is not null) as saves,
            count(*) filter (where not attack and degree in ('fail', 'critFail')) as "saveFails",
            sum(damage) as damage
        from targets group by day, slug
    )
    select coalesce(jsonb_agg(jsonb_build_object('day', t.day, 'slug', t.slug, 'attacks', t.attacks, 'hits', t.hits,
        'crits', t.crits, 'saves', t.saves, 'saveFails', t."saveFails", 'damage', t.damage,
        'hpLost', coalesce(l.hp, 0), 'tempLost', coalesce(l.temp, 0),
        'overkill', greatest(0, t.damage - coalesce(l.hp, 0) - coalesce(l.temp, 0))) order by t.day, t.slug), '[]'::jsonb)
    from totals t left join lost l on l.day = t.day and l.slug = t.slug
$$;
revoke all on function public.combat_stats(text) from public, anon, authenticated;
grant execute on function public.combat_stats(text) to service_role;
