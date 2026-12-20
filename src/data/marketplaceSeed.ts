import {
  CurrencyCode,
  DepartmentSlug,
  MarketplaceListing,
  WantedRequest,
  CommercialTransaction,
  LogisticsShipment,
  NegotiationThread,
} from '../types/ravenport';

export const CURRENCY_RATES_TO_USD: Record<CurrencyCode, { rate: number; symbol: string; name: string }> = {
  KES: { rate: 129.5, symbol: 'KSh', name: 'Kenyan Shilling' },
  USD: { rate: 1.0, symbol: '$', name: 'US Dollar' },
  EUR: { rate: 0.92, symbol: '€', name: 'Euro' },
  GBP: { rate: 0.79, symbol: '£', name: 'British Pound' },
  UGX: { rate: 3680.0, symbol: 'USh', name: 'Ugandan Shilling' },
  TZS: { rate: 2620.0, symbol: 'TSh', name: 'Tanzanian Shilling' },
  AED: { rate: 3.6725, symbol: 'AED', name: 'UAE Dirham' },
};

export function convertCurrency(amount: number, from: CurrencyCode, to: CurrencyCode): number {
  if (from === to) return amount;
  const amountInUsd = amount / CURRENCY_RATES_TO_USD[from].rate;
  return amountInUsd * CURRENCY_RATES_TO_USD[to].rate;
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const { symbol } = CURRENCY_RATES_TO_USD[currency];
  const decimals = currency === 'KES' || currency === 'UGX' || currency === 'TZS' ? 0 : 2;
  return `${symbol} ${amount.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export const DEPARTMENTS: {
  slug: DepartmentSlug;
  name: string;
  tagline: string;
  subcategories: string[];
  workflow: string;
}[] = [
  {
    slug: 'agriculture',
    name: 'Agriculture & Commodities',
    tagline: 'Crops, livestock, dairy, seeds, farm inputs & wholesale produce',
    subcategories: ['Crops & Grains', 'Dairy Products', 'Livestock', 'Agricultural Machinery', 'Seeds & Inputs', 'Export Produce'],
    workflow: 'Quantity, weighing, quality verification & delivery',
  },
  {
    slug: 'merchandise',
    name: 'General Merchandise',
    tagline: 'Electronics, industrial equipment, building materials & machinery',
    subcategories: ['Electronics', 'Industrial Equipment', 'Building Materials', 'Furniture', 'Clothing & Textiles', 'Machinery'],
    workflow: 'Payment, delivery, inspection & receipt',
  },
  {
    slug: 'services',
    name: 'Commercial Services',
    tagline: 'Freight transportation, construction, repairs, engineering & consulting',
    subcategories: ['Cargo & Logistics', 'Construction', 'Equipment Repairs', 'Legal & Advisory', 'Installation & Maintenance'],
    workflow: 'Milestones, completion evidence & acceptance',
  },
  {
    slug: 'digital',
    name: 'Digital Marketplace',
    tagline: 'Software, mobile apps, websites, SaaS licenses & technical templates',
    subcategories: ['Enterprise Software', 'Mobile Applications', 'Websites & APIs', 'Digital Licenses', 'Educational Products'],
    workflow: 'Licensing, access delivery & acceptance',
  },
  {
    slug: 'property',
    name: 'Property & Establishments',
    tagline: 'Agricultural land, warehouses, commercial premises & business acquisitions',
    subcategories: ['Agricultural Land', 'Warehouses & Cold Storage', 'Commercial Property', 'Rental Premises', 'Business Acquisitions'],
    workflow: 'Documentation, due diligence & legal escrow',
  },
  {
    slug: 'opportunities',
    name: 'Business Opportunities',
    tagline: 'Joint ventures, distribution agreements, supply contracts & investments',
    subcategories: ['Distribution Agreements', 'Supply Contracts', 'Commercial Representation', 'Partnerships', 'Direct Investments'],
    workflow: 'Milestones, escrow & contract execution',
  },
];

export const INITIAL_LISTINGS: MarketplaceListing[] = [];

export const INITIAL_WANTED_REQUESTS: WantedRequest[] = [];

export const INITIAL_TRANSACTIONS: CommercialTransaction[] = [];

export const INITIAL_SHIPMENTS: LogisticsShipment[] = [];

export const INITIAL_THREADS: NegotiationThread[] = [];
