-- Bookkeeping (admin only) + customer phone on profile for Google sign-in prefill.
create table if not exists public.ledger_entries (
  id text primary key default gen_random_uuid()::text,
  date date not null,
  type text not null check (type in ('income','expense')),
  category text not null,
  description text default '',
  amount integer not null check (amount > 0),
  method text default '',
  created_at timestamptz not null default now()
);
alter table public.ledger_entries enable row level security;
create policy "admin ledger" on public.ledger_entries for all using (public.is_admin()) with check (public.is_admin());

-- Google sign-in: Supabase Dashboard -> Authentication -> Providers -> Google (add your Google OAuth client ID/secret),
-- and add your site URL to Authentication -> URL Configuration -> Redirect URLs.
-- Google gives full_name in raw_user_meta_data; handle_new_user() already copies it into profiles.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'))
  on conflict (id) do nothing;
  return new;
end $$;
