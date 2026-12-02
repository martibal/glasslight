// Glasslight RQ-X01 – sound and haptic cues for the seven experiment families.
// Owner: creative lead (Claude Opus). No samples: every cue is built from 0.6.0's own synthesis.
//
// The game's sound module (src/audio/sound.js) exposes `ye(freq, dur, vol, delay)` (sine plus
// soft triangle partial) and the scale `xe` (C major from C5). This module only composes those,
// so the experiment sounds like Glasslight and respects the existing sound and music toggles.
//
// Intensity rises through number of voices, harmony, register and length, not through loudness:
// every cue stays at or below the loudest existing cue (lantern lit arpeggio, 0.06).

export const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.3, 2637];

/** Level of each cue in the shared feedback hierarchy (1 action … 5 solved). Used by tests. */
export const LEVEL = {
  place: 1, remove: 1, mark: 1, rotate: 1, cut: 1, voxel: 1,
  conflict: 0,
  partial: 2,        // a constraint met: bar number, sink lit, piece closed, ring aligned, projection met
  group: 3,          // region / component / whole ring set / layer done
  face: 4,           // a whole face complete
  solved: 5,         // whole puzzle
};

/**
 * @param {{ye: Function, vibrate?: Function}} io  ye = the game's tone function; vibrate optional.
 * Every family uses the same cue names so feedback is comparable between families.
 */
export function createCues({ye, vibrate = () => {}}) {
  const X = SCALE;
  const tone = (f, d, v, t = 0) => ye(f, d, v, t);
  const chord = (idx, d, v, gap = 0, oct = 1) => idx.forEach((i, k) => tone(X[i] * oct, d, v, k * gap));
  return {
    // level 1 – one voice, short. Pitch follows the place in the puzzle (row) so long runs are not monotonous.
    place: (row = 0) => { tone(X[row % 7], 0.5, 0.05); vibrate(10); },
    remove: () => { tone(X[2] * 0.5, 0.25, 0.03); },
    mark: () => { tone(1400, 0.06, 0.02); vibrate(8); },
    rotate: (step = 0) => { tone(X[(step % 4) + 3], 0.12, 0.025); tone(X[(step % 4) + 3] * 2.76, 0.08, 0.006); vibrate(6); },   // ratchet click with a glass partial
    cut: () => { tone(X[0] * 0.5, 0.09, 0.03); tone(X[7], 0.05, 0.012); vibrate(8); },       // lead pressed into place
    voxel: (filled = true) => { tone(filled ? X[4] * 0.5 : X[1], 0.18, 0.03); vibrate(8); },
    // level 0 – conflict: low beating pair, the same sound as 0.6.0's existing conflict.
    conflict: () => { tone(98, 0.4, 0.06); tone(104, 0.4, 0.04); vibrate([20, 30, 20]); },
    // level 2 – two voices in a fourth.
    partial: () => { chord([0, 3], 0.6, 0.04, 0.05); vibrate([8, 20]); },
    // level 3 – major triad, spread.
    group: () => { chord([0, 2, 4], 0.9, 0.045, 0.06); vibrate([10, 25, 18]); },
    // level 4 – triad over two octaves (more voices, wider register), same loudness.
    face: () => { chord([0, 2, 4], 1.1, 0.045, 0.07); chord([0, 4], 1.1, 0.03, 0.07, 2); vibrate([15, 30, 25]); },
    // level 5 – the existing lantern-lit arpeggio shape (7 notes, 0.06).
    solved: () => { [0, 2, 4, 7, 9, 11, 12].forEach((i, k) => tone(X[i], 1.4, 0.06, k * 0.09)); vibrate([30, 60, 40, 60, 80]); },
  };
}
