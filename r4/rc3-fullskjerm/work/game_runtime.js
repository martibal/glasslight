// FX checkpoint: no game-state or save mutation except ephemeral frame fields on celebration.
function glFXRate(){return {last:0,start:0,frames:0,low:false,fps:null};}
function glFXSample(q,now){if(!q.last||now<=q.last||now-q.last>1000){q.last=q.start=now;q.frames=0;return q;}q.last=now;q.frames++;const elapsed=now-q.start;if(elapsed>=500&&q.frames>=3){q.fps=q.frames*1000/elapsed;if(q.fps<50)q.low=true;q.start=now;q.frames=0;}return q;}
function glFXDuration(m){return ({12:1850,0:2350,1:2200,2:2050,3:2350,6:1400})[m]||2350;}
function glFXPeak(m){return ({12:.67,0:.64,1:.58,2:.62,3:.60,6:.31})[m]||.52;}
function glFXSelectedMode(){const m=finaleChoice116()?.mode-1;return Number.isFinite(m)?m:12;}
function glFXUpdate(v,elapsed,now){if(!v.glFXRate)v.glFXRate=glFXRate();glFXSample(v.glFXRate,now);v.glFXMode=glFXSelectedMode();const t=Math.min(1,Math.max(0,(elapsed-250)/(reduced?850:glFXDuration(v.glFXMode))));v.glFXProgress=reduced?glFXPeak(v.glFXMode):t;v.glFXMotion=reduced?.38*Math.sin(Math.PI*t):1;}
// Physical board bounds from glass-cell world centers; no mutations of scene or save.
function glFXGeometry(v,source){
 if(v.glFXGeometry)return v.glFXGeometry;
 const list=(lantern?lantern.faces.flatMap(f=>f.cells):cells).filter(c=>!c.missing&&c.mesh?.getWorldPosition);
 const lo=new P(Infinity,Infinity,Infinity),hi=new P(-Infinity,-Infinity,-Infinity),q=new P(),points=[];
 for(const c of list){c.mesh.getWorldPosition(q);if(![q.x,q.y,q.z].every(Number.isFinite))continue;lo.min(q);hi.max(q);points.push({p:q.clone(),t:c.tint});}
 const fallback=1.48*Math.max(.75,sizeFrame()/5);
 const center=points.length?lo.clone().add(hi).multiplyScalar(.5):source.clone();
 const scale=points.length?Math.max(.45,(hi.x-lo.x+0.8)/1.96,(hi.y-lo.y+0.8)/2.28,(hi.z-lo.z+0.8)/1.96):fallback;
 const sums=Array.from({length:4},()=>({r:0,g:0,b:0,n:0}));
 for(const {p,t} of points){if(!t||![t.r,t.g,t.b].every(Number.isFinite))continue;const a=Math.atan2(p.z-center.z,p.x-center.x),k=((Math.round(a/(Math.PI*.5))%4)+4)%4,c=sums[k];c.r+=t.r;c.g+=t.g;c.b+=t.b;c.n++;}
 const defaults=[[.9,.53,.16],[.20,.76,.63],[.48,.32,.90],[.84,.24,.39]];
 const colors=sums.map((a,i)=>{if(!a.n)return defaults[i];const z=Math.max(.05,a.r/a.n,a.g/a.n,a.b/a.n);return [a.r/a.n/z,a.g/a.n/z,a.b/a.n/z].map(x=>.16+.84*x);});
 // Place rings below the actual geometry; cathedral and aurora emerge above actual top.
 const floor=points.length?(lo.y-.40-center.y)/scale+.08:-1.10;
 const top=points.length?(hi.y+.40-center.y)/scale+.08:1.22;
 return v.glFXGeometry={center,scale,floor,top,colors};
}
let glFXResources=null;
function glFXDispose(){const o=glFXResources;glFXResources=null;if(!o)return;o.depth.dispose();o.volume.dispose();o.rays.dispose();for(const q of [o.ray,o.compose,o.present]){q.material.dispose();q.dispose();}}
function glFXRender(rc){const v=celebration;if(!v||v.gl33Settled||v.gl33Skipped||v.gl33ParticlesCleared||v.glFXProgress===undefined||!rc)return;
 const gl=renderer.getContext();if(gl.isContextLost())return;const start=performance.now(),low=v.glFXRate.low,f=low?.32:.5,w=Math.max(1,Math.round(canvas.width*f)),h=Math.max(1,Math.round(canvas.height*f));const previous=renderer.getRenderTarget(),auto=renderer.autoClear;
 try{
  if(!glFXResources){const depth=new Vn(w,h,{depthBuffer:true,stencilBuffer:false,depthTexture:new O2(w,h)}),volume=new Vn(w,h,{depthBuffer:false,stencilBuffer:false}),rays=new Vn(w,h,{depthBuffer:false,stencilBuffer:false});const ray=gl9Quad({sceneDepth:{value:depth.depthTexture},clipToLocal:{value:rc.projectionMatrixInverse.clone()},eyeLocal:{value:new P()},mode:{value:0},progress:{value:0},quality:{value:0},brightness:{value:1},motion:{value:1},sigFloor:{value:-1.10},sigTop:{value:1.22},sigColor0:{value:new P(1,.5,.2)},sigColor1:{value:new P(.2,.8,.5)},sigColor2:{value:new P(.5,.3,1)},sigColor3:{value:new P(1,.3,.4)}},GAMEFRAG116);
   const compose=gl9Quad({volume:{value:volume.texture},sourceUv:{value:new Te(.5,.5)},quality:{value:0}},GLFX_COMPOSE);const present=gl9Quad({volume:{value:rays.texture}},GLFX_PRESENT);present.material.transparent=true;present.material.premultipliedAlpha=true;present.material.blending=1;glFXResources={depth,volume,rays,ray,compose,present};}
  const o=glFXResources;if(o.depth.width!==w||o.depth.height!==h){o.depth.setSize(w,h);o.volume.setSize(w,h);o.rays.setSize(w,h);} // one actual depth pass; same safe-scoped materials, camera and batched geometry
  renderer.autoClear=true;renderer.setRenderTarget(o.depth);renderer.render(scene,rc);
  const u=o.ray.material.uniforms;const core=lantern?.innerCore||root?.userData.innerCore;
  const source=new P();if(core?.coreOrb)core.coreOrb.getWorldPosition(source);else if(lantern?.shell)lantern.shell.getWorldPosition(source);else root.getWorldPosition(source);const geo=glFXGeometry(v,source),scale=geo.scale;source.copy(geo.center);u.sigFloor.value=geo.floor;u.sigTop.value=geo.top;for(let i=0;i<4;i++)u["sigColor"+i].value.set(...geo.colors[i]);
  // World-aligned field for all lantern faces, not the active face's local origin.
  const toLocal=rc.matrixWorld.clone().identity().makeTranslation(-source.x,-source.y,-source.z);const unit=rc.matrixWorld.clone().identity().makeScale(1/scale,1/scale,1/scale);toLocal.premultiply(unit);
  u.clipToLocal.value.copy(toLocal).multiply(rc.matrixWorld).multiply(rc.projectionMatrixInverse);rc.getWorldPosition(u.eyeLocal.value);u.eyeLocal.value.applyMatrix4(toLocal);u.mode.value=v.glFXMode;u.progress.value=v.glFXProgress;u.quality.value=low?1:0;u.brightness.value=glR4BrightnessValue()/100;u.motion.value=v.glFXMotion??1;u.sceneDepth.value=o.depth.depthTexture;
  renderer.setRenderTarget(o.volume);renderer.clear();o.ray.render(renderer);
  source.project(rc);const z=o.compose.material.uniforms;z.sourceUv.value.set((source.x+1)*.5,(source.y+1)*.5);z.quality.value=low?1:0;renderer.setRenderTarget(o.rays);renderer.clear();o.compose.render(renderer);renderer.setRenderTarget(previous);renderer.autoClear=false;o.present.render(renderer);
  if(!PRODUCTION){v.glFXFrames??=[];v.glFXFrames.push({mode:v.glFXMode,low,w,h,fps:v.glFXRate.fps,cpuMs:performance.now()-start});if(v.glFXFrames.length>400)v.glFXFrames.shift();}
 }catch(e){v.glFXParticlesFallback=true;glFXDispose();console.warn('Volumetric completion unavailable',e.message);}finally{renderer.setRenderTarget(previous);renderer.autoClear=auto;}
}
