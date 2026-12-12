precision highp float; uniform float mode,progress;uniform sampler2D sceneDepth;uniform mat4 clipToLocal;uniform vec3 eyeLocal;uniform float quality,brightness; varying vec2 uv0;const vec3 SRC=vec3(0.,-.08,0.);
float sat(float x){return clamp(x,0.,1.);}
float gauss(float x,float w){return exp(-x*x/(w*w));}
float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.23,.37));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y*p.z));}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec2 boxHit(vec3 ro,vec3 rd,vec3 lo,vec3 hi){vec3 a=(lo-ro)/(rd+vec3(1e-7)),b=(hi-ro)/(rd+vec3(1e-7));vec3 l=min(a,b),h=max(a,b);return vec2(max(l.x,max(l.y,l.z)),min(h.x,min(h.y,h.z)));}
vec3 lightColor(){int m=int(mode+.5);if(m==1||m==7)return vec3(.40,.72,1.);if(m==3)return vec3(.36,1.,.75);if(m==4||m==8)return vec3(1.,.48,.20);if(m==5||m==10)return vec3(.72,.55,1.);if(m==9)return vec3(.63,.86,1.);return vec3(1.,.79,.40);}
// Continuous, non-planar three-dimensional density. No repeated sheet geometry.
float envelope(float t){return smoothstep(.035,.25,t)*(1.-smoothstep(.70,.99,t));}
float energyField(vec3 p,float t){
 vec3 v=p-SRC; float r=length(v), a=atan(v.z,v.x), h=v.y/max(r,.001);
 float phase=sat((t-.10)/.72), radius=.55+phase*3.8;
 vec3 q=v*0.85+vec3(.17*t,-.70*t,.23*t);
 float n=noise(q), n2=noise(q*2.07+vec3(3.2,1.4,5.3));
 float f=.67*n+.33*n2, bend=(f-.5)*1.45;
 float wave=gauss(r-radius,.52+phase*.45), e=0.; int m=int(mode+.5);
 if(m==0){ // Cathedral: broad, softly overlapping golden volumes
  float fan=.5+.5*cos(3.*a+.85*h+bend);e=wave*(.45+.85*fan*fan)+.48*gauss(r-radius*.54,.85);
 }else if(m==1){ // Sapphire: three nested rounded pressure waves
  e=.90*wave+.70*gauss(r-radius*.68,.48)+.45*gauss(r-radius*.34,.52);
 }else if(m==2){ // Prism: asymmetric organic lobes
  float lobe=.5+.5*cos(5.*a+1.7*h+bend);e=1.4*gauss(r-radius*(.72+.23*lobe),.68)*(.30+.7*lobe*lobe);
 }else if(m==3){ // Aurora: two twisting thick ribbons, not infinitely thin sheets
  float xz=length(v.xz);
  float rr=.6+phase*2.55+.24*cos(a*2.+t*2.)+.18*bend;
  float height=.35+.65*sin(a*1.0-t*2.)+.32*sin(a*2.+t)+.24*bend;
  float ribbon=gauss(xz-rr,.48)*gauss(v.y-height,.48);
  float height2=1.1+.62*sin(a*1.0-t*2.+1.65)+.23*bend;
  float ribbon2=gauss(xz-rr*.76,.52)*gauss(v.y-height2,.55);
  float breath=.65+.35*smoothstep(.12,.82,f);
  e=(2.65*ribbon+1.55*ribbon2)*breath+.25*wave;
 }else if(m==6){ // Corona: irregular, broad solar tongues
  float lobe=.5+.5*cos(7.*a+2.7*h+3.6*bend);e=wave*(.28+1.12*lobe*lobe)+.36*gauss(r-radius*.55,.94);
 }else{ // Original: restrained celestial glow + spherical crescendo
  e=.67*wave+.63*gauss(r-radius*.53,.88)*(.60+.4*f);
 }
 float detail=.53+.68*f;
 float fall=1.-smoothstep(3.8,4.65,r);
 return max(0.,(.095*exp(-r*.6)+e*detail)*envelope(t)*fall);
}
vec3 volumeTint(vec3 p,float t){
 vec3 v=p-SRC;float a=atan(v.z,v.x);float h=v.y/max(length(v),.001);int m=int(mode+.5);
 if(m==2){vec3 spectral=.64+.36*cos(a+vec3(0.,2.094,4.188)+h*.8+t);return mix(vec3(.77,.88,1.),spectral,.72);}
 if(m==3)return mix(vec3(.13,.69,.66),vec3(.42,.91,.80),smoothstep(-.35,.65,h));
 if(m==12)return mix(vec3(.46,.64,1.),vec3(1.,.76,.40),smoothstep(-.3,.65,h));
 return lightColor();
}
float stableDither(vec2 xy){return fract(52.9829189*fract(dot(xy,vec2(.06711056,.00583715))))-.5;}

vec3 unproject(float d){vec4 p=clipToLocal*vec4(uv0*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
void main(){
 vec3 rd=normalize(unproject(1.)-eyeLocal);
 float depth=texture2D(sceneDepth,uv0).r;
 float surface=depth<.999999?length(unproject(depth)-eyeLocal):1e3;
 vec2 hit=boxHit(eyeLocal,rd,vec3(-4.7),vec3(4.7));
 float start=max(0.,hit.x),stop=min(hit.y,surface);
 int steps=quality>.5?12:24;float ds=max(0.,stop-start)/float(steps);
 vec3 sum=vec3(0.);float tr=1.;
 for(int i=0;i<24;i++){if(i>=steps||ds<=0.)break;
  float t=start+(float(i)+.5)*ds;vec3 p=eyeLocal+rd*t;vec3 v=p-SRC;float r=length(v);
  float den=energyField(p,progress);float angle=dot(normalize(v+vec3(.0001)),-rd);float phase=.48+.52*angle*angle;
  float fade=smoothstep(0.,.35,surface-t);float amount=den*ds*.30*fade;
  vec3 scatter=volumeTint(p,progress)*phase/(.9+.20*r*r);
  sum+=tr*scatter*amount;tr*=exp(-amount*.65);
 }
 float g=clamp(brightness,.70,1.30);vec3 c=1.-exp(-sum*g*1.45);
 float a=min(.32,max(c.r,max(c.g,c.b))*.72);vec3 tint=c/max(.0001,max(c.r,max(c.g,c.b)));
 gl_FragColor=vec4(tint*a,a);
}
