// The phone's own haptic effects (GlasslightHapticsPlugin.java). In a browser nothing happens.
import { Capacitor, registerPlugin } from '@capacitor/core';

export type HapticKind = 'tick' | 'click' | 'heavy' | 'double' | 'shot' | 'wave';
interface HapticsPlugin {
  play(o: { kind: HapticKind; ms?: number; amp?: number; timings?: number[]; amps?: number[]; usage?: 'touch' | 'media' | 'none' }): Promise<{ ok: boolean; amplitude: boolean }>;
}
const Haptics = registerPlugin<HapticsPlugin>('GlasslightHaptics');

export function startHaptics(): void {
  const native = Capacitor.isNativePlatform();
  (window as unknown as { GLHaptics?: object }).GLHaptics = {
    native,
    play: (o: Parameters<HapticsPlugin['play']>[0]) => (native ? Haptics.play(o) : Promise.resolve({ ok: false, amplitude: false })),
  };
}
