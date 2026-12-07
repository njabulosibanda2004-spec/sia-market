-- Paste this entire file into Supabase SQL Editor and run it.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  email text not null unique,
  role text not null default 'customer'
    check (role in ('customer', 'company', 'landlord', 'driver', 'admin')),
  phone text,
  premium_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments DISABLE ROW LEVEL SECURITY;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 160),
  price numeric(12, 2) not null check (price >= 0),
  location text not null default '',
  description text not null default '',
  image_url text,
  type text not null default 'product'
    check (type in ('product', 'property', 'driver', 'service')),
  owner_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  is_boosted boolean not null default false,
  boost_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  method text not null check (method in ('paynow', 'ecocash')),
  payment_type text not null
    check (payment_type in ('listing_boost', 'premium_landlord')),
  post_id uuid references public.posts (id) on delete set null,
  payment_reference text,
  processed_by uuid references public.profiles (id) on delete set null,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint payment_approval_fields_consistent check (
    (status = 'pending' and processed_by is null and processed_at is null)
    or (status <> 'pending' and processed_by is not null and processed_at is not null)
  ),
  constraint listing_boost_requires_post check (
    payment_type <> 'listing_boost' or post_id is not null
  ),
  constraint premium_payment_has_no_post check (
    payment_type <> 'premium_landlord' or post_id is null
  )
);

alter table public.payments
  add column if not exists processed_by uuid references public.profiles (id) on delete set null,
  add column if not exists processed_at timestamptz;

create unique index if not exists profiles_single_admin_idx
  on public.profiles (role) where role = 'admin';
create index if not exists posts_owner_created_idx
  on public.posts (owner_id, created_at desc);
create index if not exists posts_type_created_idx
  on public.posts (type, created_at desc);
create index if not exists payments_user_created_idx
  on public.payments (user_id, created_at desc);
create index if not exists payments_status_created_idx
  on public.payments (status, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists posts_set_updated_at on public.posts;
create trigger posts_set_updated_at
before update on public.posts
for each row execute function public.set_updated_at();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text := coalesce(new.raw_user_meta_data ->> 'role', 'customer');
  safe_role text;
begin
  safe_role := case
    when requested_role in ('customer', 'company', 'landlord', 'driver') then requested_role
    else 'customer'
  end;

  insert into public.profiles (id, name, email, role, phone)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)),
    new.email,
    safe_role,
    nullif(trim(new.raw_user_meta_data ->> 'phone'), '')
  )
  on conflict (id) do update
    set email = excluded.email;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.handle_auth_user_email_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set email = new.email
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
after update of email on auth.users
for each row
when (old.email is distinct from new.email)
execute function public.handle_auth_user_email_update();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.payments enable row level security;

drop policy if exists "Profiles are visible to their owner or Admin" on public.profiles;
create policy "Profiles are visible to their owner or Admin"
on public.profiles for select
to authenticated
using (id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Users can create their own profile" on public.profiles;
create policy "Users can create their own profile"
on public.profiles for insert
to authenticated
with check (
  id = (select auth.uid())
  and role in ('customer', 'company', 'landlord', 'driver')
);

drop policy if exists "Users can update their own basic profile" on public.profiles;
create policy "Users can update their own basic profile"
on public.profiles for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

drop policy if exists "Posts are public" on public.posts;
create policy "Posts are public"
on public.posts for select
to anon, authenticated
using (true);

drop policy if exists "Signed-in users can create posts for themselves" on public.posts;
create policy "Signed-in users can create posts for themselves"
on public.posts for insert
to authenticated
with check (owner_id = (select auth.uid()));

drop policy if exists "Owners and Admin can edit posts" on public.posts;
create policy "Owners and Admin can edit posts"
on public.posts for update
to authenticated
using (owner_id = (select auth.uid()) or (select public.is_admin()))
with check (owner_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Owners and Admin can delete posts" on public.posts;
create policy "Owners and Admin can delete posts"
on public.posts for delete
to authenticated
using (owner_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Users and Admin can read payments" on public.payments;
create policy "Users and Admin can read payments"
on public.payments for select
to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Users can create pending payment requests" on public.payments;
create policy "Users can create pending payment requests"
on public.payments for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'pending'
  and processed_by is null
  and processed_at is null
  and (
    (
      payment_type = 'listing_boost'
      and exists (
        select 1 from public.posts
        where id = post_id and owner_id = (select auth.uid())
      )
    )
    or (
      payment_type = 'premium_landlord'
      and exists (
        select 1 from public.profiles
        where id = (select auth.uid()) and role = 'landlord'
      )
    )
  )
);

drop policy if exists "Admin can approve or reject payments" on public.payments;
create policy "Admin can approve or reject payments"
on public.payments for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (id, name, email, role, phone) on public.profiles to authenticated;
grant update (name, phone) on public.profiles to authenticated;

revoke all on public.posts from anon, authenticated;
grant select on public.posts to anon, authenticated;
grant insert, update, delete on public.posts to authenticated;

revoke all on public.payments from anon, authenticated;
grant select, insert, update on public.payments to authenticated;

create or replace function public.apply_approved_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'approved' and new.status <> 'approved' then
    raise exception 'An approved payment cannot be changed';
  end if;

  if new.status = 'approved' and old.status <> 'approved' then
    new.processed_at := now();
    new.processed_by := (select auth.uid());

    if new.payment_type = 'listing_boost' then
      update public.posts
      set is_boosted = true,
          boost_expires_at = now() + interval '30 days'
      where id = new.post_id;
    elsif new.payment_type = 'premium_landlord' then
      update public.profiles
      set premium_until = greatest(coalesce(premium_until, now()), now()) + interval '30 days'
      where id = new.user_id and role = 'landlord';
    end if;
  elsif new.status = 'rejected' and old.status = 'pending' then
    new.processed_at := now();
    new.processed_by := (select auth.uid());
  end if;

  return new;
end;
$$;

drop trigger if exists payments_apply_approval on public.payments;
create trigger payments_apply_approval
before update of status on public.payments
for each row execute function public.apply_approved_payment();

insert into storage.buckets (id, name, public)
values ('post-images', 'post-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Post images are publicly readable" on storage.objects;
create policy "Post images are publicly readable"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'post-images');

drop policy if exists "Users can upload images to their own folder" on storage.objects;
create policy "Users can upload images to their own folder"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'post-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Owners and Admin can update post images" on storage.objects;
create policy "Owners and Admin can update post images"
on storage.objects for update
to authenticated
using (
  bucket_id = 'post-images'
  and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
)
with check (
  bucket_id = 'post-images'
  and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
);

drop policy if exists "Owners and Admin can delete post images" on storage.objects;
create policy "Owners and Admin can delete post images"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'post-images'
  and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin()))
);
