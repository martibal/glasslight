// Turning Play purchases into lumen, without a server.
//
// Order of events for every purchase:
//   1. Play reports a purchase in state "purchased".
//   2. The game books it in the save under a key made from the Play order id, and saves.
//   3. Only after a successful save is the purchase consumed in Play.
// If the app stops between 2 and 3, Play reports the purchase again on the next start. The key
// is already booked, so nothing is granted twice, and the purchase is consumed then.

import { config } from '../economy/engine';

export interface PlayPurchase {
  orderId: string | null;
  token: string;
  products: string[];
  state: 'purchased' | 'pending';
  acknowledged?: boolean;
}

/** The game's save, as the billing code sees it. */
export interface Ledger {
  has(id: string): boolean;
  /** Books the lumen and saves. Returns false if either step failed; then nothing is kept. */
  grant(id: string, lumen: number, sku: string): boolean;
}

export type Outcome = 'granted' | 'already' | 'pending' | 'unknown' | 'failed';

/** Product ids sold in Play. They must match the product ids created in Play Console. */
export const SELLABLE = ['lumen_small', 'lumen_medium', 'lumen_large'] as const;
export type Sku = (typeof SELLABLE)[number];

export const lumenFor = (sku: string): number | undefined =>
  (SELLABLE as readonly string[]).includes(sku) ? config.products[sku]?.lumen : undefined;

/** One stable key per purchase. Order ids are unique per purchase; the token is the fallback. */
export const purchaseKey = (p: PlayPurchase): string => 'play:' + (p.orderId || p.token.slice(0, 48));

export function settle(ledger: Ledger, p: PlayPurchase): Outcome {
  if (p.state !== 'purchased') return 'pending';
  const sku = p.products[0];
  const lumen = sku === undefined ? undefined : lumenFor(sku);
  if (p.products.length !== 1 || lumen === undefined) return 'unknown';
  const key = purchaseKey(p);
  if (ledger.has(key)) return 'already';
  return ledger.grant(key, lumen, sku) ? 'granted' : 'failed';
}

/** Whether the purchase can be consumed in Play now. */
export const consumable = (o: Outcome): boolean => o === 'granted' || o === 'already';
