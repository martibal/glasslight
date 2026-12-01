import {test} from 'vitest';
import assert from 'node:assert/strict';
import {de} from '../src/levels/campaign.js';
import {createTopology,solveExact,solveDeductively,solutionCells} from '../src/engine/index.js';
test('300 distinct boards in six chapters with a gentle start',()=>{assert.equal(de.length,300);assert.equal(new Set(de.map(p=>p.id)).size,300);for(let c=0;c<6;c++)assert.equal(de.filter(p=>p.ch===c).length,50);assert.ok(de.slice(0,10).every(p=>p.k===1));assert.ok(de.slice(0,2).every(p=>p.given&&p.given.length));for(let i=1;i<16;i++)assert.ok(de[i].k*de[i].n*de[i].n>=de[i-1].k*de[i-1].n*de[i-1].n,'boards grow through the opening: '+de[i].id);});
for(const p of de)test(p.id+' has a unique, deductively reachable stored solution',()=>{
 const t=createTopology(p.k,p.n,!!p.open),cons=p.cons.map(x=>x.type==='crystal'?{...x,cells:t.nb[x.at].filter(i=>p.reg[i]>=0)}:x);
 assert.equal(p.reg.length,t.N);
 const a=solveExact(t,p.reg,2,null,null,cons);
 assert.equal(a.length,1);assert.deepEqual(a[0],p.sol);
 assert.equal(solveDeductively(t,p.reg,cons).solved,true);
 const cells=solutionCells(t,p.sol),set=new Set(cells);
 assert.equal(set.size,p.k*p.n);
 assert.equal(new Set(cells.map(i=>p.reg[i])).size,cells.length);
 for(const i of cells){assert.ok(p.reg[i]>=0);assert.ok(t.nb[i].every(j=>!set.has(j)));}
 for(const c of cons)assert.equal(c.cells.filter(i=>set.has(i)).length,c.count);
});
test('no solution is reused by another board of the same shape (beyond the three 4×4 tutorial panes)',()=>{
 const seen=new Map();let repeats=0;
 for(const p of de){const key=p.k+'x'+p.n+(p.open?'o':''),s=p.sol.join(',');if(!seen.has(key))seen.set(key,new Set());if(seen.get(key).has(s))repeats++;seen.get(key).add(s);}
 assert.ok(repeats<=1,'repeated solutions: '+repeats);
 assert.equal(de.filter(p=>p.k===1&&p.n===4).length,3);
});
