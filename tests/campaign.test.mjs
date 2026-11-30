import test from 'node:test';
import assert from 'node:assert/strict';
import {de} from '../src/levels/campaign.js';
import {createTopology,solveExact,solveDeductively,solutionCells} from '../src/engine/index.js';
test('36 distinct campaign levels',()=>{assert.equal(de.length,36);assert.equal(new Set(de.map(p=>p.id)).size,36);});
for(const p of de)test(p.id+' has a unique, deductively reachable stored solution',()=>{
 const t=createTopology(p.k,p.n),cons=p.cons.map(x=>x.type==='crystal'?{...x,cells:t.nb[x.at].filter(i=>p.reg[i]>=0)}:x);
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
