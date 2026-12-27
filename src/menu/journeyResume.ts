// "Fortsett reisen" continues the board the player left last.
//
// A geometry board (Rosett, Bikube, Möbius, Torus) left unfinished is remembered in its own store
// (Glasslight.Geo36, resume37) and the home screen preferred it until the player solved another
// board, even after they had since opened a board in another family. Opening any other board now
// forgets the unfinished geometry board as the place to continue; its saved lights stay.

declare function gl27Enter(k: string, mode?: string, day?: string | null): unknown;
declare const save35: { geo36?: { resume37?: number | null } } | undefined;

export const GEO_STORE = 'Glasslight.Geo36';

/** Drops the geometry board as the place to continue. True if there was one. */
export function forgetGeoResume(store: Pick<Storage, 'getItem' | 'setItem'> = localStorage): boolean {
  try {
    const book = JSON.parse(store.getItem(GEO_STORE) ?? 'null') as { resume37?: number | null } | null;
    if (!book || book.resume37 == null) return false;
    book.resume37 = null;
    store.setItem(GEO_STORE, JSON.stringify(book));
    return true;
  } catch {
    return false;
  }
}

export function startJourneyResume(): void {
  const w = window as unknown as { gl27Enter?: typeof gl27Enter };
  const enter = w.gl27Enter;
  if (typeof enter !== 'function') return;
  w.gl27Enter = function (this: unknown, ...a: Parameters<typeof gl27Enter>) {
    forgetGeoResume();
    // the main save holds the book too (src/save/geoBook.ts); opening the board writes it
    try {
      if (save35?.geo36 && save35.geo36.resume37 != null) save35.geo36.resume37 = null;
    } catch {
      /* no save yet */
    }
    return enter.apply(this, a);
  };
}
