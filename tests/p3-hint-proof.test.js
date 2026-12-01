import {test,expect} from 'vitest';
import {P3} from '../src/levels/p3-manifest.js';
import {createTopology,solutionCells} from '../src/engine/index.js';
import {getP3Hint} from '../src/gameplay/p3-hint.js';
import {isSolved} from '../src/gameplay/board-state.ts';
import {onboardingFor} from '../src/gameplay/p3-onboarding.js';
for(const p of P3)test(p.id+' every H3 step agrees with the unique exact solution, without passing it to the hint engine',()=>{
 const b=p.board,t=createTopology(b.k,b.n,!!b.open),solution=new Set(solutionCells(t,b.sol));
 const cells=b.reg.map((r,i)=>b.given.includes(i)?3:r<0?1:0);
 let steps=0;
 while(!isSolved(t,b.reg,cells,b.cons)&&steps++<t.N*3){
  const h=getP3Hint(t,b.reg,cells,b.cons,b.given,3);
  expect(h?.action).toBeTruthy();expect(h.action.type).not.toBe('clear');
  for(const i of h.action.cells){
   expect(cells[i]).toBe(0);expect(solution.has(i)).toBe(h.action.type==='light');
   cells[i]=h.action.type==='light'?3:1;
  }
 }
 expect(isSolved(t,b.reg,cells,b.cons)).toBe(true);
});
test('a mistaken frost assumption is corrected without identifying a hidden answer',()=>{
 const b=P3[0].board,t=createTopology(b.k,b.n,true),cells=b.reg.map((_,i)=>b.given.includes(i)?3:0);
 cells[4]=1;
 const h=getP3Hint(t,b.reg,cells,b.cons,b.given,3);
 expect(h.action).toEqual({type:'clear',cells:[4]});expect(h.reason).toMatch(/assumptions/);
});
test('Q02 guidance points to an actual row exclusion and Q06 has no mandatory clue',()=>{
 const b=P3[1].board,cells=b.reg.map((_,i)=>b.given.includes(i)?3:0);
 expect(onboardingFor(P3[1],cells).focus).toEqual([0,1]);
 expect(onboardingFor(P3[5],[]).focus).toEqual([]);
 expect(onboardingFor(P3[4],[],false).text).toBe('');
});
