-- RAVENPORT migration 002: organizations, memberships and authorization.
begin;

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  legal_name text not null,
  trading_name text,
  slug citext not null unique,
  description text,
  business_type text not null default 'company'
    check (business_type in ('sole_trader','partnership','company','cooperative','nonprofit','other')),
  registration_country char(2) references public.countries(code),
  registration_number text,
  website_url text,
  public_email citext,
  public_phone text,
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','pending','verified','rejected','expired')),
  status text not null default 'active'
    check (status in ('active','restricted','suspended','closed')),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.business_members (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  member_role text not null default 'member'
    check (member_role in ('owner','administrator','manager','finance','catalog_manager','support','member')),
  permissions text[] not null default '{}',
  membership_status text not null default 'active'
    check (membership_status in ('invited','active','suspended','removed')),
  invited_by uuid references public.profiles(id),
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  unique (business_id, profile_id)
);

create index if not exists business_members_profile_idx
  on public.business_members(profile_id, membership_status);
create index if not exists businesses_status_idx on public.businesses(status);

drop trigger if exists businesses_set_updated_at on public.businesses;
create trigger businesses_set_updated_at before update on public.businesses
for each row execute function public.set_updated_at();

-- A creator becomes the initial owner. This trigger keeps ownership creation atomic.
create or replace function public.add_business_creator_as_owner()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.business_members(
    business_id, profile_id, member_role, membership_status, joined_at
  ) values (new.id, new.created_by, 'owner', 'active', now());
  return new;
end;
$$;

drop trigger if exists business_creator_owner on public.businesses;
create trigger business_creator_owner after insert on public.businesses
for each row execute function public.add_business_creator_as_owner();

commit;
