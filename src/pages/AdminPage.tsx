import React, { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { User } from '@supabase/supabase-js';

type Props = {
  user: User | null;
  notify: (msg: string) => void;
};

type PayoutRow = {
  transaction_id: string;
  transaction_reference: string;
  seller_user_id: string;
  currency: string;
  amount: number;
  lifecycle_stage: string;
};

type VerificationRow = {
  id: string;
  user_id: string;
  document_type: string;
  document_url: string | null;
  notes: string | null;
  status: string;
  created_at: string;
};

/**
 * Basic admin panel.
 * Access: user must exist in platform_admins (insert your user id in Supabase after first login).
 */
export default function AdminPage({ user, notify }: Props) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [payouts, setPayouts] = useState<PayoutRow[]>([]);
  const [verifications, setVerifications] = useState<VerificationRow[]>([]);
  const [disputes, setDisputes] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    if (!user || !isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }
    (async () => {
      const { data: adminRow } = await supabase
        .from('platform_admins')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle();
      setIsAdmin(!!adminRow);
      if (!adminRow) {
        setLoading(false);
        return;
      }

      // Service role not available on client — use tables the admin policies allow,
      // or call an edge function later. For now read verification_requests & disputes
      // if RLS allows admin; otherwise show instructions.
      const { data: v } = await supabase
        .from('verification_requests')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(50);
      setVerifications((v as VerificationRow[]) || []);

      const { data: d } = await supabase
        .from('disputes')
        .select('*')
        .eq('status', 'open')
        .order('created_at', { ascending: false })
        .limit(50);
      setDisputes(d || []);

      // Payouts view is revoked from authenticated; use transactions filter instead
      const { data: txs } = await supabase
        .from('transactions')
        .select('id, transaction_reference, seller_user_id, original_currency, subtotal_amount, platform_fee_amount, lifecycle_stage, paid_at, settled_at')
        .eq('transaction_mode', 'facilitated')
        .in('lifecycle_stage', ['completion_confirmed', 'settled'])
        .is('settled_at', null)
        .not('paid_at', 'is', null)
        .limit(50);

      setPayouts(
        (txs || []).map((t: Record<string, unknown>) => ({
          transaction_id: String(t.id),
          transaction_reference: String(t.transaction_reference),
          seller_user_id: String(t.seller_user_id),
          currency: String(t.original_currency || 'KES'),
          amount: Number(t.subtotal_amount || 0) - Number(t.platform_fee_amount || 0),
          lifecycle_stage: String(t.lifecycle_stage),
        }))
      );
      setLoading(false);
    })();
  }, [user]);

  const markSettled = async (transactionId: string) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('transactions')
      .update({
        lifecycle_stage: 'settled',
        settled_at: new Date().toISOString(),
      })
      .eq('id', transactionId);
    if (error) {
      notify('Could not mark settled: ' + error.message);
      return;
    }
    setPayouts((prev) => prev.filter((p) => p.transaction_id !== transactionId));
    notify('Marked settled — record your off-platform payout to the seller.');
  };

  const reviewVerification = async (id: string, status: 'approved' | 'rejected') => {
    if (!supabase || !user) return;
    const { error } = await supabase
      .from('verification_requests')
      .update({ status, reviewer_id: user.id, reviewed_at: new Date().toISOString() })
      .eq('id', id);
    if (error) {
      notify(error.message);
      return;
    }
    const row = verifications.find((v) => v.id === id);
    if (row) {
      await supabase
        .from('user_profiles')
        .update({ verification_status: status === 'approved' ? 'verified' : 'rejected' })
        .eq('user_id', row.user_id);
    }
    setVerifications((prev) => prev.filter((v) => v.id !== id));
    notify(`Verification ${status}`);
  };

  if (!user) {
    return <div className="p-6 text-slate-600">Sign in to access admin tools.</div>;
  }
  if (loading) {
    return <div className="p-6 text-slate-600">Checking admin access…</div>;
  }
  if (!isAdmin) {
    return (
      <div className="p-6 max-w-xl space-y-3">
        <h2 className="text-xl font-semibold">Admin</h2>
        <p className="text-slate-600 text-sm">
          Your account is not in <code className="bg-slate-100 px-1 rounded">platform_admins</code>.
          After your first login, run in Supabase SQL Editor:
        </p>
        <pre className="bg-slate-900 text-slate-100 text-xs p-3 rounded-lg overflow-x-auto">
{`insert into platform_admins (user_id)
values ('${user.id}');`}
        </pre>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-8 max-w-5xl">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Admin panel</h2>
        <p className="text-sm text-slate-500">Payouts, verification reviews, open disputes</p>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <h3 className="font-semibold text-lg mb-3">Seller payouts due</h3>
        {payouts.length === 0 ? (
          <p className="text-sm text-slate-500">No payouts waiting.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 border-b">
                  <th className="py-2 pr-2">Reference</th>
                  <th className="py-2 pr-2">Seller</th>
                  <th className="py-2 pr-2">Amount</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((p) => (
                  <tr key={p.transaction_id} className="border-b border-slate-100">
                    <td className="py-2 pr-2 font-mono text-xs">{p.transaction_reference}</td>
                    <td className="py-2 pr-2 font-mono text-xs">{p.seller_user_id.slice(0, 8)}…</td>
                    <td className="py-2 pr-2">
                      {p.currency} {p.amount.toLocaleString()}
                    </td>
                    <td className="py-2">
                      <button
                        type="button"
                        onClick={() => markSettled(p.transaction_id)}
                        className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                      >
                        Mark paid out
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-slate-400 mt-2">
          Pay the seller off-platform (bank / Paystack transfer), then mark paid out here.
        </p>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <h3 className="font-semibold text-lg mb-3">Identity verification queue</h3>
        {verifications.length === 0 ? (
          <p className="text-sm text-slate-500">No pending requests.</p>
        ) : (
          <ul className="space-y-3">
            {verifications.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-2 justify-between border-b border-slate-100 pb-2">
                <div className="text-sm">
                  <div className="font-medium">{v.document_type}</div>
                  <div className="text-xs text-slate-500 font-mono">{v.user_id}</div>
                  {v.document_url && (
                    <a href={v.document_url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 underline">
                      View document
                    </a>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => reviewVerification(v.id, 'approved')}
                    className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewVerification(v.id, 'rejected')}
                    className="px-3 py-1 rounded-lg bg-red-600 text-white text-xs"
                  >
                    Reject
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <h3 className="font-semibold text-lg mb-3">Open disputes</h3>
        {disputes.length === 0 ? (
          <p className="text-sm text-slate-500">None open.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {disputes.map((d) => (
              <li key={String(d.id)} className="border-b border-slate-100 py-2">
                <span className="font-medium">{String(d.reason)}</span>
                <span className="text-xs text-slate-400 ml-2">{String(d.status)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
