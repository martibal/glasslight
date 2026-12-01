import {test,expect} from 'vitest';
import {p3Metadata} from '../src/levels/p3-analysis.js';
test('P3 metadata is computed from the actual engine and proves necessary seam exclusions',()=>{
 const rows=p3Metadata();
 expect(rows).toHaveLength(6);
 for(const r of rows){expect(r.unique).toBe(true);expect(r.deductivelySolved).toBe(true);expect(r.playerLights).toBeGreaterThan(0);expect(r.first).toBeTruthy();}
 for(const r of rows.slice(4)){expect(r.seamWitness.localWitness).toBeTruthy();expect(r.seamWitness.globalTargetSolutions).toBe(0);expect(r.seamWitness.globalWithSourceSolutions).toBe(1);expect(r.seamWitness.adjacentAcrossSeam).toBe(true);}
 if(process.env.CI)console.log('P3_METADATA '+JSON.stringify(rows));
});
