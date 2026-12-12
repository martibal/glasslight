from pathlib import Path
import re,json,sys
P=Path(__file__).resolve().parent
B=Path(sys.argv[1]);R=Path(sys.argv[2]);R.mkdir(parents=True,exist_ok=True)
def rep(s,a,b):
 assert s.count(a)==1,(a[:150],s.count(a));return s.replace(a,b,1)
def literal(s,k,path):
 a=s.index('const '+k+'=')+len('const '+k+'=');_,z=json.JSONDecoder().raw_decode(s,a);return s[:a]+json.dumps(path.read_text())+s[z:]
for mode in ['production','test']:
 s=(B/f'Glasslight_R4_RC3_Signatur_{mode}.html').read_text()
 s=literal(s,'GLFX_PRESENT',P/'present_full.glsl');s=literal(s,'GLFX_PREVIEW_AA',P/'fxaa_full.glsl')
 # preserve physical glass shader and time domain, change only the clock input
 s=rep(s,'function glFXDuration(m){return ({12:1850,0:2350,1:2200,2:2050,3:2350,6:1400})[m]||2350;}','''function glFXSchedule(quiet=false){return quiet?{start:250,peak:700,sheet:1500,end:2200}:{start:250,peak:1350,sheet:3400,end:4400};}
function glFXDuration(m){return glFXSchedule().end-250;}
function glFXSmooth(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
function glFXTimeline(elapsed,quiet,m){const q=glFXSchedule(quiet),r=glFXSmooth((elapsed-q.start)/(q.peak-q.start)),fade=1-glFXSmooth((elapsed-q.sheet)/(q.end-q.sheet));const hold=Math.max(0,Math.min(1,(elapsed-q.peak)/(q.sheet-q.peak)));return {gain:r*fade*(quiet?.85:1),time:quiet?.54:Math.max(0,Math.min(1,elapsed/4400)),local:quiet?glFXPeak(m):glFXPeak(m)*r+hold*.035};}
function glFXGlassClock(v,elapsed){const q=v?.glFXSchedule||glFXSchedule(reduced);if(elapsed<q.peak)return elapsed*2000/q.peak;if(elapsed<q.sheet)return 2000+600*(elapsed-q.peak)/(q.sheet-q.peak);return 2600+1200*(elapsed-q.sheet)/(q.end-q.sheet);}
''')
 s=rep(s,'function glFXUpdate(v,elapsed,now){if(!v.glFXRate)v.glFXRate=glFXRate();glFXSample(v.glFXRate,now);v.glFXMode=glFXSelectedMode();const t=Math.min(1,Math.max(0,(elapsed-250)/(reduced?850:glFXDuration(v.glFXMode))));v.glFXProgress=reduced?glFXPeak(v.glFXMode):t;v.glFXMotion=reduced?.38*Math.sin(Math.PI*t):1;}','''function glFXUpdate(v,elapsed,now){if(!v.glFXRate)v.glFXRate=glFXRate();glFXSample(v.glFXRate,now);v.glFXMode??=glFXSelectedMode();const t=glFXTimeline(elapsed,v.glFXQuiet??reduced,v.glFXMode);v.glFXProgress=t.local;v.glFXMotion=t.gain;v.glFXRoomTime=t.time;v.glFXRoomGain=t.gain;}''')
 s=rep(s,'const present=gl9Quad({volume:{value:rays.texture}},GLFX_PRESENT);','''const present=gl9Quad({volume:{value:rays.texture},sourceUv:{value:new Te(.5,.5)},roomMode:{value:12},roomTime:{value:0},roomGain:{value:0},roomBrightness:{value:1},roomColor0:{value:new P(1,.5,.2)},roomColor1:{value:new P(.2,.8,.5)},roomColor2:{value:new P(.5,.3,1)},roomColor3:{value:new P(1,.3,.4)}},GLFX_PRESENT);''')
 s=rep(s,'renderer.setRenderTarget(previous);renderer.autoClear=false;o.present.render(renderer);','''renderer.setRenderTarget(previous);renderer.autoClear=false;const p=o.present.material.uniforms;p.sourceUv.value.set(Math.max(.18,Math.min(.82,(source.x+1)*.5)),Math.max(.18,Math.min(.82,(source.y+1)*.5)));p.roomMode.value=v.glFXMode;p.roomTime.value=v.glFXRoomTime??0;p.roomGain.value=v.glFXRoomGain??0;p.roomBrightness.value=u.brightness.value;for(let i=0;i<4;i++)p['roomColor'+i].value.set(...geo.colors[i]);o.present.render(renderer);''')
 # Preview shares screen layer in final full-resolution postpass, analytic lantern unchanged.
 s=rep(s,"const p={gl,program,post,glow,vao,fbo,tex,glowFbo,glowTex,raf:0,index:12,progress:0,w:0,h:0,quality:glFXRate(),samples:[]};", "const ru={};for(const k of ['sourceUv','roomMode','roomTime','roomGain','roomBrightness','roomColor0','roomColor1','roomColor2','roomColor3'])ru[k]=gl.getUniformLocation(post,k);const p={gl,program,post,glow,vao,fbo,tex,glowFbo,glowTex,raf:0,index:12,progress:0,roomTime:0,roomGain:0,w:0,h:0,quality:glFXRate(),samples:[]};")
 s=rep(s,'gl.uniform2f(postRes,w,h);gl.drawArrays(gl.TRIANGLES,0,3);','''gl.uniform2f(postRes,w,h);gl.uniform2f(ru.sourceUv,.5,.48);for(const [k,v] of Object.entries({roomMode:p.index,roomTime:p.roomTime,roomGain:p.roomGain,roomBrightness:glR4BrightnessValue()/100}))gl.uniform1f(ru[k],v);const colors=[[.95,.55,.18],[.22,.78,.63],[.42,.34,.91],[.85,.27,.43]];for(let i=0;i<4;i++)gl.uniform3f(ru['roomColor'+i],...colors[i]);gl.drawArrays(gl.TRIANGLES,0,3);''')
 a=s.index(' p.show=(i,play)=>');b=s.index(' p.show(12,false);return p;',a)
 s=s[:a]+''' p.show=(i,play)=>{cancelAnimationFrame(p.raf);p.index=i;p.progress=0;p.motion=0;p.roomTime=0;p.roomGain=0;p.quality=glFXRate();render();if(play){const start=performance.now(),quiet=!!reduced,duration=glFXSchedule(quiet).end;function step(now){if(finalePreview116!==p||!cv.isConnected||gl.isContextLost())return;glFXSample(p.quality,now);const elapsed=Math.min(duration,now-start),t=glFXTimeline(elapsed,quiet,i);p.progress=t.local;p.motion=t.gain;p.roomTime=t.time;p.roomGain=t.gain;render();if(elapsed<duration)p.raf=requestAnimationFrame(step);}p.raf=requestAnimationFrame(step);}};
'''+s[b:]
 # Start and settle deadline consistent with actual emitted light, not old window.
 s=rep(s,'if(elapsed>=250&&elapsed<250+(reduced?850:glFXDuration(glFXSelectedMode()))){','if(elapsed>=250&&elapsed<(v.glFXSchedule||glFXSchedule(reduced)).end){')
 s=rep(s,'else if(elapsed>=250+(reduced?850:glFXDuration(glFXSelectedMode()))&&!v.gl33ParticlesCleared)','else if(elapsed>=(v.glFXSchedule||glFXSchedule(reduced)).end&&!v.gl33ParticlesCleared)')
 s=rep(s,'Math.min(4.12,(elapsed-250)/2350*4.12)','Math.min(4.12,(elapsed-250)/(v.glFXSchedule.end-250)*4.12)')
 s=rep(s,'function gl33Envelope(elapsed,delay){if(celebration?.gl33Settled||celebration?.gl33Skipped)return .35;','function gl33Envelope(elapsed,delay){if(celebration?.gl33Settled||celebration?.gl33Skipped)return .35;elapsed=glFXGlassClock(celebration,elapsed);')
 s=rep(s,'v.gl33Settled?3800:Math.max(0,now-v.start)','v.gl33Settled?3800:glFXGlassClock(v,Math.max(0,now-v.start))')
 s=rep(s,"function gl33Begin(v){v.s4rOrder=s4rOrder();v.gl33Timing={", "function gl33Begin(v){v.glFXQuiet=!!reduced;v.glFXSchedule=glFXSchedule(v.glFXQuiet);v.glFXMode=glFXSelectedMode();v.s4rOrder=s4rOrder();v.gl33Timing={")
 s=rep(s,'plannedMs:3800,skipped:false','plannedMs:v.glFXSchedule.end,plannedSheetMs:v.glFXSchedule.sheet,plannedPeakMs:v.glFXSchedule.peak,skipped:false')
 s=rep(s,'gl33Timer(v,2000,now=>gl33Advance(v,now));gl33Timer(v,2600,now=>gl33Advance(v,now));gl33Timer(v,3800,now=>gl33Advance(v,now));','for(const at of [v.glFXSchedule.peak,v.glFXSchedule.sheet,v.glFXSchedule.end])gl33Timer(v,at,now=>gl33Advance(v,now));')
 # peak bookkeeping occurs at the physical peak.
 assert s.count('v.s4rPeakAt=v.start+2000')==2
 s=s.replace('v.s4rPeakAt=v.start+2000','v.s4rPeakAt=v.start+(v.glFXSchedule||glFXSchedule(reduced)).peak')
 s=rep(s,'Math.min(1200,v.start+3800-performance.now())','Math.min(1000,v.start+(v.glFXSchedule||glFXSchedule(reduced)).end-performance.now())')
 s=rep(s,'r.sheetReadyMs>=3500&&r.sheetReadyMs<=4000','r.sheetReadyMs>=r.plannedMs-100&&r.sheetReadyMs<=r.plannedMs+250')
 s=rep(s,'function gl33Advance(v,now){if(v.gl33Settled)return;const elapsed=now-v.start;if(elapsed>=2000)gl33Peak(v);if(elapsed>=2600)gl33Show(v,now);if(elapsed>=3800)gl33Settle(v);}','function gl33Advance(v,now){if(v.gl33Settled)return;const elapsed=now-v.start,q=v.glFXSchedule||glFXSchedule(reduced);if(elapsed>=q.peak)gl33Peak(v);if(elapsed>=q.sheet)gl33Show(v,now);if(elapsed>=q.end)gl33Settle(v);}')
 # Existing local atmosphere glow follows same clock (no material or backdrop change).
 s=rep(s,'const strength=v.gl33Skipped?.48:elapsed<250?0:elapsed<2000?.8*(elapsed-250)/1750:elapsed<2600?.8:.48;', 'const e=glFXGlassClock(v,elapsed);const strength=v.gl33Skipped?.48:e<250?0:e<2000?.8*(e-250)/1750:e<2600?.8:.48;')
 # new files are visually unapproved checkpoints; version unchanged as prior mandate
 f=R/f'Glasslight_R4_RC3_Fullskjerm_{mode}.html';f.write_text(s);print(f,f.stat().st_size,flush=True)
