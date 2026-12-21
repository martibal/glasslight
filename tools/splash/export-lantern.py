import time,json
from playwright.sync_api import sync_playwright
A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
KEY='A2_hex'
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
  pg=b.new_page(viewport={'width':412,'height':915},locale='nb-NO')
  pg.goto('http://127.0.0.1:4173/',timeout=120000); pg.wait_for_function("window.GLBuild",timeout=120000)
  pg.evaluate("()=>{const w=document.getElementById('glWelcomeV3');w?.close?.();w?.remove();}")
  time.sleep(1); pg.get_by_text('Fortsett reisen').first.click(); time.sleep(4)
  r=pg.evaluate("""(KEY)=>{const f=n=>new Function('return '+n)();new Function('loading35=true')();f('switchOriginal35')(KEY);new Function('loading35=false')();
   const L=f('lantern');const sc=f('scene');sc.updateMatrixWorld(true);
   const cellOf=new Map();L.faces.forEach((fc,fi)=>{const sol=new Set(L.config.faces[fi].solutionIds||[]);fc.cells.forEach(c=>{if(c.mesh)cellOf.set(c.mesh,{face:fi,id:c.id,region:c.region,pal:c.paletteIndex,lit:sol.has(c.id)});});});
   const out=[];const pal=(L.palette||null);
   sc.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;let v=true;for(let q=o;q;q=q.parent)if(!q.visible)v=false;if(!v)return;
     if(o.material.type==='ShaderMaterial'||Array.isArray(o.material))return;
     const g=o.geometry;g.computeBoundingSphere();const c=g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);if(c.length()>12)return;
     const pos=g.attributes.position,m=o.matrixWorld.elements;const P=[];
     for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);P.push(+(m[0]*x+m[4]*y+m[8]*z+m[12]).toFixed(4),+(m[1]*x+m[5]*y+m[9]*z+m[13]).toFixed(4),+(m[2]*x+m[6]*y+m[10]*z+m[14]).toFixed(4));}
     const I=g.index?Array.from(g.index.array):null;const mt=o.material;
     out.push({P,I,col:mt.color?mt.color.toArray():null,em:mt.emissive?mt.emissive.toArray():null,ei:mt.emissiveIntensity,met:mt.metalness,rough:mt.roughness,tr:mt.transmission||0,op:mt.opacity,tp:mt.type,cell:cellOf.get(o)||null});});
   return {meshes:out,camPos:f('cam').position.toArray(),n:L.config.n,radius:L.radius};}""",KEY)
  json.dump(r,open('/home/claude/lantern2/hex.json','w'))
  print(len(r['meshes']),sum(1 for m in r['meshes'] if m['cell']),sum(1 for m in r['meshes'] if m['cell'] and m['cell']['lit']),r['camPos'],r['radius'])
  b.close()
