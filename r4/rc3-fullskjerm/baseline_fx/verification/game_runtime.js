// FX checkpoint: no game-state or save mutation except ephemeral frame fields on celebration.
function glFXRate(){return {last:0,start:0,frames:0,low:false,fps:null};}
function glFXSample(q,now){if(!q.last||now<=q.last||now-q.last>1000){q.last=q.start=now;q.frames=0;return q;}q.last=now;q.frames++;const elapsed=now-q.start;if(elapsed>=500&&q.frames>=3){q.fps=q.frames*1000/elapsed;if(q.fps<50)q.low=true;q.start=now;q.frames=0;}return q;}
function glFXUpdate(v,elapsed,now){if(!v.glFXRate)v.glFXRate=glFXRate();glFXSample(v.glFXRate,now);v.glFXProgress=Math.min(.999,Math.max(0,(elapsed-250)/2350));v.glFXMode=finaleChoice116()?.mode-1;if(!Number.isFinite(v.glFXMode))v.glFXMode=12;}
let glFXResources=null;
function glFXDispose(){const o=glFXResources;glFXResources=null;if(!o)return;o.depth.dispose();o.volume.dispose();o.rays.dispose();for(const q of [o.ray,o.compose,o.present]){q.material.dispose();q.dispose();}}
function glFXRender(rc){const v=celebration;if(!v||v.gl33Settled||v.gl33Skipped||v.gl33ParticlesCleared||reduced||v.glFXProgress===undefined||!rc)return;
 const gl=renderer.getContext();if(gl.isContextLost())return;const start=performance.now(),low=v.glFXRate.low,f=low?.32:.5,w=Math.max(1,Math.round(canvas.width*f)),h=Math.max(1,Math.round(canvas.height*f));const previous=renderer.getRenderTarget(),auto=renderer.autoClear;
 try{
  if(!glFXResources){const depth=new Vn(w,h,{depthBuffer:true,stencilBuffer:false,depthTexture:new O2(w,h)}),volume=new Vn(w,h,{depthBuffer:false,stencilBuffer:false}),rays=new Vn(w,h,{depthBuffer:false,stencilBuffer:false});const ray=gl9Quad({sceneDepth:{value:depth.depthTexture},clipToLocal:{value:rc.projectionMatrixInverse.clone()},eyeLocal:{value:new P()},mode:{value:0},progress:{value:0},quality:{value:0},brightness:{value:1}},GAMEFRAG116);
   const compose=gl9Quad({volume:{value:volume.texture},sourceUv:{value:new Te(.5,.5)},quality:{value:0}},GLFX_COMPOSE);const present=gl9Quad({volume:{value:rays.texture}},GLFX_PRESENT);present.material.transparent=true;present.material.premultipliedAlpha=true;present.material.blending=1;glFXResources={depth,volume,rays,ray,compose,present};}
  const o=glFXResources;if(o.depth.width!==w||o.depth.height!==h){o.depth.setSize(w,h);o.volume.setSize(w,h);o.rays.setSize(w,h);} // one actual depth pass; same safe-scoped materials, camera and batched geometry
  renderer.autoClear=true;renderer.setRenderTarget(o.depth);renderer.render(scene,rc);
  const u=o.ray.material.uniforms,scale=1.48*Math.max(.75,sizeFrame()/5);const core=lantern?.innerCore||root?.userData.innerCore;
  const source=new P();if(core?.coreOrb)core.coreOrb.getWorldPosition(source);else if(lantern?.shell)lantern.shell.getWorldPosition(source);else root.getWorldPosition(source);
  // World-aligned field for all lantern faces, not the active face's local origin.
  const toLocal=rc.matrixWorld.clone().identity().makeTranslation(-source.x,-source.y,-source.z);const unit=rc.matrixWorld.clone().identity().makeScale(1/scale,1/scale,1/scale);toLocal.premultiply(unit);
  u.clipToLocal.value.copy(toLocal).multiply(rc.matrixWorld).multiply(rc.projectionMatrixInverse);rc.getWorldPosition(u.eyeLocal.value);u.eyeLocal.value.applyMatrix4(toLocal);u.mode.value=v.glFXMode;u.progress.value=v.glFXProgress;u.quality.value=low?1:0;u.brightness.value=glR4BrightnessValue()/100;u.sceneDepth.value=o.depth.depthTexture;
  renderer.setRenderTarget(o.volume);renderer.clear();o.ray.render(renderer);
  source.project(rc);const z=o.compose.material.uniforms;z.sourceUv.value.set((source.x+1)*.5,(source.y+1)*.5);z.quality.value=low?1:0;renderer.setRenderTarget(o.rays);renderer.clear();o.compose.render(renderer);renderer.setRenderTarget(previous);renderer.autoClear=false;o.present.render(renderer);
  if(!PRODUCTION){v.glFXFrames??=[];v.glFXFrames.push({mode:v.glFXMode,low,w,h,fps:v.glFXRate.fps,cpuMs:performance.now()-start});if(v.glFXFrames.length>400)v.glFXFrames.shift();}
 }catch(e){v.glFXParticlesFallback=true;glFXDispose();console.warn('Volumetric completion unavailable',e.message);}finally{renderer.setRenderTarget(previous);renderer.autoClear=auto;}
}
