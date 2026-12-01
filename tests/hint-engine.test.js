import {test,expect} from 'vitest';
import {de} from '../src/levels/campaign.js';
import {createTopology,solutionCells} from '../src/engine/index.js';
import {nextHintTarget,runtimeConstraints} from '../src/gameplay/hint-engine.js';
import {isSolved} from '../src/gameplay/board-state.ts';

function start(b,t){return b.reg.map((r,i)=>(b.given||[]).includes(i)?3:r<0?1:0);}
test('following the hint from the start solves every one of the 300 boards; no step contradicts the unique solution',()=>{
 for(const b of de){
  const t=createTopology(b.k,b.n,!!b.open),cons=runtimeConstraints(t,b),solution=new Set(solutionCells(t,b.sol)),cells=start(b,t);
  let steps=0;
  while(!isSolved(t,b.reg,cells,cons)){
   expect(steps++,b.id+' did not converge').toBeLessThan(t.N*3);
   const h=nextHintTarget(t,b.reg,cells,cons,b.given||[]);
   expect(h,b.id).toBeTruthy();expect(h.type,b.id).not.toBe('clear');
   for(const i of h.targets){expect(cells[i]).toBe(0);expect(solution.has(i),b.id+' cell '+i).toBe(h.type==='light');cells[i]=h.type==='light'?3:1;}
  }
 }
});
test('the engine takes no stored solution and still repairs a wrong light or a wrong frost',()=>{
 const b=de[12],t=createTopology(b.k,b.n,!!b.open),cons=runtimeConstraints(t,b),solution=new Set(solutionCells(t,b.sol));
 expect(nextHintTarget.length).toBeLessThanOrEqual(5); // (t,reg,cells,cons,given): no `sol` parameter
 const wrongLight=start(b,t),free=wrongLight.findIndex((v,i)=>v===0&&!solution.has(i));wrongLight[free]=3;
 const h=nextHintTarget(t,b.reg,wrongLight,cons,b.given||[]);
 expect(h.type).toBe('clear');
 const wrongFrost=start(b,t),sol=[...solution].find(i=>wrongFrost[i]===0);wrongFrost[sol]=1;
 expect(nextHintTarget(t,b.reg,wrongFrost,cons,b.given||[]).type).toBe('clear');
});
test('a correct partial position is never reported as a mistake',()=>{
 const b=de[105],t=createTopology(b.k,b.n,!!b.open),cons=runtimeConstraints(t,b),sol=solutionCells(t,b.sol),cells=start(b,t);
 for(const i of sol.slice(0,3))cells[i]=3;
 expect(nextHintTarget(t,b.reg,cells,cons,b.given||[]).type).not.toBe('clear');
});
