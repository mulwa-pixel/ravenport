export type DepartmentSlug =
  | 'agriculture'
  | 'merchandise'
  | 'services'
  | 'digital'
  | 'property'
  | 'opportunities';

export type WorkflowType =
  | 'physical'
  | 'agricultural'
  | 'digital'
  | 'service'
  | 'property'
  | 'opportunity';

export type CurrencyCode = 'KES' | 'USD' | 'EUR' | 'GBP' | 'UGX' | 'TZS' | 'AED';

/** Transaction lifecycle (facilitated path). Independent of payment/fulfilment dimensions where possible. */
export type LifecycleStage =
  | 'discovery'
  | 'enquiry'
  | 'negotiation'
  | 'offer_submitted'
  | 'agreement'
  | 'payment_initiated'
  | 'payment_confirmed'
  | 'fulfilment'
  | 'completion_confirmed'
  | 'settled'
  | 'disputed'
  | 'cancelled'
  | 'refunded';

export type TransactionMode = 'facilitated' | 'direct';

export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export type NavSection =
  | 'home'
  | 'explore'
  | 'categories'
  | 'wanted'
  | 'messages'
  | 'my_marketplace'
  | 'transactions'
  | 'logistics'
  | 'wallet'
  | 'profile'
  | 'disputes'
  | 'analytics'
  | 'admin'
  | 'payouts';

export interface MarketplaceListing {
  id: string;
  referenceCode: string;
  department: DepartmentSlug;
  workflowType: WorkflowType;
  title: string;
  description: string;
  quantityAvailable: number;
  unit: string;
  unitPrice: number;
  originalCurrency: CurrencyCode;
  location: string;
  countryCode: string;
  countryName: string;
  crossBorder: boolean;
  /** Critical: real seller id for facilitated deals */
  sellerUserId?: string;
  sellerName: string;
  sellerRoles: string[];
  verified: boolean;
  reputation: number;
  completedDeals: number;
  condition: string;
  specs: Record<string, string>;
  imageUrls?: string[];
}

export interface WantedRequest {
  id: string;
  buyerUserId?: string;
  referenceCode: string;
  department: DepartmentSlug;
  title: string;
  qualitySpecs: string;
  desiredQuantity: number;
  unit: string;
  targetBudget: number;
  currency: CurrencyCode;
  deliveryLocation: string;
  countryName: string;
  requiredByDate: string;
  buyerName: string;
  buyerVerified: boolean;
  offersCount: number;
  status: 'open' | 'negotiating' | 'fulfilled';
}

export interface CommercialTransaction {
  id: string;
  reference: string;
  title: string;
  counterparty: string;
  roleInDeal: 'Buyer' | 'Seller' | 'Transporter';
  workflowType: WorkflowType;
  mode: TransactionMode;
  stage: LifecycleStage;
  originalAmount: number;
  originalCurrency: CurrencyCode;
  settlementCurrency: CurrencyCode;
  platformFee: number;
  origin: string;
  destination: string;
  buyerUserId?: string;
  sellerUserId?: string;
  listingId?: string;
  updatedAt: string;
  auditTrail: { time: string; event: string; actor: string }[];
}

export interface LogisticsShipment {
  id: string;
  trackingCode: string;
  transactionRef: string;
  cargo: string;
  origin: string;
  destination: string;
  transporter: string;
  vehicleType: string;
  status: 'awaiting_pickup' | 'in_transit' | 'customs_clearance' | 'delivered';
  eta: string;
  evidenceUploaded: string[];
}

export interface NegotiationThread {
  id: string;
  subjectRef: string;
  subjectTitle: string;
  counterparty: string;
  counterpartyBadge: string;
  lastOfferPrice: number;
  lastOfferQty: number;
  unit: string;
  currency: CurrencyCode;
  status: 'pending' | 'countered' | 'accepted';
  messages: {
    id: string;
    sender: string;
    isMe: boolean;
    text: string;
    offerTag?: string;
    timestamp: string;
  }[];
}

export interface UserProfileView {
  userId: string;
  fullName: string;
  displayName: string;
  countryCode: string;
  preferredCurrency: CurrencyCode;
  verificationStatus: VerificationStatus;
  phone?: string;
  bio?: string;
}
