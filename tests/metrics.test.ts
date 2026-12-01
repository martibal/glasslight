import {test,expect} from 'vitest';
import {loadMetrics,saveMetrics,startSession,boardStart,boardComplete,milestone,hardest,exportMetrics,METRICS_KEY} from '../src/progression/metrics';
const mem=()=>{const d:Record<string,string>={};return{getItem:(k:string)=>d[k]??null,setItem:(k:string,v:string)=>{d[k]=v}}};

test('sessions record play days and return milestones',()=>{
  const m=loadMetrics(mem());
  startSession(m,'2026-12-01');startSession(m,'2026-12-01');startSession(m,'2026-12-02');
  expect(m.days).toEqual(['2026-12-01','2026-12-02']);expect(m.sessions).toBe(3);expect(m.milestones.returned_d1).toBe('2026-12-02');
  startSession(m,'2026-12-09');expect(m.milestones.returned_d7).toBe('2026-12-09');expect(m.milestones.returned_d30).toBeUndefined();
});
test('milestones keep the first date only',()=>{const m=loadMetrics(mem());milestone(m,'x','2026-12-01');milestone(m,'x','2026-12-05');expect(m.milestones.x).toBe('2026-12-01');});
test('hardest boards rank hint use, long solves and low completion',()=>{
  const m=loadMetrics(mem());const levels=[{id:'a',name:'A'},{id:'b',name:'B'},{id:'c',name:'C'}];
  for(let i=0;i<4;i++)boardStart(m,'a');boardComplete(m,'a',30,0,0);
  boardStart(m,'b');boardComplete(m,'b',40,0,0);
  boardStart(m,'c');boardComplete(m,'c',300,3,2);
  expect(hardest(m,levels).map(h=>h.name)).toEqual(['C','A','B']); // 3 hints and 5 minutes outweighs 1 of 4 finished
});
test('saves, reloads, survives damage and exports',()=>{
  const s=mem(),m=loadMetrics(s);startSession(m,'2026-12-01');boardStart(m,'a');saveMetrics(s,m);
  expect(loadMetrics(s).boards.a.starts).toBe(1);
  s.setItem(METRICS_KEY,'{bad json');expect(loadMetrics(s).sessions).toBe(0);
  s.setItem(METRICS_KEY,JSON.stringify({days:'x',boards:{a:{starts:-4,completes:'y'}}}));expect(loadMetrics(s).boards.a).toEqual({starts:0,completes:0,seconds:0,hints:0,conflicts:0});
  expect(JSON.parse(exportMetrics(m)).version).toBe(1);
});
