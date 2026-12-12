// Six independent volumetric signatures in common board-normalized coordinates.
// No spherical background density is shared between modes.
float envelope(float t){return smoothstep(.015,.18,t)*(1.-smoothstep(.76,1.,t));}
float sigGate(float t,float a,float b){return smoothstep(0.,a,t)*(1.-smoothstep(b,1.,t));}
float sigRing(float r,float t,float delay){
 float k=(t-delay)/.60;
 return smoothstep(0.,.12,k)*(1.-smoothstep(.76,1.,k))*gauss(r-(.86+3.2*clamp(k,0.,1.)),.15+.10*clamp(k,0.,1.));
}
float energyField(vec3 p,float t){
 vec3 v=p-SRC;v.y=sigHeight(v.y);float r=length(v),xz=length(v.xz),a=atan(v.z,v.x),y=v.y;
 int m=int(mode+.5);float e=0.;
 float n=noise(v*.88+vec3(t*.24,-t*.43,t*.17));
 if(m==0){ // J01: four tall, widening cathedral shafts; slow rise.
  float rise=2.7*smoothstep(.02,.64,t);
  float height=smoothstep(-1.02,-.65,y)*(1.-smoothstep(rise-.35,rise+.32,y));
  float spread=.50+.49*max(y,0.)*smoothstep(.18,.78,t);
  float width=.19+.13*max(y,0.);
  for(int i=0;i<4;i++){
   float k=float(i)*PI*.5+PI*.25;
   vec2 axis=vec2(cos(k),sin(k));
   vec2 q=v.xz-axis*spread;
   e+=gauss(length(q),width)*height*1.65;
  }
  e+=.6*gauss(xz,.30)*height;
  // Soft stained-glass pools in the ground-level participating medium.
  e+=.75*gauss(y+1.10,.14)*gauss(xz-1.70,.52)*(.35+.65*pow(abs(cos(a*2.)),4.));
  e*=sigGate(t,.28,.73);
 }else if(m==1){ // J02: three separate pressure rings, flat on the floor.
  float warp=.035*sin(a*4.+t*18.)*(.6+.4*n);float ring=sigRing(xz+warp,t,0.)+sigRing(xz+warp,t,.19)+sigRing(xz+warp,t,.38);
  e=3.8*ring*gauss(y+1.04,.19);
 }else if(m==2){ // J03: six inclined petals, unfolding and rotating slowly.
  float open=smoothstep(.03,.55,t),ang=a-t*.55;
  float petal=pow(.5+.5*cos(6.*ang),3.5);
  float radius=.34+open*1.85;
  float arch=1.14+1.15*sin(PI*clamp(xz/2.95,0.,1.));
  e=2.8*petal*gauss(xz-radius,.52+.40*open)*gauss(y-arch,.30)*sigGate(t,.22,.72);
  // Small smooth caustic knots near each petal tip.
  e+=.42*pow(petal,3.)*gauss(xz-radius-.45,.18)*gauss(y-arch,.18)*envelope(t);
 }else if(m==3){ // J04: suspended open curtain, not a surrounding shell.
  float sway=.48*sin(v.x*1.6-t*3.6)+.19*sin(v.x*3.3+t*1.7);
  float z=.38+sway;
  float base=1.08+.23*sin(v.x*1.9+t*2.0);
  float vertical=smoothstep(base-.19,base+.30,y)*(1.-smoothstep(base+1.05,base+1.65,y));
  float ends=1.-smoothstep(1.95,2.65,abs(v.x));
  e=2.55*gauss(v.z-z,.27)*vertical*ends*(.75+.25*cos(v.x*2.1-t*2.))*sigGate(t,.30,.79);
 }else if(m==6){ // J07: fast radial corona and rising curved prominences.
  float blast=smoothstep(.015,.30,t);
  float radius=.68+2.9*blast;
  float spokes=pow(.5+.5*cos(9.*a+1.35*sin(a*3.+t*11.)),3.);
  float radial=smoothstep(.7,1.05,xz)*(1.-smoothstep(radius-.2,radius+.45,xz));
  e=2.25*radial*spokes*gauss(y-(.28+.40*xz),.27+.11*blast);
  float arc=gauss(xz-(1.12+blast*.66),.20)*gauss(y-(.35+1.42*abs(sin(a*2.+t*3.))),.23);
  e=(e+1.8*arc)*sigGate(t,.09,.56);
  e+=.34*gauss(y,.075)*gauss(v.z,.17)*gauss(v.x,2.25)*sigGate(t,.05,.38);
 }else{ // Original: no external cloud; one compact pulse after the region sweep.
  e=.85*gauss(r-(.26+1.05*smoothstep(.64,.95,t)),.28)*sigGate(t,.66,.82);
 }
 return max(0.,e*(.88+.24*n)*(1.-smoothstep(3.9,4.65,r)));
}
vec3 volumeTint(vec3 p,float t){
 vec3 v=p-SRC;v.y=sigHeight(v.y);float a=atan(v.z,v.x);int m=int(mode+.5);
 if(m==0&&v.y<-.67){return sigFloorColor(p);}
 if(m==2){return .65+.35*cos(a*3.+v.y*2.+vec3(0.,2.094,4.188));}
 if(m==3)return mix(vec3(.16,.77,.55),vec3(.40,.62,1.),smoothstep(1.1,2.7,v.y));
 if(m==12)return vec3(1.,.83,.52);
 return lightColor();
}
float stableDither(vec2 xy){return fract(52.9829189*fract(dot(xy,vec2(.06711056,.00583715))))-.5;}
