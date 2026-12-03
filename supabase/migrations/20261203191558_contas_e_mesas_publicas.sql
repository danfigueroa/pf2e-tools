-- O modo de teste só deve ser ligado no projeto isolado de homologação.
create table public.saas_settings (
    singleton boolean primary key default true check (singleton),
    billing_test boolean not null default false
);
insert into public.saas_settings default values;

create table public.account_access (
    user_id uuid primary key references auth.users on delete cascade,
    trial_until timestamptz not null,
    lifetime_reason text check (length(trim(lifetime_reason)) between 1 and 240),
    stripe_customer text unique,
    paid_until timestamptz,
    plan text check (plan in ('monthly','quarterly','annual')),
    revision bigint not null default 0,
    checkout_key uuid,
    checkout_plan text,
    checkout_until timestamptz
);
alter table public.saas_settings enable row level security;
alter table public.account_access enable row level security;
revoke all on public.account_access, public.saas_settings from public, anon, authenticated;
grant select, update on public.account_access to service_role;
grant select on public.saas_settings to service_role;

create function public.start_account_trial() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
    if not coalesce(new.is_anonymous, false) and new.email_confirmed_at is not null then
        insert into public.account_access(user_id, trial_until)
        values (new.id, new.email_confirmed_at + interval '168 hours')
        on conflict (user_id) do nothing;
    end if;
    return new;
end $$;
revoke all on function public.start_account_trial() from public, anon, authenticated;
create trigger covil_confirmed_account after insert or update of email_confirmed_at on auth.users
for each row execute function public.start_account_trial();

-- Fotografia única das contas existentes. Dispositivos anônimos nunca são beneficiários.
insert into public.account_access(user_id, trial_until, lifetime_reason)
select id, created_at + interval '168 hours', 'fundador'
from auth.users where not coalesce(is_anonymous, false) and deleted_at is null and email_confirmed_at is not null;

create table public.lifetime_history (
    id bigint generated always as identity primary key,
    user_id uuid not null, previous_reason text, reason text,
    changed_at timestamptz not null default now(), operator text not null default session_user
);
alter table public.lifetime_history enable row level security;
revoke all on public.lifetime_history from public, anon, authenticated;
create function public.audit_lifetime() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
    if old.lifetime_reason is distinct from new.lifetime_reason then
        insert into public.lifetime_history(user_id,previous_reason,reason) values(new.user_id,old.lifetime_reason,new.lifetime_reason);
    end if;
    return new;
end $$;
revoke all on function public.audit_lifetime() from public, anon, authenticated;
create trigger audit_lifetime after update of lifetime_reason on public.account_access
for each row execute function public.audit_lifetime();
insert into public.lifetime_history(user_id,reason) select user_id,lifetime_reason from public.account_access where lifetime_reason is not null;

create function public.account_status(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
    select jsonb_build_object(
        'active', a.lifetime_reason is not null or not s.billing_test or a.trial_until > now() or coalesce(a.paid_until > now(),false),
        'lifetime', a.lifetime_reason is not null, 'trialUntil', a.trial_until,
        'hasCustomer', a.stripe_customer is not null, 'paidUntil', a.paid_until, 'plan', a.plan, 'billingTest', s.billing_test
    ) from public.account_access a cross join public.saas_settings s where a.user_id = p_user;
$$;
revoke all on function public.account_status(uuid) from public, anon, authenticated;
grant execute on function public.account_status(uuid) to service_role;

create function public.my_account_active() returns boolean language sql stable security definer set search_path = '' as $$
    select coalesce((public.account_status(auth.uid())->>'active')::boolean,false)
$$;
revoke all on function public.my_account_active() from public, anon;
grant execute on function public.my_account_active() to authenticated;
-- Políticas de Storage e Realtime existentes consultam a própria participação.
create policy "conta ativa para participar" on public.mesa_members as restrictive for select to authenticated
using ((select public.my_account_active()));
revoke insert (mesa,user_id,last_seen), update (mesa,user_id,last_seen) on public.mesa_members from authenticated;
revoke all on public.mesas from anon, authenticated;

alter table public.mesas add column created_by uuid references auth.users on delete set null;
create index mesas_creator_time on public.mesas(created_by,created_at);
create function public.create_owned_table(p_user uuid, p_request uuid, p_name text) returns text
language plpgsql set search_path = '' as $$
declare
    new_id text := 'm-' || replace(p_request::text,'-','');
begin
    perform 1 from public.account_access where user_id = p_user for update;
    if not found or not (public.account_status(p_user)->>'active')::boolean then return null; end if;
    if exists(select from public.mesas where id=new_id and created_by=p_user) then return new_id; end if;
    if p_name is null or length(trim(p_name)) not between 2 and 40 then return null; end if;
    if (select count(*) from public.mesas where created_by=p_user and created_at > now()-interval '1 day') >= 5 then return null; end if;
    insert into public.mesas(id,name,created_by) values(new_id,trim(p_name),p_user);
    insert into public.mesa_members(mesa,user_id,role) values(new_id,p_user,'gm');
    return new_id;
end $$;
revoke all on function public.create_owned_table(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.create_owned_table(uuid,uuid,text) to service_role;

-- Serializa os cliques e tentativas repetidas inclusive entre instâncias da Vercel.
create function public.reserve_test_checkout(p_user uuid,p_plan text) returns jsonb
language plpgsql set search_path = '' as $$
declare a public.account_access%rowtype;
begin
    select * into a from public.account_access where user_id=p_user for update;
    if not found or a.lifetime_reason is not null or a.paid_until > now() or
       not (select billing_test from public.saas_settings) or p_plan not in ('monthly','quarterly','annual') then return null; end if;
    if a.checkout_until is null or a.checkout_until <= now() then
        update public.account_access set checkout_key=gen_random_uuid(),checkout_plan=p_plan,checkout_until=now()+interval '1 hour'
        where user_id=p_user returning * into a;
    end if;
    if a.checkout_plan <> p_plan then return null; end if;
    return jsonb_build_object('key',a.checkout_key,'until',extract(epoch from a.checkout_until)::bigint);
end $$;
revoke all on function public.reserve_test_checkout(uuid,text) from public,anon,authenticated;
grant execute on function public.reserve_test_checkout(uuid,text) to service_role;

create function public.change_table_member(p_mesa text,p_actor uuid,p_target uuid,p_role text) returns text
language plpgsql set search_path = '' as $$
declare target_role text;
begin
    perform 1 from public.mesas where id=p_mesa for update;
    if not exists(select from public.mesa_members where mesa=p_mesa and user_id=p_actor and role='gm') then return 'forbidden'; end if;
    select role into target_role from public.mesa_members where mesa=p_mesa and user_id=p_target;
    if not found then return 'missing'; end if;
    if target_role='gm' and p_role is distinct from 'gm' and
        not exists(select from public.mesa_members where mesa=p_mesa and user_id<>p_target and role='gm') then return 'last'; end if;
    if p_role is null then delete from public.mesa_members where mesa=p_mesa and user_id=p_target;
    else update public.mesa_members set role=p_role where mesa=p_mesa and user_id=p_target; end if;
    return 'ok';
end $$;
revoke all on function public.change_table_member(text,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.change_table_member(text,uuid,uuid,text) to service_role;

create function public.table_identities(p_mesa text) returns table(id uuid,username text,anonymous boolean)
language sql stable security definer set search_path = '' as $$
    select u.id, case when u.email like '%@covil.local' then split_part(u.email,'@',1)
        else coalesce(nullif(left(u.raw_user_meta_data->>'display_name',40),''),'#'||left(u.id::text,8)) end,
        coalesce(u.is_anonymous,false)
    from public.mesa_members m join auth.users u on u.id=m.user_id where m.mesa=p_mesa
$$;
revoke all on function public.table_identities(text) from public,anon,authenticated;
grant execute on function public.table_identities(text) to service_role;

create function public.owned_image_paths(p_user uuid,p_bucket text,p_paths text[]) returns setof text
language sql stable security definer set search_path = '' as $$
    select name from storage.objects where bucket_id=p_bucket and p_bucket in ('images','table-images') and owner_id=p_user::text and name=any(p_paths)
$$;
revoke all on function public.owned_image_paths(uuid,text,text[]) from public,anon,authenticated;
grant execute on function public.owned_image_paths(uuid,text,text[]) to service_role;

-- Uploads novos no modo público ficam no namespace da mesa. O cliente baixa o objeto pelo JWT.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('table-images','table-images',false,8388608,array['image/webp','image/jpeg','image/png']);
create policy "enviar imagem na mesa" on storage.objects for insert to authenticated
with check(bucket_id='table-images'
    and name ~ '^(tokens|maps|monsters|items|wiki|journal)/[a-z0-9-]{1,40}/[a-z0-9-]{1,120}\.(webp|png|jpe?g)$'
    and exists(select from public.mesa_members m where m.user_id=(select auth.uid())
        and m.mesa=(storage.foldername(name))[2] and ((storage.foldername(name))[1]<>'journal' or m.role='gm')));
create policy "baixar imagem conhecida da mesa" on storage.objects for select to authenticated
using(bucket_id='table-images' and storage.allow_only_operation('object.get_authenticated')
    and exists(select from public.mesa_members m where m.user_id=(select auth.uid()) and m.mesa=(storage.foldername(name))[2]));
create policy "bucket legado para grupos originais" on storage.objects as restrictive for insert to authenticated
with check(bucket_id<>'images' or exists(select from public.mesa_members m where m.user_id=(select auth.uid())
    and m.mesa in ('casa-do-gordo','arton-1515')));
