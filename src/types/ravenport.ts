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
  | 'settled';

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
  | 'analytics';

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
  sellerName: string;
  sellerRoles: string[];
  verified: boolean;
  reputation: number;
  completedDeals: number;
  condition: string;
  specs: Record<string, string>;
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
  stage: LifecycleStage;
  originalAmount: number;
  originalCurrency: CurrencyCode;
  settlementCurrency: CurrencyCode;
  platformFee: number;
  origin: string;
  destination: string;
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
