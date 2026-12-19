
/* CP08 forhåndsvisning i Atelier: samme feiringer som i spillet, på en egen liten kube. */
(()=>{
"use strict";
const DEG=x=>x*Math.PI/180;
function roundBox(w,h,d,seg,r){const g=new Un(w,h,d,seg*2,seg*2,seg*2),p=g.attributes.position,n=g.attributes.normal,hx=w/2-r,hy=h/2-r,hz=d/2-r,v=new P(),c=new P();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c.set(Math.max(-hx,Math.min(hx,v.x)),Math.max(-hy,Math.min(hy,v.y)),Math.max(-hz,Math.min(hz,v.z)));v.sub(c);const l=v.length()||1;v.multiplyScalar(1/l);n.setXYZ(i,v.x,v.y,v.z);p.setXYZ(i,c.x+v.x*r,c.y+v.y*r,c.z+v.z*r);}
 p.needsUpdate=n.needsUpdate=true;return g;}
const RoundedBoxGeometry=function(w,h,d,seg,r){return roundBox(w,h,d,seg,r);};
class PhysLike extends Dt{constructor(p={}){const q={...p};for(const k of ['clearcoat','clearcoatRoughness','iridescence','iridescenceIOR','iridescenceThicknessRange','transmission'])delete q[k];super(q);}}
class Shape{constructor(){this.pts=[];}moveTo(x,y){this.pts.push([x,y]);return this;}lineTo(x,y){this.pts.push([x,y]);return this;}closePath(){return this;}}
function ExtrudeGeometry(shp,o){const q=shp.pts,z=(o.depth||.02)/2+(o.bevelThickness||0),A=[],N=[];
 const tri=(a,b,c,n)=>{A.push(...a,...b,...c);for(let i=0;i<3;i++)N.push(...n);};const F=q.map(p=>[p[0],p[1],z]),B=q.map(p=>[p[0],p[1],-z]);
 for(let i=1;i<q.length-1;i++){tri(F[0],F[i],F[i+1],[0,0,1]);tri(B[0],B[i+1],B[i],[0,0,-1]);}
 for(let i=0;i<q.length;i++){const j=(i+1)%q.length,dx=q[j][0]-q[i][0],dy=q[j][1]-q[i][1],l=Math.hypot(dx,dy)||1,n=[dy/l,-dx/l,0];tri(F[i],B[i],B[j],n);tri(F[i],B[j],F[j],n);}
 const g=new Tt();g.setAttribute('position',new Bt(new Float32Array(A),3));g.setAttribute('normal',new Bt(new Float32Array(N),3));g.computeVertexNormals=()=>g;return g;}
class InstancedMesh extends Qe{constructor(src,mat,n){const g0=src.index?src.toNonIndexed():src,bp=g0.attributes.position.array,bn=g0.attributes.normal.array,nv=bp.length/3;
  const pos=new Float32Array(n*nv*3),nor=new Float32Array(n*nv*3),col=new Float32Array(n*nv*3).fill(1),g=new Tt();
  g.setAttribute('position',new Bt(pos,3));g.setAttribute('normal',new Bt(nor,3));g.setAttribute('color',new Bt(col,3));mat.vertexColors=true;super(g,mat);
  this.count=n;this._a={bp,bn,nv,pos,nor,col};const self=this;this.instanceMatrix={set needsUpdate(v){if(v){g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;}}};
  this.instanceColor={set needsUpdate(v){if(v)g.attributes.color.needsUpdate=true;}};}
 setColorAt(i,c){const {nv,col}=this._a;for(let v=0;v<nv;v++){const k=(i*nv+v)*3;col[k]=c.r;col[k+1]=c.g;col[k+2]=c.b;}this.geometry.attributes.color.needsUpdate=true;}
 setMatrixAt(i,m){const {bp,bn,nv,pos,nor}=this._a,e=m.elements,o=i*nv*3;
  for(let v=0;v<nv;v++){const x=bp[v*3],y=bp[v*3+1],z=bp[v*3+2],k=o+v*3;pos[k]=e[0]*x+e[4]*y+e[8]*z+e[12];pos[k+1]=e[1]*x+e[5]*y+e[9]*z+e[13];pos[k+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
   const a=bn[v*3],b=bn[v*3+1],d=bn[v*3+2];const nx=e[0]*a+e[4]*b+e[8]*d,ny=e[1]*a+e[5]*b+e[9]*d,nz=e[2]*a+e[6]*b+e[10]*d,l=Math.hypot(nx,ny,nz)||1;nor[k]=nx/l;nor[k+1]=ny/l;nor[k+2]=nz/l;}}}
function RoomEnvironment(){const s=new jl(),room=new Qe(new Un(12,8,12),new Xn({color:new ze(.16,.17,.2),side:1}));s.add(room);
 for(const [x,y,z,w,h,k] of [[-4.5,2,-2,2,3,9],[4.5,1,1,1.5,2.5,6],[0,3.8,0,4,1,7],[-1,1.5,5.5,3,2,4]]){const m=new Qe(new ni(w,h),new Xn({color:new ze(k,k,k),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m);}return s;}
const THREE={AdditiveBlending:2,DoubleSide:2,SRGBColorSpace:'srgb',NeutralToneMapping:p2,AmbientLight:Z2,BufferAttribute:Bt,BufferGeometry:Tt,CanvasTexture:is,CircleGeometry:Ao,Color:ze,DirectionalLight:ho,
 Euler:$n,ExtrudeGeometry,Group:jt,InstancedMesh,Matrix4:gt,Mesh:Qe,MeshBasicMaterial:Xn,MeshPhysicalMaterial:PhysLike,MeshStandardMaterial:Dt,PMREMGenerator:_l,PerspectiveCamera:Sn,PlaneGeometry:ni,Points:X2,
 Quaternion:ti,Scene:jl,ShaderMaterial:Qt,Shape,Sprite:or,SpriteMaterial:Vi,Vector2:Te,Vector3:P,WebGLRenderer:V2};
const EffectComposer=Lg,RenderPass=Dg,UnrealBloomPass=rs,OutputPass=Ng,ShaderPass=Rg;
const OLD_TO_NEW={12:0,0:4,1:5,2:2,3:1,6:3,4:6,5:7,7:8,8:9};
function glCP08Preview(cv,status,opts={}){

const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,2));
R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1;
const S=new THREE.Scene();
// background: quiet navy with a faint centre lift, like the game
const bgc=document.createElement('canvas');bgc.width=bgc.height=512;
{const g=bgc.getContext('2d'),gr=g.createRadialGradient(256,230,10,256,256,360);gr.addColorStop(0,'#1d2a3d');gr.addColorStop(1,'#0b111b');g.fillStyle=gr;g.fillRect(0,0,512,512)}
const bgt=new THREE.CanvasTexture(bgc);bgt.colorSpace=THREE.SRGBColorSpace;
const NOISE=`float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`;
const RN=13;
const bgU={res:{value:new THREE.Vector2(1,1)},ctr:{value:new THREE.Vector2(.5,.55)},time:{value:0},field:{value:0},amp:{value:0},halo:{value:0},
 pal:{value:['#3d86ff','#3fe07a','#f2b93a','#ff2d5a','#b84dff','#ff5cae'].map(c=>new THREE.Color(c))},ringR:{value:new Array(RN).fill(-1)},ringC:{value:new Array(RN).fill(0).map(()=>new THREE.Color())},mode:{value:9},beam:{value:0},flo:{value:new THREE.Vector2(.5,.3)},shd:{value:0},stars:{value:0},sp:{value:new THREE.Vector2(.5,.5)},sunI:{value:0},dawn:{value:0},cO:{value:new Array(RN).fill(0).map(()=>new THREE.Vector2())},cX:{value:new Array(RN).fill(0)},cM:{value:new Array(RN).fill(-1)},aur:{value:0}};
const bgM=new THREE.ShaderMaterial({uniforms:bgU,depthTest:false,depthWrite:false,
 vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform vec2 res,ctr;uniform float time,field,amp,halo,aur;uniform int mode;uniform float beam;uniform vec2 flo;uniform float shd,stars;uniform vec2 sp;uniform float sunI,dawn;uniform vec2 cO[${RN}];uniform float cX[${RN}],cM[${RN}];uniform vec3 pal[6];uniform float ringR[${RN}];uniform vec3 ringC[${RN}];
${NOISE}
vec2 h22(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float caus(vec2 p){p+=.35*vec2(vn(p*.7+time*.15),vn(p*.7-time*.13+5.));vec2 i=floor(p),f=fract(p);float F1=8.,F2=8.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=h22(i+g);o=.5+.42*sin(time*.6+6.2831*o);float dd=length(g+o-f);if(dd<F1){F2=F1;F1=dd;}else if(dd<F2)F2=dd;}
 float e=F2-F1;return exp(-e*e*140.)+.35*exp(-e*e*18.);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float starf(vec2 uv,float asp){vec2 g=uv*vec2(asp,1.)*70.;vec2 ip=floor(g);vec2 h=h22(ip+11.3);float pr=step(.965,h.x);vec2 o=fract(g)-.2-.6*h;float d=length(o);return pr*smoothstep(.09,0.,d)*(.55+.45*sin(time*2.5+h.y*40.))*(.4+.6*h.y);}
vec3 skyc(float h,float x){vec3 g=lin(vec3(1.,.7,.36)),ro=lin(vec3(.88,.38,.48)),vi=lin(vec3(.3,.22,.52)),nv=lin(vec3(.07,.09,.17));
 vec3 c=mix(g,ro,smoothstep(0.,.12,h));c=mix(c,vi,smoothstep(.1,.32,h));c=mix(c,nv,smoothstep(.3,.62,h));return c;}
void main(){vec2 uv=gl_FragCoord.xy/res;float asp=res.x/res.y;vec2 d=uv-ctr;d.x*=asp;float r=length(d);
 vec3 base=lin(mix(vec3(.114,.165,.24),vec3(.043,.067,.106),smoothstep(0.,.85,length((uv-vec2(.5,.56))*vec2(asp,1.)))));
 float a=(atan(d.y,d.x)/6.2832+.5)*6.;int i=int(floor(a))%6;int j=(i+1)%6;vec3 pc=mix(pal[i],pal[j],smoothstep(0.,1.,fract(a)));
 vec2 p=normalize(d+1e-5)*pow(r,.72)*6.5;vec3 cc=vec3(caus(p*1.012),caus(p),caus(p*.988));pc=mix(pc,vec3(1.,.84,.6),.45);
 float m=smoothstep(field,field-.35,r);
 vec3 rg=vec3(0.);for(int k=0;k<${RN};k++){float R=ringR[k];if(R>0.){float b=exp(-pow((r-R)/.05,2.))*(1.-smoothstep(.15,1.3,R));rg+=b*ringC[k];}}
 vec3 L;
 if(mode==0){cc*=.8;vec2 p2=normalize(d+1e-5)*pow(r,.72)*3.3+vec2(time*.03,-time*.02);float c2=caus(p2);
  float spk=pow(max(cc.g-.85,0.)*6.7,2.)*(.4+.6*sin(time*7.+h2(floor(p*2.))*50.));
  L=pc*(.06+cc*1.1)*m*amp + pc*c2*.15*m*amp*(1.-smoothstep(.0,.6,r)*.4) + vec3(1.,.95,.85)*spk*m*amp*.9 + rg*(.03+cc*.9)*.35 + pc*halo*exp(-r*2.6)*.35;}
 else if(mode==3){float hz=ctr.y-.07;float h=uv.y-hz;vec2 sd=(uv-sp)*vec2(asp,1.);float rs=length(sd);
  float reach=smoothstep(0.,1.,dawn*1.25-abs(uv.x-sp.x)*asp*.35);
  vec3 sky=skyc(max(h,0.),uv.x);
  float cl=0.;if(h>0.){float n=vn(vec2(uv.x*asp*1.6+time*.025,uv.y*26.));float n2=vn(vec2(uv.x*asp*3.4-time*.02,uv.y*55.+4.));cl=smoothstep(.55,.85,n*.7+n2*.45)*smoothstep(.45,.02,h);}
  vec3 lit=mix(lin(vec3(1.,.55,.55)),lin(vec3(1.,.8,.45)),exp(-rs*3.));
  vec3 up=sky+cl*lit*(.6+1.6*exp(-rs*2.5));
  vec3 sun=lin(vec3(1.,.86,.62))*sunI*(exp(-rs*rs*500.)*4.+exp(-rs*6.)*.8+exp(-rs*1.6)*.2);
  vec3 col;
  if(h>0.){col=up+sun;}
  else{float hh=-h;vec3 rf=skyc(hh*1.6,uv.x)*.45;float rp=vn(vec2(uv.x*asp*14.,hh*180.-time*1.2));float glit=pow(rp,6.)*exp(-pow((uv.x-sp.x)*asp*3.2/(.3+hh*2.),2.))*sunI*2.5;col=rf+lin(vec3(1.,.8,.5))*glit+lin(vec3(1.,.7,.45))*sunI*exp(-hh*14.)*exp(-pow((uv.x-sp.x)*asp*2.2,2.))*.6;}
  float edge=exp(-abs(h)*90.)*sunI*.7*exp(-abs(uv.x-sp.x)*asp*1.2);col+=lin(vec3(1.,.75,.45))*edge;
  if(h>0.){float ci=vn(vec2(uv.x*asp*.9+time*.015,uv.y*9.))*vn(vec2(uv.x*asp*4.,uv.y*30.+2.));float band=smoothstep(.18,.3,h)*smoothstep(.55,.35,h);col+=lin(vec3(1.,.6,.65))*smoothstep(.25,.6,ci)*band*.5*dawn;col+=vec3(.9,.9,1.)*starf(uv,asp)*(1.-dawn)*smoothstep(.3,.7,uv.y);}
  else{float hh=-h;float cx=(uv.x-sp.x)*asp;float colm=exp(-pow(cx*2.6,2.))*exp(-hh*3.);float rp2=.5+.5*sin(hh*260.+vn(vec2(uv.x*asp*30.,hh*40.))*6.-time*2.);
   int ci2=int(clamp((cx*2.+.5)*6.,0.,5.99));col+=pal[ci2]*colm*rp2*.35*halo;}
  L=(mix(base,col,dawn*reach))-base;L+=pc*halo*exp(-r*2.)*.12;}
 else if(mode==4){
  vec2 q=normalize(d+1e-5)*pow(r,.8)*5.6;vec2 ip=floor(q),fp=fract(q);float F1=8.,F2=8.;vec2 id=vec2(0.),cc0=vec2(0.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=.15+.7*h22(ip+g);float dd=length(g+o-fp);if(dd<F1){F2=F1;F1=dd;id=ip+g;cc0=(ip+g+o)/5.6;}else if(dd<F2)F2=dd;}
  float e=F2-F1;float hs=h22(id+3.7).x;float hs2=h22(id+9.1).y;
  float tc=.95+length(cc0)*1.5+hs*.25;float lt=clamp((field-tc)/.35,0.,1.);float pop=lt*(1.+.6*exp(-pow((field-tc-.18)*7.,2.)));
  int ci=int(floor(hs2*6.))%6;vec3 pane=pal[ci];pane=mix(pane,pane*pane,.55);
  float tex=.8+.35*vn(q*6.+id*3.)+.15*vn(q*22.);float inner=smoothstep(.0,.45,F1);
  float back=(.55+.5*exp(-length(cc0)*1.2))*(.45+.55*smoothstep(.12,.42,r));
  float lead=smoothstep(.035,.07,e);
  vec3 glass=pane*tex*(1.-.35*inner)*back*pop*amp*.62;
  float sweep=exp(-pow((d.x*.7+d.y-(-1.2+2.6*halo))*3.,2.))*.5*halo;
  vec2 bq=q*13.;vec2 bi=floor(bq);vec2 bh=h22(bi+id*7.);float bd=length(fract(bq)-.5-.3*(bh-.5));float seed=step(.82,bh.x)*(smoothstep(.07,.05,bd)-smoothstep(.05,.03,bd));
  float spec=exp(-pow((e-.048)/.007,2.))*(.5+.5*sin(atan(fp.y-.5,fp.x-.5)*2.+time*.3));
  glass*=1.+seed*1.6;
  L=(glass+glass*sweep*2.)*lead+(vec3(.05,.04,.03)+lin(vec3(.75,.62,.42))*spec*(.25+.75*sweep+.3*pop))*(1.-lead)*amp*.5;
  L+=pc*exp(-r*2.)*.08*amp;}
 else if(mode==5){vec2 p=normalize(d+1e-5)*pow(r,.72)*6.5;float c1=caus(p*1.3+vec2(0.,-time*.25));L=pc*(.03+c1*.22)*amp*smoothstep(.05,.35,r)*exp(-r*.9)+pc*halo*exp(-r*2.)*.2;}
 else if(mode==6){float hz=ctr.y-.03;float h=uv.y-hz;vec3 col=base;
  if(h>0.){vec2 g6=uv*vec2(asp,1.)*110.;vec2 h6=h22(floor(g6)+5.3);float st6=step(.95,h6.x)*smoothstep(.1,0.,length(fract(g6)-.2-.6*h6))*(.5+.5*sin(time*2.+h6.y*40.));
   float mw6=exp(-pow((uv.y-hz-.35-.25*(uv.x-.5))*5.,2.))*vn(uv*vec2(asp,1.)*5.+time*.01);
   col=base*.85+vec3(.9,.92,1.)*(starf(uv,asp)+st6*.7)*stars+lin(vec3(.3,.45,.8))*mw6*.25*stars+pc*halo*exp(-r*2.5)*.15;
   float mist=exp(-h*14.)*(.6+.4*vn(vec2(uv.x*asp*3.+time*.05,h*20.)));col+=mix(pc,lin(vec3(.25,.95,.9)),.5)*mist*amp*.22;}
  else{float dz=max(-h,.002);float z=.09/dz;float wx=(uv.x-ctr.x)*asp*z;vec2 w=vec2(wx,z-1.4);float R=length(w);
   vec3 cc3=vec3(0.);for(int k=0;k<${RN};k++){float Rk=ringR[k];if(Rk>0.){float q=(R-Rk*7.)/(.08+Rk*.18);cc3+=exp(-q*q)*(1.-smoothstep(.8,2.4,Rk))*ringC[k]*.3;}}
   float sw=0.;for(int i=0;i<4;i++){float ph=fract(time*.14+float(i)/4.);float q=(R-ph*16.)/(.12+ph*.45);sw+=exp(-q*q)*(1.-ph);}
   float foam=smoothstep(.3,.85,vn(vec2(wx*2.2,z*2.2)+vec2(time*.15,-time*.1)));
   float spark=pow(vn(vec2(wx*18.,z*18.)+time*.6),9.)*5.;
   vec3 bio=mix(pc,lin(vec3(.25,.95,.9)),.45);float fade=smoothstep(0.,.03,dz)*exp(-dz*.9);
   float bp=fract(log(z)*3.2+time*.4+vn(vec2(wx*.5,log(z)*2.))*.7);float crest=exp(-pow((bp-.55)*6.,2.))*smoothstep(.3,.75,vn(vec2(wx*2.2/max(z,.3),log(z)*5.)+vec2(time*.08,0.)))*(.6+.8*vn(vec2(wx*9./max(z,.3),bp*4.)))*3.;
   float near=smoothstep(.0,.18,dz);
   col=base*(.25+.4*smoothstep(.0,.25,dz))+(cc3*(.4+foam*1.4)+bio*sw*amp*(.15+foam*1.2)+bio*crest*amp*(.25+.9*near)+bio*spark*amp*(.2+sw+crest*1.5)+bio*foam*foam*amp*.1)*fade;
   float cx=(uv.x-ctr.x)*asp;col+=pc*exp(-cx*cx*28.)*exp(-dz*5.)*halo*.45*(.6+.4*sin(dz*320.-time*3.));
   col+=bio*exp(-dz*60.)*amp*.4;float sk=pow(vn(vec2(wx*40./max(z,.3),log(z)*30.)+time*.9),14.)*8.*crest;col+=vec3(.85,1.,.95)*sk*amp*fade;}
  L=col-base;}
 else if(mode==7){float fog=.35+.65*vn(d*2.6+vec2(time*.1,0.))*(.5+vn(d*1.1-vec2(0.,time*.04)+4.));
  vec3 bc=mix(lin(vec3(1.,.9,.72)),pc,.3);vec3 acc=lin(vec3(.2,.25,.33))*fog*amp*.55;float flash=0.;
  for(int i=0;i<2;i++){float ph=beam+float(i)*3.14159;float sx=sin(ph),tw=cos(ph);vec2 sd=normalize(vec2(sx,-tw*.5+.06));
   float along=dot(d,sd),perp=dot(d,vec2(-sd.y,sd.x));float fore=length(vec2(sx,tw*.5));
   float spread=.018+(.1+.12*(1.-fore))*max(along,0.);float cone=exp(-pow(perp/spread,2.))*smoothstep(-.02,.09,along);
   float core=exp(-pow(perp/(spread*.3),2.))*smoothstep(-.02,.05,along);float streak=.6+.4*vn(vec2(along*4.-time*.6,perp*30.));
   float bright=(.3+.7*fore)*(tw>0.?1.:.5);acc+=bc*(cone*(.35+.65*fog)*streak+core*.6)*exp(-max(along,0.)*(.35+.5*(1.-fore)))*bright*amp*2.4;flash+=pow(max(tw,0.),40.);}
  acc+=bc*flash*exp(-r*2.6)*amp*.3;
  float th7=atan(d.y,d.x),bs=atan(-cos(beam)*.5+.06,sin(beam));acc+=bc*exp(-pow((r-.16)*40.,2.))*(.35+.65*pow(.5+.5*cos(th7-bs),6.))*amp*.45;
  float hz=ctr.y-.05;if(uv.y<hz){float dz=hz-uv.y;acc*=.6;acc+=bc*flash*exp(-pow((uv.x-ctr.x)*asp*3.,2.))*exp(-dz*4.)*amp*.4;
   float sdir=sin(beam)>0.?1.:-1.;sdir*=cos(beam)>0.?1.:.4;float lane=exp(-pow((uv.y-hz+dz)*0.,2.))*smoothstep(0.,.1,(uv.x-ctr.x)*asp*sdir)*exp(-dz*6.);
   float gl7=pow(vn(vec2(uv.x*asp*30.,dz*220.-time*1.5)),7.)*4.;acc+=bc*gl7*lane*(.3+.7*abs(sin(beam)))*amp*.8;}
  L=acc+pc*halo*exp(-r*3.)*.35;}
 else if(mode==8){float th=atan(d.y,d.x);vec2 dir=vec2(cos(th),sin(th));vec2 c2=vec2(ctr.x*asp,ctr.y);
  float tx=dir.x>0.?(asp-c2.x)/dir.x:-c2.x/dir.x;float ty=dir.y>0.?(1.-c2.y)/dir.y:-c2.y/dir.y;float db=min(abs(tx),abs(ty));
  vec3 acc=vec3(0.);float cov=0.;
  for(int l=0;l<3;l++){float n=l==0?22.:l==1?37.:58.;float s=(th/6.2832+.5)*n+float(l)*.37;float id=floor(s);float fr=fract(s)-.5;
   float hs=h2(vec2(id,float(l)*7.1));float len=field*(.14+.46*hs)*db*(l==2?.6:1.);float st=db*1.04-len;float u=(r-st)/max(len,1e-3);
   float wid=.46*(.45+.55*hs)*clamp(u,0.,1.);float inside=step(0.,u)*step(abs(fr),wid)*(1.-cov);
   float facet=fr>0.?1.:.5;float edgeH=exp(-pow((wid-abs(fr))*40.,2.))*step(0.,u);
   vec3 ice=mix(lin(vec3(.72,.88,1.)),pal[int(mod(id,6.))],.35);
   vec3 rb=.55+.45*cos(6.2832*(fr*2.5+u*.6+vec3(0.,.33,.67)));float tip=exp(-pow(u*18.,2.))*(.5+.5*sin(time*6.+hs*40.));
   float band=.5+.5*sin(u*40.+hs*20.-time*.8);
   acc+=(ice*(.1+.45*(1.-u)*amp)*facet*(.85+.3*band)+mix(lin(vec3(.95,.98,1.)),rb,.55)*edgeH*.7*amp+ice*exp(-max(u,0.)*7.)*amp*1.1+vec3(1.)*tip*amp*1.2)*inside;cov=max(cov,inside);}
  float eg=min(min(uv.x,1.-uv.x)*asp,min(uv.y,1.-uv.y));float fn=vn(uv*vec2(asp,1.)*26.)*.6+vn(uv*vec2(asp,1.)*70.)*.4;float frost=(pow(1.-abs(fn*2.-1.),10.)*1.4+fn*.15)*smoothstep(.34,0.,eg)*field*.35+starf(uv,asp)*field*.6;
  L=acc*(1.-0.)+lin(vec3(.6,.75,.9))*frost*(1.-cov)+pc*halo*exp(-r*2.5)*.3;}
 else if(mode==9){vec2 g=uv*vec2(asp,1.)*120.;vec2 ip=floor(g);vec2 hh=h22(ip+3.1);float st=step(.93,hh.x)*smoothstep(.12,0.,length(fract(g)-.2-.6*hh))*(.5+.5*sin(time*3.+hh.y*50.));
  float mw=exp(-pow((uv.y-.58-.3*(uv.x-.5))*4.5,2.));float neb=vn(uv*vec2(asp,1.)*4.+time*.02)*vn(uv*vec2(asp,1.)*9.-time*.01);
  vec2 nq=uv*vec2(asp,1.);float neb2=vn(nq*2.5-time*.015)*vn(nq*6.+3.);
  L=vec3(.9,.92,1.)*(st*.8+starf(uv,asp))*stars+mix(pc,lin(vec3(.35,.45,.9)),.5)*mw*neb*.8*stars+mix(pal[4],pal[1],uv.x)*pow(neb2,2.)*.35*stars;
  for(int i=0;i<2;i++){float T=time*.55+float(i)*.5;float id=floor(T);float f=fract(T);vec2 h0=h22(vec2(id,float(i)*9.));if(f<.35){vec2 a0=vec2(h0.x*asp,.65+h0.y*.3);vec2 dirm=normalize(vec2(-.8+h0.y*.4,-.45));vec2 hd=a0+dirm*f*1.6;vec2 pa=nq-hd;float along=dot(pa,-dirm);float perp=length(pa+dirm*along);L+=vec3(1.,.95,.9)*exp(-perp*perp*60000.)*smoothstep(.25,0.,along)*step(0.,along)*sin(f/.35*3.14159)*stars*.9;}}
  for(int k=0;k<${RN};k++){float mv=cM[k];if(mv<0.)continue;vec2 s0=ctr+(cO[k]-ctr)*vec2(2.6,2.2);vec2 dv=(uv-s0)*vec2(asp,1.);float dd=length(dv);float fl=clamp(mv,0.,1.);
   float sk=exp(-dd*dd*12000.)*3.+exp(-dd*dd*700.)*.7+exp(-dd*35.)*.25*(1.+2.5*exp(-mv*3.))+(exp(-abs(dv.x)*500.)*exp(-abs(dv.y)*22.)+exp(-abs(dv.y)*500.)*exp(-abs(dv.x)*22.))*.5*(.7+.3*sin(time*3.+float(k)));L+=ringC[k]/1.3*sk*fl*amp;
   if(k<${RN}-1){float m2=cM[k+1];if(m2>=0.){vec2 s1=ctr+(cO[k+1]-ctr)*vec2(2.6,2.2);vec2 a=s0*vec2(asp,1.),b=s1*vec2(asp,1.),pp=uv*vec2(asp,1.);vec2 bb=a+(b-a)*clamp(m2*1.6,0.,1.);vec2 pa=pp-a,ba=bb-a;float hseg=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.);float ds=length(pa-ba*hseg);float pu=exp(-pow((hseg-fract(time*.45-float(k)*.17))*14.,2.));L+=mix(ringC[k],ringC[k+1],hseg)/1.3*(exp(-ds*ds*400000.)*(.45+1.4*pu)+exp(-ds*ds*8000.)*(.05+.25*pu))*amp;}}}
  L+=pc*halo*exp(-r*2.5)*.2;}
 else if(mode==2||mode==5){L=pc*halo*exp(-r*2.)*.35+vec3(.07,.045,.02)*aur*(1.-uv.y*.6)+vec3(.95,.9,.8)*starf(uv,asp)*stars*smoothstep(.2,.7,uv.y)+lin(vec3(.35,.2,.3))*aur*.25*exp(-uv.y*3.);}
 else{L=vec3(0.);
  for(int k=0;k<${RN};k++){float mv=cM[k];if(mv<0.)continue;float e=1.-pow(1.-clamp(mv,0.,1.),3.);float fk=float(k);
   float hw=mix(.008,.2+.1*fract(fk*.37),e);
   float xc=mix(cO[k].x,cX[k],e);float dx=(uv.x-xc)*asp;
   float yb=mix(cO[k].y+.02,.46+.3*fract(fk*.61),e)+e*(.05*sin(uv.x*asp*5.+time*.6+fk*1.3)+.022*sin(uv.x*asp*13.-time*.9+fk));
   float hp=smoothstep(hw*asp,hw*asp*.35,abs(dx));
   float dy=uv.y-yb;float len=.05+.32*e;
   float vert=smoothstep(-.012,.015,dy)*exp(-max(dy,0.)/len);
   float fold=.5+.5*sin(uv.x*asp*22.+sin(uv.x*asp*6.+time*.5+fk)*2.+fk);
   float rays=.5+.5*vn(vec2(uv.x*asp*90.+time*.35,fk*3.1+time*.12));
   vec3 cc2=ringC[k]/1.3;vec3 col=mix(cc2,mix(cc2,vec3(1.,.96,.88),.5),exp(-max(dy,0.)*30.));
   L+=col*hp*vert*rays*(.55+.45*fold)*(1.6-.7*e);}
  L*=aur;L+=pc*halo*exp(-r*2.6)*.25;
  L+=vec3(.9,.92,1.)*starf(uv,asp)*stars*smoothstep(.3,.6,uv.y);
  float xm=uv.x*asp;float ym=.17+.08*vn(vec2(xm*2.2,1.3))+.035*vn(vec2(xm*7.,4.1))+.012*vn(vec2(xm*22.,7.));
  float rim=exp(-pow((uv.y-ym)*140.,2.))*(.5+.5*vn(vec2(xm*12.,2.)));vec3 ac=mix(pal[1],pal[4],uv.x)*.8;
  if(uv.y<ym){float sn=smoothstep(ym-.05,ym,uv.y);L=L*.15-base*.55+ac*aur*(.04+.12*sn*vn(vec2(xm*40.,uv.y*60.)));}
  L+=ac*rim*aur*.3;
  float sky=smoothstep(.1,1.,uv.y);L+=mix(vec3(.02,.05,.06),vec3(.03,.02,.07),uv.x)*sky*aur*.8;}
 float ef=length((uv-flo)*vec2(asp,3.4));float pool=exp(-ef*ef*4.);float con=exp(-ef*ef*10.);
 gl_FragColor=vec4(base*(1.-.6*con*shd)+L*(1.-.5*con*shd)+pc*pool*shd*min(halo,.6)*.18,1.);}`});
const bgQ=new THREE.Mesh(new THREE.PlaneGeometry(2,2),bgM);bgQ.frustumCulled=false;bgQ.renderOrder=-10;S.add(bgQ);
const pm=new THREE.PMREMGenerator(R);S.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
const cam=new THREE.PerspectiveCamera(32,1,.1,100);
S.add(new THREE.AmbientLight(0xbfd0ff,.25));
const key=new THREE.DirectionalLight(0xffffff,1.6);key.position.set(-4,8,10);S.add(key);

// board: 6 faces of 5x5. B blue G green Y yellow R red P purple K pink
const COL={B:'#1a64c8',G:'#34c75a',Y:'#c99a24',R:'#c3123a',P:'#9a2fc0',K:'#cf3f8e'};
const F={
 front:['BBBGB','BBBGB','BBYBB','BBBBP','BRBBP'],
 right:['GGYYB','GYYYB','YYYPP','YYYPP','YYRYY'],
 top:  ['RRRGG','RKKYG','RKYYY','KKYYB','BBYYB'],
 back: ['PPBBB','PBBGG','PBBBG','YYBBR','YYBRR'],
 left: ['KKBBB','KBBBB','BBGGB','BBBGY','RBBYY'],
 bottom:['BBYYB','BRRYB','BRPPB','GGPPB','GBBBB']};
// lights in placement order: [face,row,col]; last one is the tile the player taps
const LIGHTS=[['top',0,0],['right',0,0],['back',2,0],['left',0,1],['bottom',2,2],['front',2,2],['right',2,4],['top',2,2],['back',4,4],['front',1,3],['left',3,4],['front',3,4],['front',4,1]];
const N=5,T=.92,H=2.5;
const faces={front:[[1,0,0],[0,-1,0],[0,0,1]],back:[[-1,0,0],[0,-1,0],[0,0,-1]],right:[[0,0,-1],[0,-1,0],[1,0,0]],left:[[0,0,1],[0,-1,0],[-1,0,0]],top:[[1,0,0],[0,0,1],[0,1,0]],bottom:[[1,0,0],[0,0,-1],[0,-1,0]]};
const cube=new THREE.Group();S.add(cube);if(opts.hideCube)cube.visible=false;
const coreM=new THREE.MeshStandardMaterial({color:0x7a5a1e,metalness:.75,roughness:.38,emissive:0xffb04a,emissiveIntensity:0});
cube.add(new THREE.Mesh(new RoundedBoxGeometry(5.02,5.02,5.02,3,.12),coreM));
const tg=new RoundedBoxGeometry(T,T,.34,4,.11),dg=new THREE.CircleGeometry(.075,20);
const tiles=[],byKey={},white=new THREE.Color(1,1,1);
for(const [fn,[u,v,n]] of Object.entries(faces)){
 const U=new THREE.Vector3(...u),V=new THREE.Vector3(...v),Nn=new THREE.Vector3(...n);
 const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(U,V.clone().negate(),Nn));
 for(let r=0;r<N;r++)for(let c=0;c<N;c++){
  const ch=F[fn][r][c],col=new THREE.Color(COL[ch]);
  const m=new THREE.MeshPhysicalMaterial({color:col,roughness:.26,metalness:0,clearcoat:1,clearcoatRoughness:.12,emissive:col.clone(),emissiveIntensity:0,envMapIntensity:.7});
  const me=new THREE.Mesh(tg,m);
  const base=Nn.clone().multiplyScalar(H+.02).addScaledVector(U,(c-2)).addScaledVector(V,(r-2));
  me.position.copy(base);me.quaternion.copy(q);cube.add(me);
  const t={fn,r,c,ch,m,me,base,n:Nn,isL:false,order:-1,lv:0};
  tiles.push(t);byKey[fn+r+c]=t;
 }
}
const gc=document.createElement('canvas');gc.width=gc.height=128;{const g=gc.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128)}
const gtx=new THREE.CanvasTexture(gc);
LIGHTS.forEach(([f,r,c],i)=>{const t=byKey[f+r+c];t.isL=true;t.order=i;t.m.emissive=new THREE.Color(COL[t.ch]).lerp(white,.08);
 const dm=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});const d=new THREE.Mesh(dg,dm);d.position.z=.175;t.me.add(d);t.dot=d;t.dm=dm;
 const sm=new THREE.SpriteMaterial({map:gtx,color:new THREE.Color(COL[t.ch]).lerp(white,.25),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0});const sp=new THREE.Sprite(sm);sp.position.z=.3;t.me.add(sp);t.sp=sp;t.sm=sm});
for(const t of tiles)if(!t.sp){const sm=new THREE.SpriteMaterial({map:gtx,color:new THREE.Color(COL[t.ch]),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0});const sp=new THREE.Sprite(sm);sp.position.z=.25;t.me.add(sp);t.sp=sp;t.sm=sm}
const target=tiles.find(t=>t.order===LIGHTS.length-1);

// timing (ms)
const IGN0=220,IGNSTEP=72,SPREAD=70,FILL0=1250,PEAK0=2250,PEAK=2850,SHEET=3100,END=3700;
const lit=tiles.filter(t=>t.isL);
// region spread delay: BFS inside the same colour region on the same face, from the region's lights
for(const t of tiles){t.rd=Infinity;t.gd=Infinity}
for(const L of lit){
 const ti=IGN0+L.order*IGNSTEP;const seen=new Set([L]);let fr=[L],d=0;
 while(fr.length){const nx=[];for(const t of fr){const at=ti+120+d*SPREAD;if(t!==L&&at<t.rd)t.rd=at;
  for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){const o=byKey[t.fn+(t.r+dr)+(t.c+dc)];if(o&&!seen.has(o)&&o.ch===L.ch){seen.add(o);nx.push(o)}}}
  fr=nx;d++}
}
const wp=new THREE.Vector3(),wq=new THREE.Vector3();let mode=9;
for(const t of tiles){let m=Infinity;for(const L of lit)m=Math.min(m,t.base.distanceTo(L.base));t.gd=FILL0+m*95;t.dist=m}

const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const eo=x=>1-(1-x)**3;
let bloom;
const comp=new EffectComposer(R);comp.addPass(new RenderPass(S,cam));
const shaft=new ShaderPass({uniforms:{tDiffuse:{value:null},ctr:{value:new THREE.Vector2(.5,.55)},str:{value:0},thr:{value:.95},rad:{value:9}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 ctr;uniform float str,thr,rad;varying vec2 vUv;
 void main(){vec3 b=texture2D(tDiffuse,vUv).rgb;if(str<.001){gl_FragColor=vec4(b,1.);return;}
 vec2 dir=(vUv-ctr)*(.96/48.);vec2 s=vUv-dir*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);float w=1.;vec3 acc=vec3(0.);
 for(int i=0;i<48;i++){s-=dir;vec3 c=texture2D(tDiffuse,s).rgb;float l=dot(c,vec3(.3,.59,.11));acc+=c*smoothstep(thr,thr+.8,l)*w*smoothstep(rad,rad*.6,length((s-ctr)*vec2(.6,1.)));w*=.972;}
 gl_FragColor=vec4(b+acc*str/48.,1.);}`});
comp.addPass(shaft);
bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.1,.32,.72);comp.addPass(bloom);comp.addPass(new OutputPass());

let yaw=-.42,pitch=.36,baseYaw=yaw;
// ---- Lanterner: små glasslanterner som løsner fra lysene og fyller rommet
const rnd=(()=>{let a=1234567;return()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296}})();
const LN=[];
lit.forEach(L=>{for(let j=0;j<4;j++)LN.push({src:L,ts:IGN0+L.order*IGNSTEP+160+j*110,col:new THREE.Color(COL[L.ch]),vy:.9+rnd()*.6,ph:rnd()*6.28,sw:.25+rnd()*.3,spin:(rnd()-.5)*.5,sz:.85+rnd()*.35,out:1.2+rnd()*1.4,ox:(rnd()-.5)*.8,oy:(rnd()-.5)*.8})});
const litCols=lit.map(L=>COL[L.ch]);
for(let i=0;i<150;i++){const z=-16+rnd()*22,dist=21.5-z,hh=dist*Math.tan(DEG(17)),hw=hh*.85;
 const x=(rnd()*2-1)*hw*1.05,y=-hh*1.05+rnd()*hh*1.7;const rr=Math.hypot(x/hw,y/hh);
 LN.push({src:null,p0:new THREE.Vector3(x,y,z),hh,ts:1050+rr*1250+rnd()*300,col:new THREE.Color(litCols[i%litCols.length]),vy:.45+rnd()*.5,ph:rnd()*6.28,sw:.2+rnd()*.35,spin:(rnd()-.5)*.5,sz:.75+rnd()*.5,bok:z>1.5,far:z<-9})}
const lnBody=new THREE.InstancedMesh(new RoundedBoxGeometry(.34,.34,.34,2,.07),new THREE.MeshBasicMaterial({color:new THREE.Color(.75,.75,.75),transparent:true,opacity:.85}),LN.length);
lnBody.frustumCulled=false;LN.forEach((l,i)=>lnBody.setColorAt(i,l.col.clone().lerp(white,.12)));S.add(lnBody);
const lg=new THREE.BufferGeometry();const lpos=new Float32Array(LN.length*3),lcol=new Float32Array(LN.length*3),lsz=new Float32Array(LN.length),la=new Float32Array(LN.length);
LN.forEach((l,i)=>{const c=l.col.clone().lerp(new THREE.Color(1,.85,.6),.3);lcol.set([c.r,c.g,c.b],i*3)});
lg.setAttribute('position',new THREE.BufferAttribute(lpos,3));lg.setAttribute('aCol',new THREE.BufferAttribute(lcol,3));lg.setAttribute('aSize',new THREE.BufferAttribute(lsz,1));lg.setAttribute('aA',new THREE.BufferAttribute(la,1));
const lgU={ph:{value:800}};
const lnGlow=new THREE.Points(lg,new THREE.ShaderMaterial({uniforms:lgU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:'attribute vec3 aCol;attribute float aSize,aA;uniform float ph;varying vec3 vC;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aSize*ph/-mv.z;gl_Position=projectionMatrix*mv;vC=aCol;vA=aA;}',
 fragmentShader:'varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*4.)*.75*vA;float core=exp(-d*d*60.)*vA;if(a+core<.003)discard;gl_FragColor=vec4(vC*a+vec3(1.,.93,.78)*core*1.4,a);}'}));
lnGlow.frustumCulled=false;S.add(lnGlow);
const turnAt=t=>t<0?0:.22*eo(cl(t/END))+(t>END?(t-END)*.00004:0);
const eul=new THREE.Euler(),lm=new THREE.Matrix4(),lq=new THREE.Quaternion(),lp=new THREE.Vector3(),ls=new THREE.Vector3(),ln=new THREE.Vector3();
// ---- Glassregn: tynne glasskår som faller sakte og fanger lyset fra lanternen
const GS=[];
const mk=(src,ts,sp)=>{const o=new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(.6);
 return {src,ts,sp,jit:o,up:2.5+rnd()*5,k:1.5+rnd()*.8,vf:.55+rnd()*.6,wind:(rnd()-.5)*.5,ph:rnd()*6.28,rx:(rnd()-.5)*5,ry:(rnd()-.5)*6,sz:.6+rnd()*.75,sx:.35+rnd()*.7,sy:.9+rnd()*1.3,col:new THREE.Color(COL[src.ch])}};
lit.forEach(L=>{for(let j=0;j<6;j++)GS.push(mk(L,IGN0+L.order*IGNSTEP+60+j*30,5+rnd()*5))});
for(let i=0;i<260;i++){const T=tiles[(rnd()*tiles.length)|0];GS.push(mk(T,1150+rnd()*220,7+rnd()*11))}
const shp=new THREE.Shape();shp.moveTo(-.22,-.16);shp.lineTo(.26,-.1);shp.lineTo(.06,.12);shp.lineTo(-.02,.32);shp.closePath();
const sg=new THREE.ExtrudeGeometry(shp,{depth:.025,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:1,steps:1});sg.center();sg.computeVertexNormals();
const gsMesh=new THREE.InstancedMesh(sg,new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.03,metalness:.65,envMapIntensity:3.6,side:THREE.DoubleSide,transparent:true,opacity:.72,clearcoat:1,iridescence:1,iridescenceIOR:1.4,iridescenceThicknessRange:[200,600]}),GS.length);
gsMesh.frustumCulled=false;GS.forEach((g,i)=>gsMesh.setColorAt(i,g.col.clone().lerp(white,.5)));S.add(gsMesh);
const gg=new THREE.BufferGeometry();const gpos=new Float32Array(GS.length*3),gcol=new Float32Array(GS.length*3),gsz=new Float32Array(GS.length),ga=new Float32Array(GS.length);
GS.forEach((g,i)=>{const c=g.col.clone().lerp(white,.45);gcol.set([c.r,c.g,c.b],i*3);gsz[i]=.9*g.sz});
gg.setAttribute('position',new THREE.BufferAttribute(gpos,3));gg.setAttribute('aCol',new THREE.BufferAttribute(gcol,3));gg.setAttribute('aSize',new THREE.BufferAttribute(gsz,1));gg.setAttribute('aA',new THREE.BufferAttribute(ga,1));
const glM=lnGlow.material.clone();glM.fragmentShader=glM.fragmentShader.replace('*core*1.4','*core*.55').replace('*.75*vA','*.5*vA');
const gsGlint=new THREE.Points(gg,glM);gsGlint.frustumCulled=false;S.add(gsGlint);
const gn=new THREE.Vector3(),gv=new THREE.Vector3(),gl2=new THREE.Vector3(),gh=new THREE.Vector3();
const DN=340,dpos=new Float32Array(DN*3),dcol=new Float32Array(DN*3),dsz=new Float32Array(DN),da=new Float32Array(DN),DD=[];
for(let i=0;i<DN;i++){const a=rnd()*6.283,rr=3.2+rnd()*9,z=-6+rnd()*12;DD.push({x:Math.cos(a)*rr,y:Math.sin(a)*rr*.8,z,ph:rnd()*6.28,v:.1+rnd()*.25});const c=new THREE.Color(litCols[i%litCols.length]).lerp(new THREE.Color(1,.9,.7),.6);dcol.set([c.r,c.g,c.b],i*3);dsz[i]=.18+rnd()*.2}
const dg2=new THREE.BufferGeometry();dg2.setAttribute('position',new THREE.BufferAttribute(dpos,3));dg2.setAttribute('aCol',new THREE.BufferAttribute(dcol,3));dg2.setAttribute('aSize',new THREE.BufferAttribute(dsz,1));dg2.setAttribute('aA',new THREE.BufferAttribute(da,1));
const dust=new THREE.Points(dg2,glM);dust.frustumCulled=false;S.add(dust);
function rainDust(t){const k=ss(900,2400,t)*(1-.4*ss(PEAK,END+300,t));
 DD.forEach((d,i)=>{const tt=t/1000;const x=d.x+Math.sin(tt*d.v*3+d.ph)*.5,y=d.y-((tt*d.v)%3)+Math.cos(tt*.7+d.ph)*.3;dpos.set([x,y,d.z],i*3);const rr=Math.hypot(x,y);da[i]=k*(.35+.65*Math.max(0,Math.sin(tt*2.2+d.ph*3)))*Math.exp(-rr*.12)*.9});
 dg2.attributes.position.needsUpdate=dg2.attributes.aA.needsUpdate=true}
function rain(t,on){dust.visible=on&&mode!==3;if(dust.visible)rainDust(t);const vis=on&&mode===5;gsMesh.visible=gsGlint.visible=vis;if(!vis)return;
 GS.forEach((g,i)=>{const dt=(t-g.ts)/1000;let a=0;
  if(dt>0){
   eul.set(pitch,yaw+turnAt(g.ts),0,'XYZ');lp.copy(g.src.base).addScaledVector(g.src.n,.3).applyEuler(eul);ln.copy(g.src.n).applyEuler(eul);
   gv.copy(lp).normalize().add(ln).normalize().add(g.jit).normalize();gv.z*=.55;
   const v0x=gv.x*g.sp,v0y=gv.y*g.sp+g.up,v0z=gv.z*g.sp,vtx=g.wind,vty=-g.vf,e1=(1-Math.exp(-g.k*dt))/g.k;
   lp.x+=vtx*dt+(v0x-vtx)*e1+Math.sin(dt*.9+g.ph)*.3*cl(dt-1);lp.y+=vty*dt+(v0y-vty)*e1;lp.z+=(v0z)*e1;lp.z=Math.min(lp.z,11);
   {const dist=22-lp.z,hh=dist*Math.tan(DEG(17))*1.12;if(lp.y<-hh){const rg=2*hh;lp.y=hh-((-hh-lp.y)%rg)}}
   a=ss(0,.08,dt)*(1-.25*ss(PEAK,END+300,t));
  }
  lq.setFromEuler(eul.set(g.ph+dt*g.rx,g.ph*1.7+dt*g.ry,g.ph*.5));{const k=Math.max(a*g.sz,1e-4);ls.set(k*g.sx,k*g.sy,k)}lm.compose(lp,lq,ls);gsMesh.setMatrixAt(i,lm);
  gn.set(0,0,1).applyQuaternion(lq);gv.copy(cam.position).sub(lp).normalize();gl2.set(0,0,0).sub(lp).normalize();gh.copy(gv).add(gl2).normalize();
  const sp=Math.abs(gn.dot(gh))**70;gpos.set([lp.x,lp.y,lp.z],i*3);ga[i]=a*(.05+1.1*Math.min(sp,.9))*(lp.z<-8?.6:1)+(lp.z>3?a*.2:0);gsz[i]=(lp.z>3?3:.9)*g.sz;
 });
 gsMesh.instanceMatrix.needsUpdate=true;gg.attributes.position.needsUpdate=gg.attributes.aA.needsUpdate=gg.attributes.aSize.needsUpdate=true;
}
function lanterns(t,on){rain(t,on);
 const vis=on&&mode===2;lnBody.visible=lnGlow.visible=vis;if(!vis)return;
 LN.forEach((l,i)=>{const dt=(t-l.ts)/1000;let a=0;
  if(dt>0){
   if(l.src){eul.set(pitch,yaw+turnAt(l.ts),0,'XYZ');lp.copy(l.src.base).addScaledVector(l.src.n,.3).applyEuler(eul);ln.copy(l.src.n).applyEuler(eul);
    const o=eo(cl(dt/1.1));lp.addScaledVector(ln,l.out*o);lp.x+=l.ox*o;lp.y+=l.oy*o+l.vy*dt*dt*.35+.25*dt;}
   else{lp.copy(l.p0);let y=l.p0.y+l.vy*dt+.06*dt*dt;const top=l.hh*1.15,bot=-l.hh*1.15;y=bot+(((y-bot)%(top-bot))+(top-bot))%(top-bot);lp.y=y}
   lp.x+=Math.sin(dt*1.3+l.ph)*l.sw*cl(dt);lp.z+=Math.cos(dt*1.1+l.ph)*l.sw*.5*cl(dt);
   a=ss(0,.45,dt)*(1-.3*ss(PEAK,END+300,t));
  }
  const sc=l.bok?0:a*l.sz*(l.far?.8:1);lq.setFromEuler(eul.set(.15*Math.sin(l.ph+dt*.8),l.ph*2+dt*l.spin,.12*Math.cos(l.ph+dt*.7)));ls.setScalar(Math.max(sc,1e-4));lm.compose(lp,lq,ls);lnBody.setMatrixAt(i,lm);
  lpos.set([lp.x,lp.y,lp.z],i*3);lsz[i]=(l.bok?4.2:1.7)*l.sz;la[i]=a*(l.bok?.3:l.far?.55:1)*(.8+.12*Math.sin(t/300+l.ph)+.08*Math.sin(t/83+l.ph*3.));
 });
 lnBody.instanceMatrix.needsUpdate=true;lg.attributes.position.needsUpdate=lg.attributes.aSize.needsUpdate=lg.attributes.aA.needsUpdate=true;
}
function frame(t,idle,now){
 // t = ms since final tap (or -1 idle)
 const on=t>=0;
 const P=on?ss(PEAK0,PEAK,t)*(1-.62*ss(PEAK,END,t)):0;          // peak swell
 const G=on?1-.34*ss(PEAK,END+300,t):0;                       // settle to afterglow
 const br=on&&t>END?1+.04*Math.sin((t-END)/520):1;            // slow breathing afterglow
 const ant=on?Math.sin(Math.PI*cl(t/220)):0;                  // short inhale before ignition
 // slow turn + camera pull back
 const turn=on?.22*eo(cl(t/END))+(t>END?(t-END)*.00004:0):0;
 cube.rotation.set(pitch,yaw+turn,0,'XYZ');
 cube.scale.setScalar(1-.015*ant);
 const back=on?1+.07*eo(cl((t-300)/3200)):1;
 cam.position.set(0,.4,19*back);cam.lookAt(0,-.2,0);
 cube.updateMatrixWorld();const cq=cube.quaternion,nv=new THREE.Vector3(),dv=new THREE.Vector3();
 for(const x of tiles){
  let e=0,pop=0;
  if(x.isL){
   const ti=IGN0+x.order*IGNSTEP,a=t-ti;
   if(on&&a>=0){e=a<110?3.3*eo(a/110):3.3-1.0*ss(110,620,a);pop=Math.sin(Math.PI*cl(a/300))*.08}
   {const g=on&&a>=0?(a<160?eo(a/160)*1.0:1-.45*ss(160,900,a)):0;nv.copy(x.n).applyQuaternion(cq);x.me.getWorldPosition(dv);const fc=ss(.08,.4,nv.dot(dv.subVectors(cam.position,dv).normalize()));x.sm.opacity=fc*g*.8*(on?(1+.3*P)*G*br:1);x.sp.scale.setScalar(.6+1.2*g)}
   if(x===target){x.dot.visible=on;if(!on)e=.12+.12*Math.sin(now/260);if(on&&t<120)e=Math.max(e,1.2*(1-t/120))}
   x.dm.color.setScalar(on&&a>=0?1+1.4*cl(1-ss(0,900,a)*.6):.95);
  }else if(on){
   const rg=x.rd<Infinity?1.5*ss(x.rd,x.rd+300,t):0;
   const gl=.8*ss(x.gd,x.gd+450,t);
   e=Math.max(rg,gl);
   nv.copy(x.n).applyQuaternion(cq);x.me.getWorldPosition(dv);const fc=ss(.08,.4,nv.dot(dv.subVectors(cam.position,dv).normalize()));
   x.sm.opacity=fc*cl(e/1.5)*.3*G*br;x.sp.scale.setScalar(.8+.5*cl(e))
  }
  const sh=on?1+.38*Math.sin(t/1000*4.2-x.dist*1.5)*ss(1500,2300,t):1;
  e*= (on?(1+(x.isL?.3:.12)*P)*G*br*sh:1);
  x.m.emissiveIntensity=e;
  x.me.position.copy(x.base).addScaledVector(x.n,pop);
 }
 coreM.emissiveIntensity=on?(1.6*ss(FILL0,PEAK,t)*G*br+.8*P)*(1+.15*Math.sin(t/1000*3.1)):0;
 bloom.strength=on?.12+.24*ss(FILL0,PEAK0,t)+.22*P:.08;
 R.toneMappingExposure=1-.07*ant+.03*P;
 {const v=new THREE.Vector3(0,0,0).project(cam);const cx=(v.x+1)/2,cy=(v.y+1)/2;bgU.ctr.value.set(cx,cy);shaft.uniforms.ctr.value.set(cx,cy);
  const Pf=on?ss(2000,2850,t)*(1-.62*ss(2850,4000,t)):0;
  {const fv=new THREE.Vector3(0,-3.7,0).project(cam);bgU.flo.value.set((fv.x+1)/2,(fv.y+1)/2);}
  bgU.shd.value=(mode===1||mode===3||mode===6||mode===7||mode===9)?0:1;bgU.stars.value=on?ss(300,1500,t)*(1-.4*Pf):0;
  bgU.time.value=(on?t:0)/1000+(now||0)*0;bgU.field.value=on?1.6*eo(ss(1250,2750,t)):0;
  bgU.amp.value=on?(.2*ss(1250,1900,t)+.26*Pf+.1*ss(1900,2800,t))*br:0;bgU.halo.value=on?.3*ss(300,1600,t)*G+.4*Pf:0;
  for(let k=0;k<RN;k++){const L=lit[k];const a=t-(IGN0+L.order*IGNSTEP);bgU.ringR.value[k]=on&&a>0&&(mode===0||mode===6)?a/1000*1.05:-1;bgU.ringC.value[k].set(COL[L.ch]).multiplyScalar(1.3)}
  shaft.uniforms.str.value=on?(.3*ss(500,1800,t)+.7*Pf)*br:0;shaft.uniforms.thr.value=.95;shaft.uniforms.rad.value=9;
  if(mode===3){bgU.amp.value=0;for(let k=0;k<RN;k++)bgU.cM.value[k]=-1;
   const rise=eo(ss(500,2850,t));wq.set(0,-1.8+3.6*rise,-3).applyEuler(new THREE.Euler(0,0,0));wq.project(cam);bgU.sp.value.set((wq.x+1)/2,(wq.y+1)/2);
   bgU.sunI.value=on?(.25+.6*ss(500,2400,t)+.15*Pf)*br:0;bgU.dawn.value=on?ss(400,2600,t):0;
   shaft.uniforms.ctr.value.copy(bgU.sp.value);shaft.uniforms.str.value=on?(.35*ss(700,2000,t)+.35*Pf+.15*ss(2000,2800,t))*br:0;}
  if(mode===5){bgU.amp.value=on?(.3*ss(1000,2400,t)+.3*Pf)*br:0;bgU.aur.value=0;shaft.uniforms.ctr.value.set(cx,cy);shaft.uniforms.thr.value=1.5;shaft.uniforms.rad.value=.22;shaft.uniforms.str.value=0;bgU.halo.value=on?(.4*ss(300,1600,t)*G+.4*Pf):0;for(let k=0;k<RN;k++)bgU.cM.value[k]=-1}
  if(mode===4){bgU.aur.value=0;bgU.field.value=on?(t/1000):0;bgU.amp.value=on?(1+.35*Pf)*(1-.3*ss(PEAK,END+300,t))*br:0;bgU.halo.value=on?ss(2000,3400,t):0;shaft.uniforms.str.value=on?(.1*ss(500,1800,t)+.2*Pf)*br:0;for(let k=0;k<RN;k++)bgU.cM.value[k]=-1}
  if(mode===2){bgU.amp.value=0;bgU.aur.value=on?(.6*ss(800,2200,t)+.4*Pf)*br:0;shaft.uniforms.str.value=on?.12*ss(500,1800,t):0;for(let k=0;k<RN;k++)bgU.cM.value[k]=-1}
  if(mode===6){bgU.amp.value=on?(.5*ss(900,2200,t)+.6*Pf)*br:0;shaft.uniforms.str.value=0;}
  if(mode===7){bgU.amp.value=on?(.35*ss(200,1400,t)+.65*ss(1100,2600,t)+.3*Pf)*br:0;bgU.beam.value=1.72+t/1000*1.6;shaft.uniforms.str.value=on?(.15*ss(800,2000,t)+.3*Pf)*br:0;}
  if(mode===8){bgU.field.value=on?eo(ss(600,2850,t)):0;bgU.amp.value=on?(.6*ss(300,1200,t)+.6*Pf+.2)*br:0;shaft.uniforms.str.value=on?(.15*ss(800,2000,t)+.25*Pf)*br:0;}
  if(mode===9){bgU.stars.value=on?ss(150,1300,t):0;bgU.amp.value=on?(.8+.5*Pf)*br:0;shaft.uniforms.str.value=0;
   lit.forEach((L,k)=>{if(k>=RN)return;L.me.getWorldPosition(wq);wq.project(cam);bgU.cO.value[k].set((wq.x+1)/2,(wq.y+1)/2);const a=t-(IGN0+L.order*IGNSTEP);bgU.cM.value[k]=on&&a>0?a/500:-1;});}
  if(mode===1){bgU.amp.value=0;shaft.uniforms.ctr.value.set(cx,-1.2);shaft.uniforms.str.value=on?(.2*ss(500,1800,t)+.45*Pf)*br:0;
   bgU.aur.value=on?(.9*ss(200,900,t)+.5*Pf)*(1-.3*ss(2850,4000,t))*br:0;
   const pts=lit.map((L,k)=>{L.me.getWorldPosition(wq);wq.project(cam);return {k,x:(wq.x+1)/2,y:(wq.y+1)/2}});
   const sorted=[...pts].sort((a,b)=>a.x-b.x);sorted.forEach((q,ri)=>{bgU.cX.value[q.k]=.04+.92*ri/(sorted.length-1)});
   for(const q of pts){const a=t-(IGN0+lit[q.k].order*IGNSTEP);bgU.cO.value[q.k].set(q.x,q.y);bgU.cM.value[q.k]=on&&a>0?a/1400:-1}}
 }

 lanterns(t,t>=0);
 comp.render();
}
 let tc=-700,last=performance.now(),raf=0,alive=true,held=false;
 function size(){const w=Math.max(2,cv.clientWidth||cv.parentElement?.clientWidth||320),h=Math.max(2,cv.clientHeight||cv.parentElement?.clientHeight||200);R.setSize(w,h,false);comp.setSize(w,h);const pr=R.getPixelRatio();bgU.res.value.set(w*pr,h*pr);cam.aspect=w/h;
  cam.fov=w/h<.75?36*(.75/(w/h))**.55:30;cam.updateProjectionMatrix();lgU.ph.value=h*pr/(2*Math.tan(DEG(cam.fov/2)))}
 const ro=new ResizeObserver(size);ro.observe(cv);size();
 function loop(now){if(!alive)return;const dt=Math.min(64,now-last);last=now;if(!document.hidden&&!held)tc=Math.min(20000,tc+dt);try{frame(tc,tc<0,now);}catch(e){console.warn('CP08 preview',e);alive=false;return;}raf=requestAnimationFrame(loop);}
 raf=requestAnimationFrame(loop);
 return {cp08:true,setMode(m){mode=m;bgU.mode.value=m;held=false;tc=-300;},seek(ms){held=true;tc=ms;},get mode(){return mode;},show(old,replay){held=false;const m=OLD_TO_NEW[old]??0;mode=m;bgU.mode.value=m;yaw=baseYaw;tc=-700;},
  close(){alive=false;cancelAnimationFrame(raf);ro.disconnect();try{S.traverse(o=>{o.geometry?.dispose?.();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m?.dispose?.());});comp.dispose?.();R.dispose();R.forceContextLoss?.();}catch(e){}}};
}
const oldMake=makeFinalePreview116,oldStop=stopFinalePreview116;
makeFinalePreview116=function(cv,status){let p=null;try{p=glCP08Preview(cv,status);}catch(e){console.warn('CP08 preview fallback',e);p=null;}if(!p)return oldMake(cv,status);finalePreview116=p;return p;};
stopFinalePreview116=function(){const p=finalePreview116;if(p?.cp08){finalePreview116=null;p.close();return;}return oldStop();};
window.glCP08Preview=glCP08Preview;
})();
