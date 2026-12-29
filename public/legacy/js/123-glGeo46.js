
/* CP46: Rosett, Bikube, Möbius og Torus som ekte 3D-glassbrett med de samme brikkestilene (CP15) som de andre familiene.
   Spillogikken i geometrimodulen er uendret: et trykk på en brikke sendes videre som et klikk på brettets celle. */
window.glGeo46=(()=>{"use strict";
const api=()=>window.glCP15?.api;
let V=null;
const TAU=Math.PI*2;
function basis(o,x,y,z){const m=new gt().makeBasis(x.clone().normalize(),y.clone().normalize(),z.clone().normalize());o.quaternion.setFromRotationMatrix(m);}
function cellOf(id,row,col,region,hex,pos,x,y,z,sx,sy,warp){const a=new jt();a.position.copy(pos);basis(a,x,y,z);a.updateMatrix();return {id,row,col,region,tint:new ze(hex),anchor:a,geo46:warp?{sx:1,sy:1,warp:warp(a)}:{sx,sy}};}
// turn a square tile into a hexagon by stretching it radially
const D30=Math.PI/6,D60=Math.PI/3;
const hexWarp=()=>geo=>{const g=geo.clone(),p=g.attributes.position;g.computeBoundingBox();const h=(g.boundingBox.max.x-g.boundingBox.min.x)/2,rin=.455;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),rr=Math.hypot(x,y);if(rr<1e-5)continue;const t=Math.atan2(y,x);
  const rs=h/Math.max(Math.abs(Math.cos(t)),Math.abs(Math.sin(t)));let d=((t-Math.PI/4)%D60+D60)%D60;if(d>D30)d-=D60;const rh=rin/Math.cos(d);const k=rh/rs;p.setXY(i,x*k,y*k);}
 p.needsUpdate=true;g.computeVertexNormals();return g;};
// bend a tile so it follows the surface S(u,v) -> {p,n} over the cell's span
const warpCache=new Map();
function surfWarp(S,u0,v0,du,dv){return a=>{const inv=new gt().copy(a.matrix).invert();return geo=>{const g=geo.clone(),p=g.attributes.position,q=new P();g.computeBoundingBox();const bb=g.boundingBox,W=bb.max.x-bb.min.x,Hh=bb.max.y-bb.min.y;
  for(let i=0;i<p.count;i++){const x=p.getX(i)/W,y=p.getY(i)/Hh,z=p.getZ(i);const s=S(u0+x*du,v0+y*dv);q.copy(s.n).multiplyScalar(z).add(s.p).applyMatrix4(inv);p.setXYZ(i,q.x,q.y,q.z);}
  p.needsUpdate=true;g.computeVertexNormals();return g;};};}
// ---------- layouts: every cell gets a position, an orientation and a size, tile pitch is about 1
function layout(b,colors){const n=b.n,f=b.f,cells=[],frame=[];const tint=i=>colors[b.reg[i]];
 if(f===0){ // Rosett: rings from the hub outwards, sectors around
  const D=146/n,R0=47;
  for(let i=0;i<n*n;i++){const r=Math.floor(i/n),c=i%n,R=(R0+146*r/n+D/2)/D,h=TAU/n,w=TAU*c/n+h/2;
   const p=new P(R*Math.sin(w),R*Math.cos(w),0),tx=new P(Math.cos(w),-Math.sin(w),0),ty=new P(Math.sin(w),Math.cos(w),0);
   const S=(u,v)=>({p:new P(v*Math.sin(u),v*Math.cos(u),0),n:new P(0,0,1)});
   cells.push(cellOf(i,r,c,b.reg[i],tint(i),p,tx,ty,new P(0,0,1),1,1,surfWarp(S,w,R,h-.13/R,.9)));}
  const Rin=R0/D,Rout=(R0+146)/D;
  return {cells,kind:'disc',Rin,Rout,size:Rout+.6,spin:false};}
 if(f===1){ // Bikube: hexagonal cells
  const R=366/(Math.sqrt(3)*(1.5*n-.5)),k=1/(Math.sqrt(3)*R*1.13);let maxr=0;
  for(let i=0;i<n*n;i++){const r=Math.floor(i/n),c=i%n,u=c-(n-1)/2,v=r-(n-1)/2;
   let x=1.5*R*u,y=-Math.sqrt(3)*R*(v+u/2);const cx=1.13*(.965925826*x-.258819045*y),cy=1.13*(.258819045*x+.965925826*y);
   const p=new P(cx*k,cy*k,0);maxr=Math.max(maxr,p.length());cells.push(cellOf(i,r,c,b.reg[i],tint(i),p,new P(1,0,0),new P(0,1,0),new P(0,0,1),1,1,hexWarp));}
  return {cells,kind:'hex',size:maxr+.75,spin:false};}
 if(f===2){ // Möbius: columns run along the band, rows across it, with half a twist
  const w=n/2*1.0,R=w*1.32,Pm=(u,v)=>new P((R+v*Math.cos(u/2))*Math.cos(u),v*Math.sin(u/2),(R+v*Math.cos(u/2))*Math.sin(u));
  for(let i=0;i<n*n;i++){const r=Math.floor(i/n),c=i%n,u=(c+.5)/n*TAU,v=(.5-(r+.5)/n)*2*w,e=1e-3;
   const p=Pm(u,v),pu=Pm(u+e,v).sub(Pm(u-e,v)),pv=Pm(u,v+e).sub(Pm(u,v-e)),nn=new P().crossVectors(pu,pv);
   const S=(uu,vv)=>{const q=Pm(uu,vv),a1=Pm(uu+e,vv).sub(Pm(uu-e,vv)),a2=Pm(uu,vv+e).sub(Pm(uu,vv-e));return {p:q,n:new P().crossVectors(a1,a2).normalize()};};
   cells.push(cellOf(i,r,c,b.reg[i],tint(i),p,pu,pv,nn,1,1,surfWarp(S,u,v,TAU/n*.93,2*w/n*.9)));}
  return {cells,kind:'mobius',w,R,Pm,size:R+w+.8,spin:true};}
 // Torus: columns around the ring, rows around the tube
 const r0=n/TAU*1.04,R=r0*1.75,Pt=(u,v)=>new P((R+r0*Math.cos(v))*Math.cos(u),r0*Math.sin(v),(R+r0*Math.cos(v))*Math.sin(u));
 for(let i=0;i<n*n;i++){const r=Math.floor(i/n),c=i%n,u=-(c+.5)/n*TAU,v=Math.PI/2-(r+.5)/n*TAU+Math.PI*.35,e=1e-3;
  const p=Pt(u,v),pu=Pt(u+e,v).sub(Pt(u-e,v)),pv=Pt(u,v+e).sub(Pt(u,v-e)),out=new P(Math.cos(v)*Math.cos(u),Math.sin(v),Math.cos(v)*Math.sin(u));
  let nn=new P().crossVectors(pu,pv);if(nn.dot(out)<0)pv.negate();nn=out;
  const S=(uu,vv)=>({p:Pt(uu,vv),n:new P(Math.cos(vv)*Math.cos(uu),Math.sin(vv),Math.cos(vv)*Math.sin(uu))});const sgn=new P().crossVectors(Pt(u+e,v).sub(Pt(u-e,v)),Pt(u,v+e).sub(Pt(u,v-e))).dot(out)<0?-1:1;
  cells.push(cellOf(i,r,c,b.reg[i],tint(i),p,pu,pv,nn,1,1,surfWarp(S,u,v,TAU/n*.92,sgn*TAU/n*.9)));}
 return {cells,kind:'torus',R,r0,Pt,size:R+r0+.8,spin:true};}
// ---------- frames in brass and dark glass
const brass=()=>new Dt({color:0xc9974a,metalness:1,roughness:.26,envMapIntensity:1.1});
const dark=()=>new Dt({color:0x0a0d14,metalness:.25,roughness:.55,envMapIntensity:.35});
function frame(L,g){
 if(L.kind==='disc'){const back=new Qe(new Ao(L.Rout+.35,128),dark());back.position.z=-.2;g.add(back);
  for(const [r,t] of [[L.Rout+.32,.09],[L.Rin-.2,.08],[L.Rout+.12,.025]]){const m=new Qe(new ei(r,t,14,160),brass());m.position.z=-.08;g.add(m);}
  const hub=new Qe(new Ao(L.Rin-.25,64),new Dt({color:0x1a120a,metalness:.9,roughness:.3,envMapIntensity:1}));hub.position.z=-.05;g.add(hub);
  for(let k=0;k<L.cells.length/ (L.cells.length**.5);k++){}
 }
 if(L.kind==='hex'){const sm=dark(),gm=brass(),sg=new Ao(.53,6),rg=new ei(.53,.022,6,6);
  for(const c of L.cells){const s=new Qe(sg,sm);s.position.copy(c.anchor.position);s.position.z=-.12;s.rotation.z=Math.PI/4-D30+D30;g.add(s);const rr=new Qe(rg,gm);rr.position.copy(s.position);rr.position.z=-.06;rr.rotation.z=s.rotation.z;g.add(rr);}}
 if(L.kind==='mobius'){const N=320,M=8,pos=[],idx=[];for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const u=i/N*TAU,v=(j/M-.5)*2*(L.w+.18);const p=L.Pm(u,v);pos.push(p.x,p.y,p.z);}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b2=a+M+1;idx.push(a,b2,a+1,b2,b2+1,a+1);}
  const bg=new Tt();bg.setAttribute('position',new rt(pos,3));bg.setIndex(idx);bg.computeVertexNormals();
  const m=dark();m.side=2;const band=new Qe(bg,m);band.scale.setScalar(.985);g.add(band);
  const pts=[];for(let i=0;i<=400;i++){const u=i/400*2*TAU;pts.push(L.Pm(u,L.w+.2));}
  g.add(new Qe(new Ql(new Y2(pts,true),600,.07,10,true),brass()));}
 if(L.kind==='torus'){const core=new Qe(new ei(L.R,L.r0-.18,64,160),dark());core.rotation.x=Math.PI/2;g.add(core);
  for(const s of[-1,1]){}
 }
}
// ---------- environment and view
function env(R){const pm=new _l(R),s=new jl();const mk=(c,x,y,z,sx,sy)=>{const m=new Qe(new ni(sx,sy),new Xn({color:c,side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m);};
 s.background=new ze(0x07080c);mk(0xfff1dc,-6,7,6,8,5);mk(0x8fb2ff,7,2,-5,6,6);mk(0x403020,0,-8,0,14,14);mk(0xffffff,0,9,-6,4,2);
 const t=pm.fromScene(s,.04).texture;pm.dispose();return t;}
function ensure(){
 if(V)return V;
 const canvas=document.createElement('canvas');canvas.className='geo46';
 const R=new V2({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});R.toneMapping=4;R.toneMappingExposure=1.05;R.outputColorSpace='srgb';
 const scene=new jl();scene.environment=env(R);
 const cam=new Sn(32,1,.1,200);
 const root=new jt();scene.add(root);
 scene.add(new Z2(0x8a96b8,.8));const key=new ho(0xfff0dc,2.2);key.position.set(-4,6,8);scene.add(key);const rim=new ho(0x9fc0ff,1.1);rim.position.set(6,-2,-4);scene.add(rim);
 const glow=new ca(0xffd9a8,0,30,2);glow.position.set(0,0,6);scene.add(glow);
 let comp=null;R.setClearColor(0,0);
 V={canvas,R,scene,cam,root,glow,comp,yaw:0,pitch:0,q:new ti(),zk:1,pan:new Te(),dist:10,vy:0,b:null,style:null,F:null,L:null,s:null,ctx:null,run:false,last:0,press:-1,bad:{id:-1,at:-1e9},idle:0};
 const ray=new gg(),nd=new Te();let down=null;
 const pick=e=>{if(!V.F)return null;const r=canvas.getBoundingClientRect();nd.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(nd,cam);
  const hit=ray.intersectObjects(V.F.tiles.map(t=>t.me),true)[0];if(!hit)return null;let o=hit.object;while(o&&!V.F.tiles.some(t=>t.me===o))o=o.parent;return V.F.tiles.find(t=>t.me===o)?.c.id??null};
 const pts=new Map();let pinch=null;
 const clampPan=()=>{const L=V.L;if(!L)return;const lim=L.size*Math.max(0,1-.5/V.zk);V.pan.x=Math.max(-lim,Math.min(lim,V.pan.x));V.pan.y=Math.max(-lim,Math.min(lim,V.pan.y));};
 const unitsPerPx=()=>{const r=canvas.getBoundingClientRect();return 2*V.dist*Math.tan(V.cam.fov*Math.PI/360)/Math.max(1,r.height);};
 const rotBy=(dx,dy)=>{const qa=new ti().setFromAxisAngle(new P(0,1,0),dx*.0095),qb=new ti().setFromAxisAngle(new P(1,0,0),dy*.0095);V.q.premultiply(qa).premultiply(qb);};
 canvas.addEventListener('pointerdown',e=>{pts.set(e.pointerId,{x:e.clientX,y:e.clientY});try{canvas.setPointerCapture(e.pointerId)}catch(x){}V.idle=performance.now()+6000;
  if(pts.size===2){const [a,b]=[...pts.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),zk:V.zk,mx:(a.x+b.x)/2,my:(a.y+b.y)/2,px:V.pan.x,py:V.pan.y};if(down){down.moved=true;V.press=-1;}return;}
  if(!e.isPrimary)return;down={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,yaw:V.yaw,pitch:V.pitch,px:V.pan.x,py:V.pan.y,moved:false,id:pick(e),t:performance.now()};V.press=down.id??-1;});
 canvas.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});V.idle=performance.now()+6000;
  if(pinch&&pts.size>=2){const [a,b]=[...pts.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);V.zk=Math.max(1,Math.min(3.4,pinch.zk*d/Math.max(20,pinch.d)));
   const u=unitsPerPx(),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;V.pan.x=pinch.px-(mx-pinch.mx)*u;V.pan.y=pinch.py+(my-pinch.my)*u;clampPan();return;}
  if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.hypot(dx,dy)>9){down.moved=true;V.press=-1;}
  if(!down.moved)return;const L=V.L;
  if(L?.spin){rotBy(e.clientX-down.lx,e.clientY-down.ly);}
  else{const lim=.45;V.yaw=Math.max(-lim,Math.min(lim,down.yaw+dx*.006));V.pitch=Math.max(-lim,Math.min(lim,down.pitch+dy*.006));}
  down.lx=e.clientX;down.ly=e.clientY;});
 canvas.addEventListener('wheel',e=>{e.preventDefault();V.zk=Math.max(1,Math.min(3.4,V.zk*Math.exp(-e.deltaY*.0015)));clampPan();},{passive:false});
 const up=e=>{pts.delete(e.pointerId);if(pts.size<2&&pinch){pinch=null;const rest=[...pts.values()][0];if(rest){down={x:rest.x,y:rest.y,lx:rest.x,ly:rest.y,yaw:V.yaw,pitch:V.pitch,px:V.pan.x,py:V.pan.y,moved:true,id:null,t:performance.now()};return;}}if(pts.size<2)pinch=null;if(!down)return;if(pts.size&&e.type!=='pointercancel'&&!e.isPrimary)return;const d=down;down=null;V.press=-1;if(d.moved||d.id==null||e.type==='pointercancel')return;
  const el=V.el?.querySelector('[data-cell="'+d.id+'"]');if(!el)return;const before=V.s?.on.length,had=V.s?.on.includes(d.id);
  el.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  // a refused light: the module leaves the board unchanged, so the tapped cell sputters as the wrong light
  setTimeout(()=>{const s=V.s;if(s&&!s.done&&!had&&!s.on.includes(d.id)&&before===s.on.length&&!s.x.includes(d.id)){V.bad={id:d.id,at:performance.now()};}},0);};
 if(!window.__geo46reset){window.__geo46reset=1;document.addEventListener('click',e=>{if(e.target.closest?.('#p4resetview')&&V&&V.L)resetView();},true);}
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
 return V;}
// ---------- celebration: the same finale as the other families, centred on this board
const MODE_OF={original:0,J04:1,J03:2,J07:3,J01:4,J02:5,J05:6,J06:7,J08:8,J09:9};
function celebrate(){if(!window.glCP08Preview||!V)return;stopCel();
 const d=V.el.closest('dialog')||document.body,r=V.el.getBoundingClientRect(),vw=innerWidth,vh=innerHeight,cx=r.left+r.width/2,cy=r.top+r.height/2;
 const W=2*Math.max(cx,vw-cx),Hh=2*Math.max(cy,vh-cy);
 const box=document.createElement('div');box.className='geo46cel';const cv=document.createElement('canvas');cv.style.cssText=`position:absolute;left:${cx-W/2}px;top:${cy-Hh/2}px;width:${W}px;height:${Hh}px`;box.append(cv);d.append(box);
 let sel='original';try{sel=visualState67().lanternFinale.selected||'original';}catch(e){}
 let p=null;try{p=window.glCP08Preview(cv,null,{hideCube:true});p.setMode(MODE_OF[sel]??0);}catch(e){console.warn('geo46 celebration',e);box.remove();return;}
 V.cel={box,p,at:performance.now()};requestAnimationFrame(()=>box.classList.add('on'));
 const cel=V.cel;cel.timer=setTimeout(()=>{if(V?.cel!==cel)return;box.classList.remove('on');cel.timer=setTimeout(()=>{if(V?.cel===cel)stopCel();},900);},6200);}
function stopCel(){const c=V?.cel;if(!c)return;V.cel=null;clearTimeout(c.timer);try{c.p.close();}catch(e){}c.box.remove();}
function styleKey(){try{return api().styleNow();}catch(e){return 'knapp';}}
function rebuild(b,ctx){const A=api();if(V.F){A.dispose(V.F);V.F=null;}while(V.root.children.length)V.root.remove(V.root.children[0]);
 const L=layout(b,ctx.colors);V.L=L;const fr=new jt();V.root.add(fr);frame(L,fr);
 V.F=A.build(V.root,L.cells,styleKey());V.F.full=false;V.b=b;V.style=styleKey();V.doneSeen=!!V.s?.done;
 resetView();V.bad={id:-1,at:-1e9};}
function resetView(){const L=V.L;V.yaw=L.spin?-.55:0;V.pitch=L.spin?.62:.16;V.q.setFromEuler(new $n(V.pitch,V.yaw,0,'YXZ'));V.zk=1;V.pan.set(0,0);}
function frameCam(){const L=V.L,c=V.cam,W=innerWidth,H=innerHeight,r=V.el.getBoundingClientRect(),sq=Math.max(80,Math.min(r.width,r.height));c.aspect=W/H;c.setViewOffset(W,H,W/2-(r.left+r.width/2),H/2-(r.top+r.height/2),W,H);const base=L.size/Math.tan(c.fov*Math.PI/360)*(L.spin?1.05:1.02)*(H/sq),result=V.el.closest('dialog')?.classList.contains('gl47-open'),fit=base/(result?1:V.zk),px=result?0:V.pan.x,py=result?0:V.pan.y;V.dist=fit;c.position.set(px,py,fit);c.lookAt(px,py,0);c.near=fit*.05;c.far=base*4;c.updateProjectionMatrix();}
function tick(now){if(!V||!V.run)return;if(!V.canvas.isConnected){V.run=false;return;}
 const dt=V.last?Math.min(64,now-V.last):16;V.last=now;
 const s=V.s,b=V.b,ctx=V.ctx,A=api();if(!s||!b||!A){requestAnimationFrame(tick);return;}
 if(V.style!==styleKey())rebuild(b,ctx);
 const spin=!!V.L.spin&&now>V.idle&&!!V.el.closest('dialog')?.classList.contains('gl47-open');
 if(V.L.spin){if(spin)V.q.premultiply(new ti().setFromAxisAngle(new P(0,1,0),dt*.00006));V.root.quaternion.copy(V.q);}
 else{V.root.rotation.order='YXZ';V.root.rotation.set(V.pitch,V.yaw,0);}
 const bad=V.bad,badLeft=1600-(now-bad.at);
 if(s.done&&!V.doneSeen){V.doneSeen=true;celebrate();}if(!s.done)V.doneSeen=false;
 let g=1;try{g=GLR4Brightness.gain(glR4BrightnessValue()/100,false)}catch(e){}
 // step 36: the board's place is read at most twice a second, not in every frame
 if(!V.rect||now-V.rectAt>500){V.rect=V.el.getBoundingClientRect();V.rectAt=now;}const r=V.rect;
 const sig=[V.q.x,V.q.y,V.q.z,V.q.w,V.pitch,V.yaw,V.zk,V.pan.x,V.pan.y,innerWidth,innerHeight,r.left,r.top,r.width,r.height,s.on.join(),s.x.join(),bad.id,V.press,!!s.done,g,V.style].join('|');
 // nothing changed and nothing animates: no update, no camera, no drawing
 if(sig===V.sig&&!spin&&!V.cel&&badLeft<=0&&!A.busy?.(V.F,now)){requestAnimationFrame(tick);return;}
 V.sig=sig;
 // which cells the lights block, worked out once per set of lights
 const key=s.on.join();if(V.blkKey!==key||V.blkB!==b){V.blkKey=key;V.blkB=b;V.blk=new Map();}
 const blocked=i=>{let v=V.blk.get(i);if(v===undefined){v=!!ctx.blocked(b,s.on,i);V.blk.set(i,v);}return v;};
 const on=new Set(s.on),xs=new Set(s.x);
 const getS=c=>{const i=c.id,o=on.has(i),blk=!o&&blocked(i);return {on:o,complete:false,cross:xs.has(i)||blk,inv:i===bad.id&&badLeft>0?Math.min(1,badLeft/300):0,dim:!o&&(xs.has(i)||blk)?1:0,hold:V.press===i};};
 try{A.update(V.F,now,dt,getS,!!s.done,false);}catch(e){console.warn('geo46',e);}
 V.glow.intensity=s.done?3:0;
 const pr=Math.min(devicePixelRatio,1.5),W=Math.round(innerWidth*pr),Hh=Math.round(innerHeight*pr);if(V.canvas.width!==W||V.canvas.height!==Hh){V.R.setSize(W,Hh,false);}
 V.R.toneMappingExposure=1.15*g;
 frameCam();
 if(V.comp)V.comp.render();else V.R.render(V.scene,V.cam);
 requestAnimationFrame(tick);}
function show(el,b,s,zoom,ctx){
 if(!api()||!window.WebGL2RenderingContext)return false;
 try{ensure();V.el=el;V.s=s;V.ctx=ctx;if(V.L&&V.zoom!==!!zoom){V.zk=zoom?2:1;V.pan.set(0,0);}V.zoom=!!zoom;
  if(V.b!==b||!V.F)rebuild(b,ctx);
  el.prepend(V.canvas);el.classList.add('geo46on');
  if(!V.run){V.run=true;V.last=0;requestAnimationFrame(tick);}
  return true;}catch(e){console.warn('Glasslight geo46 fallback',e);el.classList.remove('geo46on');return false;}}
function release(){if(!V)return;stopCel();V.run=false;try{if(V.F)api()?.dispose(V.F);V.R.dispose();V.R.forceContextLoss();}catch(e){}V=null;}
// ---------- family previews: render the real 3D board once and cache it as an image
const thumbs=new Map(),pending=new Set();let thumbBusy=false;
const tkey=f=>'Glasslight.geo46art.v1.'+f+'.'+styleKey();
function thumbSrc(f){const k=tkey(f);if(thumbs.has(k))return thumbs.get(k);try{const v=localStorage.getItem(k);if(v){thumbs.set(k,v);return v;}}catch(e){}
 pending.add(f);schedule();return null;}
function schedule(){if(thumbBusy||!pending.size)return;thumbBusy=true;(window.requestIdleCallback||setTimeout)(()=>{const f=pending.values().next().value;pending.delete(f);
  try{const url=renderThumb(f);if(url){const k=tkey(f);thumbs.set(k,url);try{localStorage.setItem(k,url);}catch(e){}
   document.querySelectorAll('img[data-geo46-art="'+f+'"]').forEach(im=>{im.src=url;im.classList.add('geo46art');});}}catch(e){console.warn('geo46 thumb',e);}
  thumbBusy=false;setTimeout(schedule,60);},{timeout:900});}
function renderThumb(f){const A=api(),G=window.geo36;if(!A||!G?.board)return null;const b=G.board(f),colors=G.colors;
 const S=560,canvas=document.createElement('canvas');const R=new V2({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});R.setPixelRatio(1);R.setSize(S,S,false);R.toneMapping=4;R.toneMappingExposure=1.08;R.outputColorSpace='srgb';R.setClearColor(0,0);
 const scene=new jl();scene.environment=env(R);scene.add(new Z2(0x8a96b8,.55));const key=new ho(0xfff0dc,2.3);key.position.set(-4,6,8);scene.add(key);const rim=new ho(0x9fc0ff,1.1);rim.position.set(6,-2,-4);scene.add(rim);
 const root=new jt();scene.add(root);const L=layout(b,colors);const fr=new jt();root.add(fr);frame(L,fr);
 const F=A.build(root,L.cells,styleKey());F.full=false;const getS=()=>({on:false,complete:false,cross:false,inv:0,dim:0,hold:false});
 const now=performance.now();A.update(F,now,16,getS,false,false);A.update(F,now+16,16,getS,false,false);
 root.rotation.order='YXZ';root.rotation.set(L.spin?.62:.42,L.spin?-.55:0,0);
 const cam=new Sn(30,1,.1,300),fit=L.size/Math.tan(15*Math.PI/180)*(L.spin?1.0:.98);cam.position.set(0,0,fit);cam.lookAt(0,0,0);cam.near=fit*.05;cam.far=fit*4;cam.updateProjectionMatrix();
 R.render(scene,cam);let url=canvas.toDataURL('image/webp',.9);if(!url.startsWith('data:image/webp'))url=canvas.toDataURL('image/png');
 try{A.dispose(F);scene.traverse(o=>{o.geometry?.dispose?.();});R.dispose();R.forceContextLoss();}catch(e){}
 return url;}
// CP48 miniature award, using the same polished glass material and tile mesh as the game.
const medalCache48=new Map();
function medalSrc(f,rank){
 const key=f+':'+rank;if(medalCache48.has(key))return medalCache48.get(key);
 const A=api();if(!A||!window.WebGL2RenderingContext)return null;
 const color=[0,0xbc8159,0xbfcddb,0xe5b960][rank];if(!color)return null;
 let R,F;
 try{
  const cv=document.createElement('canvas');R=new V2({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});R.setPixelRatio(1);R.setSize(160,160,false);R.toneMapping=4;R.toneMappingExposure=1.15;R.outputColorSpace='srgb';R.setClearColor(0,0);
  const scene=new jl(),root=new jt();scene.add(root);
  scene.add(new Z2(0x9daac8,.77));const light=new ho(0xfff1da,2.2);light.position.set(-3,5,6);scene.add(light);const fill=new ho(0xd6e5ff,.9);fill.position.set(5,-1,4);scene.add(fill);
  const anchor=new jt();anchor.updateMatrix();
  const c={id:0,row:0,col:0,region:0,tint:new ze(color),anchor,geo46:{sx:1,sy:1,warp:null}};
  if(f===17)c.geo46.warp=hexWarp();
  else c.geo46.warp=geo=>{
   const g=geo.clone(),p=g.attributes.position;
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    let X=x,Y=y,Z=z;
    if(f===16){ // annular glass sector
     const ang=x*1.45,r=1+y*.75;X=r*Math.sin(ang);Y=r*Math.cos(ang)-1;Z=z*.72;
    }else if(f===18){ // twisting section of the Möbius ribbon
     const a=x*1.35;X=x*1.22;Y=y*Math.cos(a)-z*Math.sin(a);Z=y*Math.sin(a)+z*Math.cos(a);
    }else if(f===19){ // curved toroidal tile
     const a=x*1.12,b=y*1.38,r=.84+.29*Math.cos(b)+z;X=r*Math.sin(a);Y=.67*Math.sin(b);Z=r*Math.cos(a)-1.13;
    }else if(f===6){Z=z*2.25;}
    else if(f===3){const a=x*1.3,r=.78+z;X=r*Math.sin(a);Y=y;Z=r*Math.cos(a)-.78;}
    else if(f===7){const a=x*1.28,b=y*1.28,r=.76+z;X=r*Math.cos(b)*Math.sin(a);Y=r*Math.sin(b);Z=r*Math.cos(b)*Math.cos(a)-.76;}
    else if(f===2||f===4||f===5){X=x*.82;Y=y*1.12;Z=z*.75;if(f===4)X+=y*.15;if(f===5)X+=Math.abs(y)*.10;}
    else if(f===1){X=x+y*.18;Y=y*(.95-.16*Math.max(0,x));Z=z*.72;}
    else {Z=z*.72;}
    p.setXYZ(i,X,Y,Z);
   }
   p.needsUpdate=true;g.computeVertexNormals();return g;
  };
  F=A.build(root,[c],'knapp');F.full=false;
  // Leave the polished, real tile surface intact and add restrained internal light.
  for(const t of F.tiles){t.m.color.copy(t.col).multiplyScalar(.88);t.m.emissive.copy(t.col);t.m.emissiveIntensity=.25;t.m.clearcoatRoughness=.12;t.optics[0]=.12;}
  root.rotation.order='YXZ';root.rotation.set(f===6?.48:.26,f===6?-.54:-.24,f===16?-.15:0);
  const cam=new Sn(31,1,.1,20),mesh=F.tiles[0].me;root.updateMatrixWorld(true);mesh.geometry.computeBoundingSphere();const sphere=mesh.geometry.boundingSphere,center=mesh.localToWorld(sphere.center.clone()),distance=sphere.radius/Math.sin(31*Math.PI/360)*1.12;cam.position.copy(center).add(new P(0,0,distance));cam.lookAt(center);
  R.render(scene,cam);const gl=R.getContext(),pixels=new Uint8Array(160*160*4);gl.readPixels(0,0,160,160,gl.RGBA,gl.UNSIGNED_BYTE,pixels);let visible=false;for(let i=3;i<pixels.length;i+=4){if(pixels[i]>32){visible=true;break;}}if(!visible)return null;const url=cv.toDataURL('image/png');medalCache48.set(key,url);return url;
 }catch(e){console.warn('Glasslight award material',e);return null;}
 finally{try{if(F)A.dispose(F);if(R){R.dispose();R.forceContextLoss();}}catch(e){}}
}

return {show,release,thumbSrc,stopCel,medalSrc,_v:()=>V};
})();
