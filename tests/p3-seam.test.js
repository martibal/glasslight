import {test,expect} from 'vitest';
import {P3} from '../src/levels/p3-manifest.js';
import {seamRelation} from '../src/gameplay/p3-seam.js';
import {onboardingFor} from '../src/gameplay/p3-onboarding.js';
import {createTopology} from '../src/engine/index.js';

const q5=P3.find(p=>p.id==='Q05'),b=q5.board;
const start=b.reg.map((r,i)=>b.given.includes(i)?3:r<0?1:0);
test('Q05 guide resolves to one physical cause-corner-target relation across a seam',()=>{
 const g=onboardingFor(q5,start,true);
 const r=seamRelation(b,start,g.focus);
 expect(r).toMatchObject({cause:34,target:50});
 const t=createTopology(b.k,b.n,false);
 expect(t.face(r.cause)).not.toBe(t.face(r.target));
 expect(t.nb[r.cause]).toContain(r.target);
});
test('no relation without a lit cause, on open frames, or for a single face',()=>{
 expect(seamRelation(b,start.map(()=>0),[34,50])).toBeNull();
 const q4=P3.find(p=>p.id==='Q04').board;
 expect(seamRelation(q4,q4.reg.map(()=>3),[0,20])).toBeNull();
 expect(seamRelation(P3[0].board,[],[0,1])).toBeNull();
});
test('Q06 has no guide, so no relation is shown unless the player asks for a hint',()=>{
 const q6=P3.find(p=>p.id==='Q06');
 expect(onboardingFor(q6,[],true).focus).toEqual([]);
});

test('guidance names the first action in Q01 and fades after the relevant action in Q05',()=>{
 const q1=P3[0],cells=Array(q1.board.reg.length).fill(0);
 expect(onboardingFor(q1,cells,true).text).toMatch(/^Tap a pane/);
 const free=q1.board.reg.findIndex((r,i)=>r>=0&&!q1.board.given.includes(i));
 cells[free]=3;
 expect(onboardingFor(q1,cells,true).text).toMatch(/^Good\./);
 const framed=[...start];framed[50]=1;
 const g=onboardingFor(q5,framed,true);
 expect(g.focus).toEqual([]);expect(seamRelation(b,framed,g.focus)).toBeNull();
 expect(onboardingFor(q5,start,true).focus).toEqual([34,50]);
 // Q06 stays unguided at every state.
 expect(onboardingFor(P3[5],[],true)).toEqual({text:'',focus:[]});
});
