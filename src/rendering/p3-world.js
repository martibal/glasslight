// One WorldScene and WebGL context; authored assets are driven exclusively by the P3 snapshot.
// The old procedural scene remains only as a clearly labelled missing-package diagnostic.
import {Scene,PerspectiveCamera,WebGLRenderer,Color,Group,Mesh,BoxGeometry,MeshBasicMaterial,PlaneGeometry,DoubleSide,Raycaster,Vector2,Vector3,TextureLoader,SRGBColorSpace,AmbientLight,DirectionalLight,MeshPhysicalMaterial} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {creativeSlots as art,creativeAvailable,creativePartial,sites} from './p3-creative.js';
export function createP3World(canvas,{onCell=()=>{},onFace=()=>{},inspect=false}={}){
 const scene=new Scene();scene.background=new Color('#141e2a');
 const renderer=new WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
 const camera=new PerspectiveCamera(45,1,.1,100);camera.position.set(0,2,8);camera.lookAt(0,1.1,0);
 const root=new Group();scene.add(root);scene.add(camera);
 const authored=creativeAvailable;let failed=creativePartial,loaded=0,pending=0;const textures=new Map(),planes=[],sitePlanes=new Map();let mountedModels=0,mountStart=0,previousWorld=null,lastRenderMs=0;const faceGroups=[];let pulseStart=0,pulseLevel=0,mountIndex=-1,maskPlane=null,maskUrl=null;
 const updateStatus=()=>{canvas.dataset.models=String(mountedModels);canvas.dataset.creative=failed?'error':!authored?'missing':pending?'loading':'ready';};
 function tex(url){if(!url)return null;if(textures.has(url))return textures.get(url);pending++;const t=new TextureLoader().load(url,()=>{pending--;loaded++;updateStatus();draw();},undefined,()=>{pending--;failed=true;updateStatus();});t.colorSpace=SRGBColorSpace;textures.set(url,t);return t;}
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
 function paper(url,depth,order,visible=true){const g=new PlaneGeometry(1,1),m=new MeshBasicMaterial({map:tex(url),transparent:order!==0,depthWrite:false,side:DoubleSide});const o=new Mesh(g,m);o.position.z=-depth;o.renderOrder=order;o.visible=visible;camera.add(o);planes.push(o);staticGeometry.push(g);staticMaterial.push(m);return o;}
 if(authored){const env=[art.environment.sky,...art.environment.background,...art.environment.buildings,art.environment.foreground];env.forEach((url,i)=>paper(url,28-i*.35,i));sites.forEach((id,i)=>{const o=paper(art.worldChanges[id],25.5,8+i,false);sitePlanes.set(id,o);});maskPlane=paper(null,25.1,15,false);maskPlane.material.color.set('#ffd99a');maskPlane.material.opacity=0;const ambient=new AmbientLight('#c9d7e7',2.2),key=new DirectionalLight('#ffd7a2',3);key.position.set(3,5,7);scene.add(ambient,key);}
 const projectionGeometry=new PlaneGeometry(4,3);
 const projectionMaterial=new MeshBasicMaterial({color:authored?'#ffffff':'#f4bf70',map:authored?tex(art.projection.reversible):null,transparent:true,opacity:0,depthWrite:false,side:DoubleSide});
 staticGeometry.push(projectionGeometry);staticMaterial.push(projectionMaterial);
 const projection=new Mesh(projectionGeometry,projectionMaterial);projection.rotation.x=-Math.PI/2;projection.position.set(0,-.89,0);scene.add(projection);
 const lantern=new Group();root.add(lantern);lantern.position.set(0,1.05,0);
 let meshCells=[],facePanels=[],boardId=null,activeFace=0,faceCount=1,lastSnapshot=null,animation=0,targetAngle=0,targetZ=8,disposed=false;
 const ray=new Raycaster(),pointer=new Vector2();
 const modelRoot=new Group();lantern.add(modelRoot);
 if(authored){for(const [key,url] of Object.entries({housing:art.geometry.housing,post:art.geometry.post})){pending++;new GLTFLoader().load(url,g=>{pending--;if(disposed){g.scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.();});return;}mountedModels++;modelRoot.add(g.scene);updateStatus();draw();},undefined,()=>{pending--;failed=true;updateStatus();});}updateStatus();}
 function overlay(parent,url,size,order){const g=new PlaneGeometry(size,size),m=new MeshBasicMaterial({map:tex(url),transparent:true,depthWrite:false,side:DoubleSide,polygonOffset:true,polygonOffsetFactor:-order,polygonOffsetUnits:-order});const o=new Mesh(g,m);o.position.z=.035+order*.002;o.renderOrder=20+order;parent.add(o);dynamicGeometry.push(g);dynamicMaterial.push(m);return o;}
 function clearLantern(){
  dynamicGeometry.splice(0).forEach(g=>g.dispose());dynamicMaterial.splice(0).forEach(m=>m.dispose());
  lantern.clear();lantern.add(modelRoot);meshCells=[];facePanels=[];faceGroups.length=0;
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
   group.rotation.y=angle;group.position.set(Math.sin(angle)*radius,0,Math.cos(angle)*radius);lantern.add(group);faceGroups.push(group);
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
    o.userData={cell:i,face:f};if(authored){const glassMaterial=new MeshPhysicalMaterial({map:tex(art.glass.empty[board.reg[i]%8]),color:'#ffffff',roughness:.48,metalness:.06,clearcoat:.38,clearcoatRoughness:.28});o.material=glassMaterial;dynamicMaterial.push(glassMaterial);o.userData.overlays={frost:overlay(o,art.glass.frost[i%4],cell-.018,1),light:overlay(o,art.glass.lit,cell-.018,2),given:overlay(o,art.glass.given,cell-.018,3),conflict:overlay(o,art.glass.conflict,cell-.018,4),hint:overlay(o,art.glass.hint,cell-.018,5)};Object.values(o.userData.overlays).forEach(x=>x.visible=false);}meshCells.push(o);
   }
   if(leadParts.length){const g=mergeGeometries(leadParts),m=new MeshBasicMaterial({map:tex(art.glass.lead),color:'#635244'});leadParts.forEach(x=>x.dispose());dynamicGeometry.push(g);dynamicMaterial.push(m);group.add(new Mesh(g,m));}
  }
 }
 function draw(){
  if(disposed)return;const t=performance.now();camera.lookAt(0,1.05,0);
  // Cull only faces pointing away from the camera. Raycast uses the same visible set.
  for(let f=0;f<faceGroups.length;f++){const angle=lantern.rotation.y+f*2*Math.PI/faceGroups.length;faceGroups[f].visible=Math.cos(angle)>.02;}
  renderer.render(scene,camera);lastRenderMs=performance.now()-t;canvas.dataset.drawCalls=String(renderer.info.render.calls);canvas.dataset.triangles=String(renderer.info.render.triangles);canvas.dataset.textures=String(renderer.info.memory.textures);if(inspect){canvas.dataset.hintCells=JSON.stringify(meshCells.filter(o=>o.userData.overlays?.hint.visible===true).map(o=>o.userData.cell));const v=new Vector3();canvas.dataset.hitTargets=JSON.stringify(meshCells.filter(o=>o.parent.visible&&o.userData.face===activeFace).map(o=>{o.getWorldPosition(v);v.project(camera);return {cell:o.userData.cell,x:(v.x+1)/2,y:(1-v.y)/2};}));}
 }
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();for(const o of planes){const depth=-o.position.z,hh=2*depth*Math.tan(camera.fov*Math.PI/360),ww=hh*camera.aspect;const height=Math.max(hh,ww*2);o.scale.set(height/2,height,1);o.position.y=height*.04;}if(lastSnapshot)render(lastSnapshot);else draw();
 }
 const observer=new ResizeObserver(resize);observer.observe(canvas);updateStatus();
 function animate(){
  if(disposed)return;
  const da=targetAngle-lantern.rotation.y,dz=targetZ-camera.position.z;const elapsed=mountStart?performance.now()-mountStart:350;const mount=Math.min(1,elapsed/350);for(let i=0;i<facePanels.length;i++)facePanels[i].position.y=i===mountIndex?(1-mount)*.35:0;
  const pulse=pulseStart?Math.max(0,1-(performance.now()-pulseStart)/(pulseLevel>=4?750:220)):0;projection.scale.setScalar(1+pulse*(pulseLevel>=4?.18:.05));if(maskPlane){maskPlane.visible=pulse>0&&pulseLevel===5&&!!maskUrl;maskPlane.material.opacity=pulse*.2;}
  if(Math.abs(da)<.002&&Math.abs(dz)<.002&&mount===1&&pulse===0){lantern.rotation.y=targetAngle;camera.position.z=targetZ;animation=0;draw();return;}
  lantern.rotation.y+=da*.22;camera.position.z+=dz*.22;draw();animation=requestAnimationFrame(animate);
 }
 function render(snapshot){
  const {world,position,board,cells,face,faces,regions,conflicts,hint,focus,view=focus?'Focus':'Discover',motion=true,rewardLevel=0}=snapshot;
  const changed=boardId!==board.id;const newlyCommitted=previousWorld&&Object.keys(world).find(id=>world[id]&&!previousWorld[id]);const firstCommit=!!newlyCommitted;const prior=lastSnapshot;previousWorld={...world};
  if(changed){makeBoard(board);lantern.rotation.y=0;targetAngle=0;mountStart=0;mountIndex=-1;}
  if(firstCommit&&motion&&position<=2){mountStart=performance.now();mountIndex=position-1;}
  const changedCells=prior?.board.id===board.id&&cells.some((x,i)=>x!==prior.cells[i]);const newReward=rewardLevel!==prior?.rewardLevel&&rewardLevel>0; if(motion&&(changedCells||firstCommit||newReward)){pulseStart=performance.now();pulseLevel=firstCommit?5:newReward?rewardLevel:1;if(maskPlane&&pulseLevel===5){const url=art.projection.permanent[sites.indexOf(newlyCommitted||sites[position-1])];if(maskUrl&&maskUrl!==url){textures.get(maskUrl)?.dispose();textures.delete(maskUrl);}maskUrl=url;maskPlane.material.map=tex(url);maskPlane.material.needsUpdate=true;}}lastSnapshot={...snapshot,cells:[...cells]};
  activeFace=face;
  for(const [id,o] of sitePlanes)o.visible=!!world[id]||rewardLevel===5&&id===sites[position-1];
  Object.values(world).forEach((on,i)=>windows[i]?.material.color.set(on?'#f4bf70':'#17202b'));
  if(rewardLevel>=4)windows[Math.max(0,position-1)]?.material.color.set('#f4bf70');
  if(rewardLevel===5)windows.forEach(w=>w.material.color.set('#f4bf70'));
  facePanels.forEach((p,i)=>{const mounted=Number(!!world['first-window'])+Number(!!world['first-pane']);p.visible=i<Math.min(2,Math.max(mounted,rewardLevel>=4?position:0));p.material.color.set(authored?'#ffffff':'#b38c58');});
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
   if(authored){const x=o.userData.overlays;x.light.visible=v===3||rewardLevel>=1&&i===0;x.frost.visible=v===1;x.given.visible=board.given.includes(i);x.conflict.visible=bad.has(i);x.hint.visible=Boolean(hint&&(hint.focus.includes(i)||hint.action?.cells.includes(i)));const neutral=completed.has(reg)||faces[f]||rewardLevel===2&&reg===board.reg[0]||rewardLevel===3&&f===face||rewardLevel===4&&f===face;o.material.color.set(neutral?'#ffffff':'#c4c4c4');}else o.material.color.copy(palette);
  }
  projectionMaterial.opacity=rewardLevel>=3?.46:Math.min(authored?.68:.28,(cells.filter(v=>v===3).length/(board.k*board.n))*.16+faces.filter(Boolean).length*.035);
  const desired=board.k>1?-face*2*Math.PI/board.k:authored&&(view==='Celebrate'||rewardLevel>=4)?-Math.PI/3:0;
  const current=lantern.rotation.y;
  targetAngle=current+Math.atan2(Math.sin(desired-current),Math.cos(desired-current));
  const aspect=Math.max(.2,canvas.clientWidth/Math.max(1,canvas.clientHeight));const fit=1.7/(2*Math.tan(camera.fov*Math.PI/360)*aspect*.78)+.49;
  targetZ=authored?(view==='Celebrate'||rewardLevel>=4?Math.max(5.8,fit):focus?Math.max(2.8,fit):Math.max(position===1?3.8:4.6,fit)):focus?4.5:8;
  if(!motion){mountStart=0;pulseStart=0;if(maskPlane)maskPlane.visible=false;projection.scale.setScalar(1);for(const p of facePanels)p.position.y=0;if(animation)cancelAnimationFrame(animation);animation=0;lantern.rotation.y=targetAngle;camera.position.z=targetZ;draw();}
  else if(!animation)animation=requestAnimationFrame(animate);
 }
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
 return {render,diagnostics:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,lastRenderMs}),dispose(){disposed=true;if(animation)cancelAnimationFrame(animation);observer.disconnect();canvas.removeEventListener('pointerdown',downHandler);canvas.removeEventListener('pointerup',upHandler);canvas.removeEventListener('pointercancel',cancel);clearLantern();modelRoot.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.();});textures.forEach(t=>t.dispose());staticGeometry.forEach(g=>g.dispose());staticMaterial.forEach(m=>m.dispose());renderer.dispose();}};
}
