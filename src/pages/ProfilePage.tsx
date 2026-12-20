import React, { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  ensureUserProfile,
  fetchUserProfile,
  updateUserProfile,
  submitIdentityVerification,
} from '../services/ensureProfile';
import { uploadKycDocument } from '../services/storage';
import { isSupabaseConfigured } from '../lib/supabase';

type Props = {
  user: User | null;
  notify: (msg: string) => void;
};

export default function ProfilePage({ user, notify }: Props) {
  const [fullName, setFullName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('unverified');
  const [docType, setDocType] = useState('national_id');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      await ensureUserProfile({
        userId: user.id,
        email: user.email || '',
        fullName: user.user_metadata?.full_name,
      });
      const profile = await fetchUserProfile(user.id);
      if (profile) {
        setFullName(String(profile.full_name || ''));
        setDisplayName(String(profile.display_name || ''));
        setBio(String(profile.bio || ''));
        setPhone(String(profile.phone || ''));
        setVerificationStatus(String(profile.verification_status || 'unverified'));
      }
    })();
  }, [user]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    try {
      await updateUserProfile(user.id, {
        full_name: fullName,
        display_name: displayName || fullName,
        bio,
        phone,
      });
      notify('Profile saved');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const submitKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isSupabaseConfigured) {
      notify('Supabase must be configured for identity verification');
      return;
    }
    setBusy(true);
    try {
      let url: string | undefined;
      if (docFile) {
        url = await uploadKycDocument(user.id, docFile);
      }
      await submitIdentityVerification({
        userId: user.id,
        documentType: docType,
        documentUrl: url,
      });
      setVerificationStatus('pending');
      notify('Verification submitted — pending review');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Verification submit failed');
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return <div className="p-6 text-slate-600">Sign in to manage your profile.</div>;
  }

  const badge =
    verificationStatus === 'verified'
      ? 'bg-emerald-100 text-emerald-800'
      : verificationStatus === 'pending'
        ? 'bg-amber-100 text-amber-800'
        : verificationStatus === 'rejected'
          ? 'bg-red-100 text-red-800'
          : 'bg-slate-100 text-slate-700';

  return (
    <div className="p-4 md:p-6 max-w-2xl space-y-8">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Profile</h2>
          <p className="text-sm text-slate-500">{user.email}</p>
        </div>
        <span className={`text-xs font-semibold uppercase px-2.5 py-1 rounded-full ${badge}`}>
          {verificationStatus}
        </span>
      </div>

      <form onSubmit={save} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
        <h3 className="font-semibold">Public profile</h3>
        <label className="block text-sm">
          Full name
          <input className="mt-1 w-full border rounded-lg px-3 py-2" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </label>
        <label className="block text-sm">
          Display name
          <input className="mt-1 w-full border rounded-lg px-3 py-2" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </label>
        <label className="block text-sm">
          Phone
          <input className="mt-1 w-full border rounded-lg px-3 py-2" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <label className="block text-sm">
          Bio
          <textarea className="mt-1 w-full border rounded-lg px-3 py-2 min-h-[80px]" value={bio} onChange={(e) => setBio(e.target.value)} />
        </label>
        <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium disabled:opacity-50">
          Save profile
        </button>
      </form>

      <form onSubmit={submitKyc} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
        <h3 className="font-semibold">Identity verification</h3>
        <p className="text-xs text-slate-500">
          Verified sellers unlock higher trust signals. Upload a clear photo of your national ID, passport, or business registration.
        </p>
        <label className="block text-sm">
          Document type
          <select className="mt-1 w-full border rounded-lg px-3 py-2" value={docType} onChange={(e) => setDocType(e.target.value)}>
            <option value="national_id">National ID</option>
            <option value="passport">Passport</option>
            <option value="business_registration">Business registration</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label className="block text-sm">
          Document file
          <input type="file" accept="image/*,.pdf" className="mt-1 block w-full text-sm" onChange={(e) => setDocFile(e.target.files?.[0] || null)} />
        </label>
        <button
          type="submit"
          disabled={busy || verificationStatus === 'pending' || verificationStatus === 'verified'}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium disabled:opacity-50"
        >
          {verificationStatus === 'verified' ? 'Already verified' : verificationStatus === 'pending' ? 'Pending review' : 'Submit for review'}
        </button>
      </form>
    </div>
  );
}
