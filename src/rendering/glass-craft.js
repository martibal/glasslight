import {artisanUV} from './artisan-surface.js';
import { BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, Color, Group, TorusGeometry, CylinderGeometry, SphereGeometry, BoxGeometry, DataTexture, RGBAFormat } from 'three';

// Each pane is an individually bevelled, UV-mapped solid. The existing
// logical face texture is retained so marks, constraints and borders stay exact.
export function paneGeometry(size, uv, bevel=size*.055, depth=size*.085, peak=depth) {
  const a=size/2, b=a-bevel;
  const outer=[[-a,-b],[-b,-a],[b,-a],[a,-b],[a,b],[b,a],[-b,a],[-a,b]];
  const inner=outer.map(([x,y])=>[x*.86,y*.86]);
  const positions=[], texcoords=[];
  const vertex=(x,y,z)=>{positions.push(x,y,z);texcoords.push(uv.u+(x/size+.5)*uv.span,uv.v+(y/size+.5)*uv.span);};
  const tri=(a,b,c)=>{vertex(...a);vertex(...b);vertex(...c);};
  for(let i=0;i<8;i++){
    const j=(i+1)%8, o=[...outer[i],0], q=[...outer[j],0], r=[...inner[i],depth], s=[...inner[j],depth];
    tri(o,q,s);tri(o,s,r);tri([0,0,peak],r,s);
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new Float32BufferAttribute(texcoords,2));
  geometry.computeVertexNormals();
  return geometry;
}
export function createGlassPanes(faces, textures, n, width, chapter, finish='classic'){
  const panes=[], materials=[], margin=18/512, span=(1-2*margin)/n, size=width*span;
  const normal=finish==='satin'?satinNormal():null;
  for(let f=0;f<faces.length;f++){
    const texture=textures[f].tex;
    const material=new MeshStandardMaterial({map:texture,emissiveMap:texture,emissive:new Color('#ffffff'),emissiveIntensity:.24,metalness:.12,roughness:.28,...(normal?{normalMap:normal}: {})});
    materials.push({material,normal:material.normalMap,rough:material.roughnessMap,scale:material.normalScale.clone(),env:material.envMapIntensity});
    for(let row=0;row<n;row++)for(let col=0;col<n;col++){
      const u=margin+col*span,v=1-margin-(row+1)*span;
      // A gap between individual panes preserves the leaded grid underneath.
      const inset=.045, actual=size*(1-2*inset);
      const uv={u:u+span*inset,v:v+span*inset,span:span*(1-2*inset)};
      const geometry=finish==='cut'?paneGeometry(actual,uv,actual*.16,actual*.13,actual*.22):paneGeometry(actual,uv);
      geometry.setAttribute('uv1',new Float32BufferAttribute(artisanUV(geometry,uv,f*n*n+row*n+col),2));
      const mesh=new Mesh(geometry,material);
      mesh.position.set((u+span/2-.5)*width,(v+span/2-.5)*width,.008);
      faces[f].add(mesh);
      panes.push({mesh,base:.008,pressed:0});
    }
  }
  let last=-1;
  function press(index,now=performance.now()){if(panes[index]){panes[index].pressed=now;last=index;}}
  function update(now){if(last<0)return;for(const p of panes){if(!p.pressed)continue;const age=(now-p.pressed)/220;if(age>=1){p.mesh.position.z=p.base;p.mesh.scale.setScalar(1);p.pressed=0;continue;}const pulse=Math.sin(Math.PI*age);p.mesh.position.z=p.base-.016*pulse;p.mesh.scale.setScalar(1-.045*pulse);}}
  let enabled=false;
  function setArtisan(on,surface){
   if(on&&!surface)return false;
   if(enabled===on)return true;
   for(const original of materials){const m=original.material;
    m.normalMap=on?(finish==='satin'?surface.satin:surface.normal):original.normal;
    m.roughnessMap=on?surface.rough:original.rough;
    if(on)m.normalScale.set(.82,.82);else m.normalScale.copy(original.scale);
    m.envMapIntensity=on?1.85:original.env;
    m.needsUpdate=true;
   }
   enabled=on;return true;
  }
  // Called before disposing a board, so the original per-board satin map is
  // still discoverable by disposeTree and the shared artisan maps are detached.
  function restore(){setArtisan(false);}
  function inspection(){return {enabled,finish,panes:panes.length,materials:materials.length,normalMap:materials[0]?.material.normalMap?.channel??null,roughnessMap:materials[0]?.material.roughnessMap?.channel??null,env:materials[0]?.material.envMapIntensity,original:materials.every(x=>x.material.normalMap===x.normal&&x.material.roughnessMap===x.rough&&x.material.normalScale.equals(x.scale)&&x.material.envMapIntensity===x.env)};}
  return {panes,press,update,setArtisan,restore,inspection};
}
const finishes=[
 ['#95714b','#e1ba78'],['#527b83','#9cd6d1'],['#55566d','#a9adcb'],
 ['#89586b','#edb59c'],['#64778a','#bed9e8'],['#a07c42','#ffe1a0']
];
// Authored lathed profiles are deliberately different for each chapter.
export function crownDetails(radius,chapter,faces){
 const group=new Group(),[metal,accent]=finishes[Math.max(0,Math.min(5,chapter))];
 const bronze=new MeshStandardMaterial({color:metal,metalness:.8,roughness:.33});
 const gold=new MeshStandardMaterial({color:accent,metalness:.65,roughness:.27});
 function add(geometry,material,x,y,z){const mesh=new Mesh(geometry,material);mesh.position.set(x,y,z);group.add(mesh);return mesh;}
 for(const y of [-1.18,-1.08,1.08,1.19]){
   const ring=add(new TorusGeometry(radius+.06,.023,6,faces*8),gold,0,y,0);ring.rotation.x=Math.PI/2;
 }
 for(let j=0;j<faces;j++){
   const a=(j+.5)*Math.PI*2/faces,x=Math.sin(a)*radius,z=Math.cos(a)*radius;
   for(const y of [-.91,.91])add(new SphereGeometry(.046,8,6),gold,x,y,z);
   const finial=add(new CylinderGeometry(.022,.065,.18+chapter*.018,6),bronze,x,1.23,z);
 }
 if(chapter>=2){
  const ring=add(new TorusGeometry(radius*.56,.025,8,48),gold,0,1.60,0);ring.rotation.x=Math.PI/2;
 }
 if(chapter>=4)for(let j=0;j<faces;j++){const a=j*Math.PI*2/faces;add(new SphereGeometry(.075,10,8),gold,Math.sin(a)*radius*.58,1.53,Math.cos(a)*radius*.58);}
 return group;
}

/** Fine directional satin microstructure; no modification of the puzzle colour texture. */
function satinNormal(){
 const size=128,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4;data[i]=128+Math.round(24*Math.sin(x*2.1+y*.17));
  data[i+1]=128+Math.round(12*Math.cos(y*1.7+x*.13));data[i+2]=250;data[i+3]=255;
 }
 const tex=new DataTexture(data,size,size,RGBAFormat);tex.needsUpdate=true;return tex;
}
/** Authored ornaments stay outside playable faces and raycast targets. */
export function cosmeticFrame(radius,width,faces,item){
 const group=new Group(),sea=item?.id==='frame-seaglass',ivory=item?.id==='frame-porcelain';
 if(!sea&&!ivory)return group;
 const metal=new MeshStandardMaterial({color:sea?'#84c4ad':'#b99559',metalness:.75,roughness:.36});
 const inset=new MeshStandardMaterial({color:sea?'#174b48':'#f9eed6',metalness:sea?.55:.08,roughness:sea?.52:.2});
 function mesh(geometry,mat,x,y,z){const o=new Mesh(geometry,mat);o.position.set(x,y,z);group.add(o);return o;}
 if(faces===1){
  for(const y of [-width/2-.06,width/2+.06]){
   if(sea){for(const offset of [-.06,.06])mesh(new BoxGeometry(width+.15,.026,.035),metal,0,y+offset,.088);}
   else for(const x of [-width/2-.055,width/2+.055])mesh(new SphereGeometry(.085,10,8),metal,x,y,.09);
  }
  if(sea)for(const x of [-width/2-.055,width/2+.055])for(let j=0;j<5;j++)mesh(new SphereGeometry(.034,8,6),metal,x,(j-2)*width/5,.085);
 }else{
  for(const y of [-1.19,1.16]){
   const ring=mesh(new TorusGeometry(radius+.15,sea?.043:.055,8,faces*8),metal,0,y,0);ring.rotation.x=Math.PI/2;
   if(ivory){const band=mesh(new TorusGeometry(radius+.12,.072,8,faces*8),inset,0,y+(y<0?-.08:.08),0);band.rotation.x=Math.PI/2;}
  }
  for(let j=0;j<faces;j++){
   const a=(j+.5)*Math.PI*2/faces,x=Math.sin(a)*(radius+.025),z=Math.cos(a)*(radius+.025);
   if(sea)for(const y of [-.72,0,.72])mesh(new SphereGeometry(.057,8,6),metal,x,y,z);
   else for(const y of [-.95,.95])mesh(new SphereGeometry(.083,10,8),metal,x,y,z);
  }
 }
 return group;
}
