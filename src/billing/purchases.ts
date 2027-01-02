// Turning Play purchases into lumen and entitlements, without a server.
//
// Order of events for every purchase (T6.1–T6.4):
//   1. Play reports a purchase in state "purchased".
//   2. The game books it in the save under a key made from the full purchase token, and saves.
//   3. The key is written to the native purchase journal and the write is confirmed.
//   4. Only then is the purchase consumed (lumen) or acknowledged (remove ads) in Play.
// If the app stops anywhere before 4, Play reports the purchase again on the next start. The key
// is already booked, so nothing is granted twice, and the purchase is finished then.
// If the save is lost but the journal survives, the journal books it again (recover()).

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
  /** Books the purchase and saves. Returns false if either step failed; then nothing is kept. */
  grant(id: string, lumen: number, sku: string): boolean;
}

/** The native purchase journal (T6.1): a file next to the save, written before Play is told. */
export interface Journal {
  list(): Promise<JournalEntry[]>;
  /** Resolves true only when the entry is on disk. */
  add(entry: JournalEntry): Promise<boolean>;
}
export interface JournalEntry {
  key: string;
  sku: string;
  lumen: number;
  at: number;
}

export type Outcome = 'granted' | 'already' | 'pending' | 'unknown' | 'failed';

/** Consumable products sold in Play. They must match the product ids created in Play Console. */
export const SELLABLE = ['lumen_small', 'lumen_medium', 'lumen_large'] as const;
/** One-time products that are kept (acknowledged, never consumed). */
export const ENTITLEMENTS = ['remove_ads'] as const;
export type Sku = (typeof SELLABLE)[number];

export const lumenFor = (sku: string): number | undefined =>
  (SELLABLE as readonly string[]).includes(sku) ? config.products[sku]?.lumen : undefined;
export const isEntitlement = (sku: string): boolean => (ENTITLEMENTS as readonly string[]).includes(sku);

/** One stable key per purchase: the full purchase token (T6.2). */
export const purchaseKey = (p: PlayPurchase): string => 'play:' + p.token;
/** Keys earlier versions booked under, so purchases booked before T6.2 are never paid again. */
export const olderKeys = (p: PlayPurchase): string[] =>
  [p.orderId ? 'play:' + p.orderId : '', 'play:' + p.token.slice(0, 48)].filter((k) => k && k !== purchaseKey(p));
export const booked = (ledger: Ledger, p: PlayPurchase): boolean => [purchaseKey(p), ...olderKeys(p)].some((k) => ledger.has(k));

export function settle(ledger: Ledger, p: PlayPurchase): Outcome {
  if (p.state !== 'purchased') return 'pending';
  const sku = p.products[0];
  if (p.products.length !== 1 || sku === undefined) return 'unknown';
  const lumen = isEntitlement(sku) ? 0 : lumenFor(sku);
  if (lumen === undefined) return 'unknown';
  if (booked(ledger, p)) return 'already';
  return ledger.grant(purchaseKey(p), lumen, sku) ? 'granted' : 'failed';
}

/** Whether the purchase can be finished in Play now. */
export const consumable = (o: Outcome): boolean => o === 'granted' || o === 'already';

/** Journal entries whose booking is missing from the save: booked again, once. */
export async function recover(ledger: Ledger, journal: Journal): Promise<JournalEntry[]> {
  const back: JournalEntry[] = [];
  for (const j of await journal.list()) {
    if (ledger.has(j.key)) continue;
    if (ledger.grant(j.key, j.lumen, j.sku)) back.push(j);
  }
  return back;
}

/** States of one purchase, as the game shows them (T6.4). */
export type State = 'fetching' | 'pending' | 'paid' | 'credited' | 'finishing' | 'done' | 'retry' | 'cancelled';

export interface Play {
  consume(o: { token: string }): Promise<void>;
  acknowledge(o: { token: string }): Promise<void>;
}

/**
 * One queue for every report from Play (T6.3): the answer to buy(), the listener and the start
 * check all go through it, one purchase at a time, so the same purchase is never handled twice
 * at once. Returns the lumen granted by this call.
 */
export function processor(ledger: Ledger, journal: Journal, play: Play, onState: (key: string, s: State) => void = () => {}) {
  let chain: Promise<unknown> = Promise.resolve();
  const one = async (p: PlayPurchase): Promise<number> => {
    const key = purchaseKey(p);
    if (p.state === 'pending') {
      onState(key, 'pending');
      return 0;
    }
    const outcome = settle(ledger, p);
    if (outcome === 'unknown') return 0;
    if (outcome === 'failed') {
      onState(key, 'retry');
      return 0;
    }
    onState(key, outcome === 'granted' ? 'credited' : 'paid');
    // the journal holds the key the save actually booked, also when that is a key from before
    // T6.2, so recover() never sees a journal entry missing from the save
    const bookedKey = [key, ...olderKeys(p)].find((k) => ledger.has(k)) ?? key;
    const sku = p.products[0]!;
    const entitlement = isEntitlement(sku);
    // Kept products already acknowledged need nothing more from Play.
    if (entitlement && p.acknowledged) {
      onState(key, 'done');
      return 0;
    }
    const keys = [key, ...olderKeys(p)];
    const known = (await journal.list().catch(() => [] as JournalEntry[])).some((j) => keys.includes(j.key));
    const lumen = entitlement ? 0 : (lumenFor(sku) ?? 0);
    if (!known && !(await journal.add({ key: bookedKey, sku, lumen, at: Date.now() }).catch(() => false))) {
      // Not on disk: Play is not told, so it reports the purchase again next time.
      onState(key, 'retry');
      return outcome === 'granted' ? lumen : 0;
    }
    onState(key, 'finishing');
    try {
      if (entitlement) await play.acknowledge({ token: p.token });
      else await play.consume({ token: p.token });
      onState(key, 'done');
    } catch {
      onState(key, 'retry'); // finished on the next start; the purchase is booked
    }
    return outcome === 'granted' ? lumen : 0;
  };
  return (list: PlayPurchase[]): Promise<number> => {
    const run = chain.then(async () => {
      let n = 0;
      for (const p of list) n += await one(p);
      return n;
    });
    chain = run.catch(() => 0);
    return run;
  };
}
