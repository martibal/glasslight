import bpy, math, sys, json, pathlib, struct
from mathutils import Vector
from math import sin, cos, pi, sqrt
variant = sys.argv[-1]
factor = {'current':1.0,'minus10':.9,'minus20':.8}[variant]
out=pathlib.Path('output');out.mkdir(exist_ok=True)
# Actual original Glasslight palette and Compact panel board "small".
hexes=['#00a847','#1976f5','#e9a000','#b24de0','#ef2848']
regions=[1,1,0,0,0,1,1,1,0,0,4,1,2,2,2,4,1,3,2,2,4,4,4,4,4]
def linear(v): return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def rgb(h): return [linear(int(h[i:i+2],16)/255) for i in (1,3,5)]
def lab(c):
 r,g,b=c
 l=(.4122214708*r+.5363325363*g+.0514459929*b)**(1/3)
 m=(.2119034982*r+.6806995451*g+.1073969566*b)**(1/3)
 s=(.0883024619*r+.2817188376*g+.6299787005*b)**(1/3)
 return (.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s)
def unlab(L,a,b):
 l=(L+.3963377774*a+.2158037573*b)**3
 m=(L-.1055613458*a-.0638541728*b)**3
 s=(L-.0894841775*a-1.291485548*b)**3
 return (4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s)
def harmonize(h):
 _,a,b=lab(rgb(h))
 # Equal perceptual lightness; fit original chroma into gamut before variant scaling.
 lo,hi=0.,1.
 for _ in range(30):
  k=(lo+hi)/2
  if min(unlab(.66,a*k,b*k))>=0 and max(unlab(.66,a*k,b*k))<=1:lo=k
  else:hi=k
 # Avoid gamut-bound clipping; baseline preserves chroma subject to this common safety margin.
 k=lo*.97*factor
 return unlab(.66,a*k,b*k),(.66,sqrt(a*a+b*b)*k,math.degrees(math.atan2(b,a))%360)
palette=[harmonize(h) for h in hexes]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.device='CPU'
scene.cycles.samples=96;scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.025
scene.cycles.use_denoising=True;scene.cycles.max_bounces=12;scene.cycles.transmission_bounces=8
scene.cycles.glossy_bounces=6;scene.cycles.diffuse_bounces=4
scene.render.resolution_x=scene.render.resolution_y=1600;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
scene.view_settings.view_transform='AgX'
scene.world=bpy.data.worlds.new('Dark studio');scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.10,.12,.16,1);bg.inputs[1].default_value=.23
def matte(name,c,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough
 return m
boardmat=matte('Dark graphite matte',(.037,.044,.052),.78)
bedmat=matte('Charcoal socket floor',(.105,.115,.13),.86)
floor=matte('Studio charcoal',(.025,.032,.044),.85)
def box(name,loc,dim,mat,bevel=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dim
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mat)
 if bevel:
  mod=o.modifiers.new('Soft machined edge','BEVEL');mod.width=bevel;mod.segments=5
  mod=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 return o
# width 1; gap .07; max thickness .38 including .025 crown; recess .057.
pitch=1.07; half=2.64
box('Continuous socket bed',(0,0,-.2085),(5.84,5.84,.303),bedmat,.07)
# Dark frame and recessed rails. Upper face exactly z=0.
for sign in [-1,1]:
 box('Outer rim X',(sign*(half+.14),0,-.0285),(.28,5.84,.057),boardmat,.018)
 box('Outer rim Y',(0,sign*(half+.14),-.0285),(5.28,.28,.057),boardmat,.018)
for i in range(4):
 t=(i-1.5)*pitch
 box('Socket rail X',(t,0,-.0285),(.07,5.28,.057),boardmat,.012)
 box('Socket rail Y',(0,t,-.0285),(5.28,.07,.057),boardmat,.012)
box('Studio floor',(0,0,-.405),(200,200,.08),floor)
# Closed shared mesh: five segments per rounded vertical edge and shoulder.
# Rounded-square cross section with radius .14. Top crown rises by .025.
verts=[];faces=[]
def ring(extent,r,z):
 pts=[]
 for cx,cy,start in [(extent-r,extent-r,0),(-extent+r,extent-r,90),(-extent+r,-extent+r,180),(extent-r,-extent+r,270)]:
  for k in range(6):
   t=math.radians(start+k*18)
   pts.append((cx+r*cos(t),cy+r*sin(t),z))
 base=len(verts);verts.extend(pts)
 if base:
  for i in range(24):faces.append((base-24+i,base-24+(i+1)%24,base+(i+1)%24,base+i))
 return base
# bottom face and lower rounded edge; upper shoulder radius exactly .14
# Nonzero corner radii prevent coincident vertices at flat cap.
for j in range(6):
 a=j*pi/10
 ring(.5-.14*(1-sin(a)),max(.004,.14*sin(a)),.14*(1-cos(a)))
ring(.5,.14,.215)
for j in range(1,6):
 a=j*pi/10
 ring(.5-.14*(1-cos(a)),max(.004,.14*cos(a)),.215+.14*sin(a))
for j in range(1,9):
 f=1-j/9
 ring(.36*f,.004*f,.355+.025*(1-f*f))
faces.append(tuple(reversed(range(24))))
faces.append(tuple(range(len(verts)-24,len(verts))))
mesh=bpy.data.meshes.new('Glass tile shared solid 1 x 1 x .38');mesh.from_pydata(verts,[],faces);mesh.update()
# Use recalculated normals on all faces and smooth only the sides and crown.
import bmesh
bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
for p in mesh.polygons:p.use_smooth=True
def material(idx,etch=0):
 c=palette[idx][0]
 m=bpy.data.materials.new('Glass region %d etch %s'%(idx,etch));m.use_nodes=True
 n=m.node_tree.nodes;link=m.node_tree.links
 p=n.get('Principled BSDF');o=n.get('Material Output')
 p.inputs['Base Color'].default_value=(.96,.96,.96,1)
 p.inputs['Transmission Weight'].default_value=.85;p.inputs['IOR'].default_value=1.5
 p.inputs['Roughness'].default_value=.06;p.inputs['Coat Weight'].default_value=1;p.inputs['Coat Roughness'].default_value=.03
 # Volume absorption is the Cycles analogue of attenuationColor/distance.
 v=n.new('ShaderNodeVolumeAbsorption');v.inputs['Color'].default_value=(*c,1);v.inputs['Density'].default_value=1/.228
 link.new(v.outputs[0],o.inputs['Volume'])
 if etch:
  # Surface-local procedural normal and roughness frost, no overlay object.
  tex=n.new('ShaderNodeTexCoord');sep=n.new('ShaderNodeSeparateXYZ');link.new(tex.outputs['Generated'],sep.inputs[0])
  def op(kind,a,b=None):
   m=n.new('ShaderNodeMath');m.operation=kind
   for i,x in enumerate([a,b]):
    if x is None:continue
    if isinstance(x,(int,float)):m.inputs[i].default_value=x
    else:link.new(x,m.inputs[i])
   return m.outputs[0]
  x=op('SUBTRACT',sep.outputs['X'],.5);y=op('SUBTRACT',sep.outputs['Y'],.5)
  d=op('MINIMUM',op('ABSOLUTE',op('SUBTRACT',x,y)),op('ABSOLUTE',op('ADD',x,y)))
  stroke=op('LESS_THAN',d,.019);extent=op('LESS_THAN',op('MAXIMUM',op('ABSOLUTE',x),op('ABSOLUTE',y)),.24)
  top=op('GREATER_THAN',sep.outputs['Z'],.88)
  mask=op('MULTIPLY',op('MULTIPLY',stroke,extent),top)
  rough=op('ADD',.06,op('MULTIPLY',mask,etch))
  link.new(rough,p.inputs['Roughness']);link.new(op('ADD',.03,op('MULTIPLY',mask,etch)),p.inputs['Coat Roughness'])
  bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=etch;bump.inputs['Distance'].default_value=.006;bump.invert=True
  link.new(mask,bump.inputs['Height']);link.new(bump.outputs[0],p.inputs['Normal']);link.new(bump.outputs[0],p.inputs['Coat Normal'])
 return m
mats=[material(i) for i in range(5)]
mesh.materials.append(mats[0])
for i,r in enumerate(regions):
 row,col=divmod(i,5)
 o=bpy.data.objects.new('Tile %02d region %d'%(i,r),mesh);scene.collection.objects.link(o)
 o.location=((col-2)*pitch,(2-row)*pitch,-.057)
 slot=o.material_slots[0];slot.link='OBJECT'
 slot.material=material(r,.60 if i==7 else .35) if i in (7,12) else mats[r]
# One internal lit core at valid solution row0 col3. Diffuse emissive disk under the glass.
# Radial profile via generated position, transparent edge.
m=bpy.data.materials.new('Internal warm radial light');m.use_nodes=True
n=m.node_tree.nodes;n.clear();l=m.node_tree.links
o=n.new('ShaderNodeOutputMaterial');mix=n.new('ShaderNodeMixShader');tr=n.new('ShaderNodeBsdfTransparent');em=n.new('ShaderNodeEmission')
em.inputs[0].default_value=(1,.79,.46,1);em.inputs[1].default_value=2.4
tex=n.new('ShaderNodeTexCoord');dist=n.new('ShaderNodeVectorMath');dist.operation='DISTANCE';l.new(tex.outputs['Generated'],dist.inputs[0]);dist.inputs[1].default_value=(.5,.5,0)
ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.interpolation='EASE';ramp.color_ramp.elements[0].position=.10;ramp.color_ramp.elements[0].color=(1,1,1,1);ramp.color_ramp.elements[1].position=.49;ramp.color_ramp.elements[1].color=(0,0,0,1)
l.new(dist.outputs['Value'],ramp.inputs[0]);l.new(ramp.outputs[0],mix.inputs[0]);l.new(tr.outputs[0],mix.inputs[1]);l.new(em.outputs[0],mix.inputs[2]);l.new(mix.outputs[0],o.inputs[0])
bpy.ops.mesh.primitive_plane_add(size=.86,location=(pitch,2*pitch,-.045));bpy.context.object.name='Internal light beneath tile';bpy.context.object.data.materials.append(m)
def aim(o,target=(0,0,0)):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,power,w,h,target,color=(1,1,1)):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='RECTANGLE';d.size=w;d.size_y=h;d.color=color
 o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;aim(o,target)
area('Large rectangular upper-left softbox',(-3.5,2.5,6.2),1700,4.2,2.3,(0,0,0),(1,.94,.87))
area('Narrow rear strip',(3.2,3.8,3.2),380,4.4,.34,(0,0,0),(.75,.85,1))
area('Subtle side fill',(-4,-4,5),220,3,3,(0,0,0))
bpy.ops.object.camera_add(location=(3.6,-6.2,10.8));cam=bpy.context.object;aim(cam,(0,0,0));cam.data.type='ORTHO';cam.data.ortho_scale=8.25;scene.camera=cam
scene.render.filepath=str((out/(variant+'.png')).resolve())
bpy.ops.wm.save_as_mainfile(filepath=str((out/(variant+'.blend')).resolve()))
bpy.ops.render.render(write_still=True)
data=(out/(variant+'.png')).read_bytes()
assert data[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',data[16:24])==(1600,1600)
meta={'variant':variant,'chroma_factor':factor,'board_id':'small','region_map':regions,'source_palette':hexes,'linear_rgb':[x[0] for x in palette],'oklch':[x[1] for x in palette],'blender':bpy.app.version_string,'engine':scene.render.engine,'tile_width':1,'thickness':.38,'bevel_radius':.14,'crown':.025,'gap':.07,'recess':.057,'shared_geometry':True,'transmission':.85,'ior':1.5,'roughness':.06,'coat':1,'coat_roughness':.03,'attenuation_distance_analogue':.228,'dispersion':'not modelled in this RGB Cycles reference'}
(out/(variant+'.json')).write_text(json.dumps(meta,indent=2))
print('REFERENCE_RENDER_PASS',variant,len(data),flush=True)
