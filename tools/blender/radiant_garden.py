"""Glasslight Radiant Garden — Blender-authored mobile art candidate.
No external assets. GLB exports separate environment and reference hero.
"""
import bpy, math, random, json
from mathutils import Vector
from math import sin, cos, pi
from pathlib import Path
random.seed(44)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
O=Path('output/radiant-garden'); O.mkdir(parents=True,exist_ok=True)
S=bpy.context.scene
def material(name,h,rough=.55,metal=0,emission=0):
    c=tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
    c=tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in c)
    m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=emission
    return m
M={k:material(k,v) for k,v in {'grass':'50AD65','grass_light':'8CCB42','grass_dark':'267858','rock':'797FA6','rock_light':'A8A4BB','sand':'E4BB76','wood':'99503C','wood_light':'D4874E','pink':'EF568A','pink_light':'FF9DAB','pink_dark':'B72D70','purple':'724BB1','purple_dark':'35295E','gold':'FFC246','gold_dark':'D78728','cyan':'2DBDDB','blue':'4586EA','mint':'39D69C','red':'F46F66','yellow':'F9D344','white':'FFF5DA','water':'199FAE','deepwater':'20748D','foam':'C3FFF3','ink':'203652','leaf':'206C55','sky':'80C8F3'}.items()}
M['lamp']=material('Warm luminous enamel','FFCA5D',.38,0,.6)
M['gold']=material('Satin amber','FFC246',.34,.18)
def finish(o,m,bevel=0,smooth=False):
    o.data.materials.append(M[m] if isinstance(m,str) else m)
    if bevel:
        mod=o.modifiers.new('Crafted bevel','BEVEL');mod.width=bevel;mod.segments=3
        o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    if smooth:
        for p in o.data.polygons:p.use_smooth=True
    return o
def box(name,loc,dim,m,b=.04):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return finish(o,m,b)
def ico(name,loc,sc,m,sub=2,smooth=False):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=loc);o=bpy.context.object;o.name=name;o.scale=sc;return finish(o,m,0,smooth)
def cone(name,loc,r1,r2,depth,m,verts=12,b=.035):
    bpy.ops.mesh.primitive_cone_add(vertices=verts,radius1=r1,radius2=r2,depth=depth,location=loc);o=bpy.context.object;o.name=name;return finish(o,m,b)
def rod(name,a,b,r1,r2,m):
    a,b=Vector(a),Vector(b);o=cone(name,(a+b)/2,r1,r2,(b-a).length,m,10,.015);o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();return o
def ring(name,loc,r,minor,m):
    bpy.ops.mesh.primitive_torus_add(major_segments=48,minor_segments=12,location=loc,major_radius=r,minor_radius=minor);o=bpy.context.object;o.name=name;return finish(o,m,0,True)
def group(name):
    o=bpy.data.objects.new(name,None);S.collection.objects.link(o);return o
def parent_since(root,before):
    bpy.context.view_layer.update()
    for o in list(S.objects):
        if o not in before and o!=root and o.parent is None:
            matrix=o.matrix_world.copy();o.parent=root;o.matrix_world=matrix
def tree(x,y,z,scale,idx):
    root=group(f'Tree_{idx:02d}');before=set(S.objects)
    def p(a,b,c):return (x+a*scale,y+b*scale,z+c*scale)
    rod('Tapered trunk',p(0,0,0),p(.13,.03,1.75),.21*scale,.11*scale,'wood')
    for j,(dx,dy,h) in enumerate([(-.7,.05,1.65),(.67,.17,1.85),(.05,-.38,2.2),(.18,.52,1.85)]):
        rod('Branch',p(.07,0,.85+j*.12),p(dx,dy,h),.095*scale,.035*scale,'wood_light')
        for k in range(3):
            q=(dx+random.uniform(-.22,.22),dy+random.uniform(-.2,.2),h+random.uniform(-.04,.24));ico('Faceted blossom cluster',p(*q),(.55*scale,.45*scale,.38*scale),['pink','pink_light','pink_dark'][(j+k)%3],2,False)
    parent_since(root,before);return root
def flower(x,y,z,i):
    rod('Flower stem',(x,y,z),(x,y,z+.17),.025,.018,'leaf')
    for j in range(5):
        a=j*2*pi/5;ico('Petal',(x+.085*cos(a),y+.085*sin(a),z+.19),(.08,.055,.045),['pink_light','white','pink','yellow'][i%4],1,True)
    ico('Flower centre',(x,y,z+.21),(.047,.047,.035),'gold',1,True)
root=group('GardenWorld'); before=set(S.objects)
box('Terrain foundation',(0,4,-.46),(24,27,.75),'grass',.12)
box('Riverbed',(0,4.6,-.025),(24,2.8,.12),'deepwater',.05)
box('River surface',(0,4.6,.06),(24,2.4,.09),'water',.035)
for side in [-1,1]:
    for i in range(13):
        x=-12+i*1.9;y=4.6+side*1.31
        ico('Bank rock',(x,y,.12),(.95,.28,.34),'rock_light' if i%3==0 else 'rock',1)
cone('Pedestal earth',(0,0,-.03),2.6,2.5,.45,'sand',48,.06)
cone('Pedestal cap',(0,0,.22),2.51,2.51,.16,'rock_light',48,.05)
for i in range(6):box('Path slab',(0,-2.7-i*.68,.04),(2.1,.55,.18),'sand',.09)
for i in range(13):
    t=i/12;y=3.23+t*2.75;z=.19+.62*sin(pi*t)
    box('Bridge plank',(5.0,y,z),(2.0,.23,.14),'wood_light',.035)
    for side in [-1,1]:
        if i%3==0:box('Bridge railing post',(5+side*.91,y,z+.37),(.13,.13,.8),'wood',.025)
        if i<12:
            t2=(i+1)/12;rod('Curved handrail',(5+side*.91,y,z+.65),(5+side*.91,3.23+t2*2.75,.84+.62*sin(pi*t2)),.07,.07,'wood')
for i in range(13):
    x=-18+i*3; y=13+random.uniform(0,5);h=random.uniform(3,7)
    ico('Distant mountain',(x,y,h*.20),(4,3,h),['rock','rock_light','blue'][i%3],2)
for i,(x,y,s) in enumerate([(-4.5,-.7,1.45),(4.9,1.2,1.35),(-5.2,6.9,1.5),(2.9,8.6,1.35),(-8.2,4,1.4),(7.8,7.4,1.4)]):tree(x,y,.05,s,i)
for i in range(54):
    side=(-1)**i;x=side*random.uniform(2.9,8);y=random.uniform(-4,3)
    if i%4==0:ico('Moss boulder',(x,y,.13),(.32,.27,.28),'rock',2)
    else:flower(x,y,.09,i)
for side in [-1,1]:
    x=side*3.65;y=-.1
    cone('Garden post',(x,y,.55),.19,.13,1.1,'wood',8)
    box('Garden lamp base',(x,y,1.18),(.58,.58,.15),'purple_dark')
    box('Garden lamp light',(x,y,1.48),(.43,.43,.46),'lamp')
    for dx in [-.23,.23]:
        for dy in [-.23,.23]:box('Garden lamp corner',(x+dx,y+dy,1.48),(.075,.075,.55),'wood',.02)
    cone('Garden lamp roof',(x,y,1.86),.47,.16,.38,'purple',4,.04)
box('Windmill tower',(-6.8,9.1,1.4),(1.35,1.1,2.8),'white',.08)
cone('Windmill roof',(-6.8,9.1,3.08),1.03,.04,.85,'purple',8)
rot=group('WindmillRotor');rot.location=(-6.8,8.45,2.45)
for i in range(4):
    a=i*pi/2; arm=box('Windmill sail',(0,0,0),(.35,.10,1.18),'wood_light',.035);arm.parent=rot;arm.location=(.85*sin(a),0,.85*cos(a));arm.rotation_euler.y=a
for f,a in [(1,0),(31,pi/2),(61,pi),(91,3*pi/2),(121,2*pi)]:rot.rotation_euler.y=a;rot.keyframe_insert(data_path='rotation_euler',frame=f)
for i in range(20):
    x=random.uniform(-10,10);y=random.uniform(3.6,5.65)
    if abs(x-5)<1.2:continue
    box(f'WaterGlint_{i:02d}',(x,y,.112),(random.uniform(.25,.7),.035,.008),'foam',.005)
chest=group('RewardChest');bb=set(S.objects)
box('Chest body',(-3.9,1.65,.35),(.93,.69,.62),'purple_dark',.1)
box('Chest lid',(-3.9,1.65,.73),(1.0,.73,.25),'purple',.1)
for dx in [-.33,.33]:box('Chest gold band',(-3.9+dx,1.65,.73),(.10,.76,.27),'gold',.025)
box('Chest latch',(-3.9,1.27,.54),(.20,.06,.22),'gold',.035)
parent_since(chest,bb)
parent_since(root,before)
hero=group('HeroLantern'); before=set(S.objects)
box('Lantern shell',(0,0,2.30),(3.75,.63,3.55),'purple_dark',.13)
for x in [-1.92,1.92]:
    box('Sculpted side rail',(x,-.03,2.30),(.23,.85,3.55),'wood_light',.085)
    for z in [.78,3.80]:box('Corner cap',(x,-.27,z),(.31,.33,.30),'gold',.065)
for z in [.48,4.13]:
    box('Sculpted crown tier',(0,0,z),(4.24,1.04,.25),'purple',.11)
    box('Amber trim',(0,-.01,z+(.15 if z>2 else -.15)),(3.99,.91,.12),'gold',.05)
for x in [-1.57,1.57]:box('Lantern foot',(x,0,.31),(.45,.85,.14),'gold_dark',.06)
o=ring('Hero handle',(0,0,4.56),.36,.105,'gold');o.rotation_euler.x=pi/2
box('Handle mount',(0,0,4.28),(.44,.55,.22),'gold',.08)
colors=['purple','mint','blue','red','yellow','cyan']; regions=[[0,0,1,1,1,1],[0,0,0,1,2,2],[0,3,3,1,2,2],[3,3,4,4,2,5],[3,4,4,4,5,5],[4,4,5,5,5,5]]
for r in range(6):
    for c in range(6):box(f'Cell_{r}_{c}',((c-2.5)*.565,-.37,2.30+(2.5-r)*.565),(.515,.24,.515),colors[regions[r][c]],.082)
parent_since(hero,before)
S.frame_start=1;S.frame_end=121;S.render.fps=30;S.frame_set(1)
bpy.context.view_layer.update()
def export_selected(path,roots):
    bpy.ops.object.select_all(action='DESELECT')
    for rt in roots:
        rt.select_set(True)
        for obj in rt.children_recursive:obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(path.resolve()),export_format='GLB',use_selection=True,export_animations=True)
export_selected(O/'garden.glb',[root]);export_selected(O/'hero-reference.glb',[hero])
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,loc,power,color,size,target=(0,1,2)):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.color=color;o.data.shape='DISK';o.data.size=size;aim(o,target)
light('Warm daylight',(-5,-6,9),1900,(1,.86,.67),5)
light('Cool sky fill',(5,-3,7),1050,(.65,.84,1),6)
light('Back rim',(1,7,7),2300,(1,.70,.50),4)
bpy.ops.object.camera_add(location=(.85,-11.8,5.1));cam=bpy.context.object;aim(cam,(0,0,2.15));cam.data.lens=44;S.camera=cam
S.world.use_nodes=True;bg=S.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.40,.65,.90,1);bg.inputs['Strength'].default_value=.5
S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=12;S.cycles.use_denoising=True
S.render.resolution_x=540;S.render.resolution_y=900;S.render.resolution_percentage=100
S.view_settings.view_transform='AgX';S.render.image_settings.file_format='PNG';S.render.filepath=str((O/'preview.png').resolve())
S.frame_set(1);bpy.ops.wm.save_as_mainfile(filepath=str((O/'radiant-garden.blend').resolve()));bpy.ops.render.render(write_still=True)
(O/'manifest.json').write_text(json.dumps({'objects':len(S.objects),'materials':len(bpy.data.materials),'format':'GLB','preview':[540,900],'status':'generated, requires visual acceptance','hero':'reference only, no rule engine'},indent=2))
