import {test,expect} from 'vitest';
import {summarizeFrames} from '../src/tools/perf-meter';
test('summarizes frame durations',()=>{
  expect(summarizeFrames([])).toMatchObject({frames:0,fps:0});
  const s=summarizeFrames([...Array(98).fill(16.67),50,100]);
  expect(s).toMatchObject({frames:100,longFrames:2,worstMs:100});
  expect(s.p95Ms).toBeCloseTo(16.67,1);expect(s.p99Ms).toBe(100);expect(s.fps).toBeGreaterThan(50);expect(s.fps).toBeLessThan(60);
});
