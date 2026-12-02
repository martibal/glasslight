import {minimalConflict, nextDeduction, propagate} from './csp';
import type {Adapter, Hint} from './types';

/**
 * Hint from the current marks only. Level 1 points at the rule, level 2 at the pane/part, level 3 says what the
 * rule forces. A conflict names the smallest set of the player's own marks that cannot all be right.
 * No stored solution and no recorded proof trace is read here.
 */
export function hintFor<S>(a: Adapter<S>, s: S, level: 1 | 2 | 3): Hint {
  const marks = a.marks(s);
  const full = a.assume(s, marks);
  const p = propagate(a.csp, full);
  if (p.contradiction) {
    const set = minimalConflict(a.csp, marks, sub => a.assume(s, sub));
    const q = propagate(a.csp, a.assume(s, set));
    const c = q.constraint != null ? a.csp.constraints[q.constraint] : undefined;
    const targets = set.flatMap(m => a.markFocus(s, m));
    const focus = c?.focus ?? targets;
    const rule = c ? c.label : 'These marks cannot belong to any valid layout.';
    const text = level === 1 ? 'Something you placed does not fit. Look at the highlighted rule.'
      : level === 2 ? `${rule} These marks cannot all be right.`
      : `${rule} Reconsider the highlighted marks: at least one of them is wrong.`;
    return {kind: 'conflict', level, focus, targets: level === 1 ? [] : targets, text};
  }
  const d = nextDeduction(a.csp, full, a.pending?.(s));
  if (!d) {
    const ch = a.check(s);
    return ch.solved ? {kind: 'done', level, focus: [], targets: [], text: 'Every rule is satisfied.'}
      : {kind: 'stuck', level, focus: [], targets: [], text: 'Nothing is forced from the marks you have. Undo a mark or look for a rule with only one way to fit.'};
  }
  const x = a.describe(d, s);
  return {kind: 'deduce', level, focus: x.focus, targets: level === 1 ? [] : x.targets, realize: a.realize(d, s),
    text: level === 1 ? x.text : level === 2 ? x.text : x.detail};
}
