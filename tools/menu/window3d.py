"""Chapter window standing in the splash world (aurora, mountains, mirror floor).
Based on window.py.

The chapter window of one family: arched leaded glass, one pane per chapter.

    LIT=5 HALF=0.5 python3 tools/menu/window.py 900 1350 48 out.png

LIT chapters are fully lit, chapter LIT+1 is filled to HALF, the rest are dark.
Each pane has a small roundel in the middle: the chapter's top board, bright once it is solved.
"""
import bpy, sys, math, os, random
from mathutils import Vector

W, H, SPP, OUT = int(sys.argv[-4]), int(sys.argv[-3]), int(sys.argv[-2]), sys.argv[-1]
LIT = int(os.environ.get('LIT', '5')); HALF = float(os.environ.get('HALF', '0.5'))
N = int(os.environ.get('N', '14'))
# MODE: preview (one finished picture), state (layer: chapters 1..LIT lit, no current/next marks),
# alllit (every pane lit, no numerals), rim (every pane dark with the next-to-open glow, no numerals),
# num (only the bright numerals, on a transparent background)
MODE = os.environ.get('MODE', 'preview')
if MODE == 'alllit':
    LIT = N
if MODE in ('state', 'alllit', 'rim', 'num'):
    HALF = 0.0
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
rnd = random.Random(7)

# ---------- layout ----------
HW, Y0, Y1, AC = 3.2, -4.9, 4.9, 1.7          # half width, bottom, top, arch centre
ARCH = [(-HW, Y0), (HW, Y0)] + [(HW * math.cos(a), AC + HW * math.sin(a)) for a in [i * math.pi / 40 for i in range(41)]]
# Rows of NC panes and the arch on top as ARCHN panes (1 or 2): NC*ROWS + ARCHN = N.
# Klassisk (7) and the 14-pane study keep their hand-tuned rows; other counts get even rows.
if N == 14:
    NC, ROWS, ARCHN = 3, 4, 2
elif N == 7:
    NC, ROWS, ARCHN = 2, 3, 1
else:
    NC, ROWS, ARCHN = next((c, (N - a) // c, a) for c in (2, 3, 4) for a in (1, 2) if (N - a) % c == 0 and (N - a) // c <= 6 and (c, a) != (3, 1))
if N == 14:
    YS = [Y0, -2.95, -1.05, 0.8, 2.55, Y1 + 0.5]
elif N == 7:
    YS = [Y0, -2.35, 0.0, 2.2, Y1 + 0.5]
else:
    YS = [Y0 + (2.2 - Y0) * r / ROWS for r in range(ROWS + 1)] + [Y1 + 0.5]
JX, JY = (0.42, 0.3) if ROWS <= 4 else (0.32, 0.18)
V = []
for r, y in enumerate(YS):
    row = []
    for c in range(NC + 1):
        ex, ey = c in (0, NC), r in (0, len(YS) - 1)
        row.append((-HW + 2 * HW * c / NC + (0 if ex else rnd.uniform(-JX, JX)), y + (0 if ey else rnd.uniform(-JY, JY))))
    V.append(row)
quads = []
for r in range(ROWS):
    for c in range(NC):
        quads.append([V[r][c], V[r][c + 1], V[r + 1][c + 1], V[r + 1][c]])
R_, T_ = ROWS, ROWS + 1
if ARCHN == 1:
    quads.append(V[R_] + [V[T_][NC], V[T_][0]])
else:  # split at the middle of the top row
    if NC % 2 == 0:
        mid = V[R_][NC // 2]
        left, right = V[R_][:NC // 2 + 1], V[R_][NC // 2:]
    else:
        a, b = V[R_][NC // 2], V[R_][NC // 2 + 1]
        mid = ((a[0] + b[0]) / 2 + 0.1, (a[1] + b[1]) / 2)
        left, right = V[R_][:NC // 2 + 1] + [mid], [mid] + V[R_][NC // 2 + 1:]
    quads.append(left + [(0.15, Y1 + 0.5), V[T_][0]])
    quads.append(right + [V[T_][NC], (0.15, Y1 + 0.5)])


def clip(poly, clipper):
    """Sutherland-Hodgman against a convex clipper (counter-clockwise)."""
    def inside(p, a, b):
        return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0

    def cross(p, q, a, b):
        x1, y1, x2, y2, x3, y3, x4, y4 = *p, *q, *a, *b
        d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4)
        t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d
        return (x1 + t * (x2 - x1), y1 + t * (y2 - y1))
    out = poly
    for i in range(len(clipper)):
        a, b = clipper[i], clipper[(i + 1) % len(clipper)]
        inp, out = out, []
        for j in range(len(inp)):
            p, q = inp[j], inp[(j + 1) % len(inp)]
            if inside(q, a, b):
                if not inside(p, a, b):
                    out.append(cross(p, q, a, b))
                out.append(q)
            elif inside(p, a, b):
                out.append(cross(p, q, a, b))
    return out


PANES = [clip(q, ARCH) for q in quads]
# colour journey: ice, lavender, rose, peach, warm
PAL = [(0.08, 0.28, 0.95), (0.22, 0.16, 0.92), (0.45, 0.1, 0.85), (0.72, 0.08, 0.62), (0.9, 0.1, 0.32), (0.95, 0.32, 0.08), (0.98, 0.6, 0.06)]


def tint(k):
    x = k / (N - 1) * (len(PAL) - 1); i = min(len(PAL) - 2, int(x)); f = x - i
    return tuple(a + (b - a) * f for a, b in zip(PAL[i], PAL[i + 1]))


def centroid(p):
    return (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p))


# ---------- materials ----------
def mat(name, **k):
    m = bpy.data.materials.new(name); b = m.node_tree.nodes['Principled BSDF']
    for key, v in k.items():
        b.inputs[key].default_value = v
    return m, m.node_tree, b


def glass(t, seed, poly, fill, roundel=False, rim=False):
    m, nt, b = mat('glass%d%s' % (seed, 'r' if roundel else ''), **{'Transmission Weight': 0.85, 'Roughness': 0.08, 'IOR': 1.45,
                                                                    'Coat Weight': 1.0, 'Coat Roughness': 0.03})
    n = nt.nodes; L = nt.links
    tc = n.new('ShaderNodeTexCoord')
    tx = n.new('ShaderNodeTexNoise'); tx.noise_dimensions = '4D'; tx.inputs['W'].default_value = seed
    tx.inputs['Scale'].default_value = 1.6; tx.inputs['Detail'].default_value = 6
    vo = n.new('ShaderNodeTexVoronoi'); vo.feature = 'SMOOTH_F1'; vo.inputs['Scale'].default_value = 1.4
    sd = n.new('ShaderNodeTexVoronoi'); sd.inputs['Scale'].default_value = 9
    sdm = n.new('ShaderNodeMapRange'); sdm.inputs['From Max'].default_value = 0.08; sdm.inputs['To Min'].default_value = -0.6; sdm.inputs['To Max'].default_value = 0
    for x in (tx, vo, sd):
        L.new(tc.outputs['Object'], x.inputs['Vector'])
    L.new(sd.outputs['Distance'], sdm.inputs['Value'])
    a1 = n.new('ShaderNodeMath'); a1.operation = 'ADD'; L.new(tx.outputs[0], a1.inputs[0]); L.new(vo.outputs[0], a1.inputs[1])
    a2 = n.new('ShaderNodeMath'); a2.operation = 'ADD'; L.new(a1.outputs[0], a2.inputs[0]); L.new(sdm.outputs[0], a2.inputs[1])
    if roundel:  # concentric ripples of a spun roundel
        cx, cy = centroid(poly)
        dv = n.new('ShaderNodeVectorMath'); dv.operation = 'DISTANCE'; dv.inputs[1].default_value = (cx, cy, 0)
        L.new(tc.outputs['Object'], dv.inputs[0])
        wv = n.new('ShaderNodeMath'); wv.operation = 'SINE'
        sc_ = n.new('ShaderNodeMath'); sc_.operation = 'MULTIPLY'; sc_.inputs[1].default_value = 70
        L.new(dv.outputs['Value'], sc_.inputs[0]); L.new(sc_.outputs[0], wv.inputs[0])
        a2 = a1
    bm = n.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = 0.3; bm.inputs['Distance'].default_value = 0.05
    L.new(a2.outputs[0], bm.inputs['Height']); L.new(bm.outputs[0], b.inputs['Normal']); L.new(bm.outputs[0], b.inputs['Coat Normal'])
    cn = n.new('ShaderNodeTexNoise'); cn.inputs['Scale'].default_value = 1.1; cn.inputs['Detail'].default_value = 7; cn.inputs['Distortion'].default_value = 0.4
    cmap = n.new('ShaderNodeMapping'); cmap.inputs['Scale'].default_value = (1.0, 2.6, 1.0); cmap.inputs['Rotation'].default_value = (0, 0, seed * 0.7)
    L.new(tc.outputs['Object'], cmap.inputs[0])
    L.new(cmap.outputs[0], cn.inputs['Vector'])
    cr = n.new('ShaderNodeValToRGB')
    dim = 1.0 if fill > 0 else 0.22
    cr.color_ramp.elements[0].color = (*[x * 0.55 * dim for x in t], 1); cr.color_ramp.elements[1].color = (*[min(1, x * 1.12) * dim for x in t], 1)
    cr.color_ramp.elements[0].position = 0.3; cr.color_ramp.elements[1].position = 0.75
    L.new(cn.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], b.inputs['Base Color'])
    if fill == 0 and rim:  # next to open: warm light seeping in from the edges
        cx, cy = centroid(poly)
        size = max(max(p[0] for p in poly) - min(p[0] for p in poly), max(p[1] for p in poly) - min(p[1] for p in poly))
        vm = n.new('ShaderNodeVectorMath'); vm.operation = 'DISTANCE'; vm.inputs[1].default_value = (cx, cy, 0)
        L.new(tc.outputs['Object'], vm.inputs[0])
        rr = n.new('ShaderNodeMapRange'); rr.interpolation_type = 'SMOOTHSTEP'
        rr.inputs['From Min'].default_value = size * 0.3; rr.inputs['From Max'].default_value = size * 0.62
        rr.inputs['To Min'].default_value = 0.06; rr.inputs['To Max'].default_value = 0.32
        L.new(vm.outputs['Value'], rr.inputs['Value']); L.new(rr.outputs[0], b.inputs['Emission Strength'])
        b.inputs['Emission Color'].default_value = (*tuple(0.5 * w + 0.5 * x for w, x in zip((1, 0.75, 0.45), t)), 1)
        return m
    if fill == 0:
        b.inputs['Emission Color'].default_value = (*t, 1); b.inputs['Emission Strength'].default_value = 0.03
        return m
    sep = n.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
    ymin, ymax = min(p[1] for p in poly), max(p[1] for p in poly)
    line = ymin + (ymax - ymin) * fill
    wn = n.new('ShaderNodeTexNoise'); wn.inputs['Scale'].default_value = 0.6; L.new(tc.outputs['Object'], wn.inputs['Vector'])
    wm = n.new('ShaderNodeMath'); wm.operation = 'MULTIPLY_ADD'; wm.inputs[1].default_value = 0.9; wm.inputs[2].default_value = -0.45
    L.new(wn.outputs[0], wm.inputs[0])
    wa = n.new('ShaderNodeMath'); wa.operation = 'ADD'; L.new(sep.outputs[1], wa.inputs[0]); L.new(wm.outputs[0], wa.inputs[1])
    mr = n.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'
    mr.inputs['From Min'].default_value = line + 0.7 if fill < 1 else ymax + 3
    mr.inputs['From Max'].default_value = line - 0.4 if fill < 1 else ymax + 2
    L.new(wa.outputs[0], mr.inputs['Value'])
    cx, cy = centroid(poly)
    size = max(max(p[0] for p in poly) - min(p[0] for p in poly), ymax - ymin)
    vm = n.new('ShaderNodeVectorMath'); vm.operation = 'DISTANCE'; vm.inputs[1].default_value = (cx, cy, 0)
    L.new(tc.outputs['Object'], vm.inputs[0])
    rad = n.new('ShaderNodeMapRange'); rad.interpolation_type = 'SMOOTHSTEP'
    rad.inputs['From Max'].default_value = size * 0.75
    rad.inputs['To Min'].default_value = 2.4; rad.inputs['To Max'].default_value = 0.75
    L.new(vm.outputs['Value'], rad.inputs['Value'])
    tex = n.new('ShaderNodeMapRange'); tex.inputs['To Min'].default_value = 0.15; tex.inputs['To Max'].default_value = 2.1
    dp = n.new('ShaderNodeTexVoronoi'); dp.feature = 'SMOOTH_F1'; dp.inputs['Scale'].default_value = 3.2
    L.new(tc.outputs['Object'], dp.inputs['Vector'])
    mixd = n.new('ShaderNodeMath'); mixd.operation = 'MULTIPLY_ADD'; mixd.inputs[1].default_value = -0.45
    L.new(dp.outputs['Distance'], mixd.inputs[0]); L.new(cn.outputs[0], mixd.inputs[2])
    sub = n.new('ShaderNodeMath'); sub.operation = 'SUBTRACT'; sub.inputs[1].default_value = -0.25
    L.new(mixd.outputs[0], sub.inputs[0])
    L.new(sub.outputs[0], tex.inputs['Value'])
    m1 = n.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'; L.new(mr.outputs[0], m1.inputs[0]); L.new(rad.outputs[0], m1.inputs[1])
    m2 = n.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; L.new(m1.outputs[0], m2.inputs[0]); L.new(tex.outputs[0], m2.inputs[1])
    L.new(m2.outputs[0], b.inputs['Emission Strength'])
    hot = n.new('ShaderNodeValToRGB')
    sat = tuple(max(0, (x - 0.5 * min(t)) / (1 - 0.5 * min(t))) for x in t)
    warm = tuple(0.32 * w + 0.68 * x for w, x in zip((1, 0.85, 0.62), t))
    hot.color_ramp.elements[0].color = (*sat, 1); hot.color_ramp.elements[1].color = (*(warm if not roundel else (1, 0.95, 0.9)), 1)
    nr = n.new('ShaderNodeMapRange'); nr.inputs['From Max'].default_value = rad.inputs['To Min'].default_value
    L.new(rad.outputs[0], nr.inputs['Value']); L.new(nr.outputs[0], hot.inputs[0]); L.new(hot.outputs[0], b.inputs['Emission Color'])
    return m


def ngon(name, pts, z, m, thick):
    me = bpy.data.meshes.new(name); me.from_pydata([(x, y, z) for x, y in pts], [], [list(range(len(pts)))]); me.update()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m)
    s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = thick
    return o



brass, _, _ = mat('brass', **{'Base Color': (0.55, 0.36, 0.14, 1), 'Metallic': 1.0, 'Roughness': 0.22})
dark, _, _ = mat('socket', **{'Base Color': (0.012, 0.013, 0.02, 1), 'Roughness': 0.35})
PARTS = []


def keep(o):
    PARTS.append(o); return o


def inset(poly, d):
    cx, cy = centroid(poly); out = []
    n = len(poly)
    for i in range(n):
        p0, p1, p2 = poly[i - 1], poly[i], poly[(i + 1) % n]
        def nrm(a, b):
            dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy); return (-dy / l, dx / l)
        n1, n2 = nrm(p0, p1), nrm(p1, p2); mx, my = n1[0] + n2[0], n1[1] + n2[1]; ml = math.hypot(mx, my)
        k = d / max(0.3, (mx * n1[0] + my * n1[1]) / ml)
        out.append((p1[0] + mx / ml * k, p1[1] + my / ml * k))
    return out


def block(name, pts, m, z0, z1, bev):
    n = len(pts)
    vs = [(x, y, z0) for x, y in pts] + [(x, y, z1) for x, y in pts]
    fs = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m)
    if bev:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 6; b.limit_method = 'NONE'
    for f in me.polygons:
        f.use_smooth = True
    return keep(o)


# dark socket behind the whole window, like the lantern's inner wall
block('back', ARCH, dark, -0.35, -0.3, 0)
for k, poly in enumerate(PANES):
    ch = k + 1
    fill = 1.0 if ch <= LIT else (HALF if ch == LIT + 1 else 0.0)
    g = block('pane%d' % k, inset(poly, 0.11), glass(tint(k), k, poly, fill, rim=(MODE == 'rim' or (MODE == 'preview' and ch == LIT + 2))), -0.12, 0.12, 0.07)
    g.visible_shadow = False


def bar(a, b, w, h, name):
    ax, ay = a; bx, by = b
    dx, dy = bx - ax, by - ay; ln = math.hypot(dx, dy); ux, uy = dx / ln, dy / ln; nx, ny = -uy, ux
    e = w * 0.5; p0 = (ax - ux * e, ay - uy * e); p1 = (bx + ux * e, by + uy * e)
    pts = [(p0[0] - nx * w / 2, p0[1] - ny * w / 2), (p1[0] - nx * w / 2, p1[1] - ny * w / 2), (p1[0] + nx * w / 2, p1[1] + ny * w / 2), (p0[0] + nx * w / 2, p0[1] + ny * w / 2)]
    return block(name, pts, brass, -0.16, h, min(w, h) * 0.3)


edges = set()
for poly in PANES:
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]
        edges.add(tuple(sorted([(round(a[0], 3), round(a[1], 3)), (round(b[0], 3), round(b[1], 3))])))
for i, (a, b) in enumerate(edges):
    bar(a, b, 0.09, 0.15, 'e%d' % i)
# heavy brass frame: two stepped rings
def ringb(o_, i_, z0, z1, name):
    n = len(o_); vs = [(*p, z0) for p in o_] + [(*p, z0) for p in i_] + [(*p, z1) for p in o_] + [(*p, z1) for p in i_]
    fs = []
    for i in range(n):
        j = (i + 1) % n
        fs += [(i, j, n + j, n + i), (2 * n + i, 3 * n + i, 3 * n + j, 2 * n + j), (i, 2 * n + i, 2 * n + j, j), (n + i, n + j, 3 * n + j, 3 * n + i)]
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(brass)
    b = o.modifiers.new('b', 'BEVEL'); b.width = 0.03; b.segments = 4
    for f in me.polygons:
        f.use_smooth = True
    return keep(o)
ringb(inset(ARCH, -0.5), inset(ARCH, -0.22), -0.4, 0.2, 'frameA')
ringb(inset(ARCH, -0.22), inset(ARCH, 0.03), -0.3, 0.3, 'frameB')
# plinth the window stands on
block('plinth', [(-HW - 0.9, Y0 - 0.9), (HW + 0.9, Y0 - 0.9), (HW + 0.9, Y0 - 0.5), (-HW - 0.9, Y0 - 0.5)], brass, -0.9, 0.7, 0.05)

# chapter numerals, etched into each pane: bright on lit glass, faint frost on dark glass
FONT = bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nunito600.ttf'))
SEL = int(os.environ.get('SEL', '0'))
for k, poly in enumerate(PANES):
    ch = k + 1
    A_ = cx_ = cy_ = 0.0
    for i in range(len(poly)):
        (x0, y0), (x1, y1) = poly[i], poly[(i + 1) % len(poly)]
        cr_ = x0 * y1 - x1 * y0; A_ += cr_; cx_ += (x0 + x1) * cr_; cy_ += (y0 + y1) * cr_
    cx, cy = cx_ / (3 * A_), cy_ / (3 * A_)
    cx *= 0.9
    if k >= NC * ROWS:
        cy -= 0.2
    if MODE in ('alllit', 'rim'):
        continue
    cu = bpy.data.curves.new('num%d' % k, 'FONT'); cu.body = str(ch); cu.font = FONT; cu.size = 0.95 if NC == 2 and ROWS <= 4 else 0.8 if NC <= 3 else 0.62
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = 0.006
    o = bpy.data.objects.new('num%d' % k, cu); sc.collection.objects.link(o); o.location = (cx, cy, 0.125)
    nm = bpy.data.materials.new('nm%d' % k); nt = nm.node_tree; nt.nodes.clear()
    open_ = ch <= LIT + 1 if MODE == 'preview' else ch <= LIT
    if MODE == 'num':
        open_ = True
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (1, 0.95, 0.88, 1)
    e.inputs[1].default_value = (3.0 if ch == LIT + 1 else (0.55 if ch == LIT + 2 else 0.14)) if MODE == 'preview' else (3.0 if MODE == 'num' else 0.14)
    if ch <= LIT and MODE != 'num':  # lit glass: the numeral is an etched shadow in the light
        e.inputs[0].default_value = (0.09, 0.03, 0.06, 1); e.inputs[1].default_value = 1.0
    tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader')
    mx.inputs[0].default_value = 0.8 if open_ else 0.55
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(e.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
    cu.materials.append(nm); o.visible_shadow = False
    keep(o)

# stand it up: local XY becomes the vertical plane facing the camera
S = 0.62
root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
root.rotation_euler = (math.radians(90), 0, math.radians(-14)); root.scale = (S, S, S)
root.location = (0, 0, -(Y0 - 0.9) * S)
for o in PARTS:
    o.parent = root

# ---------- the splash world ----------
zmin = 0.0
fl, fnt, fb = mat('floor', **{'Base Color': (0.02, 0.03, 0.05, 1), 'Roughness': 0.035})
_n = fnt.nodes; _w = _n.new('ShaderNodeTexWave'); _w.wave_type = 'BANDS'; _w.bands_direction = 'Y'; _w.inputs['Scale'].default_value = 0.9
_w.inputs['Distortion'].default_value = 6; _w.inputs['Detail'].default_value = 4
_nz = _n.new('ShaderNodeTexNoise'); _nz.inputs['Scale'].default_value = 3
_bm = _n.new('ShaderNodeBump'); _bm.inputs['Strength'].default_value = 0.08; _bm.inputs['Distance'].default_value = 0.2
_mx = _n.new('ShaderNodeMath'); _mx.operation = 'ADD'; fnt.links.new(_w.outputs[1], _mx.inputs[0]); fnt.links.new(_nz.outputs[0], _mx.inputs[1])
fnt.links.new(_mx.outputs[0], _bm.inputs['Height']); fnt.links.new(_bm.outputs[0], fb.inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -0.02)); bpy.context.object.data.materials.append(fl)


def emissive_img(name, path, strength, alpha=False):
    m = bpy.data.materials.new(name); nt = m.node_tree; nt.nodes.clear()
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load(path); tx.extension = 'EXTEND'
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs[1].default_value = strength; nt.links.new(tx.outputs[0], em.inputs[0])
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    if alpha:
        tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(tx.outputs[1], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
    else:
        nt.links.new(em.outputs[0], out.inputs[0])
    return m


PG = float(os.environ['PG']) if 'PG' in os.environ else min(1.0, LIT / N)  # family progress: frame and surroundings brighten with it
CAM = Vector((4.6, -14.5, 3.0)); DIR = Vector((-4.6, 14.5, 0)).normalized()


def card(m, dist, width, aspect, bottom):
    c = CAM * Vector((1, 1, 0)) + DIR * dist; h = width * aspect
    bpy.ops.mesh.primitive_plane_add(size=1, location=(c.x, c.y, bottom + h / 2), rotation=(math.radians(90), 0, math.atan2(-DIR.x, DIR.y)))
    o = bpy.context.object; o.scale = (width, h, 1); o.data.materials.append(m); o.visible_shadow = False
    return o


A = '/home/claude/lantern4/'
card(emissive_img('sky', A + 'sky.png', 1.1 + 0.7 * PG), 170, 260, 1800 / 2400, -40)
card(emissive_img('far', A + 'mtn_far.png', 0.7 + 0.6 * PG, True), 150, 230, 1800 / 2400, -(1 - 0.86) * 230 * 0.75)
card(emissive_img('near', A + 'mtn_near.png', 0.4 + 0.5 * PG, True), 110, 150, 1800 / 2400, -(1 - 0.95) * 150 * 0.75)


# warm glow that rises on the horizon behind the window as the family is completed
gm = bpy.data.materials.new('glowband'); nt = gm.node_tree; nt.nodes.clear()
tc = nt.nodes.new('ShaderNodeTexCoord')
sub_ = nt.nodes.new('ShaderNodeVectorMath'); sub_.operation = 'SUBTRACT'; sub_.inputs[1].default_value = (0.5, 0.32, 0)
mul_ = nt.nodes.new('ShaderNodeVectorMath'); mul_.operation = 'MULTIPLY'; mul_.inputs[1].default_value = (1.9, 2.6, 0)
ln_ = nt.nodes.new('ShaderNodeVectorMath'); ln_.operation = 'LENGTH'
nt.links.new(tc.outputs['UV'], sub_.inputs[0]); nt.links.new(sub_.outputs[0], mul_.inputs[0]); nt.links.new(mul_.outputs[0], ln_.inputs[0])
inv = nt.nodes.new('ShaderNodeMapRange'); inv.inputs['From Min'].default_value = 0; inv.inputs['From Max'].default_value = 1; inv.inputs['To Min'].default_value = 1; inv.inputs['To Max'].default_value = 0
nt.links.new(ln_.outputs['Value'], inv.inputs['Value'])
pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 2.0; nt.links.new(inv.outputs[0], pw.inputs[0])
em_ = nt.nodes.new('ShaderNodeEmission'); em_.inputs[0].default_value = (1, 0.45, 0.17, 1)
st_ = nt.nodes.new('ShaderNodeMath'); st_.operation = 'MULTIPLY'; st_.inputs[1].default_value = 1.15 * PG ** 1.5
nt.links.new(pw.outputs[0], st_.inputs[0]); nt.links.new(st_.outputs[0], em_.inputs[1])
tr_ = nt.nodes.new('ShaderNodeBsdfTransparent'); ad = nt.nodes.new('ShaderNodeAddShader'); out_ = nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(tr_.outputs[0], ad.inputs[0]); nt.links.new(em_.outputs[0], ad.inputs[1]); nt.links.new(ad.outputs[0], out_.inputs[0])
card(gm, 128, 200, 0.5, -30)


def area(loc, e, s_, c, tgt=(0, 0, 3)):
    bpy.ops.object.light_add(type='AREA', location=loc); a = bpy.context.object; a.data.energy = e; a.data.size = s_; a.data.color = c
    a.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); a.visible_transmission = False; return a


area((-9, -10, 10), 2200, 8, (0.8, 0.86, 1.0)).visible_glossy = False
area((-14, -4, 6), 900, 3, (0.85, 0.9, 1.0)); area((10, 9, 14), 5000, 8, (0.4, 0.55, 1.0))
area((-3, -10, 20), 500, 6, (1, 0.85, 0.7)).visible_glossy = False
# warm light behind the lit glass so the brass catches it
bpy.ops.object.light_add(type='POINT', location=(0.5, 1.2, 2.2)); L = bpy.context.object
L.data.energy = 200 + 1800 * PG; L.data.color = (1, 0.75, 0.45); L.data.shadow_soft_size = 1.5; L.visible_glossy = False; L.visible_transmission = False
# warm light that grows with progress: on the frame from the front and in a pool on the floor
bpy.ops.object.light_add(type='SPOT', location=(3.2, -7.5, 5.2)); sp_ = bpy.context.object
sp_.data.energy = 7000 * PG ** 1.2 + 1; sp_.data.color = (1, 0.8, 0.55); sp_.data.spot_size = math.radians(24); sp_.data.spot_blend = 0.6
sp_.data.shadow_soft_size = 0.8; sp_.visible_transmission = False
sp_.rotation_euler = (Vector((0, 0, 4.2)) - sp_.location).to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); sc.world = w; w.node_tree.nodes['Background'].inputs[0].default_value = (0.01 + 0.012 * PG, 0.02 + 0.008 * PG, 0.035, 1)

# warm reflector behind the camera, seen only in the brass: the frame warms up with progress
rm_ = bpy.data.materials.new('reflector'); nt = rm_.node_tree; nt.nodes.clear()
e2 = nt.nodes.new('ShaderNodeEmission'); e2.inputs[0].default_value = (1, 0.7, 0.4, 1); e2.inputs[1].default_value = 0.05 + 2.4 * PG ** 1.3
o2 = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e2.outputs[0], o2.inputs[0])
bpy.ops.mesh.primitive_plane_add(size=1, location=(CAM.x * 1.6, CAM.y * 1.6, 5), rotation=(math.radians(90), 0, math.atan2(-DIR.x, DIR.y)))
rf = bpy.context.object; rf.scale = (26, 14, 1); rf.data.materials.append(rm_); rf.visible_camera = False; rf.visible_shadow = False
rf.visible_diffuse = False
bpy.ops.object.camera_add(location=CAM); cam = bpy.context.object; sc.camera = cam; cam.data.lens = 30
cam.rotation_euler = (Vector((0, 0, 3.9)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.dof.use_dof = True; cam.data.dof.focus_distance = (cam.location - Vector((0, 0, 3))).length - 0.5; cam.data.dof.aperture_fstop = 1.4
sc.render.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 10; sc.cycles.transmission_bounces = 10; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.view_settings.exposure = -0.2
sc.render.filepath = OUT
if MODE == 'bg':  # the landscape alone, for families that have no window yet
    for o in PARTS:
        o.hide_render = True
    for o in sc.objects:
        if o.parent is root:
            o.hide_render = True
if MODE == 'num':
    sc.render.film_transparent = True
    for o in sc.objects:
        if o.type in ('MESH', 'CURVE') and not o.name.startswith('num'):
            o.hide_render = True
    sc.render.image_settings.color_mode = 'RGBA'
if os.environ.get('PROJ'):
    import json
    from bpy_extras.object_utils import world_to_camera_view
    bpy.context.view_layer.update()
    M = root.matrix_world; res = []
    for poly in PANES:
        pts = []
        for x, y in poly:
            q = world_to_camera_view(sc, cam, M @ Vector((x, y, 0.12)))
            pts.append((round(q.x, 4), round(1 - q.y, 4)))
        res.append(pts)
    json.dump(res, open(os.environ['PROJ'], 'w'))
    sys.exit(0)
bpy.ops.render.render(write_still=True)
