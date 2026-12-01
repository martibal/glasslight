import {test,expect} from 'vitest';
import {P3} from '../src/levels/p3-manifest.js';
import {createP3Session} from '../src/gameplay/p3-session.js';
import {createP3Measurement,P3_METRICS_KEY} from '../src/progression/p3-measurement.js';
import {defaults,loadProgressResult,saveProgress,SAVE_KEY_V2} from '../src/storage/progress.ts';
import {createTopology,solutionCells} from '../src/engine/index.js';
const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
const finish=(s)=>{const b=s.state.position.board,t=createTopology(b.k,b.n,!!b.open);for(const i of solutionCells(t,b.sol))if(s.state.cells[i]!==3)s.change(i,'light');};
test('real F0 envelope preserves legacy progress, resumes undo/focus/hints and waits at natural stop',()=>{
 const disk=store(),p=defaults();p.done.l040={clear:true};p.saves.l040=[3,0];p.unlocked=41;saveProgress(p,disk);
 let now=0;const load=()=>createP3Session(loadProgressResult(disk).progress,{persist:p=>saveProgress(p,disk),now:()=>now});
 const s=load();s.start();s.markReady();now=2000;s.change(4,'light');s.focus(true);s.hint(1);now=5000;s.pause();
 const r=load();r.start();expect(r.state.cells[4]).toBe(3);expect(r.state.view).toBe('Focus');expect(r.state.hintCount).toBe(1);expect(r.state.activeMs).toBe(5000);expect(r.undo()).toBe(true);
 finish(r);expect(r.state.complete).toBe(true);
 const q=load();q.start();expect(q.state.position.id).toBe('Q01');expect(q.state.complete).toBe(true);expect(q.next()).toBe(true);
 expect(q.state.position.id).toBe('Q02');const saved=loadProgressResult(disk).progress;
 expect(saved.done.l040.clear).toBe(true);expect(saved.saves.l040).toEqual([3,0]);expect(saved.unlocked).toBe(41);
});
test('failed completion save cannot commit permanent world; retry succeeds only on valid solution',()=>{
 const p=defaults(),events=[];let write=true;const s=createP3Session(p,{persist:()=>write,emit:e=>events.push(e)});
 s.start();s.change(4,'light');write=false;s.change(11,'light');
 expect(s.state.saveFailed).toBe(true);expect(s.state.complete).toBe(false);expect(s.world()['first-window']).toBe(false);
 expect(events.some(e=>e.type==='world_change_committed')).toBe(false);
 write=true;expect(s.retrySave()).toBe(true);expect(s.world()['first-window']).toBe(true);
 expect(events.filter(e=>e.type==='world_change_committed')).toHaveLength(1);
 s.restart();expect(s.world()['first-window']).toBe(true);expect(s.state.complete).toBe(false);
});
test('inspection does not mutate supplied progress, persistence or measurement',()=>{
 const p=defaults(),before=structuredClone(p),s=createP3Session(p,{inspect:true,persist:()=>{throw Error('write');},emit:()=>{throw Error('measure');}});
 s.open('Q06');finish(s);expect(s.state.complete).toBe(true);expect(p).toEqual(before);
});
test('local metrics distinguish sessions, board ready and first action; master does not touch store',()=>{
 const disk=store();let time=100;const m=createP3Measurement(disk,{now:()=>time});
 time=200;m.record({type:'board_ready',attemptId:1});time=500;m.record({type:'first_action',attemptId:1});
 const events=JSON.parse(m.export()).events;
 expect(events.at(-1)).toMatchObject({sinceReadyMs:300,sinceStartMs:400,session:1,attemptId:1});
 const before=disk.getItem(P3_METRICS_KEY);createP3Measurement(disk,{enabled:false}).record({type:'first_action'});expect(disk.getItem(P3_METRICS_KEY)).toBe(before);
 const next=createP3Measurement(disk,{now:()=>time});expect(JSON.parse(next.export()).events.at(-1).session).toBe(2);
});
