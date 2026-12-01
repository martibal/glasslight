import {test} from 'vitest';
import assert from 'node:assert/strict';
import {createTopology,createGroups,generatePuzzle,solveExact,solveDeductively,solutionCells,hashSeed} from '../src/engine/index.js';

const shapes=[[1,4,true],[1,6,true],[3,5,true],[4,5,true],[3,5,false],[4,5,false],[5,5,false],[6,5,false]];

test('hashSeed is stable and separates nearby seeds',()=>{
  assert.equal(hashSeed('abc'),440920331);
  assert.equal(hashSeed('abc'),hashSeed('abc'));
  assert.notEqual(hashSeed('abc'),hashSeed('abd'));
  assert.ok(Number.isInteger(hashSeed('anything'))&&hashSeed('anything')>=0);
});

for(const [k,n,open] of shapes)test(`topology ${k}x${n}${open?' open':' joined'}: sizes, symmetry and index round-trip`,()=>{
  const t=createTopology(k,n,open);
  assert.equal(t.N,k*n*n);
  for(let i=0;i<t.N;i++){
    assert.equal(t.idx(t.face(i),t.row(i),t.col(i)),i);
    assert.ok(!t.nb[i].includes(i),'a cell is not its own neighbour');
    assert.equal(new Set(t.nb[i]).size,t.nb[i].length,'no duplicate neighbours');
    for(const j of t.nb[i])assert.ok(t.nb[j].includes(i),`neighbour relation symmetric at ${i}-${j}`);
    for(const j of t.orth[i])assert.ok(t.orth[j].includes(i),`orthogonal relation symmetric at ${i}-${j}`);
    assert.ok(t.orth[i].length<=4&&t.nb[i].length<=8);
  }
});

test('flat panes have edges; joined lanterns wrap sideways but keep a top and bottom edge',()=>{
  const pane=createTopology(1,5,true),ring=createTopology(4,5,false);
  assert.equal(pane.nb[0].length,3,'pane corner touches 3 cells');
  assert.equal(pane.nb[12].length,8,'pane centre touches 8 cells');
  for(let i=0;i<ring.N;i++){
    const r=ring.row(i);
    assert.equal(ring.nb[i].length,r===0||r===ring.n-1?5:8,'rows 0 and n-1 are edges, the rest have 8 neighbours');
    assert.equal(ring.orth[i].length,r===0||r===ring.n-1?3:4);
  }
  const left=ring.idx(0,2,0),across=ring.idx(3,2,4);
  assert.ok(ring.nb[left].includes(across)&&ring.orth[left].includes(across),'last face wraps round to the first');
});

test('groups: every cell belongs to its row, column and region',()=>{
  const p=generatePuzzle(1,5,hashSeed('groups'),{open:true,minL:1,maxL:2});
  assert.ok(p,'generator produced a board');
  const t=createTopology(p.k,p.n,true),{G,of}=createGroups(t,p.reg);
  for(let i=0;i<t.N;i++){
    if(p.reg[i]<0)continue;
    const kinds=of[i].map(g=>G[g].kind).sort();
    assert.deepEqual(kinds,['col','reg','row']);
  }
});

test('generator is reproducible for a seed and varies across seeds',()=>{
  const opts={open:true,wrap:false,minL:1,maxL:2};
  const seed=s=>generatePuzzle(1,5,hashSeed(s),opts);
  const a=seed('repro|1'),b=seed('repro|1'),c=seed('repro|2');
  assert.ok(a&&b&&c);
  assert.deepEqual(a,b);
  assert.notDeepEqual(a.reg,c.reg);
});

for(const [label,k,n,open,opts] of [
  ['flat pane',1,5,true,{minL:1,maxL:2}],
  ['framed pane',3,5,true,{minL:1,maxL:3}],
  ['joined lantern',4,5,false,{minL:1,maxL:3,wrap:false}],
  ['crystals',1,6,true,{minL:1,maxL:3,crystals:1}],
])test(`generated ${label}: unique exact solution, deductively solvable, level in range`,()=>{
  let p=null;for(let i=0;i<40&&!p;i++)p=generatePuzzle(k,n,hashSeed(label+'|'+i),{open,...opts});
  assert.ok(p,'generator found a board');
  const t=createTopology(p.k,p.n,open);
  const cons=p.cons.map(x=>x.type==='crystal'?{...x,cells:t.nb[x.at].filter(i=>p.reg[i]>=0)}:x);
  const all=solveExact(t,p.reg,2,null,null,cons);
  assert.equal(all.length,1,'exactly one solution');
  assert.deepEqual(all[0],p.sol);
  const d=solveDeductively(t,p.reg,cons);
  assert.equal(d.solved,true);
  assert.ok(d.maxL>=opts.minL&&d.maxL<=opts.maxL,`level ${d.maxL} within ${opts.minL}-${opts.maxL}`);
  assert.equal(solutionCells(t,p.sol).length,p.k*p.n);
});

test('the exact solver reports no solution for an unsolvable region layout',()=>{
  const t=createTopology(1,4,true);
  const reg=Array(t.N).fill(0);
  assert.deepEqual(solveExact(t,reg,2),[]);
});
