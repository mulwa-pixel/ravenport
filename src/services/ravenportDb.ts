import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  CommercialTransaction,
  CurrencyCode,
  DepartmentSlug,
  LifecycleStage,
  MarketplaceListing,
  WantedRequest,
  WorkflowType,
} from '../types/ravenport';

export async function fetchLiveListings(): Promise<MarketplaceListing[] | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('listings')
    .select('*')
    .order('created_at', { ascending: false });

  if (error || !data || data.length === 0) return null;

  return data.map((row: Record<string, unknown>) => ({
    id: String(row.id),
    referenceCode: String(row.reference_code || 'RVP-LST-LIVE'),
    department: (row.department_slug as DepartmentSlug) || 'merchandise',
    workflowType: (row.fulfilment_workflow as WorkflowType) || 'physical',
    title: String(row.title),
    description: String(row.description),
    quantityAvailable: Number(row.quantity_available || 1),
    unit: String(row.unit_of_measure || 'unit'),
    unitPrice: Number(row.unit_price || 0),
    originalCurrency: (row.original_currency as CurrencyCode) || 'KES',
    location: String((row.specs as Record<string, string>)?.location || 'Kenya'),
    countryCode: 'KE',
    countryName: 'Kenya',
    crossBorder: true,
    sellerName: String((row.specs as Record<string, string>)?.sellerName || 'RAVENPORT Member'),
    sellerRoles: ['Seller', 'Buyer'],
    verified: false,
    reputation: 0,
    completedDeals: 0,
    condition: String(row.condition || 'Not specified'),
    specs: (row.specs as Record<string, string>) || {},
  }));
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
}) {
  if (!isSupabaseConfigured || !supabase) return null;
  const refCode = `RVP-LST-${Math.floor(1050 + Math.random() * 8900)}`;

  const { data, error } = await supabase
    .from('listings')
    .insert({
      reference_code: refCode,
      seller_user_id: params.userId,
      department_slug: params.department,
      title: params.title,
      description: params.description,
      quantity_available: params.quantity,
      unit_of_measure: params.unit,
      unit_price: params.unitPrice,
      original_currency: params.currency,
      condition: 'Verified Offer',
      availability_status: 'available',
      fulfilment_workflow: params.workflowType,
      specs: {
        location: params.location,
        sellerName: params.sellerName,
        originMarket: params.location,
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
    qualitySpecs: String(row.quality_specifications),
    desiredQuantity: Number(row.desired_quantity || 1),
    unit: String(row.unit_of_measure || 'units'),
    targetBudget: Number(row.target_budget || 0),
    currency: (row.currency_code as CurrencyCode) || 'KES',
    deliveryLocation: String(row.delivery_location || 'Nairobi, Kenya'),
    countryName: 'Kenya',
    requiredByDate: String(row.required_by_date || '2026-12-30'),
    buyerName: 'Verified Buyer Account',
    buyerVerified: true,
    offersCount: 0,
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

export async function createLiveOffer(params: {
  senderUserId: string;
  recipientUserId: string;
  wantedRequestId?: string;
  listingId?: string;
  quantity: number;
  unitPrice: number;
  currency: CurrencyCode;
  deliveryTerms: string;
  notes: string;
}) {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('offers')
    .insert({
      sender_user_id: params.senderUserId,
      recipient_user_id: params.recipientUserId,
      wanted_request_id: params.wantedRequestId || null,
      listing_id: params.listingId || null,
      offered_quantity: params.quantity,
      offered_unit_price: params.unitPrice,
      currency_code: params.currency,
      delivery_terms: params.deliveryTerms,
      notes: params.notes,
      status: 'pending',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function createLiveMessage(params: {
  senderUserId: string;
  conversationId?: string;
  body: string;
  offerAmount?: number;
  currency?: CurrencyCode;
}) {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('messages')
    .insert({
      sender_user_id: params.senderUserId,
      conversation_id: params.conversationId || null,
      body: params.body,
      metadata: params.offerAmount
        ? { offerAmount: params.offerAmount, currency: params.currency || 'KES' }
        : {},
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function createLiveTransaction(params: {
  buyerUserId: string;
  sellerUserId: string;
  workflowType: WorkflowType;
  currency: CurrencyCode;
  subtotal: number;
  platformFee: number;
  origin: string;
  destination: string;
  itemTitle: string;
}) {
  if (!isSupabaseConfigured || !supabase) return null;
  const txRef = `RVP-2026-KE-${Math.floor(10000 + Math.random() * 89999)}`;

  const { data, error } = await supabase
    .from('transactions')
    .insert({
      transaction_reference: txRef,
      buyer_user_id: params.buyerUserId,
      seller_user_id: params.sellerUserId,
      workflow_type: params.workflowType,
      lifecycle_stage: 'agreement',
      original_currency: params.currency,
      transaction_currency: params.currency,
      settlement_currency: params.currency,
      exchange_rate_locked: 129.5,
      subtotal_amount: params.subtotal,
      platform_fee_amount: params.platformFee,
      total_payable_amount: params.subtotal + params.platformFee,
      origin_country: 'KE',
      destination_country: 'KE',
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
      itemTitle: params.itemTitle,
      origin: params.origin,
      destination: params.destination,
    },
  });

  return data;
}

export async function updateLiveTransactionStage(
  txId: string,
  actorUserId: string,
  nextStage: LifecycleStage
) {
  if (!isSupabaseConfigured || !supabase) return;

  const { error } = await supabase
    .from('transactions')
    .update({ lifecycle_stage: nextStage, updated_at: new Date().toISOString() })
    .eq('id', txId);

  if (error) throw error;

  await supabase.from('audit_logs').insert({
    actor_user_id: actorUserId,
    entity_table: 'transactions',
    entity_id: txId,
    action: `STAGE_${nextStage.toUpperCase()}`,
    payload_snapshot: { nextStage, timestamp: new Date().toISOString() },
  });
}

export async function recordLicensedPaymentAttempt(params: {
  transactionId: string;
  provider: string;
  paymentMethod: string;
  amount: number;
  currency: CurrencyCode;
  reference: string;
}) {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('payment_attempts')
    .insert({
      transaction_id: params.transactionId,
      provider: params.provider,
      payment_method: params.paymentMethod,
      amount: params.amount,
      currency_code: params.currency,
      status: 'pending_provider',
      provider_reference: params.reference,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function createLiveShipment(params: {
  transactionId: string;
  transporterUserId: string;
  trackingCode: string;
  origin: string;
  destination: string;
  cargo: string;
  transportFee: number;
  currency: CurrencyCode;
}) {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('shipments')
    .insert({
      transaction_id: params.transactionId,
      transporter_user_id: params.transporterUserId,
      tracking_code: params.trackingCode,
      origin_address: params.origin,
      destination_address: params.destination,
      cargo_details: params.cargo,
      transport_fee: params.transportFee,
      currency_code: params.currency,
      status: 'in_transit',
      estimated_arrival: new Date(Date.now() + 86400000).toISOString(),
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function createLiveDeliveryEvidence(params: {
  shipmentId: string;
  submittedByUserId: string;
  evidenceType: string;
  notes: string;
}) {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('delivery_evidence')
    .insert({
      shipment_id: params.shipmentId,
      submitted_by_user_id: params.submittedByUserId,
      evidence_type: params.evidenceType,
      notes: params.notes,
      verified_status: 'submitted',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function syncUserPreferredCurrency(userId: string, currency: CurrencyCode) {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase
    .from('user_profiles')
    .update({ preferred_currency: currency })
    .eq('user_id', userId);

  if (error) throw error;
}

export async function fetchLiveTransactions(userId: string): Promise<CommercialTransaction[] | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .or(`buyer_user_id.eq.${userId},seller_user_id.eq.${userId}`)
    .order('created_at', { ascending: false });

  if (error || !data || data.length === 0) return null;

  return data.map((row: Record<string, unknown>) => ({
    id: String(row.id),
    reference: String(row.transaction_reference),
    title: `Commercial Contract (${String(row.workflow_type).toUpperCase()})`,
    counterparty: 'Verified RAVENPORT Counterparty',
    roleInDeal: row.buyer_user_id === userId ? 'Buyer' : 'Seller',
    workflowType: (row.workflow_type as WorkflowType) || 'physical',
    stage: (row.lifecycle_stage as LifecycleStage) || 'agreement',
    originalAmount: Number(row.subtotal_amount || 0),
    originalCurrency: (row.original_currency as CurrencyCode) || 'KES',
    settlementCurrency: (row.settlement_currency as CurrencyCode) || 'KES',
    platformFee: Number(row.platform_fee_amount || 0),
    origin: String(row.origin_country || 'KE'),
    destination: String(row.destination_country || 'KE'),
    updatedAt: 'Synced with PostgreSQL',
    auditTrail: [
      {
        time: 'Database Record',
        event: `Persisted stage: ${String(row.lifecycle_stage)}`,
        actor: 'Supabase PostgreSQL',
      },
    ],
  }));
}
