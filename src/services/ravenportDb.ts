import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  CommercialTransaction,
  CurrencyCode,
  DepartmentSlug,
  LifecycleStage,
  MarketplaceListing,
  TransactionMode,
  WantedRequest,
  WorkflowType,
} from '../types/ravenport';

function mapListing(row: Record<string, unknown>): MarketplaceListing {
  const specs = (row.specs as Record<string, string>) || {};
  return {
    id: String(row.id),
    referenceCode: String(row.reference_code || 'RVP-LST-LIVE'),
    department: (row.department_slug as DepartmentSlug) || 'merchandise',
    workflowType: (row.fulfilment_workflow as WorkflowType) || 'physical',
    title: String(row.title),
    description: String(row.description || ''),
    quantityAvailable: Number(row.quantity_available || 1),
    unit: String(row.unit_of_measure || 'unit'),
    unitPrice: Number(row.unit_price || 0),
    originalCurrency: (row.original_currency as CurrencyCode) || 'KES',
    location: String(specs.location || row.location || 'Kenya'),
    countryCode: String(row.origin_country_code || specs.countryCode || 'KE'),
    countryName: String(specs.countryName || 'Kenya'),
    crossBorder: Boolean(row.cross_border ?? true),
    sellerUserId: row.seller_user_id ? String(row.seller_user_id) : undefined,
    sellerName: String(specs.sellerName || row.seller_name || 'RAVENPORT Member'),
    sellerRoles: ['Seller'],
    verified: Boolean(row.seller_verified || specs.verified === 'true'),
    reputation: Number(row.reputation || 0),
    completedDeals: Number(row.completed_deals || 0),
    condition: String(row.condition || 'Not specified'),
    specs,
    imageUrls: Array.isArray(row.image_urls) ? (row.image_urls as string[]) : undefined,
  };
}

export async function fetchLiveListings(): Promise<MarketplaceListing[] | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('listings')
    .select('*')
    .order('created_at', { ascending: false });

  if (error || !data || data.length === 0) return null;
  return data.map((row: Record<string, unknown>) => mapListing(row));
}

export async function createLiveListing(params: {
  userId: string;
  department: DepartmentSlug;
  workflowType: WorkflowType;
  title: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  currency: CurrencyCode;
  location: string;
  sellerName: string;
  countryCode?: string;
}) {
  if (!isSupabaseConfigured || !supabase) return null;
  const refCode = `RVP-LST-${Math.floor(1050 + Math.random() * 8900)}`;

  const { data, error } = await supabase
    .from('listings')
    .insert({
      reference_code: refCode,
      seller_user_id: params.userId,
      department_slug: params.department,
      fulfilment_workflow: params.workflowType,
      title: params.title,
      description: params.description,
      quantity_available: params.quantity,
      unit_of_measure: params.unit,
      unit_price: params.unitPrice,
      original_currency: params.currency,
      condition: 'New',
      availability_status: 'available',
      origin_country_code: params.countryCode || 'KE',
      specs: {
        location: params.location,
        sellerName: params.sellerName,
        countryCode: params.countryCode || 'KE',
      },
    })
    .select()
    .single();

  if (error) throw error;

  await supabase.from('audit_logs').insert({
    actor_user_id: params.userId,
    entity_table: 'listings',
    entity_id: data.id,
    action: 'LISTING_PUBLISHED',
    payload_snapshot: { reference_code: refCode, title: params.title },
  });

  return data;
}

export async function fetchLiveWantedRequests(): Promise<WantedRequest[] | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('wanted_requests')
    .select('*')
    .order('created_at', { ascending: false });

  if (error || !data || data.length === 0) return null;

  return data.map((row: Record<string, unknown>) => ({
    id: String(row.id),
    buyerUserId: String(row.buyer_user_id || ''),
    referenceCode: String(row.reference_code || 'RVP-WNT-LIVE'),
    department: (row.department_slug as DepartmentSlug) || 'agriculture',
    title: String(row.title),
    qualitySpecs: String(row.quality_specifications || ''),
    desiredQuantity: Number(row.desired_quantity || 1),
    unit: String(row.unit_of_measure || 'units'),
    targetBudget: Number(row.target_budget || 0),
    currency: (row.currency_code as CurrencyCode) || 'KES',
    deliveryLocation: String(row.delivery_location || 'Nairobi, Kenya'),
    countryName: 'Kenya',
    requiredByDate: String(row.required_by_date || '2026-12-30'),
    buyerName: String(row.buyer_name || 'Verified Buyer Account'),
    buyerVerified: true,
    offersCount: Number(row.offers_count || 0),
    status: (row.status as 'open' | 'negotiating' | 'fulfilled') || 'open',
  }));
}

export async function createLiveWantedRequest(params: {
  userId: string;
  department: DepartmentSlug;
  title: string;
  qualitySpecs: string;
  quantity: number;
  unit: string;
  targetBudget: number;
  currency: CurrencyCode;
  deliveryLocation: string;
  requiredByDate: string;
}) {
  if (!isSupabaseConfigured || !supabase) return null;
  const refCode = `RVP-WNT-${Math.floor(410 + Math.random() * 580)}`;

  const { data, error } = await supabase
    .from('wanted_requests')
    .insert({
      reference_code: refCode,
      buyer_user_id: params.userId,
      department_slug: params.department,
      title: params.title,
      quality_specifications: params.qualitySpecs,
      desired_quantity: params.quantity,
      unit_of_measure: params.unit,
      target_budget: params.targetBudget,
      currency_code: params.currency,
      delivery_country_code: 'KE',
      delivery_location: params.deliveryLocation,
      required_by_date: params.requiredByDate,
      status: 'open',
    })
    .select()
    .single();

  if (error) throw error;

  await supabase.from('audit_logs').insert({
    actor_user_id: params.userId,
    entity_table: 'wanted_requests',
    entity_id: data.id,
    action: 'WANTED_REQUEST_PUBLISHED',
    payload_snapshot: { reference_code: refCode, title: params.title },
  });

  return data;
}

/**
 * Create a commercial transaction with correct buyer and seller.
 * sellerUserId MUST come from the listing (or known counterparty), never the buyer.
 */
export async function createLiveTransaction(params: {
  buyerUserId: string;
  sellerUserId: string;
  listingId?: string;
  workflowType: WorkflowType;
  mode: TransactionMode;
  currency: CurrencyCode;
  subtotal: number;
  platformFee: number;
  origin: string;
  destination: string;
  itemTitle: string;
  quantity?: number;
}) {
  if (!isSupabaseConfigured || !supabase) return null;

  if (params.buyerUserId === params.sellerUserId) {
    throw new Error('Buyer and seller must be different users for a real transaction.');
  }

  const txRef = `RVP-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;
  const fee = params.mode === 'facilitated' ? params.platformFee : 0;

  const { data, error } = await supabase
    .from('transactions')
    .insert({
      transaction_reference: txRef,
      buyer_user_id: params.buyerUserId,
      seller_user_id: params.sellerUserId,
      listing_id: params.listingId || null,
      workflow_type: params.workflowType,
      transaction_mode: params.mode,
      lifecycle_stage: 'agreement',
      original_currency: params.currency,
      transaction_currency: params.currency,
      settlement_currency: params.currency,
      exchange_rate_locked: 1,
      subtotal_amount: params.subtotal,
      platform_fee_amount: fee,
      total_payable_amount: params.subtotal + fee,
      origin_country: 'KE',
      destination_country: 'KE',
      quantity: params.quantity || 1,
      item_title: params.itemTitle,
    })
    .select()
    .single();

  if (error) throw error;

  await supabase.from('audit_logs').insert({
    actor_user_id: params.buyerUserId,
    entity_table: 'transactions',
    entity_id: data.id,
    action: 'TRANSACTION_CREATED',
    payload_snapshot: {
      reference: txRef,
      mode: params.mode,
      itemTitle: params.itemTitle,
      origin: params.origin,
      destination: params.destination,
      seller: params.sellerUserId,
    },
  });

  return data;
}

export async function updateLiveTransactionStage(
  txId: string,
  actorUserId: string,
  nextStage: LifecycleStage
) {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase
    .from('transactions')
    .update({ lifecycle_stage: nextStage, updated_at: new Date().toISOString() })
    .eq('id', txId)
    .select()
    .single();

  if (error) throw error;

  await supabase.from('audit_logs').insert({
    actor_user_id: actorUserId,
    entity_table: 'transactions',
    entity_id: txId,
    action: 'STAGE_ADVANCED',
    payload_snapshot: { stage: nextStage },
  });

  return data;
}

export async function fetchLiveTransactions(userId: string): Promise<CommercialTransaction[] | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .or(`buyer_user_id.eq.${userId},seller_user_id.eq.${userId}`)
    .order('created_at', { ascending: false });

  if (error || !data) return null;

  return data.map((row: Record<string, unknown>) => {
    const isBuyer = String(row.buyer_user_id) === userId;
    return {
      id: String(row.id),
      reference: String(row.transaction_reference || ''),
      title: String(row.item_title || row.transaction_reference || 'Transaction'),
      counterparty: isBuyer ? 'Seller' : 'Buyer',
      roleInDeal: isBuyer ? ('Buyer' as const) : ('Seller' as const),
      workflowType: (row.workflow_type as WorkflowType) || 'physical',
      mode: (row.transaction_mode as TransactionMode) || 'facilitated',
      stage: (row.lifecycle_stage as LifecycleStage) || 'agreement',
      originalAmount: Number(row.subtotal_amount || 0),
      originalCurrency: (row.original_currency as CurrencyCode) || 'KES',
      settlementCurrency: (row.settlement_currency as CurrencyCode) || 'KES',
      platformFee: Number(row.platform_fee_amount || 0),
      origin: String(row.origin_location || ''),
      destination: String(row.destination_location || ''),
      buyerUserId: String(row.buyer_user_id || ''),
      sellerUserId: String(row.seller_user_id || ''),
      listingId: row.listing_id ? String(row.listing_id) : undefined,
      updatedAt: String(row.updated_at || row.created_at || ''),
      auditTrail: [],
    };
  });
}

export async function createLiveShipment(_params: unknown) {
  return null;
}

export async function createLiveMessage(_params: unknown) {
  return null;
}

export async function createLiveOffer(_params: unknown) {
  return null;
}

export async function recordLicensedPaymentAttempt(params: {
  userId: string;
  transactionId: string;
  amount: number;
  currency: string;
  providerRef?: string;
}) {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('payment_attempts')
    .insert({
      user_id: params.userId,
      transaction_id: params.transactionId,
      amount: params.amount,
      currency: params.currency,
      provider: 'paystack',
      provider_reference: params.providerRef || null,
      status: 'initiated',
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Call Supabase Edge Function to start Paystack checkout for a facilitated transaction */
export async function startPaystackCheckout(params: {
  transactionId: string;
  email: string;
  amount: number;
  currency: string;
  callbackUrl?: string;
}) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase not configured');
  }
  const { data, error } = await supabase.functions.invoke('checkout', {
    body: {
      transaction_id: params.transactionId,
      email: params.email,
      amount: params.amount,
      currency: params.currency,
      callback_url: params.callbackUrl,
    },
  });
  if (error) throw error;
  return data as { authorization_url?: string; reference?: string; error?: string };
}
