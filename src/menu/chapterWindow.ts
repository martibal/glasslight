// A family's chapters as a progress state: which are lit (completed), open, next to open or
// locked, how far each is, and what the explore screen says about it (explore.ts draws it).
// The name comes from the glass window this state first drew; the window renders are kept in
// tools/menu/renders/ but are not part of the game.

export interface Chapter {
  family: number;
  chapter: number;
  keys: string[];
}
export interface Journey {
  ranks: Record<string, number>;
}
/** The parts of the legacy economy (G13) the window reads. */
export interface Rules {
  open(e: Journey, c: Chapter): boolean;
  accessible(e: Journey, key: string): boolean;
}

export type PaneKind = 'lit' | 'open' | 'next' | 'locked';
export interface Pane {
  chapter: Chapter;
  kind: PaneKind;
  solved: number;
  stars: number;
  maxStars: number;
  /** Share of the pane that glows: solved boards of all boards. */
  fill: number;
  /** The next unsolved board the player can play in this chapter. */
  nextKey: string | null;
}
export interface WindowState {
  panes: Pane[];
  /** Leading chapters that are completed: picks the base picture s0..s7. */
  litPrefix: number;
  /** The chapter the window opens on. */
  focus: number;
}

/** Stars a chapter needs before the next one opens; mirrors G13's gate. */
export const gate = (c: Chapter): number => (c.keys.length >= 10 ? 20 : Math.floor((c.keys.length * 3 * 2) / 3));

export function windowState(chapters: readonly Chapter[], e: Journey, rules: Rules, current: number | null): WindowState {
  const sorted = [...chapters].sort((a, b) => a.chapter - b.chapter);
  let firstLockedSeen = false;
  const panes = sorted.map((c): Pane => {
    const solved = c.keys.filter((k) => (e.ranks[k] ?? 0) > 0).length;
    const stars = c.keys.reduce((n, k) => n + (e.ranks[k] ?? 0), 0);
    const open = rules.open(e, c);
    let kind: PaneKind;
    if (solved === c.keys.length) kind = 'lit';
    else if (open) kind = 'open';
    else if (!firstLockedSeen) {
      kind = 'next';
      firstLockedSeen = true;
    } else kind = 'locked';
    const nextKey = c.keys.find((k) => !(e.ranks[k] ?? 0) && rules.accessible(e, k)) ?? null;
    return { chapter: c, kind, solved, stars, maxStars: c.keys.length * 3, fill: solved / c.keys.length, nextKey };
  });
  let litPrefix = 0;
  while (litPrefix < panes.length && panes[litPrefix]!.kind === 'lit') litPrefix++;
  const firstOpen = panes.findIndex((p) => p.kind === 'open');
  const at = current !== null ? panes.findIndex((p) => p.chapter.chapter === current) : -1;
  const focus = at >= 0 && panes[at]!.kind !== 'locked' ? at : firstOpen >= 0 ? firstOpen : Math.max(0, Math.min(litPrefix, panes.length - 1));
  return { panes, litPrefix, focus };
}

export type Lang = 'nb' | 'en';
export interface Lines {
  title: string;
  progress: string;
  status: string;
  hint: string;
  action: { label: string; kind: 'play' | 'chapter' } | null;
  secondary: string | null;
}

/** All the words under the window for the chosen pane. */
export function lines(state: WindowState, i: number, lang: Lang): Lines {
  const p = state.panes[i]!;
  const n = p.chapter.chapter;
  const nb = lang === 'nb';
  const title = nb ? `Kapittel ${n}` : `Chapter ${n}`;
  const total = p.chapter.keys.length;
  const next = state.panes[i + 1];
  if (p.kind === 'locked' || p.kind === 'next') {
    const prev = state.panes[i - 1];
    const need = prev ? Math.max(0, gate(prev.chapter) - prev.stars) : 0;
    const status =
      p.kind === 'next' && prev
        ? nb
          ? `Åpnes med ${need} stjerner til i kapittel ${prev.chapter.chapter}, eller med lumen`
          : `Opens with ${need} more stars in chapter ${prev.chapter.chapter}, or with lumen`
        : nb
          ? 'Åpnes når kapitlene før er åpnet'
          : 'Opens after the chapters before it';
    return {
      title,
      progress: nb ? 'Ikke åpnet ennå' : 'Not open yet',
      status,
      hint: '',
      action: p.kind === 'next' ? { label: nb ? 'Se hva det koster' : 'See the price', kind: 'chapter' } : null,
      secondary: null,
    };
  }
  const progress = nb
    ? `${p.solved} av ${total} brett løst, ${p.stars} ${p.stars === 1 ? 'stjerne' : 'stjerner'}`
    : `${p.solved} of ${total} boards solved, ${p.stars} ${p.stars === 1 ? 'star' : 'stars'}`;
  let status = '';
  if (p.kind === 'lit') status = nb ? 'Kapitlet er tent' : 'This chapter is lit';
  else if (next && (next.kind === 'next' || next.kind === 'locked')) {
    const need = Math.max(0, gate(p.chapter) - p.stars);
    status = nb ? `${need} stjerner til kapittel ${next.chapter.chapter} åpnes` : `${need} stars until chapter ${next.chapter.chapter} opens`;
  }
  const boardNo = p.nextKey ? p.chapter.keys.indexOf(p.nextKey) + 1 : 0;
  const action = p.nextKey
    ? { label: nb ? `${p.solved ? 'Fortsett med' : 'Spill'} brett ${boardNo}` : `${p.solved ? 'Continue with' : 'Play'} board ${boardNo}`, kind: 'play' as const }
    : { label: nb ? 'Spill igjen for flere stjerner' : 'Play again for more stars', kind: 'chapter' as const };
  return { title, progress, status, hint: '', action, secondary: p.nextKey ? (nb ? 'Alle brett i kapitlet' : 'All boards in this chapter') : null };
}
