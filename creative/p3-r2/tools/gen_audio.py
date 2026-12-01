"""Glasslys P3 - sound set for The Quay (mode: D dorian).

v2: everything is produced here, from mathematics alone - no recordings, no sample libraries.
Instruments: modal glass (struck crystal), the "glassbue" (an original bowed-glass-rod
instrument with a sympathetic string halo, the Quay's voice and drone), glass harmonica,
glass chimes, a small tower bell; wind and fjord. A composed theme for The Quay in D dorian.
Everything is dry-synthesised, then placed in one shared synthetic street room.
Output: 44.1 kHz OGG Vorbis (master) + MP3 (Safari) + cues.json.
"""
import os, json, math, subprocess, glob
import numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve, butter, sosfilt, resample_poly, lfilter

SR = 44100
ROOT = os.path.join(os.path.dirname(__file__), '..', 'assets')
OUT = os.path.join(ROOT, 'audio')
TMP = '/tmp/p3audio'
os.makedirs(OUT, exist_ok=True)
os.makedirs(TMP, exist_ok=True)
rng = np.random.default_rng(11)
CUES = {}

DORIAN = [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81]   # D4 .. A5, the glass notes
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
t_ = lambda dur: np.arange(int(dur * SR)) / SR


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, 'lowpass', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'highpass', fs=SR, output='sos'), x)


def room_ir(dur=2.6, predelay=0.012, bright=6000, seed=1):
    """One small wooden street room: early reflections off house fronts, then a soft snow-damped tail."""
    r = np.random.default_rng(seed)
    n = int(dur * SR)
    ir = np.zeros((n, 2))
    for k in range(14):   # early reflections, 8-70 ms
        d = int((predelay + r.random() * 0.06) * SR)
        ir[d, 0] += (0.5 - k * 0.025) * r.choice([-1, 1])
        ir[d + int(r.random() * 40), 1] += (0.5 - k * 0.025) * r.choice([-1, 1])
    tail = r.normal(size=(n, 2)) * np.exp(-t_(dur) / 0.55)[:, None]
    tail = np.stack([lp(tail[:, c], bright) for c in range(2)], 1) * 0.18
    ir += tail
    return ir / np.abs(ir).max()


IR = room_ir()


def place(dry, wet=0.28, width=0.0):
    """Mono or stereo dry -> stereo with room."""
    if dry.ndim == 1:
        pan = width
        dry = np.stack([dry * math.sqrt(0.5 - pan / 2), dry * math.sqrt(0.5 + pan / 2)], 1)
    w = np.stack([fftconvolve(dry[:, c], IR[:, c])[:len(dry) + int(1.2 * SR)] for c in range(2)], 1)
    d = np.vstack([dry, np.zeros((len(w) - len(dry), 2))])
    return d * (1 - wet) + w * wet * 0.5


def write(name, x, peak_db=-3.0, cue=None, trim=True):
    if trim:
        env = np.abs(x).max(1) if x.ndim == 2 else np.abs(x)
        last = np.nonzero(env > 10 ** (-70 / 20) * env.max())[0]
        if len(last):
            x = x[:last[-1] + int(0.05 * SR)]
    x = x / (np.abs(x).max() + 1e-9) * 10 ** (peak_db / 20)
    fade = min(len(x), int(0.01 * SR))
    x[-fade:] *= np.linspace(1, 0, fade)[:, None] if x.ndim == 2 else np.linspace(1, 0, fade)
    wav = os.path.join(TMP, name + '.wav')
    wavfile.write(wav, SR, (x * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libvorbis', '-q:a', '5', os.path.join(OUT, name + '.ogg')], check=True)
    if cue:
        CUES[name] = dict(file=f'{name}.ogg', dur=round(len(x) / SR, 2), peak_db=peak_db, **cue)
    return x


def pitch(x, ratio):
    """Resample to shift pitch by ratio (changes length, as tape would)."""
    up, down = 1000, int(round(1000 * ratio))
    return np.stack([resample_poly(x[:, c], up, down) for c in range(x.shape[1])], 1) if x.ndim == 2 else resample_poly(x, up, down)


# ---------------------------------------------------------------- glass
GLASS_MODES = [(1.0, 1.0, 3.6), (2.32, 0.38, 1.7), (4.25, 0.18, 0.8), (6.63, 0.08, 0.38), (9.38, 0.03, 0.2)]


def glass_note(midi, vel=0.7, seed=0, dur=4.5, damp=1.0):
    """Struck crystal: inharmonic wine-glass modes, each a slightly split pair (beating),
    a felt-soft strike transient, and a short ring-up on the fundamental."""
    r = np.random.default_rng(seed + midi * 7)
    t = t_(dur)
    f0 = hz(midi) * (1 + r.normal(0, 0.0007))
    L = np.zeros_like(t)
    R = np.zeros_like(t)
    for ratio, amp, dec in GLASS_MODES:
        split = (0.35 + r.random() * 0.9) * ratio
        a = amp * vel ** (1 + ratio * 0.15)       # soft hits are darker
        d = dec * damp * (1.25 - 0.5 * (midi - 62) / 20)
        env = np.exp(-t / d) * (1 - np.exp(-t / 0.0015))
        ph = r.random(2) * 6.28
        L += a * env * (np.sin(2 * math.pi * (f0 * ratio - split / 2) * t + ph[0]) + 0.8 * np.sin(2 * math.pi * (f0 * ratio + split / 2) * t + ph[1]))
        R += a * env * (0.8 * np.sin(2 * math.pi * (f0 * ratio - split / 2) * t + ph[1]) + np.sin(2 * math.pi * (f0 * ratio + split / 2) * t + ph[0]))
    n = int(0.006 * SR)
    strike = r.normal(size=n) * np.exp(-np.arange(n) / (0.0012 * SR))
    strike = bp(strike, f0 * 2.5, min(16000, f0 * 9)) * 0.35 * vel
    L[:n] += strike
    R[:n] += strike * 0.9
    return np.stack([L, R], 1) * 0.5


# ---------------------------------------------------------------- harmonica, bell
def harmonica(midi, dur, seed=0):
    """Glass harmonica: wet fingers on rotating bowls; near-sine with a friction shimmer."""
    r = np.random.default_rng(seed)
    t = t_(dur)
    f = hz(midi) * (1 + 0.0015 * np.sin(2 * math.pi * 4.4 * t))
    ph = 2 * math.pi * np.cumsum(f) / SR
    tone = np.sin(ph) + 0.12 * np.sin(2 * ph + 0.4) + 0.04 * np.sin(3.01 * ph)
    rub = 1 + 0.08 * np.sin(2 * math.pi * 2.7 * t) + 0.03 * lp(r.normal(size=len(t)), 30) * 8
    env = np.clip(t / 0.45, 0, 1) * np.clip((dur - t) / 1.2, 0, 1)
    fr = bp(r.normal(size=len(t)), hz(midi) * 1.5, hz(midi) * 4) * 0.015
    return (tone * rub + fr) * env


def bell(f_strike, dur=7, seed=0):
    """Small tower bell: hum, prime, minor tierce, quint, nominal; long decays."""
    r = np.random.default_rng(seed)
    t = t_(dur)
    parts = [(0.5, 0.6, 5.5), (1.0, 0.9, 3.2), (1.19, 0.55, 2.4), (1.5, 0.3, 1.8), (2.0, 0.7, 2.2), (2.51, 0.25, 1.2), (3.0, 0.2, 0.9), (4.07, 0.1, 0.5)]
    x = sum(a * np.exp(-t / d) * np.sin(2 * math.pi * f_strike * p * (1 + r.normal(0, 0.0005)) * t + r.random() * 6) for p, a, d in parts)
    n = int(0.01 * SR)
    x[:n] += bp(r.normal(size=n), 800, 6000) * 0.4
    return x


# ---------------------------------------------------------------- textures of the place
def wind(dur, seed=0):
    r = np.random.default_rng(seed)
    n = int(dur * SR)
    gust = lp(r.normal(size=n), 0.25, 1)
    gust = (gust - gust.min()) / (gust.max() - gust.min())
    body = bp(r.normal(size=n), 180, 900) * (0.35 + 0.65 * gust)
    whistle = bp(r.normal(size=n), 1400, 1700, 3) * np.clip(gust - 0.6, 0, 1) * 2.5
    return np.stack([body + whistle * 0.6, np.roll(body, 900) + whistle * 0.4], 1)


def water(dur, seed=0):
    """Slow fjord lapping against the quay: soft filtered bursts every 2-5 s."""
    r = np.random.default_rng(seed)
    n = int(dur * SR)
    x = np.zeros(n)
    tpos = 0.5
    while tpos < dur - 1:
        L = int((0.6 + r.random() * 0.6) * SR)
        burst = lp(r.normal(size=L), 600 + r.random() * 500) * np.sin(np.linspace(0, math.pi, L)) ** 2
        s = int(tpos * SR)
        x[s:s + L] += burst * (0.5 + r.random() * 0.5)
        tpos += 2 + r.random() * 3
    return np.stack([x, np.roll(x, 300) * 0.8], 1)


def loopify(x, xfade=2.0):
    n = int(xfade * SR)
    a, b = x[:-n], x[-n:]
    w = np.linspace(0, 1, n)[:, None]
    a[:n] = a[:n] * w + b * (1 - w)
    return a


# ---------------------------------------------------------------- build the set
# ---------------------------------------------------------------- the glassbue: an original instrument
# Wet fingers drawn along glass rods (a stick-slip excitation, so the partials are harmonic), each rod
# coupled to a thin metal plate that adds fixed formants and a faint inharmonic shimmer, and a set of
# undamped strings tuned to the mode that answer anything played near them. It is the Quay's voice:
# warm like a bowed instrument, glassy like the game, and impossible to mistake for a sample.
PLATE = [(1180, 1.0, 90), (2650, 0.7, 160), (4100, 0.5, 260), (6900, 0.25, 500)]


def comb(x, f0, fb=0.97):
    P = max(2, int(round(SR / f0)))
    a = np.zeros(P + 1); a[0] = 1; a[P] = -fb
    return lfilter([1 - fb], a, x)


def glassbue(midi, dur, vel=0.7, seed=0, breath=1.0, attack=0.5, release=0.8, vib=0.0025, fhz=None):
    r = np.random.default_rng(seed + midi * 13)
    t = t_(dur)
    f0 = fhz or hz(midi)   # drones use just intonation so the fifth does not beat
    slow = lambda hzc, amt: 1 + amt * (lp(r.normal(size=len(t)), hzc, 1) / (np.std(lp(r.normal(size=len(t)), hzc, 1)) + 1e-9))
    rate = 3.2 + 0.8 * r.random() + 0.4 * lp(r.normal(size=len(t)), 0.3, 1) / (np.std(lp(r.normal(size=len(t)), 0.3, 1)) + 1e-9)
    vph = 2 * math.pi * np.cumsum(rate) / SR
    fi = f0 * (1 + vib * np.sin(vph + r.random() * 6) * np.clip(t / 1.2, 0, 1)) * slow(6, 0.0006)
    ph = 2 * math.pi * np.cumsum(fi) / SR
    out = np.zeros_like(t)
    for k in range(1, 17):
        f = f0 * k
        if f > 14000:
            break
        g = sum(a * math.exp(-((f - c) / bw) ** 2) for c, a, bw in PLATE) * 0.8 + 0.25
        out += (g / k ** 1.25) * np.sin(k * ph + r.random() * 6) * slow(3, 0.12)
    for ratio, amp in ((2.76, 0.05), (5.40, 0.025)):   # the plate's own inharmonic ring
        out += amp * np.sin(2 * math.pi * f0 * ratio * t) * np.clip(t / 1.5, 0, 1)
    fr = bp(comb(r.normal(size=len(t)), f0, 0.96), 1200, 9000) * 0.05 * breath * vel
    env = np.clip(t / attack, 0, 1) ** 1.5 * np.clip((dur - t) / release, 0, 1)
    return (out * vel + fr) * env


def strings_halo(x, tunings=(38, 50, 57, 62, 69), g=0.996, amt=0.025):
    """Sympathetic strings: Karplus-Strong loops excited by whatever sounds near them."""
    y = np.zeros_like(x)
    for m in tunings:
        P = SR / hz(m)
        Pi = int(P)
        a = np.zeros(Pi + 2); a[0] = 1; a[Pi] = -g / 2; a[Pi + 1] = -g / 2
        y += lfilter([1], a, x * amt)
    return lp(y, 6000)


def chimes(dur=3.5, n=9, seed=0, lo=0):
    """Glass rods hanging together, touched by a gust: clustered high strikes and tiny clinks."""
    r = np.random.default_rng(seed)
    x = np.zeros((int(dur * SR), 2))
    pool = [86, 88, 89, 91, 93, 95, 96, 98]
    for i in range(n):
        at = lo + (i / n) ** 1.4 * (dur - 1.6) + r.random() * 0.12
        g = glass_note(pool[r.integers(len(pool))], 0.3 + r.random() * 0.15, seed=seed * 31 + i, dur=1.6, damp=0.45)
        s = int(at * SR)
        e = min(len(x), s + len(g))
        x[s:e] += g[:e - s] * (0.5 + r.random() * 0.5)
        c = int(0.004 * SR)
        clink = bp(r.normal(size=c), 7000, 14000) * np.exp(-np.arange(c) / 40) * 0.15
        x[s:s + c, 0] += clink[:len(x) - s]
        x[s:s + c, 1] += clink[:len(x) - s] * 0.7
    return x


# ---------------------------------------------------------------- The Quay theme (D dorian, 3/4, 66 bpm)
BEAT = 60 / 66
MELODY = [(69, 2), (74, 1), (76, 2), (77, 1), (76, 1.5), (74, .5), (72, 1), (74, 3),
          (77, 2), (79, 1), (81, 2), (79, 1), (77, 1), (76, 1), (74, 1), (76, 3),
          (69, 1), (74, 1), (76, 1), (77, 2), (76, 1), (74, 1), (72, 1), (69, 1), (74, 3)]
CHORDS = [('Dm', 38, [62, 65, 69]), ('Dm', 38, [62, 65, 69]), ('C', 36, [60, 64, 67]), ('Dm', 38, [62, 65, 69]),
          ('F', 41, [65, 69, 72]), ('G', 43, [67, 71, 74]), ('Dm', 38, [62, 65, 69]), ('Am', 45, [69, 72, 76]),
          ('Dm', 38, [62, 65, 69]), ('G', 43, [67, 71, 74]), ('C', 36, [60, 64, 67]), ('Dm', 38, [62, 65, 69])]


def mix_into(x, y, at, gain=1.0):
    s = int(at * SR)
    if y.ndim == 1:
        y = np.stack([y, y], 1)
    e = min(len(x), s + len(y))
    if e > s:
        x[s:e] += y[:e - s] * gain


def theme(bars=12, tail=5.0, layers=('melody', 'bass', 'arps', 'halo')):
    dur = bars * 3 * BEAT + tail
    x = np.zeros((int(dur * SR), 2))
    tpos = 0.0
    for m, b in MELODY:
        if tpos >= bars * 3 * BEAT - 1e-6:
            break
        if 'melody' in layers:
            h = harmonica(m, b * BEAT + 0.5, seed=int(tpos * 10))
            mix_into(x, h, tpos, 0.16)
            mix_into(x, glass_note(m + 12, 0.28, seed=int(tpos * 7), dur=2.5), tpos, 0.35)
        tpos += b * BEAT
    bass = np.zeros(len(x))
    for i, (_, root, tones) in enumerate(CHORDS[:bars]):
        at = i * 3 * BEAT
        if 'bass' in layers:
            gb = glassbue(root + 12, 3 * BEAT + 0.9, 0.55, seed=i, attack=0.35, release=0.6)
            s = int(at * SR); e = min(len(bass), s + len(gb)); bass[s:e] += gb[:e - s] * 0.28
        if 'arps' in layers:
            for k, beat in enumerate((1, 2)):
                mix_into(x, glass_note(tones[(k + i) % 3] + 12, 0.22, seed=i * 5 + k, dur=2.2), at + beat * BEAT, 0.45)
    if 'halo' in layers:
        bass = bass + strings_halo(bass)
    x[:, 0] += bass * 0.9
    x[:, 1] += np.roll(bass, 220) * 0.9
    return x


# ---------------------------------------------------------------- build the set
def main():
    for m in DORIAN:
        for rr in range(2):
            write(f'glass_{m}_rr{rr}', place(glass_note(m, 0.65, seed=rr), wet=0.25, width=(m - 70) / 30), -6,
                  cue=dict(level=1, use='light placed; note = region index in D dorian', midi=m, rr=rr, origin='gen_audio.py glass_note'))
    write('glass_remove', place(glass_note(69, 0.3, seed=5, dur=0.9, damp=0.12), wet=0.15), -14, cue=dict(level=0, use='light removed or undo', origin='glass_note'))
    c = glass_note(74, 0.45, seed=6, dur=1.4, damp=0.25) + glass_note(75, 0.4, seed=7, dur=1.4, damp=0.25)
    write('glass_conflict', place(lp(c.T, 2500).T, wet=0.2), -12, cue=dict(level=0, use='rule broken; neutral, never punishing', origin='glass_note'))
    r = np.random.default_rng(3)
    n = int(0.42 * SR)
    crack = np.zeros(n)
    for k in range(90):
        p = int((k / 90) ** 0.7 * (n - 300))
        crack[p:p + 60] += r.normal(size=60) * np.exp(-np.arange(60) / 9) * (0.4 + r.random())
    fr = hp(crack, 3500) * np.linspace(1, 0.4, n) + bp(r.normal(size=n), 6000, 12000) * 0.05 * np.sin(np.linspace(0, math.pi, n))
    write('frost_mark', place(fr, wet=0.12), -10, cue=dict(level=1, use='cell marked impossible; frost grows 280 ms', origin='noise synthesis'))
    n = int(0.3 * SR)
    write('frost_clear', place(bp(r.normal(size=n), 2500, 9000) * np.sin(np.linspace(0, math.pi, n)) ** 1.5, wet=0.1), -14, cue=dict(level=0, use='frost wiped', origin='noise synthesis'))
    # L2 region: the region's own tone answered a fifth above, quieter than a placement
    d = glass_note(74, 0.35, seed=8) + glass_note(81, 0.25, seed=9) * 0.7
    write('level2_region', place(d, wet=0.3), -15, cue=dict(level=2, use='region rule met; neutral, never a verdict', origin='glass_note'))
    # L3 face: glass triad with the glassbue swelling under it; then the pane seats
    tri = sum(glass_note(m, 0.5, seed=10 + i) * a for i, (m, a) in enumerate([(62, 1), (69, 0.8), (77, 0.6)]))
    gb = glassbue(50, 2.4, 0.5, seed=3, attack=0.25, release=1.2)
    tri[:len(gb), 0] += gb[:len(tri)] * 0.18; tri[:len(gb), 1] += gb[:len(tri)] * 0.18
    write('level3_face', place(tri, wet=0.35), -9, cue=dict(level=3, use='a face/pane complete; it seats and projects faintly', origin='glass_note + glassbue'))
    seat = glass_note(81, 0.45, seed=50, dur=1.2, damp=0.3)
    n = int(0.05 * SR)
    seat[:n] += np.stack([lp(r.normal(size=n), 1500) * np.exp(-np.arange(n) / 200)] * 2, 1) * 0.6
    write('pane_seat', place(seat, wet=0.2), -9, cue=dict(level=3, use='a pane clicks into the lantern frame', origin='glass_note + noise'))
    # L4 lantern: glass cadence A -> D with a harmonica breath and the glassbue below
    dur = 6.0
    x = np.zeros((int(dur * SR), 2))
    for i, (m, at, v) in enumerate([(69, 0.0, 0.6), (72, 0.12, 0.5), (76, 0.24, 0.5), (74, 0.62, 0.75), (78, 0.7, 0.5), (81, 0.78, 0.55), (86, 0.95, 0.35)]):
        mix_into(x, glass_note(m if m != 78 else 77, v, seed=20 + i), at)
    mix_into(x, harmonica(74, 4.5), 0.6, 0.12)
    mix_into(x, glassbue(38 + 12, 4.0, 0.5, seed=8, attack=0.6), 0.55, 0.15)
    write('level4_lantern', place(x, wet=0.38), -6, cue=dict(level=4, use='lantern solved; projection opens over 1.3 s', origin='glass_note + harmonica + glassbue'))
    # L5 world change, two sizes: a detail (first window), a house (the motif)
    x = np.zeros((int(4.5 * SR), 2))
    mix_into(x, harmonica(69, 2.2, seed=1), 0.0, 0.14); mix_into(x, harmonica(74, 2.6, seed=2), 0.6, 0.14)
    mix_into(x, glass_note(86, 0.3, seed=60, dur=2.5), 0.62, 0.5)
    write('level5_small', place(x, wet=0.45), -9, cue=dict(level=5, use='a small permanent change (one window, a star); after 300 ms quiet', origin='harmonica + glass_note'))
    mot = theme(bars=4, tail=4.0, layers=('melody', 'bass', 'halo'))
    b = bell(hz(62), 7, seed=3) * 0.3
    mix_into(mot, b, 0.0)
    mix_into(mot, chimes(3.0, 6, seed=2), 6.5, 0.5)
    write('level5_house', place(mot, wet=0.42), -4, cue=dict(level=5, use='a house wakes; preceded by 450 ms of silence; the first 4 bars of the Quay theme', origin='theme(4 bars) + bell + chimes'))
    # L6 milestone: the whole theme with every layer, the bell, and chimes at the end
    full = theme(bars=12, tail=6.0)
    mix_into(full, bell(hz(62), 8, seed=5) * 0.25, 0.0)
    mix_into(full, chimes(4.0, 12, seed=9), 12 * 3 * BEAT - 1.0, 0.6)
    write('level6_milestone', place(full, wet=0.45), -3, cue=dict(level=6, use='district milestone: the Quay theme in full (36 beats at 66 bpm)', origin='theme(12 bars) + bell + chimes'))
    write('bell_bakery', place(bell(hz(74), 6, seed=4) * 0.6, wet=0.5, width=0.4), -8, cue=dict(level=5, use='bakery bell when its house wakes', origin='bell'))
    write('chimes', place(chimes(3.5, 9, seed=4), wet=0.35), -10, cue=dict(level=5, use='glass chimes; replaces the sleigh bell', origin='chimes'))
    # paper
    n = int(0.09 * SR)
    tap = bp(r.normal(size=n), 900, 5000) * np.exp(-np.arange(n) / (0.012 * SR)) + lp(r.normal(size=n), 220) * np.exp(-np.arange(n) / (0.02 * SR)) * 2
    write('paper_tap', place(tap, wet=0.08), -12, cue=dict(level=0, use='UI tag pressed', origin='noise synthesis'))
    n = int(0.9 * SR)
    sw = bp(r.normal(size=n), 400, 3000) * np.sin(np.linspace(0, math.pi, n)) ** 2 * (1 + 0.4 * np.sin(np.linspace(0, 18, n)))
    write('paper_turn', place(sw, wet=0.15), -16, cue=dict(level=0, use='camera Discover<->Focus, panes unfolding', origin='noise synthesis'))
    # music layers (loops, 24 s = 8 bars of 3/4 at 60 bpm, so they stack in time)
    L = 24
    dr = glassbue(50, L + 3, 0.6, seed=1, attack=2.5, release=0.1, vib=0.0006) + glassbue(57, L + 3, 0.5, seed=2, attack=3.0, release=0.1, vib=0.0006, fhz=hz(50) * 1.5) * 0.8 + glassbue(38, L + 3, 0.5, seed=3, attack=3.0, release=0.1, vib=0.0004) * 0.6
    dr = dr + strings_halo(dr, amt=0.03)
    write('drone_quay_loop', loopify(place(lp(dr, 5000), wet=0.4)[:int((L + 3) * SR)], 3), -14, cue=dict(level='bed', use='music layer 1 from Q01: the glassbue drone on D and A', origin='glassbue + strings_halo'), trim=False)
    ar = np.zeros((int((L + 3) * SR), 2))
    rr = np.random.default_rng(12)
    tpos = 0.4
    while tpos < L:
        m = [62, 65, 69, 72, 76, 74, 81][rr.integers(7)] + 12 * (rr.random() < 0.3)
        mix_into(ar, glass_note(m, 0.2 + rr.random() * 0.1, seed=int(tpos * 100), dur=2.6), tpos, 0.6)
        tpos += 1.0 * (1 + rr.integers(3))
    write('arps_quay_loop', loopify(place(ar, wet=0.45), 3), -18, cue=dict(level='bed', use='music layer 2 from Q03: sparse glass in D dorian', origin='glass_note'), trim=False)
    pd = np.zeros((int((L + 3) * SR), 2))
    for i, chord in enumerate([(62, 69, 76), (60, 67, 76), (65, 69, 72), (62, 69, 77)]):
        for m in chord:
            mix_into(pd, harmonica(m, 7.0, seed=i * 3 + m), i * 6.0, 0.06)
    write('pad_quay_loop', loopify(place(pd, wet=0.5), 3), -20, cue=dict(level='bed', use='music layer 3 from Q05: glass harmonica pad', origin='harmonica'), trim=False)
    amb = wind(32, 1) * 0.6 + water(32, 2) * 0.5
    write('ambience_quay_loop', loopify(place(amb, wet=0.2)[:int(32 * SR)], 4), -18, cue=dict(level='bed', use='place ambience, always on', origin='wind + water synthesis'), trim=False)
    with open(os.path.join(OUT, 'cues.json'), 'w') as fh:
        json.dump(dict(version='p3-2', mode='D dorian', bpm_theme=66, glass_notes=DORIAN, cues=CUES), fh, indent=1)
    demo()


def dec(name):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(OUT, name + '.ogg'), '-f', 's16le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).reshape(-1, 2) / 32767.0


def demo():
    """Q01-Q06 in about 100 seconds: what a first session sounds like, compressed."""
    D = 100
    mix = np.zeros((D * SR, 2))
    tt = np.arange(len(mix)) / SR
    tile = lambda x: np.tile(x, (int(np.ceil(len(mix) / len(x))) + 1, 1))[:len(mix)]
    mix += tile(dec('ambience_quay_loop')) * 0.9
    gate = lambda a, b, fade=3: np.clip((tt - a) / fade, 0, 1) * np.clip((b - tt) / 1.0, 0, 1)
    duck = np.ones(len(mix)); duck[(tt > 60.0) & (tt < 60.5)] = 0.05; duck[(tt > 67) & (tt < 100)] = 0.25
    mix += tile(dec('drone_quay_loop')) * (gate(1, 100) * duck * 0.5)[:, None]
    mix += tile(dec('arps_quay_loop')) * (gate(24, 100) * duck * 0.6)[:, None]
    mix += tile(dec('pad_quay_loop')) * (gate(44, 100) * duck * 0.6)[:, None]
    seq = [  # Q01 first light (4x4 pane)
        ('paper_turn', 2.0), ('glass_69_rr0', 4.0), ('glass_74_rr0', 5.0), ('glass_65_rr0', 6.0), ('glass_77_rr0', 7.0), ('level4_lantern', 7.6), ('level5_small', 11.5),
        # Q02-Q03 panes, frost, a conflict, a region, the first house wakes
        ('frost_mark', 15.0), ('frost_mark', 15.5), ('glass_62_rr1', 16.4), ('level2_region', 16.6), ('glass_conflict', 18.0), ('glass_remove', 19.0),
        ('glass_71_rr0', 20.0), ('glass_67_rr1', 21.0), ('level3_face', 21.4), ('pane_seat', 22.6), ('level4_lantern', 24.0), ('level5_house', 28.5),
        # Q04 the last pane seats, the lantern turns and lights the street
        ('glass_72_rr0', 40.0), ('glass_79_rr0', 41.0), ('pane_seat', 41.8), ('level3_face', 42.0), ('level4_lantern', 44.0),
        # Q05 first joined lantern: light across the corner
        ('paper_turn', 48.0), ('glass_76_rr0', 50.0), ('glass_64_rr1', 51.2), ('level2_region', 51.4), ('glass_81_rr0', 52.5), ('level3_face', 53.0),
        ('glass_74_rr1', 54.5), ('glass_69_rr1', 55.3), ('level4_lantern', 56.0), ('bell_bakery', 60.6),
        # Q06 on your own; the Quay's first evening
        ('glass_62_rr0', 64.0), ('glass_77_rr1', 65.0), ('level4_lantern', 66.0), ('level6_milestone', 67.5)]
    for n, s in seq:
        mix_into(mix, dec(n), s)
    mix = np.tanh(mix * 0.9) / np.tanh(0.9)
    fade = np.clip(np.minimum(tt / 2, (D - tt) / 3), 0, 1)[:, None]
    write('demo_q01_q06', mix * fade, -2, trim=False)


if __name__ == '__main__':
    main()
    print(len(CUES), 'cues')
