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
