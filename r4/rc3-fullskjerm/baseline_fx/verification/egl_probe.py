"""Mesa surfaceless OpenGL ES 3 shader tests. Not a browser or phone benchmark."""
import ctypes as C, os, time, json, math
from pathlib import Path
import numpy as np
from PIL import Image
P=Path(__file__).resolve().parent
os.environ.setdefault('EGL_PLATFORM','surfaceless')
E=C.CDLL('libEGL.so.1');G=C.CDLL('libGL.so.1')
I=C.c_int; U=C.c_uint; F=C.c_float; V=C.c_void_p; S=C.c_char_p

def bind(lib,name,restype,*args):
 f=getattr(lib,name);f.restype=restype;f.argtypes=args;return f
getdisplay=bind(E,'eglGetPlatformDisplay',V,U,V,C.POINTER(I));init=bind(E,'eglInitialize',U,V,C.POINTER(I),C.POINTER(I));api=bind(E,'eglBindAPI',U,U);choose=bind(E,'eglChooseConfig',U,V,C.POINTER(I),C.POINTER(V),I,C.POINTER(I));surface=bind(E,'eglCreatePbufferSurface',V,V,V,C.POINTER(I));context=bind(E,'eglCreateContext',V,V,V,V,C.POINTER(I));make=bind(E,'eglMakeCurrent',U,V,V,V,V);error=bind(E,'eglGetError',I)
display=getdisplay(0x31DD,None,None);a=I();b=I();assert init(display,C.byref(a),C.byref(b)),hex(error());assert api(0x30A0)
attrs=(I*13)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038);cfg=V();n=I();assert choose(display,attrs,C.byref(cfg),1,C.byref(n)) and n.value
surf=surface(display,cfg,(I*5)(0x3057,640,0x3056,768,0x3038));ctx=context(display,cfg,None,(I*3)(0x3098,3,0x3038));assert surf and ctx and make(display,surf,surf,ctx),hex(error())
getstr=bind(G,'glGetString',S,U);print('EGL',a.value,b.value, 'GL',getstr(0x1F02).decode(),getstr(0x1F01).decode(),flush=True)
createShader=bind(G,'glCreateShader',U,U);shaderSource=bind(G,'glShaderSource',None,U,I,C.POINTER(S),C.POINTER(I));compileShader=bind(G,'glCompileShader',None,U);getShaderiv=bind(G,'glGetShaderiv',None,U,U,C.POINTER(I));shaderLog=bind(G,'glGetShaderInfoLog',None,U,I,C.POINTER(I),V);deleteShader=bind(G,'glDeleteShader',None,U)
createProgram=bind(G,'glCreateProgram',U);attach=bind(G,'glAttachShader',None,U,U);link=bind(G,'glLinkProgram',None,U);getProgramiv=bind(G,'glGetProgramiv',None,U,U,C.POINTER(I));programLog=bind(G,'glGetProgramInfoLog',None,U,I,C.POINTER(I),V);use=bind(G,'glUseProgram',None,U)
loc=bind(G,'glGetUniformLocation',I,U,S);uniform1f=bind(G,'glUniform1f',None,I,F);uniform1i=bind(G,'glUniform1i',None,I,I);uniform2f=bind(G,'glUniform2f',None,I,F,F);uniform3f=bind(G,'glUniform3f',None,I,F,F,F);uniformMatrix=bind(G,'glUniformMatrix4fv',None,I,I,U,C.POINTER(F))
viewport=bind(G,'glViewport',None,I,I,I,I);genvao=bind(G,'glGenVertexArrays',None,I,C.POINTER(U));bindvao=bind(G,'glBindVertexArray',None,U);draw=bind(G,'glDrawArrays',None,U,I,I);finish=bind(G,'glFinish',None);read=bind(G,'glReadPixels',None,I,I,I,I,U,U,V);geterr=bind(G,'glGetError',U);active=bind(G,'glActiveTexture',None,U)
gentex=bind(G,'glGenTextures',None,I,C.POINTER(U));bindtex=bind(G,'glBindTexture',None,U,U);texparam=bind(G,'glTexParameteri',None,U,U,I);teximage=bind(G,'glTexImage2D',None,U,I,I,I,I,I,U,U,V);genfb=bind(G,'glGenFramebuffers',None,I,C.POINTER(U));bindfb=bind(G,'glBindFramebuffer',None,U,U);attachtex=bind(G,'glFramebufferTexture2D',None,U,U,U,U,I);fbstatus=bind(G,'glCheckFramebufferStatus',U,U)
VERT='''#version 300 es\nprecision highp float;out vec2 uv0;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv0=p;gl_Position=vec4(p*2.-1.,0.,1.);}'''
vao=U();genvao(1,C.byref(vao));bindvao(vao)
def shader(kind,src):
 sh=createShader(kind);c=S(src.encode());shaderSource(sh,1,C.byref(c),None);compileShader(sh);q=I();getShaderiv(sh,0x8B81,C.byref(q));
 if not q.value:
  getShaderiv(sh,0x8B84,C.byref(q));buf=C.create_string_buffer(q.value+1);shaderLog(sh,len(buf),None,buf);raise RuntimeError(buf.value.decode())
 return sh
def prog(fs,vs=VERT):
 a=shader(0x8B31,vs);b=shader(0x8B30,fs);p=createProgram();attach(p,a);attach(p,b);link(p);q=I();getProgramiv(p,0x8B82,C.byref(q));
 if not q.value:
  getProgramiv(p,0x8B84,C.byref(q));buf=C.create_string_buffer(q.value+1);programLog(p,len(buf),None,buf);raise RuntimeError(buf.value.decode())
 deleteShader(a);deleteShader(b);return p
def uniforms(p,values):
 use(p)
 for k,v in values.items():
  l=loc(p,k.encode())
  if isinstance(v,np.ndarray):uniformMatrix(l,1,0,(F*16)(*v.T.flatten()))
  elif isinstance(v,tuple):{2:uniform2f,3:uniform3f}[len(v)](l,*v)
  elif isinstance(v,int):uniform1i(l,v)
  else:uniform1f(l,v)
def make_tex(w,h,data=None,flt=False):
 t=U();gentex(1,C.byref(t));bindtex(0x0DE1,t.value)
 for k,v in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:texparam(0x0DE1,k,v)
 if flt:teximage(0x0DE1,0,0x822E,w,h,0,0x1903,0x1406,V(data.ctypes.data))
 else:teximage(0x0DE1,0,0x8058,w,h,0,0x1908,0x1401,None)
 assert geterr()==0;return t.value
def frame(w,h):
 x=np.empty((h,w,4),np.uint8);read(0,0,w,h,0x1908,0x1401,V(x.ctypes.data));assert geterr()==0;return Image.fromarray(x[::-1].copy(),'RGBA')
def paint(w,h):
 viewport(0,0,w,h);draw(4,0,3);finish();assert geterr()==0

def es3(src):
 return '#version 300 es\n'+src.replace('varying vec2 uv0;','in vec2 uv0;').replace('texture2D(','texture(').replace('gl_FragColor','frag').replace('precision highp float;','precision highp float;out vec4 frag;',1) if 'precision highp float;' in src else '#version 300 es\nprecision highp float;out vec4 frag;\n'+src.replace('varying vec2 uv0;','in vec2 uv0;').replace('texture2D(','texture(').replace('gl_FragColor','frag')
base=prog((P/'FRAG116.glsl').read_text());new=prog((P/'preview_after.glsl').read_text());aa=prog((P/'fxaa.glsl').read_text());game=prog(es3((P/'game_after.glsl').read_text()));comp=prog(es3((P/'compose.glsl').read_text()));present=prog(es3((P/'present.glsl').read_text()));glow=prog((P/'preview_glow.glsl').read_text());print('PASS old preview + new preview, FXAA, game volume, compose GLSL compiled/linked',flush=True)
W,H=300,360;tex=make_tex(W,H);fb=U();genfb(1,C.byref(fb));bindfb(0x8D40,fb.value);attachtex(0x8D40,0x8CE0,0x0DE1,tex,0);assert fbstatus(0x8D40)==0x8CD5;bindfb(0x8D40,0)
glowtex=make_tex(W//2,H//2);gf=U();genfb(1,C.byref(gf));bindfb(0x8D40,gf.value);attachtex(0x8D40,0x8CE0,0x0DE1,glowtex,0);assert fbstatus(0x8D40)==0x8CD5;bindfb(0x8D40,0)
images=P/'preview_stills';images.mkdir(exist_ok=True);rows=[]
# Compare identical view, progress, resolution; these are direct GLSL renders, not browser screenshots.
for mode,name in [(12,'original'),(0,'J01'),(1,'J02'),(2,'J03'),(3,'J04'),(6,'J07')]:
 vals={'res':(W,H),'yaw':math.radians(36),'pitch':math.radians(13),'progress':.52,'mode':float(mode),'layoutMode':0.,'quality':0.,'fill':.84,'brightness':1.}
 if mode!=12:
  bindfb(0x8D40,0);uniforms(base,vals);paint(W,H);frame(W,H).save(images/f'{name}_before.png')
 for low in (False,True):
  vals['quality']=float(low);times=[]
  for j in range(4):
   start=time.perf_counter();bindfb(0x8D40,fb.value);uniforms(new,vals);paint(W,H);bindfb(0x8D40,gf.value);active(0x84C0);bindtex(0x0DE1,tex);uniforms(glow,{'source':0,'res':(W//2,H//2),'quality':float(low)});paint(W//2,H//2);bindfb(0x8D40,0);active(0x84C1);bindtex(0x0DE1,glowtex);uniforms(aa,{'source':0,'glow':1,'res':(W,H)});paint(W,H);active(0x84C0);times.append((time.perf_counter()-start)*1000)
  frame(W,H).save(images/f'{name}_after_{"low" if low else "high"}.png');rows.append({'mode':name,'low':low,'software_ms_median':round(float(np.median(times[1:])),2),'resolution':f'{W}x{H}'})
 print(name,rows[-2:],flush=True)
# Actual volume shader with analytically constructed perspective depth: occluding plane at z=0 over center portion.
# This validates depth response and alpha, not the integrated Three.js game scene.
w,h=180,216;near,far=.1,100.;f=1/math.tan(math.radians(40)/2);proj=np.array([[f/(w/h),0,0,0],[0,f,0,0],[0,0,(far+near)/(near-far),2*far*near/(near-far)],[0,0,-1,0]],np.float32);cam=np.eye(4,dtype=np.float32);cam[2,3]=8.;inv=cam@np.linalg.inv(proj);depth_val=((proj@np.array([0,0,-8,1]))[2]/8+1)*.5
arr=np.ones((h,w),np.float32);arr[h//3:2*h//3,w//3:2*w//3]=depth_val;texture=make_tex(w,h,arr,True);uniforms(game,{'sceneDepth':0,'clipToLocal':inv,'eyeLocal':(0.,0.,8.),'mode':3.,'progress':.52,'quality':0.,'brightness':1.});paint(w,h);frame(w,h).save(images/'game_depth_probe.png');print('PASS game shader depth-input draw',flush=True)
# Same synthetic depth at each resolution; time just volume shader, not Three render / depth pass / bloom.
gamerows=[]
for mode,name in [(12,'original'),(0,'J01'),(1,'J02'),(2,'J03'),(3,'J04'),(6,'J07')]:
 for low in [False,True]:
  w,h=(230,500) if low else (360,768)
  # Fixed surface aspect, same camera, depth plane covers central one-third.
  proj=np.array([[f/(w/h),0,0,0],[0,f,0,0],[0,0,(far+near)/(near-far),2*far*near/(near-far)],[0,0,-1,0]],np.float32);inv=cam@np.linalg.inv(proj)
  arr=np.ones((h,w),np.float32);arr[h//3:2*h//3,w//3:2*w//3]=depth_val;texture=make_tex(w,h,arr,True)
  uniforms(game,{'sceneDepth':0,'clipToLocal':inv,'eyeLocal':(0.,0.,8.),'mode':float(mode),'progress':.52,'quality':float(low),'brightness':1.});times=[]
  for _ in range(4):
   t0=time.perf_counter();paint(w,h);times.append((time.perf_counter()-t0)*1000)
  gamerows.append({'mode':name,'low':low,'software_ms_median':round(float(np.median(times[1:])),2),'resolution':f'{w}x{h}'})
 print(name,'game probe',gamerows[-2:],flush=True)
(P/'egl_results.json').write_text(json.dumps({'renderer':getstr(0x1F01).decode(),'scope':'shader-only software, not browser or device','preview':rows,'game_volume_only':gamerows},indent=2))
