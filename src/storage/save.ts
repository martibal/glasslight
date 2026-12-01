// Versioned, interruption-safe save storage.
//
// Layout in localStorage:
//   glasslys-lanterns-v1   the original save. Never written or removed by the app except by an
//                          explicit "restart" by the player. It is the permanent rollback copy.
//   glasslys-save-v2       the live save: an envelope {v, savedAt, check, data} where `data` is the
//                          progress as a JSON string and `check` its checksum.
//   glasslys-save-v2.bak   the previous good live save, refreshed on every write.
//
// Reading never loses data: live save, else backup, else a migration of the v1 save, else defaults.
// Every step is a single setItem, so an interruption at any point leaves either the old or the new
// state readable. Migrating is a pure function of the v1 save, so running it again is harmless.

export const LEGACY_SAVE_KEY = 'glasslys-lanterns-v1';
export const SAVE_KEY_V2 = 'glasslys-save-v2';
export const SAVE_BACKUP_KEY = 'glasslys-save-v2.bak';
export const SAVE_VERSION = 2;

export type Store = Pick<Storage, 'getItem' | 'setItem'>;
export type ResettableStore = Store & Pick<Storage, 'removeItem'>;
export type SaveData = Record<string, unknown>;
export type SaveSource = 'v2' | 'backup' | 'v1-migrated' | 'newer-version' | 'defaults';

interface Envelope {v: number; savedAt: number; check: string; data: string}
type Inspected = {status: 'none' | 'invalid' | 'newer'} | {status: 'valid'; data: SaveData; raw: string};

/** FNV-1a, 32 bit. Detects truncated or edited saves; not a security feature. */
export function checksum(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

const isPlainObject = (v: unknown): v is SaveData => !!v && typeof v === 'object' && !Array.isArray(v);

export function encodeSave(data: SaveData, now = Date.now()): string {
  const json = JSON.stringify(data);
  const envelope: Envelope = {v: SAVE_VERSION, savedAt: now, check: checksum(json), data: json};
  return JSON.stringify(envelope);
}

/** Classifies a stored value without throwing. */
export function inspectSave(raw: string | null): Inspected {
  if (raw === null || raw === undefined) return {status: 'none'};
  try {
    const env = JSON.parse(raw) as Partial<Envelope>;
    if (!isPlainObject(env) || typeof env.v !== 'number') return {status: 'invalid'};
    if (env.v > SAVE_VERSION) return {status: 'newer'};
    if (env.v !== SAVE_VERSION || typeof env.data !== 'string' || typeof env.check !== 'string') return {status: 'invalid'};
    if (checksum(env.data) !== env.check) return {status: 'invalid'};
    const data = JSON.parse(env.data) as unknown;
    return isPlainObject(data) ? {status: 'valid', data, raw} : {status: 'invalid'};
  } catch { return {status: 'invalid'}; }
}

/** v1 saves are the bare progress object. Anything that is not a plain object is unusable. */
export function migrateFromV1(raw: string | null): SaveData | null {
  if (raw === null || raw === undefined) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return isPlainObject(parsed) ? parsed : null;
  } catch { return null; }
}

export interface ReadResult {data: SaveData | null; source: SaveSource}

/** True when the live save or the backup was written by a newer app version. */
export function hasNewerSave(store: Store): boolean {
  return inspectSave(store.getItem(SAVE_KEY_V2)).status === 'newer' || inspectSave(store.getItem(SAVE_BACKUP_KEY)).status === 'newer';
}

export function readSave(store: Store, now = Date.now()): ReadResult {
  // A save written by a newer app, in either slot, is never read as ours, never replaced by older
  // progress and never overwritten: the caller must tell the player to update the app.
  if (hasNewerSave(store)) return {data: null, source: 'newer-version'};
  const live = inspectSave(store.getItem(SAVE_KEY_V2));
  if (live.status === 'valid') return {data: live.data, source: 'v2'};

  const bak = inspectSave(store.getItem(SAVE_BACKUP_KEY));
  if (bak.status === 'valid') {
    try { store.setItem(SAVE_KEY_V2, bak.raw); } catch { /* repair is best effort */ }
    return {data: bak.data, source: 'backup'};
  }

  const migrated = migrateFromV1(store.getItem(LEGACY_SAVE_KEY));
  if (migrated) {
    try { store.setItem(SAVE_KEY_V2, encodeSave(migrated, now)); } catch { /* the v1 save is untouched, so this repeats next time */ }
    return {data: migrated, source: 'v1-migrated'};
  }
  return {data: null, source: 'defaults'};
}

/**
 * Writes a new live save and keeps the previous valid live save as the backup. The backup is the
 * last good state before this write, not a history of all progress. Refuses (returns false) when a
 * newer app's save is present in either slot.
 */
export function writeSave(store: Store, data: SaveData, now = Date.now()): boolean {
  if (hasNewerSave(store)) return false;
  const prev = inspectSave(store.getItem(SAVE_KEY_V2));
  try {
    const raw = encodeSave(data, now);
    if (prev.status === 'valid') { try { store.setItem(SAVE_BACKUP_KEY, prev.raw); } catch { /* backup is best effort */ } }
    store.setItem(SAVE_KEY_V2, raw);
    return true;
  } catch { return false; }
}

/** The player asked to start over: remove every copy, including the v1 rollback copy. */
export function clearSaves(store: ResettableStore & Store): boolean {
  if (hasNewerSave(store)) return false; // never delete progress this version cannot read
  for (const key of [SAVE_KEY_V2, SAVE_BACKUP_KEY, LEGACY_SAVE_KEY]) { try { store.removeItem(key); } catch { /* ignore */ } }
  return true;
}
