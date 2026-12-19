import { describe, expect, it } from 'vitest';
import { config } from '../src/economy/engine';
import { consumable, purchaseKey, SELLABLE, settle, type Ledger, type PlayPurchase } from '../src/billing/purchases';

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
    expect(l.booked.get('play:GPA.1234-5678')).toBe(config.products.lumen_medium!.lumen);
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
    expect(settle(memoryLedger(), purchase({ products: ['remove_ads'] }))).toBe('unknown');
    expect(settle(memoryLedger(), purchase({ products: ['lumen_small', 'lumen_large'] }))).toBe('unknown');
  });

  it('fall back to the token when Play gives no order id', () => {
    expect(purchaseKey(purchase({ orderId: null }))).toBe('play:' + 'tok'.repeat(16));
  });

  it('sell only products that exist in the economy', () => {
    for (const sku of SELLABLE) expect(config.products[sku]?.lumen).toBeGreaterThan(0);
  });
});
