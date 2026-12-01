import './p3-preview.css';
import {P3} from '../levels/p3-manifest.js';
import {onboardingFor} from '../gameplay/p3-onboarding.js';
import {seamRelation} from '../gameplay/p3-seam.js';
import {createP3Session} from '../gameplay/p3-session.js';
import {createP3World} from '../rendering/p3-world.js';
import {defaults,loadProgressResult,saveProgress} from '../storage/progress.ts';
import {createP3Measurement} from '../progression/p3-measurement.js';
import {createSound} from '../audio/sound.js';
import {createP3Audio} from '../audio/p3-audio.js';
import {creativeAvailable,creativePartial,creativeSlots as art} from '../rendering/p3-creative.js';

// Separate entry from the legacy game; never imported by main.js.
// Layout: the 3D lantern is the one primary play surface and fills the screen. Controls are a
// compact dock. The DOM grid (screen readers, precision, keyboard) is a drawer, not a second board.
const root=document.querySelector('#p3-root');
const inspect=import.meta.env.MODE==='master'||import.meta.env.MODE==='p3-master'||import.meta.env.MODE==='p3-master-aac'||(import.meta.env.DEV&&new URLSearchParams(location.search).has('inspect'));
const loaded=inspect?{progress:defaults(),locked:false}:loadProgressResult();

const make=(tag,text,props={})=>{const e=document.createElement(tag);if(text!==null&&text!==undefined)e.textContent=text;Object.assign(e,props);return e;};
const MODES=[['light','Place light','●'],['frost','Mark frost','✱']];

function run(){
 const progress=loaded.progress,measure=createP3Measurement(localStorage,{enabled:!inspect,startedAt:0,build:creativeAvailable?'p3-creative-1.0.0-gpt':'p3-technical'});
 let mode='light',guide=true,notice='',preview=null,rewardPreview=0,materialPreview=null,sheet=null,cursor=null,hintLevel=0,celebrating=false;
 const settings={sound:true,music:true,haptics:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,...progress.p3Settings};
 const session=createP3Session(progress,{inspect,persist:saveProgress,emit:measure.record});
 const legacyAudio=creativeAvailable||creativePartial?null:createSound(()=>settings.sound,()=>settings.music);
 let audioError='';
 const audio=createP3Audio({onError:e=>{audioError=e;root.dataset.audio='error';const s=root.querySelector('.audio-status');if(s)s.textContent='Audio unavailable';},onStatus:s=>{root.dataset.audio=s;}});audio.configure(settings);
 const unlock=()=>{legacyAudio?.wn();void audio.unlock();};
 document.addEventListener('pointerdown',unlock,{capture:true});document.addEventListener('keydown',unlock,{capture:true});

 root.classList.toggle('authored',creativeAvailable);
 root.innerHTML='';
 const canvas=make('canvas','',{tabIndex:0});
 canvas.setAttribute('role','application');
 canvas.setAttribute('aria-label','Glass lantern. Arrow keys move the cursor, Enter places a light, F marks frost, U undoes, brackets turn to another face, 1 to 3 give hints, G opens the grid.');
 const hud=make('header','',{className:'hud'}),worldLabel=make('span','',{className:'world-label'}),sitesEl=make('div','',{className:'sites'});
 sitesEl.setAttribute('aria-label','Restored places');
 hud.append(make('span',creativeAvailable?'GLASSLIGHT · THE QUAY':creativePartial?'CREATIVE PACKAGE INCOMPLETE':'INTERNAL TECHNICAL PREVIEW · PLACEHOLDER ART',{className:'technical'}),worldLabel,sitesEl);
 const caption=make('section','',{className:'caption'}),dock=make('footer','',{className:'dock'}),card=make('section','',{className:'card'}),gridSheet=make('section','',{className:'sheet grid-sheet'}),menuSheet=make('section','',{className:'sheet menu-sheet'});
 gridSheet.setAttribute('aria-label','Precision grid');menuSheet.setAttribute('aria-label','Menu');
 root.append(canvas,hud,caption,dock,card,gridSheet,menuSheet);
 if(creativeAvailable)root.style.setProperty('--paper','url("'+art.glass.paper+'")');

 let world;
 try{world=createP3World(canvas,{inspect,onCell:(i,kind)=>act(i,kind??mode),onFace:(i,kind)=>{session.face(i,kind);cursor=null;render();}});}catch{canvas.dataset.creative='error';}
 const button=(text,fn,disabled=false,props={})=>make('button',text,{onclick:fn,disabled,type:'button',...props});
 const toggle=(el,on)=>{el.setAttribute('aria-pressed',String(on));el.classList.toggle('on',on);return el;};

 function rewards(before,after,action,completed){
  if(creativeAvailable){
   if(action)audio.feedback(1,action);
   if(completed)audio.feedback(4);
   if(Object.keys(after.world).some(x=>after.world[x]&&!before.world[x]))audio.feedback(5);
   if(!completed){if(after.faces.some((x,i)=>x&&!before.faces[i]))audio.feedback(3);else if(after.regions.some(x=>!before.regions.includes(x)))audio.feedback(2);}
  }else if(legacyAudio&&action){if(settings.haptics)legacyAudio.ur(12);legacyAudio.ye(action==='frost'?330:523,.18,.045);}
 }
 function act(i,kind){
  materialPreview=null;rewardPreview=0;hintLevel=0;const before=session.feedback();
  if(session.change(i,kind)){
   notice='';cursor=i;const v=session.state.cells[i];
   rewards(before,session.feedback(),v===3?'light':v===1?'frost':'clear',session.state.complete&&!before.world[session.state.position.site]);render();
  }
 }
 function ask(level){
  const s=session.state,n=s.position.board.n,h=session.hint(level);hintLevel=level;
  notice=h?.reason??(h?'Look at the highlighted panes.':'No deduction available.');
  if(h?.action){const i=h.action.cells[0];session.face(Math.floor(i/(n*n)),'hint');cursor=i;notice+=' '+({light:'Place a light',frost:'Mark frost',clear:'Remove the assumption'}[h.action.type])+'.';}
  render();
 }
 function undo(){const before=session.feedback();if(session.undo())rewards(before,session.feedback(),'clear',false);render();}
 function moveCursor(dr,dc){
  const s=session.state,b=s.position.board,n=b.n,base=s.face*n*n;let cur=cursor!==null&&Math.floor(cursor/(n*n))===s.face?cursor-base:0;
  for(let step=0;step<n*n;step++){let r=Math.floor(cur/n)+dr,c=cur%n+dc;r=(r+n)%n;c=(c+n)%n;cur=r*n+c;if(b.reg[base+cur]>=0)break;}
  cursor=base+cur;render();
 }
 function onKey(e){
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const s=session.state;if(s.complete)return;
  const keys={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]};
  if(keys[e.key]){e.preventDefault();moveCursor(...keys[e.key]);return;}
  if(e.key==='Enter'||e.key===' '){e.preventDefault();if(cursor===null)moveCursor(0,0);else act(cursor,mode);return;}
  const k=e.key.toLowerCase();
  if(k==='f'){e.preventDefault();if(cursor===null)moveCursor(0,0);else act(cursor,'frost');}
  else if(k==='l'){mode='light';render();}
  else if(k==='u'||e.key==='Backspace'){e.preventDefault();undo();}
  else if(e.key==='['||e.key===']'){const k2=s.position.board.k;if(k2>1){session.face((s.face+(e.key===']'?1:k2-1))%k2,'direct');cursor=null;render();}}
  else if('123'.includes(k)&&k)ask(+k);
  else if(k==='g'){sheet=sheet==='grid'?null:'grid';render();}
  else if(e.key==='Escape'&&sheet){sheet=null;render();}
 }
 canvas.addEventListener('keydown',onKey);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet){sheet=null;render();canvas.focus({preventScroll:true});}});

 function renderGrid(s,b,f,sceneCells,onboarding){
  const n=b.n,offset=s.face*n*n;
  gridSheet.replaceChildren(make('h2','Precision grid · Face '+(s.face+1)),button('Close',()=>{sheet=null;render();},false,{className:'close'}));
  const gtools=make('div','',{className:'row tools'});
  for(const [k,label,icon] of MODES){const btn=button('',()=>{mode=k;render();},false,{className:'mode '+k});btn.append(make('span',icon,{className:'icon'}),make('span',label));gtools.append(toggle(btn,mode===k));}
  gtools.append(button('Undo',undo,!s.history.length,{className:'small'}));gridSheet.append(gtools);
  if(b.k>1){const faces=make('div','',{className:'row nav'});for(let i=0;i<b.k;i++){const marked=[...onboarding.focus,...(s.hint?.focus??[])].some(cell=>Math.floor(cell/(n*n))===i);const fb=button('Face '+(i+1)+(f.faces[i]?' ✓':'')+(marked?' ◆':''),()=>{session.face(i);cursor=null;render();},false,{className:'chip'});toggle(fb,i===s.face);faces.append(fb);}gridSheet.append(faces);}
  const ghints=make('span','',{className:'hints'});ghints.setAttribute('role','group');ghints.setAttribute('aria-label','Hints');
  for(let level=1;level<=3;level++){const hb=button(String(level),()=>ask(level),false,{className:'hint-btn'});hb.setAttribute('aria-label','Hint '+level);hb.classList.toggle('used',hintLevel>=level);ghints.append(hb);}
  gtools.append(ghints);
  const grid=make('div','',{className:'board'});grid.style.maxWidth=(n*62)+'px';grid.style.margin='0 auto';grid.style.gridTemplateColumns='repeat('+n+',1fr)';grid.setAttribute('role','group');grid.setAttribute('aria-label','Face '+(s.face+1)+' puzzle');
  const bad=new Set(f.conflicts.flatMap(x=>x.slice(0,2)));
  for(let j=0;j<n*n;j++){
   const i=offset+j,v=sceneCells[i],given=b.given.includes(i),region=b.reg[i];let heldAt=null;
   const el=button('',()=>act(i,heldAt!==null&&performance.now()-heldAt>=500?'frost':mode),given||region<0);
   el.dataset.focusKey='cell-'+i;el.onpointerdown=()=>{heldAt=performance.now();};el.onpointercancel=()=>{heldAt=null;};
   el.className='cell '+(v===3?'lit':v===1?'frost':'')+(given?' given':'')+(bad.has(i)?' conflict':'')+(s.hint?.focus.includes(i)||onboarding.focus.includes(i)?' hinted':'')+(s.hint?.action?.cells.includes(i)?' target':'');
   for(const [side,edge,neighbor] of [['top',j<n,i-n],['bottom',j>=n*(n-1),i+n],['left',j%n===0,i-1],['right',j%n===n-1,i+1]])if(edge||b.reg[neighbor]!==region)el.style.setProperty('border-'+side+'-width','3px');
   el.style.setProperty('--pane','hsl('+((region*73+190)%360)+' 24% 31%)');
   if(creativeAvailable){const bg=art.glass.empty[region%8],fg=v===3?art.glass.lit:v===1?art.glass.frost[i%4]:null;el.style.backgroundImage=[fg,bg].filter(Boolean).map(x=>'url("'+x+'")').join(',');el.style.backgroundSize='cover';}
   el.append(make('small','R'+(region+1)),make('span',v===3?'●':v===1?'✱':'·'));
   el.setAttribute('aria-label','Face '+(s.face+1)+', row '+(Math.floor(j/n)+1)+', column '+(j%n+1)+', region '+(region+1)+', '+(given?'given light':v===3?'light':v===1?'frost':'empty'));
   el.oncontextmenu=e=>{e.preventDefault();if(e.pointerType!=='touch'){heldAt=null;act(i,'frost');}};
   grid.append(el);
  }
  if(b.k>1&&!b.open){
   const wrap=make('div','',{className:'board-wrap'});
   const edge=(fno,col,label)=>{
    const pane=make('div','',{className:'seam-column'});pane.style.gridTemplateRows='repeat('+n+',1fr)';pane.setAttribute('aria-label',label+' neighbouring face '+(fno+1));
    for(let r=0;r<n;r++){
     const i=fno*n*n+r*n+col,v=s.cells[i];
     const e=button(v===3?'●':v===1?'✱':'·',()=>{session.face(fno,'direct');render();});
     e.className='seam-cell '+(v===3?'lit':v===1?'frost':'')+([...onboarding.focus,...(s.hint?.focus??[]),...(s.hint?.action?.cells??[])].includes(i)?' hinted':'');
     e.setAttribute('aria-label',label+' face '+(fno+1)+', row '+(r+1)+', '+(v===3?'light':v===1?'frost':'empty')+'; select face');
     if(creativeAvailable)e.style.backgroundImage='url("'+art.glass.empty[b.reg[i]%8]+'")';
     pane.append(e);
    }
    return pane;
   };
   wrap.append(edge((s.face+b.k-1)%b.k,n-1,'Left'),grid,edge((s.face+1)%b.k,0,'Right'));gridSheet.append(wrap);
  }else gridSheet.append(grid);
 }

 function renderMenu(s){
  menuSheet.replaceChildren(make('h2','Menu'),button('Close',()=>{sheet=null;render();},false,{className:'close'}));
  menuSheet.append(button(guide?'Hide guide':'Show guide',()=>{guide=!guide;render();}),button('Restart board',()=>{session.restart();hintLevel=0;cursor=null;render();}));
  const setting=make('div','',{className:'settings'});
  setting.append(make('span',audioError?'Audio unavailable':'',{className:'audio-status'}));
  for(const [key,label] of [['sound','Sound'],['music','Music'],['haptics','Haptics'],['motion','Motion']]){
   const l=make('label',''),c=make('input','',{type:'checkbox',checked:settings[key]});
   c.onchange=()=>{settings[key]=c.checked;if(key==='music')legacyAudio?.setMusic(c.checked);audio.configure(settings);if(!inspect){progress.p3Settings={...settings};session.retrySave();}render();};
   l.append(c,document.createTextNode(label));setting.append(l);
  }
  menuSheet.append(setting);
  if(inspect){
   const panel=make('div','',{className:'inspection'});panel.append(make('p','Master inspection — no player storage or metrics'));
   const sel=make('select','');for(const p of P3)sel.append(new Option(p.id+' '+p.title,p.id));sel.value=s.position.id;
   sel.setAttribute('aria-label','Inspect position');
   sel.onchange=()=>{session.open(sel.value);notice='';guide=true;preview=null;rewardPreview=0;materialPreview=null;hintLevel=0;cursor=null;render();};
   panel.append(sel,button('World before',()=>{preview=Object.fromEntries(P3.map(p=>[p.site,false]));render();}),button('World after',()=>{preview=Object.fromEntries(P3.map(p=>[p.site,true]));render();}),button('Live world',()=>{preview=null;render();}));
   const rw=make('div','',{className:'row'});
   for(let i=0;i<=5;i++)rw.append(button(i?'Feedback '+i:'Live feedback',()=>{rewardPreview=i;if(i)audio.feedback(i);render();}));
   const mats=make('div','',{className:'row'});
   for(const [label,value] of [['Live material',null],['Empty material',0],['Frost material',1],['Light material',3]])mats.append(button(label,()=>{materialPreview=value;render();}));
   panel.append(rw,make('p',rewardPreview?'Inspect feedback level '+rewardPreview:'Live feedback'),mats,
    button('Reset inspection board',()=>{session.restart();materialPreview=null;rewardPreview=0;preview=null;guide=true;render();}),
    button('Audition light',()=>audio.feedback(1,'light')),button('Audition frost',()=>audio.feedback(1,'frost')),button('Audition clear',()=>audio.feedback(1,'clear')));
   menuSheet.append(panel);
  }else menuSheet.append(button('Export local test data',()=>{
   if(!confirm('Export local play-test data from this device?'))return;
   const url=URL.createObjectURL(new Blob([measure.export()],{type:'application/json'})),a=make('a','',{href:url,download:'glasslight-p3-metrics.json'});a.click();setTimeout(()=>URL.revokeObjectURL(url),0);
  }));
 }

 function render(){
  const s=session.state,b=s.position.board,f=session.feedback(),n=b.n,offset=s.face*n*n;
  const oldFocus=root.contains(document.activeElement)&&document.activeElement.dataset?.focusKey||null,hadCanvasFocus=document.activeElement===canvas;
  const onboarding=onboardingFor(s.position,s.cells,guide&&!s.complete);
  const worldState=preview??f.world;
  const sceneCells=s.cells.slice();
  const materialIndex=offset+b.reg.slice(offset,offset+n*n).findIndex((r,j)=>r>=0&&!b.given.includes(offset+j));
  if(inspect&&materialPreview!==null&&materialIndex>=offset)sceneCells[materialIndex]=materialPreview;
  const lit=Object.values(worldState).filter(Boolean).length;
  worldLabel.textContent=(canvas.dataset.creative==='error'?'3D unavailable · ':'')+'The Quay · '+lit+' places lit';
  sitesEl.replaceChildren(...P3.map(p=>{const on=!!worldState[p.site],e=make('span','',{className:on?'on':''});e.append(make('i','',{className:'dot'}),make('span',(on?'✓ ':'○ ')+p.site.replaceAll('-',' '),{className:'sr'}));return e;}));
  const hintFocus=s.hint?.focus??(onboarding.focus.length?onboarding.focus:[]);
  const relation=s.complete?null:seamRelation(b,sceneCells,[...hintFocus,...(s.hint?.action?.cells??[])]);
  const place=P3.indexOf(s.position)+1;
  root.dataset.view=s.view;root.dataset.position=s.position.id;root.dataset.complete=String(s.complete);root.dataset.mode=mode;
  root.classList.toggle('focus-view',s.view==='Focus');root.classList.toggle('done',s.complete);
  world?.render({world:worldState,position:place,board:b,cells:sceneCells,face:s.face,faces:f.faces,regions:f.regions,conflicts:f.conflicts,
   hint:s.hint??(onboarding.focus.length?{level:1,focus:onboarding.focus,reason:null,action:null}:null),relation,cursor:s.complete?null:cursor,mode,
   focus:s.view==='Focus',view:s.complete?'Celebrate':s.view,rewardLevel:rewardPreview,motion:settings.motion,solved:solvedFaces(),final:s.complete&&s.position.id==='Q06'});

  // Caption: what to do right now, in one or two short lines.
  caption.replaceChildren(make('h1',s.position.title));
  if(onboarding.text)caption.append(make('p',onboarding.text,{className:'guide'}));
  const msg=make('p',creativePartial?'Creative package incomplete. Import all manifest files.':canvas.dataset.creative==='error'?'Creative resources failed to load.':s.saveFailed?'Progress could not be saved. Retry before leaving.':(notice||audioError&&'Audio unavailable'),{className:'notice'});
  msg.setAttribute('role','status');caption.append(msg);
  if(s.saveFailed)caption.append(button('Retry save',()=>{const before=session.feedback(),was=session.state.complete;session.retrySave();rewards(before,session.feedback(),null,!was&&session.state.complete&&!before.world[session.state.position.site]);render();}));

  // Dock: one tool row, one face row, one help row.
  dock.replaceChildren();card.replaceChildren();
  card.hidden=!s.complete;dock.hidden=s.complete;
  if(s.complete){
   const last=s.position.id==='Q06';
   card.append(make('p',last?'The Quay is awake.':'Lantern restored. Its light stays in the street.',{className:'big'}));
   if(last)card.append(make('p','Lantern restored. Its light stays in the street. More windows along the quay are still dark.',{className:'sub'}));
   else if(s.position.stop)card.append(make('p','A good place to rest. The street keeps what you lit.',{className:'sub'}));
   const row=make('div','',{className:'row'});
   if(!last)row.append(button('Continue',()=>{if(session.next()){guide=true;mode='light';hintLevel=0;cursor=null;render();}},false,{className:'primary'}));
   row.append(button('Replay',()=>{session.restart();hintLevel=0;cursor=null;render();}));
   card.append(row);
  }else{
   const tools=make('div','',{className:'row tools'});
   for(const [k,label,icon] of MODES){const btn=button('',()=>{mode=k;render();},false,{className:'mode '+k});btn.append(make('span',icon,{className:'icon'}),make('span',label));tools.append(toggle(btn,mode===k));}
   tools.append(button('Undo',undo,!s.history.length,{className:'small'}));
   dock.append(tools);
   const nav=make('div','',{className:'row nav'});
   if(b.k>1)for(let i=0;i<b.k;i++){
    const marked=[...onboarding.focus,...(s.hint?.focus??[])].some(cell=>Math.floor(cell/(n*n))===i);
    const btn=button('Face '+(i+1)+(f.faces[i]?' ✓':'')+(marked?' ◆':''),()=>{session.face(i);cursor=null;render();},false,{className:'chip'});
    btn.dataset.focusKey='face-'+i;toggle(btn,i===s.face);nav.append(btn);
   }
   nav.append(button(s.view==='Focus'?'World view':'Focus view',()=>{session.focus(s.view!=='Focus');render();},false,{className:'chip'}));
   dock.append(nav);
   const help=make('div','',{className:'row help'});
   const hints=make('span','',{className:'hints'});hints.setAttribute('role','group');hints.setAttribute('aria-label','Hints');
   for(let level=1;level<=3;level++){const hb=button(String(level),()=>ask(level),false,{className:'hint-btn'});hb.setAttribute('aria-label','Hint '+level);hb.title='Hint '+level+(level===1?': where to look':level===2?': why':': the move');hb.classList.toggle('used',hintLevel>=level);hints.append(hb);}
   help.append(make('span','Hint',{className:'label'}),hints,button('Grid',()=>{sheet=sheet==='grid'?null:'grid';render();},false,{className:'chip',title:'Precision grid'}),button('Menu',()=>{sheet=sheet==='menu'?null:'menu';render();},false,{className:'chip'}));
   toggle(help.children[2],sheet==='grid');toggle(help.children[3],sheet==='menu');
   dock.append(help);
  }
  gridSheet.hidden=sheet!=='grid'||s.complete;menuSheet.hidden=sheet!=='menu';
  if(!gridSheet.hidden)renderGrid(s,b,f,sceneCells,onboarding);
  if(!menuSheet.hidden)renderMenu(s);
  root.classList.toggle('sheet-open',!!sheet);
  // Keep the world framed between the caption and the dock.
  world?.setInsets?.({top:Math.ceil(caption.getBoundingClientRect().bottom),bottom:Math.ceil(innerHeight-(s.complete?card:!gridSheet.hidden?gridSheet:!menuSheet.hidden?menuSheet:dock).getBoundingClientRect().top)});
  // board_ready is the moment the primary 3D surface can actually be played (or the fallback is known).
  if(world?.whenReady)world.whenReady(()=>session.markReady());else session.markReady();
  if(oldFocus)Array.from(root.querySelectorAll('[data-focus-key]')).find(e=>e.dataset.focusKey===oldFocus)?.focus({preventScroll:true});
  else if(hadCanvasFocus)canvas.focus({preventScroll:true});
 }
 // The solved Q01-Q03 patterns the lantern is built from. Read from the player's own saved cells.
 function solvedFaces(){
  const out=[];
  for(const p of P3.slice(0,3)){const done=progress.done[p.board.id],cells=progress.saves[p.board.id];if(done&&Array.isArray(cells))out.push({id:p.board.id,reg:p.board.reg,n:p.board.n,cells});}
  return out;
 }
 session.start();render();
 addEventListener('resize',()=>render());
 document.addEventListener('visibilitychange',()=>{legacyAudio?.onVisibility(document.hidden);audio.pause(document.hidden);if(document.hidden){session.pause();measure.record({type:'session_paused',board:session.state.position.id});}else session.resume();});
 addEventListener('pagehide',()=>{session.pause('pagehide');measure.record({type:'session_ended',board:session.state.position.id,activeMs:session.state.activeMs});});
}
if(loaded.locked){root.textContent='Update needed. This save was created by a newer version.';}else run();
