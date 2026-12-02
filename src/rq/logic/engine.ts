// RQ-X01 engine: one object per task that owns state, undo, reset, completion and hints. Pure logic.
import type {Adapter, Action, Check, Hint, Task} from './types';
import {x01, type X01State} from './x01';
import {x02} from './x02';
import {x03} from './x03';
import {x04} from './x04';
import {x05} from './x05';
import {x06} from './x06';
import {hintFor} from './hint';

export type FamilyId = 'X01' | 'X02' | 'X03' | 'X04' | 'X05' | 'X06';
export function adapterFor(task: Task): Adapter<any> {
  switch (task.family) {
    case 'X01': return x01(task.model);
    case 'X02': return x02(task.model);
    case 'X03': return x03(task.model);
    case 'X04': return x04(task.model);
    case 'X05': return x05(task.model);
    case 'X06': return x06(task.model);
    default: throw new Error('No engine for ' + task.family + ' (X00 uses the native 0.6.0 engine)');
  }
}
export interface EngineSnapshot { state: unknown; undo: unknown[]; solved: boolean }
export interface Engine {
  task: Task; adapter: Adapter<any>;
  readonly state: any; readonly solved: boolean; readonly canUndo: boolean;
  act(a: Action): boolean; undo(): boolean; reset(): void; check(): Check; hint(level: 1 | 2 | 3): Hint;
  snapshot(): EngineSnapshot; restore(snap: unknown): boolean;
}
const sameShape = (a: unknown, b: unknown): boolean => {
  if (Array.isArray(b)) return Array.isArray(a) && a.length === b.length && a.every((x, i) => sameShape(x, b[i]));
  if (b && typeof b === 'object') return !!a && typeof a === 'object' && Object.keys(b).every(k => sameShape((a as any)[k], (b as any)[k]));
  return typeof a === typeof b;
};
export function createEngine(task: Task): Engine {
  const adapter = adapterFor(task);
  let state = adapter.init(), undo: unknown[] = [], solved = false;
  const fresh = adapter.init();
  return {
    task, adapter,
    get state() { return state; }, get solved() { return solved; }, get canUndo() { return !solved && undo.length > 0; },
    act(a) {
      if (solved) return false;
      const next = adapter.act(state, a);
      if (!next) return false;
      undo.push(state); if (undo.length > 300) undo.shift();
      state = next; solved = adapter.check(state).solved;
      return true;
    },
    undo() { if (solved || !undo.length) return false; state = undo.pop(); return true; },
    reset() { state = adapter.init(); undo = []; solved = false; },
    check: () => adapter.check(state),
    hint: level => hintFor(adapter, state, level),
    snapshot: () => ({state, undo: [], solved}),
    restore(snap: any) {
      if (!snap || !sameShape(snap.state, fresh)) return false;
      state = snap.state; undo = []; solved = !!snap.solved && adapter.check(state).solved; return true;
    },
  };
}
export type {X01State};
