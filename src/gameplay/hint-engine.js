import {createGroups,nextDeduction,solveExact} from '../engine/index.js';
import {conflicts} from './board-state.ts';

// The engine uses 2 for light, while runtime uses 3. Frost stays a player assumption.
export function deductionCells(reg,cells){return reg.map((r,i)=>r<0||cells[i]===1?1:cells[i]===3?2:0);}
function feasible(t,reg,cells,cons){
 const fixed=Array(t.k*t.n).fill(null);
 for(let i=0;i<t.N;i++)if(cells[i]===3){
  const row=t.face(i)*t.n+t.row(i);
  if(reg[i]<0||fixed[row]!==null)return false;
  fixed[row]=t.col(i);
 }
 return solveExact(t,reg.map((r,i)=>cells[i]===1?-1:r),1,null,fixed,cons).length===1;
}
// Deductive hint engine (transferred from F1/P3 into the baseline game).
// No stored solution is accepted by this interface. Exact search only checks whether
// the player's assumptions are jointly feasible; it never supplies a positive hint.
export function getHint(t,reg,cells,cons=[],given=[],level=1){
 if(![1,2,3].includes(level))throw new RangeError('Invalid hint level');
 let step;
 const collisions=conflicts(t,reg,cells);
 if(collisions.length){
  const [a,b,kind]=collisions[0],editable=[a,b].filter(i=>!given.includes(i));
  step={focus:[a,b],reason:'These two lights break the '+kind+' rule. Remove one of the highlighted lights.',action:editable.length?{type:'clear',cells:[editable[0]]}:null};
 }else if(!feasible(t,reg,cells,cons)){
  // Shrink the inconsistent assumptions to a minimal core, leaving givens fixed.
  const core=cells.flatMap((v,i)=>v!==0&&!given.includes(i)&&reg[i]>=0?[i]:[]);
  const trial=reg.map((_,i)=>given.includes(i)?3:0);
  for(const i of core)trial[i]=cells[i];
  for(let j=core.length-1;j>=0;j--){
   const i=core[j],v=trial[i];trial[i]=0;
   if(!feasible(t,reg,trial,cons))core.splice(j,1);else trial[i]=v;
  }
  step={focus:core,reason:'These highlighted assumptions cannot all be true. Reconsider one to continue.',action:core.length?{type:'clear',cells:[core[0]]}:null};
 }else{
  const d=nextDeduction(t,reg,deductionCells(reg,cells),createGroups(t,reg),cons);
  if(!d?.act)return null;
  const cell=d.act.cells[0];
  const cross=d.act.type==='x'&&d.focus.length===1&&cells[d.focus[0]]===3&&d.focus.some(i=>t.face(i)!==t.face(cell)&&t.nb[i].includes(cell));
  step={focus:[...new Set([...d.focus,...(cross?[cell]:[])])],reason:cross?'A light on the neighbouring face rules out this pane.':d.tech,action:{type:d.act.type==='q'?'light':'frost',cells:[cell]}};
 }
 return {level,focus:step.focus,reason:level>=2?step.reason:null,action:level===3?step.action:null};
}

// Adapter for the in-game hint button: the existing interaction needs a cell to turn toward and highlight.
// Runtime cell values: 0 empty, 1 frost, 3 light. Returns {focus,targets,reason} or null.
export function nextHintTarget(t,reg,cells,cons=[],given=[]){
 const h=getHint(t,reg,cells,cons,given,3);
 if(!h||!h.action)return null;
 return {focus:h.focus,targets:h.action.cells,reason:h.reason,type:h.action.type};
}

// Campaign constraints in the form the solvers use (a crystal constrains the neighbours of its anchor).
export function runtimeConstraints(t,board){
 return (board.cons||[]).map(h=>h.type==='crystal'?{type:'crystal',at:h.at,count:h.count,cells:t.nb[h.at].filter(d=>board.reg[d]>=0)}:{type:h.type,cells:h.cells,count:h.count,pi:0});
}
