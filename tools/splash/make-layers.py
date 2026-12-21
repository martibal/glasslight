#!/usr/bin/env python3
"""Turns the three splash renders into the layers the start screen animates.

  A.png   lantern with every light off
  B.png   lantern with the 30 solution lights on
  C.png   B without the aurora
  proj.json  screen outline of every lit tile and its reflection (written by render.py)

Writes public/media/splash/*.webp and tools/splash/markup.html. Run
node scripts/legacy/optimize.mjs afterwards: it puts the markup into index.html.

    python3 tools/splash/make-layers.py <render dir>
"""
import json, math, os, random, sys

import cv2
import numpy as np

src = sys.argv[1]
root = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
out_dir = os.path.join(root, 'public/media/splash')
os.makedirs(out_dir, exist_ok=True)


def post(path):
    """Bloom, colour grade and vignette, the same for every layer so they line up."""
    im = cv2.imread(os.path.join(src, path)).astype(np.float32) / 255
    h, w = im.shape[:2]
    bright = np.clip((im - 0.5) / 0.5, 0, 1) ** 1.5 * im
    small = cv2.resize(bright, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA)
    g = cv2.GaussianBlur(small, (0, 0), 24) + cv2.GaussianBlur(small, (0, 0), 7) * 0.6 + cv2.GaussianBlur(small, (0, 0), 2) * 0.3
    g = cv2.resize(g, (w, h))
    out = 1 - (1 - im) * (1 - np.clip(g, 0, 1))
    lum = out.mean(2, keepdims=True)
    out = out + (0.018 * np.array([0.55, 0.35, 0.0])) * (1 - lum)
    out = out * (1 + 0.06 * np.array([-0.3, 0.0, 0.35]) * lum)
    out = np.clip(out, 0, 1)
    out = out * out * (3 - 2 * out) * 0.35 + out * 0.65
    yy, xx = np.mgrid[0:h, 0:w]
    v = 1 - 0.55 * (((xx - w / 2) / (w * 0.75)) ** 2 + ((yy - h * 0.5) / (h * 0.62)) ** 2)
    corner = np.clip(np.sqrt(((xx - w) / (w * 0.35)) ** 2 + ((yy - h) / (h * 0.12)) ** 2), 0, 1) ** 1.5
    return out * np.clip(v, 0.45, 1)[..., None] * (0.2 + 0.8 * corner)[..., None]


A, B, C = post('A.png'), post('B.png'), post('C.png')
H, W = A.shape[:2]
aur = np.clip(B - C, 0, 1)
lit = np.clip(B - A, 0, 1)
base = np.clip(A - aur, 0, 1)
base = np.clip(base + np.random.default_rng(1).normal(0, 0.008, (H, W, 1)), 0, 1)


def save(name, img, q=86):
    cv2.imwrite(os.path.join(out_dir, name), (np.clip(img, 0, 1) * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])


save('base.webp', base)
save('aurora.webp', aur, 80)
save('lit.webp', B)

pct = lambda v, d: f'{v / d * 100:.3f}%'
tiles = json.load(open(os.path.join(src, 'proj.json')))
rnd = random.Random(7)
for t in tiles:
    xs = [p[0] for p in t['pts']]
    t['cx'] = sum(xs) / len(xs)
    t['k'] = t['cx'] / W * 0.7 + rnd.random() * 0.6
tiles.sort(key=lambda t: t['k'])
T0, T1 = 0.9, 3.5
parts = []
for i, t in enumerate(tiles):
    delay = T0 + (T1 - T0) * i / (len(tiles) - 1)
    for kind in ('pts', 'refl'):
        pts = np.array(t[kind])
        x0, y0 = pts.min(0)
        x1, y1 = pts.max(0)
        pad = max(x1 - x0, y1 - y0) * 0.45
        x0, y0 = int(max(0, x0 - pad)), int(max(0, y0 - pad))
        x1, y1 = int(min(W, x1 + pad)), int(min(H, y1 + pad))
        crop = lit[y0:y1, x0:x1].copy()
        # feather the crop edge so no rectangle shows when it is added on top
        fh, fw = crop.shape[:2]
        fy = np.minimum(np.arange(fh), np.arange(fh)[::-1])[:, None] / max(1, pad * 0.6)
        fx = np.minimum(np.arange(fw), np.arange(fw)[::-1])[None, :] / max(1, pad * 0.6)
        crop *= np.clip(np.minimum(fx, fy), 0, 1)[..., None]
        name = f't{i:02d}{"r" if kind == "refl" else ""}.webp'
        save(name, crop, 82)
        parts.append(f'<img class="gs-add" src="./media/splash/{name}" alt="" style="left:{pct(x0, W)};top:{pct(y0, H)};width:{pct(x1 - x0, W)};height:{pct(y1 - y0, H)};--d:{delay:.2f}s">')

# Embers rise from the open top of the lantern
top_y = min(min(p[1] for p in t['pts']) for t in tiles)
cx = sum(t['cx'] for t in tiles) / len(tiles)
embers = []
for i in range(24):
    near = rnd.random() < 0.15
    size = (rnd.uniform(0.9, 1.6) if not near else rnd.uniform(2.6, 4.0))
    embers.append(
        f'<i style="left:{pct(cx + rnd.uniform(-130, 130) * W / 720, W)};top:{pct(top_y + 10 * H / 1560, H)};width:{size:.2f}%;'
        f'--t:{rnd.uniform(2.4, 4.6):.2f}s;--d:{rnd.uniform(0, 4.5):.2f}s;--dx:{rnd.uniform(-5, 5):.1f}vw;--rise:{(rnd.uniform(48, 62) if near else rnd.uniform(28, 42)):.0f}vh;--a:{(0.3 if near else rnd.uniform(0.6, 1.0)):.2f}"></i>')

markup = (
    '<div id="glIntroSplash" role="img" aria-label="Tenner lysene"><div class="gs-stage">'
    '<img class="gs-l" src="./media/splash/base.webp" alt="">'
    '<img class="gs-l gs-add gs-a1" src="./media/splash/aurora.webp" alt="">'
    '<img class="gs-l gs-add gs-a2" src="./media/splash/aurora.webp" alt="">'
    '<div class="gs-tiles">' + ''.join(parts) + '</div>'
    '<img class="gs-l gs-full" src="./media/splash/lit.webp" alt="">'
    '<div class="gs-embers">' + ''.join(embers) + '</div>'
    '</div><p class="gs-cap">Tenner lysene</p></div>'
)
open(os.path.join(root, 'tools/splash/markup.html'), 'w', encoding='utf-8').write(markup + '\n')
total = sum(os.path.getsize(os.path.join(out_dir, f)) for f in os.listdir(out_dir))
print(f'{len(tiles)} lights, {len(os.listdir(out_dir))} files, {total / 1e3:.0f} kB')
