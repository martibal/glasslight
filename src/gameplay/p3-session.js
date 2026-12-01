import {createTopology} from '../engine/index.js';
import {isSolved,conflicts,completedRegions,completedFace} from './board-state.ts';
import {P3,availablePositions,nextPosition,worldState} from '../levels/p3-manifest.js';
import {getP3Hint} from './p3-hint.js';

// F0's envelope remains the only player save. P3 adds a namespaced journey, not a second world model.
export function createP3Session(progress,{persist=()=>true,inspect=false,emit=()=>{},now=()=>performance.now()}={}){
 if(inspect)progress=structuredClone(progress);
 const journey=progress.p3Journey&&typeof progress.p3Journey==='object'&&progress.p3Journey.attempts
  ?progress.p3Journey:(progress.p3Journey={active:null,sequence:0,attempts:{}});
 const state={position:null,cells:[],face:0,view:'Discover',hint:null,history:[],complete:false,saveFailed:false,attemptId:null,activeMs:0,hintCount:0,highestHint:0,conflictCount:0,firstActed:false};
 let topology,since=null,ready=false;
 const report=(type,data={})=>{if(!inspect)emit({type,board:state.position?.id??null,attemptId:state.attemptId,...data});};
 function tick(){
  if(since!==null){const t=now();state.activeMs+=Math.max(0,t-since);since=t;}
 }
 function checkpoint(){
  if(!state.position)return;
  tick();journey.active=state.position.id;
  journey.attempts[state.position.id]={id:state.attemptId,face:state.face,view:state.view,
   history:state.history.slice(-300),activeMs:state.activeMs,hintCount:state.hintCount,highestHint:state.highestHint,
   conflictCount:state.conflictCount,firstActed:state.firstActed,completed:state.complete};
 }
 function commit(){
  checkpoint();
  if(inspect)return true;
  try{state.saveFailed=!persist(progress);}catch{state.saveFailed=true;}
  return !state.saveFailed;
 }
 function saveCells(){progress.saves[state.position.board.id]=state.cells.slice();}
 function finish(){
  const b=state.position.board;
  if(!isSolved(topology,b.reg,state.cells,b.cons))return false;
  tick();since=null;
  const previous=progress.done[b.id],first=!previous;
  progress.done[b.id]={clear:state.conflictCount===0||!!previous?.clear,noHint:state.hintCount===0||!!previous?.noHint};
  state.complete=true;state.view='Celebrate';saveCells();
  if(!commit()){
   // Never expose a new permanent world change until the atomic F0 save succeeds.
   if(previous)progress.done[b.id]=previous;else delete progress.done[b.id];
   state.complete=false;state.view='Focus';checkpoint();return false;
  }
  report('board_completed',{activeMs:state.activeMs,hints:state.hintCount,highestHint:state.highestHint,conflicts:state.conflictCount});
  if(first)report('world_change_committed',{site:state.position.site});
  return true;
 }
 function open(id,{fresh=false}={}){
  const p=P3.find(x=>x.id===id);
  if(!p||(!inspect&&!availablePositions(progress.done).includes(p)))return false;
  if(state.position&&!state.complete&&since!==null)pause('navigation');
  const b=p.board;topology=createTopology(b.k,b.n,!!b.open);
  const saved=fresh?null:progress.saves[b.id],a=fresh?null:journey.attempts[id];
  const validSaved=Array.isArray(saved)&&saved.length===topology.N;
  state.position=p;state.face=Number.isInteger(a?.face)&&a.face>=0&&a.face<topology.k?a.face:p.id==='Q05'?1:0;
  state.view=a?.view==='Focus'?'Focus':'Discover';state.hint=null;
  state.history=validSaved&&Array.isArray(a?.history)?a.history.filter(x=>Array.isArray(x)&&Number.isInteger(x[0])&&x[0]>=0&&x[0]<topology.N&&!b.given.includes(x[0])&&[0,1,3].includes(x[1])).slice(-300):[];
  state.attemptId=a?.id??(++journey.sequence);state.activeMs=Number.isFinite(a?.activeMs)?Math.max(0,a.activeMs):0;
  state.hintCount=a?.hintCount||0;state.highestHint=a?.highestHint||0;state.conflictCount=a?.conflictCount||0;
  state.firstActed=!!a?.firstActed||!!(validSaved&&saved.some((v,i)=>!b.given.includes(i)&&v!==0&&b.reg[i]>=0));
  state.cells=b.reg.map((r,i)=>b.given.includes(i)?3:r<0?1:validSaved&&[0,1,3].includes(saved[i])?saved[i]:0);
  state.complete=!!progress.done[b.id]&&isSolved(topology,b.reg,state.cells,b.cons);
  since=null;ready=false;
  if(state.complete){state.view='Celebrate';report('world_resumed');}
  else report(validSaved||a?'board_resumed':'board_started');
  saveCells();commit();
  // A valid solution can be recovered if the earlier completion write was interrupted.
  if(!state.complete&&isSolved(topology,b.reg,state.cells,b.cons))finish();
  return true;
 }
 function start(){
  const current=P3.find(p=>p.id===journey.active);
  return open((current&&(inspect||availablePositions(progress.done).includes(current))?current:nextPosition(progress.done)??P3.at(-1)).id);
 }
 function markReady(){
  if(!ready&&!state.complete){ready=true;since=now();report('board_ready',{activeMs:state.activeMs});}
 }
 function change(i,kind){
  if(!state.position||state.complete||!Number.isInteger(i)||i<0||i>=topology.N||!['light','frost','clear'].includes(kind))return false;
  const b=state.position.board;if(b.given.includes(i)||b.reg[i]<0)return false;
  const old=state.cells[i],next=kind==='clear'?0:kind==='light'?(old===3?0:3):(old===1?0:1);
  if(old===next)return false;
  markReady();tick();state.history.push([i,old]);state.cells[i]=next;state.hint=null;
  const action=next===3?'light_placed':next===1?'frost_marked':old===3?'light_removed':'frost_removed';
  if(!state.firstActed){state.firstActed=true;report('first_action',{kind:action,activeMs:state.activeMs});}
  report('cell_action',{kind:action,face:topology.face(i)});
  if(conflicts(topology,b.reg,state.cells).length)state.conflictCount++;
  saveCells();
  if(isSolved(topology,b.reg,state.cells,b.cons))finish();else commit();
  return true;
 }
 function undo(){
  if(state.complete||!state.history.length)return false;
  const [i,v]=state.history.pop();state.cells[i]=v;state.hint=null;saveCells();
  report('cell_action',{kind:'undo',face:topology.face(i)});commit();return true;
 }
 function restart(){
  if(!state.position)return false;
  const id=state.position.id,oldAttemptId=state.attemptId;
  if(!state.complete)pause('restart');
  report('board_restarted',{oldAttemptId,newAttemptId:journey.sequence+1});
  delete progress.saves[state.position.board.id];delete journey.attempts[id];
  return open(id,{fresh:true});
 }
 function face(i,kind='direct'){
  if(!topology||!Number.isInteger(i)||i<0||i>=topology.k)return false;
  const from=state.face;state.face=i;
  if(from!==i){report('face_changed',{from,to:i,kind});commit();}
  return true;
 }
 function focus(on){if(!state.complete){state.view=on?'Focus':'Discover';commit();}}
 function hint(level){
  if(!state.position||state.complete)return null;
  const b=state.position.board;state.hint=getP3Hint(topology,b.reg,state.cells,b.cons,b.given,level);
  state.hintCount++;state.highestHint=Math.max(state.highestHint,level);report('hint_requested',{level});commit();return state.hint;
 }
 function next(){
  if(!state.complete||state.saveFailed&&!commit())return false;
  const p=nextPosition(progress.done);if(!p)return false;
  report('continue_selected',{next:p.id,milestone:state.position.stop});return open(p.id);
 }
 function pause(reason='background'){
  if(!state.position||state.complete||since===null)return;
  tick();since=null;report('board_paused',{reason,activeMs:state.activeMs});commit();
 }
 function resume(){
  if(state.position&&!state.complete&&since===null){since=now();report('board_resumed',{activeMs:state.activeMs});}
 }
 function retrySave(){
  if(state.position&&!state.complete&&isSolved(topology,state.position.board.reg,state.cells,state.position.board.cons))return finish();
  return commit();
 }
 function feedback(){
  const b=state.position.board;
  return {regions:[...completedRegions(topology,b.reg,state.cells)],faces:Array.from({length:topology.k},(_,i)=>completedFace(topology,b.reg,state.cells,i)),
   conflicts:conflicts(topology,b.reg,state.cells),world:worldState(progress.done)};
 }
 return {state,start,open,markReady,change,undo,restart,face,focus,hint,next,pause,resume,feedback,retrySave,world:()=>worldState(progress.done)};
}
