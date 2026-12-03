import bpy, math, os
from mathutils import Vector
from math import sin, cos, pi
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
def mat(name,c,m,r,trans=0):
    a=bpy.data.materials.new(name); a.diffuse_color=(*c,1); a.use_nodes=True
    p=a.node_tree.nodes.get('Principled BSDF')
    for k,v in [('Base Color',(*c,1)),('Metallic',m),('Roughness',r),('Transmission Weight',trans),('IOR',1.48)]: p.inputs[k].default_value=v
    return a
gold=mat('Champagne brass',(.72,.43,.16),.92,.22)
dark=mat('Black enamel',(.012,.023,.029),.35,.19)
bronze=mat('Antique bronze',(.27,.13,.045),.88,.32)
glass=mat('Smoky teal optical glass',(.15,.43,.46),0,.13,.85)
def finish(o,m,b=.015):
    o.data.materials.append(m)
    if b:
        q=o.modifiers.new('Machined bevel','BEVEL'); q.width=b; q.segments=3
        o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o
def box(name,loc,dim,m,angle=0,b=.012):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.name=name; o.dimensions=dim; o.rotation_euler.z=angle
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(o,m,b)
def tier(name,z,r,h,m):
    bpy.ops.mesh.primitive_cylinder_add(vertices=3,radius=r,depth=h,location=(0,0,z),rotation=(0,0,pi/2))
    o=bpy.context.object;o.name=name;return finish(o,m,.018)
def bar(a,b,w,d,m):
    a,b=Vector(a),Vector(b); o=box('Relief rib',(a+b)/2,(w,d,(b-a).length),m,b=.005);o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();return o
R=1.65
for z,r,h,m in [(-2.06,1.98,.12,gold),(-1.94,1.91,.12,dark),(-1.82,1.83,.1,gold),(-1.71,1.68,.12,bronze),(-1.59,1.59,.12,gold),(1.59,1.74,.13,gold),(1.72,1.65,.13,dark),(1.85,1.48,.12,gold),(1.99,1.29,.16,bronze),(2.13,1.08,.12,gold),(2.27,.83,.16,dark),(2.41,.62,.12,gold),(2.52,.38,.1,bronze)]: tier('Triangular stepped crown and plinth',z,r,h,m)
verts=[Vector((R*cos(pi/2+i*2*pi/3),R*sin(pi/2+i*2*pi/3),0)) for i in range(3)]
for i,a in enumerate(verts):
    b=verts[(i+1)%3]; t=(b-a).normalized(); n=(a+b).normalized(); mid=(a+b)/2; angle=math.atan2(t.y,t.x)
    def p(x,z,offset=0): return mid+t*x+n*offset+Vector((0,0,z))
    for x in [-1.30,1.30]:
        box('Enamel pilaster',p(x,0,.015),(.19,.16,3.15),dark,angle)
        for j in range(5): box('Fluted brass pilaster',p(x+(j-2)*.033,0,.11),(.016,.04,3.12),gold,angle,.006)
    for z in [-1.43,1.43]:
        box('Frieze',p(0,z,.02),(2.65,.15,.25),dark,angle)
        for dz in [-.115,.115]: box('Frieze edge',p(0,z+dz,.11),(2.65,.045,.025),gold,angle,.005)
        for j in range(7):
            x=(j-3)*.35
            for k in range(3):
                bar(p(x-.14+k*.035,z-.07,.12),p(x,z+.07-k*.035,.12),.018,.025,gold)
                bar(p(x,z+.07-k*.035,.12),p(x+.14-k*.035,z-.07,.12),.018,.025,gold)
    for row in range(5):
        for col in range(5):
            box('Independent optical pane',p((col-2)*.48,(row-2)*.48,0),(.455,.075,.455),glass,angle,.025)
    for j in range(6):
        x=(j-2.5)*.48
        box('Vertical mullion',p(x,0,.05),(.022,.055,2.42),gold,angle,.004)
        box('Horizontal mullion',p(0,x,.05),(2.42,.055,.022),gold,angle,.004)
    for x in [-1.27,1.27]:
        for z in [-1.28,1.28]:
            for k in range(3): box('Stepped corner plaque',p(x,z,.14+k*.018),(.22-k*.045,.035,.22-k*.045),gold if k%2==0 else bronze,angle,.008)
    for j in range(13):
        x=(j-6)*.13
        bar(p(0,1.86,.01),p(x,1.62,.10),.018,.025,gold)
# Export model before adding studio objects.
os.makedirs('output',exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('output/metropolis.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.abspath('output/metropolis.glb'),export_format='GLB')
def light(name,loc,power,color,size):
    bpy.ops.object.light_add(type='AREA',location=loc); o=bpy.context.object;o.name=name;o.data.energy=power;o.data.color=color;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
light('Warm key',(4,-5,6),850,(1,.79,.55),4)
light('Cool rim',(-4,2,4),1100,(.55,.76,1),3)
light('Soft fill',(0,5,1),650,(1,.92,.8),4)
bpy.ops.object.light_add(type='POINT',location=(0,0,0));bpy.context.object.data.energy=65;bpy.context.object.data.color=(1,.68,.32);bpy.context.object.data.shadow_soft_size=.25
floor=mat('Studio floor',(.035,.045,.05),.1,.32)
box('Studio floor',(0,0,-2.2),(200,200,.1),floor,b=0)
bpy.ops.object.camera_add(location=(7,-9,4.3));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,.2))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=6.4
s=bpy.context.scene;s.camera=cam;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=24;s.cycles.use_denoising=True;s.render.resolution_x=900;s.render.resolution_y=1100;s.render.resolution_percentage=100;s.world.color=(.16,.16,.16)
s.render.filepath=os.path.abspath('output/metropolis.png');bpy.ops.render.render(write_still=True)
