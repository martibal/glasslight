import {test,expect} from 'vitest';
import {de} from '../src/levels/campaign.js';
import {analyzeBoard,seamWitnesses} from '../src/levels/board-analysis.js';

const analyses=de.map(analyzeBoard);
test('every campaign board has exactly one solution and is solvable by deduction alone',()=>{
 expect(de).toHaveLength(300);
 expect(analyses.filter(a=>!a.unique||!a.deductivelySolved).map(a=>a.id)).toEqual([]);
});
test('seam boards: the neighbouring-face rule is genuinely needed from l101 on',()=>{
 const seam=analyses.filter(a=>a.seamNecessary).map(a=>a.id);
 expect(seam).toHaveLength(150);
 expect(seam[0]).toBe('l101');
 expect(analyses.slice(0,100).some(a=>a.seamNecessary)).toBe(false);
});
// Q05 (l101) and Q06 (l106) of the P3 journey map onto native campaign boards with their native givens.
test('l101 and l106 contain concrete cross-seam exclusions that only the seam rule produces',()=>{
 for(const id of ['l101','l106']){
  const board=de.find(b=>b.id===id),w=seamWitnesses(board,3);
  expect(w.length,id).toBeGreaterThan(0);
  for(const {source,target} of w)expect(Math.floor(source/(board.n*board.n))).not.toBe(Math.floor(target/(board.n*board.n)));
 }
});
test('P3 reference boards exist in the campaign: l001 l002 l003 l013 l101 l106',()=>{
 for(const id of ['l001','l002','l003','l013','l101','l106'])expect(de.some(b=>b.id===id),id).toBe(true);
});
