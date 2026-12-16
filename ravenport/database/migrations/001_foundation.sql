-- RAVENPORT migration 001: extensions, international reference data and identity.
-- Apply only to a development project first. Supabase provides auth.users.

begin;

create extension if not exists pgcrypto;
create extension if not exists citext;

create table if not exists public.countries (
  code char(2) primary key,
  name text not null,
  region text,
  is_supported boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.currencies (
  code char(3) primary key,
  name text not null,
  symbol text,
  minor_units smallint not null default 2 check (minor_units between 0 and 4),
  is_supported boolean not null default false
);

create table if not exists public.languages (
  code varchar(10) primary key,
  name text not null,
  native_name text,
  is_supported boolean not null default false
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username citext unique,
  display_name text not null,
  avatar_path text,
  bio text,
  country_code char(2) references public.countries(code),
  preferred_currency char(3) references public.currencies(code),
  preferred_language varchar(10) references public.languages(code),
  account_status text not null default 'active'
    check (account_status in ('active','restricted','suspended','closed')),
  profile_visibility text not null default 'public'
    check (profile_visibility in ('public','members','private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_country_idx on public.profiles(country_code);
create index if not exists profiles_status_idx on public.profiles(account_status);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

-- Seed only stable reference values. Country/currency coverage is expanded
-- through reviewed data migrations, not hard-coded assumptions in the app.
insert into public.countries(code,name,region,is_supported) values
('KE','Kenya','Eastern Africa',true),
('UG','Uganda','Eastern Africa',true),
('TZ','Tanzania','Eastern Africa',true),
('RW','Rwanda','Eastern Africa',true),
('GB','United Kingdom','Northern Europe',false),
('US','United States','Northern America',false)
on conflict (code) do nothing;

insert into public.currencies(code,name,symbol,minor_units,is_supported) values
('KES','Kenyan Shilling','KSh',2,true),
('UGX','Ugandan Shilling','USh',0,true),
('TZS','Tanzanian Shilling','TSh',2,true),
('RWF','Rwandan Franc','FRw',0,true),
('USD','US Dollar','$',2,true),
('EUR','Euro','€',2,false),
('GBP','Pound Sterling','£',2,false)
on conflict (code) do nothing;

insert into public.languages(code,name,native_name,is_supported) values
('en','English','English',true),
('sw','Swahili','Kiswahili',true),
('fr','French','Français',false),
('ar','Arabic','العربية',false)
on conflict (code) do nothing;

commit;
