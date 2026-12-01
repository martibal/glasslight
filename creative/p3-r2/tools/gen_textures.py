"""Glasslys P3 - procedural material textures (all tileable, no external sources).

glass/<colour>/albedo.png    sRGB base colour as transmitted light (thicker glass = deeper colour)
glass/<colour>/normal.png    tangent-space normal (OpenGL convention, +Y up)
glass/<colour>/thickness.png 0 = thin, 1 = thick; drives transmission and the projected cookie
came/came_albedo.png, came_normal.png   lead came strip, 64 x 512, profile across X
frost/frost_<n>_alpha.png    coverage per cell variant (4 variants, 256 px)
frost/frost_<n>_growth.png   time of appearance 0..1 (shader shows texels where growth < t)
frost/frost_normal.png       shared micro-crystal normal
paper/fibre.png, paper/normal.png  laid paper, 512 px tileable
"""
import os, math, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter

ROOT = os.path.join(os.path.dirname(__file__), '..', 'assets')
rng = np.random.default_rng(7)
S = 512


def save(arr, path, mode=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    a = np.clip(arr, 0, 1)
    Image.fromarray((a * 255 + 0.5).astype(np.uint8), mode).save(path, optimize=True)


def fft_noise(n, beta, aniso=(1, 1), seed=0):
    """Tileable 1/f^beta noise; aniso stretches frequencies (streaks)."""
    r = np.random.default_rng(seed)
    fx = np.fft.fftfreq(n)[None, :] * aniso[0]
    fy = np.fft.fftfreq(n)[:, None] * aniso[1]
    f = np.sqrt(fx ** 2 + fy ** 2)
    f[0, 0] = 1
    spec = (r.normal(size=(n, n)) + 1j * r.normal(size=(n, n))) / f ** beta
    spec[0, 0] = 0
    out = np.real(np.fft.ifft2(spec))
    return (out - out.min()) / (out.max() - out.min())


def worley(n, cells, seed=0):
    """Tileable F1 distance (for hammered dimples)."""
    r = np.random.default_rng(seed)
    pts = r.random((cells, 2)) * n
    yy, xx = np.mgrid[0:n, 0:n]
    d = np.full((n, n), 1e9)
    for px, py in pts:
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                d = np.minimum(d, (xx - px - ox) ** 2 + (yy - py - oy) ** 2)
    d = np.sqrt(d)
    return d / d.max()


def normal_from_height(h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    nz = np.ones_like(h)
    l = np.sqrt(dx ** 2 + dy ** 2 + nz ** 2)
    n = np.stack([-dx / l, dy / l, nz / l], -1)
    return n * 0.5 + 0.5


def hexrgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255


GLASS = {   # name: (hex, surface)  - every colour gets a distinct surface so regions read without colour
    'rav':        ('#E8A33D', 'hammered'),
    'rubin':      ('#C6283E', 'seedy'),
    'kobolt':     ('#2D5BB8', 'reamy'),
    'smaragd':    ('#2E9E6A', 'ripple'),
    'ametyst':    ('#8A4FC1', 'hammered-fine'),
    'fjordgronn': ('#2FA3A0', 'seedy-dense'),
    'solvgul':    ('#F2D16B', 'reamy-cross'),
    'rosenkvarts': ('#E58FB0', 'ripple-wide'),
}


def surface(kind, seed):
    base = fft_noise(S, 1.6, seed=seed) * 0.35          # every pane is slightly uneven
    bubbles = np.zeros((S, S))
    if kind.startswith('hammered'):
        cells = 90 if kind == 'hammered' else 220
        w = worley(S, cells, seed)
        h = 1 - np.clip(w * (3.2 if cells == 90 else 4.5), 0, 1) ** 0.6
        h = 0.65 * h + base
    elif kind.startswith('seedy'):
        h = base * 1.4
        r = np.random.default_rng(seed)
        img = Image.new('F', (S, S), 0)
        d = ImageDraw.Draw(img)
        for _ in range(140 if kind == 'seedy' else 320):
            x, y, rad = r.random() * S, r.random() * S, 1.2 + r.random() ** 3 * 7
            for ox in (-S, 0, S):
                for oy in (-S, 0, S):
                    d.ellipse([x - rad + ox, y - rad * 0.8 + oy, x + rad + ox, y + rad * 0.8 + oy], fill=1.0)
        bubbles = gaussian_filter(np.asarray(img), 0.6, mode='wrap')
        h = h - bubbles * 0.25
    elif kind.startswith('reamy'):
        a = (1, 6) if kind == 'reamy' else (5, 1)
        streak = fft_noise(S, 1.9, aniso=a, seed=seed)
        warp = fft_noise(S, 2.2, seed=seed + 1)
        idx = (np.arange(S)[None, :] + (warp * 40).astype(int)) % S
        streak = np.take_along_axis(streak, idx.repeat(S, 0) if idx.shape[0] == 1 else idx, 1)
        h = 0.8 * streak + base * 0.6
    else:   # ripple: rolled glass with soft parallel waves, slightly wandering
        k = 18 if kind == 'ripple' else 9
        warp = fft_noise(S, 2.4, seed=seed)
        yy = np.mgrid[0:S, 0:S][0] / S
        h = 0.5 + 0.5 * np.sin(2 * math.pi * (yy * k + warp * 1.6))
        h = 0.6 * h + base
    h = (h - h.min()) / (h.max() - h.min())
    return h, bubbles


def glass():
    meta = {}
    sheet = Image.new('RGB', (S * 4 // 2, S * 2 // 2))
    for i, (name, (hexc, kind)) in enumerate(GLASS.items()):
        h, bub = surface(kind, 100 + i)
        thick = np.clip(0.15 + 0.5 * fft_noise(S, 2.6, seed=200 + i) + h * 0.45, 0, 1)
        c = hexrgb(hexc)
        # transmitted colour: Beer-Lambert-ish, thicker = deeper and more saturated; thin = paler
        depth = 0.45 + 1.25 * thick
        col = np.power(c[None, None, :], depth[..., None])
        col = col * (0.68 + 0.42 * h[..., None])
        # bubbles read as small bright rings with a dark core (refraction)
        if bub.any():
            ring = np.clip(np.asarray(Image.fromarray((bub * 255).astype(np.uint8)).filter(ImageFilter.FIND_EDGES)) / 255.0, 0, 1)
            col = col * (1 - 0.25 * bub[..., None]) + ring[..., None] * 0.35
        # a few fine scratches and a faint seed of iridescence near the edges of streaks
        col = np.clip(col, 0, 1)
        d = os.path.join(ROOT, 'glass', name)
        save(col, os.path.join(d, 'albedo.png'))
        save(normal_from_height(h, 6 if 'hammered' in kind else 3.5), os.path.join(d, 'normal.png'))
        save(thick, os.path.join(d, 'thickness.png'), 'L')
        meta[name] = dict(hex=hexc, surface=kind, roughness=0.08 if 'ripple' in kind else 0.14, transmission=0.92,
                          normal_scale=1.0 if 'hammered' in kind else 0.7, thickness_mm=[2.5, 5.0])
        tile = Image.fromarray((col * 255).astype(np.uint8)).resize((S // 2, S // 2))
        sheet.paste(tile, ((i % 4) * S // 2, (i // 4) * S // 2))
    sheet.save(os.path.join(ROOT, 'previews', 'glass_sheet.png'))
    with open(os.path.join(ROOT, 'glass', 'glass.json'), 'w') as fh:
        json.dump(meta, fh, indent=1)


def came():
    W, H = 64, 512
    x = np.linspace(-1, 1, W)
    # H-profile: two rounded flanges with a raised heart, soft hand-made unevenness along the strip
    prof = np.where(np.abs(x) < 0.18, 1.0, 0.75 * np.sqrt(np.clip(1 - x ** 2, 0, 1)))
    wob = fft_noise(H, 2.0, seed=31)[:, :1].repeat(W, 1) if False else np.tile(fft_noise(H, 2.0, seed=31)[:, :1], (1, W))
    h = np.clip(prof[None, :] * (0.9 + 0.1 * wob) + fft_noise(H, 1.2, seed=32)[:, :W] * 0.04, 0, 1)
    nrm = normal_from_height(h, 4)
    patina = fft_noise(H, 1.8, seed=33)[:, :W]
    base = np.array([0.36, 0.37, 0.39])
    alb = base[None, None, :] * (0.75 + 0.35 * h[..., None]) * (0.85 + 0.2 * patina[..., None])
    save(alb, os.path.join(ROOT, 'glass', 'came', 'came_albedo.png'))
    save(nrm, os.path.join(ROOT, 'glass', 'came', 'came_normal.png'))


def frost():
    n = 256
    os.makedirs(os.path.join(ROOT, 'frost'), exist_ok=True)
    for v in range(4):
        r = np.random.default_rng(40 + v)
        cov = Image.new('F', (n, n), 0)
        gro = Image.new('F', (n, n), 1)
        dc, dg = ImageDraw.Draw(cov), ImageDraw.Draw(gro)

        def branch(x, y, ang, length, width, t0, depth):
            # fern-like dendrite: a main stroke with alternating side shoots, grown from the cell edge inward
            steps = int(length / 3)
            px, py = x, y
            for s in range(steps):
                ang += r.normal(0, 0.08)
                nx, ny = px + math.cos(ang) * 3, py + math.sin(ang) * 3
                t = t0 + (s / steps) * (0.55 / (depth + 1))
                wv = max(0.6, width * (1 - s / steps))
                dc.line([px, py, nx, ny], fill=0.6 + 0.4 * r.random(), width=int(math.ceil(wv)))
                dg.line([px, py, nx, ny], fill=min(1.0, t), width=int(math.ceil(wv)) + 1)
                if depth < 3 and s % 3 == 1 and s > 1:
                    for side in (-1, 1):
                        if r.random() < 0.8:
                            branch(nx, ny, ang + side * (0.9 + r.normal(0, 0.15)), length * 0.33 * (1 - s / steps) + 4, wv * 0.6, t, depth + 1)
                px, py = nx, ny
        for k in range(5 + v):
            edge = r.integers(4)
            pos = r.random() * n
            x, y, ang = [(pos, 0, math.pi / 2), (n, pos, math.pi), (pos, n, -math.pi / 2), (0, pos, 0)][edge]
            branch(x, y, ang + r.normal(0, 0.4), n * (0.45 + r.random() * 0.4), 2.6, r.random() * 0.15, 0)
        # micro crystals as a light haze that arrives last
        haze = fft_noise(n, 1.1, seed=60 + v)
        c = np.maximum(gaussian_filter(np.asarray(cov), 0.5), (haze > 0.62) * 0.25 * haze)
        g = np.minimum(np.asarray(gro), np.where(haze > 0.62, 0.75 + 0.25 * haze, 1))
        save(c, os.path.join(ROOT, 'frost', f'frost_{v}_alpha.png'), 'L')
        save(g, os.path.join(ROOT, 'frost', f'frost_{v}_growth.png'), 'L')
    save(normal_from_height(fft_noise(n, 0.6, seed=70), 2.5), os.path.join(ROOT, 'frost', 'frost_normal.png'))
    prev = Image.new('L', (n * 4, n), 0)
    for v in range(4):
        prev.paste(Image.open(os.path.join(ROOT, 'frost', f'frost_{v}_alpha.png')), (v * n, 0))
    prev.save(os.path.join(ROOT, 'previews', 'frost_variants.png'))


def paper():
    fib = fft_noise(S, 1.3, seed=80) * 0.5
    img = Image.fromarray((fib * 255).astype(np.uint8)).convert('F')
    d = ImageDraw.Draw(img)
    r = np.random.default_rng(81)
    for _ in range(2600):
        x, y, a, l = r.random() * S, r.random() * S, r.random() * 6.28, 3 + r.random() * 12
        v = 255 if r.random() < 0.5 else 120
        for ox in (-S, 0, S):
            for oy in (-S, 0, S):
                d.line([x + ox, y + oy, x + ox + math.cos(a) * l, y + oy + math.sin(a) * l], fill=v * (0.3 + r.random() * 0.3))
    a = np.asarray(img) / 255.0
    a = 0.86 + 0.14 * (a - a.min()) / (a.max() - a.min())
    for x in range(0, S, 22):   # laid lines
        a[:, x:x + 2] *= 0.985
    save(a, os.path.join(ROOT, 'paper', 'fibre.png'), 'L')
    save(normal_from_height(a, 6), os.path.join(ROOT, 'paper', 'normal.png'))


if __name__ == '__main__':
    glass(); came(); frost(); paper()
    print('done')
