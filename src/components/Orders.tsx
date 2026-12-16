import { useState } from 'react';
import { supabase } from '../lib/supabase';

type Row = { item_id: number; role: 'buyer' | 'seller'; title: string; quantity: number; currency: string; amount: number; order_status: string; item_status: string; address: string; phone: string; note: string | null; rating: number | null };

export function Orders() {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [msg, setMsg] = useState('');

  const refresh = async () => {
    if (!supabase) return setMsg('Store is not connected yet.');
    const { data, error } = await supabase.rpc('my_orders');
    setRows(data ?? []);
    setMsg(error ? 'Sign in to see your orders.' : data?.length ? '' : 'No orders yet.');
  };
  const act = async (id: number, action: string, extra: { p_note?: string; p_rating?: number } = {}) => {
    const { error } = await supabase!.rpc('item_action', { p_item: id, p_action: action, ...extra });
    await refresh();
    if (error) setMsg(error.message);
  };
  const btn = 'mr-2 mt-2 rounded border border-slate-300 px-3 py-1';

  if (!open) return <button onClick={() => { setOpen(true); refresh(); }} className="fixed bottom-4 left-4 z-40 rounded-full bg-slate-900 px-5 py-3 font-bold text-white shadow-lg">My orders</button>;
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-white p-5 text-slate-900">
      <button onClick={() => setOpen(false)} className="float-right">Close</button>
      <h2 className="mb-4 text-lg font-bold">My orders</h2>
      {msg && <p role="status">{msg}</p>}
      {rows.map((r) => (
        <div key={r.item_id} className="mb-3 rounded-lg border p-3 text-sm">
          <b>{r.title} × {r.quantity}</b>
          <p>{r.role === 'buyer' ? 'You bought' : 'You sold'} · {r.currency} {Number(r.amount).toLocaleString()} · {r.order_status === 'paid' ? r.item_status : r.order_status}</p>
          {r.role === 'seller' && <p>Deliver to: {r.address}, {r.phone}</p>}
          {r.note && <p>Problem reported: {r.note}</p>}
          {r.order_status === 'paid' && <>
            {r.role === 'seller' && r.item_status === 'new' && <button className={btn} onClick={() => act(r.item_id, 'ship')}>Mark shipped</button>}
            {r.role === 'buyer' && r.item_status === 'shipped' && <button className={btn} onClick={() => act(r.item_id, 'receive')}>Confirm received</button>}
            {r.role === 'buyer' && ['new', 'shipped'].includes(r.item_status) && <button className={btn} onClick={() => act(r.item_id, 'dispute', { p_note: 'Buyer reported a problem' })}>Report a problem</button>}
            {r.role === 'buyer' && r.item_status === 'received' && (r.rating ? <p>Your rating: {r.rating}/5</p> :
              [1, 2, 3, 4, 5].map((n) => <button key={n} className={btn} aria-label={`Rate ${n} of 5`} onClick={() => act(r.item_id, 'rate', { p_rating: n })}>{n}★</button>))}
          </>}
        </div>
      ))}
    </div>
  );
}
