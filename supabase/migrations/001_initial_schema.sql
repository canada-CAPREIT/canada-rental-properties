-- CAPREIT rental application portal - initial schema
-- Run only in the Supabase project created for this authorized deployment.
-- All applicant tables have RLS enabled. No anonymous SELECT access is granted.

create extension if not exists pgcrypto;

create table if not exists public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.rental_applications (
  id uuid primary key default gen_random_uuid(),
  reference_number text not null unique,
  full_name text not null,
  email text not null,
  phone text not null,
  current_address text not null,
  property_id text not null,
  property_name text not null,
  property_address text not null,
  unit_type text,
  bedrooms text,
  move_in_date date,
  occupants integer not null check (occupants between 1 and 20),
  monthly_budget numeric(12,2) not null check (monthly_budget >= 0),
  employment_status text,
  employer text,
  monthly_income numeric(12,2),
  previous_address text,
  landlord_reference text,
  privacy_consent boolean not null default false check (privacy_consent = true),
  declaration boolean not null default false check (declaration = true),
  status text not null default 'New' check (status in ('New','Under review','Contacted','Approved','Declined','Withdrawn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.application_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.rental_applications(id) on delete cascade,
  file_name text not null,
  mime_type text not null check (mime_type in ('application/pdf','image/jpeg','image/png')),
  file_size bigint not null check (file_size > 0 and file_size <= 8388608),
  storage_path text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.application_internal_notes (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.rental_applications(id) on delete cascade,
  note text not null check (length(note) between 1 and 5000),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

create index if not exists rental_applications_created_at_idx on public.rental_applications(created_at desc);
create index if not exists rental_applications_name_idx on public.rental_applications using gin (to_tsvector('simple', full_name));
create index if not exists rental_applications_property_idx on public.rental_applications(property_name);
create index if not exists rental_applications_reference_idx on public.rental_applications(reference_number);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_profiles
    where user_id = auth.uid() and is_admin = true
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

alter table public.admin_profiles enable row level security;
alter table public.rental_applications enable row level security;
alter table public.application_documents enable row level security;
alter table public.application_internal_notes enable row level security;

drop policy if exists "admins read own admin profile" on public.admin_profiles;
create policy "admins read own admin profile" on public.admin_profiles
for select to authenticated using (user_id = auth.uid() and is_admin = true);

drop policy if exists "admins can read applications" on public.rental_applications;
create policy "admins can read applications" on public.rental_applications
for select to authenticated using (public.is_admin());

drop policy if exists "admins can update applications" on public.rental_applications;
create policy "admins can update applications" on public.rental_applications
for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins read documents metadata" on public.application_documents;
create policy "admins read documents metadata" on public.application_documents
for select to authenticated using (public.is_admin());

drop policy if exists "admins read notes" on public.application_internal_notes;
create policy "admins read notes" on public.application_internal_notes
for select to authenticated using (public.is_admin());

drop policy if exists "admins create notes" on public.application_internal_notes;
create policy "admins create notes" on public.application_internal_notes
for insert to authenticated with check (public.is_admin() and created_by = auth.uid());

-- Private bucket. Uploads are performed only by the server-side Edge Function.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rental-documents','rental-documents',false,8388608,array['application/pdf','image/jpeg','image/png'])
on conflict (id) do update set public=false, file_size_limit=8388608,
  allowed_mime_types=array['application/pdf','image/jpeg','image/png'];

-- Only administrators can read objects from the private bucket.
drop policy if exists "admins read rental documents" on storage.objects;
create policy "admins read rental documents" on storage.objects
for select to authenticated
using (bucket_id = 'rental-documents' and public.is_admin());

-- There are intentionally no anon insert/select/update policies.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_rental_applications_updated_at
on public.rental_applications;

create trigger set_rental_applications_updated_at
before update on public.rental_applications
for each row
execute function public.set_updated_at();

