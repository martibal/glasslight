// Geometry progress in the main save (kravspesifikasjon T2.1–T2.5).
//
// The geometry boards (Rosett, Bikube, Möbius, Torus) kept their medals, saved lights and history
// in a store of their own, localStorage Glasslight.Geo36. That store was not part of the checked
// save, the copy in the app's files or the export, so a restore or an import could bring back the
// lumen a board paid without the medal, or the other way round.
//
// Now the main save carries the book as save35.geo36, and it is the source of truth:
//   - the geometry screen reads its book from the save and commits every change to it
//     (optimize.mjs step 23); the old store is still written, as a working copy that the menus
//     read (src/menu/geoAccess.ts, src/menu/journeyResume.ts);
//   - at start, a save without geometry takes the old store once (the migration), and a save with
//     geometry writes it back to the old store, so an import or a restore brings it along;
//   - a solved board's medal is staged into the save before the payout is booked, so both are
//     written in the same commit;
//   - a medal whose payout is missing (a write that failed after the medal was kept) is paid at
//     the next start, once: the payout id is unique per board and medal.

declare let save35: { geo36?: Book } & Record<string, unknown>;
declare function write35(): boolean;
declare function gl27E(): { tx: { id: string; kind: string; amount: number }[] };

export const STORE = 'Glasslight.Geo36';

export interface Book {
  idx: number;
  saves: Record<string, unknown>;
  medals: Record<string, number>;
  [k: string]: unknown;
}

/** A copy of a well-formed book, or null. The same rules as glGeoClean36 in the legacy save. */
export function clean(g: unknown): Book | null {
  if (!g || typeof g !== 'object' || Array.isArray(g)) return null;
  const b = g as Book;
  if (!Number.isSafeInteger(b.idx) || b.idx < 0 || !b.saves || typeof b.saves !== 'object' || !b.medals || typeof b.medals !== 'object') return null;
  for (const [i, r] of Object.entries(b.medals)) if (!/^\d+$/.test(i) || ![1, 2, 3].includes(r)) return null;
  return JSON.parse(JSON.stringify(b)) as Book;
}

/** Whether a book holds anything worth keeping. */
export const hasProgress = (b: Book | null): boolean => !!b && (Object.keys(b.medals).length > 0 || Object.keys(b.saves).length > 0);

/** Boards with a medal but no geometry payout at all in the ledger. */
export function unpaid(book: Book, tx: { id: string; kind: string }[]): [number, number][] {
  const paid = new Set(tx.filter((t) => t.kind === 'geometry36').map((t) => t.id.split(':')[1]));
  return Object.entries(book.medals)
    .filter(([i]) => !paid.has(i))
    .map(([i, r]) => [Number(i), r]);
}

const safe = <T>(f: () => T, fallback: T): T => {
  try {
    return f();
  } catch {
    return fallback;
  }
};

function readStore(): Book | null {
  return safe(() => clean(JSON.parse(localStorage.getItem(STORE) || 'null')), null);
}

function stage(key: string, book: unknown): void {
  if (key !== STORE) return;
  const b = clean(book);
  if (b) save35.geo36 = b;
}

export function startGeoBook(): void {
  (window as unknown as { glGeoBook?: unknown }).glGeoBook = {
    read: (key: string) => (key === STORE && save35.geo36 ? (JSON.parse(JSON.stringify(save35.geo36)) as Book) : null),
    stage,
    commit: (key: string, book: unknown) => {
      if (key !== STORE) return;
      stage(key, book);
      write35();
    },
  };

  const inSave = clean(save35.geo36);
  if (!inSave) {
    // the migration: the old store moves into the save once, the balance untouched
    const old = readStore();
    if (hasProgress(old)) {
      save35.geo36 = old!;
      write35();
    }
  } else if (localStorage.getItem(STORE) !== JSON.stringify(inSave)) {
    // the save is the truth: after an import or a restore, the working copy follows it
    safe(() => localStorage.setItem(STORE, JSON.stringify(inSave)), undefined);
  }

  // a medal without its payout is paid now, once
  const book = clean(save35.geo36);
  if (!book) return;
  const award = (window as unknown as { gl35award?: (i: number, r: number, pay: number) => number }).gl35award;
  const entry = (window as unknown as { geo36?: { entry?: (i: number) => { pay: number } | undefined } }).geo36?.entry;
  if (!award || !entry) return;
  for (const [i, r] of unpaid(book, gl27E().tx)) {
    const pay = safe(() => entry(i)?.pay, undefined);
    if (typeof pay === 'number' && pay > 0) safe(() => award(i, r, pay), 0);
  }
}
