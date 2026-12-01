// One WorldScene and WebGL context. Authored assets are driven exclusively by the P3 snapshot.
// World layers live in world coordinates behind the lantern, so camera moves produce real parallax.
// The old procedural scene remains only as a clearly labelled missing-package diagnostic.
import {Scene,PerspectiveCamera,WebGLRenderer,Color,Group,Mesh,BoxGeometry,MeshBasicMaterial,PlaneGeometry,DoubleSide,BackSide,Raycaster,Vector2,Vector3,TextureLoader,SRGBColorSpace,AmbientLight,DirectionalLight,MeshPhysicalMaterial,CanvasTexture,PMREMGenerator,SphereGeometry,TubeGeometry,QuadraticBezierCurve3,AdditiveBlending} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {creativeSlots as art,creativeAvailable,creativePartial,sites} from './p3-creative.js';

const REF_Z=5,MAX_CAM_Z=8.6;
// World depth of each authored layer, back to front. The windows layer and every permanent site
// overlay share one depth and one scale so they always stay pixel-aligned with each other.
const LAYER_Z=[-40,-34,-29,-24,-21,-17,-16.8,-10];
const WINDOWS=6;

function glowTexture(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'#fff6dc');r.addColorStop(.35,'#ffc878aa');r.addColorStop(1,'#ffb05000');g.fillStyle=r;g.fillRect(0,0,64,64);return new CanvasTexture(c);}
function cursorTexture(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.lineWidth=9;g.strokeStyle='#fff';g.shadowColor='#000';g.shadowBlur=6;const r=14;g.beginPath();g.roundRect(8,8,112,112,r);g.stroke();return new CanvasTexture(c);}
// Fine, irregular surface variation for hand-made glass. Procedural, no external resource.
function surfaceTexture(){
 const size=128,c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),img=g.createImageData(size,size);
 let s=1234567;const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
 const field=Array.from({length:size*size},()=>rnd());
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){let v=0;for(const [dx,dy,w] of [[0,0,.4],[1,0,.15],[-1,0,.15],[0,1,.15],[0,-1,.15]])v+=field[((y+dy+size)%size)*size+(x+dx+size)%size]*w;const o=(y*size+x)*4,l=Math.round(96+v*70+Math.sin(x*.21+y*.13)*10);img.data[o]=img.data[o+1]=img.data[o+2]=l;img.data[o+3]=255;}
 g.putImageData(img,0,0);const t=new CanvasTexture(c);return t;
}
// Reflection source for glass: a cool dusk sky with a few warm window-like lights.
function environment(renderer){
 const env=new Scene(),dome=new Mesh(new SphereGeometry(20,24,12),new MeshBasicMaterial({color:'#2b3d54',side:BackSide}));env.add(dome);
 const lit=(x,y,z,w,h,col)=>{const m=new Mesh(new PlaneGeometry(w,h),new MeshBasicMaterial({color:col,side:DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m);};
 lit(-6,3,8,3,4,'#ffd9a0');lit(7,2,5,2,3,'#ffe8c4');lit(0,10,-4,10,2,'#9fb7d6');lit(0,-8,0,14,4,'#e8eef5');
 const gen=new PMREMGenerator(renderer),rt=gen.fromScene(env,.03);gen.dispose();
 env.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
 return rt;
}

export function createP3World(canvas,{onCell=()=>{},onFace=()=>{},inspect=false}={}){
 const scene=new Scene();scene.background=new Color('#141e2a');
 const renderer=new WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
 const camera=new PerspectiveCamera(45,1,.1,120);camera.position.set(0,2,8);camera.lookAt(0,1.05,0);
 const root=new Group();scene.add(root);
 const authored=creativeAvailable;let failed=creativePartial,loaded=0,pending=0;
 const textures=new Map(),canvasTextures=[],planes=[],sitePlanes=new Map(),readyCallbacks=[];
 let mountedModels=0,mountStart=0,previousWorld=null,lastRenderMs=0,drawn=false;
 const faceGroups=[];let pulseStart=0,pulseLevel=0,mountIndex=-1,maskPlane=null,maskUrl=null,spinStart=0,spinTurns=0,milestone='normal',insets={top:0,bottom:0};
 const updateStatus=()=>{canvas.dataset.models=String(mountedModels);canvas.dataset.creative=failed?'error':!authored?'missing':pending?'loading':'ready';};
 // Called only when the scene has actually been drawn with every requested resource available
 // (or the fallback state is final), so "board ready" matches a playable primary surface.
 function flushReady(){if(!drawn||(pending&&!failed))return;readyCallbacks.splice(0).forEach(f=>f());}
 function tex(url){if(!url)return null;if(textures.has(url))return textures.get(url);pending++;const t=new TextureLoader().load(url,()=>{pending--;loaded++;updateStatus();draw();},undefined,()=>{pending--;failed=true;updateStatus();flushReady();});t.colorSpace=SRGBColorSpace;textures.set(url,t);return t;}
 const staticGeometry=[],staticMaterial=[],dynamicGeometry=[],dynamicMaterial=[];
 function box(parent,x,y,z,w,h,d,color,dynamic=false){
  const g=new BoxGeometry(w,h,d),m=new MeshBasicMaterial({color}),o=new Mesh(g,m);
  (dynamic?dynamicGeometry:staticGeometry).push(g);(dynamic?dynamicMaterial:staticMaterial).push(m);o.position.set(x,y,z);parent.add(o);return o;
 }
 if(!authored)box(root,0,-.7,0,18,.3,10,'#25303d');
 const windows=[];
 if(!authored)for(let i=0;i<6;i++){
  const x=(i-2.5)*1.9,z=-3-(i%2)*.5;
  box(root,x,1.3,z,1.7,4,.5,i%2?'#39444c':'#313c49');
  box(root,x,3.4,z,1.85,.25,.7,'#202934');
  windows.push(box(root,x,1.6,z+.3,.62,.9,.12,'#17202b'));
 }
 // A world layer: a plane in world space that always covers the view at its own depth.
 function paper(url,z,order,visible=true){const g=new PlaneGeometry(1,1),m=new MeshBasicMaterial({map:tex(url),transparent:order!==0,depthWrite:false,side:DoubleSide});const o=new Mesh(g,m);o.userData.z=z;o.position.z=z;o.renderOrder=order;o.visible=visible;scene.add(o);planes.push(o);staticGeometry.push(g);staticMaterial.push(m);return o;}
 if(authored){
  const env=[art.environment.sky,...art.environment.background,...art.environment.buildings,art.environment.foreground];
  env.forEach((url,i)=>paper(url,LAYER_Z[i],i));
  sites.forEach((id,i)=>sitePlanes.set(id,paper(art.worldChanges[id],LAYER_Z[WINDOWS]+.02,8+i,false)));
  maskPlane=paper(null,LAYER_Z[WINDOWS]+.03,15,false);maskPlane.material.color.set('#ffd99a');maskPlane.material.opacity=0;
  scene.add(new AmbientLight('#c9d7e7',1.6));const key=new DirectionalLight('#ffd7a2',3);key.position.set(3,5,7);scene.add(key);
  scene.environment=environment(renderer).texture;
 }
 const surface=authored?surfaceTexture():null;if(surface)canvasTextures.push(surface);
 const glow=authored?glowTexture():null;if(glow)canvasTextures.push(glow);
 const projectionGeometry=new PlaneGeometry(4,3);
 const projectionMaterial=new MeshBasicMaterial({color:authored?'#ffffff':'#f4bf70',map:authored?tex(art.projection.reversible):null,transparent:true,opacity:0,depthWrite:false,side:DoubleSide});
 staticGeometry.push(projectionGeometry);staticMaterial.push(projectionMaterial);
 const projection=new Mesh(projectionGeometry,projectionMaterial);projection.rotation.x=-Math.PI/2;projection.position.set(0,-.89,0);scene.add(projection);
 const lantern=new Group();root.add(lantern);lantern.position.set(0,1.05,0);
 let meshCells=[],facePanels=[],boardId=null,activeFace=0,faceCount=1,lastSnapshot=null,animation=0,targetAngle=0,targetZ=8,disposed=false,relationMesh=null;
 const ray=new Raycaster(),pointer=new Vector2();
 const modelRoot=new Group();lantern.add(modelRoot);
 const cursorMaterial=new MeshBasicMaterial({map:authored||true?cursorTexture():null,transparent:true,depthTest:false,depthWrite:false,color:'#ffe3b0'});canvasTextures.push(cursorMaterial.map);
 const cursorMesh=new Mesh(new PlaneGeometry(1,1),cursorMaterial);cursorMesh.renderOrder=40;cursorMesh.visible=false;staticGeometry.push(cursorMesh.geometry);staticMaterial.push(cursorMaterial);
 if(authored){for(const [key,url] of Object.entries({housing:art.geometry.housing,post:art.geometry.post})){pending++;new GLTFLoader().load(url,g=>{pending--;if(disposed){g.scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.();});return;}mountedModels++;modelRoot.add(g.scene);updateStatus();draw();},undefined,()=>{pending--;failed=true;updateStatus();flushReady();});}updateStatus();}
 function overlay(parent,url,size,order){const g=new PlaneGeometry(size,size),m=new MeshBasicMaterial({map:tex(url),transparent:true,depthWrite:false,side:DoubleSide,polygonOffset:true,polygonOffsetFactor:-order,polygonOffsetUnits:-order});const o=new Mesh(g,m);o.position.z=.035+order*.002;o.renderOrder=20+order;parent.add(o);dynamicGeometry.push(g);dynamicMaterial.push(m);return o;}
 function clearLantern(){
  cursorMesh.removeFromParent();relationMesh=null;
  dynamicGeometry.splice(0).forEach(g=>g.dispose());dynamicMaterial.splice(0).forEach(m=>m.dispose());
  lantern.clear();lantern.add(modelRoot);meshCells=[];facePanels=[];faceGroups.length=0;
 }
 // The solved pattern of an earlier lantern, painted from the player's own saved cells.
 const solvedTextures=new Map();
 function solvedTexture(entry){
  if(solvedTextures.has(entry.id))return solvedTextures.get(entry.id);
  const size=256,c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),n=entry.n,cs=size/n;
  g.fillStyle='#e9d9b4';g.fillRect(0,0,size,size);
  for(let r=0;r<n;r++)for(let q=0;q<n;q++){const i=r*n+q,reg=entry.reg[i];if(reg<0)continue;g.fillStyle='hsl('+((reg*73+190)%360)+' 26% 42%)';g.fillRect(q*cs,r*cs,cs,cs);}
  g.strokeStyle='#4d3d2e';g.lineWidth=5;g.lineCap='square';
  for(let r=0;r<n;r++)for(let q=0;q<n;q++){const i=r*n+q;if(entry.reg[i]<0)continue;const x=q*cs,y=r*cs;
   if(r===0||entry.reg[i-n]!==entry.reg[i]){g.beginPath();g.moveTo(x,y);g.lineTo(x+cs,y);g.stroke();}
   if(q===0||entry.reg[i-1]!==entry.reg[i]){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+cs);g.stroke();}
   if(r===n-1){g.beginPath();g.moveTo(x,y+cs);g.lineTo(x+cs,y+cs);g.stroke();}
   if(q===n-1){g.beginPath();g.moveTo(x+cs,y);g.lineTo(x+cs,y+cs);g.stroke();}}
  for(let i=0;i<n*n;i++)if(entry.cells[i]===3){const x=(i%n+.5)*cs,y=(Math.floor(i/n)+.5)*cs,r=g.createRadialGradient(x,y,2,x,y,cs*.46);r.addColorStop(0,'#fff4cf');r.addColorStop(.5,'#ffc46a');r.addColorStop(1,'#ffb05000');g.fillStyle=r;g.fillRect(x-cs/2,y-cs/2,cs,cs);}
  g.strokeStyle='#4d3d2e';g.lineWidth=8;g.strokeRect(0,0,size,size);
  const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;canvasTextures.push(t);solvedTextures.set(entry.id,t);return t;
 }
 function makeBoard(board){
  clearLantern();boardId=board.id;faceCount=board.k;
  const width=1.7,radius=authored?art.geometry.radius:board.k>2?width/(2*Math.tan(Math.PI/board.k)):.85,cell=width/board.n;
  if(!authored)box(lantern,0,-.94,0,2.0,.13,2.0,'#776454',true);
  if(!authored)box(lantern,0,.94,0,2.0,.13,2.0,'#776454',true);
  // For the first three single panes, the remaining frame is visible from the first minute.
  const frames=board.k===1?3:board.k;
  for(let f=0;f<frames;f++){
   const group=new Group(),angle=f*2*Math.PI/frames;
   group.rotation.y=angle;group.position.set(Math.sin(angle)*radius,0,Math.cos(angle)*radius);group.updateMatrix();lantern.add(group);faceGroups.push(group);
   if(!authored)box(group,-width/2,0,0,.08,1.85,.08,'#776454',true);
   if(!authored)box(group,width/2,0,0,.08,1.85,.08,'#776454',true);
   if(!authored)box(group,0,width/2,0,width,.08,.08,'#776454',true);
   if(!authored)box(group,0,-width/2,0,width,.08,.08,'#776454',true);
   if(f>=board.k){const pane=box(group,0,0,0,width-.1,width-.1,.045,'#344653',true);if(authored){pane.material.map=tex(art.glass.empty[f]);pane.material.color.set('#ffffff');}facePanels.push(pane);continue;}
   const leadParts=[];function lead(x,y,w,h){const g=new BoxGeometry(w,h,.045);g.translate(x,y,.067);leadParts.push(g);}
   for(let r=0;r<board.n;r++)for(let c=0;c<board.n;c++){
    const i=f*board.n*board.n+r*board.n+c;
    if(authored){const x=(c+.5)*cell-width/2,y=width/2-(r+.5)*cell;if(c===0||board.reg[i]!==board.reg[i-1])lead(x-cell/2,y,.034,cell+.01);if(r===0||board.reg[i]!==board.reg[i-board.n])lead(x,y+cell/2,cell+.01,.034);if(c===board.n-1)lead(x+cell/2,y,.034,cell+.01);if(r===board.n-1)lead(x,y-cell/2,cell+.01,.034);}
    const o=box(group,(c+.5)*cell-width/2,width/2-(r+.5)*cell,.02,cell-.018,cell-.018,.055,'#344653',true);
    o.userData={cell:i,face:f};
    if(authored){
     // Glass: low roughness and a strong clearcoat over an environment reflection, with fine
     // surface variation and a warm emissive that is raised only when a light is placed.
     const glassMaterial=new MeshPhysicalMaterial({map:tex(art.glass.empty[board.reg[i]%8]),color:'#ffffff',roughness:.2,metalness:0,clearcoat:1,clearcoatRoughness:.07,envMapIntensity:1.15,ior:1.5,specularIntensity:1,bumpMap:surface,bumpScale:.8,emissive:'#ffa650',emissiveIntensity:0});
     o.material=glassMaterial;dynamicMaterial.push(glassMaterial);
     o.userData.overlays={frost:overlay(o,art.glass.frost[i%4],cell-.018,1),light:overlay(o,art.glass.lit,cell-.018,2),given:overlay(o,art.glass.given,cell-.018,3),conflict:overlay(o,art.glass.conflict,cell-.018,4),hint:overlay(o,art.glass.hint,cell-.018,5)};
     Object.values(o.userData.overlays).forEach(x=>x.visible=false);
    }
    meshCells.push(o);
   }
   if(leadParts.length){const g=mergeGeometries(leadParts),m=new MeshBasicMaterial({map:tex(art.glass.lead),color:'#635244'});leadParts.forEach(x=>x.dispose());dynamicGeometry.push(g);dynamicMaterial.push(m);group.add(new Mesh(g,m));}
  }
 }
 // The neighbouring-face deduction as one physical relation: cause light -> corner -> affected pane.
 function localPosition(o){return o.position.clone().applyMatrix4(o.parent.matrix);}
 function setRelation(rel){
  if(relationMesh){relationMesh.removeFromParent();relationMesh.geometry.dispose();relationMesh.material.dispose();relationMesh=null;}
  if(!rel)return;
  const a=meshCells.find(o=>o.userData.cell===rel.cause),b=meshCells.find(o=>o.userData.cell===rel.target);if(!a||!b)return;
  const pa=localPosition(a),pb=localPosition(b),mid=pa.clone().add(pb).multiplyScalar(.5),out=new Vector3(mid.x,0,mid.z).normalize().multiplyScalar(.22);
  const curve=new QuadraticBezierCurve3(pa.clone().setZ(pa.z),mid.add(out),pb);
  const g=new TubeGeometry(curve,24,.022,6,false),m=new MeshBasicMaterial({color:'#ffe0a0',transparent:true,opacity:.95,depthTest:false,blending:AdditiveBlending});
  relationMesh=new Mesh(g,m);relationMesh.renderOrder=45;lantern.add(relationMesh);
  const ring=(p)=>{const s=new Mesh(new SphereGeometry(.05,10,8),m);s.position.copy(p);relationMesh.add(s);s.onBeforeRender=()=>{};relationMesh.userData.extra=(relationMesh.userData.extra||[]).concat(s.geometry);};
  ring(pa);ring(pb);
 }
 function draw(){
  if(disposed)return;const t=performance.now();
  camera.lookAt(0,1.05,0);
  // Cull only faces pointing away from the camera. Raycast uses the same visible set.
  for(let f=0;f<faceGroups.length;f++){const angle=lantern.rotation.y+f*2*Math.PI/faceGroups.length;faceGroups[f].visible=Math.cos(angle)>.02;}
  renderer.render(scene,camera);lastRenderMs=performance.now()-t;drawn=true;
  canvas.dataset.drawCalls=String(renderer.info.render.calls);canvas.dataset.triangles=String(renderer.info.render.triangles);canvas.dataset.textures=String(renderer.info.memory.textures);
  canvas.dataset.parallax=String(Math.round(camera.position.x*1000)/1000);
  if(inspect){canvas.dataset.hintCells=JSON.stringify(meshCells.filter(o=>o.userData.overlays?.hint.visible===true).map(o=>o.userData.cell));const v=new Vector3();canvas.dataset.hitTargets=JSON.stringify(meshCells.filter(o=>o.parent.visible&&o.userData.face===activeFace).map(o=>{o.getWorldPosition(v);v.project(camera);return {cell:o.userData.cell,x:(v.x+1)/2,y:(1-v.y)/2};}));canvas.dataset.relation=relationMesh?'1':'0';}
  flushReady();
 }
 // World layers scale with their own distance, measured from the farthest camera position, so the
 // frame is always covered; nearer layers then move more as the camera moves (parallax).
 function layoutPlanes(){
  const tanHalf=Math.tan(camera.fov*Math.PI/360);
  for(const o of planes){
   const z=o.userData.z,farthest=MAX_CAM_Z-z,height=Math.max(2*farthest*tanHalf*1.12,2*farthest*tanHalf*camera.aspect*1.16*2);
   o.scale.set(height/2,height,1);
   const lineOfSight=2+(1.05-2)*(REF_Z-z)/REF_Z;o.position.y=lineOfSight+height*.04;
  }
 }
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;
  // Frame the lantern in the band between the caption and the dock.
  camera.setViewOffset(w,h,0,(insets.bottom-insets.top)/2,w,h);camera.updateProjectionMatrix();
  layoutPlanes();if(lastSnapshot)render(lastSnapshot);else draw();
 }
 const observer=new ResizeObserver(resize);observer.observe(canvas);updateStatus();
 function animate(){
  if(disposed)return;const now=performance.now();
  const da=targetAngle-lantern.rotation.y,dz=targetZ-camera.position.z;
  const elapsed=mountStart?now-mountStart:350;const mount=Math.min(1,elapsed/350);for(let i=0;i<facePanels.length;i++)facePanels[i].position.y=i===mountIndex?(1-mount)*.35:0;
  const dur=pulseLevel>=4?(milestone==='finale'?1500:milestone==='lantern'?1100:750):220;
  const pulse=pulseStart?Math.max(0,1-(now-pulseStart)/dur):0;
  projection.scale.setScalar(1+pulse*(pulseLevel>=4?(milestone==='normal'?.18:.4):.05));
  if(maskPlane){maskPlane.visible=pulse>0&&pulseLevel===5&&!!maskUrl;maskPlane.material.opacity=pulse*(milestone==='normal'?.2:.38);}
  // Milestone turn: a full lantern turn for the finished lantern and the finale.
  let spin=0;if(spinStart){const p=Math.min(1,(now-spinStart)/(milestone==='finale'?2200:1500));spin=(1-Math.pow(1-p,3))*spinTurns*2*Math.PI;if(p>=1){spinStart=0;spinTurns=0;}}
  const turning=Math.abs(da)>=.002||Math.abs(dz)>=.002||spinStart!==0;
  if(!turning&&mount===1&&pulse===0){lantern.rotation.y=targetAngle;camera.position.z=targetZ;camera.position.x=sway(lantern.rotation.y);animation=0;glowWindows(1);draw();return;}
  lantern.rotation.y+=da*.22;camera.position.z+=dz*.22;lantern.rotation.y+=0;if(spinStart)lantern.rotation.y=targetAngle-spin;camera.position.x=sway(lantern.rotation.y);
  glowWindows(pulse);draw();animation=requestAnimationFrame(animate);
 }
 const sway=a=>lastSnapshot&&lastSnapshot.motion===false?0:-.2*Math.sin(a);
 // Windows layer breathes with the celebration; permanent site overlays are never altered here.
 const glowWindows=()=>{};
 function render(snapshot){
  const {world,position,board,cells,face,faces,regions,conflicts,hint,focus,view=focus?'Focus':'Discover',motion=true,rewardLevel=0,relation=null,cursor=null,mode='light',solved=[],final=false}=snapshot;
  const changed=boardId!==board.id;const newlyCommitted=previousWorld&&Object.keys(world).find(id=>world[id]&&!previousWorld[id]);const firstCommit=!!newlyCommitted;const prior=lastSnapshot;previousWorld={...world};
  milestone=final?'finale':position===3&&(firstCommit||rewardLevel>=4)?'lantern':'normal';
  if(changed){makeBoard(board);lantern.rotation.y=0;targetAngle=0;mountStart=0;mountIndex=-1;spinStart=0;}
  // Q01-Q03 mounting: each finished pane is the player's own solved pattern.
  facePanels.forEach((p,i)=>{const s=solved[i];if(s&&p.userData.solvedId!==s.id){p.userData.solvedId=s.id;p.material.map=solvedTexture(s);p.material.needsUpdate=true;}});
  if(firstCommit&&motion&&position<=2){mountStart=performance.now();mountIndex=position-1;}
  const changedCells=prior?.board.id===board.id&&cells.some((x,i)=>x!==prior.cells[i]);const newReward=rewardLevel!==prior?.rewardLevel&&rewardLevel>0;
  if(motion&&(changedCells||firstCommit||newReward)){
   pulseStart=performance.now();pulseLevel=firstCommit?5:newReward?rewardLevel:1;
   if(firstCommit&&(milestone==='lantern'||milestone==='finale')){spinStart=performance.now();spinTurns=1;}
   if(maskPlane&&pulseLevel===5){const url=art.projection.permanent[sites.indexOf(newlyCommitted||sites[position-1])];if(maskUrl&&maskUrl!==url){textures.get(maskUrl)?.dispose();textures.delete(maskUrl);}maskUrl=url;maskPlane.material.map=tex(url);maskPlane.material.needsUpdate=true;}
  }
  lastSnapshot={...snapshot,cells:[...cells]};
  activeFace=face;
  for(const [id,o] of sitePlanes)o.visible=!!world[id]||rewardLevel===5&&id===sites[position-1];
  Object.values(world).forEach((on,i)=>windows[i]?.material.color.set(on?'#f4bf70':'#17202b'));
  if(rewardLevel>=4)windows[Math.max(0,position-1)]?.material.color.set('#f4bf70');
  if(rewardLevel===5)windows.forEach(w=>w.material.color.set('#f4bf70'));
  const mountedPanes=Math.max(Number(!!world['first-window'])+Number(!!world['first-pane']),rewardLevel>=4?position:0);
  facePanels.forEach((p,i)=>{p.visible=i<Math.min(2,mountedPanes);if(!p.userData.solvedId)p.material.color.set(authored?'#ffffff':'#b38c58');else p.material.color.set('#ffffff');});
  const bad=new Set(conflicts.flatMap(x=>x.slice(0,2)));
  const completed=new Set(regions);
  const palette=new Color();
  for(const o of meshCells){
   const i=o.userData.cell,f=o.userData.face,v=cells[i],reg=board.reg[i];
   palette.setHSL(((reg*73+190)%360)/360,.28,completed.has(reg)||faces[f]? .38:.23);
   if(v===3)palette.set('#e8ae63');else if(v===1)palette.set('#9eb9c7');
   if(bad.has(i))palette.set('#a86868');
   if(hint?.focus.includes(i))palette.lerp(new Color('#ffe0a0'),.45);
   if(hint?.action?.cells.includes(i))palette.set('#fff1b8');
   if(rewardLevel>=1&&i===0)palette.set('#e8ae63');
   if(rewardLevel>=2&&reg===board.reg[0])palette.lerp(new Color('#ddba87'),.35);
   if(rewardLevel>=3&&f===face)palette.lerp(new Color('#e5c18c'),.35);
   if(authored){
    const x=o.userData.overlays;const isLit=v===3||rewardLevel>=1&&i===0;
    x.light.visible=isLit;x.frost.visible=v===1;x.given.visible=board.given.includes(i);x.conflict.visible=bad.has(i);
    x.hint.visible=Boolean(hint&&(hint.focus.includes(i)||hint.action?.cells.includes(i)));
    const neutral=completed.has(reg)||faces[f]||rewardLevel===2&&reg===board.reg[0]||rewardLevel===3&&f===face||rewardLevel===4&&f===face;
    o.material.color.set(neutral?'#ffffff':'#c4c4c4');
    // A placed light makes the glass itself glow; a completed face glows softly together.
    o.material.emissiveIntensity=isLit?(faces[f]?.55:.38):(faces[f]?.08:0);
   }else o.material.color.copy(palette);
  }
  projectionMaterial.opacity=rewardLevel>=3?.46:Math.min(authored?.68:.28,(cells.filter(v=>v===3).length/(board.k*board.n))*.16+faces.filter(Boolean).length*.035);
  // Cursor ring on the active cell, tinted by tool.
  cursorMesh.removeFromParent();
  const cursorCell=cursor===null?null:meshCells.find(o=>o.userData.cell===cursor);
  if(cursorCell){const cs=1.7/board.n*1.04;cursorMesh.scale.set(cs,cs,1);cursorMesh.position.set(0,0,.09);cursorMaterial.color.set(mode==='frost'?'#bfe3f5':'#ffe3b0');cursorCell.add(cursorMesh);cursorMesh.visible=true;}
  setRelation(relation);
  // Rotation: the active face to the front. With a seam relation, turn a little toward the
  // neighbouring face so both ends of the relation are on screen at once.
  let desired=board.k>1?-face*2*Math.PI/board.k:authored&&(view==='Celebrate'||rewardLevel>=4)?-Math.PI/3:0;
  if(board.k>1&&relation){const other=relation.to===face?relation.from:relation.to;let d=(other-face)*2*Math.PI/board.k;d=Math.atan2(Math.sin(d),Math.cos(d));desired-=Math.sign(d)*Math.min(Math.abs(d),.7);}
  const current=lantern.rotation.y;
  targetAngle=current+Math.atan2(Math.sin(desired-current),Math.cos(desired-current));
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),aspect=Math.max(.2,w/h),tanHalf=Math.tan(camera.fov*Math.PI/360);
  const usable=Math.max(.25,(h-insets.top-insets.bottom)/h);
  const fitW=1.7/(2*tanHalf*aspect*.8)+.49,fitH=2.3/(2*tanHalf*usable)+.49;
  const fit=Math.max(fitW,fitH);
  const celebrate=authored&&(view==='Celebrate'||rewardLevel>=4);
  targetZ=authored?(celebrate?Math.max(final?MAX_CAM_Z-.6:5.8,fit):focus?Math.max(2.8,fit):Math.max(position===1?3.8:4.6,fit)):focus?4.5:8;
  if(!motion){mountStart=0;pulseStart=0;spinStart=0;if(maskPlane)maskPlane.visible=false;projection.scale.setScalar(1);for(const p of facePanels)p.position.y=0;if(animation)cancelAnimationFrame(animation);animation=0;lantern.rotation.y=targetAngle;camera.position.z=targetZ;camera.position.x=0;draw();}
  else if(!animation)animation=requestAnimationFrame(animate);
 }
 function setInsets(next){
  if(next.top===insets.top&&next.bottom===insets.bottom)return;insets={top:next.top,bottom:next.bottom};
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  camera.setViewOffset(w,h,0,(insets.bottom-insets.top)/2,w,h);camera.updateProjectionMatrix();if(lastSnapshot)render(lastSnapshot);else draw();
 }
 function whenReady(cb){readyCallbacks.push(cb);flushReady();}
 let down=null;
 const downHandler=e=>{down={x:e.clientX,y:e.clientY,at:performance.now()};};
 const upHandler=e=>{
  if(!down||!lastSnapshot)return;const dx=e.clientX-down.x,dy=e.clientY-down.y,held=performance.now()-down.at;down=null;
  if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.4&&faceCount>1){onFace((activeFace+(dx<0?1:-1)+faceCount)%faceCount,'swipe');return;}
  if(Math.hypot(dx,dy)>15)return;
  const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
  scene.updateMatrixWorld(true);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(meshCells.filter(o=>o.parent.visible),false)[0]?.object;
  if(hit){const {cell,face}=hit.userData;if(face!==activeFace)onFace(face,'surface');else onCell(cell,held>=500?'frost':undefined);}
 };
 const cancel=()=>{down=null;};canvas.addEventListener('pointerdown',downHandler);canvas.addEventListener('pointerup',upHandler);canvas.addEventListener('pointercancel',cancel);
 return {render,setInsets,whenReady,diagnostics:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,lastRenderMs}),
  dispose(){disposed=true;if(animation)cancelAnimationFrame(animation);observer.disconnect();canvas.removeEventListener('pointerdown',downHandler);canvas.removeEventListener('pointerup',upHandler);canvas.removeEventListener('pointercancel',cancel);clearLantern();modelRoot.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.();});textures.forEach(t=>t.dispose());canvasTextures.forEach(t=>t?.dispose());scene.environment?.dispose();staticGeometry.forEach(g=>g.dispose());staticMaterial.forEach(m=>m.dispose());renderer.dispose();}};
}
