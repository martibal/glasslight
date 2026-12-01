// INTERNAL technical placeholders only. One scene/renderer, no external assets.
// The presentation adapter takes derived world/board state, never owns progress.
import {Scene,PerspectiveCamera,WebGLRenderer,Color,Group,Mesh,BoxGeometry,MeshBasicMaterial} from 'three';
export function createP3World(canvas){
 const scene=new Scene();scene.background=new Color('#141e2a');
 const renderer=new WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
 const camera=new PerspectiveCamera(45,1,.1,100);camera.position.set(0,2,10);camera.lookAt(0,1,0);
 const root=new Group();scene.add(root);
 const geometries=[],materials=[];
 function box(parent,x,y,z,w,h,d,color){
  const g=new BoxGeometry(w,h,d),m=new MeshBasicMaterial({color}),o=new Mesh(g,m);geometries.push(g);materials.push(m);o.position.set(x,y,z);parent.add(o);return o;
 }
 box(root,0,-1.5,0,18,.3,10,'#25303d');
 const windows=[];
 for(let i=0;i<6;i++){
  const x=(i-2.5)*1.9,z=-3-(i%2)*.5;
  box(root,x,1.3,z,1.7,4,.5,i%2?'#39444c':'#313c49');
  box(root,x,3.4,z,1.85,.25,.7,'#202934');
  windows.push(box(root,x,1.6,z+.3,.62,.9,.12,'#17202b'));
 }
 const lantern=new Group();root.add(lantern);lantern.position.set(0,1.2,0);
 box(lantern,0,-1.22,0,1.65,.12,1.65,'#776454');
 box(lantern,0,1.22,0,1.65,.12,1.65,'#776454');
 const panes=[];
 for(let i=0;i<4;i++){
  const side=new Group();side.rotation.y=i*Math.PI/2;lantern.add(side);
  box(side,-.75,0,.8,.09,2.4,.09,'#776454');box(side,.75,0,.8,.09,2.4,.09,'#776454');
  const pane=box(side,0,0,.8,1.38,2.2,.05,'#253844');panes.push(pane);
 }
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);}
 const observer=new ResizeObserver(resize);observer.observe(canvas);
 function render({world,position,face,faces,focus,litCount=0}){
  Object.values(world).forEach((on,i)=>windows[i]?.material.color.set(on?'#f4bf70':'#17202b'));
  panes.forEach((p,i)=>{p.visible=position>3||i<Math.max(1,position);p.material.color.set(faces[i]?'#e0a65c':litCount?'#526c79':'#253844');});
  lantern.rotation.y=-face*Math.PI/2;camera.position.z=focus?8:10;camera.lookAt(0,1,0);
  renderer.render(scene,camera);
 }
 return {render,dispose(){observer.disconnect();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();}};
}
