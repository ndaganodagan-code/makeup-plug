-- The Makeup Plug 256 — database schema, security (RLS) and business logic.
-- Apply with: supabase db push   (or paste into the Supabase SQL editor)

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- profiles & roles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Users may update their own name/phone but never their role.
create or replace function public.protect_role() returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Not allowed to change role';
  end if;
  return new;
end $$;
drop trigger if exists protect_role on public.profiles;
create trigger protect_role before update on public.profiles for each row execute function public.protect_role();

-- ---------------------------------------------------------------- settings (site, course, availability)
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- services
create table if not exists public.services (
  id text primary key default gen_random_uuid()::text,
  slug text unique not null,
  name text not null,
  price integer not null check (price >= 0),
  tagline text default '',
  description text default '',
  inclusions text[] not null default '{}',
  image text default '',
  is_mobile boolean not null default false,
  active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- catalogue
create table if not exists public.categories (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  "group" text not null check ("group" in ('handbags','cosmetics')),
  created_at timestamptz not null default now(),
  unique (name, "group")
);

create table if not exists public.products (
  id text primary key default gen_random_uuid()::text,
  slug text unique not null,
  name text not null,
  "group" text not null check ("group" in ('handbags','cosmetics')),
  category text not null,
  price integer not null check (price >= 0),
  description text default '',
  images text[] not null default '{}',          -- public URLs in the `media` storage bucket
  variants jsonb not null default '[]'::jsonb,   -- [{ "name": "Nude", "stock": 3 }]
  stock integer not null default 0 check (stock >= 0),
  is_new boolean not null default false,
  best_seller boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists products_group_idx on public.products ("group", active);

-- Normalised views of images/variants for reporting (the app reads the arrays above).
create or replace view public.product_images as
  select p.id as product_id, img as url, ord as position from public.products p, unnest(p.images) with ordinality as t(img, ord);
create or replace view public.product_variants as
  select p.id as product_id, v->>'name' as name, (v->>'stock')::int as stock from public.products p, jsonb_array_elements(p.variants) v;

-- ---------------------------------------------------------------- bookings
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null,
  service_id text references public.services(id),
  service_name text not null,
  price integer not null,
  date date not null,
  time text not null,
  name text not null,
  phone text not null,
  email text,
  location text,
  notes text,
  status text not null default 'pending' check (status in ('pending','confirmed','rejected','rescheduled','completed','cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','pending','paid','failed','refunded')),
  admin_note text,
  user_id uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists bookings_date_idx on public.bookings (date);

-- ---------------------------------------------------------------- lessons
create table if not exists public.lesson_courses (
  id text primary key default 'full-course',
  name text not null,
  price integer not null,
  created_at timestamptz not null default now()
);
insert into public.lesson_courses (id, name, price) values ('full-course', 'The Makeup Plug – Full Makeup Course', 800000) on conflict do nothing;

create table if not exists public.lesson_enrolments (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null,
  course_id text not null default 'full-course' references public.lesson_courses(id),
  name text not null,
  phone text not null,
  email text,
  preferred_dates text not null,
  experience text default '',
  message text,
  status text not null default 'enquiry' check (status in ('enquiry','enrolled','in_training','completed','cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','pending','paid','failed','refunded')),
  amount_paid integer not null default 0,
  schedule text,
  user_id uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.lesson_schedules (
  id uuid primary key default gen_random_uuid(),
  enrolment_id uuid references public.lesson_enrolments(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz,
  topic text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- carts (for signed-in customers, optional sync)
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now()
);
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid references public.carts(id) on delete cascade,
  product_id text references public.products(id) on delete cascade,
  variant text,
  qty integer not null check (qty between 1 and 99)
);

-- ---------------------------------------------------------------- orders & payments
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null,
  items jsonb not null,               -- snapshot of order_items for fast display
  subtotal integer not null,
  delivery_fee integer not null default 0,
  total integer not null,
  fulfilment text not null check (fulfilment in ('delivery','collection')),
  customer jsonb not null,
  payment_method text not null check (payment_method in ('mtn','airtel','card','on_delivery')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','pending','paid','failed','refunded')),
  status text not null default 'pending' check (status in ('pending','processing','ready','out_for_delivery','delivered','collected','cancelled')),
  user_id uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text references public.products(id) on delete set null,
  name text not null,
  variant text,
  price integer not null,
  qty integer not null
);

create table if not exists public.payments (
  id text primary key default gen_random_uuid()::text,
  kind text not null check (kind in ('order','booking','enrolment')),
  ref text not null,
  amount integer not null,
  currency text not null default 'UGX',
  method text,
  provider text not null check (provider in ('flutterwave','manual')),
  transaction_id text,
  status text not null check (status in ('unpaid','pending','paid','failed','refunded')),
  verified_by text,
  raw jsonb,
  created_at timestamptz not null default now(),
  unique (provider, transaction_id)
);

-- ---------------------------------------------------------------- content
create table if not exists public.reviews (   -- product reviews (future use)
  id uuid primary key default gen_random_uuid(),
  product_id text references public.products(id) on delete cascade,
  name text not null, rating int check (rating between 1 and 5), text text, approved boolean default false,
  created_at timestamptz not null default now()
);
create table if not exists public.testimonials (
  id text primary key default gen_random_uuid()::text,
  name text not null check (char_length(name) <= 80),
  text text not null check (char_length(text) <= 800),
  rating int not null default 5 check (rating between 1 and 5),
  service text,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.gallery_images (
  id text primary key default gen_random_uuid()::text,
  src text not null,
  category text not null,
  caption text default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.promotions (
  id text primary key default gen_random_uuid()::text,
  text text not null,
  link text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  created_at timestamptz not null default now()
);
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) <= 80),
  phone text not null check (char_length(phone) <= 20),
  email text,
  message text not null check (char_length(message) <= 2000),
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

-- ================================================================ ROW LEVEL SECURITY
alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.services enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.bookings enable row level security;
alter table public.lesson_courses enable row level security;
alter table public.lesson_enrolments enable row level security;
alter table public.lesson_schedules enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.testimonials enable row level security;
alter table public.gallery_images enable row level security;
alter table public.promotions enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.contact_messages enable row level security;

-- profiles
create policy "own profile read" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "own profile update" on public.profiles for update using (id = auth.uid() or public.is_admin());

-- public read, admin write
do $$ declare t text; begin
  foreach t in array array['site_settings','services','categories','products','gallery_images','promotions','lesson_courses'] loop
    execute format('create policy "public read %1$s" on public.%1$I for select using (true)', t);
    execute format('create policy "admin write %1$s" on public.%1$I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- testimonials: everyone reads approved; anyone may submit an unapproved one; admin manages
create policy "read approved testimonials" on public.testimonials for select using (approved or public.is_admin());
create policy "submit testimonial" on public.testimonials for insert with check (approved = false);
create policy "admin testimonials" on public.testimonials for all using (public.is_admin()) with check (public.is_admin());

-- newsletter & contact: anyone inserts, admin reads
create policy "subscribe" on public.newsletter_subscribers for insert with check (true);
create policy "admin subscribers" on public.newsletter_subscribers for all using (public.is_admin());
create policy "contact insert" on public.contact_messages for insert with check (handled = false);
create policy "admin contact" on public.contact_messages for all using (public.is_admin());

-- bookings, enrolments, orders: created ONLY through the security-definer functions below.
create policy "admin bookings" on public.bookings for all using (public.is_admin()) with check (public.is_admin());
create policy "own bookings" on public.bookings for select using (user_id = auth.uid());
create policy "admin enrolments" on public.lesson_enrolments for all using (public.is_admin()) with check (public.is_admin());
create policy "own enrolments" on public.lesson_enrolments for select using (user_id = auth.uid());
create policy "admin schedules" on public.lesson_schedules for all using (public.is_admin()) with check (public.is_admin());
create policy "admin orders" on public.orders for all using (public.is_admin()) with check (public.is_admin());
create policy "own orders" on public.orders for select using (user_id = auth.uid());
create policy "admin order items" on public.order_items for all using (public.is_admin());
create policy "own order items" on public.order_items for select using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "admin payments" on public.payments for all using (public.is_admin()) with check (public.is_admin());
create policy "own cart" on public.carts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own cart items" on public.cart_items for all using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));
create policy "read approved reviews" on public.reviews for select using (approved or public.is_admin());
create policy "admin reviews" on public.reviews for all using (public.is_admin());

-- ================================================================ FUNCTIONS
create or replace function public.make_ref(prefix text) returns text language sql as $$
  select prefix || '-' || to_char(now() at time zone 'Africa/Kampala', 'YYMMDD') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 5));
$$;

create or replace function public.valid_ug_phone(p text) returns boolean language sql immutable as $$
  select regexp_replace(coalesce(p,''), '[\s-]', '', 'g') ~ '^(\+?256|0)7[0-9]{8}$';
$$;

-- Slots already taken on a date (no personal data exposed).
create or replace function public.taken_slots(d date) returns setof text
language sql stable security definer set search_path = public as $$
  select time from public.bookings where date = d and status in ('pending','confirmed','rescheduled');
$$;
grant execute on function public.taken_slots(date) to anon, authenticated;

-- Public booking: price & name always come from the services table.
create or replace function public.create_booking(payload jsonb) returns public.bookings
language plpgsql security definer set search_path = public as $$
declare s public.services; b public.bookings; avail jsonb; slots jsonb; d date := (payload->>'date')::date; t text := payload->>'time';
begin
  select * into s from public.services where id = payload->>'service_id' and active;
  if s.id is null then raise exception 'This service is not available.'; end if;
  if d < (now() at time zone 'Africa/Kampala')::date then raise exception 'Please choose a future date.'; end if;
  if not public.valid_ug_phone(payload->>'phone') then raise exception 'Invalid phone number.'; end if;
  if char_length(coalesce(payload->>'name','')) < 2 then raise exception 'Name is required.'; end if;
  if s.is_mobile and char_length(coalesce(payload->>'location','')) < 4 then raise exception 'Please give your address or venue.'; end if;
  select value into avail from public.site_settings where key = 'availability';
  if avail is not null then
    if avail->'blockedDates' ? d::text then raise exception 'That date is not available.'; end if;
    slots := avail->'weekly'->(extract(dow from d)::int::text);
    if slots is null or not slots ? t then raise exception 'That time is not available.'; end if;
  end if;
  if exists (select 1 from public.bookings where date = d and time = t and status in ('pending','confirmed','rescheduled')) then
    raise exception 'Sorry, that slot was just taken. Please pick another time.';
  end if;
  insert into public.bookings (ref, service_id, service_name, price, date, time, name, phone, email, location, notes, user_id)
  values (public.make_ref('BK'), s.id, s.name, s.price, d, t, left(payload->>'name', 80), payload->>'phone', left(payload->>'email', 120),
          case when s.is_mobile then left(payload->>'location', 300) end, left(payload->>'notes', 800), auth.uid())
  returning * into b;
  return b;
end $$;
grant execute on function public.create_booking(jsonb) to anon, authenticated;

create or replace function public.create_enrolment(payload jsonb) returns public.lesson_enrolments
language plpgsql security definer set search_path = public as $$
declare e public.lesson_enrolments;
begin
  if not public.valid_ug_phone(payload->>'phone') then raise exception 'Invalid phone number.'; end if;
  if char_length(coalesce(payload->>'name','')) < 2 then raise exception 'Name is required.'; end if;
  insert into public.lesson_enrolments (ref, name, phone, email, preferred_dates, experience, message, user_id)
  values (public.make_ref('MC'), left(payload->>'name', 80), payload->>'phone', left(payload->>'email', 120),
          left(coalesce(payload->>'preferred_dates',''), 300), left(payload->>'experience', 40), left(payload->>'message', 800), auth.uid())
  returning * into e;
  return e;
end $$;
grant execute on function public.create_enrolment(jsonb) to anon, authenticated;

-- Checkout: prices recomputed from products, stock checked & decremented atomically.
create or replace function public.place_order(items jsonb, customer jsonb, fulfilment text, payment_method text) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  it jsonb; p public.products; q int; v text; vstock int; sub int := 0; fee int := 0; snap jsonb := '[]'::jsonb; o public.orders;
begin
  if jsonb_array_length(items) = 0 or jsonb_array_length(items) > 50 then raise exception 'Invalid cart.'; end if;
  if fulfilment not in ('delivery','collection') then raise exception 'Invalid fulfilment.'; end if;
  if payment_method not in ('mtn','airtel','card','on_delivery') then raise exception 'Invalid payment method.'; end if;
  if not public.valid_ug_phone(customer->>'phone') then raise exception 'Invalid phone number.'; end if;
  if fulfilment = 'delivery' and char_length(coalesce(customer->>'address','')) < 5 then raise exception 'Delivery address is required.'; end if;

  for it in select * from jsonb_array_elements(items) loop
    q := greatest(1, least(99, (it->>'qty')::int));
    v := nullif(it->>'variant', '');
    select * into p from public.products where id = it->>'product_id' and active for update;
    if p.id is null then raise exception 'A product in your cart is no longer available.'; end if;
    if v is not null then
      select (x->>'stock')::int into vstock from jsonb_array_elements(p.variants) x where x->>'name' = v;
      if coalesce(vstock, 0) < q then raise exception 'Only % left of % (%).', coalesce(vstock,0), p.name, v; end if;
      update public.products set
        variants = (select jsonb_agg(case when x->>'name' = v then jsonb_set(x, '{stock}', to_jsonb((x->>'stock')::int - q)) else x end) from jsonb_array_elements(p.variants) x),
        stock = greatest(0, stock - q)
      where id = p.id;
    else
      if p.stock < q then raise exception 'Only % left of %.', p.stock, p.name; end if;
      update public.products set stock = stock - q where id = p.id;
    end if;
    sub := sub + p.price * q;
    snap := snap || jsonb_build_object('productId', p.id, 'name', p.name, 'variant', v, 'price', p.price, 'qty', q);
  end loop;

  if fulfilment = 'delivery' then
    select coalesce((value->>'deliveryFee')::int, 0) into fee from public.site_settings where key = 'site';
    fee := coalesce(fee, 0);
  end if;

  insert into public.orders (ref, items, subtotal, delivery_fee, total, fulfilment, customer, payment_method, payment_status, user_id)
  values (public.make_ref('MP'), snap, sub, fee, sub + fee, fulfilment,
          jsonb_build_object('name', left(customer->>'name',80), 'phone', customer->>'phone', 'email', left(customer->>'email',120),
                             'address', left(customer->>'address',300), 'area', left(customer->>'area',80), 'notes', left(customer->>'notes',500)),
          payment_method, case when payment_method = 'on_delivery' then 'unpaid' else 'pending' end, auth.uid())
  returning * into o;

  insert into public.order_items (order_id, product_id, name, variant, price, qty)
  select o.id, x->>'productId', x->>'name', x->>'variant', (x->>'price')::int, (x->>'qty')::int from jsonb_array_elements(snap) x;
  return o;
end $$;
grant execute on function public.place_order(jsonb, jsonb, text, text) to anon, authenticated;

-- Order lookup requires ref + the phone number used (or the owner / admin).
create or replace function public.get_order(order_ref text, phone text) returns public.orders
language sql stable security definer set search_path = public as $$
  select * from public.orders o
  where o.ref = upper(order_ref)
    and (public.is_admin() or o.user_id = auth.uid()
         or right(regexp_replace(o.customer->>'phone', '\D', '', 'g'), 9) = right(regexp_replace(coalesce(phone,''), '\D', '', 'g'), 9))
  limit 1;
$$;
grant execute on function public.get_order(text, text) to anon, authenticated;

-- Apply a verified payment to its order/booking/enrolment (used by admin + edge function).
create or replace function public.apply_payment(p_kind text, p_ref text, p_status text, p_amount int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_kind = 'order' then
    update public.orders set payment_status = p_status where ref = p_ref;
  elsif p_kind = 'booking' then
    update public.bookings set payment_status = p_status where ref = p_ref;
  elsif p_kind = 'enrolment' then
    update public.lesson_enrolments set payment_status = p_status,
      amount_paid = amount_paid + case when p_status = 'paid' then p_amount else 0 end where ref = p_ref;
  end if;
end $$;
revoke execute on function public.apply_payment(text, text, text, int) from public, anon, authenticated;

create or replace function public.admin_record_payment(payload jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if coalesce(payload->>'transaction_id','') = '' then raise exception 'Transaction ID is required.'; end if;
  insert into public.payments (kind, ref, amount, currency, method, provider, transaction_id, status, verified_by)
  values (payload->>'kind', payload->>'ref', (payload->>'amount')::int, 'UGX', payload->>'method', 'manual', payload->>'transaction_id', payload->>'status', auth.uid()::text);
  perform public.apply_payment(payload->>'kind', payload->>'ref', payload->>'status', (payload->>'amount')::int);
end $$;
grant execute on function public.admin_record_payment(jsonb) to authenticated;

-- ================================================================ STORAGE
insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict (id) do nothing;
create policy "media public read" on storage.objects for select using (bucket_id = 'media');
create policy "media admin upload" on storage.objects for insert with check (bucket_id = 'media' and public.is_admin());
create policy "media admin update" on storage.objects for update using (bucket_id = 'media' and public.is_admin());
create policy "media admin delete" on storage.objects for delete using (bucket_id = 'media' and public.is_admin());
