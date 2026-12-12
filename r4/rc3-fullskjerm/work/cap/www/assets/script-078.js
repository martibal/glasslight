/* Install after the baseline initialization. Three.js owns the WebGL restoration;
   we pause input/rendering, save the logical state, and invalidate custom targets. */
(()=>{
 if(typeof renderer==='undefined'||!renderer||!canvas)return;
 const status=document.createElement('div');status.id='glP36ContextStatus';status.hidden=true;status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.style.cssText='position:fixed;inset:0;z-index:2147483646;background:#0e1430ed;color:#f4f1ea;display:grid;place-items:center;padding:28px;text-align:center;pointer-events:auto;';document.body.append(status);
 const gamePause=()=>{if(screen35==='game'&&!finishLatched)pause35();};
 const gameResume=()=>{if(!document.hidden&&screen35==='game'&&!finishLatched&&!$('#atmosphereDialog36')?.open)resume35();};
 const cancel=()=>{gl19CancelBuy();GLP36Lifecycle.cancelPending(gl27PendingBuy);gl27PendingBuy=null;};
 const releaseGPU=()=>{gl30ClearBatch();s5DisposeCompletionBloom();gl31AllDirty=true;};
 const life=GLP36Lifecycle.create({cancel,pause:gamePause,resume:gameResume,save:()=>{if(ready35&&!loading35){if(screen35==='game')persist35();else write35();}},advance:()=>{if(celebration)gl33Advance(celebration,performance.now());},dirty:()=>{dirty=true;},overlay:on=>{status.textContent=GL34.t('p36.contextLost');status.hidden=!on;},release:releaseGPU,rebuild:()=>{renderer.resetState();renderer.setRenderTarget(null);gl31AllDirty=true;gl9ResetRate(renderer,screen35==='game'?'game':'hero');lastW=lastH=0;dirty=true;}});
 const resumeBase=resume35;resume35=function(...a){if(!life.blocked)return resumeBase(...a);};
 const render=s4Render;s4Render=function(...a){if(!life.blocked)return render(...a);};
 canvas.addEventListener('webglcontextlost',e=>life.lost(e));canvas.addEventListener('webglcontextrestored',()=>life.restored());
 for(const name of ['pointerdown','pointerup','pointermove','click','wheel'])canvas.addEventListener(name,e=>{if(life.blocked){e.preventDefault();e.stopImmediatePropagation();}},{capture:true,passive:false});
 // Existing baseline listeners also persist; writes are unchanged/idempotent.
 document.addEventListener('visibilitychange',()=>document.hidden?life.background():life.foreground(),{capture:true});window.addEventListener('pagehide',()=>life.background(),{capture:true});window.addEventListener('pageshow',()=>{if(!document.hidden)life.foreground();});
})();
