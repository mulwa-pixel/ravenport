import React, { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, Package, Handshake } from 'lucide-react';
import { fetchUserListingStats } from '../services/ravenportDbExtended';
import type { User } from '@supabase/supabase-js';

interface Props {
  user: User | null;
}

export default function AnalyticsPage({ user }: Props) {
  const [stats, setStats] = useState<{
    totalListings: number;
    activeListings: number;
    totalTransactions: number;
    completedTransactions: number;
    gmv: number;
  } | null>(null);

  useEffect(() => {
    if (!user) return;
    fetchUserListingStats(user.id).then(setStats);
  }, [user]);

  if (!user) {
    return <p className="text-slate-400 p-8">Sign in to view analytics.</p>;
  }

  const cards = [
    { label: 'Total listings', value: stats?.totalListings ?? '—', icon: Package },
    { label: 'Active listings', value: stats?.activeListings ?? '—', icon: TrendingUp },
    { label: 'Transactions', value: stats?.totalTransactions ?? '—', icon: Handshake },
    { label: 'Completed GMV', value: stats ? `KES ${stats.gmv.toLocaleString()}` : '—', icon: BarChart3 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Analytics & Insights</h1>
        <p className="text-slate-400 text-sm">Phase 7 — performance signals from your live marketplace activity.</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-slate-900/80 border border-slate-700 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
              <c.icon size={14} /> {c.label}
            </div>
            <div className="text-2xl font-bold text-white">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-6">
        <h3 className="font-semibold text-white mb-3">Recommendations</h3>
        <ul className="space-y-2 text-sm text-slate-300">
          <li>• Complete identity verification to increase buyer trust and conversion.</li>
          <li>• Listings with photos and clear units convert significantly better.</li>
          <li>• Respond to Wanted requests within 24h to improve match ranking.</li>
          <li>• Keep fulfilment evidence updated — it feeds reputation scoring.</li>
        </ul>
      </div>
    </div>
  );
}
