// Play Billing in the Android app: the store shows the lumen packs and "remove ads" with Play's
// own prices, a purchase runs through Google Play, and the result is booked in the save.
// In a browser this module does nothing, and the game behaves as before.

import { App } from '@capacitor/app';
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import {
  ENTITLEMENTS,
  isEntitlement,
  lumenFor,
  processor,
  purchaseKey,
  recover,
  SELLABLE,
  type Journal,
  type JournalEntry,
  type Ledger,
  type PlayPurchase,
  type State,
} from './purchases';

interface Product {
  id: string;
  title: string;
  price: string;
}

interface BillingPlugin {
  products(o: { ids: string[] }): Promise<{ products: Product[] }>;
  buy(o: { id: string }): Promise<{ purchases: PlayPurchase[] }>;
  owned(): Promise<{ purchases: PlayPurchase[] }>;
  consume(o: { token: string }): Promise<void>;
  acknowledge(o: { token: string }): Promise<void>;
  addListener(event: 'purchases', fn: (e: { purchases: PlayPurchase[] }) => void): Promise<PluginListenerHandle>;
}

// Legacy globals (top-level bindings of the classic scripts).
declare const G13: { book(e: unknown, id: string, amount: number, kind: string, detail: string): boolean };
declare const GLP36Purchase: { run(e: unknown, mutate: () => boolean, commit: () => boolean): string };
declare const GL34: { language: string };
declare function gl27E(): { tx: { id: string }[]; balance: number; entitlements: Record<string, boolean> };
declare function write35(): boolean;
declare function gl27Card(c: HTMLElement, title: string, text: string): HTMLElement;
declare function gl27Button(text: string, fn: () => void, disabled?: boolean, primary?: boolean): HTMLButtonElement;
declare function gl27Two(b: HTMLButtonElement, key: string, fn: () => void): void;
declare function gl19Dialog(o: { title: string; text: string; info?: boolean }): Promise<unknown>;
declare function gl12Wallet(): void;

// Browser tests put a fake Play in window.__GL_FAKE_BILLING__ before the page loads.
const fake = (window as unknown as { __GL_FAKE_BILLING__?: BillingPlugin }).__GL_FAKE_BILLING__;
const Billing: BillingPlugin = fake ?? registerPlugin<BillingPlugin>('GlasslightBilling');

const en = () => {
  try {
    return GL34.language === 'en';
  } catch {
    return false;
  }
};
const T = (nb: string, enText: string) => (en() ? enText : nb);

const ledger: Ledger = {
  has: (id) => gl27E().tx.some((t) => t.id === id),
  grant: (id, lumen, sku) => {
    const e = gl27E();
    return (
      GLP36Purchase.run(
        e,
        () => {
          if (!G13.book(e, id, lumen, 'play_purchase', sku)) return false;
          if (isEntitlement(sku)) e.entitlements[sku] = true;
          return true;
        },
        write35,
      ) === 'committed'
    );
  },
};

// The journal: a file in the app's own storage on the phone, in localStorage in a browser test.
const JOURNAL = 'billing/journal.json';
const JOURNAL_NEXT = 'billing/journal.next.json';
const JOURNAL_KEY = 'Glasslight.PlayJournal';
const parse = (raw: string | null): JournalEntry[] => {
  try {
    const v = JSON.parse(raw ?? '[]') as unknown;
    return Array.isArray(v) ? (v as JournalEntry[]).filter((j) => j && typeof j.key === 'string') : [];
  } catch {
    return [];
  }
};
let entries: JournalEntry[] | null = null;
const native = Capacitor.isNativePlatform() && !fake;
const journal: Journal = {
  async list() {
    if (entries) return entries;
    if (!native) return (entries = parse(localStorage.getItem(JOURNAL_KEY)));
    const read = (path: string) =>
      Filesystem.readFile({ path, directory: Directory.Data, encoding: Encoding.UTF8 })
        .then((r) => String(r.data))
        .catch(() => null);
    const a = parse(await read(JOURNAL)), b = parse(await read(JOURNAL_NEXT));
    return (entries = [...a, ...b.filter((x) => !a.some((y) => y.key === x.key))]);
  },
  async add(entry) {
    const list = [...(await journal.list()), entry];
    const raw = JSON.stringify(list);
    try {
      if (!native) localStorage.setItem(JOURNAL_KEY, raw);
      else {
        await Filesystem.writeFile({ path: JOURNAL_NEXT, data: raw, directory: Directory.Data, encoding: Encoding.UTF8, recursive: true });
        await Filesystem.deleteFile({ path: JOURNAL, directory: Directory.Data }).catch(() => undefined);
        await Filesystem.rename({ from: JOURNAL_NEXT, to: JOURNAL, directory: Directory.Data, toDirectory: Directory.Data });
      }
      entries = list;
      return true;
    } catch {
      return false;
    }
  },
};

const states = new Map<string, State>();
const handle = processor(ledger, journal, Billing, (k, s) => states.set(k, s));

function walletChanged(): void {
  try {
    gl12Wallet();
  } catch {
    /* the wallet is not on screen */
  }
}

/** Every purchase Play holds is checked again: at start and when the app comes back (T6.5). */
async function reconcile(): Promise<number> {
  const { purchases } = await Billing.owned();
  const n = await handle(purchases);
  if (n) walletChanged();
  return n;
}

let products: Product[] = [];
let storeState: 'loading' | 'ready' | 'unavailable' = 'loading';
let busy = false;

async function buy(sku: string, button: HTMLButtonElement, label: string): Promise<void> {
  if (busy) return;
  busy = true;
  button.disabled = true;
  try {
    const { purchases } = await Billing.buy({ id: sku });
    const granted = await handle(purchases);
    if (granted) walletChanged();
    if (!granted && purchases.some((p) => p.state === 'pending')) {
      void gl19Dialog({
        title: T('Betalingen venter', 'Payment pending'),
        text: T('Kjøpet kommer så snart Google Play har godkjent betalingen.', 'Your purchase arrives as soon as Google Play confirms the payment.'),
        info: true,
      });
    }
    if (isEntitlement(sku) && gl27E().entitlements[sku]) {
      void gl19Dialog({ title: T('Reklamen er fjernet', 'Ads removed'), text: T('Takk for kjøpet. Frivillig reklame mot lumen er fortsatt tilgjengelig.', 'Thank you. Optional ads for lumen are still available.'), info: true });
    }
  } catch (err) {
    const code = (err as { message?: string })?.message;
    if (code === 'already_owned') {
      await reconcile().catch(() => 0);
    } else if (code !== 'cancelled') {
      const known = code === 'offline' || code === 'unavailable' || code === 'item_unavailable' || code === 'busy';
      void gl19Dialog({
        title: known ? T('Kjøpet ble ikke fullført', 'The purchase did not go through') : T('Kontrollerer kjøpet', 'Checking the purchase'),
        text: known
          ? T('Google Play er ikke tilgjengelig akkurat nå. Ingenting er trukket. Prøv igjen om litt.', 'Google Play is not reachable right now. Nothing was charged. Try again in a moment.')
          : T(
              'Vi vet ikke ennå om kjøpet gikk gjennom. Hvis Google Play har trukket betalingen, kommer kjøpet automatisk når appen får kontakt med Play.',
              'We do not know yet whether the purchase went through. If Google Play has taken the payment, the purchase arrives by itself once the app reaches Play.',
            ),
        info: true,
      });
      if (!known) void reconcile().catch(() => 0);
    }
  } finally {
    busy = false;
    if (button.isConnected) {
      button.disabled = false;
      button.textContent = label;
    }
  }
}

/** Adds the Play products to the store screen, right below the wallet. */
function addToStore(): void {
  const c = document.getElementById('browseContent35');
  if (!c || c.querySelector('.glPlayPacks')) return;
  const box = document.createElement('div');
  box.className = 'glPlayPacks';
  if (storeState !== 'ready' || !products.length) {
    // T6.8: the player sees that the store is not there, instead of nothing
    gl27Card(
      box,
      storeState === 'loading' ? T('Henter butikken', 'Loading the store') : T('Butikken er ikke tilgjengelig', 'The store is not available'),
      storeState === 'loading'
        ? T('Prisene hentes fra Google Play.', 'Prices are fetched from Google Play.')
        : T('Google Play svarer ikke akkurat nå. Spillet fungerer som vanlig, og du kan prøve igjen senere.', 'Google Play is not answering right now. The game works as usual, and you can try again later.'),
    );
    c.prepend(box);
    return;
  }
  for (const sku of SELLABLE) {
    const p = products.find((x) => x.id === sku);
    if (!p) continue;
    const lumen = lumenFor(sku) ?? 0;
    const amount = lumen.toLocaleString(en() ? 'en' : 'nb') + ' lumen';
    // The amount comes from the economy config, never from older store texts.
    const card = gl27Card(box, amount, T('Engangskjøp i Google Play', 'One-time purchase through Google Play'));
    const b = gl27Button(p.price, () => gl27Two(b, 'play:' + sku, () => void buy(sku, b, p.price)));
    card.append(b);
  }
  for (const sku of ENTITLEMENTS) {
    const p = products.find((x) => x.id === sku);
    if (!p) continue;
    const owned = !!gl27E().entitlements[sku] || !!gl27E().entitlements.all_in_one;
    const card = gl27Card(
      box,
      T('Fjern reklame', 'Remove ads'),
      owned ? T('Kjøpt. Ingen reklame mellom brett.', 'Purchased. No ads between boards.') : T('Fjerner all reklame mellom brett for alltid. Frivillig reklame mot lumen er fortsatt tilgjengelig.', 'Removes all ads between boards for good. Optional ads for lumen stay available.'),
    );
    if (!owned) {
      const b = gl27Button(p.price, () => gl27Two(b, 'play:' + sku, () => void buy(sku, b, p.price)));
      card.append(b);
    }
  }
  c.prepend(box);
}

export async function startPlayBilling(): Promise<void> {
  if (!Capacitor.isNativePlatform() && !fake) return;
  const w = window as unknown as { gl27Store?: (...a: unknown[]) => unknown; GLPlayBilling?: object };
  // Purchases completed outside a buy() call (pending payments, purchases made while offline).
  await Billing.addListener('purchases', (e) => void handle(e.purchases).then((n) => n && walletChanged()));
  const original = w.gl27Store;
  if (typeof original === 'function') {
    w.gl27Store = function (this: unknown, ...a: unknown[]) {
      const r = original.apply(this, a);
      addToStore();
      return r;
    };
  }
  w.GLPlayBilling = {
    products: () => products,
    refresh: () => reconcile(),
    state: (token: string) => states.get('play:' + token),
    journal: () => journal.list(),
  };
  // the save may have lost a purchase the journal still holds
  const back = await recover(ledger, journal).catch(() => []);
  if (back.some((j) => j.lumen > 0)) walletChanged();
  try {
    await reconcile();
  } catch {
    /* no Play right now: checked again when the app comes back */
  }
  try {
    products = (await Billing.products({ ids: [...SELLABLE, ...ENTITLEMENTS] })).products;
    storeState = 'ready';
  } catch {
    products = [];
    storeState = 'unavailable';
  }
  if (native) {
    await App.addListener('resume', () => {
      void reconcile().catch(() => 0);
      if (storeState !== 'ready')
        void Billing.products({ ids: [...SELLABLE, ...ENTITLEMENTS] })
          .then((r) => {
            products = r.products;
            storeState = 'ready';
          })
          .catch(() => undefined);
    });
  }
}
