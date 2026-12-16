-- RAVENPORT migration 003: universal category engine, listings and wanted requests.
begin;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories(id),
  slug citext not null unique,
  name text not null,
  description text,
  icon_key text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.category_attributes (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  attribute_key citext not null,
  label text not null,
  data_type text not null check (data_type in ('text','number','boolean','date','select','multi_select')),
  is_required boolean not null default false,
  is_filterable boolean not null default false,
  unit_label text,
  options jsonb not null default '[]'::jsonb,
  validation_rules jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  unique(category_id, attribute_key)
);

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_profile_id uuid not null references public.profiles(id),
  business_id uuid references public.businesses(id),
  category_id uuid not null references public.categories(id),
  listing_type text not null default 'product'
    check (listing_type in ('product','service','property','digital','transport','opportunity')),
  title text not null,
  slug citext,
  description text not null,
  price_type text not null default 'fixed'
    check (price_type in ('fixed','negotiable','quote','free','starting_at')),
  price_amount numeric(20,6) check (price_amount is null or price_amount >= 0),
  currency_code char(3) references public.currencies(code),
  country_code char(2) references public.countries(code),
  region text,
  city text,
  attributes jsonb not null default '{}'::jsonb,
  quantity numeric(20,6) check (quantity is null or quantity >= 0),
  quantity_unit text,
  availability_status text not null default 'available'
    check (availability_status in ('available','limited','unavailable','preorder','on_request')),
  publication_status text not null default 'draft'
    check (publication_status in ('draft','pending_review','published','paused','rejected','archived')),
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((price_amount is null) or (currency_code is not null))
);

create table if not exists public.listing_media (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  storage_path text not null,
  media_type text not null check (media_type in ('image','video','document')),
  alt_text text,
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.listing_inventory (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null unique references public.listings(id) on delete cascade,
  quantity_available numeric(20,6) not null default 0 check (quantity_available >= 0),
  quantity_reserved numeric(20,6) not null default 0 check (quantity_reserved >= 0),
  unit text,
  updated_at timestamptz not null default now(),
  check (quantity_reserved <= quantity_available)
);

create table if not exists public.wanted_requests (
  id uuid primary key default gen_random_uuid(),
  requester_profile_id uuid not null references public.profiles(id),
  business_id uuid references public.businesses(id),
  category_id uuid not null references public.categories(id),
  title text not null,
  description text not null,
  requirements jsonb not null default '{}'::jsonb,
  budget_min numeric(20,6),
  budget_max numeric(20,6),
  currency_code char(3) references public.currencies(code),
  country_code char(2) references public.countries(code),
  region text,
  city text,
  needed_by timestamptz,
  status text not null default 'open'
    check (status in ('draft','open','matching','paused','fulfilled','cancelled','expired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (budget_min is null or budget_min >= 0),
  check (budget_max is null or budget_max >= 0),
  check (budget_min is null or budget_max is null or budget_max >= budget_min),
  check ((budget_min is null and budget_max is null) or currency_code is not null)
);

create index if not exists listings_discovery_idx
  on public.listings(category_id, country_code, publication_status, created_at desc);
create index if not exists listings_owner_idx on public.listings(owner_profile_id, created_at desc);
create index if not exists listings_business_idx on public.listings(business_id, publication_status);
create index if not exists listings_search_idx
  on public.listings using gin (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(description,'')));
create index if not exists wanted_discovery_idx
  on public.wanted_requests(category_id, country_code, status, created_at desc);
create index if not exists wanted_requester_idx
  on public.wanted_requests(requester_profile_id, created_at desc);

drop trigger if exists listings_set_updated_at on public.listings;
create trigger listings_set_updated_at before update on public.listings
for each row execute function public.set_updated_at();

drop trigger if exists wanted_requests_set_updated_at on public.wanted_requests;
create trigger wanted_requests_set_updated_at before update on public.wanted_requests
for each row execute function public.set_updated_at();

insert into public.categories(slug,name,description,icon_key,sort_order) values
('agriculture','Agriculture','Produce, livestock, agricultural inputs and equipment','sprout',1),
('general-goods','General goods','Electronics, machinery and consumer or commercial goods','package',2),
('transport','Transport & logistics','Freight, vehicles, storage and delivery capacity','truck',3),
('services','Services','Professional, technical and local services','briefcase',4),
('digital','Digital products','Software, apps, licences and digital assets','monitor',5),
('property','Property & opportunities','Land, buildings and commercial opportunities','building',6)
on conflict (slug) do nothing;

commit;
