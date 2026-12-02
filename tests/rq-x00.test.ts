import {test, expect} from 'vitest';
import bank from '../src/rq/data/bank.json';
import qa from './rq/qa-bank.json';
import {de} from '../src/levels/campaign.js';
import {analyzeBoard} from '../src/levels/board-analysis.js';

const x00 = (bank.tasks as any[]).filter(t => t.family === 'X00');
test('X00 are the native boards l001, l002, l013 and l101 with their regions and givens unchanged', () => {
  expect(x00.map(t => t.model.campaignId)).toEqual(['l001', 'l002', 'l013', 'l101']);
  for (const t of x00) {
    const b = (de as any[]).find(l => l.id === t.model.campaignId), s = t.model.snapshot;
    expect(b, t.id).toBeTruthy();
    expect({k: b.k, n: b.n, open: !!b.open, given: b.given ?? [], reg: b.reg}).toEqual({k: s.k, n: s.n, open: s.open, given: s.given ?? [], reg: s.reg});
  }
});
test('the baseline engine finds each X00 board unique and deductively solvable, l101 only with the seam rule', () => {
  for (const t of x00) {
    const b = (de as any[]).find(l => l.id === t.model.campaignId), a = analyzeBoard(b), q = (qa as any)[t.id].meta;
    expect(a.unique, t.id).toBe(true);
    expect(a.deductivelySolved, t.id).toBe(true);
    expect(a.seamNecessary, t.id).toBe(t.id === 'X00-04');
    expect(q.solutionCountWithoutSeams, t.id).toBe(t.id === 'X00-04' ? 4 : 1);
  }
});
