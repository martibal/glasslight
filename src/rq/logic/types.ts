import type {Assume, Csp, Deduction, Focus} from './csp';
export type {Assume, Csp, Deduction, Focus};

export interface Task { id: string; family: string; index: number; title: string; goal: string; model: any }
export interface Action { type: 'tap' | 'mark' | 'rotate' | 'turn' | 'lock'; id: number; value?: number }
export interface Check {
  solved: boolean;
  /** Definite rule breaks in the current marks (never a stored-solution comparison). */
  conflicts: Focus[];
  /** Parts of the board that already satisfy their rule. */
  satisfied: Focus[];
  /** Unmatched but not yet wrong (e.g. a seam while a ring is still turning). */
  open?: Focus[];
  /** 0..1 for the progress bar. */
  progress: number;
}
export interface Described { focus: Focus[]; targets: Focus[]; text: string; detail: string }
/** One family: rules, state transitions, constraint model and plain-English explanations. */
export interface Adapter<S> {
  csp: Csp;
  init(): S;
  act(s: S, a: Action): S | null;
  check(s: S): Check;
  /** Ids of the player's own marks that count as assumptions for hints. */
  marks(s: S): number[];
  assume(s: S, marks: number[]): Assume;
  markFocus(s: S, mark: number): Focus[];
  /** Optional: has the player already realised this forced value on the board? */
  pending?(s: S): (variable: number, value: number) => boolean;
  describe(d: Deduction, s: S): Described;
  /** The moves that would put a forced value on the board (used for the level-3 ghost and by tests). */
  realize(d: Deduction, s: S): Action[];
}
export type Hint =
  | {kind: 'conflict'; level: 1 | 2 | 3; focus: Focus[]; targets: Focus[]; text: string}
  | {kind: 'deduce'; level: 1 | 2 | 3; focus: Focus[]; targets: Focus[]; text: string; realize: Action[]}
  | {kind: 'done'; level: 1 | 2 | 3; focus: Focus[]; targets: Focus[]; text: string}
  | {kind: 'stuck'; level: 1 | 2 | 3; focus: Focus[]; targets: Focus[]; text: string};
