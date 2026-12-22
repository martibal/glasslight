"""Material test for the chapter window: three glass panes in lead came, dark, half lit and lit.

    python3 tools/menu/pane-test.py 1200 800 96 out.png
"""
import bpy, sys, math
from mathutils import Vector, noise

W, H, SPP, OUT = int(sys.argv[-4]), int(sys.argv[-3]), int(sys.argv[-2]), sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# pane corners (x, y) in the window plane, shared edges
TOP = [(-3.3, 1.45), (-1.05, 1.62), (1.18, 1.38), (3.3, 1.55)]
BOT = [(-3.3, -1.5), (-1.2, -1.6), (1.05, -1.42), (3.3, -1.55)]
PANES = [(BOT[i], BOT[i + 1], TOP[i + 1], TOP[i]) for i in range(3)]
TINT = [(0.42, 0.55, 0.92), (0.58, 0.48, 0.90), (0.80, 0.52, 0.78)]
FILL = [0.0, 0.5, 1.0]


def mat(name, **k):
    m = bpy.data.materials.new(name)
    b = m.node_tree.nodes['Principled BSDF']
    for key, v in k.items():
        b.inputs[key].default_value = v
    return m, m.node_tree, b


def glass(tint, seed, c=None, fill=0.0):
    m, nt, b = mat('glass%d' % seed, **{'Base Color': (*tint, 1), 'Transmission Weight': 1.0, 'Roughness': 0.1,
                                       'IOR': 1.52, 'Coat Weight': 0.3, 'Coat Roughness': 0.02})
    n = nt.nodes
    tx = n.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value = 4; tx.inputs['Detail'].default_value = 6
    tx.noise_dimensions = '4D'; tx.inputs['W'].default_value = seed
    vo = n.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 3.2; vo.feature = 'SMOOTH_F1'
    sd = n.new('ShaderNodeTexVoronoi'); sd.inputs['Scale'].default_value = 24; sd.inputs['Randomness'].default_value = 1
    sdm = n.new('ShaderNodeMapRange'); sdm.inputs['From Min'].default_value = 0.0; sdm.inputs['From Max'].default_value = 0.09
    sdm.inputs['To Min'].default_value = -0.6; sdm.inputs['To Max'].default_value = 0.0
    nt.links.new(sd.outputs['Distance'], sdm.inputs['Value'])
    mx0 = n.new('ShaderNodeMath'); mx0.operation = 'ADD'; nt.links.new(vo.outputs[0], mx0.inputs[0]); nt.links.new(sdm.outputs[0], mx0.inputs[1])
    mx = n.new('ShaderNodeMath'); mx.operation = 'ADD'
    nt.links.new(tx.outputs[0], mx.inputs[0]); nt.links.new(mx0.outputs[0], mx.inputs[1])
    bm = n.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = 0.3; bm.inputs['Distance'].default_value = 0.05
    nt.links.new(mx.outputs[0], bm.inputs['Height']); nt.links.new(bm.outputs[0], b.inputs['Normal'])
    nt.links.new(bm.outputs[0], b.inputs['Coat Normal'])
    cn = n.new('ShaderNodeTexNoise'); cn.inputs['Scale'].default_value = 2.5; cn.inputs['Detail'].default_value = 4
    cr = n.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].color = (*[x * 0.55 for x in tint], 1); cr.color_ramp.elements[1].color = (*[min(1, x * 1.12) for x in tint], 1)
    cr.color_ramp.elements[0].position = 0.35; cr.color_ramp.elements[1].position = 0.68
    nt.links.new(cn.outputs[0], cr.inputs[0]); nt.links.new(cr.outputs[0], b.inputs['Base Color'])
    if fill == 0:
        b.inputs['Emission Color'].default_value = (*tint, 1); b.inputs['Emission Strength'].default_value = 0.025
    if fill > 0:
        tc = n.new('ShaderNodeTexCoord'); sep = n.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
        ymin, ymax = min(p[1] for p in c), max(p[1] for p in c); line = ymin + (ymax - ymin) * fill
        wn = n.new('ShaderNodeTexNoise'); wn.inputs['Scale'].default_value = 0.9; nt.links.new(tc.outputs['Object'], wn.inputs['Vector'])
        wm = n.new('ShaderNodeMath'); wm.operation = 'MULTIPLY_ADD'; wm.inputs[1].default_value = 0.9; wm.inputs[2].default_value = -0.45
        nt.links.new(wn.outputs[0], wm.inputs[0])
        wa = n.new('ShaderNodeMath'); wa.operation = 'ADD'; nt.links.new(sep.outputs[1], wa.inputs[0]); nt.links.new(wm.outputs[0], wa.inputs[1])
        mr = n.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'
        mr.inputs['From Min'].default_value = line + 0.85 if fill < 1 else ymax + 3
        mr.inputs['From Max'].default_value = line - 0.45 if fill < 1 else ymax + 2
        nt.links.new(wa.outputs[0], mr.inputs['Value'])
        cx = sum(p[0] for p in c) / 4; cy = sum(p[1] for p in c) / 4
        vm = n.new('ShaderNodeVectorMath'); vm.operation = 'DISTANCE'; vm.inputs[1].default_value = (cx, cy, 0)
        nt.links.new(tc.outputs['Object'], vm.inputs[0])
        rad = n.new('ShaderNodeMapRange'); rad.interpolation_type = 'SMOOTHSTEP'
        rad.inputs['From Max'].default_value = 2.0; rad.inputs['To Min'].default_value = 0.9; rad.inputs['To Max'].default_value = 0.06
        nt.links.new(vm.outputs['Value'], rad.inputs['Value'])
        tex = n.new('ShaderNodeMapRange'); tex.inputs['To Min'].default_value = 0.3; tex.inputs['To Max'].default_value = 1.7
        nt.links.new(cn.outputs[0], tex.inputs['Value'])
        m1 = n.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'; nt.links.new(mr.outputs[0], m1.inputs[0]); nt.links.new(rad.outputs[0], m1.inputs[1])
        m2 = n.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; nt.links.new(m1.outputs[0], m2.inputs[0]); nt.links.new(tex.outputs[0], m2.inputs[1])
        nt.links.new(m2.outputs[0], b.inputs['Emission Strength'])
        warm = tuple(0.35 * w + 0.65 * x for w, x in zip((1, 0.9, 0.8), tint))
        tint = tuple(max(0, (x - 0.5 * min(tint)) / (1 - 0.5 * min(tint))) for x in tint)
        hot = n.new('ShaderNodeValToRGB'); hot.color_ramp.elements[0].color = (*tint, 1); hot.color_ramp.elements[1].color = (*warm, 1)
        nt.links.new(rad.outputs[0], hot.inputs[0]); hot.color_ramp.elements[0].position = 0.2; hot.color_ramp.elements[1].position = 2.2
        mrn = n.new('ShaderNodeMapRange'); mrn.inputs['From Max'].default_value = 0.9; nt.links.new(rad.outputs[0], mrn.inputs['Value'])
        nt.links.new(mrn.outputs[0], hot.inputs[0])
        hot.color_ramp.elements[1].position = 1.0
        nt.links.new(hot.outputs[0], b.inputs['Emission Color'])
    return m


def quad_grid(c, nu=90, nv=90, z=0.0, amp=0.0, seed=0):
    a, b_, cc, d = [Vector((*p, 0)) for p in c]
    verts, faces = [], []
    for j in range(nv + 1):
        v = j / nv
        for i in range(nu + 1):
            u = i / nu
            p = a.lerp(b_, u).lerp(d.lerp(cc, u), v)
            # hammered surface: low bumps, zero at the edges so the came seats
            e = min(u, 1 - u, v, 1 - v) * 8
            h = amp * min(1, e) * noise.noise(Vector((p.x * 1.6, p.y * 1.6, seed)))
            verts.append((p.x, p.y, z + h))
    for j in range(nv):
        for i in range(nu):
            k = j * (nu + 1) + i
            faces.append((k, k + 1, k + nu + 2, k + nu + 1))
    return verts, faces


def obj(name, verts, faces, m, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    for p in me.polygons:
        p.use_smooth = smooth
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m)
    return o


for i, c in enumerate(PANES):
    v, f = quad_grid(c, amp=0.035, seed=i * 3.1)
    o = obj('pane%d' % i, v, f, glass(TINT[i], i, c, FILL[i]))
    s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = 0.07
    # backlight: an emitting card behind each pane, filled from the bottom
    v2, f2 = quad_grid(c, 2, 2, z=-0.35)
    v2 = [(x * 1.0, y, z) for x, y, z in v2]
    em = bpy.data.materials.new('light%d' % i); nt = em.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); es = nt.nodes.new('ShaderNodeEmission')
    es.inputs['Color'].default_value = (1.0, 0.9, 0.8, 1)
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.2; nz.inputs['Detail'].default_value = 3
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (0.92, 0.78, 0.7, 1); cr.color_ramp.elements[1].color = (1, 0.95, 0.9, 1)
    nt.links.new(nz.outputs[0], cr.inputs[0]); nt.links.new(cr.outputs[0], es.inputs['Color'])
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    ymin, ymax = min(p[1] for p in c), max(p[1] for p in c)
    # strength = base + level * soft step at the fill line
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'
    line = ymin + (ymax - ymin) * FILL[i]
    mr.inputs['From Min'].default_value = line + 0.85; mr.inputs['From Max'].default_value = line - 0.45
    mr.inputs['To Min'].default_value = 0.01; mr.inputs['To Max'].default_value = 0.12
    wn = nt.nodes.new('ShaderNodeTexNoise'); wn.inputs['Scale'].default_value = 0.9; wn.inputs['Detail'].default_value = 2
    nt.links.new(tc.outputs['Object'], wn.inputs['Vector'])
    wm = nt.nodes.new('ShaderNodeMath'); wm.operation = 'MULTIPLY_ADD'; wm.inputs[1].default_value = 0.9; wm.inputs[2].default_value = -0.45
    nt.links.new(wn.outputs[0], wm.inputs[0])
    wa = nt.nodes.new('ShaderNodeMath'); wa.operation = 'ADD'; nt.links.new(sep.outputs[1], wa.inputs[0]); nt.links.new(wm.outputs[0], wa.inputs[1])
    nt.links.new(wa.outputs[0], mr.inputs['Value'])
    if FILL[i] == 0:
        mr.inputs['To Max'].default_value = 0.02
    if FILL[i] == 1:
        mr.inputs['From Min'].default_value = ymax + 3; mr.inputs['From Max'].default_value = ymax + 2
    cx = sum(p[0] for p in c) / 4; cy = sum(p[1] for p in c) / 4
    vm = nt.nodes.new('ShaderNodeVectorMath'); vm.operation = 'DISTANCE'; vm.inputs[1].default_value = (cx, cy, -0.35)
    nt.links.new(tc.outputs['Object'], vm.inputs[0])
    rad = nt.nodes.new('ShaderNodeMapRange'); rad.inputs['From Min'].default_value = 0.0; rad.inputs['From Max'].default_value = 2.1
    rad.inputs['To Min'].default_value = 4.0; rad.inputs['To Max'].default_value = 0.04; rad.interpolation_type = 'SMOOTHSTEP'
    nt.links.new(vm.outputs['Value'], rad.inputs['Value'])
    st = nt.nodes.new('ShaderNodeTexNoise'); st.inputs['Scale'].default_value = 9; st.inputs['Detail'].default_value = 8
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 5, 1)
    nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], st.inputs['Vector'])
    sr = nt.nodes.new('ShaderNodeMapRange'); sr.inputs['To Min'].default_value = 0.55; sr.inputs['To Max'].default_value = 1.25
    nt.links.new(st.outputs[0], sr.inputs['Value'])
    m1 = nt.nodes.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'; nt.links.new(mr.outputs[0], m1.inputs[0]); nt.links.new(rad.outputs[0], m1.inputs[1])
    m2 = nt.nodes.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; nt.links.new(m1.outputs[0], m2.inputs[0]); nt.links.new(sr.outputs[0], m2.inputs[1])
    nt.links.new(m2.outputs[0], es.inputs['Strength']); nt.links.new(es.outputs[0], out.inputs[0])
    lo = obj('light%d' % i, v2, f2, em)
    lo.visible_shadow = False

# lead came: rounded strips along every edge, and a heavier outer frame
lead, lnt, lb = mat('lead', **{'Base Color': (0.2, 0.2, 0.215, 1), 'Metallic': 0.95, 'Roughness': 0.46})
_n = lnt.nodes.new('ShaderNodeTexNoise'); _n.inputs['Scale'].default_value = 26; _n.inputs['Detail'].default_value = 8
_b = lnt.nodes.new('ShaderNodeBump'); _b.inputs['Strength'].default_value = 0.25; _b.inputs['Distance'].default_value = 0.01
lnt.links.new(_n.outputs[0], _b.inputs['Height']); lnt.links.new(_b.outputs[0], lb.inputs['Normal'])
_r = lnt.nodes.new('ShaderNodeMapRange'); _r.inputs['To Min'].default_value = 0.36; _r.inputs['To Max'].default_value = 0.62
lnt.links.new(_n.outputs[0], _r.inputs['Value']); lnt.links.new(_r.outputs[0], lb.inputs['Roughness'])
solder, _, _ = mat('solder', **{'Base Color': (0.42, 0.42, 0.44, 1), 'Metallic': 1.0, 'Roughness': 0.22})


def came(points, width, name, closed=False):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = width; cu.bevel_resolution = 6
    sp = cu.splines.new('POLY'); sp.points.add(len(points) - 1)
    for k, p in enumerate(points):
        sp.points[k].co = (p[0], p[1], 0.035, 1)
    sp.use_cyclic_u = closed
    o = bpy.data.objects.new(name, cu); sc.collection.objects.link(o); cu.materials.append(lead)
    o.scale = (1, 1, 0.3)
    return o


came(TOP, 0.1, 'top'); came(BOT, 0.1, 'bot')
for i in range(4):
    came([BOT[i], TOP[i]], 0.1 if 0 < i < 3 else 0.15, 'v%d' % i)
came(BOT + TOP[::-1], 0.15, 'frame', closed=True)

for p in TOP[1:-1] + BOT[1:-1] + [TOP[0], TOP[-1], BOT[0], BOT[-1]]:
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.12, location=(p[0], p[1], 0.03), segments=32, ring_count=16)
    j = bpy.context.object; j.scale = (1.25, 0.9, 0.22); j.data.materials.append(solder)
    for f in j.data.polygons: f.use_smooth = True
# dark wall the window sits in
wall, wnt, wb = mat('wall', **{'Base Color': (0.03, 0.032, 0.045, 1), 'Roughness': 0.9})
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -0.9)); bpy.context.object.data.materials.append(wall)

# world: faint night blue for reflections
w = bpy.data.worlds.new('w'); sc.world = w
w.node_tree.nodes['Background'].inputs[0].default_value = (0.012, 0.016, 0.03, 1)
w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
# a soft key from above front, for the sheen on lead and glass
bpy.ops.object.light_add(type='AREA', location=(-2.5, 4.0, 5.0)); k = bpy.context.object
k.data.energy = 90; k.data.size = 9; k.data.color = (0.75, 0.82, 1.0)
k.rotation_euler = (math.radians(-38), math.radians(-22), 0)
bpy.ops.object.light_add(type='AREA', location=(-6, -3, 1.2)); r2 = bpy.context.object
r2.data.energy = 260; r2.data.size = 3; r2.data.color = (0.7, 0.78, 1.0)
r2.rotation_euler = (math.radians(70), math.radians(-60), 0)

bpy.ops.object.camera_add(location=(0.0, -1.5, 9.6)); cam = bpy.context.object
cam.data.lens = 50
cam.rotation_euler = (math.atan2(1.5, 9.6), 0, 0)
sc.camera = cam

sc.render.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 16; sc.cycles.transmission_bounces = 16
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = -0.3
sc.use_nodes = True if hasattr(sc, 'use_nodes') else None
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
