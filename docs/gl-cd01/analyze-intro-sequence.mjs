import {de as PATH} from '../../src/levels/campaign.js';
import {createTopology,createGroups,nextDeduction} from '../../src/engine/index.js';
import {runtimeConstraints} from '../../src/gameplay/hint-engine.js';
import {analyzeBoard} from '../../src/levels/board-analysis.js';
const P3={Q04:[2,5,14,16,26,34,37,40,54,56,63,65],Q05:[1,9,12,15,23,27,34,36,43],Q06:[1,9,12,15,23,51,59,62,73]};
// Local-first path: take deductions available without seams; count steps that need the neighbouring face.
function profile(board){
 const t=createTopology(board.k,board.n,!!board.open),local=createTopology(board.k,board.n,true),cons=runtimeConstraints(t,board),given=board.given||[];
 const g=createGroups(t,board.reg),gl=createGroups(local,board.reg),cells=board.reg.map((r,i)=>given.includes(i)?2:r<0?1:0);
 let steps=0,seamSteps=0,firstSeam=null;const hist=[];
 while(steps<500&&cells.filter(v=>v===2).length<t.k*t.n){
  let d=board.k>1&&!board.open?nextDeduction(local,board.reg,cells,gl,cons):null,seam=false;
  if(!d?.act){d=nextDeduction(t,board.reg,cells,g,cons);seam=board.k>1&&!board.open;}
  if(!d?.act)return {stuck:true,steps};
  for(const i of d.act.cells)cells[i]=d.act.type==='q'?2:1;
  steps++;if(seam){seamSteps++;if(firstSeam===null)firstSeam=steps;}
 }
 return {steps,seamSteps,firstSeam};
}
const rows=[];
const add=(label,b)=>{const a=analyzeBoard(b),p=profile(b);rows.push([label,b.id,b.k+'x'+b.n+(b.open?'o':'j'),(b.given||[]).length,a.unique,a.deductivelySolved,a.level,p.steps,p.seamSteps,p.firstSeam,a.seamNecessary].join('\t'));};
for(const id of ['l001','l002','l003','l013','l101','l102','l103','l104','l105','l106','l107','l108','l109','l110'])add('native',PATH.find(b=>b.id===id));
for(const [q,g] of Object.entries(P3)){const src={Q04:'l013',Q05:'l101',Q06:'l106'}[q];add('P3var-'+q,{...PATH.find(b=>b.id===src),given:g,id:src+'+'+q});}
console.log('kind\tid\tshape\tgivens\tunique\tdeduct\tlevel\tsteps\tseamSteps\tfirstSeamStep\tseamNecessary');console.log(rows.join('\n'));
// Which early boards are multi-face?
console.log('first faces>1 indexes:',PATH.map((b,i)=>b.k>1?i:-1).filter(i=>i>=0).slice(0,8).join(','));
console.log('first 14 shapes:',PATH.slice(0,14).map(b=>b.id+':'+b.k+'x'+b.n+(b.open?'o':b.k>1?'j':'')).join(' '));
import {createTopology as ct, solutionCells} from '../../src/engine/index.js';
function rng(s){return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);}
console.log('--- generated consolidation variants (seeded, 9 givens) ---');
for(const id of ['l105','l107','l108','l110']){
 const b=PATH.find(x=>x.id===id),t=ct(b.k,b.n,!!b.open),sol=solutionCells(t,b.sol);let best=null;
 for(let seed=1;seed<=400;seed++){const r=rng(seed*7919),pool=[...sol],given=[];while(given.length<9)given.push(pool.splice(Math.floor(r()*pool.length),1)[0]);
  const v={...b,given:given.sort((a,c)=>a-c)},a=analyzeBoard(v);if(!a.unique||!a.deductivelySolved||!a.seamNecessary)continue;const p=profile(v);if(p.stuck)continue;
  if(!best||p.firstSeam/p.steps<best.p.firstSeam/best.p.steps&&p.steps<=30)best={seed,given:v.given,p,level:a.level};}
 console.log(id,best?JSON.stringify(best):'none');
}
