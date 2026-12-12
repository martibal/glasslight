"""Actual exported Three.js tile meshes (positions, normals, world transforms,
region colors), shaded with a diagnostic material in offline EGL. Not WebView.
Actual game volume/compose/final shaders use geometry-derived depth texture.
"""
from egl_helpers import *
from PIL import ImageOps,ImageDraw,ImageFont
import csv
W,H=360,640
M=[(12,'Original'),(0,'Lyskatedral'),(1,'Safirekko'),(2,'Prismeblomst'),(3,'Nordlysslor'),(6,'Solkrone')]
peaks={12:.67,0:.64,1:.58,2:.62,3:.60,6:.31}
clearcolor=bind(G,'glClearColor',None,F,F,F,F);clear=bind(G,'glClear',None,U);enable=bind(G,'glEnable',None,U);disable=bind(G,'glDisable',None,U);depthmask=bind(G,'glDepthMask',None,U)
genbuf=bind(G,'glGenBuffers',None,I,C.POINTER(U));bindbuf=bind(G,'glBindBuffer',None,U,U);bufdata=bind(G,'glBufferData',None,U,C.c_ssize_t,V,U);vattr=bind(G,'glVertexAttribPointer',None,U,I,U,U,I,V);vattrenable=bind(G,'glEnableVertexAttribArray',None,U)
def target(w,h,depth=False):
 active(0x84C0);tex=make_tex(w,h);fb=U();genfb(1,C.byref(fb));bindfb(0x8D40,fb.value);attachtex(0x8D40,0x8CE0,0x0DE1,tex,0);dt=None
 if depth:
  d=U();gentex(1,C.byref(d));dt=d.value;bindtex(0x0DE1,dt)
  for k,v in [(0x2801,0x2600),(0x2800,0x2600),(0x2802,0x812F),(0x2803,0x812F)]:texparam(0x0DE1,k,v)
  teximage(0x0DE1,0,0x81A6,w,h,0,0x1902,0x1405,None);attachtex(0x8D40,0x8D00,0x0DE1,dt,0)
 assert fbstatus(0x8D40)==0x8CD5;bindfb(0x8D40,0);return tex,fb.value,dt
VS='''#version 300 es
precision highp float;layout(location=0) in vec3 position;layout(location=1) in vec3 normal;layout(location=2) in vec3 tint;uniform mat4 viewproj;out vec3 n;out vec3 p;out vec3 c;void main(){p=position;n=normal;c=tint;gl_Position=viewproj*vec4(position,1.);}'''
FS='''#version 300 es
precision highp float;in vec3 n,p,c;uniform vec3 eye;out vec4 frag;void main(){vec3 N=normalize(n),V=normalize(eye-p);vec3 L=normalize(vec3(-2.,3.,5.)-p);vec3 H=normalize(V+L);float diff=max(dot(N,L),0.);float spec=pow(max(dot(N,H),0.),35.);float fr=pow(1.-max(dot(N,V),0.),3.);vec3 a=c*(.55+.38*diff)+vec3(.72,.85,1.)*(.24*spec+.10*fr);frag=vec4(pow(clamp(a,0.,1.),vec3(.65)),1.);}'''
BG='''#version 300 es
precision highp float;in vec2 uv0;out vec4 frag;void main(){vec2 p=(uv0-.5)*2.;vec3 c=mix(vec3(.028,.046,.080),vec3(.11,.16,.22),exp(-dot(p,p)*1.2));frag=vec4(c,1.);}'''
meshprog=prog(FS,VS);bgprog=prog(BG);game=prog(es3((P/'game_after.glsl').read_text()));comp=prog(es3((P/'compose.glsl').read_text()));present=prog(es3((P/'present_full.glsl').read_text()));print('PASS diagnostic mesh + actual game shaders',flush=True)
# View chosen for probe, fixed over all frames, not actual layout/camera from a phone.
def cam_setup(eye):
 eye=np.array(eye,np.float32);f=-eye/np.linalg.norm(eye);r=np.cross(f,np.array([0,1,0],np.float32));r/=np.linalg.norm(r);u=np.cross(r,f);cam=np.eye(4,dtype=np.float32);cam[:3,:3]=np.stack([r,u,-f],1);cam[:3,3]=eye;near,far=.1,100.;fov=math.radians(40);q=1/math.tan(fov/2);proj=np.array([[q/(W/H),0,0,0],[0,q,0,0],[0,0,(far+near)/(near-far),2*far*near/(near-far)],[0,0,-1,0]],np.float32);return eye,proj@np.linalg.inv(cam),cam@np.linalg.inv(proj)
def mesh_array(b):
 geo=b['geometry'];center=np.array(geo['center']);scale=geo['scale'];parts=[]
 for m in b['meshes']:
  mat=np.array(m['matrix']).reshape(4,4,order='F');p=np.array(m['pos']).reshape(-1,3);n=np.array(m['normal']).reshape(-1,3);pos=(p@mat[:3,:3].T+mat[:3,3]-center)/scale;normal=n@np.linalg.inv(mat[:3,:3]);normal/=np.maximum(.00001,np.linalg.norm(normal,axis=1,keepdims=True));tint=np.tile(m['tint'],(len(p),1));part=np.concatenate([pos,normal,tint],axis=1)
  if m['index'] is not None:part=part[np.array(m['index'])]
  parts.append(part)
 return np.ascontiguousarray(np.concatenate(parts),np.float32)
def setup_mesh(arr):
 mv=U();genvao(1,C.byref(mv));bindvao(mv.value);bo=U();genbuf(1,C.byref(bo));bindbuf(0x8892,bo.value);bufdata(0x8892,arr.nbytes,V(arr.ctypes.data),0x88E4)
 for i in range(3):vattrenable(i);vattr(i,3,0x1406,0,36,V(i*12))
 return mv.value,len(arr)
def base_draw(fb,w,h,mv,count,vp,eye):
 bindfb(0x8D40,fb);viewport(0,0,w,h);clearcolor(0,0,0,1);enable(0x0B71);depthmask(1);clear(0x4000|0x100);disable(0x0B71);bindvao(vao.value);uniforms(bgprog,{});draw(4,0,3);enable(0x0B71);bindvao(mv);uniforms(meshprog,{'viewproj':vp,'eye':tuple(eye)});draw(4,0,count);finish();disable(0x0B71);bindvao(vao.value);assert geterr()==0

def smooth(t):t=min(1,max(0,t));return t*t*(3-2*t)
def phase(ms,m):
 r=smooth((ms-250)/1100);fade=1-smooth((ms-3400)/1000);hold=min(1,max(0,(ms-1350)/2050));return peaks[m]*r+hold*.035,ms/4400,r*fade
out=P/'board_stills';out.mkdir(exist_ok=True);metrics=[]
for idx,b in enumerate(json.load(open(P/'board_probe_geometry.json'))):
 label='Klassisk9x9' if b['faces']==1 else 'Lanterne';arr=mesh_array(b);mv,count=setup_mesh(arr);eye,vp,inv=cam_setup((.20,.75,7.8) if idx==0 else (4.65,1.75,6.85));geo=b['geometry'];colors=[tuple(c) for c in geo['colors']];base_tex,base_fb,base_depth=target(W,H,True);base_draw(base_fb,W,H,mv,count,vp,eye);base=np.asarray(frame(W,H),dtype=np.float32)/255.;Image.fromarray(np.uint8(np.clip(base[:,:,:3]*255,0,255))).save(out/f'{label}_baseline.png');print(label,'actual vertices',len(arr),flush=True)
 w,h=W//2,H//2;_,df,dt=target(w,h,True);base_draw(df,w,h,mv,count,vp,eye);vt,vf,_=target(w,h);rt,rf,_=target(w,h)
 for m,name in M:
  for ms,phase_name in [(0,'start'),(800,'build'),(2350,'peak'),(3900,'fade')]:
   local,t,g=phase(ms,m);bindfb(0x8D40,vf);active(0x84C0);bindtex(0x0DE1,dt);uniforms(game,{'sceneDepth':0,'clipToLocal':inv,'eyeLocal':tuple(eye),'mode':float(m),'progress':float(local),'quality':0.,'brightness':1.,'motion':float(g),'sigFloor':float(geo['floor']),'sigTop':float(geo['top']),**{'sigColor'+str(i):c for i,c in enumerate(colors)}});paint(w,h)
   bindfb(0x8D40,rf);bindtex(0x0DE1,vt);uniforms(comp,{'volume':0,'sourceUv':(.5,.5),'quality':0.});paint(w,h);bindfb(0x8D40,0);bindtex(0x0DE1,rt);uniforms(present,{'volume':0,'sourceUv':(.5,.5),'roomMode':float(m),'roomTime':float(t),'roomGain':float(g),'roomBrightness':1.,**{'roomColor'+str(i):c for i,c in enumerate(colors)}});paint(W,H);e=np.asarray(frame(W,H),dtype=np.float32)/255.;final=np.clip(base[:,:,:3]*(1-e[:,:,3:])+e[:,:,:3],0,1);Image.fromarray(np.uint8(final*255+.5)).save(out/f'{label}_{name}_{phase_name}.png');
   if phase_name=='peak':
    lum=e[:,:,:3]@np.array([.2126,.7152,.0722]);mask=lum>=8/255;delta=np.max(np.abs(final-base[:,:,:3]),axis=2);metrics.append({'board_id':b['key'],'board':label,'effect':name,'emitted_luma_8_coverage_pct':round(float(mask.mean()*100),3),'edge_min_pct':round(100*min(mask[0].mean(),mask[-1].mean(),mask[:,0].mean(),mask[:,-1].mean()),3),'final_max_rgb_delta_8_pct':round(float((delta>=8/255).mean()*100),3),'white_clip_pct':round(float(np.all(final>=.98,axis=2).mean()*100),3)})
print(metrics,flush=True)
with (P/'board_probe_coverage.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(metrics[0]));w.writeheader();w.writerows(metrics)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
for lab in ['Klassisk9x9','Lanterne']:
 for grey in [False,True]:
  outim=Image.new('RGB',(3*218+16,2*385+54),(13,19,33));d=ImageDraw.Draw(outim);d.text((8,8),'Diagnostisk rendering – ekte rutemesh, forenklet materiale',font=font,fill='white')
  for i,(_,n) in enumerate(M):
   im=Image.open(out/f'{lab}_{n}_peak.png').convert('RGB');im=ImageOps.grayscale(im).convert('RGB') if grey else im;im.thumbnail((210,358));x=8+(i%3)*218;y=37+(i//3)*385;outim.paste(im,(x+(210-im.width)//2,y));d.text((x,y+360),n,font=font,fill='white')
  outim.save(P/f'{lab}_topp_{"gratoner" if grey else "farge"}.jpg',quality=94)
print('PASS board probe still sheets',flush=True)
