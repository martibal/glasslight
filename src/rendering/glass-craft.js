import { BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, Color, Group, TorusGeometry, CylinderGeometry, SphereGeometry } from 'three';

// Each pane is an individually bevelled, UV-mapped solid. The existing
// logical face texture is retained so marks, constraints and borders stay exact.
export function paneGeometry(size, uv, bevel=size*.055, depth=size*.085) {
  const a=size/2, b=a-bevel;
  const outer=[[-a,-b],[-b,-a],[b,-a],[a,-b],[a,b],[b,a],[-b,a],[-a,b]];
  const inner=outer.map(([x,y])=>[x*.86,y*.86]);
  const positions=[], texcoords=[];
  const vertex=(x,y,z)=>{positions.push(x,y,z);texcoords.push(uv.u+(x/size+.5)*uv.span,uv.v+(y/size+.5)*uv.span);};
  const tri=(a,b,c)=>{vertex(...a);vertex(...b);vertex(...c);};
  for(let i=0;i<8;i++){
    const j=(i+1)%8, o=[...outer[i],0], q=[...outer[j],0], r=[...inner[i],depth], s=[...inner[j],depth];
    tri(o,q,s);tri(o,s,r);tri([0,0,depth],r,s);
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new Float32BufferAttribute(texcoords,2));
  geometry.computeVertexNormals();
  return geometry;
}
export function createGlassPanes(faces, textures, n, width, chapter){
  const panes=[], margin=18/512, span=(1-2*margin)/n, size=width*span;
  for(let f=0;f<faces.length;f++){
    const texture=textures[f].tex;
    const material=new MeshStandardMaterial({map:texture,emissiveMap:texture,emissive:new Color('#ffffff'),emissiveIntensity:.24,metalness:.12,roughness:.28});
    for(let row=0;row<n;row++)for(let col=0;col<n;col++){
      const u=margin+col*span,v=1-margin-(row+1)*span;
      // A gap between individual panes preserves the leaded grid underneath.
      const inset=.045, actual=size*(1-2*inset);
      const geometry=paneGeometry(actual,{u:u+span*inset,v:v+span*inset,span:span*(1-2*inset)});
      const mesh=new Mesh(geometry,material);
      mesh.position.set((u+span/2-.5)*width,(v+span/2-.5)*width,.008);
      faces[f].add(mesh);
      panes.push({mesh,base:.008,pressed:0});
    }
  }
  let last=-1;
  function press(index,now=performance.now()){if(panes[index]){panes[index].pressed=now;last=index;}}
  function update(now){if(last<0)return;for(const p of panes){if(!p.pressed)continue;const age=(now-p.pressed)/220;if(age>=1){p.mesh.position.z=p.base;p.mesh.scale.setScalar(1);p.pressed=0;continue;}const pulse=Math.sin(Math.PI*age);p.mesh.position.z=p.base-.016*pulse;p.mesh.scale.setScalar(1-.045*pulse);}}
  return {panes,press,update};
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
