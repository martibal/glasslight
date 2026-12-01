// Offline mathematical quality assurance for campaign boards (transferred from the F1/P3 analysis).
// Not imported by the runtime game. Cell values follow the engine: 0 empty, 1 frost, 2 light.
import {createTopology,createGroups,solveExact,nextDeduction} from '../engine/index.js';
import {runtimeConstraints} from '../gameplay/hint-engine.js';

export function fixedRows(t,lights){
 const fixed=Array(t.k*t.n).fill(null);
 for(const i of lights){const row=t.face(i)*t.n+t.row(i);if(fixed[row]!==null&&fixed[row]!==t.col(i))return null;fixed[row]=t.col(i);}
 return fixed;
}
function exact(board,t,cons,lights,limit=2){const fixed=fixedRows(t,lights);return fixed?solveExact(t,board.reg,limit,null,fixed,cons):[];}

/** Uniqueness, deductive solvability, hardest technique level and the seam-dependence of a board. */
export function analyzeBoard(board){
 const t=createTopology(board.k,board.n,!!board.open),cons=runtimeConstraints(t,board),given=board.given||[];
 const g=createGroups(t,board.reg),cells=board.reg.map((r,i)=>given.includes(i)?2:r<0?1:0);
 let level=0,steps=0;const techniques=new Set();
 for(;steps<4000&&cells.filter(v=>v===2).length<t.k*t.n;steps++){
  const d=nextDeduction(t,board.reg,cells,g,cons);if(!d?.act)break;
  level=Math.max(level,d.level);techniques.add(d.tech);
  for(const i of d.act.cells)cells[i]=d.act.type==='q'?2:1;
 }
 const solutions=exact(board,t,cons,given),seamless=board.k>1&&!board.open?exact(board,createTopology(board.k,board.n,true),cons,given):null;
 return {id:board.id,faces:board.k,size:board.n,unique:solutions.length===1,
  deductivelySolved:cells.filter(v=>v===2).length===t.k*t.n,level,steps,techniques:[...techniques],
  seamRule:board.k>1&&!board.open,
  // With the seam rule removed, a seam-dependent board has more than one solution consistent with its givens.
  seamNecessary:seamless?seamless.length!==1:false};
}
/** A concrete cross-seam exclusion: a lit cell on one face and a pane on another that only the seam rule rules out. */
export function seamWitnesses(board,limit=5){
 const t=createTopology(board.k,board.n,!!board.open);if(board.open||board.k<2)return [];
 const cons=runtimeConstraints(t,board),given=board.given||[],local=createTopology(board.k,board.n,true),found=[];
 const [solution]=exact(board,t,cons,given,1);if(!solution)return [];
 const lit=solution.map((c,row)=>row*0+t.face(0)*0+ (Math.floor(row/board.n)*board.n*board.n+(row%board.n)*board.n+c));
 for(const source of lit)for(const target of t.nb[source]){
  if(t.face(target)===t.face(source)||lit.includes(target)||local.nb[source].includes(target))continue;
  const withSource=[...new Set([...given,source])];
  // The target is excluded only by the seam: locally it could still hold a light, globally it cannot.
  if(exact(board,local,cons,[...withSource,target]).length>0&&exact(board,t,cons,[...withSource,target]).length===0)found.push({source,target});
  if(found.length>=limit)return found;
 }
 return found;
}
