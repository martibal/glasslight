// "This is lumen": a one-time sheet that explains the currency to a new player.
// It opens the first time the player is back from a solved board that paid lumen, so the
// explanation arrives together with their first lumen. Players who had already earned lumen
// on several boards before this existed never see it.

import './lumenIntro.css';

export interface LedgerEntry {
  kind: string;
  amount: number;
}

const FLAG = 'glasslight.lumenIntro.v1';
const EXPERIENCED = 3; // boards paid before the sheet existed: the player knows lumen already

declare const GL34: { language?: string } | undefined;
declare function gl27E(): { balance: number; tx: LedgerEntry[] };

export type Decision = 'show' | 'wait' | 'skip';

/** Whether to show the sheet now, given the ledger and whether it was shown before. */
export function decide(tx: readonly LedgerEntry[], seen: boolean): Decision {
  if (seen) return 'skip';
  const paid = tx.filter((t) => t.kind === 'board' && t.amount > 0).length;
  if (paid === 0) return 'wait';
  return paid > EXPERIENCED ? 'skip' : 'show';
}

const TEXT = {
  nb: {
    title: 'Dette er lumen',
    lead: 'Du tjener lumen hver gang du løser et brett. Jo bedre du løser det, desto mer får du.',
    balance: (n: string) => `Du har ${n} lumen.`,
    atelierTitle: 'Gjør spillet til ditt eget',
    atelier: 'I Atelier bytter du bakgrunn, glass og musikk.',
    packsTitle: 'Lås opp nye brett',
    packs: 'Kjøp pakker med brett når du vil ha mer å løse.',
    ok: 'Skjønner',
  },
  en: {
    title: 'This is lumen',
    lead: 'You earn lumen every time you solve a board. The better you solve it, the more you get.',
    balance: (n: string) => `You have ${n} lumen.`,
    atelierTitle: 'Make the game your own',
    atelier: 'In the Atelier you change the background, the glass and the music.',
    packsTitle: 'Unlock new boards',
    packs: 'Buy packs of boards whenever you want more to solve.',
    ok: 'Got it',
  },
};

const DROP =
  '<svg class="glLiDrop" viewBox="0 0 44 44" aria-hidden="true"><defs><radialGradient id="glLiG" cx=".45" cy=".6" r=".6"><stop offset="0" stop-color="#fff6df"/><stop offset=".55" stop-color="#f1d395"/><stop offset="1" stop-color="#c99a4e"/></radialGradient></defs><path d="M22 4C22 4 9 19 9 28a13 13 0 0 0 26 0C35 19 22 4 22 4Z" fill="url(#glLiG)"/></svg>';
const PALETTE =
  '<svg viewBox="0 0 26 26" fill="none" stroke="#e3c992" stroke-width="1.6" aria-hidden="true"><path d="M13 3a10 10 0 1 0 0 20c1.6 0 2.2-1 2.2-2 0-1.3-1-1.6-1-2.8 0-1 .8-1.7 1.8-1.7H19a4 4 0 0 0 4-4C23 7 18.5 3 13 3Z"/><circle cx="8" cy="11" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="17" cy="8.5" r="1.3"/></svg>';
const GRID =
  '<svg viewBox="0 0 26 26" fill="none" stroke="#e3c992" stroke-width="1.6" aria-hidden="true"><rect x="4" y="4" width="8" height="8" rx="2"/><rect x="14" y="4" width="8" height="8" rx="2"/><rect x="4" y="14" width="8" height="8" rx="2"/><rect x="14" y="14" width="8" height="8" rx="2"/></svg>';

const read = (): boolean => {
  try {
    return localStorage.getItem(FLAG) === '1';
  } catch {
    return false;
  }
};
const mark = (): void => {
  try {
    localStorage.setItem(FLAG, '1');
  } catch {
    /* private mode: it may show once more, which is harmless */
  }
};

function language(): 'nb' | 'en' {
  try {
    return GL34?.language === 'en' ? 'en' : 'nb';
  } catch {
    return 'nb';
  }
}

/** Builds and opens the sheet. Exported for tests. */
export function openLumenIntro(balance: number): HTMLDialogElement {
  const lang = language();
  const t = TEXT[lang];
  const n = new Intl.NumberFormat(lang === 'nb' ? 'nb-NO' : 'en-GB').format(balance);
  const d = document.createElement('dialog');
  d.id = 'glLumenIntro';
  d.setAttribute('aria-labelledby', 'glLiTitle');
  d.innerHTML =
    `<div class="glLiSheet">${DROP}<h2 id="glLiTitle">${t.title}</h2><p class="glLiLead">${t.lead}</p>` +
    `<p class="glLiBalance">${t.balance(n)}</p>` +
    `<div class="glLiRow">${PALETTE}<div><b>${t.atelierTitle}</b><span>${t.atelier}</span></div></div>` +
    `<div class="glLiRow">${GRID}<div><b>${t.packsTitle}</b><span>${t.packs}</span></div></div>` +
    `<button type="button" class="glLiOk">${t.ok}</button></div>`;
  const close = () => {
    d.classList.add('glLiOut');
    setTimeout(() => d.close(), 220);
  };
  d.querySelector('.glLiOk')?.addEventListener('click', close);
  d.addEventListener('click', (ev) => {
    if (ev.target === d) close(); // tap on the dimmed area
  });
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  mark();
  return d;
}

function check(): void {
  if (document.getElementById('glLumenIntro')) return;
  let e: { balance: number; tx: LedgerEntry[] };
  try {
    e = gl27E();
  } catch {
    return;
  }
  const decision = decide(e.tx, read());
  if (decision === 'skip' && !read()) mark();
  if (decision === 'show') openLumenIntro(e.balance);
}

/** Watches the result overlay: when the player leaves a result, see whether the sheet is due. */
export function startLumenIntro(): void {
  if (read()) return;
  const overlay = document.getElementById('resultOverlay');
  if (!overlay) return;
  let wasOpen = !overlay.hidden;
  new MutationObserver(() => {
    const open = !overlay.hidden;
    if (wasOpen && !open) setTimeout(check, 450);
    wasOpen = open;
  }).observe(overlay, { attributes: true, attributeFilter: ['hidden'] });
}
