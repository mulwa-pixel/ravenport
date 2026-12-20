import { supabase, isSupabaseConfigured } from '../lib/supabase';

/**
 * Ensure a public.users + user_profiles row exists after auth.
 * Safe to call on every login; uses upsert / conflict handling.
 */
export async function ensureUserProfile(params: {
  userId: string;
  email: string;
  fullName?: string;
}) {
  if (!isSupabaseConfigured || !supabase) return null;

  const fullName =
    params.fullName?.trim() ||
    params.email.split('@')[0] ||
    'RAVENPORT Member';

  // users table (id mirrors auth.users)
  await supabase.from('users').upsert(
    {
      id: params.userId,
      email: params.email,
      account_status: 'active',
    },
    { onConflict: 'id' }
  );

  const { data: existing } = await supabase
    .from('user_profiles')
    .select('user_id, verification_status')
    .eq('user_id', params.userId)
    .maybeSingle();

  if (existing) return existing;

  const { data, error } = await supabase
    .from('user_profiles')
    .insert({
      user_id: params.userId,
      full_name: fullName,
      display_name: fullName,
      country_code: 'KE',
      preferred_currency: 'KES',
      preferred_language: 'en',
      verification_status: 'unverified',
    })
    .select()
    .single();

  if (error) {
    // Race: another tab may have created it
    const { data: again } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', params.userId)
      .maybeSingle();
    return again;
  }
  return data;
}

export async function fetchUserProfile(userId: string) {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) return null;
  return data;
}

export async function updateUserProfile(
  userId: string,
  patch: Record<string, unknown>
) {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('user_profiles')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('user_id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Submit identity verification request (stores metadata; admin reviews). */
export async function submitIdentityVerification(params: {
  userId: string;
  documentType: string;
  documentUrl?: string;
  notes?: string;
}) {
  if (!isSupabaseConfigured || !supabase) return null;

  await supabase.from('user_profiles').update({
    verification_status: 'pending',
    verification_submitted_at: new Date().toISOString(),
  }).eq('user_id', params.userId);

  const { data, error } = await supabase
    .from('verification_requests')
    .insert({
      user_id: params.userId,
      document_type: params.documentType,
      document_url: params.documentUrl || null,
      notes: params.notes || null,
      status: 'pending',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}
