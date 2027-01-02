// Module entry. It runs after every legacy classic script (module scripts are deferred),
// so the legacy game is fully booted when this code starts.
//
// New code lives in typed modules under src/ and is wired in here.

import './style/dailyFreeze.css';
import './style/ui.css';
import { startPlayBilling } from './billing/play';
import { startAdsWhenReady } from './ads/ads';
import { startProtoLink } from './diag/protoLink';
import { startHaptics } from './game/haptics';
import { startTactile } from './game/tactile';
import { startPower } from './diag/power';
import { startGlassWave } from './game/glassWave';
import { config } from './economy/engine';
import { startSaveMirror } from './native/saveMirror';
import { startGeoBook } from './save/geoBook';
import { startShell } from './native/shell';
import { startLumenIntro } from './onboarding/lumenIntro';
import { startReceipt } from './result/receipt';
import { startExplore } from './menu/explore';
import { startLumenBalance } from './menu/lumenBalance';
import { startJourneyResume } from './menu/journeyResume';
import { startGeoAccess } from './menu/geoAccess';
import { startPressTick } from './game/pressTick';
import { startCurved } from './game/curved';
import { startLanternInterior } from './game/lanternInterior';
import { startFrameGovernor } from './game/frameGovernor';
import { startContextLoss } from './game/contextLoss';
import { startDailyLook } from './menu/dailyLook';
import { startSoundLook } from './menu/soundLook';
import { startAppearanceLook } from './menu/appearanceLook';
import { startUnify } from './style/unify';
import { startDiagnostics } from './diag/diagnostics';
import { startPlayTime } from './diag/playtime';
import { startDayChange } from './daily/dayChange';

declare global {
  interface Window {
    GLEconomy?: { version?: string };
    GLBuild?: { version: string; economy: string; about?: { version: string; sha: string; run: string; date: string; revision: string } };
  }
}

try {
  startUnify();
} catch (e) {
  console.error('Glasslight unify', e);
}
window.GLBuild = { version: __APP_VERSION__, economy: config.version };
if (window.GLEconomy?.version !== config.version) {
  console.error('Glasslight: legacy economy ' + window.GLEconomy?.version + ' differs from engine ' + config.version);
}

void startShell().catch((e) => console.error('Glasslight shell', e));
// the progress first, then the purchases (T2.9): billing may book lumen, and must book it into
// the profile that stays, not into one the mirror is about to replace
try {
  startGeoBook();
} catch (e) {
  console.error('Glasslight geometry book', e);
}
void startSaveMirror()
  .catch((e) => {
    console.error('Glasslight save mirror', e);
    return false;
  })
  .then((reloading) => (reloading ? undefined : startPlayBilling().then(() => startAdsWhenReady())))
  .catch((e) => console.error('Glasslight billing', e));
try {
  startLumenIntro();
} catch (e) {
  console.error('Glasslight lumen intro', e);
}
startReceipt();
try {
  startExplore();
} catch (e) {
  console.error('Glasslight explore', e);
}
startPressTick();
// before the boards are built, so the plate shaders compile with the wave
startGlassWave((import.meta as unknown as { env: Record<string, string> }).env.VITE_WAVE_TEST === '1');
for (const [name, start] of [['curved boards', startCurved], ['lantern interior', startLanternInterior], ['frame governor', startFrameGovernor], ['context loss', startContextLoss], ['daily look', startDailyLook], ['sound look', startSoundLook], ['appearance look', startAppearanceLook], ['journey resume', startJourneyResume], ['geometry access', startGeoAccess], ['diagnostics', startDiagnostics], ['play time', startPlayTime], ['day change', startDayChange], ['haptics', startHaptics], ['tactile', startTactile], ['power', startPower], ['press drafts', startProtoLink]] as const) {
  try {
    start();
  } catch (e) {
    console.error('Glasslight ' + name, e);
  }
}
try {
  startLumenBalance();
} catch (e) {
  console.error('Glasslight lumen balance', e);
}
