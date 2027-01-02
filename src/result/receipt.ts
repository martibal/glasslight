// The lumen part of the result sheet, as a receipt: the big number is always what this board paid,
// and every bonus (milestone, streak, chapter) gets its own line with what it was for, followed by
// the total. Players learn what a board is worth, and see bonuses as something extra they earned.
//
// The legacy result sheet (127-gl47-result.js) calls window.GLReceipt.build() when it is drawn.

import './receipt.css';

export interface Award {
  kind: string; // early | chapter | perfect | familygold | streak
  id?: string;
  n: number;
  days?: number;
  label?: string;
}

export interface ReceiptInput {
  base?: number;
  earned?: number;
  rank?: number | string;
  /** the medal held before this solve, 0 for none */
  previous?: number;
  mode?: string;
  awards?: Award[];
}

export interface ReceiptLine {
  title: string;
  detail: string;
  amount: number;
}

export interface ReceiptModel {
  base: number;
  baseNote: string;
  lines: ReceiptLine[];
  total: number;
}

type Lang = 'nb' | 'en';

const MEDAL: Record<Lang, string[]> = {
  nb: ['', 'bronse', 'sølv', 'gull'],
  en: ['', 'bronze', 'silver', 'gold'],
};

const T = {
  nb: {
    board: (medal: string) => (medal ? `for ${medal} på dette brettet` : 'for dette brettet'),
    upgrade: (from: string, to: string) => `oppgradering fra ${from} til ${to}`,
    daily: (medal: string) => (medal ? `for ${medal} på dagens brett` : 'for dagens brett'),
    early: (n: number) => (n === 1 ? 'Første brett løst' : `Milepæl nådd: ${n} brett`),
    nextEarly: (n: number) => `Neste ved ${n} brett`,
    lastEarly: 'Siste brettmilepæl',
    chapter: 'Kapittel fullført',
    chapterDetail: 'Alle brettene i kapittelet er løst',
    perfect: 'Alle stjerner i kapittelet',
    perfectDetail: 'Gull på hvert eneste brett',
    familygold: 'Første gull i familien',
    familygoldDetail: 'En ny brettfamilie mestret',
    streak: (d: number) => `Rekke, dag ${d}`,
    streakDetail: 'Dagens brett flere dager på rad',
    bonus: 'Bonus',
    total: (n: string) => `Totalt +${n} lumen`,
    word: 'lumen',
  },
  en: {
    board: (medal: string) => (medal ? `for ${medal} on this board` : 'for this board'),
    upgrade: (from: string, to: string) => `upgrade from ${from} to ${to}`,
    daily: (medal: string) => (medal ? `for ${medal} on the daily board` : 'for the daily board'),
    early: (n: number) => (n === 1 ? 'First board solved' : `Milestone: ${n} boards`),
    nextEarly: (n: number) => `Next at ${n} boards`,
    lastEarly: 'Last board milestone',
    chapter: 'Chapter complete',
    chapterDetail: 'Every board in the chapter solved',
    perfect: 'Every star in the chapter',
    perfectDetail: 'Gold on every board',
    familygold: 'First gold in the family',
    familygoldDetail: 'A new family of boards mastered',
    streak: (d: number) => `Streak, day ${d}`,
    streakDetail: 'The daily board several days running',
    bonus: 'Bonus',
    total: (n: string) => `Total +${n} lumen`,
    word: 'lumen',
  },
};

const rankIndex = (r: ReceiptInput['rank']): number => {
  if (typeof r === 'number') return r;
  return Math.max(0, ['', 'bronze', 'silver', 'gold'].indexOf(String(r || '').toLowerCase()));
};

/** What the receipt shows. Pure, so it is tested without a page. */
export function receiptModel(input: ReceiptInput, lang: Lang, early: readonly (readonly [number, number])[] = []): ReceiptModel | null {
  if (typeof input.base !== 'number') return null; // an older caller: keep the plain total
  const t = T[lang];
  const base = Math.max(0, Math.round(input.base));
  const medal = MEDAL[lang][rankIndex(input.rank)] ?? '';
  const daily = input.mode === 'daily' || input.mode === 'daily2';
  const lines: ReceiptLine[] = [];
  for (const a of input.awards ?? []) {
    if (!(a.n > 0)) continue;
    if (a.kind === 'early') {
      const n = Number(String(a.id ?? '').split(':')[1]) || 0;
      const next = early.find(([m]) => m > n);
      lines.push({ title: t.early(n), detail: next ? t.nextEarly(next[0]) : t.lastEarly, amount: a.n });
    } else if (a.kind === 'chapter') lines.push({ title: t.chapter, detail: t.chapterDetail, amount: a.n });
    else if (a.kind === 'perfect') lines.push({ title: t.perfect, detail: t.perfectDetail, amount: a.n });
    else if (a.kind === 'familygold') lines.push({ title: t.familygold, detail: t.familygoldDetail, amount: a.n });
    else if (a.kind === 'streak') lines.push({ title: t.streak(a.days ?? 1), detail: t.streakDetail, amount: a.n });
    else lines.push({ title: a.label || t.bonus, detail: '', amount: a.n });
  }
  const total = base + lines.reduce((s, l) => s + l.amount, 0);
  if (total === 0) return null;
  // an improvement pays the difference: say so, so the number is not read as the full medal (T3.8)
  const before = MEDAL[lang][Math.max(0, Math.min(3, Math.round(input.previous ?? 0)))] ?? '';
  const upgrade = !daily && !!before && !!medal && rankIndex(input.rank) > (input.previous ?? 0);
  return { base, baseNote: daily ? t.daily(medal) : upgrade ? t.upgrade(before, medal) : t.board(medal), lines, total };
}

declare const GL34: { language?: string; number?: (n: number) => string } | undefined;
declare const GLEconomy: { early?: [number, number][] } | undefined;

const DROP =
  '<svg viewBox="0 0 44 44" aria-hidden="true"><defs><radialGradient id="glRcG" cx=".45" cy=".6" r=".6"><stop offset="0" stop-color="#fff6df"/><stop offset=".55" stop-color="#f1d395"/><stop offset="1" stop-color="#c99a4e"/></radialGradient></defs><path d="M22 4C22 4 9 19 9 28a13 13 0 0 0 26 0C35 19 22 4 22 4Z" fill="url(#glRcG)"/></svg>';

function language(): Lang {
  try {
    return GL34?.language === 'en' ? 'en' : 'nb';
  } catch {
    return 'nb';
  }
}
const fmt = (n: number): string => {
  try {
    return GL34?.number ? GL34.number(n) : String(n);
  } catch {
    return String(n);
  }
};
const el = (tag: string, cls: string, text?: string): HTMLElement => {
  const n = document.createElement(tag);
  n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

/** Draws the receipt into the result sheet. Returns null when the sheet should keep its old total. */
export function build(raw: ReceiptInput, _d?: unknown): { el: HTMLElement; play: (quiet: boolean, buzz?: (p: number) => void) => void } | null {
  let early: [number, number][] = [];
  try {
    early = GLEconomy?.early ?? [];
  } catch {
    /* no economy: no next milestone */
  }
  const lang = language();
  const m = receiptModel(raw, lang, early);
  if (!m) return null;
  const t = T[lang];
  const root = el('div', 'glRc gl49rise d3');
  let counter: HTMLElement | null = null;
  if (m.base > 0) {
    const big = el('div', 'glRcBase');
    counter = el('b', '', '+0');
    big.append(counter, el('span', '', t.word));
    root.append(big, el('div', 'glRcNote', m.baseNote));
  }
  const rows = m.lines.map((l) => {
    const r = el('div', 'glRcLine');
    r.innerHTML = DROP;
    const text = el('div', 'glRcText');
    text.append(el('strong', '', l.title));
    if (l.detail) text.append(el('small', '', l.detail));
    r.append(text, el('em', '', '+' + fmt(l.amount)));
    root.append(r);
    return r;
  });
  rows.at(-1)?.classList.add('last');
  const total = m.lines.length ? el('div', 'glRcTotal', t.total(fmt(m.total))) : null;
  if (total) root.append(total);
  root.setAttribute('aria-label', [m.base ? `+${m.base} ${t.word}, ${m.baseNote}` : '', ...m.lines.map((l) => `${l.title} +${l.amount}`), total?.textContent ?? ''].filter(Boolean).join('. '));

  const play = (quiet: boolean, buzz?: (p: number) => void) => {
    const show = (n: HTMLElement | null, delay: number, pulse?: number) =>
      n &&
      setTimeout(() => {
        n.classList.add('in');
        if (pulse && buzz) buzz(pulse);
      }, quiet ? 0 : delay);
    if (counter) {
      const c = counter;
      const start = performance.now();
      const tick = (now: number) => {
        const x = quiet ? 1 : Math.min(1, (now - start) / 450);
        c.textContent = '+' + fmt(Math.round(m.base * x));
        if (x < 1) requestAnimationFrame(tick);
        else {
          c.classList.add('pop');
          buzz?.(18);
        }
      };
      requestAnimationFrame(tick);
    }
    let at = counter ? 650 : 100;
    for (const r of rows) {
      show(r, at, 22);
      at += 380;
    }
    show(total, at);
  };
  return { el: root, play };
}

export function startReceipt(): void {
  (window as unknown as { GLReceipt: unknown }).GLReceipt = { build };
}
