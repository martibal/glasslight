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
stone=mat("stone","B4ACA0"); gravel=mat("path","C4B3A0"); pedestal=mat("pale limestone","D5C8B6"); dark=mat("shadow","2A2F55")
wood=mat("aged wood","57474B"); decay=mat("decay","8A8078"); red=mat("lacquer","A34C43")
water=mat("water","467F93",.3); water2=mat("ripples","9DC8C4",.4); dry=mat("dry silt","A38C78")
pink=[mat("petals"+str(i),h) for i,h in enumerate(["E8A0B4","D894A2","F3B6BD","DFA2AD"])]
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
path_right=sample([(1.2,-18),(2.8,-12),(4.8,-6),(4.8,-2),(4.05,-.25),(3.1666667,0)],96)
path_left=sample([(-3.1666667,0),(-4.05,.25),(-5.2,3),(-6.2,7),(-5.5,9.4),(-3.5,10.3),(-2.2,10.5)],96)
path=path_right+path_left
stream=sample([(4.8,13.9),(4.6,12.2),(2.3,8),(0,4),(0,0),(-.7,-3),(-2.8,-6),(-5,-10)],240)
for k,segment in enumerate([path_right,path_left]):
    strip("path_s_curve_"+str(k),segment,1.6,.045,gravel)
    for i in range(4,len(segment)-4,5):
        x,y=segment[i]
        ico("path_paving",(x,y,.072),(.59,.28,.032),stone,2)
for i,(x,y) in enumerate([(7,-14),(-8,-3),(7,9),(-7,13),(6.6,15),(-6,-15)]):
    for j in range(3):
        ico("rock_group",(x+random.uniform(-.8,.8),y+random.uniform(-.6,.6),.24),(.4+random.random()*.4,.4+random.random()*.4,.3+random.random()*.4),stone)
for i in range(50):
    x=random.uniform(-8.4,8.4);y=random.uniform(-17,17)
    if min(math.hypot(x-a,y-b) for a,b in path+stream)<1.5: continue
    ico("grass_mound",(x,y,.05),(.5,.8,.12),grass2,1)
# eight trophy pedestals, with examples on three only in restored state.
ped=[(-.8,-12.5),(4.0,-11.7),(6.9,-6.5),(6.3,-1.7),(-3.4,-2.1),(-7.4,3.3),(-7.4,8),(-4.7,12.4)]
for i,(x,y) in enumerate(ped):
    cyl("pedestal_%02d"%i,(x,y,.20),.66,.40,pedestal,32)
    cyl("pedestal_cap_%02d"%i,(x,y,.44),.78,.08,pedestal,32)
def trophy(x,y,i):
    z=.48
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
sun("moon",(math.radians(28),math.radians(-35),math.radians(-30)),3.2,"DCE1F4")
sun("soft_fill",(math.radians(48),math.radians(25),math.radians(170)),1.15,"F1C1A7")
world=bpy.data.worlds.new("Blue hour");sc.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(*rgb("1B2147"),1);world.node_tree.nodes['Background'].inputs[1].default_value=.85
# Same 35-degree orthographic camera, fitted to raised island.
camdata=bpy.data.cameras.new("Garden camera");cam=bpy.data.objects.new("Garden camera",camdata);common.objects.link(cam)
target=Vector((0,0,-.15));cam.location=target+Vector((0,-math.cos(math.radians(35))*65,math.sin(math.radians(35))*65))
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();camdata.type='ORTHO';camdata.ortho_scale=40.1;sc.camera=cam
up=Vector((0,sin(math.radians(35)),cos(math.radians(35))))
forward=(target-cam.location).normalized()
def bgpoint(x,y,d): return tuple(target+forward*d+Vector((x,0,0))+up*y)
def gradmat(name,stops):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;t.nodes.clear()
    out=t.nodes.new('ShaderNodeOutputMaterial');em=t.nodes.new('ShaderNodeEmission');tex=t.nodes.new('ShaderNodeTexCoord');sep=t.nodes.new('ShaderNodeSeparateXYZ');r=t.nodes.new('ShaderNodeValToRGB')
    t.links.new(tex.outputs['Generated'],sep.inputs[0]);t.links.new(sep.outputs['Z'],r.inputs[0])
    ramp=r.color_ramp;ramp.interpolation='LINEAR'
    # Set endpoints first, then interior stops (avoids changing element ordering).
    ramp.elements[0].color=(*rgb(stops[0][1]),1);ramp.elements[1].color=(*rgb(stops[-1][1]),1)
    for p,h in stops[1:-1]: ramp.elements.new(p).color=(*rgb(h),1)
    t.links.new(r.outputs[0],em.inputs[0]);t.links.new(em.outputs[0],out.inputs[0]);return m
sky=gradmat("Sky continuous",[(0,"656789"),(.43,"E89A7A"),(1,"1B2147")])
mesh("backdrop_sky",[bgpoint(x,y,52) for x,y in [(-25,-20.1),(25,-20.1),(25,20.1),(-25,20.1)]],[(0,1,2,3)],sky)
for k,(d,base,stops) in enumerate([(46,14,[(0,"656789"),(.65,"9098B1"),(1,"9CAAC8")]),(41,10,[(0,"656789"),(.55,"747B98"),(1,"697A9B")])]):
    vs=[bgpoint(-25,-25,d)]
    for j in range(51):
        x=-25+j; y=base+1.2*sin(j*.31+k)+.7*sin(j*.76+1.6*k)+.3*cos(j*1.31)
        vs.append(bgpoint(x,y,d))
    vs.append(bgpoint(25,-25,d))
    mesh("backdrop_mountain_"+str(k),vs,[tuple(range(len(vs)))],gradmat("mountain haze "+str(k),stops))
# Both states use exactly the same anchors.
def pond_shape(n,z,m):
    vs=[(-5,-10,z)]
    for i in range(64):
        a=2*pi*i/64;w=1+.08*sin(3*a);vs.append((-5+3.4*cos(a)*w,-10+4.0*sin(a)*w,z))
    return mesh(n,vs,[(0,i+1,(i+1)%64+1) for i in range(64)],m)
def pond(ok):
    strip("pond_stream",stream,1.3,.08,water if ok else dry)
    sx,sy=4.8,13.9
    for side in (-1,1):
        for j in range(4):
            ico("pond_source_rock",(sx+side*(.72+.1*(j%2)),sy-.28+j*.40,.30+.10*(j%3)),(.38,.48,.35+.10*(j%3)),stone if ok else decay,2)
    for j in range(4):
        ico("pond_source_back",(sx-.63+j*.42,sy+1.02,.57),(.37,.40,.52),stone if ok else decay,2)
    cube("pond_source_step",(sx,sy+.53,.25),(1.32,1.06,.50),stone if ok else decay,bev=.06)
    if ok:
        cube("pond_source_upper_water",(sx,sy+.42,.53),(.94,.83,.055),water,bev=.015)
        vs=[];fs=[]
        for k in range(13):
            t=k/12;z=.53-.45*t;yy=sy+.025-.47*t
            for j in range(9):
                u=j/8
                vs.append((sx+(u-.5)*(.94+.18*t),yy-.018*sin(u*pi*6)*sin(t*pi),z))
        for k in range(12):
            for j in range(8):
                i=k*9+j;fs.append((i,i+1,i+10,i+9))
        fall=mesh("pond_cascade_sheet",vs,fs,water2)
        for poly in fall.data.polygons:poly.use_smooth=True
        for j in range(7):
            ico("pond_foam",(sx-.46+j*.15,sy-.5,.09),(.15,.17,.05),water2,2)
    pond_shape("pond_basin",.07,water if ok else dry)
    for i in range(15):
        a=2*pi*i/15;ico("pond_bank",(-5+3.5*cos(a),-10+4.15*sin(a),.12),(.38,.44,.27),stone if ok else decay,1)
    if ok:
        for x,y in [(-6,-8.8),(-4.1,-10.1),(-5.7,-12.2)]:
            cyl("pond_lily",(x,y,.1),.42,.04,grass2,20)
            ico("pond_flower",(x,y,.22),(.18,.18,.13),pink[2])
        for x,y in [(-4.7,-8),(-6.2,-10.8),(-3.8,-12)]:
            ico("pond_koi",(x,y,.11),(.17,.42,.08),paper);ico("pond_koi_tail",(x,y+.36,.11),(.23,.15,.045),red)
        for i in range(6):
            x,y=stream[22+i*26]
            if y>-5 and abs(y)>1.5:
                cube("pond_ripple",(x,y,.095),(.35,.025,.01),water2,rot=(0,0,.12))
    else:
        for i in range(18):
            x=-5+random.uniform(-2.5,2.5);y=-10+random.uniform(-2.8,2.8)
            rod("pond_crack",(x,y,.087),(x+random.uniform(-.7,.7),y+.5,.087),.018,wood)
        for x,y in [(-7.8,-10),(-3.1,-12),(-6,-6.8)]:
            for j in range(4): rod("pond_dead_reed",(x+j*.13,y,.08),(x+j*.12+.16,y+.12,.65+random.random()*.5),.025,decay)
def bridge(ok):
    # Span crosses stream along x at y=0.
    for j in range(17):
        x=-2.85+j*(5.7/16);z=.105+1.25*(1-(x/2.85)**2)
        if ok or j not in (5,6,7,8,9,10,11,12):
            cube("bridge_plank",(x,0,z),(.375,1.62,.18),red if ok else decay,rot=(0,.22*x/2.85,0 if ok else random.uniform(-.12,.12)),bev=.035)
        for y in (-.78,.78):
            if ok or j in (0,1,3,13,15,16):
                if j%2==0 or not ok: rod("bridge_post",(x,y,z),(x,y,z+.79),.075,red if ok else wood)
            if j<16 and (ok or j in (0,1,2,13,14,15)):
                nx=x+5.7/16;nz=.105+1.25*(1-(nx/2.85)**2)
                rod("bridge_rail",(x,y,z+.78),(nx,y,nz+.78),.08,red if ok else decay)
            if ok and j in (2,14):
                cube("bridge_lantern",(x,y,z+1.03),(.23,.23,.34),gold);light("bridge_light",(x,y,z+1.1),"FFC46B",45,.4)
# Batched organic foliage: irregular overlapping lobes, not separate spheres.
def foliage(n,lobes,mats):
    vs=[];fs=[];mi=[]
    for (x,y,z),(rx,ry,rz),idx,phase in lobes:
        base=len(vs); sides=9; rings=5
        vs.append((x,y,z-rz))
        for j in range(1,rings):
            a=-pi/2+pi*j/rings
            for k in range(sides):
                b=2*pi*k/sides
                w=1+.105*sin(3*b+phase+j*.7)+.055*cos(5*b-phase)
                vs.append((x+rx*cos(a)*cos(b)*w,y+ry*cos(a)*sin(b)*w,z+rz*sin(a)))
        top=len(vs);vs.append((x,y,z+rz))
        for k in range(sides):
            fs.append((base,base+1+(k+1)%sides,base+1+k));mi.append(idx)
        for j in range(rings-2):
            for k in range(sides):
                a=base+1+j*sides+k;b=base+1+j*sides+(k+1)%sides
                fs.append((a,b,b+sides,a+sides));mi.append(idx)
        a=base+1+(rings-2)*sides
        for k in range(sides):
            fs.append((a+k,a+(k+1)%sides,top));mi.append(idx)
    o=mesh(n,vs,fs,mats[0])
    for m in mats[1:]:o.data.materials.append(m)
    for p,i in zip(o.data.polygons,mi):
        p.material_index=i;p.use_smooth=True
    return o

def sakura(ok):
    x,y=5.35,4.8
    rng=random.Random(290)
    trunk=[(x,y,0),(x-.20,y+.12,1.35),(x+.12,y-.04,2.65),(x-.36,y+.24,3.75),(x+.20,y+.30,4.65)]
    for i in range(4):rod("sakura_trunk",trunk[i],trunk[i+1],.40-i*.067,wood,.34-i*.07)
    lobes=[]
    for j in range(9):
        a=j*2*pi/9+rng.uniform(-.23,.23)
        start=trunk[1+j%3]
        radius=rng.uniform(1.55,2.75)
        if sin(a)>.35:radius*=.75
        mid=(x+radius*.55*cos(a),y+radius*.47*sin(a),3.45+rng.uniform(-.25,.75))
        tip=(x+radius*cos(a),y+radius*.84*sin(a),4.65+rng.uniform(-.55,.70))
        rod("sakura_branch",start,mid,.16,wood,.095)
        rod("sakura_branch",mid,tip,.095,wood,.032)
        for q in range(4):
            b=a+(q-1.5)*.37
            end=(tip[0]+.69*cos(b),tip[1]+.58*sin(b),tip[2]+rng.uniform(.05,.78))
            rod("sakura_twig",mid,end,.042,wood,.012)
            for k in range(5):
                ang=rng.random()*2*pi; rr=rng.uniform(.06,.42)
                p=(end[0]+rr*cos(ang),end[1]+rr*sin(ang),end[2]+rng.uniform(-.22,.32))
                z=rng.uniform(.18,.32)
                lobes.append((p,(z*rng.uniform(1.2,1.9),z*1.15,z*.78),rng.randrange(4),rng.random()*6))
        for k in range(13):
            p=(tip[0]+rng.uniform(-.60,.60),tip[1]+rng.uniform(-.52,.52),tip[2]+rng.uniform(-.26,.42))
            z=rng.uniform(.24,.43)
            lobes.append((p,(z*1.3,z,z*.82),rng.randrange(4),rng.random()*6))
    if ok:foliage("sakura_layered_blossoms",lobes,pink)
    else:
        for j in range(18):
            a=rng.random()*2*pi;r=rng.uniform(.6,2.6)
            ico("sakura_dead_leaf",(x+r*cos(a),y+r*sin(a),.06),(.16,.1,.04),decay,1)

def toro(ok):
    x,y=6.95,-10.15
    before=set(C.objects)
    m=stone if ok else decay
    cyl("toro_base_lower",(x,y,.12),.57,.24,m,8)
    cyl("toro_base_upper",(x,y,.30),.43,.12,m,8)
    rod("toro_column",(x,y,.35),(x,y,1.30),.19,m,.14)
    cyl("toro_column_cap",(x,y,1.34),.27,.12,m,8)
    cube("toro_chamber_floor",(x,y,1.46),(.77,.77,.15),m,bev=.045)
    cube("toro_chamber_ceiling",(x,y,2.02),(.77,.77,.14),m,bev=.045)
    for dx in (-.30,.30):
        for dy in (-.30,.30):
            cube("toro_chamber_pillar",(x+dx,y+dy,1.74),(.14,.14,.52),m,bev=.022)
    for side in range(4):
        vs=[];fs=[]
        for layer in (0,-.09):
            for k in range(9):
                t=k/8
                for j in range(13):
                    u=j/12;rad=.075+.62*t;along=(u*2-1)*rad
                    xx,yy=along,-rad;ang=side*pi/2
                    zz=2.65-.46*t+.20*t**5+.17*(abs(2*u-1)**5)*t**3+layer
                    vs.append((x+xx*cos(ang)-yy*sin(ang),y+xx*sin(ang)+yy*cos(ang),zz))
        n=117
        for layer in (0,n):
            for k in range(8):
                for j in range(12):
                    i=layer+k*13+j;fs.append((i,i+1,i+14,i+13) if layer==0 else (i,i+13,i+14,i+1))
        for j in range(12):
            i=104+j;fs.append((i,i+n,i+n+1,i+1))
        o=mesh("toro_curved_roof",vs,fs,m)
        for poly in o.data.polygons:poly.use_smooth=True
    cyl("toro_finial_base",(x,y,2.66),.16,.12,m,12)
    ico("toro_finial",(x,y,2.81),(.15,.15,.16),m,3)
    if ok:
        ico("toro_flame",(x,y,1.73),(.13,.13,.22),gold,2)
        light("toro_light",(x,y,1.74),"FFC46B",150,.65)
    else:
        from mathutils import Matrix
        bpy.context.view_layer.update()
        # Tilt the identical lantern sideways, with a fracture at the column.
        R=Matrix.Translation(Vector((x,y-1.45,.55))) @ Matrix.Rotation(math.radians(-83),4,'X') @ Matrix.Translation(Vector((-x,-y,0)))
        for o in list(C.objects):
            if o in before:continue
            o.matrix_world=R@o.matrix_world
            if o.name.startswith(("toro_chamber","toro_curved_roof","toro_finial")):
                o.location.y+=.19;o.location.x-=.13
        for dx,dy,dz in [(.13,-1.40,.68),(-.26,-1.25,.57),(.32,.72,.42),(-.36,.52,.44),(.0,.25,.52)]:
            ico("toro_moss",(x+dx,y+dy,dz),(.22,.30,.095),grass2,2)
        for dx,dy in [(-.65,-.8),(.43,-.65),(-.52,-.13)]:
            ico("toro_fragment",(x+dx,y+dy,.11),(.15,.11,.10),m,1)
def teahouse(ok):
    x,y=-.8,11.35
    cube("teahouse_base",(x,y,-.18),(5.6,4.8,1.36),stone,bev=.08)
    for a in (-2.4,2.4):
        for b in (-1.9,1.9):rod("teahouse_post",(x+a,y+b,.48),(x+a,y+b,3.45),.13,wood)
    for j in range(7):
        xx=x-2.1+j*.7
        if ok or j not in (2,3,5):
            cube("teahouse_paper",(xx,y-1.92,1.9),(.61,.1,2.65),paper if ok else decay)
        rod("teahouse_screen_frame",(xx-.33,y-1.99,.52),(xx-.33,y-1.99,3.3),.047,wood)
        if ok or j not in (2,3,5):
            for zz in (1.12,1.70,2.28,2.86):
                rod("teahouse_shoji_lattice",(xx-.32,y-2.0,zz),(xx+.32,y-2.0,zz),.028,wood)
            rod("teahouse_shoji_lattice",(xx,y-2.0,.60),(xx,y-2.0,3.2),.025,wood)
    for a in (-2.44,2.44):cube("teahouse_side",(x+a,y,1.9),(.12,3.7,2.65),decay if not ok else paper)
    cube("teahouse_back",(x,y+1.94,1.9),(4.9,.14,2.65),wood)
    # Curved Japanese roof with extended eaves and lifted corners.
    for side in (-1,1):
        for j in range(16):
            if not ok and side==-1 and j in (5,6,7,8):continue
            x0=x-3.45+j*6.9/16;x1=x-3.45+(j+1)*6.9/16
            vs=[]
            for zz in (0,-.15):
                for xx in (x0,x1):
                    for k in range(9):
                        u=k/8;yy=y+side*3.0*u
                        z=4.48-1.35*u+.43*u**5+.40*(abs(xx-x)/3.45)**5*u**3+zz
                        vs.append((xx,yy,z))
            fs=[]
            for k in range(8):
                fs.extend([(k,k+1,k+10,k+9),(18+k,27+k,28+k,19+k),(k,18+k,19+k,k+1),(9+k,10+k,28+k,27+k)])
            fs.extend([(0,9,27,18),(8,26,35,17)])
            mesh("teahouse_roof_tile",vs,fs,roof if ok else decay)
        for j in range(16):
            xx=x-3.45+j*6.9/16
            z=3.56+.40*(abs(xx-x)/3.45)**5
            rod("teahouse_eave",(xx,y+side*3,z),(xx+6.9/16,y+side*3,3.56+.40*(abs(xx+6.9/16-x)/3.45)**5),.085,wood)
    rod("teahouse_ridge",(x-3.4,y,4.52),(x+3.4,y,4.52),.15,roof)
    cube("teahouse_veranda",(x,y-2.24,.49),(4.8,.53,.18),wood if ok else decay,bev=.035)
    cube("teahouse_lintel",(x,y-1.98,3.36),(5.04,.18,.18),wood)
    for j in range(3):
        cube("teahouse_entry_step",(x-1.45,y-2.60-.22*j,.36-.13*j),(1.18,.32,.14),wood if ok else decay,bev=.025)
    if ok:light("teahouse_light",(x,y-1.6,2.1),"FFC46B",360,1.4)
for C,ok in [(dec,False),(rest,True)]:
    random.seed(100)
    pond(ok);bridge(ok);sakura(ok);toro(ok);teahouse(ok)
    if ok:
        for i in (0,1,3):trophy(*ped[i],i)
C=common
# Grade the terrain while keeping objects upright.
from mathutils import Matrix
S=.90
GRADE=.26
def original_height(x,y):
    rr=math.sqrt(((x+5)/3.7)**2+((y+10)/4.4)**2)
    t=max(0,min(1,(rr-1)/.5));t=t*t*(3-2*t)
    return GRADE*(-10+(y+10)*t)*S
def stream_height(y):
    if y<=-8.5:return GRADE*S*(-10)
    if y>=-4.5:return GRADE*S*y
    t=(y+8.5)/4
    return GRADE*S*(-10 + 5.5*(3*t*t-2*t*t*t)+4*(t*t*t-t*t))
def height(x,y):
    h=original_height(x,y)
    dist=min(math.hypot(x-a,y-b) for a,b in stream)
    if dist<1.6:
        w=max(0,min(1,(1.6-dist)/.85));w=w*w*(3-2*w)
        h=(1-w)*h+w*(stream_height(y)-.07)
    return h
def grade_mesh(o,basin=False):
    iswater=o.name.startswith("pond_stream")
    for v in o.data.vertices:
        x,y,z=v.co
        v.co=(S*x,S*y,.07+stream_height(y) if iswater else z+(original_height(-5,-10) if basin else height(x,y)))
    if iswater:
        for poly in o.data.polygons:poly.use_smooth=True
def grade_obj(o,anchor=None):
    x,y,z=o.location
    ax,ay=anchor or (x,y)
    o.location=(x*S,y*S,z+height(ax,ay))
def affine_group(coll,prefix,anchor,scale=1,angle=0):
    cx,cy=anchor
    T=Matrix.Translation(Vector((cx*S,cy*S,height(cx,cy)))) @ Matrix.Rotation(math.radians(angle),4,'Z') @ Matrix.Diagonal((scale,scale,scale,1)) @ Matrix.Translation(Vector((-cx,-cy,0)))
    for o in coll.objects:
        if o.name.startswith(prefix):o.matrix_world=T@o.matrix_world
top=bpy.data.objects.get("terrain_top")
if top:
    verts=[];faces=[];R=40
    for j in range(R+1):
        for x,y,z in rings[-1]:verts.append((x*j/R,y*j/R,0))
    for j in range(R):
        for i in range(N):
            a=j*N+i;b=j*N+(i+1)%N;c=(j+1)*N+(i+1)%N;d=(j+1)*N+i
            faces.append((a,d,c,b))
    top.data.clear_geometry();top.data.from_pydata(verts,[],faces);top.data.update()
    for poly in top.data.polygons: poly.use_smooth=True
bpy.context.view_layer.update()
for o in common.objects:
    if o.name.startswith(('terrain_','path_s_curve')):grade_mesh(o)
    elif o.name.startswith(('path_paving','rock_group','grass_mound','pedestal_')):grade_obj(o)
for coll in (dec,rest):
    affine_group(coll,'sakura_',(5.35,4.8))
    affine_group(coll,'toro_',(6.95,-10.15),1.8,0)
    affine_group(coll,'teahouse_',(-.8,11.35),1,18)
    affine_group(coll,'bridge_',(0,0))
    for o in coll.objects:
        if o.name.startswith('pond_stream'):grade_mesh(o)
        elif o.name.startswith('pond_basin'):grade_mesh(o,True)
        elif o.name.startswith('pond_cascade_sheet'):
            for v in o.data.vertices:
                x,y,z=v.co;v.co=(S*x,S*y,z+stream_height(13.9))
        elif o.name.startswith(('pond_source','pond_foam')):
            x,y,z=o.location;o.location=(S*x,S*y,z+stream_height(13.9))
        elif o.name.startswith('pond_ripple'):
            x,y,z=o.location;o.location=(S*x,S*y,z+stream_height(y))
        elif o.name.startswith('pond_'):grade_obj(o,(-5,-10))
        elif o.name.startswith('trophy_'):
            x,y,z=o.location;ax,ay=min([ped[i] for i in (0,1,3)],key=lambda q:(x-q[0])**2+(y-q[1])**2)
            o.location=(ax*S+(x-ax)*.91,ay*S+(y-ay)*.91,.48+(z-.48)*.91+height(ax,ay))
            if o.type=='MESH':o.scale*=.91
# Revision 3: a continuous ground surface, with a reserved interactive core.
C=common
for o in list(common.objects):
    if o.name.startswith("terrain_"):bpy.data.objects.remove(o,do_unlink=True)
landm=[grass,grass2,mat("sage shaded","52765B"),mat("sage sunward","6C8B62"),mat("blue green","48655D")]
def landscape_height(x,y):
    cy=max(-21,min(21,y))
    h=height(x,cy)
    outside=max(abs(x)-9.2,abs(y)-18.5,0)
    t=min(1,outside/5);t=t*t*(3-2*t)
    return h+t*(1.1*sin(x*.25+y*.16)+.7*cos(x*.33-y*.12)+.45*sin(y*.44+x*.38))
nx,ny=112,144
vs=[];fs=[]
for j in range(ny+1):
    v=j/ny
    for i in range(nx+1):
        x=-27+54*i/nx
        rear=23.8+2.1*sin(x*.25)+1.3*cos(x*.53)
        y=-43+(rear+43)*v
        vs.append((S*x,S*y,landscape_height(x,y)-.015))
for j in range(ny):
    for i in range(nx):
        k=j*(nx+1)+i;fs.append((k,k+1,k+nx+2,k+nx+1))
land=mesh("terrain_continuous",vs,fs,landm[0])
for m in landm[1:]:land.data.materials.append(m)
for p in land.data.polygons:
    x,y,_=vs[p.vertices[0]]
    f=.6*sin(x*.7+y*.25)+.4*cos(x*.37-y*.51)+.2*sin(y*1.2)
    p.material_index=0 if abs(f)<.25 else (2 if f<-.25 else 3)
    if abs(x)>8.7:p.material_index=4 if f<.4 else 1
    p.use_smooth=True
# Replace the regular oval stepping stones with irregular flagstones.
for o in list(common.objects):
    if o.name.startswith("path_paving"):bpy.data.objects.remove(o,do_unlink=True)
rng=random.Random(812)
for segment in (path_right,path_left):
    prev=None
    for i in range(3,len(segment)-3):
        x,y=segment[i]
        if prev and math.hypot(x-prev[0],y-prev[1])<.57:continue
        prev=(x,y)
        a=Vector(segment[i-1]);b=Vector(segment[i+1]);d=(b-a).normalized();q=Vector((-d.y,d.x))
        for lane in (-1,1):
            cx=x+q.x*.36*lane;cy=y+q.y*.36*lane
            pts=[]
            for j in range(7):
                ang=2*pi*j/7;w=rng.uniform(.83,1.15)
                dx=d.x*.28*cos(ang)*w+q.x*.34*sin(ang)*w
                dy=d.y*.28*cos(ang)*w+q.y*.34*sin(ang)*w
                px=cx+dx;py=cy+dy;pts.append((S*px,S*py,height(px,py)+.072))
            mesh("path_flagstone",pts,[tuple(range(7))],stone if rng.random()<.6 else gravel)
rng=random.Random(129)
anchors=[(-5,-10),(5.35,4.8),(0,0),(6.95,-10.15),(-.8,11.35)]
lobes=[];folm=[grass2,landm[2],landm[3],landm[4]]
for j in range(215):
    x=rng.uniform(-14,14);y=rng.uniform(-24,21)
    if min(math.hypot(x-a,y-b) for a,b in path+stream)<1.38:continue
    if min(math.hypot(x-a,y-b) for a,b in anchors)<2.8:continue
    if min(math.hypot(x-a,y-b) for a,b in ped)<1.32:continue
    if abs(x)<7.8 and -17<y<15 and sin(x*.62+y*.29)+cos(y*.55)<.1:continue
    size=rng.uniform(.36,.90) if abs(x)<9.4 else rng.uniform(.65,1.4)
    for k in range(rng.randrange(3,6)):
        px=x+rng.uniform(-.55,.55)*size;py=y+rng.uniform(-.55,.55)*size
        h=landscape_height(px,py)
        lobes.append(((S*px,S*py,h+size*.22),(size*rng.uniform(.45,.84),size*rng.uniform(.46,.84),size*rng.uniform(.28,.59)),rng.randrange(4),rng.random()*6))
foliage("landscape_organic_plantings",lobes,folm)
# Layered silhouettes at the edge, same background in both states.
pine=[mat("pine deep","254B46"),mat("pine middle","315A50"),mat("pine tip","41665A")]
lobes=[]
for x,y,ht in [(-11,-12,3.8),(11,-15,4.0),(-11,5,4.4),(11,7,4.8),(-9.7,17,4.0),(10.5,18,4.6),(-4,22,3.1),(2,22,3.5),(6,22,4.0),(-13,20,5.0),(14,21,5.3)]:
    X,Y=S*x,S*y;z=landscape_height(x,y)
    rod("landscape_tree_trunk",(X,Y,z),(X+.18,Y,z+ht),.14,wood,.05)
    for tier in range(5):
        t=tier/5;rad=(1-t)*ht*.32+.16
        for k in range(6):
            a=2*pi*k/6+tier*.63
            lobes.append(((X+rad*.48*cos(a),Y+rad*.48*sin(a),z+ht*(.30+.13*tier)),(rad*.7,rad*.63,ht*.16),min(2,tier//2),a))
foliage("landscape_forest",lobes,pine)
# Define the channel visually without changing its course.
for C,ok in [(dec,False),(rest,True)]:
    rng=random.Random(77)
    bankmat=stone if ok else decay
    for i in range(5,len(stream)-9,9):
        x,y=stream[i]
        if abs(y)<1.35 or y<-7.5:continue
        a=Vector(stream[i-1]);b=Vector(stream[i+1]);d=(b-a).normalized();q=Vector((-d.y,d.x))
        for sign in (-1,1):
            px=x+q.x*sign*rng.uniform(.69,.94);py=y+q.y*sign*.79
            if min(math.hypot(px-a,py-b) for a,b in path)<.9:continue
            ico("pond_natural_bank",(px*S,py*S,landscape_height(px,py)+.12),(.24+rng.random()*.17,.28+rng.random()*.16,.15+rng.random()*.15),bankmat,1)
        if not ok:
            px=x+q.x*rng.uniform(-.45,.45);py=y+q.y*rng.uniform(-.45,.45)
            ico("pond_exposed_silt_stone",(S*px,S*py,stream_height(py)+.10),(.15,.23,.10),bankmat,1)
C=common
from bpy_extras.object_utils import world_to_camera_view
def projected_bounds(objects):
    pts=[world_to_camera_view(sc,cam,o.matrix_world@v.co) for o in objects if o.type=='MESH' for v in o.data.vertices]
    return [min(p.x for p in pts),min(p.y for p in pts),max(p.x for p in pts),max(p.y for p in pts)]
sc.render.engine='BLENDER_EEVEE_NEXT' if (4,2,0)<=bpy.app.version<(5,0,0) else 'BLENDER_EEVEE'
eevee_engine=sc.render.engine
sc.cycles.samples=4
sc.cycles.use_denoising=False
if hasattr(sc,'eevee') and hasattr(sc.eevee,'taa_render_samples'):sc.eevee.taa_render_samples=16
sc.render.resolution_x=2580 if os.getenv("GLASSLIGHT_FINAL")=="1" else 1290
sc.render.resolution_y=5600 if os.getenv("GLASSLIGHT_FINAL")=="1" else 2796
sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
bpy.context.view_layer.update()
terrain_bounds=projected_bounds([o for o in common.objects if o.name.startswith('terrain_')])
print('TERRAIN_BOUNDS',terrain_bounds,flush=True)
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
(ROOT/'manifest.json').write_text(json.dumps({'blender':bpy.app.version_string,'size':[sc.render.resolution_x,sc.render.resolution_y],'camera_angle':35,'ortho_scale':camdata.ortho_scale,'states':['decayed','restored'],'mask_ids':ids,'anchors':{'pond':[-4.5,-9],'sakura':[4.815,4.32],'bridge':[0,0],'toro':[6.255,-9.135],'teahouse':[-.72,10.215]},'pedestals':[(x*S,y*S) for x,y in ped],'terrain_bounds':terrain_bounds,'ui_zones':{'top':.12,'bottom':.20},'notes':'Gate 1 revision 3: continuous landscape, irregular flagstones, layered Sakura crown, natural banks and refined shoji. Original XY anchors and 35-degree shared camera. Actual Blender beauty, no generated images.'},indent=2))
print('SAKURA_GATE1_COMPLETE',flush=True)
