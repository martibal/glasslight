
/* CP08 Seks feiringer — Lysfylling, Nordlys, Lanterner, Soloppgang, Glassmaleri, Glassregn. Valgt i Atelier (lanternFinale).
   No gameplay, rewards, navigation or profile schema changes. */
(()=>{
"use strict";
const IGN0=220,SPREAD=70,FILL0=1250,PEAK0=2250,PEAK=2850,SHEET=3100,END=3700,SLIDE=420,RN=16;
const MODE_OF={original:0,J04:1,J03:2,J07:3,J01:4,J02:5,J05:6,J06:7,J08:8,J09:9},MODE_NAME=['Lysfylling','Nordlys','Lanterner','Soloppgang','Glassmaleri','Glassregn','Morild','Fyrlykt','Iskrystaller','Stjernebilde'];
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const eo=x=>1-(1-cl(x))**3;
const white=new ze(1,1,1),gold=new ze('#ffb04a'),temp=new P(),nv=new P(),dv=new P();
const qtemp=new ti(),axisY=new P(0,1,0);
let resources=null,glowTexture=null,panel=null,session=null;
const sysReduce=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const getFaces=()=>lantern?lantern.faces.map((f,i)=>({index:i,cells:f.cells,ids:f.response.ids(),history:f.history||[],root:f.root,board:f.board})):
 [{index:0,cells,ids:selectedIds(),history,root,board}];

// Each history row holds the state BEFORE that action and a globally
// ordered sequence number. Compare it with the following state / final
// response, including undo/removal and re-placement, across all faces.
function placementOrder(fs,lastFace,lastId){
 const events=[],initial=[],final=new Map();
 for(const f of fs){
  const ids=f.ids||[],h=f.history||[],key=id=>f.index+':'+id;
  for(const id of ids)final.set(key(id),{face:f.index,id});
  const first=h[0]?.ids||ids;
  first.forEach((id,i)=>initial.push({face:f.index,id,seq:-100000+i,ordinal:i}));
  for(let i=0;i<h.length;i++){
   const prev=h[i]?.ids||[],next=h[i+1]?.ids||ids,seq=Number.isSafeInteger(h[i]?.seq)?h[i].seq: i+1;
   for(const id of prev)if(!next.includes(id))events.push({face:f.index,id,seq,add:false,ordinal:i});
   for(const id of next)if(!prev.includes(id))events.push({face:f.index,id,seq,add:true,ordinal:i});
  }
 }
 const ordered=new Map();
 for(const a of initial.sort((a,b)=>a.seq-b.seq||a.face-b.face))ordered.set(a.face+':'+a.id,a);
 for(const e of events.sort((a,b)=>a.seq-b.seq||a.ordinal-b.ordinal||a.face-b.face)){
  const k=e.face+':'+e.id;ordered.delete(k);if(e.add)ordered.set(k,e);
 }
 const out=[...ordered].filter(([k])=>final.has(k)).map(([k])=>final.get(k));
 const seen=new Set(out.map(a=>a.face+':'+a.id));
 for(const [k,a] of final)if(!seen.has(k))out.push(a); // legacy saved attempts without history
 const i=out.findIndex(a=>a.face===lastFace&&a.id===lastId);
 if(i>=0)out.push(out.splice(i,1)[0]);
 return out;
}
function ignitionStep(n){return n>1?Math.min(72,880/(n-1)):72;}
function neighbours(a,b,topo){
 if(a===b)return false;
 if(a.face===b.face){
  let dc=Math.abs(a.col-b.col);
  if(topo.wrap[a.face]&&dc>1)dc=Math.min(dc,topo.width-dc);
  return Math.abs(a.row-b.row)+dc===1;
 }
 if(topo.cube){
  const p=cubePoint(a.face,a.row,a.col,topo.width),q=cubePoint(b.face,b.row,b.col,topo.width);
  return p.reduce((s,x,i)=>s+Math.abs(x-q[i]),0)===2;
 }
 if(topo.shared){
  const width=topo.width*topo.faces,d=Math.abs(a.face*topo.width+a.col-b.face*topo.width-b.col);
  return a.row===b.row&&Math.min(d,width-d)===1;
 }
 return false;
}
function schedule(records,lit,topo){
 for(const r of records){r.rd=Infinity;r.gd=Infinity;r.order=-1;r.neighbours=[];}
 const step=ignitionStep(lit.length);
 lit.forEach((r,i)=>{r.order=i;r.ti=IGN0+i*step;});
 for(let i=0;i<records.length;i++)for(let j=i+1;j<records.length;j++){
  const a=records[i],b=records[j];if(a.region===b.region&&neighbours(a,b,topo)){a.neighbours.push(b);b.neighbours.push(a);}
 }
 for(const source of lit){
  const ds=new Map([[source,0]]),queue=[source];
  for(let i=0;i<queue.length;i++){
   const a=queue[i],d=ds.get(a);
   if(a!==source)a.rd=Math.min(a.rd,source.ti+120+d*SPREAD);
   for(const n of a.neighbours)if(!ds.has(n)){ds.set(n,d+1);queue.push(n);}
  }
 }
 for(const r of records){
  let d=Infinity;for(const l of lit)d=Math.min(d,r.base.distanceTo(l.base));r.gd=FILL0+d*95;r.dist=d/Math.max(.05,r.pitch||1);
 }
 return step;
}
function rings(lit){
 // Each light is independent up to the uniform limit. On larger boards,
 // merge the physically nearest clusters, preserving their source colours.
 const a=lit.map(r=>({lights:[r],center:r.base.clone(),ti:r.ti,tint:r.tint.clone()}));
 while(a.length>RN){
  let best=Infinity,i0=0,j0=1;
  for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){
   const d=a[i].center.distanceToSquared(a[j].center);
   if(d<best){best=d;i0=i;j0=j;}
  }
  const x=a[i0],y=a[j0],p=x.lights.length/(x.lights.length+y.lights.length);
  x.center.multiplyScalar(p).addScaledVector(y.center,1-p);x.tint.multiplyScalar(p).add(y.tint.clone().multiplyScalar(1-p));
  x.ti=Math.min(x.ti,y.ti);x.lights.push(...y.lights);a.splice(j0,1);
 }
 return a.sort((x,y)=>x.ti-y.ti);
}
function timeline(t,quiet=false){
 const on=t>=0,T=Math.max(0,t);
 if(quiet){const f=on?ss(0,800,T):0,breath=T>3700?1+.04*Math.sin((T-3700)/520):1;
  return {on,P:0,Pf:0,G:f*.66,br:breath,ant:0,turn:0,back:1,field:1.6*f,amp:.76*.3*f*breath,halo:.3*.66*f,shaft:0,bloom:.12+.2*f,frame:1.6*.66*f*breath};}
 const P=on?ss(PEAK0,PEAK,T)*(1-.62*ss(PEAK,END,T)):0;
 const G=on?1-.34*ss(PEAK,END+300,T):0;
 const br=on&&T>END?1+.04*Math.sin((T-END)/520):1;
 const ant=on?Math.sin(Math.PI*cl(T/220)):0;
 const Pf=on?ss(2000,2850,T)*(1-.62*ss(2850,4000,T)):0;
 return {on,P,Pf,G,br,ant,turn:0,back:1,
  field:on?1.6*eo(ss(1250,2750,T)):0,
  amp:on?(.2*ss(1250,1900,T)+.26*Pf+.1*ss(1900,2800,T))*br:0,
  halo:on?.3*ss(300,1600,T)*G+.4*Pf:0,shaft:on?(.3*ss(500,1800,T)+.7*Pf)*br:0,
  bloom:on?.1+.2*ss(FILL0,PEAK0,T)+.18*P:.08,
  frame:on?(1.1*ss(FILL0,PEAK,T)*G*br+.5*P)*(1+.15*Math.sin(T/1000*3.1)):0};
}
function tileLevel(r,t,v,quiet=false,last=false){
 const a=t-r.ti;let e=0,pop=0,g=0;
 if(quiet){const f=v.G/.66;e=(r.order>=0?2.2:r.rd<Infinity?1.3:.7)*.66*f*v.br;g=(r.order>=0?.55:.2)*f;return {e,pop,g};}
 if(r.order>=0){
  if(v.on&&a<0)e=1.05;if(v.on&&a>=0){e=a<110?1.05+1.55*eo(a/110):2.6-.8*ss(110,620,a);pop=Math.sin(Math.PI*cl(a/300))*.08;g=a<160?eo(a/160):1-.45*ss(160,900,a);}
  if(last){if(!v.on)e=.12;if(v.on&&t<r.ti+110){e=Math.max(e,1.25+.72*Math.sin(Math.PI*cl(t/260)));g=Math.max(g,.48);}}
 }else if(v.on){e=Math.max(r.rd<Infinity?1.0*ss(r.rd,r.rd+300,t):0,.5*ss(r.gd,r.gd+450,t));g=cl(e/1.0)*.3;}
 const sh=v.on?1+.38*Math.sin(t/1000*4.2-(r.dist||0)*1.5)*ss(1500,2300,t):1;
 e*=v.on?(1+(r.order>=0?.3:.12)*v.P)*v.G*v.br*sh:1;
 return {e,pop,g};
}
function texture(){
 if(glowTexture)return glowTexture;
 const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,128,128);
 glowTexture=new is(cv);return glowTexture;
}
function begin(v){
 const fs=getFaces(),all=[],byKey=new Map(),spec=GLCP13_SPECS[boardKey],global=spec?.topology==='globalCube',shared=!!lantern?.shared||global;
 scene.updateMatrixWorld(true);
 const pos=new P(),lo=new P(Infinity,Infinity,Infinity),hi=new P(-Infinity,-Infinity,-Infinity);
 for(const f of fs)for(const c of f.cells){
  if(c.missing||!c.mesh||!c.tint)continue;c.mesh.getWorldPosition(pos);lo.min(pos);hi.max(pos);
  const id=c.id,region=global?String(spec.regions[f.index*N*N+id]):shared?String(c.region):f.index+':'+String(c.region);
  const r={c,face:f.index,id,row:c.row,col:c.col,region,base:pos.clone(),tint:c.tint.clone(),pitch:c.pitch||1};
  all.push(r);byKey.set(f.index+':'+id,r);
 }
 const finalFace=lantern?activeFace:0;
 const order=placementOrder(fs,finalFace,v.origin),lit=order.map(a=>byKey.get(a.face+':'+a.id)).filter(Boolean);
 const topo={width:N,faces:fs.length,wrap:fs.map(f=>!!(f.board?.wrap||f.board?.orbital)),cube:lantern?.config?.solid==='cube',shared};
 const step=schedule(all,lit,topo),owner=lantern?.shell||root,center=all.length?lo.add(hi).multiplyScalar(.5):new P();
 const frameMats=new Set(),spriteGroup=new jt();spriteGroup.name='CP07 light sprites';scene.add(spriteGroup);
 for(const f of fs){
  const frame=f.root?.userData?.frame103;
  for(const o of [...(frame?.original||[]),...(frame?.custom?[frame.custom]:[])]){
   o?.traverse?.(o=>{if(o.isMesh&&o.material?.emissive)frameMats.add(o.material);});
  }
 }
 for(const r of all){if(r.c.edgeMat?.emissive)frameMats.add(r.c.edgeMat);if(r.c.shape73?.housing?.material?.emissive)frameMats.add(r.c.shape73.housing.material);}
 for(const r of (all.length<=240?all:lit)){
  const m=new Vi({map:texture(),color:r.order>=0?r.tint.clone().lerp(white,.25):r.tint.clone(),blending:2,depthWrite:false,depthTest:true,transparent:true,opacity:0});
  const sp=new or(m);sp.renderOrder=50;sp.visible=false;spriteGroup.add(sp);r.sprite=sp;
 }
 v.cp07={owner,all,lit,last:lit.at(-1),step,rings:rings(lit),center,centerLocal:owner?owner.worldToLocal(center.clone()):center.clone(),renderCenter:center.clone(),frameMats,spriteGroup,quiet:!!reduced||sysReduce(),
  requested:save35.playfeelD?.quality||'auto',low:save35.playfeelD?.quality==='low'||(save35.playfeelD?.quality!=='normal'&&glP36QualityLow()),guard:false,
  startFrame:v.start,lastFrame:null,frameCount:0,fps:null,manualClock:false,paused:false,clock:0,speed:1,t:0,frame:timeline(0),rendered:0};
 {const sel=(()=>{try{return visualState67().lanternFinale.selected;}catch(e){return 'original';}})(),q=new URLSearchParams(location.search).get('fxmode');
  v.cp07.mode=q!==null&&MODE_NAME[+q]?+q:(MODE_OF[sel]??0);v.cp07.ext=all.length?2*Math.max(.25,hi.x-center.x,hi.y-center.y,hi.z-center.z):3;v.cp07.bottom=new P(center.x,all.length?2*center.y-hi.y:center.y-1,center.z);
  v.cp07.bottomLocal=owner?owner.worldToLocal(v.cp07.bottom.clone()):v.cp07.bottom.clone();try{fxBuild(v.cp07);}catch(e){glCP06Error('CP07 rom',e);v.cp07.fx=null;}}
 session=v;v.glFXQuiet=v.cp07.quiet;v.s4rOrder=all.map(r=>r.c);v.gl33Delays=all.map(r=>Number.isFinite(r.rd)?r.rd:r.gd);
 // The previous signature compositor/overlay must never run during CP07.
 fx.clearRect(0,0,fxW,fxH);stage.style.setProperty('--s4-glow','0');
 if(glCP06Debug?.box)glCP06Debug.box.hidden=true;
}
function elapsed(v,now){const s=v.cp07;if(v.gl33Skipped){s.manualClock=false;s.paused=false;}if(s.manualClock)return s.clock;if(v.gl33Skipped)return 4000+Math.max(0,now-(s.skippedAt??=now));return GL30Journey.clock(Math.max(0,now-v.start),v.glFXSchedule);}
function manualSheet(v,t){
 const card=$('#resultCard');
 if(t<SHEET){popup.hidden=true;$('#skipCelebration').hidden=false;return;}
 if(!v.popupShown)gl33Show(v,performance.now());
 popup.hidden=false;$('#skipCelebration').hidden=true;
 card.style.setProperty('animation','none','important');card.style.setProperty('transition','none','important');
 card.style.setProperty('transform',`translateY(${105*(1-eo((t-SHEET)/SLIDE))}%)`,'important');
 if(t>=SHEET+SLIDE&&!v.gl33Settled)gl33Settle(v);
}
function update(v,now){
 const s=v.cp07;
 if(v.gl33Skipped){s.manualClock=false;s.paused=false;}
 if(s.manualClock){if(!s.paused&&s.lastManual!==undefined)s.clock+=Math.max(0,now-s.lastManual)*s.speed;s.lastManual=now;manualSheet(v,s.clock);}
 else gl33Advance(v,Math.max(now,performance.now()));
 s.t=elapsed(v,now);s.frame=timeline(s.t,s.quiet);v.glDFxNow=now;dirty=true;
}
function camera(rc,full,now){
 const v=celebration,s=v.cp07,t=elapsed(v,now),f=timeline(t,s.quiet);
 if(!s.quiet){rc.position.sub(s.center).multiplyScalar(f.back).add(s.center);rc.updateMatrixWorld(true);}
 return rc;
}
function prepare(now){
 const v=celebration,s=v.cp07,t=elapsed(v,now),f=timeline(t,s.quiet);s.t=t;s.frame=f;
 const restore=[],owner=s.owner;
 // Transform only the rendered frame, never game coordinates or saved pose.
 if(owner){const q=owner.quaternion.clone(),scale=owner.scale.clone(),position=owner.position.clone();
  restore.push(()=>{owner.quaternion.copy(q);owner.scale.copy(scale);owner.position.copy(position);owner.updateMatrixWorld(true);});
  if(!s.quiet){owner.quaternion.premultiply(qtemp.setFromAxisAngle(axisY,f.turn));owner.updateMatrixWorld(true);}
 }
 for(const r of s.all){
  const c=r.c,m=c.mesh.material,l=tileLevel(r,t,f,s.quiet,r===s.last);r.level=l;
  if(!m?.emissive)continue;
  const previous=m.emissive.clone(),power=m.emissiveIntensity,tone=m.toneMapped,position=c.mesh.position.clone();
  const cross=c.p5Cross?.value,base=c.s4BaseEmission?.value?.clone(),state=c.gl10State?.value?.clone?.()||c.gl10State?.value?.slice?.(),wave=c.gl10Wave?.value;
  // Retain the physical glass and the material's actual pigment.
  m.emissive.copy(r.tint);if(r.order>=0)m.emissive.lerp(white,.08);m.emissiveIntensity=l.e;
  if(!m.toneMapped){m.toneMapped=true;m.needsUpdate=true;}
  if(c.p5Cross)c.p5Cross.value=0;if(c.s4BaseEmission)c.s4BaseEmission.value.set(0);
  if(c.gl10State){const a=c.gl10State.value;if(a.set&&a.isVector4)a.set(0,0,0,0);else if(a.fill)a.fill(0);else {a.x=a.y=a.z=a.w=0;}}
  if(c.gl10Wave)c.gl10Wave.value=0;
  if(l.pop)c.mesh.position.z+=l.pop*r.pitch;
  // LEDs/placement markers stay legible, but the last marker is absent
  // at seek(-1) just as in the supplied reference. Other markers are dim
  // until their ignition arrives. No change to actual response state.
  const led=c.led,ledVisible=led?.visible,ledCol=led?.material?.color?.clone();
  const ledPos=led?.position?.clone();
  if(led&&r.order>=0){
   if(r===s.last&&t<0)led.visible=false;
   if(led.material?.color)led.material.color.copy(r.tint).lerp(white,.75).multiplyScalar(t>=r.ti?1+1.4*cl(1-ss(0,900,t-r.ti)*.6):.95);
   if(l.pop&&led.parent!==c.mesh)led.position.z+=l.pop*r.pitch;
  }
  restore.push(()=>{m.emissive.copy(previous);m.emissiveIntensity=power;if(m.toneMapped!==tone){m.toneMapped=tone;m.needsUpdate=true;}c.mesh.position.copy(position);if(c.p5Cross)c.p5Cross.value=cross;if(base)c.s4BaseEmission.value.copy(base);if(state){const a=c.gl10State.value;if(a.copy&&state.isVector4)a.copy(state);else if(a.set)a.set(state);else for(let j=0;j<4;j++)a[j]=state[j];}if(c.gl10Wave)c.gl10Wave.value=wave;if(led){led.visible=ledVisible;if(ledCol)led.material.color.copy(ledCol);if(ledPos)led.position.copy(ledPos);}});
 }
 for(const m of s.frameMats){const c=m.emissive.clone(),intensity=m.emissiveIntensity;m.emissive.copy(gold);m.emissiveIntensity=f.frame;restore.push(()=>{m.emissive.copy(c);m.emissiveIntensity=intensity;});}
 const core=lantern?.innerCore||root?.userData?.innerCore;
 if(core?.coreOrb?.material?.emissive){const m=core.coreOrb.material,c=m.emissive.clone(),e=m.emissiveIntensity,l=core.coreLight,li=l?.intensity;m.emissive.copy(gold);m.emissiveIntensity=Math.max(.1,f.frame);if(l)l.intensity=Math.min(li,3+5*f.frame);restore.push(()=>{m.emissive.copy(c);m.emissiveIntensity=e;if(l)l.intensity=li;});}
 scene.updateMatrixWorld(true);
 s.renderCenter.copy(s.centerLocal);if(owner)owner.localToWorld(s.renderCenter);
 // Let the established instancing path read these per-tile values.
 gl31AllDirty=true;
 return {cp07:true,restore:()=>{for(let i=restore.length-1;i>=0;i--)restore[i]();for(const r of s.all)if(r.sprite)r.sprite.visible=false;}};
}

const NOISE=`float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`;
const BG_VS='void main(){gl_Position=vec4(position.xy,0.,1.);}';
const BG_FS=`uniform vec2 res,ctr;uniform float time,field,amp,halo,aur;uniform int mode;uniform float beam;uniform vec2 flo;uniform float shd,stars;uniform vec2 sp;uniform float sunI,dawn;uniform vec2 cO[${RN}];uniform float cX[${RN}],cM[${RN}];uniform vec3 pal[6];uniform float ringR[${RN}];uniform vec3 ringC[${RN}];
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
 gl_FragColor=vec4(base*(1.-.6*con*shd)+L*(1.-.5*con*shd)+pc*pool*shd*min(halo,.6)*.18,1.);/*OUT*/}`;
const SHAFT_VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SHAFT_FS=`uniform sampler2D tDiffuse;uniform vec2 ctr;uniform float str,thr,rad;varying vec2 vUv;
 void main(){vec3 b=texture2D(tDiffuse,vUv).rgb;if(str<.001){gl_FragColor=vec4(b,1.);return;}
 vec2 dir=(vUv-ctr)*(.96/48.);vec2 s=vUv-dir*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);float w=1.;vec3 acc=vec3(0.);
 for(int i=0;i<48;i++){s-=dir;vec3 c=texture2D(tDiffuse,s).rgb;float l=dot(c,vec3(.3,.59,.11));acc+=c*smoothstep(thr,thr+.8,l)*w*smoothstep(rad,rad*.6,length((s-ctr)*vec2(.6,1.)));w*=.972;}
 gl_FragColor=vec4(b+acc*str/48.,1.);}`;
function pipe(){
 if(resources)return resources;
 const R=renderer,bgU={res:{value:new Te(1,1)},ctr:{value:new Te(.5,.55)},time:{value:0},field:{value:0},amp:{value:0},halo:{value:0},
  pal:{value:Array.from({length:6},()=>new ze('#3d86ff'))},ringR:{value:new Array(RN).fill(-1)},ringC:{value:Array.from({length:RN},()=>new ze())},
  aur:{value:0},mode:{value:0},beam:{value:0},flo:{value:new Te(.5,.3)},shd:{value:0},stars:{value:0},sp:{value:new Te(.5,.5)},sunI:{value:0},dawn:{value:0},cO:{value:Array.from({length:RN},()=>new Te())},cX:{value:new Array(RN).fill(0)},cM:{value:new Array(RN).fill(-1)}};
 const bgM=new Qt({uniforms:bgU,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:BG_VS,fragmentShader:BG_FS});
 const copyM=new Qt({uniforms:{image:{value:null}},depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'uniform sampler2D image;varying vec2 vUv;void main(){gl_FragColor=texture2D(image,vUv);}'});
 const directM=new Qt({uniforms:bgU,depthTest:false,depthWrite:false,toneMapped:true,vertexShader:BG_VS,
  fragmentShader:BG_FS.replace('/*OUT*/','\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n')});
 const quad=new Qe(new ni(2,2),bgM);quad.name='CP07 kaustikk';quad.frustumCulled=false;quad.renderOrder=-100000;
 const bgDraw=new ec(bgM);
 const gl=R.getContext();let float=!!R.extensions.has('EXT_color_buffer_float');
 let target=new Vn(64,64,{...(float?{type:vi}:{}),format:bn,depthBuffer:true,stencilBuffer:false});
 const previous=R.getRenderTarget();
 try{R.setRenderTarget(target);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)float=false;}
 catch(e){float=false;}finally{R.setRenderTarget(previous);}
 if(!float){target.dispose();target=new Vn(64,64,{format:bn,depthBuffer:true,stencilBuffer:false});}
 const lowTarget=new Vn(64,64,{...(float?{type:vi}:{}),format:bn,depthBuffer:false,stencilBuffer:false});
 const comp=new Lg(R,target);comp.setPixelRatio(1);
 const base=new Dg(scene,cam),shaft=new Rg(new Qt({uniforms:{tDiffuse:{value:null},ctr:{value:new Te(.5,.55)},str:{value:0},thr:{value:.95},rad:{value:9}},vertexShader:SHAFT_VS,fragmentShader:SHAFT_FS}));
 const bloom=new rs(new Te(256,256),.1,.32,.72),output=new Ng();
 comp.addPass(base);comp.addPass(shaft);comp.addPass(bloom);comp.addPass(output);
 resources={bgU,bgM,copyM,directM,quad,bgDraw,comp,base,shaft,bloom,output,lowTarget,float,w:0,h:0,lw:0,lh:0,failed:false};
 return resources;
}
function palette(s,rc,ctr){
 const a=[];
 for(const r of s.lit){
  r.c.mesh.getWorldPosition(temp);temp.project(rc);
  a.push({angle:Math.atan2((temp.y+1)/2-ctr.y,((temp.x+1)/2-ctr.x)*canvas.width/Math.max(1,canvas.height)),r});
 }
 a.sort((a,b)=>a.angle-b.angle);
 const p=[];
 if(a.length){
  for(let i=0;i<6;i++){
   // Shader angular sectors are fixed, so take the nearest actual light
   // to each sector's centre around the projected object.
   const angle=-Math.PI+i*2*Math.PI/6;
   let best=a[Math.floor(i*a.length/6)],dist=Infinity;if(a.length>=6)for(const x of a){const d=Math.abs(Math.atan2(Math.sin(x.angle-angle),Math.cos(x.angle-angle)));if(d<dist){dist=d;best=x;}}
   p.push(best.r.tint.clone().lerp(white,.14).multiplyScalar(1.18));
  }
 }else for(let i=0;i<6;i++)p.push(new ze('#d9c398'));
 return p;
}
function setUniforms(p,s,rc,w,h){
 const f=s.frame,t=s.t,U=p.bgU;
 // Object centre is mapped using the exact drawing camera, not the stage.
 const center=s.renderCenter.clone().project(rc);U.ctr.value.set((center.x+1)/2,(center.y+1)/2);
 p.shaft.uniforms.ctr.value.copy(U.ctr.value);U.res.value.set(w,h);
 U.time.value=s.quiet?0:Math.max(0,t)/1000;U.field.value=f.field;U.amp.value=f.amp;U.halo.value=f.halo;
 const colors=palette(s,rc,U.ctr.value);colors.forEach((c,i)=>U.pal.value[i].copy(c));
 for(let i=0;i<RN;i++){
  const r=s.rings[i];const age=t-(r?.ti??Infinity);
  U.ringR.value[i]=!s.quiet&&f.on&&r&&age>0?age/1000*1.05:-1;
  if(r)U.ringC.value[i].copy(r.tint).multiplyScalar(1.3);
 }
 // The sprites sit on the lit plates, not at a common scene centre.
 modeUniforms(p,s,rc,f,t,U);
 for(const r of s.all){
  const c=r.c,sp=r.sprite,g=r.level?.g||0;let fc=0;if(!sp)continue;
  c.mesh.getWorldPosition(temp);c.mesh.getWorldQuaternion(qtemp);
  nv.set(0,0,1).applyQuaternion(qtemp).normalize();dv.copy(rc.position).sub(temp).normalize();
  fc=ss(.08,.4,nv.dot(dv));
  sp.position.copy(temp).addScaledVector(nv,.21*r.pitch);
  sp.material.opacity=r.order>=0?fc*g*.8*(1+.3*f.P)*f.G*f.br:fc*g*.8*f.G*f.br;
  sp.scale.setScalar((r.order>=0?.6+1.2*g:.8+.5*cl((r.level?.e||0)))*r.pitch);sp.visible=sp.material.opacity>.001;
 }
}

// ---- Rom-lag for de seks feiringene. Alt bygges i et eget "proto-rom":
// brettet i origo med kantlengde ~5.4, kameraet langs +z. Skaleres til brettet.
const PROTO=5.4;
function seeded(n){let a=n>>>0;return()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296};}
function batch(src,count,mat){
 const bp=src.attributes.position.array,bn=src.attributes.normal.array,nv=bp.length/3;
 const pos=new Float32Array(count*nv*3),nor=new Float32Array(count*nv*3),col=new Float32Array(count*nv*3);
 const geo=new Tt();geo.setAttribute('position',new Bt(pos,3));geo.setAttribute('normal',new Bt(nor,3));geo.setAttribute('color',new Bt(col,3));
 const mesh=new Qe(geo,mat);mesh.frustumCulled=false;
 return {mesh,geo,count,set(i,m,c){const e=m.elements,o=i*nv*3;
  for(let v=0;v<nv;v++){const x=bp[v*3],y=bp[v*3+1],z=bp[v*3+2],k=o+v*3;
   pos[k]=e[0]*x+e[4]*y+e[8]*z+e[12];pos[k+1]=e[1]*x+e[5]*y+e[9]*z+e[13];pos[k+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
   const a=bn[v*3],b=bn[v*3+1],d=bn[v*3+2];let nx=e[0]*a+e[4]*b+e[8]*d,ny=e[1]*a+e[5]*b+e[9]*d,nz=e[2]*a+e[6]*b+e[10]*d;const l=Math.hypot(nx,ny,nz)||1;
   nor[k]=nx/l;nor[k+1]=ny/l;nor[k+2]=nz/l;col[k]=c.r;col[k+1]=c.g;col[k+2]=c.b;}},
  done(){geo.attributes.position.needsUpdate=geo.attributes.normal.needsUpdate=geo.attributes.color.needsUpdate=true;}};
}
function shardGeo(){
 const q=[[-.22,-.16],[.26,-.1],[.06,.12],[-.02,.32]],z=.025,P3=[],N3=[];
 const tri=(a,b,c,n)=>{P3.push(...a,...b,...c);for(let i=0;i<3;i++)N3.push(...n);};
 const F=q.map(p=>[p[0],p[1],z]),B=q.map(p=>[p[0],p[1],-z]);
 tri(F[0],F[1],F[2],[0,0,1]);tri(F[0],F[2],F[3],[0,0,1]);tri(B[0],B[2],B[1],[0,0,-1]);tri(B[0],B[3],B[2],[0,0,-1]);
 for(let i=0;i<4;i++){const j=(i+1)%4,dx=q[j][0]-q[i][0],dy=q[j][1]-q[i][1],l=Math.hypot(dx,dy),n=[dy/l,-dx/l,0];tri(F[i],B[i],B[j],n);tri(F[i],B[j],F[j],n);}
 const g=new Tt();g.setAttribute('position',new Bt(new Float32Array(P3),3));g.setAttribute('normal',new Bt(new Float32Array(N3),3));return g;
}
const GLOW_VS='attribute vec3 aCol;attribute float aSize,aA;uniform float ph;varying vec3 vC;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aSize*ph/-mv.z;gl_Position=projectionMatrix*mv;vC=aCol;vA=aA;}';
const glowFS=(soft,core)=>`varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*4.)*${soft}*vA;float c=exp(-d*d*60.)*vA;if(a+c<.003)discard;gl_FragColor=vec4(vC*a+vec3(1.,.93,.78)*c*${core},a);}`;
function points(n,soft,core){
 const pos=new Float32Array(n*3),col=new Float32Array(n*3),size=new Float32Array(n),alpha=new Float32Array(n),g=new Tt();
 g.setAttribute('position',new Bt(pos,3));g.setAttribute('aCol',new Bt(col,3));g.setAttribute('aSize',new Bt(size,1));g.setAttribute('aA',new Bt(alpha,1));
 const m=new Qt({uniforms:{ph:{value:800}},transparent:true,depthWrite:false,blending:2,vertexShader:GLOW_VS,fragmentShader:glowFS(soft,core)});
 const o=new X2(g,m);o.frustumCulled=false;return {o,g,m,pos,col,size,alpha,done(){g.attributes.position.needsUpdate=g.attributes.aA.needsUpdate=g.attributes.aSize.needsUpdate=true;}};
}
function fxBuild(s){
 if(s.quiet)return;
 const k=s.ext/PROTO,group=new jt();group.name='CP07 rom';group.position.copy(s.center);group.quaternion.copy(cam.quaternion);group.scale.setScalar(k);
 scene.add(group);group.updateMatrixWorld(true);
 const D=Math.max(PROTO*1.5,cam.position.distanceTo(s.center)/k),tf=Math.tan((cam.fov||32)*Math.PI/360),asp=Math.max(.3,cam.aspect||.6),inv=group.quaternion.clone().invert();
 const rnd=seeded(1234567),src=r=>{const p=group.worldToLocal(r.base.clone());r.c.mesh.getWorldQuaternion(qtemp);const n=new P(0,0,1).applyQuaternion(qtemp).applyQuaternion(inv).normalize();return {p,n,col:r.tint.clone()};};
 const cols=s.lit.length?s.lit.map(r=>r.tint):[new ze('#d9c398')],few=s.low?.5:1,fx={group,k,D,tf,asp,mode:s.mode};
 const view=(zMin,zMax)=>{const z=zMin+rnd()*(zMax-zMin),hh=(D-z)*tf,hw=hh*asp;return {z,hh,hw};};
 // støv i lyset (alle unntatt Soloppgang)
 if(s.mode!==3){const n=Math.round(300*few),d=points(n,'.5','.55'),D2=[];
  for(let i=0;i<n;i++){const a=rnd()*6.283,rr=3.2+rnd()*9;D2.push({x:Math.cos(a)*rr,y:Math.sin(a)*rr*.8,z:-6+rnd()*12,ph:rnd()*6.28,v:.1+rnd()*.25});const c=cols[i%cols.length].clone().lerp(new ze(1,.9,.7),.6);d.col.set([c.r,c.g,c.b],i*3);d.size[i]=.18+rnd()*.2;}
  d.g.attributes.aCol.needsUpdate=true;group.add(d.o);fx.dust={...d,list:D2};}
 if(s.mode===2){ // lanterner
  const L=[];for(const r of s.lit){const o=src(r);for(let j=0;j<4;j++)L.push({o,ts:r.ti+160+j*110,col:o.col,vy:.9+rnd()*.6,ph:rnd()*6.28,sw:.25+rnd()*.3,spin:(rnd()-.5)*.5,sz:.85+rnd()*.35,out:1.2+rnd()*1.4,ox:(rnd()-.5)*.8,oy:(rnd()-.5)*.8});}
  for(let i=0;i<Math.round(150*few);i++){const v=view(-16*D/21.5,6*D/21.5),x=(rnd()*2-1)*v.hw*1.05,y=-v.hh*1.05+rnd()*v.hh*1.7,rr=Math.hypot(x/v.hw,y/v.hh);
   L.push({p0:new P(x,y,v.z),hh:v.hh,ts:1050+rr*1250+rnd()*300,col:cols[i%cols.length],vy:.45+rnd()*.5,ph:rnd()*6.28,sw:.2+rnd()*.35,spin:(rnd()-.5)*.5,sz:.75+rnd()*.5,bok:v.z>1.5*D/21.5,far:v.z<-9*D/21.5});}
  const box=new Un(.34,.34,.34).toNonIndexed(),body=batch(box,L.length,new Xn({color:new ze(.75,.75,.75),vertexColors:true,transparent:true,opacity:.85}));
  const glow=points(L.length,'.75','1.4');L.forEach((l,i)=>{const c=l.col.clone().lerp(new ze(1,.85,.6),.3);glow.col.set([c.r,c.g,c.b],i*3);});glow.g.attributes.aCol.needsUpdate=true;
  group.add(body.mesh,glow.o);fx.lan={L,body,glow};}
 if(s.mode===5){ // glassregn
  const G=[],mk=(o,ts,sp)=>({o,ts,sp,jit:new P(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(.6),up:2.5+rnd()*5,k:1.5+rnd()*.8,vf:.55+rnd()*.6,wind:(rnd()-.5)*.5,ph:rnd()*6.28,rx:(rnd()-.5)*5,ry:(rnd()-.5)*6,sz:.6+rnd()*.75,sx:.35+rnd()*.7,sy:.9+rnd()*1.3,col:o.col});
  for(const r of s.lit){const o=src(r);for(let j=0;j<6;j++)G.push(mk(o,r.ti+60+j*30,5+rnd()*5));}
  for(let i=0;i<Math.round(260*few);i++){const r=s.all[(rnd()*s.all.length)|0];G.push(mk(src(r),1150+rnd()*220,7+rnd()*11));}
  const mat=new Dt({color:0xffffff,vertexColors:true,metalness:.65,roughness:.05,transparent:true,opacity:.72,side:2,envMapIntensity:3.6,emissive:new ze(.12,.12,.14)});
  const body=batch(shardGeo(),G.length,mat),glint=points(G.length,'.5','.55');
  G.forEach((g,i)=>{const c=g.col.clone().lerp(white,.45);glint.col.set([c.r,c.g,c.b],i*3);});glint.g.attributes.aCol.needsUpdate=true;
  group.add(body.mesh,glint.o);fx.rain={G,body,glint};}
 s.fx=fx;
}
const _c=new ze(),_m=new gt(),_q=new ti(),_e=new $n(),_p=new P(),_s=new P(),_n=new P(),_v=new P(),_h=new P(),_cam=new P(),_hid=new P(0,-1e4,0);
function fxUpdate(s,rc,h){
 const fx=s.fx;if(!fx)return;const t=s.t,on=t>=0,f=s.frame;
 fx.group.visible=on;if(!on)return;
 const ph=h/(2*Math.tan((rc.fov||32)*Math.PI/360))*fx.k;
 if(fx.dust){const d=fx.dust,kk=ss(900,2400,t)*(1-.4*ss(PEAK,END+300,t)),tt=t/1000;d.m.uniforms.ph.value=ph;
  d.list.forEach((q,i)=>{const x=q.x+Math.sin(tt*q.v*3+q.ph)*.5,y=q.y-((tt*q.v)%3)+Math.cos(tt*.7+q.ph)*.3;d.pos.set([x,y,q.z],i*3);d.alpha[i]=kk*(.35+.65*Math.max(0,Math.sin(tt*2.2+q.ph*3)))*Math.exp(-Math.hypot(x,y)*.12)*.9;});d.done();}
 if(fx.lan){const {L,body,glow}=fx.lan;glow.m.uniforms.ph.value=ph;
  L.forEach((l,i)=>{const dt=(t-l.ts)/1000;let a=0;
   if(dt>0){
    if(l.o){const o=eo(cl(dt/1.1));_p.copy(l.o.p).addScaledVector(l.o.n,.3+l.out*o);_p.x+=l.ox*o;_p.y+=l.oy*o+l.vy*dt*dt*.35+.25*dt;}
    else{_p.copy(l.p0);let y=l.p0.y+l.vy*dt+.06*dt*dt;const top=l.hh*1.15,bot=-l.hh*1.15;_p.y=bot+(((y-bot)%(top-bot))+(top-bot))%(top-bot);}
    _p.x+=Math.sin(dt*1.3+l.ph)*l.sw*cl(dt);_p.z+=Math.cos(dt*1.1+l.ph)*l.sw*.5*cl(dt);
    a=ss(0,.45,dt)*(1-.3*ss(PEAK,END+300,t));
   }else _p.copy(_hid);
   const sc=l.bok?1e-4:Math.max(1e-4,a*l.sz*(l.far?.8:1));
   _q.setFromEuler(_e.set(.15*Math.sin(l.ph+dt*.8),l.ph*2+dt*l.spin,.12*Math.cos(l.ph+dt*.7)));_m.compose(_p,_q,_s.setScalar(sc));
   body.set(i,_m,_c.copy(l.col).lerp(white,.12));
   glow.pos.set([_p.x,_p.y,_p.z],i*3);glow.size[i]=(l.bok?4.2:1.7)*l.sz;glow.alpha[i]=a*(l.bok?.3:l.far?.55:1)*(.8+.12*Math.sin(t/300+l.ph)+.08*Math.sin(t/83+l.ph*3));});
  body.done();glow.done();}
 if(fx.rain){const {G,body,glint}=fx.rain;glint.m.uniforms.ph.value=ph;_cam.copy(rc.position);fx.group.worldToLocal(_cam);
  G.forEach((g,i)=>{const dt=(t-g.ts)/1000;let a=0;
   if(dt>0){
    _v.copy(g.o.p).normalize().add(g.o.n).normalize().add(g.jit).normalize();_v.z*=.55;
    const v0x=_v.x*g.sp,v0y=_v.y*g.sp+g.up,v0z=_v.z*g.sp,e1=(1-Math.exp(-g.k*dt))/g.k;
    _p.copy(g.o.p).addScaledVector(g.o.n,.3);
    _p.x+=g.wind*dt+(v0x-g.wind)*e1+Math.sin(dt*.9+g.ph)*.3*cl(dt-1);_p.y+=-g.vf*dt+(v0y+g.vf)*e1;_p.z+=v0z*e1;_p.z=Math.min(_p.z,fx.D*.5);
    const hh=(fx.D-_p.z)*fx.tf*1.12;if(_p.y<-hh){const rg=2*hh;_p.y=hh-((-hh-_p.y)%rg);}
    a=ss(0,.08,dt)*(1-.25*ss(PEAK,END+300,t));
   }else _p.copy(_hid);
   _q.setFromEuler(_e.set(g.ph+dt*g.rx,g.ph*1.7+dt*g.ry,g.ph*.5));const kk=Math.max(1e-4,a*g.sz);_m.compose(_p,_q,_s.set(kk*g.sx,kk*g.sy,kk));
   body.set(i,_m,_c.copy(g.col).lerp(white,.5));
   _n.set(0,0,1).applyQuaternion(_q);_v.copy(_cam).sub(_p).normalize();_h.copy(_p).negate().normalize().add(_v).normalize();
   const sp=Math.abs(_n.dot(_h))**70;glint.pos.set([_p.x,_p.y,_p.z],i*3);
   glint.alpha[i]=a*(.05+1.1*Math.min(sp,.9))*(_p.z<-8?.6:1)+(_p.z>3?a*.2:0);glint.size[i]=(_p.z>3?3:.9)*g.sz;});
  body.done();glint.done();}
}
function fxDispose(s){const fx=s?.fx;if(!fx)return;fx.group.removeFromParent();fx.group.traverse(o=>{o.geometry?.dispose?.();o.material?.dispose?.();});s.fx=null;}
function modeUniforms(p,s,rc,f,t,U){
 const m=s.mode||0,on=f.on,Pf=f.Pf||0,br=f.br,G=f.G,quiet=s.quiet,sh=p.shaft.uniforms;U.mode.value=m;
 _p.copy(s.bottomLocal);if(s.owner)s.owner.localToWorld(_p);_p.project(rc);U.flo.value.set((_p.x+1)/2,(_p.y+1)/2);
 U.shd.value=(m===1||m===3||m===6||m===7||m===9)?0:1;U.stars.value=on?(quiet?.6:ss(300,1500,t)*(1-.4*Pf)):0;U.aur.value=0;
 sh.thr.value=.95;sh.rad.value=9;s.shaftStr=f.shaft;
 if(m!==0&&m!==6)for(let i=0;i<RN;i++)U.ringR.value[i]=-1;
 for(let i=0;i<RN;i++)U.cM.value[i]=-1;
 if(m===1){U.amp.value=0;sh.ctr.value.set(U.ctr.value.x,-1.2);s.shaftStr=on?(.2*ss(500,1800,t)+.45*Pf)*br:0;
  U.aur.value=on?(quiet?.9*G/.66:(.9*ss(200,900,t)+.5*Pf)*(1-.3*ss(2850,4000,t))*br):0;
  const pts=s.rings.slice(0,RN).map((r,k)=>{_p.copy(r.center);_p.project(rc);return {k,x:(_p.x+1)/2,y:(_p.y+1)/2,ti:r.ti};});
  [...pts].sort((a,b)=>a.x-b.x).forEach((q,i,arr)=>U.cX.value[q.k]=arr.length>1?.04+.92*i/(arr.length-1):.5);
  for(const q of pts){U.cO.value[q.k].set(q.x,q.y);U.cM.value[q.k]=on?(quiet?1:t>q.ti?(t-q.ti)/1400:-1):-1;}
 }else if(m===2){U.amp.value=0;U.aur.value=on?(quiet?.6*G/.66:(.6*ss(800,2200,t)+.4*Pf)*br):0;s.shaftStr=on?.12*ss(500,1800,t):0;}
 else if(m===3){U.amp.value=0;const rise=quiet?1:eo(ss(500,2850,t)),k=s.ext/PROTO;
  _v.copy(s.renderCenter).sub(rc.position).normalize();_h.set(0,1,0).applyQuaternion(rc.quaternion);
  _p.copy(s.renderCenter).addScaledVector(_h,(-1.8+3.6*rise)*k).addScaledVector(_v,3*k).project(rc);U.sp.value.set((_p.x+1)/2,(_p.y+1)/2);
  U.sunI.value=on?(quiet?.85*G/.66:(.25+.6*ss(500,2400,t)+.15*Pf)*br):0;U.dawn.value=on?(quiet?G/.66:ss(400,2600,t)):0;
  sh.ctr.value.copy(U.sp.value);s.shaftStr=on?(.35*ss(700,2000,t)+.35*Pf+.15*ss(2000,2800,t))*br:0;}
 else if(m===4){U.field.value=on?(quiet?9:t/1000):0;U.amp.value=on?(quiet?.8*G/.66:(1+.35*Pf)*(1-.3*ss(PEAK,END+300,t))*br):0;U.halo.value=on?(quiet?.5:ss(2000,3400,t)):0;s.shaftStr=on?(.1*ss(500,1800,t)+.2*Pf)*br:0;}
 else if(m===6){U.amp.value=on?(quiet?.8*G/.66:(.5*ss(900,2200,t)+.6*Pf)*br):0;s.shaftStr=0;}
 else if(m===7){U.amp.value=on?(quiet?.8*G/.66:(.35*ss(200,1400,t)+.65*ss(1100,2600,t)+.3*Pf)*br):0;U.beam.value=quiet?1.3:1.72+Math.max(0,t)/1000*1.6;s.shaftStr=on?(.15*ss(800,2000,t)+.3*Pf)*br:0;}
 else if(m===8){U.field.value=on?(quiet?1:eo(ss(600,2850,t))):0;U.amp.value=on?(quiet?.9*G/.66:(.6*ss(300,1200,t)+.6*Pf+.2)*br):0;s.shaftStr=on?(.15*ss(800,2000,t)+.25*Pf)*br:0;}
 else if(m===9){U.stars.value=on?(quiet?1:ss(150,1300,t)):0;U.amp.value=on?(quiet?.8:(.8+.5*Pf)*br):0;s.shaftStr=0;
  s.rings.slice(0,RN).forEach((r,k)=>{_p.copy(r.center);_p.project(rc);U.cO.value[k].set((_p.x+1)/2,(_p.y+1)/2);U.cM.value[k]=on?(quiet?1:t>r.ti?(t-r.ti)/500:-1):-1;});}
 else if(m===5){U.amp.value=on?(.3*ss(1000,2400,t)+.3*Pf)*br:0;s.shaftStr=0;U.halo.value=on?(.4*ss(300,1600,t)*G+.4*Pf):0;}
}
function fps(s,now){
 // Wall clock including expensive first-frame shader compilation; one
 // decision in the first actual second, also for requested Normal.
 if(s.manualClock||s.guardDone)return;
 if(s.startFrame===null)s.startFrame=now;
 if(document.hidden||(s.lastFrame!==null&&now<=s.lastFrame))return;s.lastFrame=now;s.frameCount++;
 const elapsed=now-s.startFrame;
 if(elapsed>=1000){s.fps=s.frameCount*1000/elapsed;s.guardDone=true;if(s.fps<45&&!s.low){s.guard=true;s.guardAt=now;}}
}
function render(rc,now){
 const v=celebration,s=v.cp07;
 if(!rc)return;
 const p=pipe(),R=renderer,w=Math.max(1,canvas.width),h=Math.max(1,canvas.height),prev=R.getRenderTarget(),auto=R.autoClear,
  tone=R.toneMapping,ex=R.toneMappingExposure,oldBg=scene.background,oldClear=R.getClearColor(new ze()),oldAlpha=R.getClearAlpha();
 fps(s,now);
 if(!p.float)s.low=true;
 const fade=s.guard?ss(s.guardAt,s.guardAt+200,now):0;
 if(fade>=1)s.low=true;
 try{
  R.toneMapping=p2;R.toneMappingExposure=1-.07*s.frame.ant+.03*s.frame.P;
  R.setClearColor(0x0b111b,1);scene.background=null;
  setUniforms(p,s,rc,w,h);
  scene.add(p.quad);
  if(p.failed){
   p.quad.material=p.directM;R.setRenderTarget(null);R.autoClear=true;R.render(scene,rc);s.rendered++;return;
  }
  p.quad.material=p.bgM;
  if(s.low){
   const lw=Math.max(1,Math.round(w/2)),lh=Math.max(1,Math.round(h/2));
   if(lw!==p.lw||lh!==p.lh){p.lw=lw;p.lh=lh;p.lowTarget.setSize(lw,lh);}
   p.bgU.res.value.set(lw,lh);R.setRenderTarget(p.lowTarget);R.autoClear=true;R.clear();p.bgDraw.render(R);
   p.copyM.uniforms.image.value=p.lowTarget.texture;p.quad.material=p.copyM;
  }
  if(w!==p.w||h!==p.h){p.w=w;p.h=h;p.comp.setSize(w,h);}
  p.base.camera=rc;p.shaft.enabled=!s.low&&!s.quiet;
  p.shaft.uniforms.str.value=(s.shaftStr??s.frame.shaft)*(1-fade);
  try{fxUpdate(s,rc,h);}catch(e){glCP06Error('CP07 rom',e);fxDispose(s);}
  p.bloom.enabled=p.float;p.bloom.strength=s.frame.bloom;p.bloom.radius=.32;p.bloom.threshold=.72;
  p.comp.render(0);s.rendered++;
 }catch(e){
  p.failed=true;s.low=true;glCP06Error('CP07 compositor',e);console.warn('CP07 direct fallback',e);
  try{p.bgU.res.value.set(w,h);p.quad.material=p.directM;R.setRenderTarget(null);R.autoClear=true;R.render(scene,rc);s.rendered++;}catch(err){glCP06Error('CP07 fallback',err);}
 }finally{p.quad.removeFromParent();R.setRenderTarget(prev);R.autoClear=auto;R.toneMapping=tone;R.toneMappingExposure=ex;R.setClearColor(oldClear,oldAlpha);scene.background=oldBg;}
}
function cleanup(v){
 const s=v?.cp07;if(!s)return;
 s.spriteGroup.removeFromParent();for(const r of s.all)if(r.sprite){r.sprite.material.dispose();r.sprite.removeFromParent();}fxDispose(s);
 if(panel)panel.hidden=true;
 const card=$('#resultCard');for(const k of ['animation','transition','transform'])card.style.removeProperty(k);
 if(session===v)session=null;
}
function seek(ms){
 const v=celebration;if(!v?.cp07||!glCP06Debug.enabled)return false;
 const s=v.cp07;s.manualClock=true;s.paused=true;s.clock=Number.isFinite(+ms)?Math.max(-1,+ms):-1;s.lastManual=performance.now();s.t=s.clock;s.frame=timeline(s.clock,s.quiet);
 manualSheet(v,s.clock);dirty=true;return true;
}
function play(speed=null){
 const s=celebration?.cp07;if(!s||!glCP06Debug.enabled)return false;
 if(!s.manualClock)s.clock=s.t;
 if(speed!==null)s.speed=cl(+speed,.2,1);
 s.manualClock=true;s.paused=false;s.lastManual=performance.now();dirty=true;return true;
}
function debug(v,now){
 if(glCP06Debug.box)glCP06Debug.box.hidden=true;
 if(!glCP06Debug.enabled){if(panel)panel.hidden=true;return;}
 if(!panel){
  panel=document.createElement('section');panel.id='glCP07Timeline';panel.style.cssText='position:fixed;top:calc(env(safe-area-inset-top,0px) + 5px);left:6px;right:6px;z-index:2147483646;background:#131c2aee;border:1px solid #d9c39866;border-radius:8px;padding:8px;color:#ece4d4;font:12px system-ui;display:grid;gap:5px;max-width:520px;margin:auto';
  panel.innerHTML='<div id="cp07Read" style="font-variant-numeric:tabular-nums"></div><input id="cp07Seek" type="range" min="-1" max="6000" step="1" value="-1" aria-label="Tidslinje" style="width:100%;accent-color:#d9c398"><div style="display:flex;gap:5px;flex-wrap:wrap"><button data-cp07-speed="1">Normal</button><button data-cp07-speed=".5">Halv</button><button data-cp07-speed=".2">Sakte</button><button id="cp07Pause">Pause</button><button id="cp07Reset">Før trykk</button></div>';
  for(const b of panel.querySelectorAll('button'))b.style.cssText='background:#d9c398;color:#191c24;padding:6px 9px;border:0;border-radius:5px;min-height:30px;font:600 12px system-ui';
  panel.querySelector('#cp07Seek').oninput=e=>seek(+e.target.value);
  panel.querySelector('#cp07Pause').onclick=()=>seek(celebration?.cp07?.t??-1);
  panel.querySelector('#cp07Reset').onclick=()=>seek(-1);
  for(const b of panel.querySelectorAll('[data-cp07-speed]'))b.onclick=()=>play(+b.dataset.cp07Speed);
  document.body.append(panel);
 }
 panel.hidden=false;const s=v.cp07;
 panel.querySelector('#cp07Read').textContent=MODE_NAME[s.mode||0]+' · '+Math.round(s.t)+' ms · '+s.lit.length+' lys · '+s.rings.length+' ringer · '+(s.low?'Lav':'Normal')+(s.guard?' (FPS-vakt)':'')+(s.quiet?' · Redusert bevegelse':'')+(s.fps!==null?' · '+s.fps.toFixed(1)+' fps':'')+(resources?.failed?' · direkte fallback':'');
 panel.querySelector('#cp07Seek').value=cl(Math.round(s.t),-1,6000);
 for(const b of panel.querySelectorAll('[data-cp07-speed]'))b.setAttribute('aria-pressed',String(+b.dataset.cp07Speed===s.speed&&!s.paused));
}
window.glCel={seek,play,pause:()=>seek(celebration?.cp07?.t??-1),get time(){return celebration?.cp07?.t??-1;},get state(){const s=celebration?.cp07;return s?{board:boardKey,mode:MODE_NAME[s.mode||0],time:s.t,lights:s.lit.length,rings:s.rings.length,step:s.step,quality:s.low?'low':'normal',fps:s.fps,guard:s.guard,quiet:s.quiet,order:s.lit.map(r=>({face:r.face,id:r.id,ignition:r.ti})),frame:s.frame,rendered:s.rendered}:null;}};
window.glCP07={begin,update,camera,prepare,render,cleanup,debug};
// Pure logic test hooks are available only when FX debug is enabled.
if(glCP06Debug.enabled)window.glCel.logic={placementOrder,ignitionStep,neighbours,schedule,rings,timeline,tileLevel};
})();
