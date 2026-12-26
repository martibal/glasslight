// Appearance (Atelier, Utseende) in the calm menu style (docs/design/menus.md, sections 1 and 3).
//
//   - "Vis på brett" leaves the corner of the preview and sits in the tool row under it, at the
//     right margin, on every tab. It is a secondary button (thin outline).
//   - the hint "Dra for å rotere, klyp for zoom" shows the first time only
//   - an item in use shows "I bruk" once, as gold text, with no button under it
// The legacy screen repaints these parts itself, so this runs after every change and each step
// is safe to repeat.
import './appearanceLook.css';

const HINT_KEY = 'Glasslight.AppearanceHintSeen';

// decided once per run of the app: shown the first time, and for the whole of that visit
let showHint: boolean | null = null;
function hintVisible(): boolean {
  if (showHint === null) {
    try {
      showHint = localStorage.getItem(HINT_KEY) !== '1';
      if (showHint) localStorage.setItem(HINT_KEY, '1');
    } catch {
      showHint = false;
    }
  }
  return showHint;
}

function apply(root: HTMLElement): void {
  const tools = root.querySelector<HTMLElement>('#adTools');
  const show = root.querySelector<HTMLButtonElement>('button.try38');
  if (tools && show && show.parentElement !== tools) {
    tools.append(show);
    show.classList.add('gl-secondary');
  }
  const main = root.querySelector<HTMLElement>('#adMain');
  if (main && tools) {
    const pad = `${parseFloat(getComputedStyle(main).paddingLeft) || 0}px`;
    if (tools.style.getPropertyValue('--ad-pad') !== pad) tools.style.setProperty('--ad-pad', pad);
  }
  const hint = tools?.querySelector<HTMLElement>(':scope > span');
  if (hint) {
    hint.hidden = !hintVisible();
    const t = (hint.textContent || '').replace(' · ', ', ');
    if (t !== hint.textContent) hint.textContent = t;
  }
  const action = root.querySelector<HTMLElement>('#adAction');
  const active = !!action?.querySelector('button.is-active');
  if (action) action.dataset.state = active ? 'on' : '';
  root.querySelector<HTMLElement>('#adStatus')?.toggleAttribute('data-on', active);
}

export function startAppearanceLook(): void {
  let queued = false;
  const run = (): void => {
    queued = false;
    const root = document.getElementById('atelierDraft');
    if (root) apply(root);
  };
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    queueMicrotask(run);
  }).observe(document.body, { childList: true, subtree: true });
  run();
}
