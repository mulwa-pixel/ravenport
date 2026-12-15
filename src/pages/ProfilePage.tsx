import React, { useEffect, useState } from 'react';
import { ShieldCheck, Star, Building2, UserCheck } from 'lucide-react';
import {
  fetchOrCreateProfile,
  updateProfile,
  submitVerification,
  fetchVerifications,
} from '../services/ravenportDbExtended';
import type { User } from '@supabase/supabase-js';

interface Props {
  user: User | null;
  notify: (msg: string) => void;
}

export default function ProfilePage({ user, notify }: Props) {
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
  const [verifications, setVerifications] = useState<Record<string, unknown>[]>([]);
  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const p = await fetchOrCreateProfile(user.id, user.email || '', user.user_metadata?.full_name);
      setProfile(p);
      if (p) {
        setFullName(String(p.full_name || ''));
        setCity(String(p.city_town || ''));
      }
      const v = await fetchVerifications(user.id);
      setVerifications(v);
    })();
  }, [user]);

  const saveProfile = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const updated = await updateProfile(user.id, { full_name: fullName, city_town: city });
      setProfile(updated);
      notify('Profile updated');
    } catch {
      notify('Could not save profile');
    }
    setLoading(false);
  };

  const requestVerification = async (type: 'identity' | 'business' | 'phone' | 'payment_method') => {
    if (!user) return;
    try {
      await submitVerification({ userId: user.id, verificationType: type, notes: 'Submitted from profile' });
      const v = await fetchVerifications(user.id);
      setVerifications(v);
      notify(`${type} verification submitted for review`);
    } catch {
      notify('Verification submit failed');
    }
  };

  if (!user) {
    return (
      <div className="p-8 text-center text-slate-400">
        <p className="mb-4">Sign in to manage your profile and verification.</p>
      </div>
    );
  }

  const status = String(profile?.verification_status || 'unverified');

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Profile & Verification</h1>
        <p className="text-slate-400 text-sm">Build trust. Verified participants get more visibility.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center text-xl font-bold text-white">
              {(fullName || 'U').slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">{fullName || 'Member'}</h2>
              <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full ${
                status === 'verified' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'
              }`}>
                <ShieldCheck size={12} /> {status}
              </span>
            </div>
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Full name</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">City / Town</label>
              <input value={city} onChange={(e) => setCity(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
            </div>
            <button onClick={saveProfile} disabled={loading}
              className="bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2 rounded-lg">
              {loading ? 'Saving…' : 'Save profile'}
            </button>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-6">
          <h3 className="font-semibold text-white mb-3 flex items-center gap-2"><Star size={16} /> Reputation</h3>
          <div className="text-3xl font-bold text-white mb-1">
            {Number(profile?.reputation_score || 5).toFixed(1)}
          </div>
          <p className="text-slate-400 text-sm mb-4">
            {Number(profile?.completed_transactions_count || 0)} completed transactions
          </p>
          <div className="space-y-2 text-sm text-slate-300">
            <div className="flex justify-between border-t border-slate-700 pt-2">
              <span>Roles</span><span>Buyer · Seller · Transporter</span>
            </div>
            <div className="flex justify-between border-t border-slate-700 pt-2">
              <span>Preferred currency</span><span>{String(profile?.preferred_currency || 'KES')}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-6">
        <h3 className="font-semibold text-white mb-4 flex items-center gap-2"><UserCheck size={16} /> Verification checklist</h3>
        <div className="space-y-3">
          {(['identity', 'phone', 'business', 'payment_method'] as const).map((type) => {
            const rec = verifications.find((v) => v.verification_type === type);
            const st = rec ? String(rec.status) : 'not_started';
            return (
              <div key={type} className="flex items-center justify-between py-2 border-b border-slate-800">
                <span className="text-sm text-slate-300 capitalize">{type.replace('_', ' ')}</span>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    st === 'approved' ? 'bg-emerald-500/15 text-emerald-400' :
                    st === 'pending' ? 'bg-amber-500/15 text-amber-400' :
                    'bg-slate-700 text-slate-400'
                  }`}>{st.replace('_', ' ')}</span>
                  {st === 'not_started' && (
                    <button onClick={() => requestVerification(type)}
                      className="text-xs border border-slate-600 hover:border-blue-500 px-3 py-1 rounded-lg text-slate-300">
                      Submit
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-6">
        <h3 className="font-semibold text-white mb-2 flex items-center gap-2"><Building2 size={16} /> Business profile</h3>
        <p className="text-slate-400 text-sm mb-3">Add a business to unlock higher limits and the Verified Business badge.</p>
        <button className="bg-slate-800 hover:bg-slate-700 text-white text-sm px-4 py-2 rounded-lg border border-slate-600">
          Create business profile
        </button>
      </div>
    </div>
  );
}
