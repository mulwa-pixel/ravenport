import React, { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { uploadDisputeEvidence } from '../services/storage';
import type { User } from '@supabase/supabase-js';

type Props = {
  user: User | null;
  notify: (msg: string) => void;
};

type Dispute = {
  id: string;
  transaction_id: string | null;
  reason: string;
  status: string;
  created_at: string;
};

export default function DisputesPage({ user, notify }: Props) {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [reason, setReason] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [files, setFiles] = useState<FileList | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!user || !supabase) return;
    const { data } = await supabase
      .from('disputes')
      .select('*')
      .eq('opened_by_user_id', user.id)
      .order('created_at', { ascending: false });
    setDisputes((data as Dispute[]) || []);
  };

  useEffect(() => {
    load();
  }, [user]);

  const openDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !supabase || !isSupabaseConfigured) {
      notify('Sign in with Supabase configured to open disputes.');
      return;
    }
    if (!reason.trim()) {
      notify('Please describe the issue.');
      return;
    }
    setBusy(true);
    try {
      const { data: dispute, error } = await supabase
        .from('disputes')
        .insert({
          opened_by_user_id: user.id,
          reason: reason.trim(),
          transaction_id: transactionId || null,
          status: 'open',
        })
        .select()
        .single();
      if (error) throw error;

      if (files && files.length > 0 && dispute) {
        const urls = await uploadDisputeEvidence(user.id, files);
        await supabase.from('dispute_evidence').insert(
          urls.map((storage_url) => ({
            dispute_id: dispute.id,
            submitted_by_user_id: user.id,
            storage_url,
          }))
        );
      }

      if (transactionId) {
        await supabase
          .from('transactions')
          .update({ lifecycle_stage: 'disputed' })
          .eq('id', transactionId);
      }

      setReason('');
      setTransactionId('');
      setFiles(null);
      notify('Dispute opened. Our team will review with any evidence you uploaded.');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not open dispute');
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return <div className="p-6 text-slate-600">Sign in to manage disputes.</div>;
  }

  return (
    <div className="p-4 md:p-6 max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Disputes</h2>
        <p className="text-sm text-slate-500">
          For facilitated transactions only. Open a case before confirming receipt if goods or service are not as agreed.
        </p>
      </div>

      <form onSubmit={openDispute} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
        <h3 className="font-semibold">Open a dispute</h3>
        <label className="block text-sm">
          Transaction ID (optional)
          <input
            className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
            value={transactionId}
            onChange={(e) => setTransactionId(e.target.value)}
            placeholder="UUID from your transactions list"
          />
        </label>
        <label className="block text-sm">
          What went wrong?
          <textarea
            className="mt-1 w-full border rounded-lg px-3 py-2 text-sm min-h-[100px]"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
          />
        </label>
        <label className="block text-sm">
          Evidence (photos, receipts — max 8 files, 10MB each)
          <input
            type="file"
            multiple
            accept="image/*,.pdf"
            className="mt-1 block w-full text-sm"
            onChange={(e) => setFiles(e.target.files)}
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 disabled:opacity-50"
        >
          {busy ? 'Submitting…' : 'Submit dispute'}
        </button>
      </form>

      <section>
        <h3 className="font-semibold mb-2">Your cases</h3>
        {disputes.length === 0 ? (
          <p className="text-sm text-slate-500">No disputes yet.</p>
        ) : (
          <ul className="space-y-2">
            {disputes.map((d) => (
              <li key={d.id} className="border border-slate-200 rounded-lg p-3 text-sm bg-white">
                <div className="flex justify-between gap-2">
                  <span className="font-medium">{d.reason.slice(0, 120)}</span>
                  <span className="text-xs uppercase tracking-wide text-slate-500">{d.status}</span>
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  {new Date(d.created_at).toLocaleString()}
                  {d.transaction_id ? ` · tx ${d.transaction_id.slice(0, 8)}…` : ''}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
