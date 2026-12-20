import type { MarketplaceListing, WantedRequest } from '../types/ravenport';

/** Used on home dashboard — array shape expected by App.tsx */
export const COUNTRY_COMPLIANCE_RULES: {
  code: string;
  country: string;
  currency: string;
  payments: string;
  complianceNote: string;
}[] = [
  {
    code: 'KE',
    country: 'Kenya',
    currency: 'KES',
    payments: 'M-Pesa, Paystack, bank EFT',
    complianceNote: 'KRA PIN recommended for B2B; import permits for restricted goods.',
  },
  {
    code: 'UG',
    country: 'Uganda',
    currency: 'UGX',
    payments: 'Mobile money, bank transfer',
    complianceNote: 'URA compliance for cross-border commercial shipments.',
  },
  {
    code: 'TZ',
    country: 'Tanzania',
    currency: 'TZS',
    payments: 'Mobile money, bank transfer',
    complianceNote: 'TRA documentation for commercial imports.',
  },
  {
    code: 'RW',
    country: 'Rwanda',
    currency: 'RWF',
    payments: 'Mobile money, bank transfer',
    complianceNote: 'RRA processes for EAC goods movement.',
  },
];

export type OpportunityMatch = {
  listingId: string;
  wantedId: string;
  listing: MarketplaceListing;
  wanted: WantedRequest;
  score: number;
  reasons: string[];
};

/**
 * Match listings to wanted requests.
 * Call as: computeOpportunityMatches(listings, wantedRequests)
 */
export function computeOpportunityMatches(
  listings: MarketplaceListing[],
  wanted: WantedRequest[],
  limit = 20
): OpportunityMatch[] {
  const safeListings = Array.isArray(listings) ? listings.filter(Boolean) : [];
  const safeWanted = Array.isArray(wanted) ? wanted.filter(Boolean) : [];
  const results: OpportunityMatch[] = [];

  for (const w of safeWanted) {
    if (!w || w.status === 'fulfilled') continue;
    const wTokens = tokenize(`${w.title || ''} ${w.qualitySpecs || ''}`);

    for (const l of safeListings) {
      if (!l || l.quantityAvailable <= 0) continue;
      const reasons: string[] = [];
      let score = 0;

      if (l.department === w.department) {
        score += 40;
        reasons.push('Same department');
      }

      const lTokens = tokenize(
        `${l.title || ''} ${l.description || ''} ${Object.values(l.specs || {}).join(' ')}`
      );
      const overlap = intersectionSize(wTokens, lTokens);
      if (overlap > 0) {
        score += Math.min(40, overlap * 8);
        reasons.push(`${overlap} keyword match${overlap > 1 ? 'es' : ''}`);
      }

      if (w.targetBudget > 0 && l.unitPrice > 0) {
        const line = l.unitPrice * Math.min(l.quantityAvailable, w.desiredQuantity || 1);
        if (line <= w.targetBudget * 1.15) {
          score += 15;
          reasons.push('Within budget band');
        } else if (line <= w.targetBudget * 1.4) {
          score += 5;
          reasons.push('Near budget');
        }
      }

      if (w.deliveryLocation && l.location) {
        const wLoc = w.deliveryLocation.toLowerCase().split(',')[0].trim();
        const lLoc = l.location.toLowerCase().split(',')[0].trim();
        if (wLoc && lLoc && (wLoc.includes(lLoc) || lLoc.includes(wLoc))) {
          score += 10;
          reasons.push('Location proximity');
        }
      }

      if (score >= 25) {
        results.push({
          listingId: l.id,
          wantedId: w.id,
          listing: l,
          wanted: w,
          score,
          reasons,
        });
      }
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}

function tokenize(s: string): Set<string> {
  return new Set(
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2)
  );
}

function intersectionSize(a: Set<string>, b: Set<string>): number {
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return n;
}
