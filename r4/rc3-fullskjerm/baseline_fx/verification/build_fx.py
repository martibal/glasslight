from pathlib import Path
import json,re,hashlib
P=Path(__file__).parent;R=P/'release';R.mkdir(exist_ok=True)
def rep(s,a,b):
 assert s.count(a)==1,(a[:100],s.count(a));return s.replace(a,b,1)
def replace_literal(s,k,new):
 pat=r'\b'+k+r'=("(?:[^"\\]|\\.)*")';m=re.search(pat,s);assert m;return s[:m.start(1)]+json.dumps(new)+s[m.end(1):]
for mode in ['production','test']:
 src=P.parent/f'Glasslight_R4_RC3_{mode}.html';s=src.read_text()
 s=replace_literal(s,'FRAG116',(P/'preview_after.glsl').read_text());s=replace_literal(s,'GAMEFRAG116',(P/'game_after.glsl').read_text())
 a=s.index('function stopFinalePreview116(){');b=s.index('function openFinaleVisual116(){',a);s=s[:a]+(P/'preview_runtime.js').read_text()+s[b:]
 # Keep all old timing, result, wave, safe material and input paths; replace only active particle/volume drawing branch.
 a=s.index('if(elapsed>=250&&elapsed<2600&&!reduced){if(finaleChoice116())');b=s.index('else if(elapsed>=2600&&!v.gl33ParticlesCleared)',a)
 s=s[:a]+'''if(elapsed>=250&&elapsed<2600&&!reduced){glFXUpdate(v,elapsed,now);if(v.glFXParticlesFallback)drawCelebrationParticles(Math.min(4.12,(elapsed-250)/2350*4.12),now,v.profile);}'''+s[b:]
 s=rep(s,"()=>gl31Phase('bloom',()=>s4rBloomPass(renderCam))", "()=>{gl31Phase('bloom',()=>s4rBloomPass(renderCam));if(!celebration?.glFXParticlesFallback)glFXRender(renderCam);}")
 s=rep(s,"pr.disabled=id==='original';pr.onclick=()=>{p?.show(a.mode-1,true);status.textContent=GL10_NAMES[id];};", "pr.onclick=()=>{p?.show(id==='original'?12:a.mode-1,true);status.textContent=GL10_NAMES[id]||GL34.t('atelier.original');};")
 # Existing masked bloom now half the actual drawing buffer, or quarter after measured low frame rate.
 s=rep(s,"const low=glP36QualityLow(),f=low?.20:.35,w=Math.max(64,Math.round((gl32Enabled?document.documentElement.clientWidth:canvas.clientWidth)*f)),h=Math.max(64,Math.round((gl32Enabled?window.innerHeight:canvas.clientHeight)*f));", "const low=glP36QualityLow()||!!celebration?.glFXRate?.low,f=low?.25:.5,w=Math.max(64,Math.round(canvas.width*f)),h=Math.max(64,Math.round(canvas.height*f));")
 s=rep(s,"if((s4rMask.width!==w||s4rMask.height!==h)&&(!gl32Enabled||warm||low))", "if(s4rMask.width!==w||s4rMask.height!==h)")
 # Clean up extra targets at completion end, skip, board switch, context lifecycle (existing disposal callers).
 s=rep(s,'function disposeFinale116(){if(finaleMesh116)', 'function disposeFinale116(){glFXDispose();if(finaleMesh116)')
 # Insert declarations immediately before startup so all earlier functions can use them safely after script evaluation.
 anchor='try{setup();init35();gl20Warm()}catch(e)';assert s.count(anchor)==1
 runtime='\nconst GLFX_PREVIEW_AA='+json.dumps((P/'fxaa.glsl').read_text())+';\nconst GLFX_PREVIEW_GLOW='+json.dumps((P/'preview_glow.glsl').read_text())+';\nconst GLFX_PRESENT='+json.dumps((P/'present.glsl').read_text())+';\nconst GLFX_COMPOSE='+json.dumps((P/'compose.glsl').read_text())+';\n'+(P/'game_runtime.js').read_text()+'\n'
 s=rep(s,anchor,runtime+anchor)
 # Metadata version remains mandated rc3, distinct package name FX. No save changes.
 out=R/f'Glasslight_R4_RC3_FX_{mode}.html';out.write_text(s);print(mode,out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest(),flush=True)
