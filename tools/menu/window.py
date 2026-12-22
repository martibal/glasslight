"""The chapter window of one family: arched leaded glass, one pane per chapter.

    LIT=5 HALF=0.5 python3 tools/menu/window.py 900 1350 48 out.png

LIT chapters are fully lit, chapter LIT+1 is filled to HALF, the rest are dark.
Each pane has a small roundel in the middle: the chapter's top board, bright once it is solved.
"""
import bpy, sys, math, os, random
from mathutils import Vector

W, H, SPP, OUT = int(sys.argv[-4]), int(sys.argv[-3]), int(sys.argv[-2]), sys.argv[-1]
LIT = int(os.environ.get('LIT', '5')); HALF = float(os.environ.get('HALF', '0.5'))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
rnd = random.Random(7)

# ---------- layout ----------
HW, Y0, Y1, AC = 3.2, -4.9, 4.9, 1.7          # half width, bottom, top, arch centre
ARCH = [(-HW, Y0), (HW, Y0)] + [(HW * math.cos(a), AC + HW * math.sin(a)) for a in [i * math.pi / 40 for i in range(41)]]
YS = [Y0, -2.95, -1.05, 0.8, 2.55, Y1 + 0.5]
V = []
for r, y in enumerate(YS):
    row = []
    for c in range(4):
        ex, ey = c in (0, 3), r in (0, 5)
        row.append((-HW + 2 * HW * c / 3 + (0 if ex else rnd.uniform(-0.42, 0.42)), y + (0 if ey else rnd.uniform(-0.3, 0.3))))
    V.append(row)
quads = []
for r in range(4):
    for c in range(3):
        quads.append([V[r][c], V[r][c + 1], V[r + 1][c + 1], V[r + 1][c]])
mid = ((V[4][1][0] + V[4][2][0]) / 2 + 0.1, (V[4][1][1] + V[4][2][1]) / 2)
quads.append([V[4][0], V[4][1], mid, (0.15, Y1 + 0.5), V[5][0]])
quads.append([mid, V[4][2], V[4][3], V[5][3], (0.15, Y1 + 0.5)])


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
PAL = [(0.36, 0.52, 0.95), (0.46, 0.46, 0.95), (0.58, 0.42, 0.92), (0.74, 0.42, 0.80), (0.88, 0.48, 0.62), (0.95, 0.58, 0.48), (0.96, 0.68, 0.42)]


def tint(k):
    x = k / 13 * (len(PAL) - 1); i = min(len(PAL) - 2, int(x)); f = x - i
    return tuple(a + (b - a) * f for a, b in zip(PAL[i], PAL[i + 1]))


def centroid(p):
    return (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p))


# ---------- materials ----------
def mat(name, **k):
    m = bpy.data.materials.new(name); b = m.node_tree.nodes['Principled BSDF']
    for key, v in k.items():
        b.inputs[key].default_value = v
    return m, m.node_tree, b


def glass(t, seed, poly, fill, roundel=False):
    m, nt, b = mat('glass%d%s' % (seed, 'r' if roundel else ''), **{'Transmission Weight': 1.0, 'Roughness': 0.1, 'IOR': 1.52,
                                                                    'Coat Weight': 0.3, 'Coat Roughness': 0.02})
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
    dim = 1.0 if fill > 0 else 0.5
    cr.color_ramp.elements[0].color = (*[x * 0.55 * dim for x in t], 1); cr.color_ramp.elements[1].color = (*[min(1, x * 1.12) * dim for x in t], 1)
    cr.color_ramp.elements[0].position = 0.3; cr.color_ramp.elements[1].position = 0.75
    L.new(cn.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], b.inputs['Base Color'])
    if fill == 0:
        b.inputs['Emission Color'].default_value = (*t, 1); b.inputs['Emission Strength'].default_value = 0.014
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
    rad.inputs['To Min'].default_value = 1.4 if roundel else 0.85; rad.inputs['To Max'].default_value = 0.05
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
    warm = tuple(0.22 * w + 0.78 * x for w, x in zip((1, 0.92, 0.85), t))
    hot.color_ramp.elements[0].color = (*sat, 1); hot.color_ramp.elements[1].color = (*(warm if not roundel else (1, 0.95, 0.9)), 1)
    nr = n.new('ShaderNodeMapRange'); nr.inputs['From Max'].default_value = rad.inputs['To Min'].default_value
    L.new(rad.outputs[0], nr.inputs['Value']); L.new(nr.outputs[0], hot.inputs[0]); L.new(hot.outputs[0], b.inputs['Emission Color'])
    return m


def ngon(name, pts, z, m, thick):
    me = bpy.data.meshes.new(name); me.from_pydata([(x, y, z) for x, y in pts], [], [list(range(len(pts)))]); me.update()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m)
    s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = thick
    return o


lead, lnt, lb = mat('lead', **{'Base Color': (0.075, 0.072, 0.07, 1), 'Metallic': 0.9, 'Roughness': 0.42})
_n = lnt.nodes.new('ShaderNodeTexNoise'); _n.inputs['Scale'].default_value = 18; _n.inputs['Detail'].default_value = 8
_b = lnt.nodes.new('ShaderNodeBump'); _b.inputs['Strength'].default_value = 0.3; _b.inputs['Distance'].default_value = 0.01
lnt.links.new(_n.outputs[0], _b.inputs['Height']); lnt.links.new(_b.outputs[0], lb.inputs['Normal'])
_r = lnt.nodes.new('ShaderNodeMapRange'); _r.inputs['To Min'].default_value = 0.3; _r.inputs['To Max'].default_value = 0.6
lnt.links.new(_n.outputs[0], _r.inputs['Value']); lnt.links.new(_r.outputs[0], lb.inputs['Roughness'])
solder, _, _ = mat('solder', **{'Base Color': (0.2, 0.19, 0.18, 1), 'Metallic': 1.0, 'Roughness': 0.25})


def came(points, width, name, closed=False, z=0.05):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = width; cu.bevel_resolution = 6
    sp = cu.splines.new('POLY'); sp.points.add(len(points) - 1)
    for k, p in enumerate(points):
        sp.points[k].co = (p[0], p[1], z, 1)
    sp.use_cyclic_u = closed
    o = bpy.data.objects.new(name, cu); sc.collection.objects.link(o); cu.materials.append(lead)
    o.scale = (1, 1, 0.28)
    return o


# ---------- build ----------
for k, poly in enumerate(PANES):
    ch = k + 1
    fill = 1.0 if ch <= LIT else (HALF if ch == LIT + 1 else 0.0)
    t = tint(k)
    ngon('pane%d' % k, poly, 0.0, glass(t, k, poly, fill), 0.07)
    cx, cy = centroid(poly)
    ring = [(cx + 0.17 * math.cos(a), cy + 0.3 * math.sin(a)) for a in [i * math.pi / 24 for i in range(48)]]
    pass  # ngon('roundel%d' % k, ring, 0.075, glass(tuple(0.5 + 0.5 * x for x in t), k + 50, ring, 1.0 if ch <= LIT else 0.0, True), 0.06)

edges = {}
for poly in PANES:
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]
        key = tuple(sorted([(round(a[0], 3), round(a[1], 3)), (round(b[0], 3), round(b[1], 3))]))
        edges[key] = edges.get(key, 0) + 1

# blackened bronze: thin flat cames with a soft crown, mitred by overlap, no solder blobs
bronze, bnt, bb = mat('bronze', **{'Base Color': (0.06, 0.045, 0.035, 1), 'Metallic': 1.0, 'Roughness': 0.3,
                                   'Anisotropic': 0.4})
_n = bnt.nodes.new('ShaderNodeTexNoise'); _n.inputs['Scale'].default_value = 40; _n.inputs['Detail'].default_value = 6
_r = bnt.nodes.new('ShaderNodeMapRange'); _r.inputs['To Min'].default_value = 0.24; _r.inputs['To Max'].default_value = 0.4
bnt.links.new(_n.outputs[0], _r.inputs['Value']); bnt.links.new(_r.outputs[0], bb.inputs['Roughness'])


def bar(a, b, w, h, name):
    ax, ay = a; bx, by = b
    dx, dy = bx - ax, by - ay; ln = math.hypot(dx, dy); ux, uy = dx / ln, dy / ln; nx, ny = -uy, ux
    e = w * 0.5
    p0 = (ax - ux * e, ay - uy * e); p1 = (bx + ux * e, by + uy * e)
    vs = []
    for z in (0.0, h):
        for (px, py) in (p0, p1):
            for sgn in (-1, 1):
                vs.append((px + nx * w / 2 * sgn, py + ny * w / 2 * sgn, z - 0.02))
    # indices: z0: p0-,p0+,p1-,p1+ ; z1: +4
    fs = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(bronze)
    bv = o.modifiers.new('b', 'BEVEL'); bv.width = min(w, h) * 0.42; bv.segments = 5; bv.harden_normals = False
    for f in me.polygons:
        f.use_smooth = True
    return o


for i, (a, b) in enumerate(edges):
    bar(a, b, 0.085, 0.07, 'e%d' % i)


def offset(poly, d):
    n = len(poly); out = []
    for i in range(n):
        p0, p1, p2 = poly[i - 1], poly[i], poly[(i + 1) % n]
        def nrm(a, b):
            dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy); return (dy / l, -dx / l)
        n1, n2 = nrm(p0, p1), nrm(p1, p2); mx, my = n1[0] + n2[0], n1[1] + n2[1]; ml = math.hypot(mx, my)
        k = d / max(0.3, (mx * n1[0] + my * n1[1]) / ml)
        out.append((p1[0] + mx / ml * k, p1[1] + my / ml * k))
    return out


# frame: a stepped bronze profile around the arch
outer, inner = offset(ARCH, 0.42), offset(ARCH, -0.05)
mid_ = offset(ARCH, 0.2)
def ring(o_, i_, z0, z1, name):
    n = len(o_); vs = [(*p, z0) for p in o_] + [(*p, z0) for p in i_] + [(*p, z1) for p in o_] + [(*p, z1) for p in i_]
    fs = []
    for i in range(n):
        j = (i + 1) % n
        fs += [(i, j, n + j, n + i), (2 * n + i, 3 * n + i, 3 * n + j, 2 * n + j), (i, 2 * n + i, 2 * n + j, j), (n + i, n + j, 3 * n + j, 3 * n + i)]
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(bronze)
    bv = o.modifiers.new('b', 'BEVEL'); bv.width = 0.03; bv.segments = 4
    for f in me.polygons:
        f.use_smooth = True
    return o
ring(outer, mid_, -0.12, 0.08, 'frameA'); ring(mid_, inner, -0.06, 0.16, 'frameB')

# no wall: the window hangs in the game's own night sky, seen faintly through the unlit glass
sky = bpy.data.images.load(os.path.join(os.path.dirname(__file__), '../../public/media/splash/aurora.webp'))
sm = bpy.data.materials.new('sky'); nt = sm.node_tree; nt.nodes.clear()
o_ = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); it = nt.nodes.new('ShaderNodeTexImage'); it.image = sky
em.inputs['Strength'].default_value = float(os.environ.get('SKY', '0.22'))
hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Hue'].default_value = 0.62; hs.inputs['Saturation'].default_value = 0.55
mixc = nt.nodes.new('ShaderNodeMix'); mixc.data_type = 'RGBA'; mixc.blend_type = 'MULTIPLY'; mixc.inputs[0].default_value = 1.0
nt.links.new(it.outputs[0], hs.inputs['Color']); nt.links.new(hs.outputs[0], mixc.inputs[6]); mixc.inputs[7].default_value = (0.55, 0.6, 1.0, 1)
nt.links.new(mixc.outputs[2], em.inputs['Color']); nt.links.new(em.outputs[0], o_.inputs[0])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0.6, -8)); bg = bpy.context.object
bg.scale = (34, 50, 1); bg.data.materials.append(sm)
for u in bg.data.uv_layers[0].data:
    pass
w = bpy.data.worlds.new('w'); sc.world = w
w.node_tree.nodes['Background'].inputs[0].default_value = (0.004, 0.006, 0.012, 1)
bpy.ops.object.light_add(type='AREA', location=(-6, 9, 9)); k = bpy.context.object
k.data.energy = 260; k.data.size = 10; k.data.color = (0.8, 0.85, 1.0); k.rotation_euler = (math.radians(-42), math.radians(-28), 0)
bpy.ops.object.light_add(type='AREA', location=(9, -4, 4)); r2 = bpy.context.object
r2.data.energy = 220; r2.data.size = 4; r2.data.color = (1.0, 0.86, 0.72); r2.rotation_euler = (math.radians(55), math.radians(60), 0)

bpy.ops.object.camera_add(location=(0.0, -1.8, 18.5)); cam = bpy.context.object
cam.data.lens = 50; cam.rotation_euler = (math.atan2(1.8, 18.5), 0, 0); sc.camera = cam
sc.render.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 16; sc.cycles.transmission_bounces = 16
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = -0.3
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
