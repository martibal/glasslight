// The geometry families (Rosett, Bikube, Möbius, Torus) follow the same rules as the others:
//   Ett lys chapter 1 is open; a chapter opens when the one before is solved, has 20 of its 30
//   stars, or is bought with lumen (the first locked chapter only, at the same bundle price);
//   inside a chapter, a board opens when the board before it has a medal;
//   To lys opens when chapter 3 with Ett lys is solved.
// Nothing a player has already earned closes: a chapter with a medal in it, a board with a medal
// or saved lights, and To lys with any medal, stay open.
//
// The geometry boards keep their own store (Glasslight.Geo36: medals and saved lights by board
// index). Purchases go in the shared ledger as "geo_chapter:<family>:<mode>:<chapter>".

import './geoAccess.css';

export interface GeoChapter {
  chapter: number;
  keys: number[];
}

export interface GeoState {
  /** chapters of Ett lys (mode 0) and To lys (mode 1) */
  chapters: [GeoChapter[], GeoChapter[]];
  /** medal 1..3 by board index */
  medals: Record<string, number>;
  /** boards with saved lights */
  started: Set<number>;
  /** chapters bought, as "<mode>:<chapter>" */
  bought: Set<string>;
}

const medal = (s: GeoState, i: number): number => s.medals[String(i)] || 0;
export const stars = (s: GeoState, c: GeoChapter): number => c.keys.reduce((n, i) => n + medal(s, i), 0);
export const gate = (c: GeoChapter): number => Math.ceil((c.keys.length * 3 * 2) / 3);
export const done = (s: GeoState, c: GeoChapter): boolean => c.keys.every((i) => medal(s, i) > 0);
const any = (s: GeoState, c: GeoChapter): boolean => c.keys.some((i) => medal(s, i) > 0);

export function twoOpen(s: GeoState): boolean {
  if (s.bought.has('two')) return true;
  const third = s.chapters[0].find((c) => c.chapter === 3);
  return (!!third && done(s, third)) || s.chapters[1].some((c) => any(s, c));
}

export function chapterOpen(s: GeoState, m: 0 | 1, c: GeoChapter): boolean {
  if (any(s, c) || s.bought.has(m + ':' + c.chapter)) return true;
  if (c.chapter === 1) return m === 0 || twoOpen(s);
  const prev = s.chapters[m].find((x) => x.chapter === c.chapter - 1);
  return !!prev && chapterOpen(s, m, prev) && (done(s, prev) || stars(s, prev) >= gate(prev));
}

export function boardOpen(s: GeoState, i: number): boolean {
  for (const m of [0, 1] as const)
    for (const c of s.chapters[m]) {
      const j = c.keys.indexOf(i);
      if (j < 0) continue;
      if (!chapterOpen(s, m, c)) return false;
      return j === 0 || medal(s, i) > 0 || s.started.has(i) || medal(s, c.keys[j - 1]!) > 0;
    }
  return false;
}

/** The first locked chapter of a mode can be bought, once the one before it is open. */
export function canBuy(s: GeoState, m: 0 | 1, c: GeoChapter): boolean {
  if (c.chapter === 1 || chapterOpen(s, m, c)) return false;
  const first = s.chapters[m].find((x) => !chapterOpen(s, m, x));
  const prev = s.chapters[m].find((x) => x.chapter === c.chapter - 1);
  return first?.chapter === c.chapter && !!prev && chapterOpen(s, m, prev);
}

export const purchaseId = (f: number, m: number, chapter: number): string => `geo_chapter:${f}:${m}:${chapter}`;
export const twoId = (f: number): string => `geo_two:${f}`;

/** The chapters bought for a family, from the ledger. */
export function boughtFrom(tx: { id: string; kind: string; amount: number }[], f: number): Set<string> {
  const out = new Set<string>();
  for (const t of tx) {
    const x = /^geo_chapter:(\d+):([01]):(\d+)$/.exec(t.id);
    if (x && t.kind === 'geo_chapter' && t.amount < 0 && Number(x[1]) === f) out.add(x[2] + ':' + x[3]);
    if (t.id === twoId(f) && t.kind === 'geo_two' && t.amount < 0) out.add('two');
  }
  return out;
}

// ---- runtime: the game's own data ----

interface Book {
  medals?: Record<string, number>;
  saves?: Record<string, unknown>;
}
type Tx = { id: string; kind: string; amount: number };
declare function gl27E(): { tx: Tx[]; balance: number };
declare const G13: { spend(e: unknown, n: number, kind: string, detail: string, id: string): boolean };
declare const GLP36Purchase: { run(e: unknown, fn: () => unknown, write: unknown): string };
declare const write35: unknown;
declare function gl19Dialog(o: { title: string; text: string; info?: boolean; primary?: string }): Promise<boolean>;
declare const GL34: { language?: string } | undefined;

const BOARDS = 140;
const layout = (f: number): [GeoChapter[], GeoChapter[]] => {
  const one = Array.from({ length: 8 }, (_, j) => ({ chapter: j + 1, keys: Array.from({ length: 10 }, (_, k) => f * BOARDS + j * 10 + k) }));
  // To lys has four chapters since fase 5B; places 120-139 of a family hold the boards left out
  const two = Array.from({ length: 4 }, (_, j) => ({ chapter: j + 1, keys: Array.from({ length: 10 }, (_, k) => f * BOARDS + 80 + j * 10 + k) }));
  return [one, two];
};

function readBook(): Book {
  try {
    return JSON.parse(localStorage.getItem('Glasslight.Geo36') || '{}') as Book;
  } catch {
    return {};
  }
}

/** Access for one geometry family (0..3), from the given book or the stored one. */
export function geoState(f: number, book: Book = readBook()): GeoState {
  let tx: Tx[] = [];
  try {
    tx = gl27E().tx || [];
  } catch {
    /* no journey yet */
  }
  return {
    chapters: layout(f),
    medals: book.medals || {},
    started: new Set(Object.keys(book.saves || {}).map(Number)),
    bought: boughtFrom(tx, f),
  };
}

export const where = (i: number): { f: number; m: 0 | 1; chapter: number; pos: number } => {
  const r = i % BOARDS;
  const m = r >= 80 ? 1 : 0;
  const local = m ? r - 80 : r;
  return { f: Math.floor(i / BOARDS), m, chapter: Math.floor(local / 10) + 1, pos: (local % 10) + 1 };
};

const T = (nb: string, en: string): string => (GL34?.language === 'en' ? en : nb);

/** Why a board is closed, in one sentence. */
export function reason(s: GeoState, i: number): string {
  const w = where(i);
  if (w.m === 1 && !twoOpen(s)) return T('To lys åpnes når kapittel 3 med ett lys er løst, eller med lumen.', 'Two lights opens when chapter 3 with one light is solved, or with lumen.');
  const c = s.chapters[w.m][w.chapter - 1]!;
  if (!chapterOpen(s, w.m, c)) {
    const prev = s.chapters[w.m][w.chapter - 2];
    const need = prev ? Math.max(0, gate(prev) - stars(s, prev)) : 0;
    return T(`Kapittel ${w.chapter} åpnes med ${need} stjerner til i kapittel ${w.chapter - 1}, eller med lumen.`, `Chapter ${w.chapter} opens with ${need} more stars in chapter ${w.chapter - 1}, or with lumen.`);
  }
  return T(`Løs brett ${w.pos - 1} først.`, `Solve board ${w.pos - 1} first.`);
}

export function chapterPrice(c: GeoChapter): number {
  const geo = (window as unknown as { geo36?: { entry(i: number): { pay?: number } } }).geo36;
  const eco = (window as unknown as { GLEconomy?: { engine?: { bundleAccessPrice(g: number[]): number } } }).GLEconomy;
  const golds = c.keys.map((i) => geo?.entry(i)?.pay ?? 0);
  return eco?.engine?.bundleAccessPrice(golds) ?? 0;
}

export function twoPrice(): number | null {
  // no fallback number: without a price from config.json there is nothing to buy (T3.3)
  const n = (window as unknown as { GLEconomy?: { twoLights?: number } }).GLEconomy?.twoLights;
  return typeof n === 'number' && n > 0 ? n : null;
}

/** Buys with lumen after a confirmation. Resolves true when the purchase is saved. */
export async function buy(what: string, price: number, kind: 'geo_chapter' | 'geo_two', detail: string, id: string): Promise<boolean> {
  const e = gl27E();
  if (!price || e.tx.some((t) => t.id === id)) return false;
  const short = e.balance < price;
  const ok = await gl19Dialog({
    title: T(`Åpne ${what}`, `Open ${what}`),
    text:
      T(`Åpner ${what} nå for ${price} lumen. Det gir tilgang, ikke stjerner.`, `Opens ${what} now for ${price} lumen. It gives access, not stars.`) +
      (short ? T(` Du mangler ${price - e.balance} lumen.`, ` You need ${price - e.balance} more lumen.`) : ''),
    info: short,
    primary: short ? 'OK' : T(`Åpne for ${price} lumen`, `Open for ${price} lumen`),
  });
  if (!ok || short) return false;
  return GLP36Purchase.run(e, () => G13.spend(e, price, kind, detail, id), write35) === 'committed';
}

/** The hooks 117.js calls: before a board loads, when the board list is drawn, and for suggestions. */
export function startGeoAccess(): void {
  const w = window as unknown as { glGeoAccess?: unknown };
  w.glGeoAccess = {
    board: (i: number, book?: Book): boolean => boardOpen(geoState(where(i).f, book), i),
    /** why a board is locked; the geometry screen shows it in place of its rule line */
    reason: (i: number, book?: Book): string => reason(geoState(where(i).f, book), i),
    /** marks the locked board buttons in the open chapter */
    mark: (root: HTMLElement, f: number, book?: Book): void => {
      const s = geoState(f, book);
      root.querySelectorAll<HTMLButtonElement>('article button').forEach((b) => {
        const i = Number((b.dataset.act || '').replace(/^\D+/, ''));
        if (Number.isInteger(i) && !boardOpen(s, i)) b.classList.add('geoLocked');
      });
    },
  };
}
