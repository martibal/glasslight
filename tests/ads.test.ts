import { describe, expect, it } from 'vitest';
import { ads, rules, type Provider } from '../src/ads/ads';

const provider = (o: { consent?: boolean; load?: boolean; earn?: boolean; consentAfter?: boolean } = {}) => {
  const calls: string[] = [];
  const p: Provider & { calls: string[] } = {
    calls,
    start: async () => (calls.push('start'), o.consent ?? true),
    load: async (k) => (calls.push('load:' + k), o.load ?? true),
    show: async (k) => {
      calls.push('show:' + k);
      if (o.earn === false) throw new Error('REWARDED_AD_CANCELLED');
      return true;
    },
    privacyOptions: async () => true,
    hasPrivacyOptions: () => false,
    consent: async () => o.consentAfter ?? true,
  };
  return p;
};

describe('ads (B8)', () => {
  it('take their limits from the economy config', () => {
    expect(rules()).toEqual({ enabled: true, first: 600, gap: 300, boards: 5, double: 5, hint: 5, master: false });
  });

  it('request nothing before consent', async () => {
    const p = provider({ consent: false });
    const a = ads(p, rules());
    await a.start();
    expect(p.calls).toEqual(['start']);
    expect(a.available('double')).toBe(false);
    expect(await a.show('double')).toBe(false);
  });

  it('are offered only when one is loaded, and never wait for one', async () => {
    const a = ads(provider({ load: false }), rules());
    await a.start();
    expect(a.available('hint')).toBe(false);
    expect(a.available('inter')).toBe(false);
  });

  it('pay only an earned reward', async () => {
    const a = ads(provider({ earn: false }), rules());
    await a.start();
    expect(await a.show('double')).toBe(false);
  });

  it('let the game check the shown ad once before paying, then load the next', async () => {
    const p = provider();
    const a = ads(p, rules());
    await a.start();
    expect(await a.show('double')).toBe(true);
    expect(a.available('double')).toBe(true); // the check in G13.completeAd
    await new Promise((r) => setTimeout(r, 5));
    expect(p.calls.filter((c) => c === 'load:reward').length).toBe(2);
  });

  it('show no ads between boards when switched off in the config', async () => {
    const p = provider();
    const a = ads(p, { ...rules(), enabled: false });
    await a.start();
    expect(a.available('inter')).toBe(false);
    expect(p.calls).not.toContain('load:inter');
  });

  it('stop at once when the player withdraws consent in the privacy choices', async () => {
    const a = ads(provider({ consentAfter: false }), rules());
    await a.start();
    expect(a.available('double')).toBe(true);
    expect(await a.privacyOptions()).toBe(false);
    expect(a.available('double')).toBe(false);
    expect(a.available('inter')).toBe(false);
  });

  it('give no extra lives in Mester at launch', async () => {
    const a = ads(provider(), rules());
    await a.start();
    expect(a.available('master')).toBe(false);
  });
});
