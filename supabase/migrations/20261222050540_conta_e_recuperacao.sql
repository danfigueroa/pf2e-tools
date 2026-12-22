-- Conta madura: usuário reservado, e-mail para conta antiga, conferência de senha, limite de tentativas,
-- aceite dos termos e exclusão. Só acrescenta: nenhuma linha de auth.users muda aqui.

-- O nome de usuário continua entrando depois que a conta troca o `@covil.local` por um e-mail real, e ninguém
-- pode pegar o nome que ficou "livre".
create table public.account_usernames (
    username text primary key check (username ~ '^[a-z0-9][a-z0-9._-]{2,29}$'),
    user_id uuid not null unique references auth.users on delete cascade
);
alter table public.account_usernames enable row level security;
revoke all on public.account_usernames from public, anon, authenticated;
grant select on public.account_usernames to service_role;

insert into public.account_usernames(username, user_id)
select lower(public.account_username(u.email, u.raw_app_meta_data)), u.id
from auth.users u
where not coalesce(u.is_anonymous, false) and u.deleted_at is null and u.email_confirmed_at is not null
    and lower(public.account_username(u.email, u.raw_app_meta_data)) ~ '^[a-z0-9][a-z0-9._-]{2,29}$'
order by u.created_at
on conflict do nothing;

create function public.reserve_account_username() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
    -- Só conta confirmada: cadastro público com um `@covil.local` inventado nunca confirma e não reserva nome.
    if new.email like '%@covil.local' and new.email_confirmed_at is not null
        and split_part(new.email, '@', 1) ~ '^[a-z0-9][a-z0-9._-]{2,29}$' then
        insert into public.account_usernames(username, user_id) values (split_part(new.email, '@', 1), new.id)
        on conflict do nothing;
    end if;
    return new;
end $$;
revoke all on function public.reserve_account_username() from public, anon, authenticated;
create trigger covil_reserve_username after insert or update of email_confirmed_at on auth.users
for each row execute function public.reserve_account_username();

create function public.account_login_email(p_username text) returns text
language sql stable security definer set search_path = '' as $$
    select u.email::text from public.account_usernames n join auth.users u on u.id = n.user_id where n.username = lower(p_username)
$$;

create function public.account_email_taken(p_email text) returns boolean
language sql stable security definer set search_path = '' as $$
    select exists(select from auth.users where lower(email) = lower(p_email))
$$;

-- Verdadeiro/falso; nulo = conta sem senha (só Google). Não abre sessão nem passa pelo CAPTCHA do Auth.
create function public.check_account_password(p_user uuid, p_password text) returns boolean
language sql stable security definer set search_path = '' as $$
    select case when coalesce(encrypted_password, '') = '' then null
        else encrypted_password = extensions.crypt(p_password, encrypted_password) end
    from auth.users where id = p_user
$$;

-- Pedido de e-mail da conta antiga. Guarda só o hash do token: ler a tabela não dá o link.
create table public.account_email_requests (
    token_hash text primary key,
    user_id uuid not null unique references auth.users on delete cascade,
    email text not null check (length(email) between 5 and 254),
    expires_at timestamptz not null
);
alter table public.account_email_requests enable row level security;
revoke all on public.account_email_requests from public, anon, authenticated;
grant select, insert, update, delete on public.account_email_requests to service_role;

-- Tentativas por chave (conta, usuário digitado ou hash do IP). Vale entre as instâncias da Vercel.
create table public.account_attempts (
    key text not null,
    at timestamptz not null default now()
);
create index account_attempts_key on public.account_attempts(key, at);
create index account_attempts_at on public.account_attempts(at);
alter table public.account_attempts enable row level security;
revoke all on public.account_attempts from public, anon, authenticated;

create function public.account_attempt(p_key text, p_max int, p_seconds int) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
    perform pg_advisory_xact_lock(hashtextextended('account_attempt:' || p_key, 0));
    delete from public.account_attempts where at < now() - interval '1 day';
    if (select count(*) from public.account_attempts
        where key = p_key and at > now() - make_interval(secs => p_seconds)) >= p_max then return false; end if;
    insert into public.account_attempts(key) values (p_key);
    return true;
end $$;

-- Aceite dos termos: escrito pelo servidor, porque o user_metadata a própria pessoa edita.
alter table public.account_access add column terms_version text check (length(terms_version) <= 20), add column terms_at timestamptz;
create or replace function public.account_status(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
    select jsonb_build_object(
        'active', a.lifetime_reason is not null or not s.billing_test or a.trial_until > now() or coalesce(a.paid_until > now(),false),
        'lifetime', a.lifetime_reason is not null, 'trialUntil', a.trial_until,
        'hasCustomer', a.stripe_customer is not null, 'paidUntil', a.paid_until, 'plan', a.plan, 'billingTest', s.billing_test,
        'terms', a.terms_version
    ) from public.account_access a cross join public.saas_settings s where a.user_id = p_user;
$$;

-- Excluir a conta, tudo ou nada. Mesa em que a pessoa é a última GM e há mais gente barra a exclusão; mesa criada
-- por usuário (`m-…`) em que ela está sozinha some junto. As duas mesas originais nunca são apagadas daqui.
-- Fichas e textos nas outras mesas ficam sem dono (`on delete set null`).
create function public.account_deletion_blocks(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
    select case when exists(select from public.platform_admins where user_id = p_user) then '{"admin":true}'::jsonb
        else (select jsonb_build_object('blocked', jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name) order by s.name))
            from public.mesa_members m join public.mesas s on s.id = m.mesa
            where m.user_id = p_user and m.role = 'gm'
                and not exists(select from public.mesa_members g where g.mesa = m.mesa and g.user_id <> p_user and g.role = 'gm')
                and (m.mesa not like 'm-%' or exists(select from public.mesa_members o join auth.users u on u.id = o.user_id
                    where o.mesa = m.mesa and o.user_id <> p_user and not coalesce(u.is_anonymous, false)))
            having count(*) > 0) end
$$;

create function public.delete_account(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare blocked jsonb;
begin
    -- Trava as mesas: ninguém entra nem é promovido entre a conferência e a exclusão.
    perform 1 from public.mesas where id in (select mesa from public.mesa_members where user_id = p_user) order by id for update;
    blocked := public.account_deletion_blocks(p_user);
    if blocked is not null then return blocked; end if;
    delete from public.mesas s where s.id like 'm-%'
        and exists(select from public.mesa_members where mesa = s.id and user_id = p_user and role = 'gm')
        and not exists(select from public.mesa_members where mesa = s.id and user_id <> p_user);
    delete from auth.users where id = p_user;
    return jsonb_build_object('deleted', found);
end $$;

do $$
declare f text;
begin
    foreach f in array array['account_login_email(text)', 'account_email_taken(text)', 'check_account_password(uuid,text)',
        'account_attempt(text,int,int)', 'account_deletion_blocks(uuid)', 'delete_account(uuid)'] loop
        execute format('revoke all on function public.%s from public, anon, authenticated', f);
        execute format('grant execute on function public.%s to service_role', f);
    end loop;
end $$;
