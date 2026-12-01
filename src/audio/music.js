// Background music: a slow, generated ambient pad with sparse bell notes.
// WebAudio only (no audio files, no network). The caller owns the AudioContext.

export const MUSIC_VOLUME = 0.32;
const CHORDS = [
  [48, 55, 64, 71], // Cmaj7
  [45, 52, 60, 67], // Am7
  [41, 48, 57, 64], // Fmaj7
  [43, 50, 59, 64], // G6
];
const PENTATONIC = [72, 74, 76, 79, 81, 84, 86, 88];
const BAR_SECONDS = 8;
const LOOKAHEAD = 1.5;
const midiToHz = n => 440 * Math.pow(2, (n - 69) / 12);

/** Bell notes that belong to the given chord (same pitch class). */
export function notesForChord(chord) {
  return PENTATONIC.filter(p => chord.some(c => (p - c) % 12 === 0));
}

/**
 * @param {() => AudioContext | null} getContext
 * @param {{random?: () => number, setInterval?: typeof setInterval, clearInterval?: typeof clearInterval, setTimeout?: typeof setTimeout}} [opts]
 */
export function createMusic(getContext, opts = {}) {
  const random = opts.random || Math.random;
  const every = opts.setInterval || setInterval.bind(globalThis);
  const stopEvery = opts.clearInterval || clearInterval.bind(globalThis);
  const later = opts.setTimeout || setTimeout.bind(globalThis);
  let m = null, layers = 0;

  function reverbBuffer(ac) {
    const len = Math.floor(ac.sampleRate * 3.5);
    const buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    return buf;
  }

  function start() {
    const ac = getContext();
    if (!ac || m) return false;
    const s = { ac };
    s.out = ac.createGain();
    s.out.gain.value = 0;
    s.out.connect(ac.destination);

    s.rev = ac.createConvolver();
    s.rev.buffer = reverbBuffer(ac);
    const wet = ac.createGain();
    wet.gain.value = 0.6;
    s.rev.connect(wet);
    wet.connect(s.out);

    s.dry = ac.createGain();
    s.dry.gain.value = 0.45;
    s.dry.connect(s.out);

    s.lp = ac.createBiquadFilter();
    s.lp.type = 'lowpass';
    s.lp.frequency.value = 850;
    s.lp.Q.value = 0.3;
    s.lp.connect(s.dry);
    s.lp.connect(s.rev);

    // A very slow sweep on the filter keeps the pad breathing.
    s.lfo = ac.createOscillator();
    const depth = ac.createGain();
    s.lfo.frequency.value = 0.045;
    depth.gain.value = 320;
    s.lfo.connect(depth);
    depth.connect(s.lp.frequency);
    s.lfo.start();

    s.out.gain.linearRampToValueAtTime(MUSIC_VOLUME, ac.currentTime + 5);
    s.next = ac.currentTime + 0.1;
    s.bar = 0;
    s.noteAt = ac.currentTime + 3;
    s.shimmerAt = ac.currentTime + 2;
    s.counterAt = ac.currentTime + 4;
    m = s;
    s.timer = every(schedule, 300);
    schedule();
    return true;
  }

  function pad(t, notes, dur) {
    const { ac } = m;
    for (const n of notes) {
      for (const detune of [-7, 7]) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'triangle';
        o.frequency.value = midiToHz(n);
        o.detune.value = detune;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.045, t + dur * 0.4);
        g.gain.linearRampToValueAtTime(0, t + dur + 1.8);
        o.connect(g);
        g.connect(m.lp);
        o.start(t);
        o.stop(t + dur + 2);
      }
    }
  }

  function bell(t, n, vol) {
    const { ac } = m;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine';
    o.frequency.value = midiToHz(n);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(1e-4, t + 3.8);
    o.connect(g);
    g.connect(m.dry);
    g.connect(m.rev);
    o.start(t);
    o.stop(t + 3.9);
  }

  function schedule() {
    if (!m || m.ac.state !== 'running') return;
    const now = m.ac.currentTime;
    while (m.next < now + LOOKAHEAD) {
      pad(m.next, CHORDS[m.bar % 4], BAR_SECONDS);
      m.next += BAR_SECONDS;
      m.bar++;
    }
    // Extra voices as the harbour comes alive: a high shimmer, then a counter-melody.
    while (layers >= 1 && m.shimmerAt < now + LOOKAHEAD) {
      shimmer(m.shimmerAt, CHORDS[(m.bar + 3) % 4][3] + 12, BAR_SECONDS);
      m.shimmerAt += BAR_SECONDS;
    }
    while (layers >= 2 && m.counterAt < now + LOOKAHEAD) {
      const pool = notesForChord(CHORDS[(m.bar + 3) % 4]).map(n => n - 12);
      bell(m.counterAt, pool[Math.floor(random() * pool.length)] || 60, 0.035);
      m.counterAt += 2;
    }
    while (m.noteAt < now + LOOKAHEAD) {
      if (random() < 0.7) {
        const pool = notesForChord(CHORDS[(m.bar + 3) % 4]);
        bell(m.noteAt, pool[Math.floor(random() * pool.length)] || 72, 0.03 + random() * 0.02);
      }
      m.noteAt += 1.3 + random() * 2.6;
    }
  }

  function shimmer(t, n, dur) {
    const {ac} = m, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine';
    o.frequency.value = midiToHz(n);
    o.detune.value = 4;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.018, t + dur * 0.5);
    g.gain.linearRampToValueAtTime(0, t + dur + 1);
    o.connect(g);
    g.connect(m.rev);
    o.start(t);
    o.stop(t + dur + 1.2);
  }

  /** 0 = pad and bells, 1 = adds a high shimmer, 2 = adds a counter-melody. */
  function setLayers(n) {
    const prev = layers;
    layers = Math.max(0, Math.min(2, n | 0));
    if (m && layers > prev) { m.shimmerAt = Math.max(m.shimmerAt, m.ac.currentTime + 0.5); m.counterAt = Math.max(m.counterAt, m.ac.currentTime + 1); }
  }

  function stop() {
    if (!m) return;
    const s = m;
    m = null;
    stopEvery(s.timer);
    const t = s.ac.currentTime;
    s.out.gain.cancelScheduledValues(t);
    s.out.gain.setValueAtTime(s.out.gain.value, t);
    s.out.gain.linearRampToValueAtTime(0, t + 0.8);
    later(() => {
      try { s.lfo.stop(); s.out.disconnect(); } catch { /* already gone */ }
    }, 1000);
  }

  /** Dip the music briefly so a celebration can be heard. */
  function duck() {
    if (!m) return;
    const g = m.out.gain, t = m.ac.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(MUSIC_VOLUME * 0.3, t + 0.3);
    g.linearRampToValueAtTime(MUSIC_VOLUME, t + 5);
  }

  return { start, stop, duck, setLayers, layers: () => layers, isPlaying: () => !!m };
}
