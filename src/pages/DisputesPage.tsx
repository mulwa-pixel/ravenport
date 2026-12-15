import React, { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { openDispute, fetchUserDisputes } from '../services/ravenportDbExtended';
import type { CommercialTransaction } from '../types/ravenport';
import type { User } from '@supabase/supabase-js';

interface Props {
  user: User | null;
  transactions: CommercialTransaction[];
  notify: (msg: string) => void;
}

export default function DisputesPage({ user, transactions, notify }: Props) {
  const [disputes, setDisputes] = useState<Record<string, unknown>[]>([]);
  const [txId, setTxId] = useState('');
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!user) return;
    const d = await fetchUserDisputes(user.id);
    setDisputes(d);
  };

  useEffect(() => { load(); }, [user]);

  const eligible = transactions.filter((t) =>
    ['payment_confirmed', 'fulfilment', 'completion_confirmed', 'settled'].includes(t.stage)
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !txId || !reason) return;
    setLoading(true);
    try {
      await openDispute({ transactionId: txId, userId: user.id, reason, description });
      notify('Dispute opened. Both parties can submit evidence.');
      setReason('');
      setDescription('');
      setTxId('');
      await load();
    } catch {
      notify('Could not open dispute');
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Dispute Management</h1>
        <p className="text-slate-400 text-sm">
          Structured process: evidence → investigation → resolution. Outcomes affect reputation.
        </p>
      </div>

      <form onSubmit={submit} className="bg-slate-900/80 border border-slate-700 rounded-2xl p-6 space-y-4">
        <h3 className="font-semibold text-white flex items-center gap-2">
          <AlertTriangle size={16} className="text-amber-400" /> Open a dispute
        </h3>
        <div>
          <label className="text-xs text-slate-400 block mb-1">Transaction</label>
          <select required value={txId} onChange={(e) => setTxId(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white">
            <option value="">Select transaction</option>
            {eligible.map((t) => (
              <option key={t.id} value={t.id}>{t.reference} — {t.title}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-slate-400 block mb-1">Reason</label>
          <input required value={reason} onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Quantity shortfall, quality issue, non-delivery"
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
        </div>
        <div>
          <label className="text-xs text-slate-400 block mb-1">Description / evidence notes</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3}
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
        </div>
        <button type="submit" disabled={loading || !user}
          className="bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg">
          {loading ? 'Submitting…' : 'Open dispute'}
        </button>
      </form>

      <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-6">
        <h3 className="font-semibold text-white mb-4">Your disputes</h3>
        {disputes.length === 0 ? (
          <p className="text-slate-500 text-sm">No disputes opened.</p>
        ) : (
          <div className="space-y-3">
            {disputes.map((d) => (
              <div key={String(d.id)} className="border border-slate-800 rounded-xl p-4">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <div className="text-sm font-medium text-white">{String(d.reason)}</div>
                    <div className="text-xs text-slate-400 mt-1">{String(d.description || '')}</div>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-full bg-amber-500/15 text-amber-400">{String(d.status)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
