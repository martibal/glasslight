import {test,expect} from 'vitest';
import {P3,P3_FLAGS,worldState} from '../src/levels/p3-manifest.js';
import {createTopology,createGroups,solveExact,nextDeduction,solutionCells} from '../src/engine/index.js';
import {isSolved} from '../src/gameplay/board-state.ts';
import {getP3Hint} from '../src/gameplay/p3-hint.js';
import {createP3Session} from '../src/gameplay/p3-session.js';
import {defaults} from '../src/storage/progress.ts';
function exact(b,t,given=b.given){const fixed=Array(t.k*t.n).fill(null);for(const i of given)fixed[t.face(i)*t.n+t.row(i)]=t.col(i);return solveExact(t,b.reg,2,null,fixed,b.cons);}
for(const p of P3)test(p.id+' unique and deductive with actual givens',()=>{
 const b=p.board,t=createTopology(b.k,b.n,!!b.open);
 expect(exact(b,t)).toEqual([b.sol]);
 const cells=b.reg.map((r,i)=>b.given.includes(i)?2:r<0?1:0);
 for(let j=0;j<1000&&cells.filter(v=>v===2).length<t.k*t.n;j++){
  const d=nextDeduction(t,b.reg,cells,createGroups(t,b.reg),b.cons);
  expect(d?.act).toBeTruthy();for(const i of d.act.cells)cells[i]=d.act.type==='q'?2:1;
 }
 expect(isSolved(t,b.reg,cells.map(v=>v===2?3:v),b.cons)).toBe(true);
});
for(const [id,source,target] of [['Q05',34,50],['Q06',65,39]])test(id+' requires a real seam exclusion',()=>{
 const b=P3.find(p=>p.id===id).board,t=createTopology(b.k,b.n,false),local=createTopology(b.k,b.n,true);
 const givens=[...new Set([...b.given,source])];
 expect(t.face(source)).not.toBe(t.face(target));expect(t.nb[source]).toContain(target);expect(local.nb[source]).not.toContain(target);
 // No seam: all local rules plus all known lights permit target. With seam: impossible.
 expect(exact(b,local,[...givens,target]).length).toBeGreaterThan(0);
 expect(exact(b,t,[...givens,target])).toEqual([]);
 expect(exact(b,t,givens)).toHaveLength(1);
});
test('permanent world only on valid completion; undo and reload preserve partial work',()=>{
 const progress=defaults(),events=[],s=createP3Session(progress,{emit:e=>events.push(e)});
 expect(s.start()).toBe(true);expect(s.open('Q02')).toBe(false);
 const b=s.state.position.board,t=createTopology(b.k,b.n,true),missing=solutionCells(t,b.sol).filter(i=>!b.given.includes(i));
 expect(s.change(b.given[0],'clear')).toBe(false);
 expect(s.change(missing[0],'light')).toBe(true);expect(s.world()['first-window']).toBe(false);
 expect(s.undo()).toBe(true);expect(s.state.cells[missing[0]]).toBe(0);
 s.change(missing[0],'light');const r=createP3Session(progress);r.start();expect(r.state.cells[missing[0]]).toBe(3);
 r.change(missing[1],'light');expect(r.state.complete).toBe(true);expect(worldState(progress.done)['first-window']).toBe(true);
 expect(r.next()).toBe(true);expect(r.state.position.id).toBe('Q02');expect(r.world()['first-window']).toBe(true);
 expect(P3_FLAGS).toEqual({economy:'E1',weekly:false,events:false,daily:false});
});
test('hints expose only requested layer, correct contradictory assumptions without stored answer',()=>{
 const b=P3[0].board,t=createTopology(b.k,b.n,true),cells=b.reg.map((_,i)=>b.given.includes(i)?3:0);
 const h1=getP3Hint(t,b.reg,cells,b.cons,b.given,1),h2=getP3Hint(t,b.reg,cells,b.cons,b.given,2),h3=getP3Hint(t,b.reg,cells,b.cons,b.given,3);
 expect(h1.reason).toBeNull();expect(h1.action).toBeNull();expect(h2.reason).toBeTruthy();expect(h2.action).toBeNull();expect(h3.action).toBeTruthy();
 cells[0]=3;expect(getP3Hint(t,b.reg,cells,b.cons,b.given,3).action.type).toBe('clear');
 const progress=defaults(),s=createP3Session(progress,{inspect:true,persist:()=>{throw Error('write')},emit:()=>{throw Error('measure')}});
 expect(s.open('Q06')).toBe(true);expect(s.hint(3)).toBeTruthy();
});
