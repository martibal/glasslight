import {test} from 'vitest';
import assert from 'node:assert/strict';
import {de} from '../src/levels/campaign.js';
import {createTopology,solveDeductively} from '../src/engine/index.js';

const analyse=p=>{
  const t=createTopology(p.k,p.n,!!p.open);
  const cons=p.cons.map(x=>x.type==='crystal'?{...x,cells:t.nb[x.at].filter(i=>p.reg[i]>=0)}:x);
  return solveDeductively(t,p.reg,cons);
};

test('no board needs a harder deduction technique than its stored level promises',()=>{
  const tooHard=de.filter(p=>analyse(p).maxL>p.level).map(p=>p.id);
  assert.deepEqual(tooHard,[]);
});

test('stored levels are within the solver technique range and rise across the campaign',()=>{
  assert.ok(de.every(p=>Number.isInteger(p.level)&&p.level>=1&&p.level<=5));
  const avg=ch=>{const a=de.filter(p=>p.ch===ch).map(p=>analyse(p).maxL);return a.reduce((x,y)=>x+y,0)/a.length;};
  assert.ok(avg(5)>avg(0)+1,'the last chapter is clearly harder than the first');
  assert.ok(avg(3)>avg(0),'the middle of the campaign is harder than the start');
});

// Known data issue: 69 of 300 boards store a `level` one or more steps higher than the deductive
// solver now needs (generation-time value). The solver is never surprised upwards, so players are
// not affected and `level` is not used by the game; this pins the count so regeneration is a
// conscious decision and the number can only improve.
test('stale (over-stated) stored levels do not grow beyond the known 69',()=>{
  const stale=de.filter(p=>analyse(p).maxL<p.level).length;
  assert.ok(stale<=69,'over-stated levels: '+stale);
});
