create table if not exists orders(
 id uuid primary key default gen_random_uuid(),
 buyer_id uuid not null references auth.users(id),
 currency char(3) not null, total numeric(18,2) not null,
 status text not null default 'pending' check (status in ('pending','paid','needs_refund')),
 delivery_address text not null, phone text not null,
 created_at timestamptz default now(), paid_at timestamptz);
create table if not exists order_items(
 id bigint generated always as identity primary key,
 order_id uuid not null references orders(id) on delete cascade,
 listing_id uuid not null references listings(id),
 seller_id uuid not null, title text not null,
 quantity int not null check (quantity>0), unit_price numeric(18,2) not null);
alter table orders enable row level security;
alter table order_items enable row level security;
-- No insert/update policies: only server functions can write orders.
create policy "buyer reads orders" on orders for select using (buyer_id=auth.uid());
create policy "buyer or seller reads items" on order_items for select using (
 seller_id=auth.uid() or exists(select 1 from orders o where o.id=order_id and o.buyer_id=auth.uid()));

-- Atomic and safe to call twice.
create or replace function mark_order_paid(p_order uuid, p_amount bigint, p_currency text)
returns void language plpgsql security definer set search_path=public as $$
declare o orders; i order_items; short boolean := false;
begin
 select * into o from orders where id=p_order for update;
 if not found or o.status<>'pending' then return; end if;
 if round(o.total*100)<>p_amount or o.currency<>p_currency then raise exception 'amount mismatch'; end if;
 for i in select * from order_items where order_id=p_order order by listing_id loop
  update listings set quantity_available=quantity_available-i.quantity,
   availability_status=case when quantity_available-i.quantity<=0 then 'sold_out' else availability_status end
   where id=i.listing_id and quantity_available>=i.quantity;
  if not found then short := true; end if;
 end loop;
 update orders set status=case when short then 'needs_refund' else 'paid' end, paid_at=now() where id=p_order;
end $$;
revoke execute on function mark_order_paid from public, anon, authenticated;

-- Close holes: any signed-in user could read all messages; parties could edit their own payment status.
drop policy if exists "Authenticated users read messages" on messages;
create policy "participants read messages" on messages for select using (exists(select 1 from conversations c where c.id=conversation_id and auth.uid() in (c.initiator_user_id, c.counterparty_user_id)));
drop policy if exists "Transaction parties update own transactions" on transactions;
