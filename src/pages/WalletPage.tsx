import React, { useEffect, useState } from 'react';
import { Wallet, CreditCard, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { fetchUserSettlements } from '../services/ravenportDbExtended';
import { startPaystackCheckout } from '../services/ravenportDb';
import type { CommercialTransaction } from '../types/ravenport';
import type { User } from '@supabase/supabase-js';

interface Props {
  user: User | null;
  transactions: CommercialTransaction[];
  notify: (msg: string) => void;
}

export default function WalletPage({ user, transactions, notify }: Props) {
  const [settlements, setSettlements] = useState<Record<string, unknown>[]>([]);
  const [payingTx, setPayingTx] = useState<string | null>(null);
  

  useEffect(() => {
    if (!user) return;
    fetchUserSettlements(user.id).then(setSettlements);
  }, [user]);

  const pendingPayments = transactions.filter(
    (t) => t.stage === 'agreement' || t.stage === 'payment_initiated'
  );

  const handlePay = async (tx: CommercialTransaction) => {
    if (!user) {
      notify('Sign in to initiate payment');
      return;
    }
    if (!user.email) {
      notify('Your account needs a verified email address before payment.');
      return;
    }
    setPayingTx(tx.id);
    try {
      const result = await startPaystackCheckout({
        transactionId: tx.id,
        email: user.email,
        amount: tx.originalAmount + tx.platformFee,
        currency: tx.originalCurrency,
      });
      if (result?.authorization_url) {
        window.location.assign(result.authorization_url);
        return;
      }
      throw new Error(result?.error || 'The payment provider did not return a checkout URL.');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Payment initialization failed.');
      setPayingTx(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Wallet & Payments</h1>
        <p className="text-slate-400 text-sm">
          Payments are processed by the configured payment provider. A successful charge does not mean RAVENPORT holds funds in regulated escrow.
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { label: 'Pending settlements', value: settlements.filter((s) => s.status !== 'completed').length, icon: ArrowDownLeft },
          { label: 'Completed payouts', value: settlements.filter((s) => s.status === 'completed').length, icon: ArrowUpRight },
          { label: 'Awaiting payment', value: pendingPayments.length, icon: CreditCard },
        ].map((s) => (
          <div key={s.label} className="bg-slate-900/80 border border-slate-700 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
              <s.icon size={14} /> {s.label}
            </div>
            <div className="text-2xl font-bold text-white">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-6">
        <h3 className="font-semibold text-white mb-3 flex items-center gap-2"><Wallet size={16} /> Pay on open transactions</h3>
        {pendingPayments.length === 0 ? (
          <p className="text-slate-500 text-sm">No transactions awaiting payment.</p>
        ) : (
          <div className="space-y-3">
            {pendingPayments.map((tx) => (
              <div key={tx.id} className="flex flex-wrap items-center justify-between gap-3 border border-slate-800 rounded-xl p-4">
                <div>
                  <div className="text-sm font-medium text-white">{tx.reference}</div>
                  <div className="text-xs text-slate-400">{tx.title}</div>
                  <div className="text-sm text-emerald-400 mt-1">
                    {tx.originalCurrency} {(tx.originalAmount + tx.platformFee).toLocaleString()}
                    <span className="text-slate-500 ml-2">(incl. fee {tx.platformFee})</span>
                  </div>
                </div>
                <button
                  disabled={payingTx === tx.id}
                  onClick={() => handlePay(tx)}
                  className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg"
                >
                  {payingTx === tx.id ? 'Processing…' : 'Pay now'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-6">
        <h3 className="font-semibold text-white mb-3">Settlement history</h3>
        {settlements.length === 0 ? (
          <p className="text-slate-500 text-sm">No settlements yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-800">
                  <th className="py-2">Amount</th>
                  <th className="py-2">Currency</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Provider</th>
                </tr>
              </thead>
              <tbody>
                {settlements.map((s) => (
                  <tr key={String(s.id)} className="border-b border-slate-800/50 text-slate-300">
                    <td className="py-2">{Number(s.net_settled_amount).toLocaleString()}</td>
                    <td className="py-2">{String(s.settlement_currency)}</td>
                    <td className="py-2">{String(s.status)}</td>
                    <td className="py-2">{String(s.payout_provider)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
