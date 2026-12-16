/**
 * Extended Supabase operations for remaining phases.
 * Merge these functions into src/services/ravenportDb.ts
 * or import alongside the existing service.
 */
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { CurrencyCode, LifecycleStage } from '../types/ravenport';

// ---------- Profile & Verification ----------

export async function fetchOrCreateProfile(userId: string, email: string, fullName?: string) {
  if (!isSupabaseConfigured || !supabase) return null;

  // Ensure users row
  await supabase.from('users').upsert({ id: userId, email }, { onConflict: 'id' });

  const { data: existing } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (existing) return existing;

  const { data, error } = await supabase
    .from('user_profiles')
    .insert({
      user_id: userId,
      full_name: fullName || email.split('@')[0],
      country_code: 'KE',
      preferred_currency: 'KES',
      verification_status: 'unverified',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateProfile(
  userId: string,
  patch: {
    full_name?: string;
    display_name?: string;
    city_town?: string;
    preferred_currency?: CurrencyCode;
    preferred_language?: string;
    avatar_url?: string;
  }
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

export async function submitVerification(params: {
  userId: string;
  verificationType: 'identity' | 'phone' | 'business' | 'payment_method';
  documentUrl?: string;
  notes?: string;
}) {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('verification_records')
    .insert({
      user_id: params.userId,
      verification_type: params.verificationType,
      status: 'pending',
      document_url: params.documentUrl || null,
      notes: params.notes || null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchVerifications(userId: string) {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data } = await supabase
    .from('verification_records')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  return data || [];
}

// ---------- Wallet / Payments ----------

export async function fetchPaymentAttempts(transactionId: string) {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data } = await supabase
    .from('payment_attempts')
    .select('*')
    .eq('transaction_id', transactionId)
    .order('created_at', { ascending: false });
  return data || [];
}

export async function fetchUserSettlements(userId: string) {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data } = await supabase
    .from('settlements')
    .select('*')
    .eq('recipient_user_id', userId)
    .order('settled_at', { ascending: false });
  return data || [];
}

export async function initiatePayment(params: {
  transactionId: string;
  userId: string;
  provider: 'mpesa_daraja' | 'pesapal' | 'flutterwave' | 'stripe' | 'demo';
  paymentMethod: string;
  amount: number;
  currency: CurrencyCode;
}) {
  if (!isSupabaseConfigured || !supabase) return null;

  const providerRef = `${params.provider.toUpperCase()}-${Date.now()}`;

  const { data: attempt, error } = await supabase
    .from('payment_attempts')
    .insert({
      transaction_id: params.transactionId,
      provider: params.provider,
      payment_method: params.paymentMethod,
      amount: params.amount,
      currency_code: params.currency,
      status: params.provider === 'demo' ? 'succeeded' : 'pending_provider',
      provider_reference: providerRef,
    })
    .select()
    .single();

  if (error) throw error;

  // Demo provider: immediately record payment + advance stage
  if (params.provider === 'demo') {
    await supabase.from('payment_records').insert({
      transaction_id: params.transactionId,
      payment_attempt_id: attempt.id,
      entry_type: 'escrow_deposit',
      amount: params.amount,
      currency_code: params.currency,
      external_receipt_no: providerRef,
    });

    await supabase
      .from('transactions')
      .update({ lifecycle_stage: 'payment_confirmed', updated_at: new Date().toISOString() })
      .eq('id', params.transactionId);

    await supabase.from('audit_logs').insert({
      actor_user_id: params.userId,
      entity_table: 'transactions',
      entity_id: params.transactionId,
      action: 'PAYMENT_CONFIRMED_DEMO',
      payload_snapshot: { providerRef, amount: params.amount },
    });
  } else {
    await supabase
      .from('transactions')
      .update({ lifecycle_stage: 'payment_initiated', updated_at: new Date().toISOString() })
      .eq('id', params.transactionId);
  }

  return attempt;
}

// ---------- Disputes ----------

export async function openDispute(params: {
  transactionId: string;
  userId: string;
  reason: string;
  description: string;
}) {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase
    .from('disputes')
    .insert({
      transaction_id: params.transactionId,
      opened_by_user_id: params.userId,
      reason: params.reason,
      description: params.description,
      status: 'open',
    })
    .select()
    .single();

  if (error) throw error;

  await supabase
    .from('transactions')
    .update({ lifecycle_stage: 'disputed', updated_at: new Date().toISOString() })
    .eq('id', params.transactionId);

  await supabase.from('audit_logs').insert({
    actor_user_id: params.userId,
    entity_table: 'disputes',
    entity_id: data.id,
    action: 'DISPUTE_OPENED',
    payload_snapshot: { reason: params.reason },
  });

  return data;
}

export async function fetchUserDisputes(userId: string) {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data } = await supabase
    .from('disputes')
    .select('*, transactions(transaction_reference)')
    .eq('opened_by_user_id', userId)
    .order('created_at', { ascending: false });
  return data || [];
}

// ---------- Reviews ----------

export async function submitReview(params: {
  transactionId: string;
  reviewerUserId: string;
  reviewedUserId: string;
  rating: number;
  comment: string;
}) {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('reviews')
    .insert({
      transaction_id: params.transactionId,
      reviewer_user_id: params.reviewerUserId,
      reviewed_user_id: params.reviewedUserId,
      rating: params.rating,
      comment: params.comment,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ---------- Notifications ----------

export async function fetchNotifications(userId: string) {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  return data || [];
}

export async function markNotificationRead(id: string) {
  if (!isSupabaseConfigured || !supabase) return;
  await supabase.from('notifications').update({ is_read: true }).eq('id', id);
}

// ---------- Conversations (proper messaging) ----------

export async function getOrCreateConversation(params: {
  initiatorUserId: string;
  counterpartyUserId: string;
  listingId?: string;
  wantedRequestId?: string;
}) {
  if (!isSupabaseConfigured || !supabase) return null;

  // Try find existing
  let q = supabase
    .from('conversations')
    .select('*')
    .eq('initiator_user_id', params.initiatorUserId)
    .eq('counterparty_user_id', params.counterpartyUserId);

  if (params.listingId) q = q.eq('listing_id', params.listingId);
  if (params.wantedRequestId) q = q.eq('wanted_request_id', params.wantedRequestId);

  const { data: existing } = await q.maybeSingle();
  if (existing) return existing;

  const { data, error } = await supabase
    .from('conversations')
    .insert({
      initiator_user_id: params.initiatorUserId,
      counterparty_user_id: params.counterpartyUserId,
      listing_id: params.listingId || null,
      wanted_request_id: params.wantedRequestId || null,
      status: 'active',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function fetchConversationMessages(conversationId: string) {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });
  return data || [];
}

export async function sendMessage(params: {
  conversationId: string;
  senderUserId: string;
  body: string;
  offerId?: string;
}) {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: params.conversationId,
      sender_user_id: params.senderUserId,
      body: params.body,
      offer_id: params.offerId || null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ---------- Analytics helpers ----------

export async function fetchUserListingStats(userId: string) {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data: listings } = await supabase
    .from('listings')
    .select('id, availability_status')
    .eq('seller_user_id', userId);

  const { data: txs } = await supabase
    .from('transactions')
    .select('id, lifecycle_stage, total_payable_amount, original_currency')
    .or(`buyer_user_id.eq.${userId},seller_user_id.eq.${userId}`);

  return {
    totalListings: listings?.length || 0,
    activeListings: listings?.filter((l) => l.availability_status === 'available').length || 0,
    totalTransactions: txs?.length || 0,
    completedTransactions: txs?.filter((t) => t.lifecycle_stage === 'settled').length || 0,
    gmv: txs
      ?.filter((t) => t.lifecycle_stage === 'settled')
      .reduce((sum, t) => sum + Number(t.total_payable_amount || 0), 0) || 0,
  };
}
