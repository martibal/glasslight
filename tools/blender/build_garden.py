"""Glasslight Sakura Garden, gate 1. Blender 4.x, no external assets.
Run: blender -b -P build_garden.py
Optional: GLASSLIGHT_FINAL=1 for 2580x5600, otherwise 1290x2796.
"""
import bpy, math, os, random, json
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi
ROOT=Path(os.environ.get("GLASSLIGHT_OUTPUT","renders")).resolve()
ROOT.mkdir(parents=True,exist_ok=True)
random.seed(45)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
sc=bpy.context.scene
for c in list(bpy.data.collections):
    bpy.data.collections.remove(c)
def collection(n):
    c=bpy.data.collections.new(n); sc.collection.children.link(c); return c
common=collection("COMMON")
dec=collection("STATE_decayed")
rest=collection("STATE_restored")
C=common
ids={"pond":1,"sakura":2,"bridge":3,"toro":4,"teahouse":5}
def rgb(h):
    v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v)
def mat(n,h,rough=.85,em=0):
    m=bpy.data.materials.new(n); m.diffuse_color=(*rgb(h),1); m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF'); b.inputs['Base Color'].default_value=m.diffuse_color; b.inputs['Roughness'].default_value=rough
    b.inputs['Emission Color'].default_value=m.diffuse_color; b.inputs['Emission Strength'].default_value=em
    return m
grass=mat("sage","5E8A5A"); grass2=mat("moss","41665A"); earth=mat("earth","61504E"); clay=mat("clay","8A6B60")
stone=mat("stone","A39B90"); gravel=mat("path","BBAA9B"); dark=mat("shadow","2A2F55")
wood=mat("aged wood","57474B"); decay=mat("decay","8A8078"); red=mat("lacquer","A34C43")
water=mat("water","467F93",.3); water2=mat("ripples","9DC8C4",.4); dry=mat("dry silt","A38C78")
pink=[mat("petals"+str(i),h) for i,h in enumerate(["E8A0B4","C479A1","F2B9C1","B9759F"])]
gold=mat("lantern","FFC46B",.5,2.0); paper=mat("paper","F0BD82",.8,.6); roof=mat("roof","34435C")
def put(o,n,m=None):
    o.name=n
    for c in list(o.users_collection): c.objects.unlink(o)
    C.objects.link(o)
    if m: o.data.materials.append(m)
    if o.type in {'MESH','CURVE'}: o.pass_index=ids.get(n.split('_')[0],0)
    return o
def cube(n,p,s,m,rot=(0,0,0),bev=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p,rotation=rot)
    o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);put(o,n,m)
    if bev: mod=o.modifiers.new("Soft edges",'BEVEL');mod.width=bev;mod.segments=2
    return o
def ico(n,p,s,m,sub=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=p);o=bpy.context.object;o.scale=s;return put(o,n,m)
def cyl(n,p,r,d,m,verts=12):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=d,location=p);return put(bpy.context.object,n,m)
def rod(n,a,b,r,m,r2=None):
    a,b=Vector(a),Vector(b);v=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=10,radius1=r,radius2=r if r2 is None else r2,depth=v.length,location=(a+b)/2)
    o=bpy.context.object;o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return put(o,n,m)
def mesh(n,vs,fs,m):
    me=bpy.data.meshes.new(n);me.from_pydata(vs,[],fs);me.update()
    o=bpy.data.objects.new(n,me);C.objects.link(o);me.materials.append(m);o.pass_index=ids.get(n.split('_')[0],0);return o
def strip(n,pts,w,z,m):
    vs=[]
    for i,(x,y) in enumerate(pts):
        a=Vector(pts[max(0,i-1)]);b=Vector(pts[min(len(pts)-1,i+1)])
        d=(b-a).normalized();q=Vector((-d.y,d.x))*w/2
        vs.extend([(x+q.x,y+q.y,z),(x-q.x,y-q.y,z)])
    return mesh(n,vs,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(pts)-1)],m)
def sample(points,N=120):
    out=[]
    for k in range(N+1):
        t=k/N*(len(points)-1);i=min(int(t),len(points)-2);u=t-i
        a=Vector(points[max(0,i-1)]);b=Vector(points[i]);c=Vector(points[i+1]);d=Vector(points[min(len(points)-1,i+2)])
        p=.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u*u*u)
        out.append(tuple(p))
    return out
def light(n,p,color,power,radius=1):
    d=bpy.data.lights.new(n,'POINT');d.color=rgb(color);d.energy=power;d.shadow_soft_size=radius
    o=bpy.data.objects.new(n,d);C.objects.link(o);o.location=p;return o
# Organic 20 x 40m island: soft irregular border, earth bands, top cap.
N=96
rings=[]
for z,scale in [(-2.6,.81),(-1.8,.94),(-.65,1.0),(0,1.0)]:
    ring=[]
    for i in range(N):
        a=2*pi*i/N; wob=1+.024*sin(5*a)+.017*cos(9*a)
        x=9.85*scale*wob*math.copysign(abs(cos(a))**.65,cos(a))
        y=19.75*scale*wob*math.copysign(abs(sin(a))**.65,sin(a))
        ring.append((x,y,z))
    rings.append(ring)
for j,m in enumerate([earth,clay,grass2]):
    mesh("terrain_band"+str(j),rings[j]+rings[j+1],[(i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N)],m)
mesh("terrain_top",rings[-1]+[(0,0,0)],[(i,(i+1)%N,N) for i in range(N)],grass)
# S path and logical single stream: from rear source through bridge to pond.
path=sample([(1.2,-18),(2.8,-12),(5,-6),(4.5,-2),(1.6,0),(-2,0),(-5,3),(-4,8),(-1,11),(0,13)])
stream=sample([(-5.5,16),(-4,11),(-2,6),(-.4,2),(-.4,-2),(-2.4,-6),(-5,-10)])
strip("path_s_curve",path,1.6,.035,gravel)
for i in range(0,len(path),4):
    x,y=path[i];ico("path_paving",(x,y,.055),(.63,.25,.045),stone,1)
for i,(x,y) in enumerate([(7,-14),(-8,-3),(7,10),(-7,14),(8,16),(-6,-16)]):
    for j in range(3):
        ico("rock_group",(x+random.uniform(-.8,.8),y+random.uniform(-.6,.6),.24),(.4+random.random()*.4,.4+random.random()*.4,.3+random.random()*.4),stone)
for i in range(50):
    x=random.uniform(-8.4,8.4);y=random.uniform(-17,17)
    if min(math.hypot(x-a,y-b) for a,b in path+stream)<1.5: continue
    ico("grass_mound",(x,y,.05),(.5,.8,.12),grass2,1)
# eight trophy pedestals, with examples on three only in restored state.
ped=[(-.2,-16),(4.1,-12),(6.7,-7),(6.1,-2),(-3.3,-1.9),(-6.6,3),(-5.7,8),(2.2,11)]
for i,(x,y) in enumerate(ped):
    cyl("pedestal_%02d"%i,(x,y,.19),.66,.38,stone,8)
    cyl("pedestal_cap_%02d"%i,(x,y,.42),.79,.13,gravel,8)
def trophy(x,y,i):
    z=.49
    cube("trophy_base",(x,y,z+.13),(.72,.72,.26),wood,bev=.05)
    cube("trophy_glass",(x,y,z+.82),(.58,.58,1.14),gold,bev=.06)
    for a in (-.34,.34):
        for b in (-.34,.34): rod("trophy_frame",(x+a,y+b,z+.22),(x+a,y+b,z+1.45),.055,wood)
    bpy.ops.mesh.primitive_cone_add(vertices=4,radius1=.65,radius2=.12,depth=.4,location=(x,y,z+1.63),rotation=(0,0,pi/4));put(bpy.context.object,"trophy_roof",roof)
    light("trophy_light",(x,y,z+.8),"FFC46B",90,.8)
# State-independent camera and lighting.
def sun(n,ang,power,col):
    d=bpy.data.lights.new(n,'SUN');d.energy=power;d.color=rgb(col)
    o=bpy.data.objects.new(n,d);C.objects.link(o);o.rotation_euler=ang
sun("moon",(math.radians(28),math.radians(-35),math.radians(-30)),2,"9FB0E0")
sun("soft_fill",(math.radians(48),math.radians(25),math.radians(170)),.65,"E89A7A")
world=bpy.data.worlds.new("Blue hour");sc.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(*rgb("1B2147"),1);world.node_tree.nodes['Background'].inputs[1].default_value=.65
# Background mountain silhouettes are actual meshes beyond island, shared.
for k,(yy,base,col) in enumerate([(26,4,dark),(22,2,roof)]):
    vs=[(-30,yy,-8)]
    for j in range(25):
        x=-30+j*2.5;vs.append((x,yy,base+2*sin(j*.63+k)+1.2*cos(j*1.7)))
    vs.append((30,yy,-8));mesh("mountain_silhouette"+str(k),vs,[tuple(range(len(vs)))],col)
camdata=bpy.data.cameras.new("Garden camera");cam=bpy.data.objects.new("Garden camera",camdata);common.objects.link(cam)
target=Vector((0,0,1.6));cam.location=target+Vector((0,-math.cos(math.radians(35))*65,math.sin(math.radians(35))*65))
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();camdata.type='ORTHO';camdata.ortho_scale=47.8;sc.camera=cam
# Both states use exactly the same anchors.
def pond_shape(n,z,m):
    vs=[(-5,-10,z)]
    for i in range(64):
        a=2*pi*i/64;w=1+.08*sin(3*a);vs.append((-5+3.4*cos(a)*w,-10+4.0*sin(a)*w,z))
    return mesh(n,vs,[(0,i+1,(i+1)%64+1) for i in range(64)],m)
def pond(ok):
    strip("pond_stream",stream,1.65,.06,water if ok else dry)
    pond_shape("pond_basin",.07,water if ok else dry)
    for i in range(15):
        a=2*pi*i/15;ico("pond_bank",(-5+3.5*cos(a),-10+4.15*sin(a),.12),(.38,.44,.27),stone if ok else decay,1)
    if ok:
        for x,y in [(-6,-8.8),(-4.1,-10.1),(-5.7,-12.2)]:
            cyl("pond_lily",(x,y,.1),.42,.04,grass2,20)
            ico("pond_flower",(x,y,.22),(.18,.18,.13),pink[2])
        for x,y in [(-4.7,-8),(-6.2,-10.8),(-3.8,-12)]:
            ico("pond_koi",(x,y,.11),(.17,.42,.08),paper);ico("pond_koi_tail",(x,y+.36,.11),(.23,.15,.045),red)
        for i in range(9):
            x,y=stream[8+i*9];cube("pond_ripple",(x,y,.083),(.7,.05,.018),water2,rot=(0,0,.12))
    else:
        for i in range(18):
            x=-5+random.uniform(-2.5,2.5);y=-10+random.uniform(-2.8,2.8)
            rod("pond_crack",(x,y,.087),(x+random.uniform(-.7,.7),y+.5,.087),.018,wood)
        for x,y in [(-7.8,-10),(-3.1,-12),(-6,-6.8)]:
            for j in range(4): rod("pond_dead_reed",(x+j*.13,y,.08),(x+j*.12+.16,y+.12,.65+random.random()*.5),.025,decay)
def bridge(ok):
    # Span crosses stream along x at y=0.
    for j in range(17):
        x=-2.85+j*.32;z=.35+1.05*(1-(x/2.85)**2)
        if ok or j not in (5,6,11,12):
            cube("bridge_plank",(x,0,z),(.35,1.82,.18),red if ok else decay,rot=(0,.22*x/2.85,0 if ok else random.uniform(-.12,.12)),bev=.035)
        for y in (-.87,.87):
            if ok or j in (0,1,3,8,15,16):
                if j%2==0 or not ok: rod("bridge_post",(x,y,z),(x,y,z+.79),.075,red if ok else wood)
            if j<16 and (ok or j in (0,1,2,13,14)):
                nx=x+.32;nz=.35+1.05*(1-(nx/2.85)**2)
                rod("bridge_rail",(x,y,z+.78),(nx,y,nz+.78),.08,red if ok else decay)
            if ok and j in (2,14):
                cube("bridge_lantern",(x,y,z+1.03),(.23,.23,.34),gold);light("bridge_light",(x,y,z+1.1),"FFC46B",45,.4)
def sakura(ok):
    x,y=5.7,5.2
    trunk=[(x,y,0),(x-.12,y,1.4),(x+.15,y+.06,2.9),(x-.1,y+.18,4.35),(x+.38,y+.22,5.3)]
    for i in range(4):rod("sakura_trunk",trunk[i],trunk[i+1],.48-i*.075,wood,.42-i*.08)
    tips=[]
    for j in range(10):
        a=2*pi*j/10+.3;start=trunk[2+(j%2)]
        mid=(x+1.45*cos(a),y+1.25*sin(a),4.2+(j%3)*.4)
        end=(x+2.65*cos(a),y+2.3*sin(a),5.25+(j%3)*.42)
        rod("sakura_branch",start,mid,.19,wood,.12);rod("sakura_branch",mid,end,.12,wood,.035);tips.append(end)
        for off in (-.48,.48):
            e=(end[0]+.6*cos(a+off),end[1]+.6*sin(a+off),end[2]+.62)
            rod("sakura_twig",mid,e,.05,wood,.018);tips.append(e)
    if ok:
        for i,(a,b,c) in enumerate(tips):ico("sakura_bloom",(a,b,c),(.95,.88,.68),pink[i%4],2)
        ico("sakura_crown",(x,y,6.1),(1.7,1.5,1.0),pink[0],2)
    else:
        for j in range(15):
            a=random.random()*2*pi;r=random.uniform(.6,2.6)
            ico("sakura_dead_leaf",(x+r*cos(a),y+r*sin(a),.06),(.16,.1,.04),decay,1)
def toro(ok):
    x,y=-7.4,-14.7
    # Shared anchor; decayed pieces lie beside broken footing.
    cyl("toro_foot",(x,y,.17),.56,.34,stone if ok else decay,8)
    if ok:
        cyl("toro_stem",(x,y,.98),.22,1.4,stone,8);cube("toro_body",(x,y,1.86),(.78,.78,.72),stone,bev=.06)
        cube("toro_flame",(x,y-.405,1.87),(.39,.035,.42),gold)
        bpy.ops.mesh.primitive_cone_add(vertices=4,radius1=.82,radius2=.12,depth=.5,location=(x,y,2.45),rotation=(0,0,pi/4));put(bpy.context.object,"toro_roof",stone)
        light("toro_light",(x,y-.3,1.86),"FFC46B",150,.7)
    else:
        rod("toro_fallen_stem",(x,y,.25),(x+.85,y+.58,.32),.23,decay)
        cube("toro_fallen_body",(x+1.02,y+.8,.4),(.78,.72,.68),decay,rot=(.4,0,.65),bev=.04)
        ico("toro_moss",(x+.9,y+.7,.72),(.37,.3,.12),grass2)
def teahouse(ok):
    x,y=0,13
    cube("teahouse_base",(x,y,.24),(5.6,4.8,.48),stone,bev=.08)
    for a in (-2.4,2.4):
        for b in (-1.9,1.9):rod("teahouse_post",(x+a,y+b,.48),(x+a,y+b,3.45),.13,wood)
    for j in range(7):
        xx=x-2.1+j*.7
        if ok or j not in (2,3,5):
            cube("teahouse_paper",(xx,y-1.92,1.9),(.61,.1,2.65),paper if ok else decay)
        rod("teahouse_screen_frame",(xx-.33,y-1.99,.52),(xx-.33,y-1.99,3.3),.047,wood)
    for a in (-2.44,2.44):cube("teahouse_side",(x+a,y,1.9),(.12,3.7,2.65),decay if not ok else paper)
    cube("teahouse_back",(x,y+1.94,1.9),(4.9,.14,2.65),wood)
    for side in (-1,1):
        for j in range(12):
            xx=x-2.85+j*.52
            if not ok and side==-1 and j in (4,5,6,7):continue
            cube("teahouse_roof_tile",(xx,y+side*1.23,3.65),(.55,2.86,.20),roof if ok else decay,rot=(-side*.36,0,0),bev=.04)
    rod("teahouse_ridge",(x-3.08,y,4.19),(x+3.08,y,4.19),.13,roof)
    if ok:light("teahouse_light",(x,y-1.6,2.1),"FFC46B",360,1.4)
for C,ok in [(dec,False),(rest,True)]:
    random.seed(100)
    pond(ok);bridge(ok);sakura(ok);toro(ok);teahouse(ok)
    if ok:
        for i in (0,1,3):trophy(*ped[i],i)
C=common
sc.render.engine='BLENDER_EEVEE_NEXT' if (4,2,0)<=bpy.app.version<(5,0,0) else 'BLENDER_EEVEE'
eevee_engine=sc.render.engine
sc.cycles.samples=4
sc.cycles.use_denoising=False
if hasattr(sc,'eevee') and hasattr(sc.eevee,'taa_render_samples'):sc.eevee.taa_render_samples=16
sc.render.resolution_x=2580 if os.getenv("GLASSLIGHT_FINAL")=="1" else 1290
sc.render.resolution_y=5600 if os.getenv("GLASSLIGHT_FINAL")=="1" else 2796
sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
sc.view_settings.view_transform='Standard';sc.view_settings.look='None'
vl=sc.view_layers[0];vl.use_pass_z=True;vl.use_pass_object_index=True
def state(ok):
    dec.hide_render=ok;rest.hide_render=not ok;dec.hide_viewport=ok;rest.hide_viewport=not ok
# Save actual editable source at default restored state, before configuring output nodes.
state(True);bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'sakura_skeleton.blend'))
def nodes_for(st):
    sc.use_nodes=True;t=sc.node_tree;t.nodes.clear()
    src=t.nodes.new('CompositorNodeRLayers');comp=t.nodes.new('CompositorNodeComposite');t.links.new(src.outputs['Image'],comp.inputs[0])
    file=t.nodes.new('CompositorNodeOutputFile');file.base_path=str(ROOT);file.format.file_format='PNG';file.format.color_mode='BW';file.format.color_depth='8'
    file.file_slots.clear()
    depth=t.nodes.new('CompositorNodeMapRange');depth.inputs[1].default_value=43;depth.inputs[2].default_value=87;depth.inputs[3].default_value=1;depth.inputs[4].default_value=0;depth.use_clamp=True;t.links.new(src.outputs['Depth'],depth.inputs[0])
    file.file_slots.new(st+'_depth');t.links.new(depth.outputs[0],file.inputs[-1])
    for key,i in ids.items():
        n=t.nodes.new('CompositorNodeIDMask');n.index=i;n.use_antialiasing=True;t.links.new(src.outputs['IndexOB'],n.inputs[0]);file.file_slots.new(st+'_id_'+key);t.links.new(n.outputs[0],file.inputs[-1])
white=mat('line white','FFFFFF',1,1)
for st,ok in [('decayed',False),('restored',True)]:
    state(ok);sc.render.engine=eevee_engine;sc.use_nodes=False;sc.render.filepath=str(ROOT/(st+'_beauty.png'));bpy.ops.render.render(write_still=True)
    sc.render.engine='CYCLES';sc.cycles.samples=1;nodes_for(st);bpy.ops.render.render(write_still=False)
    for name in [st+'_depth']+[st+'_id_'+k for k in ids]:
        matches=sorted(ROOT.glob(name+'*.png'))
        if not matches:raise RuntimeError('Missing compositor output '+name)
        matches[-1].replace(ROOT/(name+'.png'))
    sc.use_nodes=False;sc.render.engine='CYCLES';sc.cycles.samples=1;sc.render.use_freestyle=True;vl.material_override=white
    bg=world.node_tree.nodes['Background'];old=tuple(bg.inputs[0].default_value);bg.inputs[0].default_value=(1,1,1,1)
    sc.render.filepath=str(ROOT/(st+'_line.png'));bpy.ops.render.render(write_still=True)
    sc.render.use_freestyle=False;vl.material_override=None;bg.inputs[0].default_value=old
state(True);sc.render.engine=eevee_engine
(ROOT/'manifest.json').write_text(json.dumps({'blender':bpy.app.version_string,'size':[sc.render.resolution_x,sc.render.resolution_y],'camera_angle':35,'ortho_scale':camdata.ortho_scale,'states':['decayed','restored'],'mask_ids':ids,'anchors':{'pond':[-5,-10],'sakura':[5.7,5.2],'bridge':[0,0],'toro':[-7.4,-14.7],'teahouse':[0,13]},'pedestals':ped,'notes':'Composition skeleton only. Three sample trophies, not player progress. Flat ground; no final art.'},indent=2))
print('SAKURA_GATE1_COMPLETE',flush=True)
