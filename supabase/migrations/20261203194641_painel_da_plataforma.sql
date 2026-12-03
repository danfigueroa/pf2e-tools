-- Painel da plataforma: estatísticas, lista de contas e vitalícios concedidos pelo admin.
-- Tudo só para o service_role; o servidor confere `platform_admins` antes de chamar.

-- O nome de usuário sai do `app_metadata` (só o servidor escreve; o `user_metadata` o próprio usuário muda),
-- não do e-mail: uma conta antiga pode trocar o `@covil.local` por um e-mail real sem mudar de nome, e o
-- e-mail de quem entrou por código nunca aparece para os outros membros.
create function public.account_username(p_email text, p_app jsonb) returns text
language sql immutable set search_path = '' as $$
    select coalesce(nullif(p_app->>'username', ''),
        case when p_email like '%@covil.local' then split_part(p_email, '@', 1) end)
$$;
revoke all on function public.account_username(text, jsonb) from public, anon, authenticated;

create or replace function public.trophy_ranking(p_mesa text) returns jsonb
language sql stable security definer set search_path = '' as $$
    select coalesce(jsonb_agg(jsonb_build_object(
        'userId', mm.user_id,
        'role', mm.role,
        'displayName', mm.display_name,
        'username', public.account_username(u.email, u.raw_app_meta_data),
        'trophies', coalesce((
            select jsonb_agg(jsonb_build_object('id', t.trophy_id, 'at', t.unlocked_at) order by t.unlocked_at)
            from public.account_trophies t where t.user_id = mm.user_id
        ), '[]'::jsonb)
    ) order by mm.joined_at), '[]'::jsonb)
    from public.mesa_members mm
    join auth.users u on u.id = mm.user_id
    where mm.mesa = p_mesa and not coalesce(u.is_anonymous, false)
$$;

create or replace function public.member_names(p_mesa text, p_ids uuid[]) returns jsonb
language sql stable security definer set search_path = '' as $$
    select coalesce(jsonb_object_agg(u.id, coalesce(nullif(mm.display_name, ''),
        public.account_username(u.email, u.raw_app_meta_data), '#' || left(u.id::text, 8))), '{}'::jsonb)
    from auth.users u
    left join public.mesa_members mm on mm.user_id = u.id and mm.mesa = p_mesa
    where u.id = any (p_ids)
$$;

create or replace function public.table_identities(p_mesa text) returns table(id uuid, username text, anonymous boolean)
language sql stable security definer set search_path = '' as $$
    select u.id, coalesce(public.account_username(u.email, u.raw_app_meta_data),
            nullif(left(u.raw_user_meta_data->>'display_name', 40), ''), '#' || left(u.id::text, 8)),
        coalesce(u.is_anonymous, false)
    from public.mesa_members m join auth.users u on u.id = m.user_id where m.mesa = p_mesa
$$;

-- O histórico de vitalícios registra QUAL admin mudou (pelo painel); no SQL Editor segue o usuário do banco.
create or replace function public.audit_lifetime() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
    if old.lifetime_reason is distinct from new.lifetime_reason then
        insert into public.lifetime_history(user_id, previous_reason, reason, operator)
        values (new.user_id, old.lifetime_reason, new.lifetime_reason,
            coalesce(nullif(current_setting('covil.operator', true), ''), session_user));
    end if;
    return new;
end $$;

create function public.admin_set_lifetime(p_admin uuid, p_user uuid, p_reason text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
    if not exists (select from public.platform_admins where user_id = p_admin) then return false; end if;
    perform set_config('covil.operator', 'admin:' || p_admin::text, true);
    update public.account_access set lifetime_reason = nullif(trim(p_reason), '') where user_id = p_user;
    return found;
end $$;
revoke all on function public.admin_set_lifetime(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.admin_set_lifetime(uuid, uuid, text) to service_role;

-- Situação de uma conta, na mesma ordem de prioridade do `account_status`.
create function public.account_kind(a public.account_access) returns text
language sql stable set search_path = '' as $$
    select case
        when a.lifetime_reason is not null then 'lifetime'
        when a.paid_until > now() then 'paying'
        when a.trial_until > now() then 'trial'
        else 'expired' end
$$;
revoke all on function public.account_kind(public.account_access) from public, anon, authenticated;

create function public.platform_stats() returns jsonb
language sql stable security definer set search_path = '' as $$
with acc as (
    select a.*, public.account_kind(a) as kind, u.created_at,
        (select max(m.last_seen) from public.mesa_members m where m.user_id = a.user_id) as seen
    from public.account_access a join auth.users u on u.id = a.user_id
    where u.deleted_at is null
), real_members as (
    select m.* from public.mesa_members m join auth.users u on u.id = m.user_id where not coalesce(u.is_anonymous, false)
), ms as (select (extract(epoch from now()) * 1000)::bigint as t)
select jsonb_build_object(
    'billingTest', (select billing_test from public.saas_settings),
    'accounts', jsonb_build_object(
        'total', (select count(*) from acc),
        'lifetime', (select count(*) from acc where kind = 'lifetime'),
        'founders', (select count(*) from acc where lifetime_reason = 'fundador'),
        'paying', (select count(*) from acc where kind = 'paying'),
        'trial', (select count(*) from acc where kind = 'trial'),
        'expired', (select count(*) from acc where kind = 'expired'),
        'new7', (select count(*) from acc where created_at > now() - interval '7 days'),
        'new30', (select count(*) from acc where created_at > now() - interval '30 days'),
        'active7', (select count(*) from acc where seen > now() - interval '7 days'),
        'active30', (select count(*) from acc where seen > now() - interval '30 days'),
        'unconfirmed', (select count(*) from auth.users where not coalesce(is_anonymous, false)
            and email_confirmed_at is null and deleted_at is null),
        'anonymous', (select count(*) from auth.users where coalesce(is_anonymous, false))
    ),
    'plans', (select coalesce(jsonb_object_agg(plan, n), '{}'::jsonb)
        from (select plan, count(*) as n from acc where kind = 'paying' and plan is not null group by plan) p),
    'lifetimeReasons', (select coalesce(jsonb_object_agg(lifetime_reason, n), '{}'::jsonb)
        from (select lifetime_reason, count(*) as n from acc where lifetime_reason is not null group by 1) r),
    'signups', (select jsonb_agg(jsonb_build_object('day', d::date, 'n',
            (select count(*) from acc where created_at >= d and created_at < d + interval '1 day')) order by d)
        from generate_series(date_trunc('day', now()) - interval '29 days', date_trunc('day', now()), interval '1 day') d),
    'tables', jsonb_build_object(
        'total', (select count(*) from public.mesas),
        'created', (select count(*) from public.mesas where created_by is not null),
        'new30', (select count(*) from public.mesas where created_at > now() - interval '30 days'),
        'members', (select count(distinct user_id) from real_members),
        'gms', (select count(distinct user_id) from real_members where role = 'gm')
    ),
    'activity', jsonb_build_object(
        'rolls30', (select count(*) from public.rolls, ms where at > ms.t - 30 * 86400000::bigint),
        'sessions30', (select count(*) from public.mesa_sessions, ms where started_at > ms.t - 30 * 86400000::bigint),
        'sheets', (select count(*) from public.sheets),
        'builds', (select count(*) from public.character_builds where deleted_at is null),
        'wikiPages', (select count(*) from public.wiki_pages where deleted_at is null),
        'maps', (select count(*) from public.maps)
    ),
    'perTable', (select coalesce(jsonb_agg(t order by t->>'lastSeen' desc nulls last), '[]'::jsonb) from (
        select jsonb_build_object(
            'id', s.id, 'name', s.name, 'createdAt', s.created_at, 'userCreated', s.created_by is not null,
            'members', (select count(*) from real_members m where m.mesa = s.id),
            'gms', (select count(*) from real_members m where m.mesa = s.id and m.role = 'gm'),
            'rolls30', (select count(*) from public.rolls r, ms where r.mesa = s.id and r.at > ms.t - 30 * 86400000::bigint),
            'lastSeen', (select max(m.last_seen) from real_members m where m.mesa = s.id)
        ) as t from public.mesas s) x)
)
$$;
revoke all on function public.platform_stats() from public, anon, authenticated;
grant execute on function public.platform_stats() to service_role;

-- Uma página da lista de contas, filtrada por texto (usuário, e-mail ou id) e situação.
create function public.platform_accounts(p_query text, p_kind text, p_offset int, p_limit int) returns jsonb
language sql stable security definer set search_path = '' as $$
with rows as (
    select a.user_id, public.account_kind(a) as kind, a.lifetime_reason, a.trial_until, a.paid_until, a.plan,
        a.stripe_customer is not null as has_customer, u.email, u.created_at,
        public.account_username(u.email, u.raw_app_meta_data) as username,
        nullif(u.raw_user_meta_data->>'display_name', '') as display_name,
        exists (select from public.platform_admins p where p.user_id = a.user_id) as admin
    from public.account_access a join auth.users u on u.id = a.user_id
    where u.deleted_at is null
), hit as (
    select * from rows
    where (coalesce(p_kind, '') in ('', 'all') or kind = p_kind)
      and (coalesce(trim(p_query), '') = '' or username ilike '%' || trim(p_query) || '%'
        or (email not like '%@covil.local' and email ilike '%' || trim(p_query) || '%')
        or user_id::text = lower(trim(p_query)))
)
select jsonb_build_object(
    'total', (select count(*) from hit),
    'accounts', coalesce((select jsonb_agg(jsonb_build_object(
        'id', h.user_id, 'kind', h.kind, 'lifetimeReason', h.lifetime_reason, 'trialUntil', h.trial_until,
        'paidUntil', h.paid_until, 'plan', h.plan, 'hasCustomer', h.has_customer, 'createdAt', h.created_at,
        'username', h.username, 'displayName', h.display_name, 'admin', h.admin,
        'email', case when h.email like '%@covil.local' then null else h.email end,
        'lastSeen', (select max(m.last_seen) from public.mesa_members m where m.user_id = h.user_id),
        'tables', (select coalesce(jsonb_agg(jsonb_build_object('id', m.mesa, 'name', s.name, 'role', m.role) order by s.name), '[]'::jsonb)
            from public.mesa_members m join public.mesas s on s.id = m.mesa where m.user_id = h.user_id)
    ) order by h.created_at desc) from (
        select * from hit order by created_at desc
        offset greatest(coalesce(p_offset, 0), 0) limit least(greatest(coalesce(p_limit, 50), 1), 100)
    ) h), '[]'::jsonb)
)
$$;
revoke all on function public.platform_accounts(text, text, int, int) from public, anon, authenticated;
grant execute on function public.platform_accounts(text, text, int, int) to service_role;
