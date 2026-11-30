import {C,je,Rt,ve,Ee,Js,us,Mn,Zs,hs} from '../rendering/three.js';
export function createParticles({scene,glowTexture,ringTexture,reducedMotion,cellPosition,cellNormal}){
 const particles=[],rings=[],capacity=600,geometry=new ve(),positions=new Float32Array(capacity*3),colors=new Float32Array(capacity*3);
 geometry.setAttribute('position',new Ee(positions,3));geometry.setAttribute('color',new Ee(colors,3));geometry.setDrawRange(0,0);
 scene.add(new Js(geometry,new us({size:.09,map:glowTexture,vertexColors:true,transparent:true,depthWrite:false,blending:Mn})));
 function emit(cell,count=26,color=new Rt('#ffd58a')){
  if(reducedMotion)return;const position=cellPosition(cell),normal=cellNormal(cell);
  for(let i=0;i<count;i++){if(particles.length>=capacity)break;const velocity=new C(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(.6+Math.random()*1.4).add(normal.clone().multiplyScalar(1.2));particles.push({position:position.clone(),velocity,life:1,decay:.9+Math.random()*.8,color:color.clone()});}
  const sprite=new Zs(new hs({map:ringTexture,transparent:true,blending:Mn,depthWrite:false,color:'#ffe3a0'}));sprite.position.copy(position);sprite.scale.setScalar(.1);scene.add(sprite);rings.push({sprite,start:performance.now()});
 }
 function update(dt,now){let n=0;for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=dt*p.decay;if(p.life<=0){particles.splice(i,1);continue;}p.velocity.y-=dt*.6;p.velocity.multiplyScalar(1-dt*1.5);p.position.addScaledVector(p.velocity,dt);positions.set([p.position.x,p.position.y,p.position.z],n*3);colors.set([p.color.r*p.life,p.color.g*p.life,p.color.b*p.life],n*3);n++;}geometry.setDrawRange(0,n);geometry.attributes.position.needsUpdate=true;geometry.attributes.color.needsUpdate=true;
  for(let i=rings.length-1;i>=0;i--){const r=rings[i],a=(now-r.start)/600;if(a>=1){scene.remove(r.sprite);r.sprite.material.dispose();rings.splice(i,1);continue;}r.sprite.scale.setScalar(.1+a*.9);r.sprite.material.opacity=1-a;}
 }
 function clear(){particles.length=0;for(const r of rings){scene.remove(r.sprite);r.sprite.material.dispose();}rings.length=0;geometry.setDrawRange(0,0);}
 return {emit,update,clear};
}
