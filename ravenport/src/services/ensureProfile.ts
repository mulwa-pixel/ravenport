import { supabase, isSupabaseConfigured } from '../lib/supabase';

/**
 * Call after every successful sign-in / sign-up.
 * Creates users + user_profiles rows if missing.
 */
export async function ensureUserProfile(params: {
  userId: string;
  email: string;
  fullName?: string;
}) {
  if (!isSupabaseConfigured || !supabase) return null;

  // 1. users table (id must match auth.users)
  const { error: userErr } = await supabase.from('users').upsert(
    {
      id: params.userId,
      email: params.email,
      account_status: 'active',
    },
    { onConflict: 'id' }
  );
  if (userErr) {
    console.warn('users upsert:', userErr.message);
  }

  // 2. profile
  const { data: existing } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', params.userId)
    .maybeSingle();

  if (existing) return existing;

  const { data, error } = await supabase
    .from('user_profiles')
    .insert({
      user_id: params.userId,
      full_name: params.fullName || params.email.split('@')[0],
      country_code: 'KE',
      preferred_currency: 'KES',
      preferred_language: 'en',
      verification_status: 'unverified',
      reputation_score: 5.0,
      completed_transactions_count: 0,
    })
    .select()
    .single();

  if (error) {
    console.warn('profile insert:', error.message);
    return null;
  }
  return data;
}
