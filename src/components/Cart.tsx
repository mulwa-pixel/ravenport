import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

type Line = { id: string; title: string; price: number; currency: string; quantity: number };
const isLive = (id: string) => /^[0-9a-f-]{36}$/i.test(id); // demo items can't be bought
const load = (): Line[] => { try { return JSON.parse(localStorage.getItem('rvp-cart') || '[]'); } catch { return []; } };

export function AddToCart({ item }: { item: { id: string; title: string; unitPrice: number; originalCurrency: string } }) {
  if (!isLive(item.id)) return null;
  return (
    <button className="mb-3 w-full rounded-lg bg-amber-400 py-2 text-sm font-semibold text-slate-900"
      onClick={() => window.dispatchEvent(new CustomEvent('rvp-add', { detail: { id: item.id, title: item.title, price: item.unitPrice, currency: item.originalCurrency, quantity: 1 } }))}>
      Add to cart
    </button>
  );
}

export function CartDrawer() {
  const [lines, setLines] = useState<Line[]>(load);
  const [open, setOpen] = useState(false);
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { try { localStorage.setItem('rvp-cart', JSON.stringify(lines)); } catch { /* storage blocked */ } }, [lines]);
  useEffect(() => {
    const add = (e: Event) => {
      const n = (e as CustomEvent<Line>).detail;
      setLines((c) => c.some((l) => l.id === n.id) ? c.map((l) => l.id === n.id ? { ...l, quantity: l.quantity + 1 } : l) : [...c, n]);
      setOpen(true);
    };
    window.addEventListener('rvp-add', add);
    const ref = new URLSearchParams(location.search).get('reference');
    if (ref && supabase) supabase.from('orders').select('status').eq('id', ref).maybeSingle().then(({ data }) => {
      setOpen(true);
      if (data?.status === 'paid') { setLines([]); setMsg('Payment received. Thank you!'); }
      else setMsg('Payment not confirmed yet. Refresh in a minute before paying again.');
    });
    return () => window.removeEventListener('rvp-add', add);
  }, []);

  const pay = async () => {
    if (!supabase) return setMsg('Store is not connected yet.');
    setBusy(true); setMsg('');
    const { data, error } = await supabase.functions.invoke('checkout', { body: { items: lines, address, phone } });
    if (data?.url) return location.assign(data.url);
    const detail = await (error as any)?.context?.json?.().catch(() => null);
    setMsg(detail?.error || 'Checkout failed. Sign in and try again.'); setBusy(false);
  };

  const total = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  if (!open) return <button onClick={() => setOpen(true)} className="fixed bottom-4 right-4 z-50 rounded-full bg-amber-400 px-5 py-3 font-bold text-slate-900 shadow-lg">Cart ({lines.length})</button>;
  return (
    <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-sm overflow-y-auto bg-white p-5 text-slate-900 shadow-2xl">
      <button onClick={() => setOpen(false)} className="float-right">Close</button>
      <h2 className="mb-4 text-lg font-bold">Your cart</h2>
      {lines.length === 0 && <p>Your cart is empty.</p>}
      {lines.map((l) => (
        <div key={l.id} className="mb-3 flex justify-between gap-2 text-sm">
          <span>{l.title} × {l.quantity}<br />{l.currency} {(l.price * l.quantity).toLocaleString()}</span>
          <button onClick={() => setLines(lines.filter((x) => x.id !== l.id))}>Remove</button>
        </div>
      ))}
      {lines.length > 0 && <>
        <p className="my-3 font-bold">Before delivery: {lines[0].currency} {total.toLocaleString()}</p>
        <input className="mb-2 w-full border p-2" placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <textarea className="mb-2 w-full border p-2" placeholder="Delivery address" value={address} onChange={(e) => setAddress(e.target.value)} />
        <button disabled={busy || !phone || !address} onClick={pay} className="w-full rounded-lg bg-slate-900 py-3 font-bold text-white disabled:opacity-40">{busy ? 'Opening payment…' : 'Pay now'}</button>
      </>}
      {msg && <p role="status" className="mt-3">{msg}</p>}
    </aside>
  );
}
