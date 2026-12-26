-- Chanpara online database (Supabase)
-- Paste all of this into Supabase → SQL Editor → New query → Run. Safe to run again: it only adds what is missing.
--
-- Who can do what:
--   owner     everything, including the team list and publishing app updates
--   manager   everything except changing people's roles and publishing updates
--   counter   sales, invoices, customers, stock, deliveries, jobs; not purchases, suppliers, staff pay, attendance, day close
--   workshop  sees orders, items, settings and jobs; can only change orders and jobs
-- The first person who signs up becomes the owner. Everyone after that starts as counter staff until the owner changes it.


-- 1. People: one profile per login -----------------------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text,
  email text,
  role text not null default 'counter' check (role in ('owner', 'manager', 'counter', 'workshop')),
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists staff_id text;   -- which person on the staff list this login is (for check-ins)

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(4711);   -- two people signing up at the same moment can't both become owner
  insert into public.profiles (id, name, email, role)
  values (new.id,
          coalesce(new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, new.phone, ''), '@', 1)),
          coalesce(new.email, new.phone),
          case when (select count(*) from public.profiles) = 0 then 'owner' else 'counter' end)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- logins made before this file was run get a profile too (the earliest becomes owner if there is none yet)
insert into public.profiles (id, name, email, role)
select u.id, split_part(coalesce(u.email, u.phone, ''), '@', 1), coalesce(u.email, u.phone),
       case when row_number() over (order by u.created_at) = 1 and not exists (select 1 from public.profiles) then 'owner' else 'counter' end
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- only the owner can change roles or links, and nobody can change their own role
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;   -- run from the SQL editor: allowed
  if (new.role is distinct from old.role or new.staff_id is distinct from old.staff_id) and public.my_role() <> 'owner' then
    raise exception 'not allowed: only the owner can change roles';
  end if;
  if new.role is distinct from old.role and new.id = auth.uid() then
    raise exception 'not allowed: you cannot change your own role';
  end if;
  if new.id is distinct from old.id or new.email is distinct from old.email then
    raise exception 'not allowed';
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles for each row execute function public.guard_profile();


-- 2. Everything the app stores: invoices, items, customers, staff, settings... one row per thing -----------------------------
create table if not exists public.records (
  coll text not null,                         -- which list: invoices, items, customers, staff, att, settings, ...
  id text not null,
  data jsonb not null default '{}'::jsonb,
  deleted boolean not null default false,     -- deleting keeps the row so other phones learn about it
  updated_at timestamptz not null default now(),
  updated_by uuid,
  primary key (coll, id)
);
create index if not exists records_updated_at on public.records (updated_at);

create or replace function public.touch_record() returns trigger
language plpgsql as $$
begin
  -- an item's stock count only changes through add_stock() below, so two phones selling at once never undo each other
  if tg_op = 'UPDATE' and new.coll = 'items' and coalesce(current_setting('chanpara.stock_rpc', true), '') <> '1' then
    new.data := jsonb_set(new.data, '{stock}', coalesce(old.data -> 'stock', 'null'::jsonb));
  end if;
  new.updated_at := clock_timestamp();
  new.updated_by := auth.uid();
  return new;
end $$;
drop trigger if exists records_touch on public.records;
create trigger records_touch before insert or update on public.records
  for each row execute function public.touch_record();

create or replace function public.can_read(c text) returns boolean
language sql stable as $$
  select case public.my_role()
    when 'owner' then true
    when 'manager' then true
    when 'counter' then c not in ('purchases', 'suppliers', 'staff', 'staffTx', 'att', 'closings', 'draws', 'mpay')
    when 'workshop' then c in ('orders', 'items', 'settings', 'jobs')
    else false end
$$;
create or replace function public.can_write(c text) returns boolean
language sql stable as $$
  select case public.my_role()
    when 'owner' then true
    when 'manager' then true
    when 'counter' then c not in ('purchases', 'suppliers', 'staff', 'staffTx', 'att', 'closings', 'draws', 'mpay')
    when 'workshop' then c in ('orders', 'jobs')
    else false end
$$;


-- 3. Photos (items, staff, scanned memos), kept apart so the lists stay small and fast ----------------------------------------
create table if not exists public.files (
  id text primary key,
  data text not null,
  caption text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);


-- 4. Invoice and quote numbers handed out by the server, so two phones never use the same number -----------------------------
create table if not exists public.counters (key text primary key, n bigint not null default 0);

-- the next number for this key, never lower than p_min + 1 (p_min = the last number this phone has seen)
create or replace function public.claim_no(p_key text, p_min bigint default 0) returns bigint
language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  if public.my_role() is null then raise exception 'not allowed'; end if;
  if p_key !~ '^[a-z_]{1,40}$' then raise exception 'bad key'; end if;
  insert into counters (key, n) values (p_key, greatest(coalesce(p_min, 0), 0) + 1)
    on conflict (key) do update set n = greatest(counters.n, coalesce(p_min, 0)) + 1
    returning n into v;
  return v;
end $$;

-- raise a counter to at least this number (used once, when the owner first uploads the shop's existing invoices)
create or replace function public.bump_counter(p_key text, p_at_least bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  if public.my_role() not in ('owner', 'manager') then raise exception 'not allowed'; end if;
  if p_key !~ '^[a-z_]{1,40}$' then raise exception 'bad key'; end if;
  insert into counters (key, n) values (p_key, greatest(coalesce(p_at_least, 0), 0))
    on conflict (key) do update set n = greatest(counters.n, coalesce(p_at_least, 0))
    returning n into v;
  return v;
end $$;


-- 5. Stock: add or take away, and get the new count back. Two counters selling the same wood at once both count. -------------
create or replace function public.add_stock(p_id text, p_delta numeric) returns numeric
language plpgsql security invoker set search_path = public as $$   -- invoker: the normal access rules decide who may change stock
declare v numeric;
begin
  perform set_config('chanpara.stock_rpc', '1', true);
  update records
     set data = jsonb_set(data, '{stock}', to_jsonb(round(coalesce((data ->> 'stock')::numeric, 0) + coalesce(p_delta, 0), 3)))
   where coll = 'items' and id = p_id and not deleted
   returning (data ->> 'stock')::numeric into v;
  perform set_config('chanpara.stock_rpc', '', true);
  return v;   -- empty if the item doesn't exist or this login may not change stock
end $$;


-- Access rules ---------------------------------------------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.records enable row level security;
alter table public.files enable row level security;
alter table public.counters enable row level security;   -- no rules: only claim_no() and bump_counter() touch it

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.my_role() in ('owner', 'manager'));
drop policy if exists profiles_owner_update on public.profiles;
create policy profiles_owner_update on public.profiles for update to authenticated
  using (public.my_role() = 'owner') with check (public.my_role() = 'owner');

drop policy if exists records_read on public.records;
create policy records_read on public.records for select to authenticated using (public.can_read(coll));
drop policy if exists records_insert on public.records;
create policy records_insert on public.records for insert to authenticated with check (public.can_write(coll));
drop policy if exists records_update on public.records;
create policy records_update on public.records for update to authenticated using (public.can_write(coll)) with check (public.can_write(coll));

drop policy if exists files_read on public.files;
create policy files_read on public.files for select to authenticated using (public.my_role() is not null);
drop policy if exists files_insert on public.files;
create policy files_insert on public.files for insert to authenticated with check (public.my_role() is not null);
drop policy if exists files_update on public.files;
create policy files_update on public.files for update to authenticated using (public.my_role() is not null) with check (public.my_role() is not null);

revoke all on public.records, public.files, public.profiles, public.counters from anon;
grant select, insert, update on public.records to authenticated;
grant select, insert, update on public.files to authenticated;
grant select, update on public.profiles to authenticated;
revoke all on function public.claim_no(text, bigint), public.bump_counter(text, bigint), public.add_stock(text, numeric) from public, anon;
grant execute on function public.claim_no(text, bigint), public.bump_counter(text, bigint), public.add_stock(text, numeric) to authenticated;


-- 6. Software updates: the owner publishes a new version of the app here; every device checks it in Settings → Software update.
create table if not exists public.app_releases (
  app text not null default 'admin',
  build int not null,
  version text not null,
  notes text not null default '',
  size int not null default 0,
  html text not null,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  primary key (app, build)
);
-- older databases made before each app had its own updates
alter table public.app_releases add column if not exists app text not null default 'admin';
do $$ begin
  if exists (select 1 from pg_constraint c where c.conname = 'app_releases_pkey' and c.conrelid = 'public.app_releases'::regclass and array_length(c.conkey, 1) = 1) then
    alter table public.app_releases drop constraint app_releases_pkey;
    alter table public.app_releases add primary key (app, build);
  end if;
end $$;
alter table public.app_releases enable row level security;
drop policy if exists releases_read on public.app_releases;
create policy releases_read on public.app_releases for select to authenticated using (public.my_role() is not null);
drop policy if exists releases_publish on public.app_releases;
create policy releases_publish on public.app_releases for insert to authenticated with check (public.my_role() = 'owner');
revoke all on public.app_releases from anon;
grant select, insert on public.app_releases to authenticated;


-- 7. Check-ins: staff check in and out on their own phone. The time is the server's (Bangladesh time), so a phone's clock
--    can't fake it, and each login can only write its own attendance. The owner links a login to a person in Settings → Team.
create or replace function public.clock(p_kind text, p_lat double precision default null, p_lng double precision default null, p_away integer default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare sid text; t timestamptz := now(); d text; rid text; cur jsonb; loc jsonb;
begin
  select staff_id into sid from profiles where id = auth.uid();
  if sid is null or sid = '' then raise exception 'not linked: this login is not linked to a staff member yet. Ask the owner to link it in Settings, Team.'; end if;
  if p_kind not in ('in', 'out') then raise exception 'bad kind'; end if;
  d := to_char(t at time zone 'Asia/Dhaka', 'YYYY-MM-DD'); rid := d || '_' || sid;
  select data into cur from records where coll = 'att' and id = rid;
  cur := coalesce(cur, jsonb_build_object('id', rid, 'date', d, 'staffId', sid));
  loc := case when p_lat is null then null else jsonb_build_object('lat', p_lat, 'lng', p_lng, 'away', p_away) end;
  if p_kind = 'in' then
    if cur ? 'inAt' and not cur ? 'outAt' then return cur; end if;  -- already in: tapping twice changes nothing
    cur := cur || jsonb_build_object('inAt', coalesce(cur -> 'inAt', to_jsonb(t)), 'v', 1, 'self', true) || case when loc is null then '{}'::jsonb else jsonb_build_object('inLoc', loc) end;
    cur := cur - 'outAt';                                            -- came back after checking out: the day continues
  else
    if not cur ? 'inAt' then raise exception 'not in: check in first'; end if;
    cur := cur || jsonb_build_object('outAt', to_jsonb(t)) || case when loc is null then '{}'::jsonb else jsonb_build_object('outLoc', loc) end;
  end if;
  insert into records (coll, id, data) values ('att', rid, cur)
    on conflict (coll, id) do update set data = excluded.data, deleted = false;
  return cur;
end $$;

-- what a staff member's home screen shows: who I am, and my attendance for a month ('YYYY-MM')
create or replace function public.my_attendance(p_month text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare sid text; me jsonb; days jsonb;
begin
  select staff_id into sid from profiles where id = auth.uid();
  if sid is null or sid = '' then return jsonb_build_object('linked', false); end if;
  select jsonb_build_object('id', id, 'name', data ->> 'name', 'role', data ->> 'role', 'biz', data ->> 'biz', 'pay', data ->> 'pay') into me
    from records where coll = 'staff' and id = sid and not deleted;
  select coalesce(jsonb_agg(data order by data ->> 'date'), '[]'::jsonb) into days
    from records where coll = 'att' and not deleted and data ->> 'staffId' = sid and (data ->> 'date') like p_month || '%';
  return jsonb_build_object('linked', true, 'me', me, 'days', days, 'today', to_char(now() at time zone 'Asia/Dhaka', 'YYYY-MM-DD'), 'now', now());
end $$;

revoke all on function public.clock(text, double precision, double precision, integer), public.my_attendance(text) from public, anon;
grant execute on function public.clock(text, double precision, double precision, integer) to authenticated;
grant execute on function public.my_attendance(text) to authenticated;
