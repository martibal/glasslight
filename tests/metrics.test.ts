import {test,expect} from 'vitest';
import {loadMetrics,saveMetrics,startSession,boardStart,boardComplete,milestone,hardest,exportMetrics,METRICS_KEY,boardFirstAction,boardAbandon,boardInterrupt,ActiveClock} from '../src/progression/metrics';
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
  expect(JSON.parse(exportMetrics(m)).version).toBe(2);
});

test('engagement: first action, abandon and interruption are aggregated and survive reload',()=>{
  const s=mem(),m=loadMetrics(s);
  boardFirstAction(m,'a',4);boardFirstAction(m,'a',8);boardAbandon(m,'a');boardInterrupt(m,'a');boardInterrupt(m,'a');saveMetrics(s,m);
  expect(loadMetrics(s).engage.a).toEqual({firstActionSum:12,firstActionCount:2,abandons:1,interruptions:2});
  boardFirstAction(m,'b',99999);expect(m.engage.b.firstActionSum).toBe(600);
  s.setItem(METRICS_KEY,JSON.stringify({engage:{a:{abandons:'x',interruptions:-1}}}));expect(loadMetrics(s).engage.a).toEqual({firstActionSum:0,firstActionCount:0,abandons:0,interruptions:0});
  s.setItem(METRICS_KEY,JSON.stringify({sessions:2}));expect(loadMetrics(s).engage).toEqual({});
});
test('active clock excludes background time and is safe against odd call order',()=>{
  const c=new ActiveClock();c.start(1000);expect(c.seconds(3000)).toBe(2);
  c.pause(3000);expect(c.seconds(60000)).toBe(2);c.pause(61000);expect(c.seconds(61000)).toBe(2);
  c.resume(70000);c.resume(71000);expect(c.seconds(75000)).toBe(7);
  c.start(80000);expect(c.seconds(80000)).toBe(0);
});
