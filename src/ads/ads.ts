// Ads (B8, format B): optional rewarded ads for lumen and hints, and a limited ad between boards.
// AdMob with Google's consent form (UMP). The legacy game decides when an ad may be offered
// (G13.canAd, with the rules from the economy config); this module shows it.
//
// Fixed rules: no request before consent is settled, the game never waits for an ad that is not
// loaded, nothing is shown while a board is being solved, and a reward is paid only when AdMob
// reports it earned. Offline, the ad buttons simply do not appear.

import { Capacitor } from '@capacitor/core';
import identity from '../../app.config.json';
import { config } from '../economy/engine';

export type Kind = 'double' | 'hint' | 'master' | 'inter';

export interface AdRules {
  enabled: boolean;
  first: number;
  gap: number;
  boards: number;
  double: number;
  hint: number;
  master: boolean;
}

interface AdsConfig {
  interstitial: { enabled: boolean; firstAfterSeconds: number; minSeconds: number; minBoards: number };
  rewarded: { doublePerDay: number; hintPerDay: number; masterLives: boolean };
}

export function rules(c: AdsConfig = (config as unknown as { ads: AdsConfig }).ads): AdRules {
  return {
    enabled: !!c.interstitial.enabled,
    first: c.interstitial.firstAfterSeconds,
    gap: c.interstitial.minSeconds,
    boards: c.interstitial.minBoards,
    double: c.rewarded.doublePerDay,
    hint: c.rewarded.hintPerDay,
    master: !!c.rewarded.masterLives,
  };
}

/** What the game needs from an ad provider. AdMob on the phone, a fake in browser tests. */
export interface Provider {
  start(): Promise<boolean>;
  load(kind: 'reward' | 'inter'): Promise<boolean>;
  /** Resolves true only when the ad finished (interstitial) or the reward was earned. */
  show(kind: 'reward' | 'inter'): Promise<boolean>;
  privacyOptions(): Promise<boolean>;
  hasPrivacyOptions(): boolean;
  /** Whether ads may still be requested under the player's current choice. */
  consent(): Promise<boolean>;
}

/** Ads as the game uses them. One show at a time; a reward is reported once per show. */
export function ads(p: Provider, r: AdRules) {
  let started = false;
  let showing = false;
  // after a finished ad the game checks once more before it pays (G13.completeAd); that check
  // sees the ad that was just shown, until the current task ends
  let shown: Kind | null = null;
  const ready = { reward: false, inter: false };
  const slot = (k: Kind) => (k === 'inter' ? 'inter' : 'reward') as 'reward' | 'inter';
  const load = (s: 'reward' | 'inter') =>
    p
      .load(s)
      .then((ok) => (ready[s] = ok))
      .catch(() => (ready[s] = false));
  return {
    rules: r,
    async start() {
      started = await p.start().catch(() => false);
      if (started) await Promise.all([load('reward'), r.enabled ? load('inter') : Promise.resolve(false)]);
      return started;
    },
    available(k: Kind) {
      if (shown === k) return true;
      if (!started || showing) return false;
      if (k === 'inter' && !r.enabled) return false;
      if (k === 'master' && !r.master) return false;
      return ready[slot(k)];
    },
    async show(k: Kind): Promise<boolean> {
      const s = slot(k);
      if (!this.available(k)) return false;
      showing = true;
      ready[s] = false;
      let ok = false;
      try {
        ok = await p.show(s);
      } catch {
        ok = false;
      } finally {
        showing = false;
        void load(s);
      }
      if (ok) {
        shown = k;
        setTimeout(() => (shown = null), 0);
      }
      return ok;
    },
    /** The player's changed choice applies at once: no ad is offered again without consent. */
    async privacyOptions() {
      await p.privacyOptions().catch(() => false);
      const allowed = await p.consent().catch(() => false);
      if (!allowed) {
        started = false;
        ready.reward = ready.inter = false;
      } else if (!started) {
        await this.start();
      }
      return allowed;
    },
    hasPrivacyOptions: () => started && p.hasPrivacyOptions(),
  };
}

async function admob(): Promise<Provider> {
  const { AdMob, AdmobConsentStatus } = await import('@capacitor-community/admob');
  const id = identity.admob;
  let privacy = false;
  return {
    async start() {
      // Consent first (UMP), before the Mobile Ads SDK is started, so it cannot load anything
      // ahead of the player's choice. The adult audience (B9) means no under-age tag.
      let info = await AdMob.requestConsentInfo();
      if (info.status === AdmobConsentStatus.REQUIRED && info.isConsentFormAvailable) info = await AdMob.showConsentForm();
      privacy = String(info.privacyOptionsRequirementStatus) === 'REQUIRED';
      if (!info.canRequestAds) return false;
      await AdMob.initialize({ initializeForTesting: id.testing });
      return true;
    },
    async consent() {
      const info = await AdMob.requestConsentInfo();
      privacy = String(info.privacyOptionsRequirementStatus) === 'REQUIRED';
      return info.canRequestAds;
    },
    async load(kind) {
      const adId = kind === 'reward' ? id.rewarded : id.interstitial;
      if (kind === 'reward') await AdMob.prepareRewardVideoAd({ adId, isTesting: id.testing });
      else await AdMob.prepareInterstitial({ adId, isTesting: id.testing });
      return true;
    },
    async show(kind) {
      if (kind === 'reward') {
        await AdMob.showRewardVideoAd(); // rejects when closed before the reward
        return true;
      }
      await AdMob.showInterstitial();
      return true;
    },
    async privacyOptions() {
      await AdMob.showPrivacyOptionsForm();
      return true;
    },
    hasPrivacyOptions: () => privacy,
  };
}

export async function startAds(): Promise<void> {
  const w = window as unknown as { __GL_FAKE_ADS__?: Provider; GLAds?: ReturnType<typeof ads> };
  const fake = w.__GL_FAKE_ADS__;
  if (!fake && !Capacitor.isNativePlatform()) return;
  const a = ads(fake ?? (await admob()), rules());
  w.GLAds = a;
  await a.start();
}

// Legacy globals.
declare function gl27E(): { ranks: Record<string, number> };
declare function gl27Button(text: string, fn: () => void, disabled?: boolean, primary?: boolean): HTMLButtonElement;
declare const GL34: { language: string };

/** Boards solved before the consent form and the first ad request: the intro stays free of both. */
export const AFTER_BOARDS = 3;

/**
 * Starts ads once the player has solved AFTER_BOARDS boards, so a new player meets the game, not
 * a consent form. Checked at start and after every result.
 */
export function startAdsWhenReady(): void {
  const w = window as unknown as Record<string, unknown>;
  let begun = false;
  const solved = () => {
    try {
      return Object.keys(gl27E().ranks).length;
    } catch {
      return 0;
    }
  };
  const go = () => {
    if (begun || solved() < AFTER_BOARDS) return;
    begun = true;
    void startAds().catch((e) => console.error('Glasslight ads', e));
  };
  go();
  const next = w.gl27Next;
  if (!begun && typeof next === 'function') {
    w.gl27Next = function (this: unknown, ...a: unknown[]) {
      go();
      return (next as (...x: unknown[]) => unknown).apply(this, a);
    };
  }
  // Settings: the privacy choices for ads, when the consent rules of the player's region ask for it
  const settings = w.settings35;
  if (typeof settings === 'function') {
    w.settings35 = function (this: unknown, ...a: unknown[]) {
      const r = (settings as (...x: unknown[]) => unknown).apply(this, a);
      const ads = (window as unknown as { GLAds?: ReturnType<typeof import('./ads').ads> }).GLAds;
      const c = document.getElementById('browseContent35');
      if (ads?.hasPrivacyOptions() && c && !c.querySelector('.glAdPrivacy')) {
        const en = (() => {
          try {
            return GL34.language === 'en';
          } catch {
            return false;
          }
        })();
        const b = gl27Button(en ? 'Privacy choices for ads' : 'Personvernvalg for reklame', () => void ads.privacyOptions());
        b.classList.add('glAdPrivacy');
        c.append(b);
      }
      return r;
    };
  }
}
