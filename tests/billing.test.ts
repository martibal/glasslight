import { describe, expect, it } from 'vitest';
import { config } from '../src/economy/engine';
import { consumable, processor, purchaseKey, recover, SELLABLE, settle, type Journal, type JournalEntry, type Ledger, type PlayPurchase } from '../src/billing/purchases';

function memoryLedger(failSave = false): Ledger & { booked: Map<string, number> } {
  const booked = new Map<string, number>();
  return {
    booked,
    has: (id) => booked.has(id),
    grant: (id, lumen) => {
      if (failSave) return false;
      booked.set(id, lumen);
      return true;
    },
  };
}

const purchase = (over: Partial<PlayPurchase> = {}): PlayPurchase => ({
  orderId: 'GPA.1234-5678',
  token: 'tok'.repeat(30),
  products: ['lumen_medium'],
  state: 'purchased',
  ...over,
});

describe('play purchases', () => {
  it('grant the lumen from the economy config', () => {
    const l = memoryLedger();
    expect(settle(l, purchase())).toBe('granted');
    expect(l.booked.get('play:' + 'tok'.repeat(30))).toBe(config.products.lumen_medium!.lumen);
  });

  it('are granted once, however often Play reports them', () => {
    const l = memoryLedger();
    settle(l, purchase());
    expect(settle(l, purchase())).toBe('already');
    expect(l.booked.size).toBe(1);
    expect(consumable('already')).toBe(true);
  });

  it('are not consumed when the save failed, so Play reports them again', () => {
    const outcome = settle(memoryLedger(true), purchase());
    expect(outcome).toBe('failed');
    expect(consumable(outcome)).toBe(false);
  });

  it('wait while the payment is pending', () => {
    const l = memoryLedger();
    expect(settle(l, purchase({ state: 'pending' }))).toBe('pending');
    expect(l.booked.size).toBe(0);
  });

  it('ignore products the game does not sell', () => {
    expect(settle(memoryLedger(), purchase({ products: ['all_in_one'] }))).toBe('unknown');
    expect(settle(memoryLedger(), purchase({ products: ['lumen_small', 'lumen_large'] }))).toBe('unknown');
  });

  it('are keyed by the full purchase token (T6.2)', () => {
    expect(purchaseKey(purchase({ orderId: null }))).toBe('play:' + 'tok'.repeat(30));
  });

  it('booked under an older key are never paid again', () => {
    for (const old of ['play:GPA.1234-5678', 'play:' + 'tok'.repeat(16)]) {
      const l = memoryLedger();
      l.booked.set(old, 3000);
      expect(settle(l, purchase())).toBe('already');
      expect(l.booked.size).toBe(1);
    }
  });

  it('remove ads is booked as an entitlement without lumen', () => {
    const l = memoryLedger();
    expect(settle(l, purchase({ products: ['remove_ads'] }))).toBe('granted');
    expect(l.booked.get('play:' + 'tok'.repeat(30))).toBe(0);
  });

  it('sell only products that exist in the economy', () => {
    for (const sku of SELLABLE) expect(config.products[sku]?.lumen).toBeGreaterThan(0);
  });

});

function memoryJournal(failWrite = false): Journal & { list(): Promise<JournalEntry[]>; entries: JournalEntry[] } {
  const entries: JournalEntry[] = [];
  return { entries, list: async () => entries, add: async (j) => (failWrite ? false : (entries.push(j), true)) };
}
const fakePlay = (failConsume = false) => {
  const calls: string[] = [];
  return {
    calls,
    consume: async ({ token }: { token: string }) => {
      calls.push('consume:' + token.slice(0, 3));
      if (failConsume) throw new Error('offline');
    },
    acknowledge: async ({ token }: { token: string }) => void calls.push('ack:' + token.slice(0, 3)),
  };
};

describe('the purchase queue (T6.1, T6.3, T6.4)', () => {
  it('books, writes the journal, then consumes', async () => {
    const l = memoryLedger(), j = memoryJournal(), play = fakePlay(), seen: string[] = [];
    const run = processor(l, j, play, (_k, s) => seen.push(s));
    expect(await run([purchase()])).toBe(config.products.lumen_medium!.lumen);
    expect(j.entries.map((e) => e.key)).toEqual(['play:' + 'tok'.repeat(30)]);
    expect(play.calls).toEqual(['consume:tok']);
    expect(seen).toEqual(['credited', 'finishing', 'done']);
  });

  it('does not tell Play when the journal could not be written', async () => {
    const play = fakePlay(), seen: string[] = [];
    await processor(memoryLedger(), memoryJournal(true), play, (_k, s) => seen.push(s))([purchase()]);
    expect(play.calls).toEqual([]);
    expect(seen.at(-1)).toBe('retry');
  });

  it('the same purchase reported twice at once is paid once', async () => {
    const l = memoryLedger(), run = processor(l, memoryJournal(), fakePlay());
    const [a, b] = await Promise.all([run([purchase()]), run([purchase()])]);
    expect(a + b).toBe(config.products.lumen_medium!.lumen);
    expect(l.booked.size).toBe(1);
  });

  it('a failed consume is retried later without a second payment', async () => {
    const l = memoryLedger(), j = memoryJournal(), seen: string[] = [];
    await processor(l, j, fakePlay(true), (_k, s) => seen.push(s))([purchase()]);
    expect(seen.at(-1)).toBe('retry');
    const play = fakePlay();
    expect(await processor(l, j, play)([purchase()])).toBe(0);
    expect(play.calls).toEqual(['consume:tok']);
    expect(j.entries.length).toBe(1);
  });

  it('pending payments wait, and remove ads is acknowledged, never consumed', async () => {
    const play = fakePlay(), seen: string[] = [];
    const run = processor(memoryLedger(), memoryJournal(), play, (_k, s) => seen.push(s));
    expect(await run([purchase({ state: 'pending' })])).toBe(0);
    expect(seen).toEqual(['pending']);
    await run([purchase({ products: ['remove_ads'] })]);
    expect(play.calls).toEqual(['ack:tok']);
  });

  it('a purchase booked under an older key is journaled under that key and never paid again', async () => {
    for (const old of ['play:GPA.1234-5678', 'play:' + 'tok'.repeat(16)]) {
      const l = memoryLedger(), j = memoryJournal();
      l.booked.set(old, 3000);
      expect(await processor(l, j, fakePlay())([purchase()])).toBe(0);
      expect(j.entries.map((e) => e.key)).toEqual([old]);
      expect((await recover(l, j)).length).toBe(0);
      expect(l.booked.size).toBe(1);
    }
  });

  it('the journal books a purchase again when the save lost it, once', async () => {
    const j = memoryJournal();
    j.entries.push({ key: 'play:abc', sku: 'lumen_small', lumen: 1000, at: 1 });
    const l = memoryLedger();
    expect((await recover(l, j)).length).toBe(1);
    expect((await recover(l, j)).length).toBe(0);
    expect(l.booked.get('play:abc')).toBe(1000);
  });
});
