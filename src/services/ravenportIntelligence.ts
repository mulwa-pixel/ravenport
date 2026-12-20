import type { MarketplaceListing, WantedRequest } from '../types/ravenport';

export const COUNTRY_COMPLIANCE_RULES: Record<string, string[]> = {
  KE: ['KRA PIN recommended for B2B', 'Import permits for restricted goods'],
  UG: ['URA compliance for cross-border'],
  TZ: ['TRA documentation for commercial imports'],
  RW: ['RRA processes for EAC goods'],
};

export type OpportunityMatch = {
  listingId: string;
  wantedId: string;
  score: number;
  reasons: string[];
};

/**
 * Simple matching: department + keyword overlap + budget vs unit price heuristic.
 * Improve later with embeddings / category attributes.
 */
export function computeOpportunityMatches(
  listings: MarketplaceListing[],
  wanted: WantedRequest[],
  limit = 20
): OpportunityMatch[] {
  const results: OpportunityMatch[] = [];

  for (const w of wanted) {
    if (w.status === 'fulfilled') continue;
    const wTokens = tokenize(`${w.title} ${w.qualitySpecs}`);

    for (const l of listings) {
      if (l.quantityAvailable <= 0) continue;
      const reasons: string[] = [];
      let score = 0;

      if (l.department === w.department) {
        score += 40;
        reasons.push('Same department');
      }

      const lTokens = tokenize(`${l.title} ${l.description} ${Object.values(l.specs || {}).join(' ')}`);
      const overlap = intersectionSize(wTokens, lTokens);
      if (overlap > 0) {
        score += Math.min(40, overlap * 8);
        reasons.push(`${overlap} keyword match${overlap > 1 ? 'es' : ''}`);
      }

      if (w.targetBudget > 0 && l.unitPrice > 0) {
        const line = l.unitPrice * Math.min(l.quantityAvailable, w.desiredQuantity);
        if (line <= w.targetBudget * 1.15) {
          score += 15;
          reasons.push('Within budget band');
        } else if (line <= w.targetBudget * 1.4) {
          score += 5;
          reasons.push('Near budget');
        }
      }

      if (w.deliveryLocation && l.location) {
        const sameCity =
          w.deliveryLocation.toLowerCase().includes(l.location.toLowerCase().split(',')[0]) ||
          l.location.toLowerCase().includes(w.deliveryLocation.toLowerCase().split(',')[0]);
        if (sameCity) {
          score += 10;
          reasons.push('Location proximity');
        }
      }

      if (score >= 25) {
        results.push({ listingId: l.id, wantedId: w.id, score, reasons });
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
