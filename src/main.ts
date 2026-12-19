// Module entry. It runs after every legacy classic script (module scripts are deferred),
// so the legacy game is fully booted when this code starts.
//
// New code lives in typed modules under src/ and is wired in here. The first module is the
// economy engine. Here we only check that the legacy game reads the same economy as the engine.

import { config } from './economy/engine';

declare global {
  interface Window {
    GLEconomy?: { version?: string };
    GLBuild?: { version: string; economy: string };
  }
}

window.GLBuild = { version: __APP_VERSION__, economy: config.version };
if (window.GLEconomy?.version !== config.version) {
  console.error('Glasslight: legacy economy ' + window.GLEconomy?.version + ' differs from engine ' + config.version);
}
