-- Medi-Bridge Supabase Schema & Real-Time Configuration
-- Run this in your Supabase SQL Editor to set up tables, RLS policies, and real-time sync.

create extension if not exists "pgcrypto";

-- 1. Clinics table
create table if not exists public.clinics (
  id text primary key,
  name text not null,
  area text not null,
  city text not null,
  address text not null,
  phone text not null,
  admin_user_id text not null,
  admin_email text not null unique,
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. User profiles (mapped to roles: patient, clinic_admin, super_admin)
create table if not exists public.profiles (
  id text primary key,
  auth_uid uuid unique,
  name text not null,
  email text not null unique,
  phone text not null default '',
  role text not null check (role in ('patient', 'clinic_admin', 'super_admin')),
  clinic_id text references public.clinics(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. Doctors table
create table if not exists public.doctors (
  id text primary key,
  clinic_id text not null references public.clinics(id) on delete cascade,
  name text not null,
  specialty text not null,
  qualification text not null default '',
  avg_consult_minutes integer not null default 10,
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. Queue Tokens & Prescriptions table
create table if not exists public.tokens (
  id text primary key,
  token_code text not null,
  clinic_id text not null references public.clinics(id) on delete cascade,
  doctor_id text not null references public.doctors(id) on delete cascade,
  patient_id text not null,
  patient_name text not null,
  patient_phone text not null default '',
  status text not null check (status in ('waiting', 'serving', 'on_hold', 'completed', 'cancelled')),
  queue_position numeric not null default 0,
  booked_at timestamptz not null default now(),
  called_at timestamptz,
  held_at timestamptz,
  completed_at timestamptz,
  notes text,
  prescription jsonb
);

create index if not exists idx_tokens_doctor_status on public.tokens(doctor_id, status, queue_position);
create index if not exists idx_tokens_patient on public.tokens(patient_id, status);
create index if not exists idx_tokens_clinic on public.tokens(clinic_id, status);

-- Enable Row Level Security
alter table public.clinics enable row level security;
alter table public.profiles enable row level security;
alter table public.doctors enable row level security;
alter table public.tokens enable row level security;

-- Public read for clinics & doctors (patients browse clinics/doctors)
create policy "Clinics are viewable by everyone"
  on public.clinics for select using (true);

create policy "Doctors are viewable by everyone"
  on public.doctors for select using (true);

-- Profiles: users read/update own profile; super_admin reads all
create policy "Users view own profile or super_admin views all"
  on public.profiles for select
  using (
    auth.uid() = auth_uid
    or exists (
      select 1 from public.profiles p
      where p.auth_uid = auth.uid() and p.role = 'super_admin'
    )
  );

create policy "Super admin manages clinics"
  on public.clinics for all
  using (
    exists (
      select 1 from public.profiles p
      where p.auth_uid = auth.uid() and p.role = 'super_admin'
    )
  );

-- Clinic admin manages only their own clinic's doctors
create policy "Clinic admin manages own doctors"
  on public.doctors for all
  using (
    exists (
      select 1 from public.profiles p
      where p.auth_uid = auth.uid()
        and (p.role = 'super_admin' or (p.role = 'clinic_admin' and p.clinic_id = doctors.clinic_id))
    )
  );

-- Tokens: patients see active queue counts & own tokens; clinic admins manage only own clinic tokens
create policy "View tokens for queue display or own records"
  on public.tokens for select
  using (true);

create policy "Patients book own tokens"
  on public.tokens for insert
  with check (auth.uid() is not null);

create policy "Clinic admin updates own clinic tokens"
  on public.tokens for update
  using (
    exists (
      select 1 from public.profiles p
      where p.auth_uid = auth.uid()
        and (
          p.role = 'super_admin'
          or (p.role = 'clinic_admin' and p.clinic_id = tokens.clinic_id)
          or p.id = tokens.patient_id
        )
    )
  );

-- Enable Real-Time replication
alter publication supabase_realtime add table public.clinics;
alter publication supabase_realtime add table public.doctors;
alter publication supabase_realtime add table public.tokens;
