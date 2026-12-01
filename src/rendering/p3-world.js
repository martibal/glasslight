// Internal procedural WorldScene; the creative package will replace the materials and environment
// through the presentation contract. One WebGL context; no rendering code owns game progress.
import {Scene,PerspectiveCamera,WebGLRenderer,Color,Group,Mesh,BoxGeometry,MeshBasicMaterial,PlaneGeometry,DoubleSide,Raycaster,Vector2} from 'three';
export function createP3World(canvas,{onCell=()=>{},onFace=()=>{}}={}){
 const scene=new Scene();scene.background=new Color('#141e2a');
 const renderer=new WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
 const camera=new PerspectiveCamera(45,1,.1,100);camera.position.set(0,2,8);camera.lookAt(0,1.1,0);
 const root=new Group();scene.add(root);
 const staticGeometry=[],staticMaterial=[],dynamicGeometry=[],dynamicMaterial=[];
 function box(parent,x,y,z,w,h,d,color,dynamic=false){
  const g=new BoxGeometry(w,h,d),m=new MeshBasicMaterial({color}),o=new Mesh(g,m);
  (dynamic?dynamicGeometry:staticGeometry).push(g);(dynamic?dynamicMaterial:staticMaterial).push(m);o.position.set(x,y,z);parent.add(o);return o;
 }
 box(root,0,-.7,0,18,.3,10,'#25303d');
 const windows=[];
 for(let i=0;i<6;i++){
  const x=(i-2.5)*1.9,z=-3-(i%2)*.5;
  box(root,x,1.3,z,1.7,4,.5,i%2?'#39444c':'#313c49');
  box(root,x,3.4,z,1.85,.25,.7,'#202934');
  windows.push(box(root,x,1.6,z+.3,.62,.9,.12,'#17202b'));
 }
 const projectionGeometry=new PlaneGeometry(4,3);
 const projectionMaterial=new MeshBasicMaterial({color:'#f4bf70',transparent:true,opacity:0,depthWrite:false,side:DoubleSide});
 staticGeometry.push(projectionGeometry);staticMaterial.push(projectionMaterial);
 const projection=new Mesh(projectionGeometry,projectionMaterial);projection.rotation.x=-Math.PI/2;projection.position.set(0,-.53,-.7);scene.add(projection);
 const lantern=new Group();root.add(lantern);lantern.position.set(0,1.05,0);
 let meshCells=[],facePanels=[],boardId=null,activeFace=0,faceCount=1,lastSnapshot=null,animation=0,targetAngle=0,targetZ=8,disposed=false;
 const ray=new Raycaster(),pointer=new Vector2();
 function clearLantern(){
  dynamicGeometry.splice(0).forEach(g=>g.dispose());dynamicMaterial.splice(0).forEach(m=>m.dispose());
  lantern.clear();meshCells=[];facePanels=[];
 }
 function makeBoard(board){
  clearLantern();boardId=board.id;faceCount=board.k;
  const width=1.7,radius=board.k>2?width/(2*Math.tan(Math.PI/board.k)):.85,cell=width/board.n;
  box(lantern,0,-.94,0,2.0,.13,2.0,'#776454',true);
  box(lantern,0,.94,0,2.0,.13,2.0,'#776454',true);
  // For the first three single panes, the remaining frame is visible from the first minute.
  const frames=board.k===1?3:board.k;
  for(let f=0;f<frames;f++){
   const group=new Group(),angle=f*2*Math.PI/frames;
   group.rotation.y=angle;group.position.set(Math.sin(angle)*radius,0,Math.cos(angle)*radius);lantern.add(group);
   box(group,-width/2,0,0,.08,1.85,.08,'#776454',true);
   box(group,width/2,0,0,.08,1.85,.08,'#776454',true);
   box(group,0,width/2,0,width,.08,.08,'#776454',true);
   box(group,0,-width/2,0,width,.08,.08,'#776454',true);
   if(f>=board.k){const pane=box(group,0,0,0,width-.1,width-.1,.045,'#344653',true);facePanels.push(pane);continue;}
   for(let r=0;r<board.n;r++)for(let c=0;c<board.n;c++){
    const i=f*board.n*board.n+r*board.n+c;
    const o=box(group,(c+.5)*cell-width/2,width/2-(r+.5)*cell,.02,cell-.018,cell-.018,.055,'#344653',true);
    o.userData={cell:i,face:f};meshCells.push(o);
   }
  }
 }
 function draw(){
  if(disposed)return;camera.lookAt(0,1.05,0);renderer.render(scene,camera);
 }
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw();
 }
 const observer=new ResizeObserver(resize);observer.observe(canvas);
 function animate(){
  if(disposed)return;
  const da=targetAngle-lantern.rotation.y,dz=targetZ-camera.position.z;
  if(Math.abs(da)<.002&&Math.abs(dz)<.002){lantern.rotation.y=targetAngle;camera.position.z=targetZ;animation=0;draw();return;}
  lantern.rotation.y+=da*.22;camera.position.z+=dz*.22;draw();animation=requestAnimationFrame(animate);
 }
 function render(snapshot){
  lastSnapshot=snapshot;
  const {world,position,board,cells,face,faces,regions,conflicts,hint,focus,motion=true,rewardLevel=0}=snapshot;
  if(boardId!==board.id){makeBoard(board);lantern.rotation.y=0;targetAngle=0;}
  activeFace=face;
  Object.values(world).forEach((on,i)=>windows[i]?.material.color.set(on?'#f4bf70':'#17202b'));
  if(rewardLevel>=4)windows[Math.max(0,position-1)]?.material.color.set('#f4bf70');
  if(rewardLevel===5)windows.forEach(w=>w.material.color.set('#f4bf70'));
  facePanels.forEach((p,i)=>{p.visible=i<Math.max(0,position-1);p.material.color.set('#b38c58');});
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
   o.material.color.copy(palette);
  }
  projectionMaterial.opacity=rewardLevel>=3?.26:Math.min(.28,(cells.filter(v=>v===3).length/(board.k*board.n))*.16+faces.filter(Boolean).length*.035);
  const desired=board.k>1?-face*2*Math.PI/board.k:0;
  const current=lantern.rotation.y;
  targetAngle=current+Math.atan2(Math.sin(desired-current),Math.cos(desired-current));
  targetZ=focus?4.5:8;
  if(!motion){if(animation)cancelAnimationFrame(animation);animation=0;lantern.rotation.y=targetAngle;camera.position.z=targetZ;draw();}
  else if(!animation)animation=requestAnimationFrame(animate);
 }
 let down=null;
 const downHandler=e=>{down={x:e.clientX,y:e.clientY,at:performance.now()};};
 const upHandler=e=>{
  if(!down||!lastSnapshot)return;const dx=e.clientX-down.x,dy=e.clientY-down.y,held=performance.now()-down.at;down=null;
  if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.4&&faceCount>1){onFace((activeFace+(dx<0?1:-1)+faceCount)%faceCount,'swipe');return;}
  if(Math.hypot(dx,dy)>15)return;
  const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
  scene.updateMatrixWorld(true);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(meshCells,false)[0]?.object;
  if(hit){const {cell,face}=hit.userData;if(face!==activeFace)onFace(face,'surface');else onCell(cell,held>=500?'frost':undefined);}
 };
 canvas.addEventListener('pointerdown',downHandler);canvas.addEventListener('pointerup',upHandler);
 return {render,dispose(){disposed=true;if(animation)cancelAnimationFrame(animation);observer.disconnect();canvas.removeEventListener('pointerdown',downHandler);canvas.removeEventListener('pointerup',upHandler);clearLantern();staticGeometry.forEach(g=>g.dispose());staticMaterial.forEach(m=>m.dispose());renderer.dispose();}};
}
