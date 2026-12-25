// A second home for the progress, outside the WebView's storage.
//
// The legacy save (GLP36Storage) keeps three checked copies in localStorage: main, mirror and
// previous, and recovers from any one of them. All three live in the same WebView storage, so a
// wiped or broken WebView store loses them together. This module copies the newest checked record
// to the app's own files (Capacitor Filesystem, Directory.Data on Android, which Auto Backup also
// carries to a new phone; IndexedDB in a browser) and keeps the one before it too.
//
// At start, if the game found no progress (a fresh ledger) or could not read any copy (locked),
// and the file holds a valid record with progress, the record goes back into localStorage and the
// game reloads. It never replaces progress the game could read.

import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';

declare const SAVE35: string;
declare let gl5StorageLocked: boolean;
declare const GL34: { language?: string } | undefined;
declare const GLP36Storage: { decode(raw: string): { state: unknown; revision: number } };
declare function validSave35(v: unknown): Save;
declare function gl27E(): Ledger;
declare function gl19Dialog(o: { title: string; text: string; info?: boolean }): Promise<boolean>;

interface Ledger {
  tx: unknown[];
  ranks: Record<string, number>;
}
interface Save {
  g13?: Ledger;
}

export const FILE = 'save/progress.json';
export const PREVIOUS = 'save/progress.previous.json';
const RESTORED = 'glasslight.mirror.restored';
const NOTICE = 'glasslight.mirror.notice';
const T = (nb: string, en: string): string => (GL34?.language === 'en' ? en : nb);
const fs = { directory: Directory.Data, encoding: Encoding.UTF8 };

/** A checked record with progress, or null. */
export function usable(raw: string | null): { raw: string; revision: number; tx: number } | null {
  if (!raw) return null;
  try {
    const d = GLP36Storage.decode(raw);
    const s = validSave35(d.state);
    const tx = s.g13?.tx.length ?? 0;
    return tx > 0 ? { raw, revision: d.revision, tx } : null;
  } catch {
    return null;
  }
}

async function readFile(path: string): Promise<string | null> {
  try {
    return String((await Filesystem.readFile({ path, ...fs })).data);
  } catch {
    return null;
  }
}

let written: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

async function flush(): Promise<void> {
  clearTimeout(timer);
  timer = undefined;
  const raw = localStorage.getItem(SAVE35);
  if (!raw || raw === written || !usable(raw)) return;
  if (written) await Filesystem.writeFile({ path: PREVIOUS, data: written, recursive: true, ...fs });
  await Filesystem.writeFile({ path: FILE, data: raw, recursive: true, ...fs });
  written = raw;
}

const later = () => {
  clearTimeout(timer);
  timer = setTimeout(() => void flush().catch((e) => console.warn('Glasslight mirror', e)), 1500);
};

export async function startSaveMirror(): Promise<void> {
  const best = [usable(await readFile(FILE)), usable(await readFile(PREVIOUS))].filter((x) => x).sort((a, b) => b!.revision - a!.revision)[0] ?? null;
  const e = gl27E();
  const fresh = e.tx.length === 0 && Object.keys(e.ranks).length === 0;
  // the same record is not put back again within a minute, so a record the game rejects cannot loop
  const last = (() => {
    try {
      return JSON.parse(sessionStorage.getItem(RESTORED) ?? 'null') as { revision: number; at: number } | null;
    } catch {
      return null;
    }
  })();
  const looping = !!last && best?.revision === last.revision && Date.now() - last.at < 60_000;
  if (best && (gl5StorageLocked || fresh) && !looping) {
    // the game saves as the page closes; locked, it cannot write its empty state over the copy
    gl5StorageLocked = true;
    localStorage.setItem(SAVE35, best.raw);
    sessionStorage.setItem(RESTORED, JSON.stringify({ revision: best.revision, at: Date.now() }));
    sessionStorage.setItem(NOTICE, '1');
    location.reload();
    return;
  }
  if (sessionStorage.getItem(NOTICE)) {
    sessionStorage.removeItem(NOTICE);
    // after the start screens have settled, so nothing closes it at once
    await new Promise((r) => setTimeout(r, 1200));
    void gl19Dialog({
      title: T('Fremgangen er hentet tilbake', 'Your progress is back'),
      text: T('Lagringen i appen kunne ikke leses, så fremgangen ble hentet fra sikkerhetskopien på telefonen.', 'The app storage could not be read, so your progress was restored from the copy on this phone.'),
      info: true,
    });
  }
  written = best?.raw ?? null;
  // every save the game commits is copied a moment later, and at once when the app goes away
  const w = window as unknown as { write35: () => boolean };
  const write = w.write35;
  w.write35 = function (this: unknown) {
    const ok = write.call(this);
    if (ok) later();
    return ok;
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flush().catch(() => undefined);
  });
  later();
}
