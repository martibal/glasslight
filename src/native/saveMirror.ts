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
// game reloads. It never replaces progress the game could read without asking: when the file is
// newer and holds more than the game read, the player chooses (kravspesifikasjon T2.8).
//
// Writing (T2.6, T2.7): one write at a time through a queue, never an older revision over a newer
// one, and every record goes to a temporary file first, then takes the place of the copy, so a
// write cut off halfway leaves a whole record behind. Every checked record is copied, also a new
// player's who has not earned or spent lumen yet.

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
  modeAttempts?: Record<string, unknown>;
}
interface Save {
  g13?: Ledger;
  attempts?: Record<string, unknown>;
  geo36?: { medals?: Record<string, number> };
}

export const FILE = 'save/progress.json';
export const PREVIOUS = 'save/progress.previous.json';
export const TEMP = 'save/progress.next.json';
const RESTORED = 'glasslight.mirror.restored';
const NOTICE = 'glasslight.mirror.notice';
const T = (nb: string, en: string): string => (GL34?.language === 'en' ? en : nb);
const fs = { directory: Directory.Data, encoding: Encoding.UTF8 };

interface Record_ {
  raw: string;
  revision: number;
  tx: number;
  /** anything worth putting back: lumen booked, a board started or a geometry medal */
  progress: boolean;
}

/** A checked record, or null. */
export function usable(raw: string | null): Record_ | null {
  if (!raw) return null;
  try {
    const d = GLP36Storage.decode(raw);
    const s = validSave35(d.state);
    const tx = s.g13?.tx.length ?? 0;
    // a fresh profile already holds attempts for the boards the start screens show; only one with
    // a press, a hint or a finish is the player's own
    // (crosses do not count as presses, but a board with only crosses is the player's work too)
    const played = (a: unknown) => {
      const x = a as { presses?: number; hints?: number; finished?: boolean; faces?: { ids?: unknown[]; marks?: unknown[] }[] } | null;
      return !!x && ((x.presses ?? 0) > 0 || (x.hints ?? 0) > 0 || !!x.finished || !!x.faces?.some((f) => (f.ids?.length ?? 0) > 0 || (f.marks?.length ?? 0) > 0));
    };
    const progress =
      tx > 0 ||
      Object.keys(s.g13?.ranks ?? {}).length > 0 ||
      Object.values(s.attempts ?? {}).some(played) ||
      Object.values(s.g13?.modeAttempts ?? {}).some(played) ||
      Object.keys(s.geo36?.medals ?? {}).length > 0;
    return { raw, revision: d.revision, tx, progress };
  } catch {
    return null;
  }
}

/** The newest of the checked records. */
export function newest(list: (Record_ | null)[]): Record_ | null {
  return list.filter((x): x is Record_ => !!x).sort((a, b) => b.revision - a.revision)[0] ?? null;
}

/** Whether the copy should be offered instead of what the game read: newer, and more booked. */
export function offer(copy: Record_ | null, game: { revision: number; tx: number } | null): boolean {
  return !!copy && !!game && copy.revision > game.revision && copy.tx > game.tx;
}

async function readFile(path: string): Promise<string | null> {
  try {
    return String((await Filesystem.readFile({ path, ...fs })).data);
  } catch {
    return null;
  }
}

let written: Record_ | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<void> = Promise.resolve();

async function writeOnce(): Promise<void> {
  const rec = usable(localStorage.getItem(SAVE35));
  if (!rec || rec.raw === written?.raw) return;
  // never an older revision over a newer one
  if (written && rec.revision < written.revision) return;
  await Filesystem.writeFile({ path: TEMP, data: rec.raw, recursive: true, ...fs });
  if (written) await Filesystem.writeFile({ path: PREVIOUS, data: written.raw, recursive: true, ...fs });
  await Filesystem.deleteFile({ path: FILE, directory: fs.directory }).catch(() => undefined);
  await Filesystem.rename({ from: TEMP, to: FILE, directory: fs.directory, toDirectory: fs.directory });
  written = rec;
}

/** Queues a copy; writes never overlap. */
function flush(): Promise<void> {
  clearTimeout(timer);
  timer = undefined;
  queue = queue.then(writeOnce).catch((e) => console.warn('Glasslight mirror', e));
  return queue;
}

const later = () => {
  clearTimeout(timer);
  timer = setTimeout(() => void flush(), 1500);
};

/** Resolves to true when the page is reloading to put a copy back. */
export async function startSaveMirror(): Promise<boolean> {
  // a temporary file left by a write that was cut off is a whole record too
  const best = newest([usable(await readFile(FILE)), usable(await readFile(PREVIOUS)), usable(await readFile(TEMP))]);
  const e = gl27E();
  // fresh means no progress at all by the same measure as the copy: no lumen booked, no board
  // started, no geometry medal; a new player's first attempt is progress the copy must not undo
  const game = usable(localStorage.getItem(SAVE35));
  const fresh = !game?.progress && e.tx.length === 0 && Object.keys(e.ranks).length === 0;
  // the same record is not put back again within a minute, so a record the game rejects cannot loop
  const last = (() => {
    try {
      return JSON.parse(sessionStorage.getItem(RESTORED) ?? 'null') as { revision: number; at: number } | null;
    } catch {
      return null;
    }
  })();
  const looping = !!last && best?.revision === last.revision && Date.now() - last.at < 60_000;
  const restore = (rec: Record_) => {
    // the game saves as the page closes; locked, it cannot write its state over the copy
    gl5StorageLocked = true;
    localStorage.setItem(SAVE35, rec.raw);
    sessionStorage.setItem(RESTORED, JSON.stringify({ revision: rec.revision, at: Date.now() }));
    sessionStorage.setItem(NOTICE, '1');
    location.reload();
  };
  if (best?.progress && (gl5StorageLocked || fresh) && !looping) {
    restore(best);
    return true;
  }
  written = best;
  // the copy is newer and holds more than what the game read: the player decides (T2.8)
  if (!looping && offer(best, game)) {
    void (async () => {
      await new Promise((r) => setTimeout(r, 1200));
      const yes = await gl19Dialog({
        title: T('En nyere kopi av fremgangen finnes', 'A newer copy of your progress exists'),
        text: T(
          'Kopien på telefonen er nyere enn det appen leste. Vil du bruke kopien? Velger du nei, beholdes fremgangen slik den er nå.',
          'The copy on this phone is newer than what the app read. Use the copy? If you choose no, your progress stays as it is now.',
        ),
      });
      if (yes) restore(best!);
    })();
  }
  if (sessionStorage.getItem(NOTICE)) {
    sessionStorage.removeItem(NOTICE);
    // after the start screens have settled, so nothing closes it at once
    void new Promise((r) => setTimeout(r, 1200)).then(() =>
      gl19Dialog({
        title: T('Fremgangen er hentet tilbake', 'Your progress is back'),
        text: T('Lagringen i appen kunne ikke leses, så fremgangen ble hentet fra sikkerhetskopien på telefonen.', 'The app storage could not be read, so your progress was restored from the copy on this phone.'),
        info: true,
      }),
    );
  }
  // every save the game commits is copied a moment later, and at once when the app goes away
  const w = window as unknown as { write35: () => boolean };
  const write = w.write35;
  w.write35 = function (this: unknown) {
    const ok = write.call(this);
    if (ok) later();
    return ok;
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flush();
  });
  later();
  return false;
}
