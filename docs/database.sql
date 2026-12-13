-- Split with friends: the online store (Supabase).
-- The tables are locked. The app can only use the five requests at the bottom,
-- and every one except create_trip needs the trip's long random code.

create table public.trips (
  code uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now()
);

create table public.friends (
  id uuid primary key default gen_random_uuid(),
  trip_code uuid not null references public.trips (code) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  added_at timestamptz not null default clock_timestamp(),
  unique (trip_code, id)
);
create unique index friends_one_name_per_trip on public.friends (trip_code, lower(name));

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_code uuid not null references public.trips (code) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  amount integer not null check (amount between 1 and 999999999),
  paid_by uuid not null,
  added_at timestamptz not null default clock_timestamp(),
  changed_at timestamptz,
  foreign key (trip_code, paid_by) references public.friends (trip_code, id)
);
create index expenses_by_trip on public.expenses (trip_code, paid_by);

create table public.shares (
  expense_id uuid not null references public.expenses (id) on delete cascade,
  friend_id uuid not null references public.friends (id),
  primary key (expense_id, friend_id)
);
create index shares_by_friend on public.shares (friend_id);

-- Check these two links only at the end of a change, so a whole trip can be deleted.
alter table public.shares alter constraint shares_friend_id_fkey deferrable initially deferred;
alter table public.expenses alter constraint expenses_trip_code_paid_by_fkey deferrable initially deferred;

-- Lock the tables: no rules that allow anything, and no permissions.
alter table public.trips enable row level security;
alter table public.friends enable row level security;
alter table public.expenses enable row level security;
alter table public.shares enable row level security;
revoke all on public.trips, public.friends, public.expenses, public.shares from anon, authenticated;

create function public.create_trip(p_name text) returns uuid
language sql security definer set search_path = '' as $$
  insert into public.trips (name) values (btrim(p_name)) returning code;
$$;

create function public.get_trip(p_code uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'id', t.code,
    'name', t.name,
    'friends', coalesce((
      select json_agg(json_build_object('id', f.id, 'name', f.name) order by f.added_at, f.id)
      from public.friends f where f.trip_code = t.code), '[]'::json),
    'expenses', coalesce((
      select json_agg(json_build_object(
        'id', e.id, 'title', e.title, 'amount', e.amount, 'paidBy', e.paid_by,
        'splitBetween', (
          select json_agg(s.friend_id order by f.added_at, f.id)
          from public.shares s join public.friends f on f.id = s.friend_id
          where s.expense_id = e.id)
      ) order by e.added_at, e.id)
      from public.expenses e where e.trip_code = t.code), '[]'::json))
  from public.trips t where t.code = p_code;
$$;

create function public.add_friend(p_code uuid, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.trips where code = p_code) then
    raise exception 'This trip no longer exists.';
  end if;
  insert into public.friends (trip_code, name) values (p_code, btrim(p_name));
exception when unique_violation then
  raise exception '% is already on this trip.', btrim(p_name);
end;
$$;

-- p_expense_id empty: add a new expense. Otherwise: change that one.
create function public.save_expense(
  p_code uuid, p_expense_id uuid, p_title text, p_amount integer, p_paid_by uuid, p_split uuid[]
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if coalesce(cardinality(p_split), 0) = 0 then
    raise exception 'Tick at least one person to split between.';
  end if;
  if not exists (select 1 from public.friends where trip_code = p_code and id = p_paid_by)
     or exists (
       select 1 from unnest(p_split) as x(friend)
       where not exists (select 1 from public.friends f where f.trip_code = p_code and f.id = x.friend))
  then
    raise exception 'Someone in this expense is not on this trip.';
  end if;

  if p_expense_id is null then
    insert into public.expenses (trip_code, title, amount, paid_by)
    values (p_code, btrim(p_title), p_amount, p_paid_by) returning id into v_id;
  else
    update public.expenses
       set title = btrim(p_title), amount = p_amount, paid_by = p_paid_by, changed_at = now()
     where id = p_expense_id and trip_code = p_code
    returning id into v_id;
    if v_id is null then
      raise exception 'This expense was already deleted.';
    end if;
    delete from public.shares where expense_id = v_id;
  end if;

  insert into public.shares (expense_id, friend_id)
  select v_id, x.friend from (select distinct unnest(p_split) as friend) x;
end;
$$;

create function public.delete_expense(p_code uuid, p_expense_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.expenses where id = p_expense_id and trip_code = p_code;
$$;

revoke execute on function
  public.create_trip(text), public.get_trip(uuid), public.add_friend(uuid, text),
  public.save_expense(uuid, uuid, text, integer, uuid, uuid[]), public.delete_expense(uuid, uuid)
from public;
grant execute on function
  public.create_trip(text), public.get_trip(uuid), public.add_friend(uuid, text),
  public.save_expense(uuid, uuid, text, integer, uuid, uuid[]), public.delete_expense(uuid, uuid)
to anon, authenticated;

-- ---------- Accounts and group membership (13 December 2026) ----------
-- Also needed in Supabase: Authentication > Email: provider on, "Confirm email" off.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  age integer not null check (age between 18 and 120),
  phone text not null check (phone ~ '^\+?[0-9]{10,15}$'),
  email text not null,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
create policy "read own profile" on public.profiles for select to authenticated using ((select auth.uid()) = id);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_user_meta_data ? 'name' then
    insert into public.profiles (id, name, age, phone, email)
    values (new.id, btrim(new.raw_user_meta_data ->> 'name'), (new.raw_user_meta_data ->> 'age')::integer,
            new.raw_user_meta_data ->> 'phone', new.email);
  end if;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

alter table public.friends add column user_id uuid references auth.users (id) on delete set null;
create unique index friends_one_seat_per_account on public.friends (trip_code, user_id) where user_id is not null;
create index friends_by_account on public.friends (user_id);

create function public.app_require_member(p_code uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.friends where trip_code = p_code and user_id = auth.uid()) then
    raise exception 'Join this group first.';
  end if;
end;
$$;
revoke execute on function public.app_require_member(uuid) from public, anon, authenticated;

create function public.app_create_trip(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_code uuid; v_name text;
begin
  select name into v_name from public.profiles where id = auth.uid();
  if v_name is null then raise exception 'Please log in again.'; end if;
  v_code := public.create_trip(p_name);
  insert into public.friends (trip_code, name, user_id) values (v_code, v_name, auth.uid());
  return v_code;
end;
$$;

create function public.app_get_trip(p_code uuid) returns json
language plpgsql stable security definer set search_path = '' as $$
declare v_me uuid; v_name text;
begin
  if auth.uid() is null then raise exception 'Please log in again.'; end if;
  select name into v_name from public.trips where code = p_code;
  if v_name is null then return null; end if;
  select id into v_me from public.friends where trip_code = p_code and user_id = auth.uid();
  if v_me is null then
    return json_build_object('id', p_code, 'name', v_name, 'me', null, 'unclaimed', coalesce((
      select json_agg(json_build_object('id', f.id, 'name', f.name) order by f.added_at, f.id)
      from public.friends f where f.trip_code = p_code and f.user_id is null), '[]'::json));
  end if;
  return (public.get_trip(p_code)::jsonb || jsonb_build_object('me', v_me))::json;
end;
$$;

create function public.app_my_trips() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(public.app_get_trip(f.trip_code) order by f.added_at desc), '[]'::json)
  from public.friends f where f.user_id = auth.uid();
$$;

create function public.app_join(p_code uuid, p_friend uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_name text; v_try text; n integer := 1;
begin
  select name into v_name from public.profiles where id = auth.uid();
  if v_name is null then raise exception 'Please log in again.'; end if;
  if not exists (select 1 from public.trips where code = p_code) then
    raise exception 'This group no longer exists.';
  end if;
  if exists (select 1 from public.friends where trip_code = p_code and user_id = auth.uid()) then return; end if;
  if p_friend is not null then
    update public.friends set user_id = auth.uid()
     where id = p_friend and trip_code = p_code and user_id is null;
    if not found then raise exception 'Someone else already picked that name.'; end if;
    return;
  end if;
  v_try := v_name;
  while exists (select 1 from public.friends where trip_code = p_code and lower(name) = lower(v_try)) loop
    n := n + 1;
    v_try := left(v_name, 26) || ' ' || n;
  end loop;
  insert into public.friends (trip_code, name, user_id) values (p_code, v_try, auth.uid());
end;
$$;

create function public.app_add_friend(p_code uuid, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.app_require_member(p_code);
  perform public.add_friend(p_code, p_name);
end;
$$;

create function public.app_save_expense(p_code uuid, p_expense_id uuid, p_title text, p_amount integer, p_paid_by uuid, p_split uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.app_require_member(p_code);
  perform public.save_expense(p_code, p_expense_id, p_title, p_amount, p_paid_by, p_split);
end;
$$;

create function public.app_delete_expense(p_code uuid, p_expense_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.app_require_member(p_code);
  perform public.delete_expense(p_code, p_expense_id);
end;
$$;

revoke execute on function
  public.app_create_trip(text), public.app_get_trip(uuid), public.app_my_trips(), public.app_join(uuid, uuid),
  public.app_add_friend(uuid, text), public.app_save_expense(uuid, uuid, text, integer, uuid, uuid[]),
  public.app_delete_expense(uuid, uuid)
from public, anon;
grant execute on function
  public.app_create_trip(text), public.app_get_trip(uuid), public.app_my_trips(), public.app_join(uuid, uuid),
  public.app_add_friend(uuid, text), public.app_save_expense(uuid, uuid, text, integer, uuid, uuid[]),
  public.app_delete_expense(uuid, uuid)
to authenticated;

-- Switch off the old no-login requests (the app_ ones above still use them inside).
revoke execute on function
  public.create_trip(text), public.get_trip(uuid), public.add_friend(uuid, text),
  public.save_expense(uuid, uuid, text, integer, uuid, uuid[]), public.delete_expense(uuid, uuid)
from public, anon, authenticated;
