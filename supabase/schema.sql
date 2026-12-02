create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('customer', 'company', 'landlord', 'driver')),
  full_name text not null default '',
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  category text not null default '',
  price numeric(12, 2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  address text not null default '',
  monthly_rent numeric(12, 2) not null check (monthly_rent >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  company_id uuid references public.profiles (id) on delete set null,
  items jsonb not null default '[]'::jsonb,
  amount numeric(12, 2) not null check (amount >= 0),
  status text not null default 'pending',
  payment_status text not null default 'unpaid',
  delivery_address text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  landlord_id uuid references public.profiles (id) on delete set null,
  reference_id uuid,
  category text not null check (category in ('purchase', 'rent')),
  amount numeric(12, 2) not null check (amount >= 0),
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  property_id uuid references public.properties (id) on delete set null,
  tenant_name text not null,
  tenant_phone text,
  monthly_rent numeric(12, 2) not null default 0 check (monthly_rent >= 0),
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists public.deliveries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  customer_id uuid references public.profiles (id) on delete set null,
  order_id uuid references public.orders (id) on delete set null,
  description text not null default '',
  pickup_address text not null default '',
  delivery_address text not null default '',
  status text not null default 'available',
  created_at timestamptz not null default now()
);

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  delivery_id uuid references public.deliveries (id) on delete set null,
  earnings numeric(12, 2) not null default 0 check (earnings >= 0),
  status text not null default 'completed',
  created_at timestamptz not null default now()
);

create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = (select auth.uid())
$$;
revoke all on function public.current_app_role() from public;
grant execute on function public.current_app_role() to authenticated;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'app_role';
begin
  insert into public.profiles (id, role, full_name, phone)
  values (
    new.id,
    case
      when requested_role in ('landlord', 'driver') then requested_role
      else 'customer'
    end,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.phone
  );
  return new;
end;
$$;

drop trigger if exists sia_market_profile_on_signup on auth.users;
create trigger sia_market_profile_on_signup
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.properties enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.tenants enable row level security;
alter table public.deliveries enable row level security;
alter table public.trips enable row level security;

drop policy if exists "profiles self or company read" on public.profiles;
create policy "profiles self or company read"
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or (
      (select public.current_app_role()) = 'company'
      and role in ('driver', 'landlord')
    )
  );

drop policy if exists "products customer and company read" on public.products;
create policy "products customer and company read"
  on public.products for select to authenticated
  using (
    (select public.current_app_role()) = 'customer'
    or (
      (select public.current_app_role()) = 'company'
      and user_id = (select auth.uid())
    )
  );
drop policy if exists "company owns products" on public.products;
create policy "company owns products"
  on public.products for all to authenticated
  using (user_id = (select auth.uid()) and (select public.current_app_role()) = 'company')
  with check (user_id = (select auth.uid()) and (select public.current_app_role()) = 'company');

drop policy if exists "marketplace properties read" on public.properties;
create policy "marketplace properties read"
  on public.properties for select to authenticated
  using (
    (select public.current_app_role()) = 'customer'
    or (
      user_id = (select auth.uid())
      and (select public.current_app_role()) = 'landlord'
    )
  );
drop policy if exists "landlord owns properties" on public.properties;
create policy "landlord owns properties"
  on public.properties for all to authenticated
  using (user_id = (select auth.uid()) and (select public.current_app_role()) = 'landlord')
  with check (user_id = (select auth.uid()) and (select public.current_app_role()) = 'landlord');

drop policy if exists "customer owns orders and company reads all" on public.orders;
create policy "customer owns orders and company reads all"
  on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select public.current_app_role()) = 'company');
drop policy if exists "customers create own orders" on public.orders;
create policy "customers create own orders"
  on public.orders for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.current_app_role()) = 'customer');
drop policy if exists "company manages orders" on public.orders;
create policy "company manages orders"
  on public.orders for update to authenticated
  using ((select public.current_app_role()) = 'company')
  with check ((select public.current_app_role()) = 'company');
revoke update on public.orders from authenticated;
grant update (status) on public.orders to authenticated;

drop policy if exists "payments visible to payer landlord or company" on public.payments;
drop policy if exists "payments visible to payer or landlord" on public.payments;
create policy "payments visible to payer or landlord"
  on public.payments for select to authenticated
  using (
    user_id = (select auth.uid())
    or (
      landlord_id = (select auth.uid())
      and category = 'rent'
    )
  );
revoke insert, update, delete on public.payments from authenticated;

drop policy if exists "landlords own tenants" on public.tenants;
create policy "landlords own tenants"
  on public.tenants for all to authenticated
  using (user_id = (select auth.uid()) and (select public.current_app_role()) = 'landlord')
  with check (user_id = (select auth.uid()) and (select public.current_app_role()) = 'landlord');

drop policy if exists "delivery owners customers and company read" on public.deliveries;
drop policy if exists "delivery owners and customers read" on public.deliveries;
create policy "delivery owners and customers read"
  on public.deliveries for select to authenticated
  using (
    user_id = (select auth.uid())
    or customer_id = (select auth.uid())
  );
drop policy if exists "company creates deliveries" on public.deliveries;
create policy "company creates deliveries"
  on public.deliveries for insert to authenticated
  with check ((select public.current_app_role()) = 'company');

drop policy if exists "drivers own trips and company reads all" on public.trips;
drop policy if exists "drivers own trips" on public.trips;
create policy "drivers own trips"
  on public.trips for select to authenticated
  using (user_id = (select auth.uid()));

grant select on public.profiles, public.products, public.properties, public.orders,
  public.payments, public.tenants, public.deliveries, public.trips
  to authenticated;
grant insert, update on public.products, public.properties, public.tenants, public.deliveries
  to authenticated;
grant insert on public.orders to authenticated;
grant update (status) on public.orders to authenticated;
grant usage, select on all sequences in schema public to authenticated;
