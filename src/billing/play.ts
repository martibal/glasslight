// Play Billing in the Android app: the store shows the lumen packs with Play's own prices,
// a purchase runs through Google Play, and the lumen is booked in the save.
// In a browser this module does nothing, and the game behaves as before.

import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { consumable, lumenFor, SELLABLE, settle, type Ledger, type PlayPurchase } from './purchases';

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
  addListener(event: 'purchases', fn: (e: { purchases: PlayPurchase[] }) => void): Promise<PluginListenerHandle>;
}

// Legacy globals (top-level bindings of the classic scripts).
declare const G13: { book(e: unknown, id: string, amount: number, kind: string, detail: string): boolean };
declare const GLP36Purchase: { run(e: unknown, mutate: () => boolean, commit: () => boolean): string };
declare const GL34: { language: string; t(key: string, o?: object): string };
declare function gl27E(): { tx: { id: string }[]; balance: number };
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
    return GLP36Purchase.run(e, () => G13.book(e, id, lumen, 'play_purchase', sku), write35) === 'committed';
  },
};

let products: Product[] = [];
let busy = false;

async function handle(list: PlayPurchase[]): Promise<number> {
  let granted = 0;
  for (const p of list) {
    const outcome = settle(ledger, p);
    if (outcome === 'granted') granted += lumenFor(p.products[0]!) ?? 0;
    if (consumable(outcome)) {
      try {
        await Billing.consume({ token: p.token });
      } catch {
        // Consumed on the next start instead. The purchase is booked, so nothing is lost.
      }
    }
  }
  if (granted) {
    try {
      gl12Wallet();
    } catch {
      /* the wallet is not on screen */
    }
  }
  return granted;
}

async function buy(sku: string, button: HTMLButtonElement, label: string): Promise<void> {
  if (busy) return;
  busy = true;
  button.disabled = true;
  try {
    const { purchases } = await Billing.buy({ id: sku });
    const granted = await handle(purchases);
    if (!granted && purchases.some((p) => p.state === 'pending')) {
      void gl19Dialog({
        title: T('Betalingen venter', 'Payment pending'),
        text: T('Lumen kommer så snart Google Play har godkjent betalingen.', 'Your lumen arrive as soon as Google Play confirms the payment.'),
        info: true,
      });
    }
  } catch (err) {
    const code = (err as { message?: string })?.message;
    if (code !== 'cancelled') {
      void gl19Dialog({
        title: T('Kjøpet ble ikke fullført', 'The purchase did not go through'),
        text:
          code === 'offline'
            ? T('Google Play er ikke tilgjengelig akkurat nå. Prøv igjen om litt.', 'Google Play is not reachable right now. Try again in a moment.')
            : T('Ingenting er trukket. Prøv igjen senere.', 'Nothing was charged. Try again later.'),
        info: true,
      });
    }
  } finally {
    busy = false;
    if (button.isConnected) {
      button.disabled = false;
      button.textContent = label;
    }
  }
}

/** Adds the lumen packs to the store screen, right below the wallet. */
function addToStore(): void {
  const c = document.getElementById('browseContent35');
  if (!c || !products.length || c.querySelector('.glPlayPacks')) return;
  const box = document.createElement('div');
  box.className = 'glPlayPacks';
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
  c.prepend(box);
}

export async function startPlayBilling(): Promise<void> {
  if (!Capacitor.isNativePlatform() && !fake) return;
  const w = window as unknown as { gl27Store?: (...a: unknown[]) => unknown; GLPlayBilling?: object };
  // Purchases completed outside a buy() call (pending payments, purchases made while offline).
  await Billing.addListener('purchases', (e) => void handle(e.purchases));
  try {
    await handle((await Billing.owned()).purchases);
    products = (await Billing.products({ ids: [...SELLABLE] })).products;
  } catch {
    products = []; // no Play on this device: the store simply shows no packs
  }
  const original = w.gl27Store;
  if (typeof original === 'function') {
    w.gl27Store = function (this: unknown, ...a: unknown[]) {
      const r = original.apply(this, a);
      addToStore();
      return r;
    };
  }
  w.GLPlayBilling = { products: () => products, refresh: () => Billing.owned().then((r) => handle(r.purchases)) };
}
