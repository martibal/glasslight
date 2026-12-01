"""Original P3 triangular lantern housing; metres, +Y up, face 0 faces +Z.
Art-only model. Cell meshes and input remain owned by technical implementation.
Requires numpy and trimesh (generation only). No runtime or external art dependencies.
"""
from pathlib import Path
import json, math
import numpy as np
import trimesh
from trimesh.visual.material import PBRMaterial
from trimesh.visual.texture import TextureVisuals
R=Path(__file__).resolve().parents[1];D=R/'assets/geometry';D.mkdir(exist_ok=True)
materials={
 'aged_brass':([145,119,83,255],.62,.44),
 'dark_patinated_iron':([58,56,51,255],.74,.24),
 'cut_edge':([193,167,123,255],.51,.32),
 'wood_post':([72,70,57,255],.85,.04),
}
def mat(m,key):
 color,rough,metal=materials[key];m.visual=TextureVisuals(material=PBRMaterial(name=key,baseColorFactor=color,roughnessFactor=rough,metallicFactor=metal));return m
# coordinate convention: triangle edge from vertices 30,150 at positive z (front face 0)
angles=np.deg2rad([30,150,270]);radius=1.7/(2*math.sin(math.pi/3))
def rings(profile):
 v=[]
 for y,s in profile:
  v.extend([[math.cos(a)*radius*s,y,math.sin(a)*radius*s] for a in angles])
 faces=[]
 for j in range(len(profile)-1):
  for i in range(3):
   a=j*3+i;b=j*3+(i+1)%3;c=b+3;d=a+3;faces.extend([[a,b,c],[a,c,d]])
 faces.extend([[2,1,0],[(len(profile)-1)*3,(len(profile)-1)*3+1,(len(profile)-1)*3+2]])
 mesh=trimesh.Trimesh(vertices=v,faces=faces,process=True);mesh.fix_normals();return mesh
scene=trimesh.Scene()
def add(name,mesh,key):scene.add_geometry(mat(mesh,key),node_name=name,geom_name=name)
# Three-ring roof, slim (0.22m height), not a bulky dome. Separate cut metal seams.
add('cap_skirt',rings([(.855,1.06),(.89,1.11),(.93,1.11)]),'dark_patinated_iron')
add('cap_edge',rings([(.929,1.111),(.946,1.10)]),'cut_edge')
add('cap_beveled_top',rings([(.945,1.10),(1.035,.78),(1.07,.52)]),'aged_brass')
add('cap_top_crown',rings([(1.069,.52),(1.09,.51)]),'dark_patinated_iron')
add('base_plate',rings([(-1.01,.80),(-.97,1.06),(-.89,1.10),(-.86,1.06)]),'dark_patinated_iron')
add('base_brass_lip',rings([(-.896,1.105),(-.872,1.105)]),'cut_edge')
for i,a in enumerate(angles):
 x=math.cos(a)*radius;z=math.sin(a)*radius
 m=trimesh.creation.box(extents=[.07,1.74,.07]);m.apply_translation([x,0,z]);add(f'corner_stile_{i}',m,'aged_brass')
 # cap rivet small geometric discs, one at each vertex
 m=trimesh.creation.icosphere(subdivisions=1,radius=.025);m.apply_translation([x*.97,.967,z*.97]);add(f'cap_rivet_{i}',m,'cut_edge')
# hanging handle, segmented half-loop, physical rounded thickness
pts=[[.16*math.cos(a),1.085+.17*math.sin(a),0] for a in np.linspace(0,math.pi,13)]
for i,(p,q) in enumerate(zip(pts[:-1],pts[1:])):add(f'handle_{i}',trimesh.creation.cylinder(radius=.018,sections=8,segment=[p,q]),'aged_brass')
(D/'lantern_housing.glb').write_bytes(scene.export(file_type='glb'))
post=trimesh.Scene()
def addpost(name,mesh,key):post.add_geometry(mat(mesh,key),node_name=name,geom_name=name)
for name,dims,center,key in [('post',(0.115,0.84,0.115),(0,-1.43,0),'wood_post'),('socket',(0.22,0.13,0.22),(0,-1.055,0),'aged_brass'),('foot',(0.42,0.10,0.36),(0,-1.9,0),'dark_patinated_iron')]:
 m=trimesh.creation.box(extents=dims);m.apply_translation(center);addpost(name,m,key)
(D/'lantern_post.glb').write_bytes(post.export(file_type='glb'))
models=[]
for p in sorted(D.glob('*.glb')):
 m=trimesh.load(p,force='scene');models.append({'file':p.relative_to(R).as_posix(),'triangles':sum(len(g.faces) for g in m.geometry.values()),'meshes':len(m.geometry),'bounds':m.bounds.tolist(),'bytes':p.stat().st_size,'parse':'PASS'})
(D/'anchors.json').write_text(json.dumps({'units':'m','up':'+Y','face0Normal':[0,0,1],'faceWidth':1.7,'paneHeight':1.7,'paneCenterY':0,'faceRadius':radius/2,'cellPlaneOffset':.02,'capTopY':1.26,'baseBottomY':-1.01,'anchor_post':[0,-1.01,0],'anchor_projection':[0,-1.95,0],'faceAnglesDegrees':[0,120,240],'models':models},indent=2));print(models)
