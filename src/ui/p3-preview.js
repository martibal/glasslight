import './p3-preview.css';
import {P3} from '../levels/p3-manifest.js';
import {onboardingFor} from '../gameplay/p3-onboarding.js';
import {createP3Session} from '../gameplay/p3-session.js';
import {createP3World} from '../rendering/p3-world.js';
import {defaults,loadProgressResult,saveProgress} from '../storage/progress.ts';
import {createP3Measurement} from '../progression/p3-measurement.js';
import {createSound} from '../audio/sound.js';
import {createP3Audio} from '../audio/p3-audio.js';
import {creativeAvailable,creativePartial,creativeSlots as art} from '../rendering/p3-creative.js';
// Navigation start is the browser's monotonic zero; T1 is recorded after DOM construction.
const startedAt=0;

// Separate technical entry until the representative art is integrated. Never imported by main.
const root=document.querySelector('#p3-root');
const inspect=import.meta.env.MODE==='master'||import.meta.env.MODE==='p3-master'||import.meta.env.MODE==='p3-master-aac'||(import.meta.env.DEV&&new URLSearchParams(location.search).has('inspect'));
const loaded=inspect?{progress:defaults(),locked:false}:loadProgressResult();
if(loaded.locked){root.textContent='Update needed. This save was created by a newer version.';}else run();
function run(){
 const progress=loaded.progress,measure=createP3Measurement(localStorage,{enabled:!inspect,startedAt,build:creativeAvailable?'p3-creative-1.0.0-gpt':'p3-technical'});
 let mode='light',guide=true,notice='',preview=null,rewardPreview=0,materialPreview=null;
 const settings={sound:true,music:true,haptics:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,...progress.p3Settings};
 const session=createP3Session(progress,{inspect,persist:saveProgress,emit:measure.record});
 const legacyAudio=creativeAvailable||creativePartial?null:createSound(()=>settings.sound,()=>settings.music);
 let audioError='';const audio=createP3Audio({onError:e=>{audioError=e;root.dataset.audio='error';const status=root.querySelector('.audio-status');if(status)status.textContent='Audio unavailable';},onStatus:s=>{root.dataset.audio=s;}});audio.configure(settings);
 const unlock=()=>{legacyAudio?.wn();void audio.unlock();};document.addEventListener('pointerdown',unlock,{capture:true});document.addEventListener('keydown',unlock,{capture:true});
 root.classList.toggle('authored',creativeAvailable);root.innerHTML='<div class="technical">'+(creativeAvailable?'GLASSLIGHT · THE LIVING DIORAMA':creativePartial?'CREATIVE PACKAGE INCOMPLETE':'INTERNAL TECHNICAL PREVIEW · PLACEHOLDER ART')+'</div><h1>The Quay</h1><div class="street"><canvas aria-hidden="true"></canvas><span class="world-label"></span></div><div class="sites" aria-label="Restored places"></div><div id="p3-controls"></div>';
 if(creativeAvailable)root.style.setProperty('--paper','url("'+art.glass.paper+'")');
 const canvas=root.querySelector('canvas'),controls=root.querySelector('#p3-controls');
 let world;try{world=createP3World(canvas,{inspect,onCell:(i,kind)=>act(i,kind??mode),onFace:(i,kind)=>{session.face(i,kind);render();}});}catch{canvas.dataset.creative='error';}
 const make=(tag,text,props={})=>{const e=document.createElement(tag);e.textContent=text;Object.assign(e,props);return e;};
 const button=(text,fn,disabled=false)=>make('button',text,{onclick:fn,disabled,type:'button'});
 function rewards(before,after,action,completed){if(creativeAvailable){if(action)audio.feedback(1,action);if(completed)audio.feedback(4);if(Object.keys(after.world).some(x=>after.world[x]&&!before.world[x]))audio.feedback(5);if(!completed){if(after.faces.some((x,i)=>x&&!before.faces[i]))audio.feedback(3);else if(after.regions.some(x=>!before.regions.includes(x)))audio.feedback(2);}}else if(legacyAudio&&action){if(settings.haptics)legacyAudio.ur(12);legacyAudio.ye(action==='frost'?330:523,.18,.045);}}
 function act(i,kind){materialPreview=null;rewardPreview=0;const before=session.feedback();if(session.change(i,kind)){notice='';const v=session.state.cells[i];rewards(before,session.feedback(),v===3?'light':v===1?'frost':'clear',session.state.complete&&!before.world[session.state.position.site]);render();}}
 function render(){
  const s=session.state,b=s.position.board,f=session.feedback(),n=b.n,offset=s.face*n*n;
  const oldFocus=controls.contains(document.activeElement)?document.activeElement.dataset.focusKey:null;
  const onboarding=onboardingFor(s.position,s.cells,guide&&!s.complete);
  const worldState=preview??f.world;const sceneCells=s.cells.slice();const materialIndex=offset+b.reg.slice(offset,offset+n*n).findIndex((r,j)=>r>=0&&!b.given.includes(offset+j));if(inspect&&materialPreview!==null&&materialIndex>=offset)sceneCells[materialIndex]=materialPreview;
  root.querySelector('.world-label').textContent=(canvas.dataset.creative==='error'?'3D unavailable · ':'')+'The Quay · '+Object.values(worldState).filter(Boolean).length+' places lit';
  root.querySelector('.sites').replaceChildren(...P3.map(p=>{const e=make('span',(worldState[p.site]?'✓ ':'○ ')+p.site.replaceAll('-',' '));e.className=worldState[p.site]?'on':'';return e;}));
  world?.render({world:worldState,position:P3.indexOf(s.position)+1,board:b,cells:sceneCells,face:s.face,faces:f.faces,regions:f.regions,conflicts:f.conflicts,hint:s.hint??(onboarding.focus.length?{level:1,focus:onboarding.focus,reason:null,action:null}:null),focus:s.view==='Focus',view:s.view,rewardLevel:rewardPreview,motion:settings.motion});
  controls.className=s.view==='Focus'?'focused':'';root.classList.toggle('focus-view',s.view==='Focus');controls.replaceChildren(make('h1',s.position.title));
  if(onboarding.text)controls.append(make('p',onboarding.text));
  if(s.complete){
   controls.append(make('p','Lantern restored. Its light stays in the street.'),button('Continue',()=>{if(session.next()){guide=true;mode='light';render();}},s.position.id==='Q06'),button('Replay',()=>{session.restart();render();}));
  }else{
   const nav=make('div','',{className:'row'});
   if(b.k>1){for(let i=0;i<b.k;i++){const marked=[...onboarding.focus,...(s.hint?.focus??[])].some(cell=>Math.floor(cell/(n*n))===i);const btn=button('Face '+(i+1)+(f.faces[i]?' ✓':'')+(marked?' · Hint':''),()=>{session.face(i);render();});btn.dataset.focusKey='face-'+i;btn.setAttribute('aria-pressed',String(i===s.face));nav.append(btn);}}
   nav.append(button(s.view==='Focus'?'World view':'Focus view',()=>{session.focus(s.view!=='Focus');render();}));
   controls.append(nav);
   const modes=make('div','',{className:'row'});for(const k of ['light','frost']){const btn=button(k==='light'?'Place light':'Mark frost',()=>{mode=k;render();});btn.setAttribute('aria-pressed',String(mode===k));modes.append(btn);}modes.append(button('Undo',()=>{const before=session.feedback();if(session.undo())rewards(before,session.feedback(),'clear',false);render();},!s.history.length));controls.append(modes);

   const grid=make('div','',{className:'board'});grid.style.gridTemplateColumns='repeat('+n+',1fr)';grid.setAttribute('role','group');grid.setAttribute('aria-label','Face '+(s.face+1)+' puzzle');
   const bad=new Set(f.conflicts.flatMap(x=>x.slice(0,2)));
   for(let j=0;j<n*n;j++){const i=offset+j,v=sceneCells[i],given=b.given.includes(i),region=b.reg[i];
    let heldAt=null;const el=button('',()=>act(i,heldAt!==null&&performance.now()-heldAt>=500?'frost':mode),given||region<0);el.dataset.focusKey='cell-'+i;el.onpointerdown=()=>{heldAt=performance.now();};el.onpointercancel=()=>{heldAt=null;};el.className='cell '+(v===3?'lit':v===1?'frost':'')+(given?' given':'')+(bad.has(i)?' conflict':'')+(s.hint?.focus.includes(i)||onboarding.focus.includes(i)?' hinted':'')+(s.hint?.action?.cells.includes(i)?' target':'');
    for(const [side,edge,neighbor] of [['top',j<n,i-n],['bottom',j>=n*(n-1),i+n],['left',j%n===0,i-1],['right',j%n===n-1,i+1]])if(edge||b.reg[neighbor]!==region)el.style.setProperty('border-'+side+'-width','3px');
    el.style.setProperty('--pane','hsl('+((region*73+190)%360)+' 24% 31%)');if(creativeAvailable){const bg=art.glass.empty[region%8],fg=v===3?art.glass.lit:v===1?art.glass.frost[i%4]:null;el.style.backgroundImage=[fg,bg].filter(Boolean).map(x=>'url("'+x+'")').join(',');el.style.backgroundSize='cover';}el.append(make('small','R'+(region+1)),make('span',v===3?'●':v===1?'×':'·'));
    el.setAttribute('aria-label','Face '+(s.face+1)+', row '+(Math.floor(j/n)+1)+', column '+(j%n+1)+', region '+(region+1)+', '+(given?'given light':v===3?'light':v===1?'frost':'empty'));
    el.oncontextmenu=e=>{e.preventDefault();if(e.pointerType!=='touch'){heldAt=null;act(i,'frost');}};grid.append(el);
   }
   if(b.k>1&&!b.open){const wrap=make('div','',{className:'board-wrap'});const edge=(fno,col,label)=>{const pane=make('div','',{className:'seam-column'});pane.style.gridTemplateRows='repeat('+n+',1fr)';pane.setAttribute('aria-label',label+' neighbouring face '+(fno+1));for(let r=0;r<n;r++){const i=fno*n*n+r*n+col,v=s.cells[i],e=button(v===3?'●':v===1?'×':'·',()=>{session.face(fno,'direct');render();});e.className='seam-cell '+(v===3?'lit':v===1?'frost':'')+([...onboarding.focus,...(s.hint?.focus??[]),...(s.hint?.action?.cells??[])].includes(i)?' hinted':'');e.setAttribute('aria-label',label+' face '+(fno+1)+', row '+(r+1)+', '+(v===3?'light':v===1?'frost':'empty')+'; select face');if(creativeAvailable)e.style.backgroundImage='url("'+art.glass.empty[b.reg[i]%8]+'")';pane.append(e);}return pane;};wrap.append(edge((s.face+b.k-1)%b.k,n-1,'Left'),grid,edge((s.face+1)%b.k,0,'Right'));controls.append(wrap);}else controls.append(grid);
   const hintbar=make('div','',{className:'row'});for(let level=1;level<=3;level++)hintbar.append(button('Hint '+level,()=>{const h=session.hint(level);notice=h?.reason??(h?'Look at the highlighted panes.':'No deduction available.');if(h?.action){const i=h.action.cells[0];session.face(Math.floor(i/(n*n)),'hint');notice+=' '+({light:'Place a light',frost:'Mark frost',clear:'Remove the assumption'}[h.action.type])+'.';}render();}));controls.append(hintbar);
   controls.append(button(guide?'Hide guide':'Show guide',()=>{guide=!guide;render();}),button('Restart board',()=>{session.restart();render();}));
  }
  const msg=make('p',creativePartial?'Creative package incomplete. Import all manifest files.':canvas.dataset.creative==='error'?'Creative resources failed to load.':s.saveFailed?'Progress could not be saved. Retry before leaving.':(notice||audioError&&'Audio unavailable'),{className:'notice'});msg.setAttribute('role','status');controls.append(msg);
  if(s.saveFailed)controls.append(button('Retry save',()=>{const before=session.feedback(),was=session.state.complete;session.retrySave();rewards(before,session.feedback(),null,!was&&session.state.complete&&!before.world[session.state.position.site]);render();}));
  const setting=make('div','',{className:'settings'});setting.append(make('span',audioError?'Audio unavailable':'',{className:'audio-status'}));for(const [key,label] of [['sound','Sound'],['music','Music'],['haptics','Haptics'],['motion','Motion']]){const l=make('label',''),c=make('input','',{type:'checkbox',checked:settings[key]});c.onchange=()=>{settings[key]=c.checked;if(key==='music')legacyAudio?.setMusic(c.checked);audio.configure(settings);if(!inspect){progress.p3Settings={...settings};session.retrySave();}render();};l.append(c,document.createTextNode(label));setting.append(l);}controls.append(setting);
  if(inspect){const panel=make('div','',{className:'inspection'});panel.append(make('p','Master inspection — no player storage or metrics'));const sel=make('select','');for(const p of P3)sel.append(new Option(p.id+' '+p.title,p.id));sel.value=s.position.id;sel.onchange=()=>{session.open(sel.value);notice='';guide=true;preview=null;rewardPreview=0;materialPreview=null;render();};panel.append(sel,button('World before',()=>{preview=Object.fromEntries(P3.map(p=>[p.site,false]));render();}),button('World after',()=>{preview=Object.fromEntries(P3.map(p=>[p.site,true]));render();}),button('Live world',()=>{preview=null;render();}));const rewards=make('div','',{className:'row'});for(let i=0;i<=5;i++)rewards.append(button(i?'Feedback '+i:'Live feedback',()=>{rewardPreview=i;if(i)audio.feedback(i);render();}));const materials=make('div','',{className:'row'});for(const [label,value] of [['Live material',null],['Empty material',0],['Frost material',1],['Light material',3]])materials.append(button(label,()=>{materialPreview=value;render();}));panel.append(rewards,make('p',rewardPreview?'Inspect feedback level '+rewardPreview:'Live feedback'),materials,button('Reset inspection board',()=>{session.restart();materialPreview=null;rewardPreview=0;preview=null;guide=true;render();}),button('Audition light',()=>audio.feedback(1,'light')),button('Audition frost',()=>audio.feedback(1,'frost')),button('Audition clear',()=>audio.feedback(1,'clear')));controls.append(panel);}
  else controls.append(button('Export local test data',()=>{if(!confirm('Export local play-test data from this device?'))return;const url=URL.createObjectURL(new Blob([measure.export()],{type:'application/json'})),a=make('a','',{href:url,download:'glasslight-p3-metrics.json'});a.click();setTimeout(()=>URL.revokeObjectURL(url),0);}));
  session.markReady();
  if(oldFocus)Array.from(controls.querySelectorAll('[data-focus-key]')).find(e=>e.dataset.focusKey===oldFocus)?.focus({preventScroll:true});
 }
 session.start();render();
 document.addEventListener('visibilitychange',()=>{legacyAudio?.onVisibility(document.hidden);audio.pause(document.hidden);if(document.hidden){session.pause();measure.record({type:'session_paused',board:session.state.position.id});}else session.resume();});
 addEventListener('pagehide',()=>{session.pause('pagehide');measure.record({type:'session_ended',board:session.state.position.id,activeMs:session.state.activeMs});});
}
