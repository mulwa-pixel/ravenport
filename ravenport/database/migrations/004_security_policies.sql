-- RAVENPORT migration 004: row-level security baseline.
-- API authorization must still verify JWTs and resource permissions.
begin;

alter table public.countries enable row level security;
alter table public.currencies enable row level security;
alter table public.languages enable row level security;
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.categories enable row level security;
alter table public.category_attributes enable row level security;
alter table public.listings enable row level security;
alter table public.listing_media enable row level security;
alter table public.listing_inventory enable row level security;
alter table public.wanted_requests enable row level security;

create policy "reference data readable by everyone"
on public.countries for select using (true);
create policy "currency data readable by everyone"
on public.currencies for select using (true);
create policy "language data readable by everyone"
on public.languages for select using (true);
create policy "active categories readable by everyone"
on public.categories for select using (is_active = true);
create policy "category attributes readable by everyone"
on public.category_attributes for select using (
  exists(select 1 from public.categories c where c.id = category_id and c.is_active = true)
);

create policy "profiles visible according to visibility"
on public.profiles for select using (
  id = auth.uid()
  or profile_visibility = 'public'
  or (profile_visibility = 'members' and auth.uid() is not null)
);
create policy "users insert own profile"
on public.profiles for insert with check (id = auth.uid());
create policy "users update own profile"
on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

create policy "businesses visible to members"
on public.businesses for select using (
  exists(select 1 from public.business_members bm
    where bm.business_id = id and bm.profile_id = auth.uid()
      and bm.membership_status = 'active')
);
create policy "authenticated users create business"
on public.businesses for insert with check (created_by = auth.uid());
create policy "business administrators update business"
on public.businesses for update using (
  exists(select 1 from public.business_members bm
    where bm.business_id = id and bm.profile_id = auth.uid()
      and bm.membership_status = 'active'
      and bm.member_role in ('owner','administrator'))
);

create policy "members see own memberships"
on public.business_members for select using (
  profile_id = auth.uid()
  or exists(select 1 from public.business_members own
    where own.business_id = business_id and own.profile_id = auth.uid()
      and own.membership_status = 'active'
      and own.member_role in ('owner','administrator'))
);

create policy "published listings are public; owners see own"
on public.listings for select using (
  publication_status = 'published'
  or owner_profile_id = auth.uid()
  or exists(select 1 from public.business_members bm
    where bm.business_id = listings.business_id and bm.profile_id = auth.uid()
      and bm.membership_status = 'active')
);
create policy "owners create listings"
on public.listings for insert with check (
  owner_profile_id = auth.uid()
  and (business_id is null or exists(select 1 from public.business_members bm
    where bm.business_id = listings.business_id and bm.profile_id = auth.uid()
      and bm.membership_status = 'active'
      and (bm.member_role in ('owner','administrator','manager','catalog_manager')
        or 'listing:create' = any(bm.permissions))))
);
create policy "owners update listings"
on public.listings for update using (
  owner_profile_id = auth.uid()
  or exists(select 1 from public.business_members bm
    where bm.business_id = listings.business_id and bm.profile_id = auth.uid()
      and bm.membership_status = 'active'
      and (bm.member_role in ('owner','administrator','manager','catalog_manager')
        or 'listing:update' = any(bm.permissions)))
);

create policy "media visible with listing"
on public.listing_media for select using (
  exists(select 1 from public.listings l where l.id = listing_id
    and (l.publication_status = 'published' or l.owner_profile_id = auth.uid()
      or exists(select 1 from public.business_members bm
        where bm.business_id = l.business_id and bm.profile_id = auth.uid()
          and bm.membership_status = 'active')))
);
create policy "listing owners manage media"
on public.listing_media for all using (
  exists(select 1 from public.listings l where l.id = listing_id
    and (l.owner_profile_id = auth.uid()
      or exists(select 1 from public.business_members bm
        where bm.business_id = l.business_id and bm.profile_id = auth.uid()
          and bm.membership_status = 'active'
          and bm.member_role in ('owner','administrator','manager','catalog_manager'))))
) with check (
  exists(select 1 from public.listings l where l.id = listing_id
    and (l.owner_profile_id = auth.uid()
      or exists(select 1 from public.business_members bm
        where bm.business_id = l.business_id and bm.profile_id = auth.uid()
          and bm.membership_status = 'active'
          and bm.member_role in ('owner','administrator','manager','catalog_manager'))))
);

create policy "inventory visible when listing visible"
on public.listing_inventory for select using (
  exists(select 1 from public.listings l where l.id = listing_id
    and (l.publication_status = 'published' or l.owner_profile_id = auth.uid()))
);

create policy "wanted requests public when open"
on public.wanted_requests for select using (
  status in ('open','matching') or requester_profile_id = auth.uid()
  or exists(select 1 from public.business_members bm
    where bm.business_id = wanted_requests.business_id and bm.profile_id = auth.uid()
      and bm.membership_status = 'active')
);
create policy "requesters create wanted requests"
on public.wanted_requests for insert with check (requester_profile_id = auth.uid());
create policy "requesters update own wanted requests"
on public.wanted_requests for update using (requester_profile_id = auth.uid())
with check (requester_profile_id = auth.uid());

commit;
