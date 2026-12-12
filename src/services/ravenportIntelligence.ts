import { MarketplaceListing, WantedRequest } from '../types/ravenport';

export interface OpportunityMatch {
  wanted: WantedRequest;
  listing: MarketplaceListing;
  score: number;
  reasons: string[];
}

export function computeOpportunityMatches(
  wantedList: WantedRequest[],
  listings: MarketplaceListing[]
): OpportunityMatch[] {
  const matches: OpportunityMatch[] = [];

  for (const w of wantedList) {
    for (const l of listings) {
      let score = 0;
      const reasons: string[] = [];

      if (w.department === l.department) {
        score += 45;
        reasons.push(`Department match (${l.department})`);
      }
      if (l.quantityAvailable >= w.desiredQuantity) {
        score += 25;
        reasons.push(`Sufficient supply (${l.quantityAvailable} ${l.unit} available)`);
      }
      if (l.countryCode === 'KE' || l.crossBorder) {
        score += 15;
        reasons.push('Corridor & compliance eligible');
      }
      const wKeywords = w.title.toLowerCase().split(/\W+/).filter((t) => t.length > 4);
      const lText = `${l.title} ${l.description}`.toLowerCase();
      const keywordHits = wKeywords.filter((kw) => lText.includes(kw));
      if (keywordHits.length > 0) {
        score += Math.min(15, keywordHits.length * 5);
        reasons.push(`Spec keywords: ${keywordHits.slice(0, 3).join(', ')}`);
      }

      if (score >= 45) {
        matches.push({ wanted: w, listing: l, score, reasons });
      }
    }
  }

  return matches.sort((a, b) => b.score - a.score);
}

export const COUNTRY_COMPLIANCE_RULES: {
  country: string;
  code: string;
  currency: string;
  payments: string;
  complianceNote: string;
}[] = [
  {
    country: 'Kenya (Initial Launch Hub)',
    code: 'KE',
    currency: 'KES',
    payments: 'M-Pesa Daraja, PesaLink, Licensed Bank Escrow',
    complianceNote: 'KEPHIS / KEBS standards for agricultural & industrial goods; DPA 2019 data protection.',
  },
  {
    country: 'Uganda & Tanzania (EAC Corridor)',
    code: 'EAC',
    currency: 'UGX / TZS',
    payments: 'Mobile Money Interoperability, Flutterwave, Regional RTGS',
    complianceNote: 'EAC Customs Union origin rules & simplified cross-border trade documentation.',
  },
  {
    country: 'UAE, UK, US & International',
    code: 'INT',
    currency: 'USD / EUR / GBP / AED',
    payments: 'Licensed Card PSP, SWIFT / Escrowed Commercial Settlement',
    complianceNote: 'Country-aware import/export restrictions, AML/KYC checks & tax rules enforced per jurisdiction.',
  },
];
