precision highp float; uniform float mode,progress;uniform vec3 eyeLocal; varying vec3 vLocal;const vec3 SRC=vec3(0.,-.08,0.);
float sat(float x){return clamp(x,0.,1.);}
float gauss(float x,float w){return exp(-x*x/(w*w));}
float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.23,.37));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y*p.z));}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec2 boxHit(vec3 ro,vec3 rd,vec3 lo,vec3 hi){vec3 a=(lo-ro)/(rd+vec3(1e-7)),b=(hi-ro)/(rd+vec3(1e-7));vec3 l=min(a,b),h=max(a,b);return vec2(max(l.x,max(l.y,l.z)),min(h.x,min(h.y,h.z)));}
vec3 lightColor(){int m=int(mode+.5);if(m==1||m==7)return vec3(.40,.72,1.);if(m==3)return vec3(.36,1.,.75);if(m==4||m==8)return vec3(1.,.48,.20);if(m==5||m==10)return vec3(.72,.55,1.);if(m==9)return vec3(.63,.86,1.);return vec3(1.,.79,.40);}
float envelope(float t){return smoothstep(.10,.29,t)*(1.-smoothstep(.72,.98,t));}
float energyField(vec3 p,float t){vec3 v=p-SRC;float r=length(v),a=atan(v.z,v.x),h=v.y/max(r,.001);float phase=sat((t-.18)/.56);float rad=.42+phase*4.7;float n=noise(v*1.5+vec3(.0,-t*1.2,t*.6));float detail=.72+.28*n;int m=int(mode+.5);float base=.065*exp(-r*.36);float wave=gauss(r-rad,.42+phase*.5);float e=0.;
if(m==0)e=1.55*wave+.60*gauss(r-rad*.57,.62);
else if(m==1)e=1.25*wave+.85*gauss(r-rad+1.0,.28)+.55*gauss(r-rad+1.9,.37);
else if(m==2)e=(.35+.9*pow(.5+.5*cos(a*6.+h*3.),2.))*gauss(r-rad*(.75+.18*cos(a*6.)),.72)*1.8;
else if(m==3)e=(.42+.9*pow(.5+.5*cos(a*4.-h*5.+t*8.),2.))*gauss(r-rad*.77,.85)*1.45;
else if(m==4)e=(.48+.75*pow(.5+.5*cos(a*5.+h*6.-t*4.),2.))*gauss(r-rad*.9,.66)*1.75;
else if(m==5)e=1.7*gauss((abs(v.x)+abs(v.z)+abs(v.y)*.8)-rad*1.3,.48)+.4*wave;
else if(m==6)e=1.35*wave+.8*gauss(r-rad*.66,.8)*(.7+.3*cos(h*8.));
else if(m==7)e=1.25*gauss(r-rad*.85,.58)*(.45+.9*pow(.5+.5*cos(h*12.+a*2.),2.));
else if(m==8)e=1.5*gauss(r-rad*.78,.82)*(.42+.85*pow(.5+.5*cos(a*3.-h*4.-t*11.),2.));
else if(m==9)e=1.35*gauss(r-rad*.85,.40)+.75*gauss(r-rad*.52,.34)*(.5+.5*cos(a*7.+h*5.));
else if(m==10)e=1.45*gauss(r-rad*(.82+.12*sin(a*3.+h*4.)),.65)*(.55+.65*pow(.5+.5*cos(a*3.+r*2.-t*10.),2.));
else e=1.3*wave+1.1*gauss(r-rad*.68,.52)+.65*gauss(r-rad*.38,.75);
// Optical structures occupy solid angles, not flat camera-facing sprites.
float angular=1.;
if(m==0)angular=.16+.84*pow(.5+.5*cos(8.*a+1.2*h),3.);
else if(m==1)angular=.26+.74*pow(.5+.5*cos(4.*a-1.2*h),2.);
else if(m==2)angular=.12+.88*pow(.5+.5*cos(6.*a+h*4.),2.);
else if(m==3)angular=.12+.88*pow(.5+.5*cos(4.*a-h*6.+t*8.),3.);
else if(m==4)angular=.13+.87*pow(.5+.5*cos(5.*a+h*8.-t*5.),3.);
else if(m==5)angular=.32+.68*pow(.5+.5*cos(4.*a),6.);
else if(m==6)angular=.16+.84*pow(.5+.5*cos(12.*a+h*5.),3.);
else if(m==7)angular=.20+.80*pow(.5+.5*cos(h*15.+a*2.),4.);
else if(m==8)angular=.10+.90*pow(.5+.5*cos(3.*a-h*6.-t*14.),3.);
else if(m==9)angular=.14+.86*pow(.5+.5*cos(7.*a+h*7.-t*4.),4.);
else if(m==10)angular=.13+.87*pow(.5+.5*cos(3.*a+r*2.-t*10.+h*2.),3.);
else angular=.15+.85*pow(.5+.5*cos(8.*a+h*3.-t*6.),3.);
return (base+e*detail*angular)*envelope(t);}

void main(){vec3 rd=normalize(vLocal-eyeLocal);vec2 h=boxHit(eyeLocal,rd,vec3(-4.7),vec3(4.7));float a=max(0.,h.x),b=h.y;float ds=max(0.,b-a)/24.;vec3 sum=vec3(0.);float opacity=0.;for(int i=0;i<24;i++){vec3 p=eyeLocal+rd*(a+(float(i)+.5)*ds);float r=length(p-SRC);float e=energyField(p,progress);float sustain=smoothstep(.82,1.,progress)*.055*exp(-abs(r-1.45)*1.3);float amount=(e+sustain)*ds/(.85+r*r*.20);sum+=lightColor()*amount*.68;opacity+=amount;}vec3 emission=vec3(1.)-exp(-sum);gl_FragColor=vec4(emission,max(emission.r,max(emission.g,emission.b)));}