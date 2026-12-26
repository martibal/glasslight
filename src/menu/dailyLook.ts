// Daily, in the calm menu style (docs/design/menus.md, section 3).
//
// The legacy screen builds and repaints its own DOM (the calendar repaints on every tap), so this
// module does not build anything. It watches the daily screen and adjusts what is there, every
// time it changes, and each step is safe to run again:
//   - the flame becomes a thin lantern, drawn like the Atelier icons
//   - "Rekke / 1 dag" becomes "1 dag på rad"
//   - each calendar day and week day gets a state the stylesheet draws (no boxes, no ticks)
//   - "Label — Lås opp for 80 lumen" buttons become rows: the label left, the price right
//   - the streak freeze purchase becomes a text link on the same row as the count
import './dailyLook.css';

declare const GL34: { language?: string } | undefined;
declare function gl27E(): { lastDay?: string };

const LANTERN =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M9 3.5h6M12 3.5v2M7.5 7.5h9M8 7.5c-.6 2.6-.6 8.4 0 11h8c.6-2.6.6-8.4 0-11M7.5 18.5h9M12 11c-1.1 1.3-1.6 2.3-1.6 3.1a1.6 1.6 0 0 0 3.2 0c0-.8-.5-1.8-1.6-3.1z"/></svg>';

const en = (): boolean => {
  try {
    return GL34?.language === 'en';
  } catch {
    return false;
  }
};

/** The calendar marks the legacy code writes, as states. */
export function dayState(mark: string): 'done' | 'owned' | 'open' | 'none' {
  if (mark === '✓') return 'done';
  if (mark === '○') return 'owned';
  if (mark === '·') return 'open';
  return 'none';
}

/** "De siste 7 dagene — Lås opp for 80 lumen" → ["De siste 7 dagene", "80 lumen"]. */
export function splitAction(text: string): [string, string] | null {
  const i = text.indexOf(' — ');
  if (i < 0) return null;
  const label = text.slice(0, i).trim();
  const rest = text
    .slice(i + 3)
    .replace(/^(Lås opp for|Unlock for)\s+/i, '')
    .trim();
  return label && rest ? [label, rest] : null;
}

function rowify(b: HTMLButtonElement): void {
  const parts = splitAction(b.textContent || '');
  if (!parts) return;
  const [label, value] = parts;
  b.replaceChildren();
  const l = document.createElement('span');
  l.className = 'glDl-label';
  l.textContent = label;
  const v = document.createElement('span');
  v.className = 'glDl-value';
  v.textContent = value;
  b.append(l, v);
  b.classList.add('glDl-row');
}

function apply(root: HTMLElement): void {
  // streak: lantern and "på rad"
  const flame = root.querySelector<HTMLElement>('.glUIBFlame');
  if (flame && !flame.dataset.glLantern) {
    flame.innerHTML = LANTERN;
    flame.dataset.glLantern = '1';
  }
  const num = root.querySelector<HTMLElement>('.glUIBStreakNum');
  if (num) num.dataset.suffix = en() ? ' in a row' : ' på rad';

  // week: a dot per day
  root.querySelectorAll<HTMLElement>('.glUIBDayMark').forEach((m) => {
    m.dataset.state = m.classList.contains('done') ? 'done' : 'none';
  });

  // streak freeze: the count and the purchase on one row, the purchase as a link
  const streak = root.querySelector<HTMLElement>('.glUIBStreak');
  if (streak && !streak.querySelector('.glDl-freeze')) {
    const count = streak.querySelector<HTMLElement>('p.glCP25ProgressText:not(.glUIBFreezeNote)');
    const buy = streak.querySelector<HTMLButtonElement>(':scope > button');
    const note = streak.querySelector<HTMLElement>('.glUIBFreezeNote');
    if (count && buy) {
      const row = document.createElement('div');
      row.className = 'glDl-freeze';
      if (note) streak.insertBefore(note, count);
      streak.insertBefore(row, count);
      row.append(count, buy);
      buy.classList.add('gl-link');
    }
  }
  // the row already says "rekkefrys": the link only says what it costs
  const link = root.querySelector<HTMLButtonElement>('.glDl-freeze .gl-link');
  if (link) {
    const t = (link.textContent || '').replace(/^Rekkefrys for /, 'Kjøp for ').replace(/^Streak freeze for /i, 'Buy for ');
    if (t !== link.textContent) link.textContent = t;
  }

  // calendar: states, today, and label/price rows
  let today = '';
  try {
    today = gl27E().lastDay || '';
  } catch {
    /* no journey yet */
  }
  root.querySelectorAll<HTMLButtonElement>('.glUIBCalendarGrid > button').forEach((b) => {
    const mark = b.querySelector('span')?.textContent || '';
    b.dataset.state = dayState(mark);
    if (b.dataset.day === today) b.dataset.today = '1';
    else delete b.dataset.today;
  });
  root.querySelectorAll<HTMLButtonElement>('.glUIBCalendarActions button').forEach(rowify);
  const packs = root.querySelector<HTMLElement>('.glUIBArchivePacks');
  if (packs) packs.dataset.heading = en() ? 'Several days at once' : 'Flere dager samlet';
}

export function startDailyLook(): void {
  let queued = false;
  const run = (): void => {
    queued = false;
    const root = document.querySelector<HTMLElement>('#browseContent35[data-glui-route="daily"]');
    if (root) apply(root);
  };
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    queueMicrotask(run);
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  run();
}
