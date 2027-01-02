// Sound lists (music, side finished, board finished) in the calm menu style
// (docs/design/menus.md, sections 1 and 3).
//
// The legacy list put a button on every row: a wall of "500 lumen". Now:
//   - in use: gold text "I bruk"; owned: a small text link "Bruk"; locked: the price as text
//   - tapping a locked row selects it, and one primary button at the bottom names it:
//     "Lås opp Skumring for 500". Picking the row and pressing that button are the two steps, so
//     the legacy confirm-again step is passed through; the purchase and its checks are unchanged.
//   - the detail line keeps only the length ("70 s"), not "Lås opp" again
import './soundLook.css';

declare const GL34: { language?: string; number?: (n: number) => string } | undefined;
declare function gl27E(): { balance: number };

const en = (): boolean => {
  try {
    return GL34?.language === 'en';
  } catch {
    return false;
  }
};
const T = (nb: string, e: string): string => (en() ? e : nb);
const num = (n: number): string => {
  try {
    return GL34?.number ? GL34.number(n) : String(n);
  } catch {
    return String(n);
  }
};

/** A row is locked when its button would buy it. */
export const isLocked = (action: Element | null): boolean => /^(Lås opp|Unlock) /.test(action?.getAttribute('aria-label') || '');

/** "70 s  /  Lås opp" → "70 s". Status words leave the detail line: the row's end says them. */
export function cleanDetail(text: string): string {
  const drop = new Set(['Lås opp', 'Unlock', 'Eid', 'Owned']);
  return text
    .split('  /  ')
    .map((p) => p.trim())
    .filter((p) => p && !drop.has(p))
    .join('  /  ');
}

/** The price on a locked row's button, "500 lumen" → 500. */
export const priceOf = (text: string): number => Number((text.match(/[\d\s\u00a0\u202f]+/) || [''])[0].replace(/\D/g, '')) || 0;

let passing = false;

function sync(d: HTMLDialogElement): void {
  d.querySelectorAll<HTMLElement>('.gsp-detail').forEach((el) => {
    const c = cleanDetail(el.textContent || '');
    if (c !== el.textContent) el.textContent = c;
  });
  d.querySelectorAll<HTMLElement>('.gsp-row').forEach((row) => {
    const a = row.querySelector('.gsp-action');
    row.dataset.kind = a?.classList.contains('gsp-active') ? 'on' : isLocked(a) ? 'locked' : 'owned';
    if (row.dataset.kind !== 'locked') delete row.dataset.pick;
  });

  let foot = d.querySelector<HTMLButtonElement>('.glSd-primary');
  const row = d.querySelector<HTMLElement>('.gsp-row[data-pick]');
  const action = row?.querySelector<HTMLButtonElement>('.gsp-action');
  if (!row || !action) {
    foot?.remove();
    return;
  }
  if (!foot) {
    foot = document.createElement('button');
    foot.type = 'button';
    foot.className = 'gl-primary glSd-primary';
    foot.addEventListener('click', () => {
      const r = d.querySelector<HTMLElement>('.gsp-row[data-pick]');
      const b = r?.querySelector<HTMLButtonElement>('.gsp-action');
      if (!b || b.disabled) return;
      // Picking the row was the first step and this named button is the confirmation, so it
      // presses the row's button twice: the legacy gate arms on the first press and buys on the
      // second. One press would only arm it, and the next tap here (outside that button) disarms it.
      passing = true;
      try {
        b.click();
        if (b.classList.contains('gl19Armed')) b.click();
      } finally {
        passing = false;
      }
      sync(d);
    });
    d.querySelector('.gsp-list')?.after(foot);
  }
  const name = row.querySelector('.gsp-name')?.textContent || '';
  const price = priceOf(action.textContent || '');
  let label: string;
  if (action.disabled) {
    let short = price;
    try {
      short = Math.max(0, price - gl27E().balance);
    } catch {
      /* no journey */
    }
    label = T(`Mangler ${num(short)} lumen`, `${num(short)} more lumen needed`);
  } else label = T(`Lås opp ${name} for ${num(price)}`, `Unlock ${name} for ${num(price)}`);
  if (foot.textContent !== label) foot.textContent = label;
  foot.disabled = action.disabled;
}

function watch(d: HTMLDialogElement): void {
  if (d.dataset.glSound) return;
  d.dataset.glSound = '1';
  // a full-screen panel lays out its own header (soundLook.css): undo a push from an earlier layout
  for (const k of ['top', 'height', 'max-height']) d.style.removeProperty(k);
  delete d.dataset.gl50push;
  // a tap on a locked row, or on its price, picks it, and the purchase waits for the primary button
  d.addEventListener(
    'click',
    (e) => {
      if (passing) return;
      const t = e.target as Element;
      if (t.closest('.gsp-play, .glSd-primary')) return;
      const row = t.closest<HTMLElement>('.gsp-row');
      if (!row || row.dataset.kind !== 'locked') return;
      e.preventDefault();
      e.stopPropagation();
      d.querySelectorAll<HTMLElement>('.gsp-row[data-pick]').forEach((r) => r !== row && delete r.dataset.pick);
      row.dataset.pick = '1';
      sync(d);
    },
    true,
  );
  new MutationObserver(() => sync(d)).observe(d, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'disabled', 'aria-label'] });
  sync(d);
}

export function startSoundLook(): void {
  const look = (): void => {
    const d = document.getElementById('glSoundPopup');
    if (d instanceof HTMLDialogElement) watch(d);
  };
  new MutationObserver(look).observe(document.body, { childList: true, subtree: true });
  look();
}
