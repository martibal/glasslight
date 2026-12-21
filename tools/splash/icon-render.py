import bpy, json, math, sys
from mathutils import Vector
W,H,SPP=int(sys.argv[-4]),int(sys.argv[-3]),int(sys.argv[-2]); OUT=sys.argv[-1]
import os
CX,CY,CZ,LENS,TZ=7.5,-22,11,62,-0.3
SKY,MIST,EMBERS,NEAR=1.5,0.18,0,0
LITON=os.environ.get('LIT','1')=='1';SKYIMG=os.environ.get('SKYIMG','/home/claude/lantern4/sky.png')
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
d=json.load(open('/home/claude/lantern2/hex.json'))
def P(name,**k):
    m=bpy.data.materials.new(name);b=m.node_tree.nodes['Principled BSDF']
    for key,v in k.items(): b.inputs[key].default_value=v
    return m
cache={}
def get(key,fn):
    if key not in cache: cache[key]=fn()
    return cache[key]
brass=P('brass',**{'Base Color':(0.55,0.36,0.14,1),'Metallic':1,'Roughness':0.22})
dark=P('socket',**{'Base Color':(0.012,0.013,0.02,1),'Roughness':0.35})
def bright(c,f=1.0): return tuple(min(1,x*f) for x in c)
def cellmat(col,lit):
    def mk():
        c=tuple(col[:3]); m=P('cell',**{'Base Color':(*c,1),'Transmission Weight':0.85,'Roughness':0.08,'IOR':1.45,'Coat Weight':1.0,'Coat Roughness':0.03,
           'Emission Color':(*(tuple(0.7*w+0.3*x for w,x in zip((1,0.82,0.55),c)) if lit else c),1),'Emission Strength':(1.7 if lit else 0.12)})
        return m
    return get(('cell',tuple(round(x,3) for x in col),lit),mk)
def stdmat(m):
    col=m['col'] or [0.5,0.5,0.5]
    if (m['met'] or 0)>0.5: return brass
    if m['tp']=='MeshPhysicalMaterial' and m['tr']>0.3: return get('rear',lambda:P('rear',**{'Base Color':(0.7,0.8,0.9,1),'Transmission Weight':1,'Roughness':0.05}))
    if m['op']<0.5: return get('veil',lambda:P('veil',**{'Base Color':(0.05,0.07,0.12,1),'Alpha':0.15,'Roughness':0.2}))
    if max(col)<0.05: return dark
    return get(('edge',tuple(round(x,3) for x in col)),lambda:P('edge',**{'Base Color':(*col[:3],1),'Roughness':0.4,'Emission Color':(*col[:3],1),'Emission Strength':0.6}))
LITOBJ=[]
for i,m in enumerate(d['meshes']):
    if not m['cell'] and m['op']<0.5: continue
    p=m['P']; verts=[(p[j],-p[j+2],p[j+1]) for j in range(0,len(p),3)]
    I=m['I'] or list(range(len(verts)))
    faces=[tuple(I[j:j+3]) for j in range(0,len(I),3)]
    me=bpy.data.meshes.new('m%d'%i); me.from_pydata(verts,[],faces); me.update()
    ob=bpy.data.objects.new('o%d'%i,me); sc.collection.objects.link(ob)
    if m['cell'] and m['cell']['lit']: LITOBJ.append((ob,m['cell']))
    for poly in me.polygons: poly.use_smooth=True
    mat=cellmat(m['col'],m['cell']['lit'] and LITON) if m['cell'] else stdmat(m)
    me.materials.append(mat)
    if m['cell'] or mat.name.startswith(('rear','veil')): ob.visible_shadow=False
# merge-by-distance for smooth shading is skipped; auto smooth via modifier
zmin=min(v for m in d['meshes'] for v in m['P'][1::3])
# inner glow
bpy.ops.object.light_add(type='POINT',location=(0,0,0));L=bpy.context.object;L.data.energy=3500;L.data.color=(1,0.75,0.45);L.data.shadow_soft_size=1.0;L.visible_glossy=False;L.visible_transmission=False
fl=P('floor',**{'Base Color':(0.02,0.03,0.05,1),'Roughness':0.035})
_n=fl.node_tree.nodes;_b=_n['Principled BSDF'];_w=_n.new('ShaderNodeTexWave');_w.wave_type='BANDS';_w.bands_direction='Y';_w.inputs['Scale'].default_value=0.9;_w.inputs['Distortion'].default_value=6;_w.inputs['Detail'].default_value=4
_nz=_n.new('ShaderNodeTexNoise');_nz.inputs['Scale'].default_value=3;_bm=_n.new('ShaderNodeBump');_bm.inputs['Strength'].default_value=0.08;_bm.inputs['Distance'].default_value=0.2
_mx=_n.new('ShaderNodeMath');_mx.operation='ADD';fl.node_tree.links.new(_w.outputs[1],_mx.inputs[0]);fl.node_tree.links.new(_nz.outputs[0],_mx.inputs[1])
fl.node_tree.links.new(_mx.outputs[0],_bm.inputs['Height']);fl.node_tree.links.new(_bm.outputs[0],_b.inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=400,location=(0,0,zmin-0.02));bpy.context.object.data.materials.append(fl);bpy.context.object.hide_render=True
def emissive_img(name,path,strength,alpha=False):
    m=bpy.data.materials.new(name);nt=m.node_tree;nt.nodes.clear()
    tx=nt.nodes.new('ShaderNodeTexImage');tx.image=bpy.data.images.load(path);tx.extension='EXTEND'
    em=nt.nodes.new('ShaderNodeEmission');em.inputs[1].default_value=strength;nt.links.new(tx.outputs[0],em.inputs[0])
    out=nt.nodes.new('ShaderNodeOutputMaterial')
    if alpha:
        tr=nt.nodes.new('ShaderNodeBsdfTransparent');mx=nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(tx.outputs[1],mx.inputs[0]);nt.links.new(tr.outputs[0],mx.inputs[1]);nt.links.new(em.outputs[0],mx.inputs[2]);nt.links.new(mx.outputs[0],out.inputs[0])
    else: nt.links.new(em.outputs[0],out.inputs[0])
    return m
CAM=Vector((CX,CY,CZ));DIR=Vector((-CX,-CY,0)).normalized()
def card(mat,dist,width,aspect,bottom):
    c=CAM*Vector((1,1,0))+DIR*dist;h=width*aspect
    bpy.ops.mesh.primitive_plane_add(size=1,location=(c.x,c.y,bottom+h/2),rotation=(math.radians(90),0,math.atan2(-DIR.x,DIR.y)))
    o=bpy.context.object;o.scale=(width,h,1);o.data.materials.append(mat);o.visible_shadow=False;o.visible_camera=False;return o
fz=zmin-0.02
card(emissive_img('sky',SKYIMG,SKY),170,260,1800/2400,fz-40)
card(emissive_img('far','/home/claude/lantern4/mtn_far.png',1.0,True),150,230,1800/2400,fz-(1-0.86)*230*0.75)
card(emissive_img('near','/home/claude/lantern4/mtn_near.png',0.6,True),110,150,1800/2400,fz-(1-0.95)*150*0.75)
# mist band at the horizon
mist=bpy.data.materials.new('mist');nt=mist.node_tree;nt.nodes.clear()
tc=nt.nodes.new('ShaderNodeTexCoord');sep=nt.nodes.new('ShaderNodeSeparateXYZ');nt.links.new(tc.outputs['Generated'],sep.inputs[0])
mr=nt.nodes.new('ShaderNodeMapRange');mr.inputs[1].default_value=0;mr.inputs[2].default_value=1;nt.links.new(sep.outputs[1],mr.inputs[0])
fc=nt.nodes.new('ShaderNodeFloatCurve');nt.links.new(mr.outputs[0],fc.inputs[1])
cv=fc.mapping.curves[0];cv.points[0].location=(0,0);cv.points[1].location=(1,0);cv.points.new(0.25,0.55);fc.mapping.update()
em=nt.nodes.new('ShaderNodeEmission');em.inputs[0].default_value=(0.12,0.3,0.36,1);em.inputs[1].default_value=MIST
tr=nt.nodes.new('ShaderNodeBsdfTransparent');mx=nt.nodes.new('ShaderNodeMixShader');out=nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(fc.outputs[0],mx.inputs[0]);nt.links.new(tr.outputs[0],mx.inputs[1]);nt.links.new(em.outputs[0],mx.inputs[2]);nt.links.new(mx.outputs[0],out.inputs[0])
pass
# embers rising from the lantern and a few drifting near the camera
import random;random.seed(11)
def ember(strength):
    mo=bpy.data.materials.new('ember');nt=mo.node_tree;nt.nodes.clear();e=nt.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(1,0.62,0.28,1);e.inputs[1].default_value=strength
    o2=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(e.outputs[0],o2.inputs[0]);return mo
em1=ember(7)
for k in range(EMBERS):
    t=random.random()
    x=random.gauss(0,1.6+t*3);y=random.gauss(0,1.6+t*3);z=zmin+6+t*14+random.uniform(-1,1)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(0.03,0.07)*(1.2-t*0.5),location=(x,y,z),segments=8,ring_count=6);o=bpy.context.object;o.data.materials.append(em1);o.visible_shadow=False
for k in range(NEAR):
    d=random.uniform(6,11);c=CAM+DIR*d+Vector((random.uniform(-2.2,2.2),0,random.uniform(-3,4)))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(0.03,0.06),location=c,segments=8,ring_count=6);o=bpy.context.object;o.data.materials.append(em1);o.visible_shadow=False
def area(loc,e,s,c,tgt=(0,0,0)):
    bpy.ops.object.light_add(type='AREA',location=loc);a=bpy.context.object;a.data.energy=e;a.data.size=s;a.data.color=c
    a.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-9,-10,10),5000,8,(0.8,0.86,1.0)); area((10,9,14),6000,8,(0.4,0.55,1.0)); area((-3,-10,22),500,6,(1,0.85,0.7));bpy.context.object.visible_glossy=False
w=bpy.data.worlds.new('w');sc.world=w;w.node_tree.nodes['Background'].inputs[0].default_value=(0.01,0.02,0.035,1)
bpy.ops.object.camera_add(location=(CX,CY,CZ));cam=bpy.context.object;sc.camera=cam;cam.data.lens=LENS
cam.rotation_euler=(Vector((0,0,TZ))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.dof.use_dof=False;cam.data.dof.focus_distance=(cam.location-Vector((0,0,0))).length-2;cam.data.dof.aperture_fstop=1.2
sc.render.engine='CYCLES';sc.cycles.samples=SPP;sc.cycles.use_denoising=True
sc.cycles.max_bounces=10;sc.cycles.transmission_bounces=10;sc.cycles.caustics_reflective=False;sc.cycles.caustics_refractive=False
sc.render.film_transparent=True;sc.render.resolution_x=W;sc.render.resolution_y=H
sc.view_settings.view_transform='Standard';sc.view_settings.look='None';sc.view_settings.exposure=-0.2
sc.render.filepath=OUT
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/icon/hex.blend')
if os.environ.get('PROJ'):
    from bpy_extras.object_utils import world_to_camera_view
    bpy.context.view_layer.update();res=[]
    for ob,c in LITOBJ:
        pts=[];rpts=[]
        for v in ob.data.vertices:
            p=world_to_camera_view(sc,cam,ob.matrix_world@v.co);pts.append((round(p.x*W,1),round((1-p.y)*H,1)))
            wv=ob.matrix_world@v.co;r=wv.copy();r.z=2*fz-wv.z;q=world_to_camera_view(sc,cam,r);rpts.append((round(q.x*W,1),round((1-q.y)*H,1)))
        res.append({'face':c['face'],'id':c['id'],'pts':pts,'refl':rpts})
    json.dump(res,open(os.environ['PROJ'],'w'))
bpy.ops.render.render(write_still=True)
