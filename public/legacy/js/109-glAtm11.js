
/* CP12 Atmosfærer: alle bakgrunner (unntatt Mørkt studio) tegnes som levende shader-scener i lav oppløsning, maks 30 fps. */
(()=>{"use strict";
const FS=`precision highp float;
uniform vec2 res;uniform float time;uniform int atm;
float h1(float n){return fract(sin(n)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 h22(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
float fbm3(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*vn(p);p=p*2.07+vec2(5.1,1.3);a*=.5;}return s/.875;}
float star(vec2 uv,float asp,float sc,float dens,float tw){vec2 g=uv*vec2(asp,1.)*sc;vec2 ip=floor(g);vec2 h=h22(ip+7.7);float pr=step(1.-dens,h.x);float d=length(fract(g)-.2-.6*h);
 return pr*(smoothstep(.1,0.,d)+.25*smoothstep(.19,0.,d))*(1.-tw+tw*(.5+.5*sin(time*(1.5+2.*h.y)+h.y*40.)))*(.35+.65*h.y);}
float ridge(float x,float s){return .5*vn(vec2(x*1.3+s,s))+.25*vn(vec2(x*3.7+s,s*2.))+.13*vn(vec2(x*9.+s,1.))+.06*vn(vec2(x*23.,s));}
vec3 pal(float t,vec3 a,vec3 b,vec3 c,vec3 d){return a+b*cos(6.2832*(c*t+d));}
float veil(vec2 p,float y0,float amp,float sp,float s){float w=y0+amp*sin(p.x*2.1+time*sp+s)+amp*.5*sin(p.x*5.3-time*sp*1.3+s*2.)+.05*(fbm3(vec2(p.x*1.5+time*sp*.3,s))-.5);return w;}
vec3 aurora(vec2 p,float asp,vec3 ca,vec3 cb,float yb,float rows){vec3 L=vec3(0.);
 for(int k=0;k<4;k++){float fk=float(k);float y=veil(p,yb+fk*.09,.06,.15,fk*3.1);float dy=p.y-y;
  float lenv=.2+.1*fk;float v=smoothstep(-.012,.01,dy)*exp(-max(dy,0.)/lenv);
  float rays=.45+.55*vn(vec2(p.x*rows+time*.25,fk*7.+time*.08));float mask=smoothstep(.25,.7,fbm3(vec2(p.x*.9+time*.03+fk,fk)));
  vec3 c=mix(ca,cb,smoothstep(0.,.25,dy));L+=c*v*rays*mask*(1.-fk*.18);}return L;}
void main(){vec2 uv=(gl_FragCoord.xy/res-.5)*1.18+.5;float asp=res.x/res.y;vec2 p=(uv-vec2(.5))*vec2(asp,1.);float t=time;vec3 col=vec3(0.);
 if(atm==0){ // Nordlys
  col=mix(vec3(.03,.12,.14),vec3(.01,.02,.06),smoothstep(.15,.9,uv.y));col+=vec3(.85,.9,1.)*star(uv,asp,90.,.05,.6)*.8;
  vec3 au=aurora(p,asp,vec3(.15,1.,.55),vec3(.55,.25,.9),-.12,90.);col+=au*1.1+vec3(.05,.3,.18)*fbm3(p*2.+t*.02)*.15;
  float m=.24+.1*ridge(p.x*1.1,3.)+.05*ridge(p.x*3.,9.);
  if(uv.y<m){float sl=vn(vec2(p.x*7.,uv.y*14.));float snow=smoothstep(.55,.8,sl+(uv.y-m)*6.+.4);col=mix(vec3(.02,.03,.05),vec3(.12,.2,.22),snow*smoothstep(m-.12,m,uv.y));col+=au*.04;}
  if(uv.y<.12){vec2 q=vec2(p.x,.24-uv.y-.5);col=mix(col,aurora(q,asp,vec3(.15,1.,.55),vec3(.55,.25,.9),-.12,90.)*.35+vec3(.01,.03,.04),.85)*(.8+.2*sin(uv.y*400.+t*.6+vn(vec2(p.x*20.,uv.y*40.))*4.));}}
 else if(atm==1){ // Stjernenatt
  col=mix(vec3(.02,.025,.07),vec3(.005,.008,.025),uv.y);vec2 q=vec2(p.x*.8-p.y*.6,p.x*.6+p.y*.8);
  float band=exp(-pow(q.y*3.2,2.));float neb=fbm(q*3.+vec2(t*.005,0.));float dust=smoothstep(.45,.75,fbm(q*7.+3.));
  col+=mix(vec3(.3,.25,.55),vec3(.75,.6,.45),neb)*band*neb*1.25*(1.-dust*.8)+vec3(.35,.3,.5)*band*.08;col+=vec3(.15,.25,.5)*fbm(p*2.+9.)*.12;
  col+=vec3(.9,.92,1.)*(star(uv,asp,160.,.06+band*.4,.5)*.8+star(uv,asp,60.,.06,.8)*1.3+star(uv,asp,300.,.1+band*.5,.3)*.5);
  float T=t*.13;float id=floor(T),f=fract(T);vec2 hs=h22(vec2(id,3.));if(f<.12){vec2 a0=vec2((hs.x-.5)*asp,.25+hs.y*.2);vec2 dr=normalize(vec2(-1.,-.5));vec2 hd=a0+dr*f*5.;vec2 pa=p-hd;float al=dot(pa,-dr);float pr=length(pa+dr*al);col+=vec3(1.,.95,.9)*exp(-pr*pr*80000.)*smoothstep(.3,0.,al)*step(0.,al)*sin(f/.12*3.14159);}}
 else if(atm==2){ // Morgenlys
  float hz=.46;vec2 sp=vec2(0.,hz-.5+.02);float rs=length(p-sp);
  col=mix(vec3(1.,.78,.48),vec3(.35,.5,.8),smoothstep(0.,.5,uv.y-hz));col=mix(col,vec3(.12,.2,.42),smoothstep(.3,.55,uv.y-hz));
  col+=vec3(1.,.85,.6)*(exp(-rs*rs*900.)*2.+exp(-rs*7.)*.6);
  for(int k=0;k<4;k++){float fk=float(k);vec2 q=vec2(p.x*(1.3+fk*.5)+t*.008*(fk+1.)+fk*3.,uv.y*(5.+fk*2.));float top=hz-.04-fk*.09;
   float d=fbm(q)+(top-uv.y)*(5.-fk*.6);float du=fbm(q+vec2(.02,.08))+(top-uv.y-.012)*(5.-fk*.6);float body=smoothstep(.45,.62,d);
   float lit=clamp((d-du)*7.+.55,0.,1.);vec3 sh=mix(vec3(.55,.55,.7),vec3(.3,.35,.55),fk/3.),li=mix(vec3(1.,.86,.66),vec3(.9,.8,.75),fk/3.);
   col=mix(col,mix(sh,li,lit)*(1.+.35*exp(-abs(p.x)*2.)*(1.-fk*.25)),body);}
  col+=vec3(1.,.9,.7)*fbm3(vec2(p.x*2.+t*.01,uv.y*14.))*smoothstep(.15,.35,uv.y-hz)*smoothstep(.6,.35,uv.y-hz)*.12;}
 else if(atm==3){ // Ravskumring
  col=mix(vec3(.95,.55,.25),vec3(.25,.12,.2),smoothstep(.25,.9,uv.y));vec2 sp=vec2(.12,-.16);float rs=length(p-sp);
  col+=vec3(1.,.7,.35)*(exp(-rs*rs*300.)*1.4+exp(-rs*4.)*.5);
  for(int k=0;k<4;k++){float fk=float(k);float m=.34-fk*.07+.06*ridge(p.x*(.8+fk*.4)+fk*2.,fk*5.);float a=smoothstep(m+.003,m-.003,uv.y);
   vec3 hc=mix(vec3(.75,.42,.3),vec3(.12,.06,.08),fk/3.);col=mix(col,hc,a);col+=vec3(1.,.6,.3)*exp(-pow((uv.y-m)*120.,2.))*.25*(1.-fk*.25)*exp(-abs(p.x-sp.x)*2.);}
  col+=vec3(1.,.75,.5)*smoothstep(.5,.8,fbm3(vec2(p.x*1.3+t*.01,uv.y*20.)))*smoothstep(.5,.7,uv.y)*.2;
  col+=vec3(1.,.8,.5)*star(uv+vec2(t*.004,t*.002),asp,45.,.03,.9)*.6*smoothstep(.2,.6,uv.y);}
 else if(atm==4){ // Mørkt studio
  col=mix(vec3(.045,.055,.07),vec3(.02,.025,.035),uv.y);float cone=exp(-pow(p.x/(.08+.35*(1.-uv.y)),2.))*smoothstep(.1,1.,uv.y);
  col+=vec3(.16,.17,.2)*cone*(.7+.3*fbm3(vec2(p.x*4.,uv.y*3.-t*.03)));float fl=length((p-vec2(0.,-.28))*vec2(1.,3.2));col+=vec3(.12,.12,.14)*exp(-fl*fl*3.);
  col+=vec3(.6,.6,.65)*star(uv+vec2(0.,t*.003),asp,70.,.04,.9)*cone*.35;}
 else if(atm==5){ // Måneslør
  col=mix(vec3(.12,.16,.26),vec3(.03,.05,.11),uv.y);vec2 mp=vec2(.18,.3);float rm=length(p-mp);
  col+=vec3(.85,.9,1.)*(smoothstep(.042,.038,rm)*(.85+.15*fbm(p*40.))+exp(-rm*9.)*.35+exp(-pow((rm-.14)*40.,2.))*.06);
  col+=vec3(.9,.92,1.)*star(uv,asp,90.,.03,.6)*.6*smoothstep(.12,.3,rm);
  for(int k=0;k<4;k++){float fk=float(k);float m=.3-fk*.06+.07*ridge(p.x*(1.+fk*.5)+fk,fk*3.);col=mix(col,mix(vec3(.25,.3,.42),vec3(.05,.07,.12),fk/3.),smoothstep(m+.003,m-.003,uv.y));
   float fog=smoothstep(.4,.75,fbm(vec2(p.x*1.4+t*.012*(fk+1.),uv.y*5.+fk*3.)))*exp(-pow((uv.y-m+.02)*12.,2.));col=mix(col,vec3(.6,.66,.78),fog*.55);}}
 else if(atm==6){ // Jadedrøm
  col=mix(vec3(.01,.08,.08),vec3(.01,.03,.05),uv.y);col+=vec3(.8,1.,.9)*star(uv,asp,90.,.03,.6)*.5;
  col+=aurora(p,asp,vec3(.05,.85,.5),vec3(.3,1.,.8),-.3,140.)*.8+aurora(vec2(p.x+1.3,p.y),asp,vec3(.1,.7,.55),vec3(.2,.5,.8),-.02,110.)*.55;
  col+=vec3(.05,.35,.25)*fbm(p*1.5+t*.01)*.18;}
 else if(atm==7){ // Lavendelhav
  col=mix(vec3(.62,.55,.82),vec3(.25,.22,.45),uv.y);
  for(int k=0;k<3;k++){float fk=float(k);vec2 q=p*(1.+fk*.5)+vec2(t*.006*(fk+1.),fk*4.);float d=fbm(q*1.6)+(.5-uv.y)*.12*(fk-1.);float du=fbm(q*1.6+vec2(-.03,.05));
   float body=smoothstep(.5,.68,d);float lit=clamp((d-du)*6.+.5,0.,1.);float edge=smoothstep(.5,.54,d)*(1.-smoothstep(.54,.62,d));
   vec3 irid=pal(d*2.+fk*.25+t*.01,vec3(.85),vec3(.15),vec3(1.),vec3(0.,.33,.67));
   vec3 cc=mix(mix(vec3(.55,.48,.75),vec3(.4,.36,.62),fk/2.),mix(vec3(.95,.9,1.),vec3(.8,.76,.95),fk/2.),lit);
   col=mix(col,cc,body*.9);col+=irid*edge*.3*(.5+lit);}
  col+=vec3(1.,.95,1.)*exp(-length(p-vec2(-.2,.38))*3.)*.2;}
 else if(atm==8){ // Rosengry
  float hz=.42;col=mix(vec3(1.,.72,.68),vec3(.4,.5,.78),smoothstep(0.,.5,uv.y-hz));col=mix(col,vec3(.18,.24,.45),smoothstep(.3,.6,uv.y-hz));
  float rs=length(p-vec2(-.05,hz-.5+.03));col+=vec3(1.,.85,.75)*(exp(-rs*rs*600.)*1.2+exp(-rs*5.)*.4);
  for(int k=0;k<5;k++){float fk=float(k);float m=hz+.02-fk*.075+.08*ridge(p.x*(.9+fk*.45)+fk*3.,fk*2.);vec3 c=mix(vec3(.85,.62,.7),vec3(.12,.16,.32),fk/4.);
   col=mix(col,c,smoothstep(m+.003,m-.003,uv.y));col=mix(col,vec3(1.,.82,.8),exp(-pow((uv.y-m+.025)*30.,2.))*.25*(1.-fk*.15)*(.6+.4*fbm3(vec2(p.x*3.+t*.01,fk))));}}
 else if(atm==9){ // Stjernestrøm
  col=mix(vec3(.03,.03,.1),vec3(.01,.01,.04),uv.y);vec2 q=vec2(p.x*.7+p.y*.7,-p.x*.7+p.y*.7);float flow=fbm(vec2(q.x*1.2-t*.02,q.y*2.4)+fbm(q*3.)*.5);
  float band=exp(-pow(q.y*4.,2.))*(.4+.6*flow);col+=mix(vec3(.25,.3,.9),vec3(.6,.35,.9),flow)*band*.6+vec3(.2,.15,.5)*fbm(p*3.+5.)*.2;
  col+=vec3(.9,.92,1.)*(star(uv,asp,160.,.04+.25*band,.5)*.8+star(uv,asp,60.,.04,.7));
  col+=vec3(.85,.9,1.)*star(uv+vec2(t*.002,-t*.002),asp,220.,.05+.35*band,.6)*band*.9;}
 else if(atm==10){ // Ravslør
  col=mix(vec3(.6,.36,.16),vec3(.18,.09,.08),uv.y);
  for(int k=0;k<4;k++){float fk=float(k);vec2 q=vec2(p.x*(1.+fk*.3)+t*.012*(1.+fk*.5),uv.y*3.+fk*2.1);float v=fbm(q+vec2(0.,fbm(q*1.5+fk)*.8));
   float veilm=smoothstep(.45,.75,v)*(1.-smoothstep(.75,.95,v));col+=vec3(1.,.75,.35)*veilm*.32+vec3(1.,.88,.55)*exp(-pow((v-.62)*25.,2.))*.22;}
  col+=vec3(1.,.8,.5)*star(uv+vec2(t*.005,0.),asp,50.,.03,.9)*.4;}
 else if(atm==11){ // Ishalo
  col=mix(vec3(.55,.68,.82),vec3(.2,.3,.48),uv.y);vec2 lp=vec2(0.,.24);float rl=length(p-lp);
  col+=vec3(1.,1.,.98)*(exp(-rl*rl*400.)*1.5+exp(-rl*6.)*.35);
  float ring=exp(-pow((rl-.22)*60.,2.));vec3 rc=mix(vec3(1.,.6,.5),vec3(.7,.85,1.),smoothstep(.21,.235,rl));col+=rc*ring*.35+vec3(.9,.95,1.)*exp(-pow((rl-.22)*14.,2.))*.06;
  col=mix(col,vec3(.85,.9,.97),smoothstep(.45,.8,fbm(vec2(p.x*1.3+t*.01,uv.y*3.)))*.35);
  col+=vec3(1.)*star(uv+vec2(t*.003,-t*.004),asp,70.,.05,1.)*.8;}
 else if(atm==12){ // Lyshav
  col=mix(vec3(.0,.08,.12),vec3(.1,.45,.5),pow(uv.y,1.6));vec2 o=vec2(.1,1.3);vec2 d=p-o;float a=atan(d.x,-d.y);
  float rays=pow(vn(vec2(a*18.+t*.08,0.)),3.)*.8+pow(vn(vec2(a*40.-t*.05,3.)),4.)*.5;col+=vec3(.5,.95,.9)*rays*smoothstep(-.1,.9,uv.y)*.35;
  float ca=fbm3(vec2(p.x*6.+t*.2,uv.y*4.));col+=vec3(.6,1.,.95)*pow(1.-abs(ca*2.-1.),8.)*smoothstep(.75,1.,uv.y)*.35;
  col+=vec3(.7,1.,.95)*star(uv-vec2(0.,t*.006),asp,70.,.05,.8)*.5;
  float sb=.07+.03*ridge(p.x*2.,4.);col=mix(col,vec3(.0,.05,.07),smoothstep(sb,sb-.03,uv.y));}
 else if(atm==13){ // Fiolett formørkelse
  col=mix(vec3(.08,.03,.12),vec3(.02,.01,.04),uv.y);vec2 e=vec2(.0,.26);vec2 d=p-e;float re=length(d);float an=atan(d.y,d.x);
  float cor=exp(-(re-.075)*9.)*(.5+.5*fbm3(vec2(an*3.,re*6.-t*.05)))*step(.075,re);col+=vec3(.75,.6,1.)*cor*.55;
  col+=vec3(1.,.95,1.)*exp(-pow((re-.076)*400.,2.))*.9;col*=smoothstep(.07,.077,re)*.97+.03;
  float gc=fbm(vec2(p.x*1.6+t*.01,uv.y*2.5));col+=mix(vec3(.5,.15,.65),vec3(.85,.35,.7),fbm3(p*3.))*smoothstep(.35,.8,gc)*.8+vec3(.25,.12,.45)*fbm(p*4.-t*.01)*.3;
  col+=vec3(.9,.85,1.)*star(uv,asp,90.,.03,.6)*.5*smoothstep(.1,.25,re);}
 else if(atm==14){ // Opalhorisont
  float hz=.33;col=mix(vec3(1.,.82,.66),vec3(.55,.62,.8),smoothstep(0.,.45,uv.y-hz));col=mix(col,vec3(.3,.36,.55),smoothstep(.35,.7,uv.y-hz));
  col+=vec3(1.,.85,.6)*exp(-pow((uv.y-hz)*12.,2.))*.35;
  for(int k=0;k<4;k++){float fk=float(k);vec2 q=vec2(p.x*(.8+fk*.4)+t*.01*(fk+1.),uv.y*(4.+fk*2.)+fk*3.);float d=fbm(q);float th=.5;float body=smoothstep(th,th+.1,d)*smoothstep(hz-.02,hz+.1,uv.y);
   vec3 irid=pal(d*2.5+fk*.3,vec3(.88),vec3(.08),vec3(1.),vec3(0.,.33,.67));col=mix(col,irid*mix(vec3(1.,.95,.9),vec3(.8,.82,.95),uv.y),body*.45);col+=vec3(1.,.9,.75)*exp(-pow((d-th)*30.,2.))*.15*body;}
  col=mix(col,vec3(.35,.38,.55),smoothstep(hz,hz-.01,uv.y)*.8);col+=vec3(1.,.85,.6)*pow(vn(vec2(p.x*30.,uv.y*200.-t)),8.)*smoothstep(hz,hz-.15,uv.y)*1.5;}
 else if(atm==15){ // Sølvregn
  col=mix(vec3(.2,.26,.36),vec3(.07,.1,.17),uv.y);
  for(int k=0;k<3;k++){float fk=float(k);float m=.3-fk*.08+.07*ridge(p.x*(1.+fk*.5)+fk*4.,fk);col=mix(col,mix(vec3(.24,.3,.4),vec3(.06,.08,.12),fk/2.),smoothstep(m+.003,m-.003,uv.y));
   col=mix(col,vec3(.45,.52,.62),smoothstep(.4,.7,fbm(vec2(p.x*1.2+t*.015*(fk+1.),uv.y*6.+fk)))*exp(-pow((uv.y-m+.03)*10.,2.))*.5);}
  col+=vec3(1.,.8,.5)*star(uv,asp,140.,.02,.4)*step(uv.y,.24)*step(.17,uv.y)*.6;
  vec2 rq=vec2(p.x*1.+p.y*.18,p.y);float rr=0.;for(int i=0;i<2;i++){float fi=float(i);vec2 g=vec2(rq.x*(90.+fi*60.),rq.y*(3.+fi)+t*(2.2+fi));vec2 ip=floor(g);float hh=h2(ip+fi*9.);float f=fract(g.y);rr+=step(.9,hh)*smoothstep(.0,.1,f)*smoothstep(.5,.1,f)*smoothstep(.4,.0,abs(fract(g.x)-.5));}
  col+=vec3(.75,.82,.95)*rr*.18;}
 else if(atm==16){ // Drømmende kosmos
  col=vec3(.02,.015,.05);vec2 q=p*1.8;vec2 w=vec2(fbm(q+vec2(t*.01,0.)),fbm(q+vec2(5.2,1.3)-t*.008));float n=fbm(q+w*1.6);
  col+=mix(vec3(.5,.18,.7),vec3(.1,.65,.7),smoothstep(.35,.75,w.x))*pow(n,1.8)*1.8;
  for(int k=0;k<3;k++){float fk=float(k);float y=-.1+fk*.15+.1*sin(p.x*2.+t*.1+fk*2.)+.08*(fbm3(vec2(p.x*1.5,fk+t*.02))-.5);float s=exp(-pow((p.y-y)*10.,2.))*(.5+.5*fbm3(vec2(p.x*3.-t*.05,fk)));col+=mix(vec3(.7,.5,1.),vec3(.4,1.,.95),.5+.5*sin(p.x*3.+fk))*s*.12;}
  col+=vec3(.9,.92,1.)*(star(uv,asp,120.,.05,.5)*.7+star(uv,asp,50.,.03,.7));}
 else { // Gyllen morgendis
  float hz=.38;col=mix(vec3(1.,.84,.55),vec3(.6,.62,.7),smoothstep(0.,.6,uv.y-hz));vec2 sp=vec2(-.15,hz-.5+.12);float rs=length(p-sp);
  col+=vec3(1.,.9,.6)*(exp(-rs*rs*400.)*1.3+exp(-rs*3.5)*.5);float an=atan(p.y-sp.y,p.x-sp.x);col+=vec3(1.,.85,.5)*pow(vn(vec2(an*12.+t*.03,0.)),3.)*exp(-rs*1.5)*.25;
  for(int k=0;k<4;k++){float fk=float(k);float m=hz-fk*.07+.05*ridge(p.x*(.7+fk*.35)+fk*2.,fk*4.);vec3 c=mix(vec3(.85,.7,.45),vec3(.3,.25,.12),fk/3.);col=mix(col,c,smoothstep(m+.003,m-.003,uv.y));
   col=mix(col,vec3(1.,.9,.65),exp(-pow((uv.y-m+.02)*25.,2.))*.35*(1.-fk*.2));}
  col+=vec3(1.,.9,.6)*star(uv+vec2(t*.004,t*.003),asp,40.,.03,.9)*.5*smoothstep(.15,.5,uv.y);}
 float vg=length((uv-.5)*vec2(asp*1.2,1.));col*=1.-.35*smoothstep(.45,1.,vg);col*=1.-.18*exp(-dot(p-vec2(0.,.02),p-vec2(0.,.02))*7.);
 col=clamp(col,0.,1.);
 gl_FragColor=vec4(col,1.);}
`;
const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
function mk(cv){const gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:false,preserveDrawingBuffer:true,powerPreference:'low-power'});if(!gl)return null;
 const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const loc=gl.getAttribLocation(p,'a'),U={res:gl.getUniformLocation(p,'res'),time:gl.getUniformLocation(p,'time'),atm:gl.getUniformLocation(p,'atm')};
 return {gl,draw(w,h,t,a){if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}gl.viewport(0,0,w,h);gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  gl.uniform2f(U.res,w,h);gl.uniform1f(U.time,t);gl.uniform1i(U.atm,a);gl.drawArrays(gl.TRIANGLES,0,3);},lose(){gl.getExtension('WEBGL_lose_context')?.loseContext();}};}
const SCALE=()=>Math.min(devicePixelRatio||1,2)*.6;
// ---- spillets bakgrunn
let R=null,cv=null,raf=0,t=20000,last=0,drawn=-1,dw=0,dh=0,lastDraw=0,dead=false;
function boot(){const box=document.getElementById('ambient36');if(!box||typeof sky36==='undefined')return;cv=document.createElement('canvas');cv.id='glAtm11Canvas';
 try{R=mk(cv);}catch(e){console.warn('Atmosfære-shader utilgjengelig',e);R=null;}if(!R)return;box.append(cv);
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true;box.classList.remove('glAtm11');});
 raf=requestAnimationFrame(loop);}
function loop(now){raf=requestAnimationFrame(loop);const box=cv.parentElement;let st;try{st=sky36.state();}catch(e){return;}
 const on=!dead&&st.theme!==4&&!box.hidden;if(on&&document.querySelector('dialog[open] > canvas.sky38')){last=now;return;}box.classList.toggle('glAtm11',on);if(!on){last=now;return;}
 const anim=st.animated&&!document.hidden;const dt=last?Math.min(100,now-last):0;
 const w=Math.max(2,Math.round(innerWidth*SCALE())),h=Math.max(2,Math.round(innerHeight*SCALE()));
 const changed=drawn!==st.theme||w!==dw||h!==dh;
 if(!changed&&(!anim||now-lastDraw<(window.GLPower?window.GLPower.atmMs(typeof screen35!=='undefined'&&screen35==='game'):typeof screen35!=='undefined'&&screen35==='game'?66:33)))return;
 if(anim)t+=(now-(lastDraw||now))*(st.amount||1);last=now;lastDraw=now;
 R.draw(w,h,t/1000,st.theme);window.glAtmDraws=(window.glAtmDraws||0)+1;drawn=st.theme;dw=w;dh=h;}
if(document.readyState==='loading')addEventListener('DOMContentLoaded',boot);else boot();
// ---- forhåndsvisning i Atelier
window.glAtm11Preview=function(pv){const c=document.createElement('canvas');c.className='glAtm11Prev';let r=null;try{r=mk(c);}catch(e){r=null;}if(!r)return null;pv.append(c);
 let theme=0,motion=true,tt=20000,lt=0,id=0,alive=true;
 function tick(now){if(!alive)return;id=requestAnimationFrame(tick);if(theme===4)return;if(lt&&now-lt<33&&motion)return;if(motion&&lt)tt+=now-lt;lt=now;
  const s=Math.min(devicePixelRatio||1,2)*.75,w=Math.max(2,Math.round((pv.clientWidth||200)*s)),h=Math.max(2,Math.round((pv.clientHeight||400)*s));r.draw(w,h,tt/1000,theme);}
 id=requestAnimationFrame(tick);
 return {set(th,mo){theme=+th;motion=!!mo;c.hidden=theme===4;pv.classList.toggle('glAtm11',theme!==4);lt=0;if(!motion){const s=Math.min(devicePixelRatio||1,2)*.75;r.draw(Math.max(2,Math.round((pv.clientWidth||200)*s)),Math.max(2,Math.round((pv.clientHeight||400)*s)),tt/1000,theme);}},
  close(){alive=false;cancelAnimationFrame(id);r.lose();c.remove();pv.classList.remove('glAtm11');}};};
// ---- miniatyrer
let TR=null,TC=null;const thumbs=new Map();
window.glAtm11Thumb=function(theme){theme=+theme;if(theme===4)return null;if(thumbs.has(theme))return thumbs.get(theme);
 try{if(!TR){TC=document.createElement('canvas');TR=mk(TC);}if(!TR)return null;TR.draw(120,260,20,theme);const u=TC.toDataURL('image/jpeg',.85);thumbs.set(theme,u);return u;}catch(e){return null;}};
})();
