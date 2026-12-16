alter table listings add column if not exists delivery_fee numeric(18,2) not null default 0 check (delivery_fee>=0);
alter table orders drop constraint if exists orders_status_check;
alter table orders add constraint orders_status_check check (status in ('pending','paid','needs_refund','expired','refunded'));
alter table order_items add column if not exists status text not null default 'new' check (status in ('new','shipped','received','disputed'));
alter table order_items add column if not exists delivery_fee numeric(18,2) not null default 0;
alter table order_items add column if not exists note text;
alter table order_items add column if not exists rating int check (rating between 1 and 5);
alter table order_items add column if not exists paid_out_at timestamptz;

create or replace function release_order(p uuid) returns void language plpgsql security definer set search_path=public as $$
begin
 update orders set status='expired' where id=p and status='pending';
 if found then
  update listings l set quantity_available=l.quantity_available+i.quantity,
   availability_status=case when l.availability_status='sold_out' then 'available' else l.availability_status end
  from order_items i where i.order_id=p and i.listing_id=l.id;
 end if;
end $$;

-- Reserves stock and creates the order in one transaction.
create or replace function create_order(p_buyer uuid, p_items jsonb, p_address text, p_phone text)
returns orders language plpgsql security definer set search_path=public as $$
declare o orders; l listings; x record; sum numeric := 0; cur text;
begin
 for x in select id from orders where status='pending' and (buyer_id=p_buyer or created_at<now()-interval '30 minutes') loop
  perform release_order(x.id);
 end loop;
 insert into orders(buyer_id,currency,total,delivery_address,phone) values(p_buyer,'KES',0,p_address,p_phone) returning * into o;
 for x in select (e->>'id')::uuid id, sum((e->>'quantity')::int)::int q from jsonb_array_elements(p_items) e group by 1 order by 1 loop
  select * into l from listings where id=x.id for update;
  if not found or l.availability_status<>'available' or x.q is null or x.q<1 or x.q>l.quantity_available or l.unit_price<=0 then
   raise exception 'Not available: %', coalesce(l.title,'item'); end if;
  if cur is not null and cur<>l.original_currency then raise exception 'Pay one currency at a time'; end if;
  cur := l.original_currency;
  update listings set quantity_available=quantity_available-x.q,
   availability_status=case when quantity_available-x.q<=0 then 'sold_out' else availability_status end where id=l.id;
  insert into order_items(order_id,listing_id,seller_id,title,quantity,unit_price,delivery_fee)
   values(o.id,l.id,l.seller_user_id,l.title,x.q,l.unit_price,l.delivery_fee);
  sum := sum + l.unit_price*x.q + l.delivery_fee;
 end loop;
 if cur is null then raise exception 'Cart is empty'; end if;
 update orders set total=sum, currency=cur where id=o.id returning * into o;
 return o;
end $$;

create or replace function mark_order_paid(p_order uuid, p_amount bigint, p_currency text)
returns void language plpgsql security definer set search_path=public as $$
declare o orders;
begin
 select * into o from orders where id=p_order for update;
 if not found or o.status not in ('pending','expired') then return; end if;
 if round(o.total*100)<>p_amount or o.currency<>p_currency then raise exception 'amount mismatch'; end if;
 -- Paid after the reservation lapsed: refund it.
 update orders set status=case when o.status='pending' then 'paid' else 'needs_refund' end, paid_at=now() where id=p_order;
end $$;

create or replace function my_orders()
returns table(item_id bigint, role text, title text, quantity int, currency text, amount numeric, order_status text, item_status text, address text, phone text, note text, rating int)
language sql security definer set search_path=public as $$
 select i.id, case when o.buyer_id=auth.uid() then 'buyer' else 'seller' end, i.title, i.quantity, o.currency::text,
  i.unit_price*i.quantity+i.delivery_fee, o.status, i.status, o.delivery_address, o.phone, i.note, i.rating
 from order_items i join orders o on o.id=i.order_id
 where o.buyer_id=auth.uid() or (i.seller_id=auth.uid() and o.status='paid')
 order by i.id desc
$$;

create or replace function item_action(p_item bigint, p_action text, p_note text default null, p_rating int default null)
returns void language plpgsql security definer set search_path=public as $$
begin
 update order_items i set
  status=case p_action when 'ship' then 'shipped' when 'receive' then 'received' when 'dispute' then 'disputed' else i.status end,
  note=coalesce(p_note,i.note), rating=coalesce(p_rating,i.rating)
 from orders o where i.id=p_item and o.id=i.order_id and o.status='paid' and (
  (p_action='ship' and i.seller_id=auth.uid() and i.status='new') or
  (p_action='receive' and o.buyer_id=auth.uid() and i.status='shipped') or
  (p_action='dispute' and o.buyer_id=auth.uid() and i.status in ('new','shipped')) or
  (p_action='rate' and o.buyer_id=auth.uid() and i.status='received'));
 if not found then raise exception 'Not allowed'; end if;
end $$;

revoke execute on function release_order, create_order, mark_order_paid from public, anon, authenticated;
revoke execute on function my_orders, item_action from public, anon;

-- What you owe sellers. Change 0.00 to your commission rate. Dashboard only.
create or replace view payouts_due as
 select i.id item_id, i.seller_id, o.currency, round((i.unit_price*i.quantity)*(1-0.00)+i.delivery_fee,2) amount
 from order_items i join orders o on o.id=i.order_id
 where o.status='paid' and i.status='received' and i.paid_out_at is null;
revoke all on payouts_due from anon, authenticated;
