import {createTopology} from '../engine/index.js';
import {isSolved,conflicts,completedRegions,completedFace} from './board-state.ts';
import {P3,availablePositions,nextPosition,worldState} from '../levels/p3-manifest.js';
import {getP3Hint} from './p3-hint.js';

export function createP3Session(progress,{persist=()=>true,inspect=false,emit=()=>{}}={}){
 if(inspect)progress=structuredClone(progress);
 const state={position:null,cells:[],face:0,view:'Discover',hint:null,history:[],complete:false,saveFailed:false};
 let topology,hadConflict=false,hadHint=false,firstActed=false;
 const report=(type,data={})=>{if(!inspect)emit({type,board:state.position?.id??null,...data});};
 function commit(){
  if(inspect)return true;
  try{state.saveFailed=!persist(progress);}catch{state.saveFailed=true;}return !state.saveFailed;
 }
 function open(id){
  const p=P3.find(x=>x.id===id);
  if(!p||(!inspect&&!availablePositions(progress.done).includes(p)))return false;
  const b=p.board;topology=createTopology(b.k,b.n,!!b.open);
  const saved=progress.saves[b.id];
  state.position=p;state.face=0;state.view='Discover';state.hint=null;state.history=[];hadHint=false;hadConflict=false;firstActed=!!saved?.some((v,i)=>!b.given.includes(i)&&v!==0&&b.reg[i]>=0);
  state.cells=b.reg.map((r,i)=>b.given.includes(i)?3:r<0?1:Array.isArray(saved)&&saved.length===topology.N&&[0,1,3].includes(saved[i])?saved[i]:0);
  state.complete=isSolved(topology,b.reg,state.cells,b.cons);
  if(state.complete)state.view='Celebrate';
  report(saved&&!state.complete?'board_resumed':'board_started');report('board_ready');return true;
 }
 function start(){
  const p=nextPosition(progress.done)??P3.at(-1);
  return open(p.id);
 }
 function saveCells(){progress.saves[state.position.board.id]=state.cells.slice();}
 function change(i,kind){
  if(!state.position||state.complete||!Number.isInteger(i)||i<0||i>=topology.N||!['light','frost','clear'].includes(kind))return false;
  const b=state.position.board;if(b.given.includes(i)||b.reg[i]<0)return false;
  const old=state.cells[i],next=kind==='clear'?0:kind==='light'?(old===3?0:3):(old===1?0:1);
  if(old===next)return false;
  state.history.push([i,old]);state.cells[i]=next;state.hint=null;
  if(!firstActed){firstActed=true;report('first_action',{kind});}
  report('cell_action',{kind,face:topology.face(i)});
  hadConflict||=conflicts(topology,b.reg,state.cells).length>0;
  saveCells();
  if(isSolved(topology,b.reg,state.cells,b.cons)){
   const first=!progress.done[b.id],previous=progress.done[b.id];
   progress.done[b.id]={clear:!hadConflict||!!previous?.clear,noHint:!hadHint||!!previous?.noHint};
   state.complete=true;state.view='Celebrate';
   report('board_completed');if(first)report('world_change_committed',{site:state.position.site});
  }
  commit();return true;
 }
 function undo(){
  if(state.complete||!state.history.length)return false;
  const [i,v]=state.history.pop();state.cells[i]=v;state.hint=null;saveCells();commit();return true;
 }
 function restart(){
  if(!state.position)return false;
  const id=state.position.id;delete progress.saves[state.position.board.id];commit();
  report('board_restarted');return open(id);
 }
 function face(i){if(!topology||!Number.isInteger(i)||i<0||i>=topology.k)return false;
  const from=state.face;state.face=i;if(from!==i)report('face_changed',{from,to:i});return true;}
 function focus(on){if(!state.complete)state.view=on?'Focus':'Discover';}
 function hint(level){if(!state.position||state.complete)return null;const b=state.position.board;
  hadHint=true;state.hint=getP3Hint(topology,b.reg,state.cells,b.cons,b.given,level);report('hint_requested',{level});return state.hint;}
 function next(){if(!state.complete||state.saveFailed&&!commit())return false;const p=nextPosition(progress.done);if(!p)return false;report('continue_selected',{next:p.id});return open(p.id);}
 function feedback(){const b=state.position.board;return {regions:[...completedRegions(topology,b.reg,state.cells)],faces:Array.from({length:topology.k},(_,i)=>completedFace(topology,b.reg,state.cells,i)),conflicts:conflicts(topology,b.reg,state.cells),world:worldState(progress.done)};}
 return {state,start,open,change,undo,restart,face,focus,hint,next,feedback,retrySave:commit,world:()=>worldState(progress.done)};
}
