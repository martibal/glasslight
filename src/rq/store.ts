// RQ-X01 isolated storage: one key, nothing shared with campaign, economy, daily or production storage.
export const RQ_KEY = 'glasslight-rq-x01-v1';
export interface Rec {
  solved: boolean; state?: unknown; attempts: number; started?: string; completed?: string;
  active: number; elapsed: number; hints: [number, number, number]; conflicts: number; undos: number; resets: number; actions: number; abandoned: number;
}
export interface RqData { v: 1; current: string | null; tasks: Record<string, Rec>; x00saves: Record<string, number[]>; participant: string; family: string }
export interface Store { data: RqData; save(): void; rec(id: string): Rec; wipe(): void }
export const blank = (): Rec => ({solved: false, attempts: 0, active: 0, elapsed: 0, hints: [0, 0, 0], conflicts: 0, undos: 0, resets: 0, actions: 0, abandoned: 0});
const fresh = (): RqData => ({v: 1, current: null, tasks: {}, x00saves: {}, participant: '', family: ''});
const num = (x: unknown, d = 0): number => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : d);
/** Reads and sanitises stored data; anything malformed becomes a fresh record rather than an error. */
export function sanitize(raw: unknown): RqData {
  const out = fresh();
  if (!raw || typeof raw !== 'object' || (raw as any).v !== 1) return out;
  const r = raw as any;
  out.current = typeof r.current === 'string' ? r.current : null;
  out.participant = typeof r.participant === 'string' ? r.participant.slice(0, 40) : '';
  if (r.tasks && typeof r.tasks === 'object') for (const [id, t] of Object.entries<any>(r.tasks)) {
    if (!/^X0[0-6]-0[1-4]$/.test(id) || !t || typeof t !== 'object') continue;
    const h = Array.isArray(t.hints) ? t.hints : [];
    out.tasks[id] = {solved: !!t.solved, state: t.state, attempts: num(t.attempts), started: typeof t.started === 'string' ? t.started : undefined, completed: typeof t.completed === 'string' ? t.completed : undefined, active: num(t.active), elapsed: num(t.elapsed), hints: [num(h[0]), num(h[1]), num(h[2])], conflicts: num(t.conflicts), undos: num(t.undos), resets: num(t.resets), actions: num(t.actions), abandoned: num(t.abandoned)};
  }
  if (r.x00saves && typeof r.x00saves === 'object') for (const [id, a] of Object.entries<any>(r.x00saves)) if (Array.isArray(a) && a.every(x => Number.isInteger(x) && x >= 0 && x <= 3)) out.x00saves[id] = a;
  return out;
}
export function createStore(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null): Store {
  let data = fresh();
  try { const s = storage?.getItem(RQ_KEY); if (s) data = sanitize(JSON.parse(s)); } catch { data = fresh(); }
  const save = () => { try { storage?.setItem(RQ_KEY, JSON.stringify(data)); } catch { /* storage full or blocked: play on in memory */ } };
  return {
    get data() { return data; }, save,
    rec(id) { return (data.tasks[id] ??= blank()); },
    wipe() { data = fresh(); try { storage?.removeItem(RQ_KEY); } catch { /* ignore */ } },
  };
}
