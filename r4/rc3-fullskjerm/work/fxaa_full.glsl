#version 300 es
precision highp float;uniform sampler2D source,glow;uniform vec2 res;out vec4 frag;
uniform vec2 sourceUv;uniform float roomMode,roomTime,roomGain,roomBrightness;
uniform vec3 roomColor0,roomColor1,roomColor2,roomColor3;
// Shared screen-space extension of the six volume signatures. All coordinates
// are measured from the projected board source and normalized to the farthest
// frame edges, so the scale is independent of board geometry and camera zoom.
// RGB is emitted light; A is coverage/attenuation for premultiplied compositing.
float roomG(float x,float w){return exp(-pow(x/max(.001,w),2.));}
float roomHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec4 roomLight(vec2 uv,vec2 origin,float m,float t,float gain,float bright,vec3 c0,vec3 c1,vec3 c2,vec3 c3){
 vec2 p=(uv-origin)/max(origin,1.-origin); // reaches each outer edge at peak
 float r=length(p),a=atan(p.y,p.x),op=smoothstep(.08,.30,t),life=clamp(gain,0.,1.);
 float front=1.-smoothstep(.35+1.22*op,.58+1.42*op,r);
 float hold=smoothstep(.22,.30,t);float shape=0.,ambient=0.;vec3 tint=vec3(1.,.65,.30),extra=vec3(0.);
 int k=int(m+.5);
 if(k==12){ // region wave followed by warm room-wide wavefront
  float wave=.20+op*(.84+.27*sin(t*3.9));
  shape=1.04*roomG(r-wave,.20)+.32*roomG(r-.50*wave,.30);
  ambient=.17+.045*roomG(r-.55,.92);
  tint=mix(vec3(1.,.46,.18),vec3(1.,.81,.44),.45+.35*roomG(r-.8,.70));
 }else if(k==0){ // fan of tall pillars plus four broad stained-glass pools
  float y=p.y,up=smoothstep(-.55,.15,y),spread=.14+.78*max(y+.22,0.);
  float shafts=0.;for(int i=0;i<5;i++){float j=float(i)-2.;float axis=j*spread*.58;shafts+=roomG(p.x-axis,.10+.10*max(y,0.));}
  float pillars=clamp(shafts*.76,0.,1.)*(.17+.83*up);
  float floor=smoothstep(.08,.74,-y),pools=.30+.70*pow(abs(sin(4.8*p.x+1.7*y)),2.);
  float sector=clamp((p.x+1.)*1.5,0.,2.999);vec3 pool=sector<1.?mix(c0,c1,sector):sector<2.?mix(c1,c2,sector-1.):mix(c2,c3,sector-2.);
  shape=pillars*.68+floor*pools*.42;ambient=.22+.065*floor+.025*up;
  tint=mix(vec3(1.,.77,.37),pool*.80+.20,floor*.86);
 }else if(k==1){ // three broad elliptical wavefronts with lifting blue walls
  vec2 q=vec2(p.x,(p.y+.18)*1.34);float d=length(q);float ring=0.;
  for(int i=0;i<3;i++){float rr=(.32+float(i)*.47)*(.32+.83*op)+.13*sin(5.*t+float(i)*.35);ring+=roomG(d-rr,.095)+.42*roomG(d-rr,.26);}
  float wall=clamp(ring,0.,1.25)*(.54+.46*smoothstep(-.2,.72,-p.y));
  shape=.64*wall;ambient=.21+.075*roomG(d-.9,.91);tint=mix(vec3(.12,.39,.88),vec3(.33,.75,1.),clamp(wall,0.,1.)*.66);
 }else if(k==2){ // six independent petals, slow angular motion, deliberate dark separations
  float angle=a-.32*t;float petal=pow(.5+.5*cos(6.*angle),4.8);
  float lengthGate=smoothstep(.08,.35,r)*(1.-smoothstep(1.14+op*.22,1.66+op*.12,r));
  shape=petal*lengthGate*1.22;ambient=.20+.04*roomG(r-.8,.90);
  // Continuous angular palette: no hard sector boundaries. Petal cores retain hue;
  // valleys have neutral violet room illumination instead of wedge-shaped colors.
  vec3 hue=.68+.32*cos(angle+vec3(0.,2.0944,4.1888));tint=mix(vec3(.64,.59,.81),hue,smoothstep(.04,.73,petal));
  vec2 st=uv*vec2(33.,48.);vec2 cell=floor(st);float h=roomHash(cell);float spark=roomG(length(fract(st)-vec2(.5,.30+.18*sin(t*4.+h*6.28))),.075)*step(.965,h);
  extra=tint*spark*.15;
 }else if(k==3){ // suspended aurora spanning the top, reflected green-blue light below
  float x=p.x,y=p.y;float arch=.17+.17*sin(x*3.1+t*3.)+.055*sin(x*7.4-t*2.0);
  float folds=.38+.62*pow(.5+.5*cos(x*14.+2.4*sin(x*4.+t*2.)),1.9);
  float curtain=smoothstep(arch-.035,arch+.11,y)*(1.-smoothstep(arch+.48,arch+1.04,y));
  shape=curtain*(.45+.55*folds)*1.06+.46*roomG(y-arch,.055);
  ambient=.23+.05*roomG(y-.2,1.1);tint=mix(vec3(.10,.66,.48),vec3(.31,.49,1.),smoothstep(-.08,.9,y));
  vec2 st=uv*vec2(37.,59.);vec2 cell=floor(st);float h=roomHash(cell+vec2(4.,8.));float star=roomG(length(fract(st)-.5),.07)*step(.955,h);extra=vec3(.65,.82,1.)*star*.21;
 }else if(k==6){ // corona, rising arcs and a horizontal lens stripe from edge to edge
  float angle=a+.24*sin(a*3.+t*4.);float spokes=pow(.5+.5*cos(11.*angle),5.);
  float rays=spokes*smoothstep(.14,.44,r)*(1.-smoothstep(1.22,1.77,r));
  float crown=roomG(r-(.28+.68*op),.19)*(.40+.60*pow(abs(sin(a*3.+t)),2.));
  float arc=roomG(p.y-(.10+.77*sin(3.14159*clamp(abs(p.x),0.,1.))),.085)*smoothstep(.12,.35,abs(p.x));
  float stripe=roomG(p.y,.025)*.65+roomG(p.y,.13)*.22;
  shape=clamp(.66*rays+.35*crown+.42*arc+stripe,0.,1.2);ambient=.24+.05*roomG(r-.8,.75);tint=mix(vec3(1.,.36,.075),vec3(1.,.82,.39),.50+.32*clamp(shape,0.,1.));
 }
 // Each signature has its own low-frequency participating-room contribution.
 // Not a white flood: emitted light is capped, with the central board protected.
 float protect=mix(.52,1.,smoothstep(.12,.60,r));
 float reach=mix(front,1.,hold);float amp=life*reach*clamp(bright,.7,1.3)*protect;
 vec3 emission=(tint*(ambient+shape*.35)+extra)*amp;
 emission=min(emission,vec3(.57,.53,.53));
 float strength=max(emission.r,max(emission.g,emission.b));
 float vignette=life*.09*smoothstep(.30,1.36,r);
 float alpha=min(.66,strength+vignette);
 return vec4(emission,alpha);
}

float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 finishColor(vec3 c,vec2 uv){vec3 g=texture(glow,uv).rgb;vec3 base=c+(1.-c)*g*.65;vec4 s=roomLight(uv,sourceUv,roomMode,roomTime,roomGain,roomBrightness,roomColor0,roomColor1,roomColor2,roomColor3);float d=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;return clamp(base*(1.-s.a)+s.rgb+d*s.a,0.,1.);}
void main(){vec2 uv=gl_FragCoord.xy/res,px=1./res;vec3 c=texture(source,uv).rgb;
 vec3 nw=texture(source,uv+vec2(-1,1)*px).rgb,ne=texture(source,uv+px).rgb,sw=texture(source,uv-px).rgb,se=texture(source,uv+vec2(1,-1)*px).rgb;
 float m=lum(c),a=lum(nw),b=lum(ne),d=lum(sw),e=lum(se),lo=min(m,min(min(a,b),min(d,e))),hi=max(m,max(max(a,b),max(d,e)));
 if(hi-lo<max(.035,hi*.12)){frag=vec4(finishColor(c,uv),1.);return;}
 vec2 dir=vec2(-((a+b)-(d+e)),(a+d)-(b+e));float reduce=max((a+b+d+e)*.03125,.0078125);dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+reduce),-4.,4.)*px;
 vec3 x=.5*(texture(source,uv+dir*(-.1667)).rgb+texture(source,uv+dir*.1667).rgb),y=x*.5+.25*(texture(source,uv-dir*.5).rgb+texture(source,uv+dir*.5).rgb);frag=vec4(finishColor(lum(y)<lo||lum(y)>hi?x:y,uv),1.);
}
