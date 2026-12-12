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
