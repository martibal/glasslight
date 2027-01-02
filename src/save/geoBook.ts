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
declare const G13: { book(e: unknown, id: string, n: number, kind: string, detail: string): boolean } | undefined;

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

/** Boards with a medal but no geometry payout at all in the ledger. Payouts are named by the
 * board's permanent id (geometry36:<id>:<medal>); idOf gives the id of a place in the bank. */
export function unpaid(book: Book, tx: { id: string; kind: string }[], idOf: (i: number) => string = String): [number, number][] {
  const paid = new Set(tx.filter((t) => t.kind === 'geometry36').map((t) => t.id.split(':')[1]));
  return Object.entries(book.medals)
    .filter(([i]) => !paid.has(idOf(Number(i))))
    .map(([i, r]) => [Number(i), r]);
}

/** Bank revision of a saved book: 1 = places were ids, 2 = permanent ids (fase 5B). */
export const BANK_REVISION = 2;

/**
 * Moves a book from places to permanent ids, once (fase 5B). Before revision 2 a place in the bank
 * was the board, so the old place i is the board with id "i"; ids gives the id of every place now.
 * Medals, saved lights, history and the last places follow the board; a board left out of the
 * campaign keeps its medal where it now lies, outside the chapters. Running it again changes
 * nothing.
 */
export function moveBook(book: Book, ids: readonly string[]): Book {
  if (Number(book.bankRevision) >= BANK_REVISION) return book;
  const at = new Map(ids.map((id, i) => [id, i]));
  const to = (i: unknown): number | null => {
    const n = Number(i);
    return Number.isSafeInteger(n) && at.has(String(n)) ? at.get(String(n))! : null;
  };
  const remap = <T>(o: Record<string, T> | undefined): Record<string, T> => {
    const out: Record<string, T> = {};
    for (const [k, v] of Object.entries(o || {})) {
      const n = to(k);
      if (n !== null) out[String(n)] = v;
    }
    return out;
  };
  const b: Book = JSON.parse(JSON.stringify(book)) as Book;
  b.medals = remap(b.medals);
  b.saves = remap(b.saves);
  b.idx = to(b.idx) ?? 0;
  if (Array.isArray(b.history)) b.history = (b.history as { i?: number }[]).map((x) => ({ ...x, i: to(x.i) ?? x.i }));
  if (b.last35 && typeof b.last35 === 'object') {
    const last: Record<string, number> = {};
    for (const v of Object.values(b.last35 as Record<string, number>)) {
      const n = to(v);
      if (n !== null) last[String(Math.floor(n / 10))] = n;
    }
    b.last35 = last;
  }
  for (const k of ['resume37', 'idx37'] as const) if (b[k] != null) b[k] = to(b[k]);
  if (Array.isArray(b.menu) && b.menu[1] === 1 && Number(b.menu[2]) > 4) b.menu = [b.menu[0], 1, 4];
  b.bankRevision = BANK_REVISION;
  return b;
}

/**
 * A bought two-light chapter 5 or 6 left the campaign in fase 5B: the lumen paid for it comes back
 * as one transaction per chapter (geo_refund:<family>:1:<chapter>), the amount actually paid. The
 * id is unique, so a second run gives nothing.
 */
export function refunds(tx: readonly { id: string; kind: string; amount: number }[]): { id: string; amount: number; detail: string }[] {
  const out: { id: string; amount: number; detail: string }[] = [];
  const have = new Set(tx.map((t) => t.id));
  for (const t of tx) {
    const m = /^geo_chapter:(\d+):1:([56])$/.exec(t.id);
    if (!m || t.kind !== 'geo_chapter' || t.amount >= 0) continue;
    const id = 'geo_refund:' + m[1] + ':1:' + m[2];
    if (!have.has(id)) out.push({ id, amount: -t.amount, detail: m[1] + ':1:' + m[2] });
  }
  return out;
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

  // fase 5B: places become permanent ids; the book moves over once, and bought chapters that left
  // the campaign are refunded
  const ids = safe(() => (window as unknown as { glGeoIds?: () => string[] }).glGeoIds?.() ?? null, null);
  const g = clean(save35.geo36);
  if (ids && g && !(Number(g.bankRevision) >= BANK_REVISION)) {
    save35.geo36 = moveBook(g, ids);
    safe(() => localStorage.setItem(STORE, JSON.stringify(save35.geo36)), undefined);
    write35();
  }
  const G = safe(() => G13, undefined);
  const e0 = gl27E();
  const back = refunds(e0.tx);
  if (G && back.length) {
    for (const r of back) G.book(e0, r.id, r.amount, 'geo_refund', r.detail);
    write35();
  }

  // a medal without its payout is paid now, once
  const book = clean(save35.geo36);
  if (!book) return;
  const award = (window as unknown as { gl35award?: (i: number, r: number, pay: number) => number }).gl35award;
  const entry = (window as unknown as { geo36?: { entry?: (i: number) => { pay: number } | undefined } }).geo36?.entry;
  if (!award || !entry) return;
  const idOf = (i: number): string => safe(() => (window as unknown as { glGeoIdOf?: (i: number) => string }).glGeoIdOf?.(i) ?? String(i), String(i));
  for (const [i, r] of unpaid(book, gl27E().tx, idOf)) {
    const pay = safe(() => entry(i)?.pay, undefined);
    if (typeof pay === 'number' && pay > 0) safe(() => award(i, r, pay), 0);
  }
}
