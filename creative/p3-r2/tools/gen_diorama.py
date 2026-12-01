"""Glasslys P3 - The Quay street, generated as layered paper-diorama SVG.

Every element is one cut sheet: an outline (+ holes), a paper colour, an absolute z (metres,
toward the camera is +z) and a thickness. World units are metres, y up. SVG units are
centimetres with y flipped (svg_y = -y*100), so a tool can read either.

Outputs (diorama/quay-street/):
  L*.svg            one file per depth layer; each <path> carries data-* attributes
  diorama.json      layer table, element index, light masks, tiers, camera anchors
  masks/*.png       light masks (windows per house) and contact-shadow masks per layer
  ../../previews/diorama_front.png   orthographic paper render for review
"""
import json, math, os, random
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'diorama', 'quay-street')
os.makedirs(os.path.join(OUT, 'masks'), exist_ok=True)

P = dict(night='#0E1A2B', blue='#1F3A5F', shade='#6E8CB3', snow='#DCE6F2', oxide='#8E2F25', ochre='#C8933B',
         lime='#E9E2D3', tar='#2A2420', flame='#FFD9A0', snowtop='#E9EEF6', oxblood='#5E2A20', spruce='#1A3838',
         spruceFg='#12232D', iron='#2B2622', brass='#B98A45', stone='#5B524C', rope='#C9B48A', wood='#8A6A46')

ELEMS = []            # every sheet
MASKS = {}            # house id -> list of window rects (light masks)
TIERS = {}            # tier id -> list of element ids revealed by that tier


def rect(x, y, w, h):
    return [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]


def circle(cx, cy, r, n=28):
    return [(cx + math.cos(i / n * 2 * math.pi) * r, cy + math.sin(i / n * 2 * math.pi) * r) for i in range(n)]


def lerp(a, b, t):
    return a + (b - a) * t


def densify(line, step=0.12):
    out = []
    for (ax, ay), (bx, by) in zip(line, line[1:]):
        n = max(1, math.ceil(math.hypot(bx - ax, by - ay) / step))
        out += [(lerp(ax, bx, k / n), lerp(ay, by, k / n)) for k in range(n)]
    return out + [line[-1]]


def y_at(line, x):
    for (ax, ay), (bx, by) in zip(line, line[1:]):
        if min(ax, bx) <= x <= max(ax, bx):
            return lerp(ay, by, (x - ax) / ((bx - ax) or 1))
    return line[0][1]


def shade(hexc, k):
    c = [int(hexc[i:i + 2], 16) for i in (1, 3, 5)]
    return '#%02X%02X%02X' % tuple(max(0, min(255, int(v * k))) for v in c)


def sheet(outline, color, z, layer, role='paper', holes=(), depth=0.035, shadow=True, eid=None, tier=None, extra=None):
    eid = eid or f'e{len(ELEMS):04d}'
    e = dict(id=eid, layer=layer, role=role, color=color, z=round(z, 4), depth=depth, shadow=shadow,
             outline=[(round(x, 4), round(y, 4)) for x, y in outline],
             holes=[[(round(x, 4), round(y, 4)) for x, y in h] for h in holes])
    if extra:
        e.update(extra)
    if tier:
        e['tier'] = tier
        TIERS.setdefault(tier, []).append(eid)
    ELEMS.append(e)
    return e


# ---------------------------------------------------------------- landscape
def mountain_range(z, peaks, color, cap, cap_from, layer, seed):
    rnd = random.Random(seed)
    line = [(-40, 0)]
    for px, py, w in peaks:
        line += [(px - w, py * 0.35 + rnd.random() * 0.6), (px - w * 0.25, py * 0.8), (px, py), (px + w * 0.3, py * 0.75)]
    line.append((40, 0))
    sheet([(-40, -1), (40, -1)] + line[::-1], color, z, layer, role='landform', shadow=False)
    for px, py, w in peaks:
        if py < cap_from:
            continue
        # snow hugs the peak down to just above both shoulders; the lower edge is a torn zigzag
        yc = py * 0.83
        lx = lerp(px - w * 0.25, px, (yc - py * 0.8) / (py * 0.2))
        rx = lerp(px, px + w * 0.3, (py - yc) / (py * 0.25))
        n = 7
        bottom = [(lerp(rx, lx, i / n), yc + (0.05 if i % 2 else 0.35 + rnd.random() * 0.25)) for i in range(1, n)]
        sheet([(lx, yc), (px, py + 0.02), (rx, yc)] + bottom, cap, z + 0.05, layer, role='snowcap', shadow=False)


def bank(z, y, amp, color, layer, x0=-30, x1=30, s=1, role='snowbank'):
    rnd = random.Random(s)
    top = []
    x = x0
    while x <= x1 + 1e-6:
        top.append((x, y + math.sin(x * 0.55 + s) * amp + math.sin(x * 1.7 + s * 2) * amp * 0.35 + rnd.random() * 0.03))
        x += 0.25
    return sheet([(x0, -0.5), (x1, -0.5)] + top[::-1], color, z, layer, role=role)


def spruce(x, z, H, color, layer, s, snowy=True, eid=None):
    rnd = random.Random(s)
    tiers, trunk = 6, 0.07 * H
    L, R = [], []
    for i in range(tiers):
        yb, rad = H * (0.12 + i * 0.13), H * (0.33 - i * 0.045) * (0.85 + rnd.random() * 0.3)
        L += [(x - rad, yb - 0.04 * H), (x - rad * 0.3, yb + 0.05 * H)]
        R += [(x + rad * (0.9 + rnd.random() * 0.2), yb - 0.04 * H * (0.6 + rnd.random())), (x + rad * 0.3, yb + 0.05 * H)]
    out = [(x - trunk, 0), (x + trunk, 0), (x + trunk, H * 0.1)] + R + [(x, H)] + L[::-1] + [(x - trunk, H * 0.1)]
    sheet(out, color, z, layer, role='tree', depth=0.04, eid=eid)
    if snowy:
        for i in range(tiers):
            yb, rad = H * (0.12 + i * 0.13), H * (0.3 - i * 0.045)
            for sd in (-1, 1):
                a, b = (x + sd * rad * 0.95, yb - 0.02 * H), (x + sd * rad * 0.35, yb + 0.055 * H)
                sheet([a, b, (b[0], b[1] + 0.05), (a[0], a[1] + 0.035)], P['snowtop'], z + 0.045, layer, role='snow', depth=0.015, shadow=False)


# ---------------------------------------------------------------- houses
def house(hid, o, layer='L5', rec=None):
    x, z, w, h, color = o['x'], o['z'], o['w'], o['h'], o['color']
    y0 = o.get('y0', 0)
    xl, xr = x - w / 2, x + w / 2
    top = rec is None
    rec = rec or dict(id=hid, name=o.get('name', hid), windows=[], chimneys=[], x=x, z=z, w=w)
    if 'line' in o:
        line = o['line']
    elif o.get('roof') == 'gambrel':
        line = [(xl, h), (xl + w * 0.13, h + w * 0.3), (x, h + w * 0.44), (xr - w * 0.13, h + w * 0.3), (xr, h)]
    elif o.get('roof') == 'salt':
        line = [(xl, h), (x + w * 0.18, h + w * 0.4), (xr, o.get('h2', h))]
    else:
        line = [(xl, h), (x, h + w / 2 * o.get('pitch', 0.8)), (xr, h)]
    line = [(a, b + y0) for a, b in line]
    wins = [(x + cx, y0 + cy, ww, hh) for cx, cy, ww, hh in o.get('windows', [])]
    sheet([(xl, y0), (xr, y0)] + line[::-1], color, z, layer, role='wall', holes=[rect(cx - ww / 2, cy - hh / 2, ww, hh) for cx, cy, ww, hh in wins], eid=f'{hid}-wall' if top else None)
    # board grooves
    if o.get('boards', True):
        rnd = random.Random(int(x * 31 + 7))
        bx = xl + 0.22
        while bx < xr - 0.1:
            t = y_at(line, bx) - 0.08
            hit = next((wn for wn in wins if abs(bx - wn[0]) < wn[2] / 2 + 0.08), None)
            segs = [(y0 + 0.02, hit[1] - hit[3] / 2 - 0.09), (hit[1] + hit[3] / 2 + 0.09, t)] if hit else [(y0 + 0.02, t)]
            for a, b in segs:
                if b - a > 0.1:
                    sheet(rect(bx, a, 0.018, b - a), shade(color, 0.78), z + 0.035, layer, role='groove', depth=0.004, shadow=False)
            bx += 0.22 + rnd.random() * 0.06
    # windows: frame with four panes, and a light mask behind
    for i, (cx, cy, ww, hh) in enumerate(wins):
        f, pw, ph = 0.05, (ww - 0.05) / 2, (hh - 0.05) / 2
        sheet(rect(cx - ww / 2 - f, cy - hh / 2 - f, ww + 2 * f, hh + 2 * f), o.get('trim', P['lime']), z + 0.04, layer, role='window-frame', depth=0.02,
              holes=[rect(cx - ww / 2, cy - hh / 2, pw, ph), rect(cx + f / 2, cy - hh / 2, pw, ph), rect(cx - ww / 2, cy + f / 2, pw, ph), rect(cx + f / 2, cy + f / 2, pw, ph)])
        wid = f'{rec["id"]}-w{len(rec["windows"])}'
        rec['windows'].append(dict(id=wid, rect=[round(cx - ww / 2 - 0.05, 3), round(cy - hh / 2 - 0.05, 3), round(ww + 0.1, 3), round(hh + 0.1, 3)], z=round(z - 0.06, 3), order=round(random.Random(hash(wid) & 0xffff).random(), 3)))
    # doors
    for cx, dw, dh, dc in o.get('doors', []):
        X = x + cx
        sheet(rect(X - dw / 2 - 0.05, y0, dw + 0.1, dh + 0.05), o.get('trim', P['lime']), z + 0.04, layer, role='door-frame', depth=0.015)
        holes = [rect(X - dw * 0.3, dh - 0.32, dw * 0.6, 0.18)] if o.get('transom') and dw < 0.9 else []
        sheet(rect(X - dw / 2, y0, dw, dh), dc, z + 0.055, layer, role='door', depth=0.015, holes=holes, eid=f'{rec["id"]}-door')
        if holes:
            rec['transom'] = dict(rect=[round(X - dw * 0.3, 3), round(dh - 0.32, 3), round(dw * 0.6, 3), 0.18], glass=o['transom'], z=round(z + 0.05, 3))
        if dw > 0.9:
            sheet(rect(X - 0.012, y0, 0.024, dh), '#120F0C', z + 0.072, layer, role='door-seam', depth=0.005, shadow=False)
            for s in (-1, 1):
                a = X + s * dw / 4
                sheet([(a - dw * 0.2, y0 + 0.15), (a - dw * 0.2 + 0.08, y0 + 0.15), (a + dw * 0.2, dh - 0.2), (a + dw * 0.2 - 0.08, dh - 0.2)], shade(dc, 1.5), z + 0.075, layer, role='door-brace', depth=0.01, shadow=False)
    # roof band with overhang, and a wobbling snow sheet on it
    ext = [list(p) for p in line]
    for i, j in ((0, 1), (len(ext) - 1, len(ext) - 2)):
        dx, dy = ext[i][0] - ext[j][0], ext[i][1] - ext[j][1]
        l = math.hypot(dx, dy)
        ext[i][0] += dx / l * 0.28
        ext[i][1] += dy / l * 0.28
    outer = [(a, b + 0.15) for a, b in ext]
    inner = [(a, b - 0.11) for a, b in ext][::-1]
    sheet(outer + inner, o.get('roofColor', P['tar']), z + 0.06, layer, role='roof')
    if o.get('trimRoof'):
        sheet([(a, b - 0.11) for a, b in ext] + [(a, b - 0.17) for a, b in ext][::-1], o.get('trim', P['lime']), z + 0.065, layer, role='bargeboard', depth=0.012)
    rnd = random.Random(int(x * 13 + 3))
    d = densify(outer, 0.1)
    topl = [(a, b + 0.07 + math.sin(i * 1.3) * 0.025 + rnd.random() * 0.04) for i, (a, b) in enumerate(d)]
    sheet([(a, b - 0.03) for a, b in d] + topl[::-1], P['snowtop'], z + 0.085, layer, role='snow', depth=0.02)
    for cx in o.get('chimneys', []):
        X = x + cx
        base = y_at(line, X)
        sheet(rect(X - 0.15, base - 0.2, 0.3, 0.85), P['stone'], z + 0.03, layer, role='chimney')
        sheet(rect(X - 0.2, base + 0.62, 0.4, 0.1), P['snowtop'], z + 0.05, layer, role='snow', depth=0.02)
        rec['chimneys'].append([round(X, 3), round(base + 0.75, 3), round(z + 0.04, 3)])
    f = o.get('feat', {})
    if 'dormer' in f:
        cx = x + f['dormer']
        house(hid, dict(x=cx, y0=y_at(line, cx) - 0.35, z=z + 0.11, w=0.85, h=0.55, pitch=1, color=color, trim=o.get('trim'), windows=[(0, 0.3, 0.32, 0.32)], boards=False), layer, rec)
    if 'gallery' in f:
        gy, gx0, gw = y0 + f['gallery'], xl - 0.15, w + 0.3
        holes, bx = [], gx0 + 0.1
        while bx < gx0 + gw - 0.12:
            holes.append(rect(bx, gy - 0.44, 0.09, 0.34))
            bx += 0.15
        tc = o.get('trim2', P['oxblood'])
        sheet(rect(gx0, gy - 0.6, gw, 0.62), tc, z + 0.18, layer, role='gallery', depth=0.03, holes=holes)
        for px in (gx0 + 0.05, gx0 + gw - 0.12):
            sheet(rect(px, y0, 0.08, gy - 0.6 - y0), tc, z + 0.18, layer, role='post', depth=0.03)
        if f.get('stair'):
            n, sx, run = 7, gx0 + gw - 0.05, 1.5
            rise, step = (gy - 0.6 - y0) / n, run / n
            prof = [(sx + run, y0)]
            for i in range(n):
                X = sx + run - i * step
                prof += [(X, y0 + (i + 1) * rise), (X - step, y0 + (i + 1) * rise)]
            sheet(prof + [(sx - 0.05, gy - 0.78), (sx + run - 0.22, y0)], tc, z + 0.2, layer, role='stair', depth=0.03)
    if 'tower' in f:
        cx = x + f['tower']
        b = y_at(line, cx) - 0.25
        sheet(rect(cx - 0.35, b, 0.7, 1.15), P['lime'], z + 0.02, layer, role='tower', holes=[rect(cx - 0.22, b + 0.55, 0.14, 0.38), rect(cx + 0.08, b + 0.55, 0.14, 0.38)])
        sheet([(cx - 0.5, b + 1.1), (cx + 0.5, b + 1.1), (cx, b + 2.3)], P['tar'], z + 0.04, layer, role='spire')
        sheet(rect(cx - 0.012, b + 2.25, 0.024, 0.5), P['brass'], z + 0.04, layer, role='vane-rod', depth=0.01)
        sheet([(cx, b + 2.6), (cx + 0.28, b + 2.66), (cx + 0.22, b + 2.72), (cx, b + 2.7)], P['brass'], z + 0.04, layer, role='vane', depth=0.01)
        sheet(circle(cx, b + 0.7, 0.09, 14), P['brass'], z, layer, role='bell', depth=0.01, eid=f'{hid}-bell')
    if f.get('hoist'):
        tp = max(line, key=lambda p: p[1])
        sheet(rect(tp[0] - 0.09, tp[1] - 0.55, 0.18, 0.18), '#3A2C22', z + 0.1, layer, role='hoist')
        sheet(rect(tp[0] - 0.008, tp[1] - 1.3, 0.016, 0.75), P['rope'], z + 0.1, layer, role='rope', depth=0.006, shadow=False)
        sheet([(tp[0] - 0.06, tp[1] - 1.3), (tp[0] + 0.06, tp[1] - 1.3), (tp[0] + 0.03, tp[1] - 1.45), (tp[0] - 0.08, tp[1] - 1.42)], P['iron'], z + 0.1, layer, role='hook', depth=0.01)
    if f.get('oars'):
        for i in range(3):
            ox = xr + 0.15 + i * 0.12
            sheet([(ox, 0), (ox + 0.05, 0), (ox + 0.22, 1.7 - i * 0.12), (ox + 0.17, 1.7 - i * 0.12)], P['wood'], z + 0.12, layer, role='oar', depth=0.015)
    if top:
        MASKS[hid] = rec
    return rec


def build():
    # L0 sky is painted, not cut (see SVG writer). L1-L2 mountains.
    mountain_range(-22, [(-17, 11, 5), (-9, 8, 4), (-1, 12.5, 6), (8, 9, 4), (16, 12, 5)], '#3B5B88', '#A8BBD6', 7, 'L1', 22)
    mountain_range(-17, [(-13, 7, 4), (-5, 5.5, 3.5), (4, 7.5, 4), (12, 6, 3.5)], '#2A4569', '#C9D6E8', 5.2, 'L2', 17)
    # moon disc and a nine-point cut halo
    sheet(circle(4.2, 12.2, 1.0, 40), '#EFE6CF', -26, 'L0', role='moon', shadow=False, eid='moon')
    sheet([(x + (i % 2) * 0.06, y) for i, (x, y) in enumerate(circle(4.2, 12.2, 1.45, 9))], '#3A5784', -26.2, 'L0', role='moon-halo', shadow=False)
    # L3 fjord, ripples, far shore with tiny houses and lit windows
    rnd = random.Random(3)
    sheet(rect(-40, -1, 80, 1.6), '#10233B', -12.5, 'L3', role='water', shadow=False)
    for i in range(14):
        x, w = -18 + i * 2.7 + rnd.random(), 0.6 + rnd.random() * 1.4
        sheet(rect(x, 0.15 + rnd.random() * 0.35, w, 0.035), '#3D5F8E', -12.4, 'L3', role='ripple', depth=0.01, shadow=False)
    shore, far = [(-40, 0.6)], []
    x = -16
    while x < 16:
        w, h, base = 0.35 + rnd.random() * 0.25, 0.3 + rnd.random() * 0.2, 1.0 + math.sin(x * 0.3) * 0.25
        shore += [(x - w, base), (x - w, base + h), (x, base + h + w * 0.7), (x + w, base + h), (x + w, base)]
        if rnd.random() < 0.6:
            far.append((round(x - 0.08, 3), round(base + h * 0.4, 3)))
        x += 1.2 + rnd.random() * 1.4
    shore.append((40, 0.8))
    sheet([(-40, -1), (40, -1)] + shore[::-1], '#1C3150', -11, 'L3', role='far-shore', holes=[rect(fx, fy, 0.13, 0.13) for fx, fy in far], shadow=False)
    MASKS['far-shore'] = dict(id='far-shore', windows=[dict(id=f'far-w{i}', rect=[fx, fy, 0.13, 0.13], z=-11.05, order=round(i / len(far), 3)) for i, (fx, fy) in enumerate(far)], chimneys=[])
    # L4 quay edge and back trees
    bank(-6.2, 0.5, 0.18, '#C9D6E8', 'L4', s=3, role='quay-edge')
    for x, z, h, s in [(-10.6, -5.2, 3.6, 4), (-9.4, -6.0, 2.6, 5), (11.6, -5.4, 3.9, 6), (1.9, -5.6, 2.2, 7), (5.6, -5.8, 2.6, 8), (-2.6, -5.9, 1.9, 9)]:
        spruce(x, z, h, P['spruce'], 'L4', s)
    # L5 the street. Six houses, six silhouettes.
    house('h1', dict(name='Boathouse', x=-7.6, z=-4.4, w=3.1, h=1.55, pitch=1.25, color='#4A3426', roofColor='#1D1712', trim=P['rope'], windows=[(0, 2.35, 0.34, 0.34)], doors=[(0, 1.5, 1.35, '#2A1F18')], feat=dict(hoist=True, oars=True)))
    house('h2', dict(name='Skipper\'s house', x=-4.15, z=-3.7, w=2.0, h=3.0, pitch=0.95, color=P['oxide'], trim=P['lime'], trimRoof=True, windows=[(-0.45, 0.95, 0.42, 0.56), (0.45, 0.95, 0.42, 0.56), (-0.45, 2.15, 0.42, 0.56), (0.45, 2.15, 0.42, 0.56)], chimneys=[0.5], feat=dict(dormer=-0.15)))
    house('h3', dict(name='Lanternmaker\'s house', x=-0.2, z=-4.0, w=3.6, h=2.6, roof='gambrel', color='#E4DDCF', trim=P['oxblood'], trim2=P['oxblood'], windows=[(-1.1, 0.85, 0.44, 0.58), (1.1, 0.85, 0.44, 0.58), (-0.7, 2.05, 0.4, 0.5), (0.7, 2.05, 0.4, 0.5)], doors=[(0, 0.62, 1.15, '#3A4C5E')], transom='#E8A33D', chimneys=[-0.9], feat=dict(gallery=1.75, stair=True)))
    house('h4', dict(name='Bakery', x=3.75, z=-3.6, w=2.6, h=2.1, pitch=0.75, color=P['ochre'], trim=P['lime'], trimRoof=True, windows=[(-0.7, 0.95, 0.5, 0.62), (0.65, 1.45, 0.36, 0.4)], doors=[(0.65, 0.6, 0.95, P['oxblood'])], transom='#C6283E', chimneys=[-0.6], feat=dict(tower=0.25)))
    house('h5', dict(name='Net loft', x=7.3, z=-4.3, w=3.4, h=1.8, roof='salt', h2=1.5, color='#6F2820', trim=P['lime'], windows=[(-0.9, 0.9, 0.42, 0.5), (0.2, 0.9, 0.42, 0.5)], doors=[(1.15, 0.6, 1.05, P['tar'])], chimneys=[-0.3]))
    house('h6', dict(name='Lean-to', x=9.6, z=-4.1, w=1.3, h=1.1, line=[(8.95, 1.45), (10.25, 1.0)], color='#6F2820', trim=P['lime'], windows=[]))
    # L6 street props: snow banks, fence, barrels, a sledge
    bank(-1.9, 0.12, 0.08, '#D4DEEC', 'L6', -30, -1.6, 4)
    bank(-1.9, 0.1, 0.07, '#D4DEEC', 'L6', 1.7, 30, 5)
    for i in range(7):
        fx = 1.15 + i * 0.42
        hh = 0.85 + (i % 2) * 0.1
        sheet([(fx, 0), (fx + 0.09, 0), (fx + 0.09, hh), (fx + 0.045, hh + 0.1), (fx, hh)], '#3A2C22', 3.6, 'L6', role='fence', depth=0.03)
    sheet(rect(1.05, 0.55, 2.9, 0.07), '#3A2C22', 3.63, 'L6', role='fence-rail', depth=0.02)
    sheet(rect(1.05, 0.25, 2.9, 0.06), '#3A2C22', 3.63, 'L6', role='fence-rail', depth=0.02)
    bank(3.75, 0.14, 0.07, '#D4DEEC', 'L6', s=14)
    for bx in (-2.7, -2.25):   # two barrels by the boathouse
        sheet([(bx - 0.2, 0), (bx + 0.2, 0), (bx + 0.23, 0.3), (bx + 0.2, 0.6), (bx - 0.2, 0.6), (bx - 0.23, 0.3)], '#5A4030', -2.6, 'L6', role='barrel', depth=0.03)
        for hy in (0.12, 0.48):
            sheet(rect(bx - 0.22, hy, 0.44, 0.04), P['iron'], -2.57, 'L6', role='hoop', depth=0.01, shadow=False)
        sheet([(bx - 0.2, 0.6), (bx + 0.2, 0.6), (bx + 0.16, 0.68), (bx - 0.16, 0.68)], P['snowtop'], -2.55, 'L6', role='snow', depth=0.01)
    # L7 foreground: big cut spruce left, quay drift
    spruce(-2.75, 5.4, 3.5, P['spruceFg'], 'L7', 11, eid='fg-spruce')
    spruce(-1.95, 5.9, 1.4, P['spruceFg'], 'L7', 12)
    bank(8.2, 0.3, 0.12, '#7F93B3', 'L7', s=15, role='fg-drift')

    tiers_and_path()


def shutters(hid, tier, color, wins=None):
    """Closed wooden shutters over a house's windows; on the tier they swing open on their hinges."""
    rec = MASKS[hid]
    for i, w in enumerate(rec['windows']):
        if wins is not None and i not in wins:
            continue
        x, y, ww, hh = w['rect']
        z = rec['z'] + 0.075
        half = ww / 2
        for side, x0 in (('left', x), ('right', x + half)):
            leaf = rect(x0 + 0.004, y, half - 0.008, hh)
            holes = [rect(x0 + half * 0.3, y + hh * 0.62, half * 0.4, hh * 0.1)]   # a cut heart-slot, as on old Norwegian shutters
            sheet(leaf, color, z, 'L5', role='shutter', depth=0.02, holes=holes, tier=tier, extra=dict(hinge=side, anim='open'))
            for yy in (y + hh * 0.18, y + hh * 0.8):   # two iron straps
                sheet(rect(x0 + 0.01, yy, half - 0.02, 0.025), '#2B2622', z + 0.021, 'L5', role='strap', depth=0.006, shadow=False, tier=tier, extra=dict(hinge=side, anim='open', group=f'{hid}-w{i}-{side}'))


def hanging_sign(hid, tier, x, ytop, z, board_color, cut, glow):
    """An iron bracket with a sign that swings down into place; its cut-out glows from behind."""
    sheet([(x - 0.05, ytop), (x + 0.75, ytop), (x + 0.75, ytop - 0.04), (x - 0.05, ytop - 0.04)], '#2B2622', z, 'L5', role='bracket', depth=0.02)
    sheet([(x, ytop - 0.04), (x + 0.03, ytop - 0.04), (x + 0.33, ytop - 0.34), (x + 0.3, ytop - 0.34)], '#2B2622', z, 'L5', role='bracket-strut', depth=0.015)
    bw, bh, bx = 0.62, 0.48, x + 0.1
    by = ytop - 0.14 - bh
    for k in (0.12, 0.88):
        sheet(rect(bx + bw * k - 0.006, by + bh, 0.012, 0.1), '#2B2622', z + 0.005, 'L5', role='chain', depth=0.005, shadow=False, tier=tier, extra=dict(hinge='top', anim='pop'))
    sheet(rect(bx, by, bw, bh), board_color, z + 0.01, 'L5', role='sign', depth=0.03, holes=[cut(bx + bw / 2, by + bh / 2)], tier=tier, extra=dict(hinge='top', anim='pop'))
    sheet(rect(bx + 0.04, by + 0.04, bw - 0.08, bh - 0.08), glow, z - 0.005, 'L5', role='sign-glow', depth=0.004, shadow=False, tier=tier, extra=dict(hinge='top', anim='pop', emissive=True))


def lantern_cut(cx, cy):
    # a little street lantern cut through the sign
    return [(cx - 0.05, cy - 0.16), (cx + 0.05, cy - 0.16), (cx + 0.07, cy - 0.12), (cx + 0.07, cy + 0.06), (cx + 0.11, cy + 0.06),
            (cx, cy + 0.17), (cx - 0.11, cy + 0.06), (cx - 0.07, cy + 0.06), (cx - 0.07, cy - 0.12)]


def kringle_cut(cx, cy):
    # the bakery's kringle: a pretzel knot, cut as one closed outline
    pts = []
    for i in range(48):
        a = i / 48 * 2 * math.pi
        r = 0.15 * (0.72 + 0.28 * math.cos(2 * a)) * (1 + 0.15 * math.sin(a))
        pts.append((cx + math.sin(a) * r * 1.2, cy + math.cos(a) * r - 0.02))
    return pts


def tiers_and_path():
    # ---- the Lanternmaker's house (h3): the first house, woken in steps by Q01-Q03
    h3 = MASKS['h3']
    x, z = h3['x'], h3['z']
    # Q01: the gable star lights (a detail)
    st = [(x + math.sin(k * math.pi / 5) * (0.24 if k % 2 == 0 else 0.1), 3.5 + math.cos(k * math.pi / 5) * (0.24 if k % 2 == 0 else 0.1)) for k in range(10)]
    sheet(st, '#F2D16B', z + 0.12, 'L5', role='paper-star', depth=0.01, shadow=False, tier='h3-q01', extra=dict(hinge='bottom', anim='pop', emissive=True))
    # Q02: the shutters open
    shutters('h3', 'h3-q02', '#2E5E58')
    # Q03: the house wakes - wreath, curtains, a figure, the lanternmaker's sign, the sledge
    t = 'h3-q03'
    ring = []
    for i in range(24):
        a = i / 24 * 2 * math.pi
        r = 0.27 if i % 2 else 0.31
        ring.append((x + math.cos(a) * r, 0.74 + math.sin(a) * r))
    sheet(ring, '#2E5E3A', z + 0.09, 'L5', role='wreath', depth=0.02, holes=[circle(x, 0.74, 0.17, 20)], tier=t, extra=dict(hinge='bottom', anim='pop'))
    sheet([(x - 0.05, 0.47), (x + 0.05, 0.47), (x + 0.1, 0.36), (x, 0.42), (x - 0.1, 0.36)], '#C6283E', z + 0.1, 'L5', role='bow', depth=0.012, tier=t, extra=dict(hinge='bottom', anim='pop'))
    for wx in (-1.1, 1.1):
        X = x + wx
        for sgn in (-1, 1):
            pts = [(X + sgn * 0.22, 1.14), (X + sgn * 0.04, 1.14)]
            for k in range(6):
                pts.append((X + sgn * (0.07 + 0.03 * (k % 2)), 1.14 - (k + 1) * 0.09))
            pts.append((X + sgn * 0.22, 0.56))
            sheet(pts, '#F4EEE2', z - 0.03, 'L5', role='curtain', depth=0.006, shadow=False, tier=t, extra=dict(hinge='top', anim='pop'))
    fx, fy = x - 0.7, 1.82
    sheet([(fx - 0.16, fy), (fx + 0.16, fy), (fx + 0.13, fy + 0.25), (fx + 0.07, fy + 0.3)] + circle(fx, fy + 0.4, 0.09, 12)[4:9] + [(fx - 0.07, fy + 0.3), (fx - 0.13, fy + 0.25)], '#1B1712', z - 0.045, 'L5', role='figure', depth=0.005, shadow=False, tier=t, extra=dict(hinge='bottom', anim='pop'))
    hanging_sign('h3', t, x + 1.85, 1.7, z + 0.22, '#E9E2D3', lantern_cut, '#E8A33D')
    sx = x + 2.4
    sheet([(sx - 0.05, 0.05), (sx + 0.8, 0.05), (sx + 0.95, 0.12), (sx + 0.82, 0.1), (sx - 0.05, 0.1)], '#2B2622', z + 0.6, 'L5', role='sledge-runner', depth=0.012, tier=t, extra=dict(hinge='bottom', anim='pop'))
    sheet(rect(sx + 0.05, 0.1, 0.45, 0.06), '#8A6A46', z + 0.6, 'L5', role='sledge-seat', depth=0.02, tier=t, extra=dict(hinge='bottom', anim='pop'))
    sheet([(sx + 0.05, 0.1), (sx + 0.1, 0.1), (sx + 0.0, 0.9), (sx - 0.05, 0.9)], '#8A6A46', z + 0.6, 'L5', role='sledge-handle', depth=0.02, tier=t, extra=dict(hinge='bottom', anim='pop'))
    # ---- the Bakery (h4), woken by Q05: the kringle sign swings down, the bell is lit
    h4 = MASKS['h4']
    hanging_sign('h4', 'h4-q05', h4['x'] - 1.75, 1.95, h4['z'] + 0.2, '#8E2F25', kringle_cut, '#F2D16B')
    shutters('h4', 'h4-q05', '#3E3A30', wins=[0])
    # ---- the Skipper's house (h2), woken by Q06: shutters open, the pennant is raised
    h2 = MASKS['h2']
    shutters('h2', 'h2-q06', '#1F3A5F')
    px = h2['x'] + 1.35
    sheet(rect(px, 0, 0.05, 4.2), '#E9E2D3', h2['z'] + 0.3, 'L5', role='flagpole', depth=0.03)
    sheet(circle(px + 0.025, 4.22, 0.05, 10), '#B98A45', h2['z'] + 0.3, 'L5', role='flagpole-knob', depth=0.02)
    vimpel = [(px + 0.05, 4.1), (px + 1.5, 3.98), (px + 1.3, 3.93), (px + 1.5, 3.86), (px + 0.05, 3.82)]
    sheet(vimpel, '#C6283E', h2['z'] + 0.31, 'L5', role='pennant', depth=0.006, shadow=False, tier='h2-q06', extra=dict(hinge='left', anim='pop'))
    sheet([(px + 0.05, 3.98), (px + 1.2, 3.96), (px + 0.05, 3.94)], '#E9E2D3', h2['z'] + 0.312, 'L5', role='pennant-stripe', depth=0.004, shadow=False, tier='h2-q06', extra=dict(hinge='left', anim='pop'))
    # ---- the trodden path: lying sheets on the snow, from the viewer to each lantern; footprints
    path = [(-0.2, 12), (0.6, 8.5), (0.35, 5.5), (0.15, 2.2)]
    wide = lambda pts, w: [(x0 - w, z0) for x0, z0 in pts] + [(x0 + w, z0) for x0, z0 in pts[::-1]]
    for i, (pts, w) in enumerate([(densify(path, 0.5), 0.55), (densify([(0.4, 3.0), (2.2, 1.8), (3.9, 0.8)], 0.5), 0.35), (densify([(0.0, 3.2), (-1.8, 2.0), (-3.6, 1.0)], 0.5), 0.35)]):
        jit = random.Random(70 + i)
        poly = [(x0 + jit.uniform(-0.04, 0.04), -z0) for x0, z0 in wide(pts, w)]   # stored as (x, -z): the sheet lies flat
        sheet(poly, '#C3D0E2', 0.004, 'L6', role='trodden-path', depth=0.003, shadow=False, extra=dict(plane='ground'))
    fp = random.Random(77)
    zz = 11.5
    while zz > 2.0:
        xx = 0.15 + 0.4 * math.sin(zz * 0.35)
        for side in (-1, 1):
            sx = xx + side * 0.1 + fp.uniform(-0.02, 0.02)
            sz = zz + (0.18 if side > 0 else 0)
            sheet([(sx + 0.045 * math.cos(a), -(sz + 0.08 * math.sin(a))) for a in [k / 10 * 2 * math.pi for k in range(10)]], '#A9B9D0', 0.006, 'L6', role='footprint', depth=0.002, shadow=False, extra=dict(plane='ground'))
        zz -= 0.75


# ---------------------------------------------------------------- writers
LAYERS = [
    ('L0', 'sky', -26.0, 'Painted sky card with moon. Not lit by the lantern.'),
    ('L1', 'far-mountains', -22.0, 'Far range with snow caps. Fog 60 %.'),
    ('L2', 'near-mountains', -17.0, 'Near range. Fog 40 %.'),
    ('L3', 'fjord', -12.0, 'Water, ripples, far shore with lit windows (district reward).'),
    ('L4', 'quay-edge', -5.5, 'Quay edge drift and back spruces.'),
    ('L5', 'street', -4.0, 'Six houses, light masks, tier 1 of the Lanternmaker\'s house.'),
    ('L6', 'street-props', 0.0, 'Snow banks, fence, barrels.'),
    ('L7', 'foreground', 6.0, 'Foreground spruce and drift. Never lit by projection.'),
]


def path_d(e):
    def ring(pts):
        return 'M' + ' L'.join(f'{x * 100:.1f},{-y * 100:.1f}' for x, y in pts) + ' Z'
    return ' '.join([ring(e['outline'])] + [ring(h) for h in e['holes']])


def write_svgs():
    for lid, name, _, note in LAYERS:
        els = sorted([e for e in ELEMS if e['layer'] == lid], key=lambda e: e['z'])
        body = []
        if lid == 'L0':
            body.append('<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#08111F"/><stop offset="0.55" stop-color="#16294A"/><stop offset="1" stop-color="#2F4F7C"/></linearGradient></defs>')
            body.append('<rect data-role="sky" x="-6500" y="-4600" width="13000" height="4600" fill="url(#sky)"/>')
            rnd = random.Random(9)
            for i in range(160):
                x, y = rnd.uniform(-6000, 6000), rnd.uniform(-4500, -1300)
                r = 3 if rnd.random() < 0.08 else 1.4
                body.append(f'<circle data-role="star" cx="{x:.0f}" cy="{y:.0f}" r="{r}" fill="#E9E2D3" opacity="{0.35 + rnd.random() * 0.55:.2f}"/>')
        for e in els:
            attrs = f'id="{e["id"]}" data-role="{e["role"]}" data-z="{e["z"]}" data-depth="{e["depth"]}" data-shadow="{int(e["shadow"])}"'
            if e.get('tier'):
                attrs += f' data-tier="{e["tier"]}"'
            if e.get('emissive'):
                attrs += ' data-emissive="1"'
            for k in ('hinge', 'anim', 'plane'):
                if e.get(k):
                    attrs += f' data-{k}="{e[k]}"'
            body.append(f'<path {attrs} fill="{e["color"]}" fill-rule="evenodd" d="{path_d(e)}"/>')
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2000 -1500 4000 1600" data-layer="{lid}" data-name="{name}">\n'
               f'<!-- Glasslys P3 · The Quay street · {lid} {name}. {note} Units: cm, y flipped (svg_y = -world_y*100). -->\n' + '\n'.join(body) + '\n</svg>\n')
        with open(os.path.join(OUT, f'{lid}-{name}.svg'), 'w') as fh:
            fh.write(svg)


def raster(scale=40, size=(1600, 640), x0=-20, ytop=16):
    """Orthographic paper render (front view) for review, plus mask PNGs."""
    W, H = size
    img = Image.new('RGB', (W, H), '#0E1A2B')
    d = ImageDraw.Draw(img)
    for y in range(H):   # sky gradient
        t = y / H
        c = (int(lerp(8, 47, t)), int(lerp(17, 79, t)), int(lerp(31, 124, t)))
        d.line([(0, y), (W, y)], fill=c)
    tx = lambda p: ((p[0] - x0) * scale, (ytop - p[1]) * scale)
    def poly(dr, e, fill):
        dr.polygon([tx(p) for p in e['outline']], fill=fill)
        for h in e['holes']:
            dr.polygon([tx(p) for p in h], fill=None)
    ground_done = False
    for e in sorted(ELEMS, key=lambda e: e['z']):
        if e['z'] > -3.0 and not ground_done:   # the lying snow sheet sits under the street layers
            d.rectangle([0, (ytop - 0.02) * scale, W, H], fill='#9FB0C8')
            ground_done = True
        if e.get('tier') and e.get('anim') != 'open' or e.get('plane'):
            continue
        # drop shadow (paper layer offset) then sheet, holes punched by redrawing the background behind them later
        if e['shadow'] and e['z'] > -13:
            sh = Image.new('L', (W, H), 0)
            ImageDraw.Draw(sh).polygon([((p[0] - x0) * scale + 6, (ytop - p[1]) * scale + 5) for p in e['outline']], fill=90)
            sh = sh.filter(ImageFilter.GaussianBlur(5))
            img.paste(Image.new('RGB', (W, H), '#08101C'), (0, 0), sh)
            d = ImageDraw.Draw(img)
        fog = max(0.0, min(0.65, (-e['z'] - 4) / 26))
        c = tuple(int(lerp(int(e['color'][i:i + 2], 16), v, fog)) for i, v in zip((1, 3, 5), (26, 45, 74)))
        m = Image.new('L', (W, H), 0)
        md = ImageDraw.Draw(m)
        md.polygon([tx(p) for p in e['outline']], fill=255)
        for h in e['holes']:
            md.polygon([tx(p) for p in h], fill=0)
        img.paste(Image.new('RGB', (W, H), c), (0, 0), m)
        # pale cut edge: one-pixel light rim on the upper-left
        edge = m.filter(ImageFilter.FIND_EDGES)
        img.paste(Image.new('RGB', (W, H), tuple(min(255, v + 40) for v in c)), (0, 0), edge.point(lambda v: 90 if v > 0 else 0))
        d = ImageDraw.Draw(img)
    # dark rooms behind window holes
    for rec in MASKS.values():
        for w in rec['windows']:
            x, y, ww, hh = w['rect']
            pass
    img.save(os.path.join(OUT, '..', '..', 'previews', 'diorama_front.png'))
    # light mask: every window, value = stagger order (for the shader's wake ramp)
    lm = Image.new('L', (W, H), 0)
    ld = ImageDraw.Draw(lm)
    for rec in MASKS.values():
        for w in rec['windows']:
            x, y, ww, hh = w['rect']
            ld.rectangle([tx((x, y + hh)), tx((x + ww, y))], fill=int(60 + 195 * w['order']))
    lm.save(os.path.join(OUT, 'masks', 'lightmask_windows.png'))
    # contact shadow masks per layer (blurred silhouette, multiply onto the layer behind)
    for lid, name, _, _ in LAYERS[3:]:
        sm = Image.new('L', (W // 2, H // 2), 0)
        sd = ImageDraw.Draw(sm)
        for e in ELEMS:
            if e['layer'] == lid and e['shadow'] and not e.get('tier'):
                sd.polygon([((p[0] - x0) * scale / 2, (ytop - p[1]) * scale / 2) for p in e['outline']], fill=255)
        sm.filter(ImageFilter.GaussianBlur(6)).save(os.path.join(OUT, 'masks', f'shadow_{lid}.png'))


def write_json():
    layers = [dict(id=l, name=n, z=z, note=note, file=f'{l}-{n}.svg', parallax=round(1 / (1 + max(0.0, 10 - z) / 10), 3)) for l, n, z, note in LAYERS]
    data = dict(
        name='The Quay - first street', units='metres, y up; SVG is cm with y flipped', version='p3-1',
        ground=dict(kind='plane', y=0, z_from=-6.2, z_to=12, color=P['snow'], material='paper/snow'),
        fog=dict(color='#1A2D4A', near=14, far=42),
        layers=layers,
        houses={k: v for k, v in MASKS.items()},
        tiers=TIERS,
        # Three-sided lanterns (k=3), matching the production boards l013/l101/l106 and the tech housing.
        # L1 is assembled from the three solved 4x4 panes of Q01-Q03; L4 stands opposite on the quay edge.
        lanterns=[dict(id='L1', name='The first lantern', center=[0.15, 1.5, 1.0], faces=3, face_size=0.7, wakes='h3', quests=['Q01', 'Q02', 'Q03'], sites=['first-window', 'first-pane', 'first-entrance']),
                  dict(id='L4', name='The quay lantern', center=[1.3, 1.35, 2.6], faces=3, face_size=0.7, wakes=None, quests=['Q04'], sites=['opposite-lantern']),
                  dict(id='L2', name='The bakery lantern', center=[3.6, 1.45, 0.5], faces=3, face_size=0.7, wakes='h4', quests=['Q05'], sites=['corner-window']),
                  dict(id='L3', name='The skipper\'s lantern', center=[-3.4, 1.45, 0.6], faces=3, face_size=0.7, wakes='h2', quests=['Q06'], sites=['joined-street'])],
        camera=dict(discover=dict(pos=[0, 2.6, 13.4], look=[0, 1.75, -3], fov_portrait=52, fov_landscape=38, pos_portrait=[0.2, 2.15, 10.2], look_portrait=[0.15, 2.05, -2.5]),
                    focus=dict(pos=[0.15, 1.55, 3.3], look=[0.15, 1.5, 1.0], fov_portrait=48, fov_landscape=34),
                    celebrate=dict(pos=[0, 3.2, 15.5], look=[0, 2.6, -4], fov_portrait=54, fov_landscape=40)),
        elements=len(ELEMS))
    with open(os.path.join(OUT, 'diorama.json'), 'w') as fh:
        json.dump(data, fh, indent=1)
    with open(os.path.join(OUT, 'elements.json'), 'w') as fh:
        json.dump(ELEMS, fh)


if __name__ == '__main__':
    build()
    write_svgs()
    write_json()
    raster()
    print(len(ELEMS), 'sheets;', {l: sum(1 for e in ELEMS if e['layer'] == l) for l, *_ in LAYERS}, 'tier1:', len(TIERS.get('h3-tier1', [])))
