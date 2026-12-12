#version 300 es
precision highp float;
uniform vec2 res;
uniform float yaw,pitch,progress,mode,layoutMode,quality,fill;
out vec4 frag;
const float PI=3.14159265359;
const vec3 SRC=vec3(0.,-.08,0.);
float sat(float x){return clamp(x,0.,1.);}
float gauss(float x,float w){return exp(-x*x/(w*w));}
float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.23,.37));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y*p.z));}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 palette(float k){if(k<.5)return vec3(.08,.53,.39);if(k<1.5)return vec3(.74,.42,.095);if(k<2.5)return vec3(.36,.24,.65);if(k<3.5)return vec3(.70,.16,.31);return vec3(.10,.36,.76);}
vec3 tintFor(vec2 ij){float k=mod(floor(ij.x*.65+ij.y*.72)+floor(ij.y*.53)+floor(ij.x*.42),5.);return palette(k);}
float glassShape(vec2 p){vec2 q=abs(p)-vec2(.425)+.075;return length(max(q,0.))+min(max(q.x,q.y),0.)-.075;}
vec2 boxHit(vec3 ro,vec3 rd,vec3 lo,vec3 hi){vec3 a=(lo-ro)/(rd+vec3(1e-7)),b=(hi-ro)/(rd+vec3(1e-7));vec3 l=min(a,b),h=max(a,b);return vec2(max(l.x,max(l.y,l.z)),min(h.x,min(h.y,h.z)));}
// The same finite panels and mullions determine both camera visibility and transmitted light.
vec3 transmission(vec3 p,float clear){vec3 v=p-SRC;float side=max(abs(v.x),abs(v.z));float k=.98/max(side,1e-5);if(layoutMode>.5){if(v.z<=.98)return vec3(1.);k=.98/v.z;}if(k>=1.)return vec3(1.);vec3 q=SRC+v*k;if(abs(q.y)>1.14)return vec3(1.);float u=layoutMode>.5?q.x:(abs(v.x)>abs(v.z)?-sign(v.x)*q.z:sign(v.z)*q.x);if(abs(u)>.98)return vec3(1.);vec2 xy=vec2((u+.98)/1.96,(q.y+1.14)/2.28)*5.;vec2 f=fract(xy)-.5;float sd=glassShape(f);float frame=1.-smoothstep(.89,.955,abs(u));frame*=1.-smoothstep(1.065,1.135,abs(q.y));float rib=smoothstep(-.04,.02,sd)*(1.-smoothstep(.08,.135,sd));float open=smoothstep(.09,.13,sd);vec3 glass=mix(.12+.54*tintFor(floor(xy)),vec3(.91,.93,.97)*mix(vec3(1.),tintFor(floor(xy)),.30),clear);return (mix(glass,vec3(.94),open)*(1.-.96*rib))*frame+vec3(.018)*(1.-frame);}
vec3 lightColor(){int m=int(mode+.5);if(m==1||m==7)return vec3(.40,.72,1.);if(m==3)return vec3(.36,1.,.75);if(m==4||m==8)return vec3(1.,.48,.20);if(m==5||m==10)return vec3(.72,.55,1.);if(m==9)return vec3(.63,.86,1.);return vec3(1.,.79,.40);}
float envelope(float t){return smoothstep(.10,.29,t)*(1.-smoothstep(.72,.98,t));}
float energyField(vec3 p,float t){vec3 v=p-SRC;float r=length(v),a=atan(v.z,v.x),h=v.y/max(r,.001);float phase=sat((t-.18)/.56);float rad=.42+phase*4.7;float n=noise(v*1.5+vec3(.0,-t*1.2,t*.6));float detail=.72+.28*n;int m=int(mode+.5);float base=.12*exp(-r*.30);float wave=gauss(r-rad,.42+phase*.5);float e=0.;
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
// Two depth-sorted intersections with the shell; open top and bottom.
void panel(vec3 ro,vec3 rd,vec3 n,float clear,float power,inout float t1,inout float t2,inout vec4 c1,inout vec4 c2){float den=dot(rd,n);if(abs(den)<1e-5)return;float d=(.98-dot(ro,n))/den;if(d<=0.)return;vec3 p=ro+rd*d;float u=dot(p,vec3(n.z,0.,-n.x));if(abs(u)>.98||abs(p.y)>1.14)return;vec2 xy=vec2((u+.98)/1.96,(p.y+1.14)/2.28)*5.;vec2 f=fract(xy)-.5;float sd=glassShape(f);vec3 tint=tintFor(floor(xy));float edge=gauss(sd+.018,.035);float fr=pow(1.-abs(den),3.);vec3 l=normalize(SRC-p);float inc=abs(dot(l,n));float fall=1./(.6+dot(p-SRC,p-SRC));float lit=float(int(floor(xy.x))==int(mod(floor(xy.y)*2.+1.,5.)));float activeCell=lit*mix(fill,1.,clear);vec3 col;float alpha;
if(abs(u)>.94||abs(p.y)>1.095){vec3 nn=n;col=vec3(.095,.064,.026)*(.60+power*fall*.33)+vec3(.70,.38,.09)*fr*.26;alpha=1.;}
else if(sd>0.){if(sd>.075)return;col=vec3(.065,.045,.025)*(1.+power*fall*.27);alpha=mix(.85,.50,clear);}
else{vec3 base=tint*(.20+.38*inc)+vec3(.06,.08,.10)*fr;vec3 thru=mix(tint,vec3(1.,.80,.48),activeCell*.50)*power*fall*inc;col=base*(1.-clear*.65)+thru*(.10+.31*activeCell)*(1.-clear*.70)+vec3(.5,.69,.85)*fr*(.12+.16*clear)+vec3(.64,.52,.33)*edge*(.10+.12*power*fall);alpha=mix(.88,.18,clear)+fr*.20+edge*.12;alpha=min(alpha,.98);}
vec4 cc=vec4(col,alpha);if(d<t1){t2=t1;c2=c1;t1=d;c1=cc;}else if(d<t2){t2=d;c2=cc;}}
float sphereHit(vec3 ro,vec3 rd,vec3 center,vec3 scale){vec3 o=(ro-center)/scale,d=rd/scale;float a=dot(d,d),b=dot(o,d),c=dot(o,o)-1.;float h=b*b-a*c;return h<0.?1e3:max(0.,(-b-sqrt(h))/a);}
// Small metal lamp inside the board, not an external effect object.
void fixture(vec3 ro,vec3 rd,float power,inout float t,inout vec3 col){for(int j=0;j<3;j++){vec3 center=j==0?vec3(0.,-.86,0.):j==1?vec3(0.,-.57,0.):vec3(0.,-.39,0.);vec3 sc=j==0?vec3(.28,.09,.28):j==1?vec3(.085,.26,.085):vec3(.22,.065,.22);float q=sphereHit(ro,rd,center,sc);if(q>0.&&q<t){vec3 p=ro+rd*q,n=normalize((p-center)/(sc*sc)),l=normalize(SRC-p);float dif=max(0.,dot(n,l)),sp=pow(max(0.,dot(reflect(-l,n),-rd)),24.);col=vec3(.075,.055,.035)+vec3(.52,.28,.08)*(dif*.48+sp*.7)*power/(.4+dot(p-SRC,p-SRC));t=q;}}}
void main(){vec2 uv=(gl_FragCoord.xy*2.-res)/res.y;float t=progress;float settle=smoothstep(.82,1.,t);float clear=mix(smoothstep(.035,.30,t),.96,settle);float hit=gauss(t-.31,.075);float climax=gauss(t-.52,.12);float core=mix(.45+fill*.75,2.6,clear)+hit*2.8+climax*.85+settle*.55;vec3 warm=vec3(1.,.77,.39);vec3 beamColor=mix(warm,lightColor(),.80);float camera=7.3;vec3 ro=vec3(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))*camera+vec3(0.,.05,0.);vec3 fw=normalize(vec3(0.,.05,0.)-ro),rt=normalize(cross(fw,vec3(0,1,0))),up=cross(rt,fw);vec3 rd=normalize(fw+(rt*uv.x+up*uv.y)*.51);float t1=1000.,t2=1000.;vec4 c1=vec4(0),c2=vec4(0);panel(ro,rd,vec3(0,0,1),clear,core,t1,t2,c1,c2);if(layoutMode<.5){panel(ro,rd,vec3(1,0,0),clear,core,t1,t2,c1,c2);panel(ro,rd,vec3(-1,0,0),clear,core,t1,t2,c1,c2);panel(ro,rd,vec3(0,0,-1),clear,core,t1,t2,c1,c2);}
float end=16.;vec3 bg=mix(vec3(.005,.009,.017),vec3(.022,.040,.063),exp(-dot(uv,uv)*1.55));float ft=(-1.30-ro.y)/rd.y;if(ft>0.&&ft<end){vec3 p=ro+rd*ft;float r=length(p.xz);vec3 v=p-SRC;vec3 trans=transmission(p,clear);float contact=1.-.75*exp(-pow(max(abs(p.x),abs(p.z))/.76,6.));float tile=1.-smoothstep(.003,.018,min(abs(fract(p.x*.82)-.5),abs(fract(p.z*.82)-.5)));vec3 stone=vec3(.052,.065,.082)*(.82+.18*noise(p*12.))*(1.-tile*.48);float fall=1./(.42+dot(v,v));bg=(stone*.46+warm*trans*core*fall*(.60+.18*settle)*abs(normalize(v).y))*contact*exp(-r*r*.026);bg+=beamColor*trans*(energyField(p,t)*core*.18 + settle*core*.055*exp(-abs(r-1.4)*1.7))*fall;end=ft;}
// Open brass base/rim blocks direct camera rays and anchors the object.
for(int j=0;j<2;j++){float y=j==0?-1.20:1.20;vec2 h=boxHit(ro,rd,vec3(-1.055,y-.045,-1.055),vec3(1.055,y+.045,1.055));if(h.x>0.&&h.x<h.y&&h.x<end){vec3 p=ro+rd*h.x;if((layoutMode<.5&&max(abs(p.x),abs(p.z))>.91)||(layoutMode>.5&&abs(p.z-.98)<.10)){end=h.x;bg=vec3(.08,.047,.023)*(1.+core*.22);}}}
fixture(ro,rd,core,end,bg);
// Front-to-back transport through participating 3D medium and transparent glass.
vec2 bounds=boxHit(ro,rd,vec3(-4.7,-1.31,-4.7),vec3(4.7,4.3,4.7));float start=max(0.,bounds.x),stop=min(end,bounds.y);vec3 acc=vec3(0);float tr=1.;bool aDone=false,bDone=false;int steps=quality>.5?72:48;float ds=max(0.,stop-start)/float(steps);
for(int i=0;i<72;i++){if(i>=steps||ds<=0.)break;float s=start+(float(i)+.5)*ds;vec3 p=ro+rd*s;if(!aDone&&t1<s&&t1<end){acc+=tr*c1.rgb*c1.a;tr*=1.-c1.a;aDone=true;}if(!bDone&&t2<s&&t2<end){acc+=tr*c2.rgb*c2.a;tr*=1.-c2.a;bDone=true;}vec3 v=p-SRC;float r=length(v);vec3 transmit=transmission(p,clear);float medium=energyField(p,t);float direct=core/(.42+r*r*.45);float theta=dot(normalize(v+vec3(.0001)),-rd);float phase=.45+.55*theta*theta;float sustainField=settle*(.18+.22*exp(-abs(r-1.55)*1.35))*(.55+.45*pow(max(theta,0.),2.));float totalField=medium+sustainField;float haze=(.018+totalField*.14+settle*.018)*exp(-max(p.y,0.)*.07);vec3 scatter=beamColor*transmit*direct*phase*(.24+medium*.82+sustainField*.95);float extinction=1.-exp(-haze*ds);acc+=tr*scatter*extinction;tr*=1.-extinction;
// Flame is a tapered 3D emissive volume, bright heart and darker amber outer envelope.
float yy=(p.y-SRC.y)/.52;float width=.145*(1.-sat(yy)*.70)*(.85+.15*sin(yy*8.+t*14.));float shift=.028*sin(yy*5.+t*10.)*sat(yy);float radial=length(p.xz-vec2(shift,0.));float flame=gauss(radial,max(.025,width))*smoothstep(-.52,-.18,yy)*(1.-smoothstep(.54,1.02,yy));float inner=gauss(radial,max(.015,width*.50))*smoothstep(-.46,-.12,yy)*(1.-smoothstep(.38,.75,yy));acc+=tr*ds*core*(vec3(1.,.33,.065)*flame*3.4+vec3(1.,.92,.68)*inner*7.0);float aureole=exp(-r*r*6.)*.12*core;acc+=tr*warm*aureole*ds;
}
if(!aDone&&t1<end){acc+=tr*c1.rgb*c1.a;tr*=1.-c1.a;}if(!bDone&&t2<end){acc+=tr*c2.rgb*c2.a;tr*=1.-c2.a;}
vec3 col=acc+tr*bg;float breathe=1.+settle*.05*sin(8.0*t);col+=beamColor*(.028*settle)*exp(-dot(uv,uv)*2.4)*breathe;col=col*(.94+.06*exp(-dot(uv,uv)));col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);col=pow(clamp(col,0.,1.),vec3(1./2.2));frag=vec4(col,1.);}
