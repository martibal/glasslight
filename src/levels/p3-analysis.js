import {createTopology,createGroups,solveExact,nextDeduction} from '../engine/index.js';
import {P3} from './p3-manifest.js';
// Offline inspection only; not imported by the runtime hint path.
export function fixedRows(topology,givens){
 const fixed=Array(topology.k*topology.n).fill(null);
 for(const i of givens){const row=topology.face(i)*topology.n+topology.row(i);if(fixed[row]!==null&&fixed[row]!==topology.col(i))return null;fixed[row]=topology.col(i);}
 return fixed;
}
function exact(board,topology,givens,limit=2){
 const fixed=fixedRows(topology,givens);return fixed?solveExact(topology,board.reg,limit,null,fixed,board.cons):[];
}
const witnesses={Q05:[34,50],Q06:[65,39]};
export function analyzeP3(position){
 const b=position.board,t=createTopology(b.k,b.n,!!b.open),g=createGroups(t,b.reg),cells=b.reg.map((r,i)=>b.given.includes(i)?2:r<0?1:0);
 let maxLevel=0,steps=0,first=null;const techniques=new Set();
 for(;steps<2000&&cells.filter(v=>v===2).length<t.k*t.n;steps++){
  const d=nextDeduction(t,b.reg,cells,g,b.cons);if(!d?.act)break;
  if(!first)first={technique:d.tech,focus:d.focus,action:d.act};
  maxLevel=Math.max(maxLevel,d.level);techniques.add(d.tech);
  for(const i of d.act.cells)cells[i]=d.act.type==='q'?2:1;
 }
 let seamWitness=null;
 if(witnesses[position.id]){
  const [source,target]=witnesses[position.id],givens=[...new Set([...b.given,source])];
  const local=createTopology(b.k,b.n,true),localSolutions=exact(b,local,[...givens,target]),globalSolutions=exact(b,t,[...givens,target]);
  seamWitness={source,target,sourceFace:t.face(source),targetFace:t.face(target),localWitness:localSolutions[0]??null,
   globalTargetSolutions:globalSolutions.length,globalWithSourceSolutions:exact(b,t,givens).length,adjacentAcrossSeam:t.nb[source].includes(target)&&!local.nb[source].includes(target)};
 }
 return {id:position.id,boardId:b.id,source:position.source,faces:b.k,size:b.n,givens:b.given,playerLights:b.k*b.n-b.given.length,
  level:maxLevel,steps,techniques:[...techniques],first,unique:exact(b,t,b.given).length===1,
  deductivelySolved:cells.filter(v=>v===2).length===t.k*t.n,seamRule:!b.open&&b.k>1,
  wrappingRegions:new Set(b.reg.map((r,i)=>r+':'+t.face(i))).size>new Set(b.reg).size,seamWitness};
}
export function p3Metadata(){return P3.map(analyzeP3);}
