import { describe, expect, it } from 'vitest';
import { panelOptics, spillWeight, panelFacets, innerHalfWidth, BASE_Z, FACE_Z } from '../src/game/lanternInterior';

describe('lantern inner optics', () => {
  it('tints a dark backing and emits only on a lit tile', () => {
    const dark = panelOptics([.02,.03,.04],[1,0,0],false,[]);
    expect(dark.color[0]).toBeCloseTo(.14472);
    expect(dark.glow).toEqual([0,0,0]);
    expect(panelOptics([.02,.03,.04],[1,0,0],true,[]).glow[0]).toBeCloseTo(.765);
  });
  it('lights the whole completed side behind frosted glass, without clipping', () => {
    const tint = [1,0,0] as const;
    const quiet = panelOptics([.02,.03,.04],tint,false,[]);
    const done = panelOptics([.02,.03,.04],tint,false,[],true);
    expect(done.color).toEqual(quiet.color);
    expect(done.glow[0]).toBeCloseTo(.468);
    expect(done.glow[1]).toBeGreaterThan(0);
    expect(panelOptics([.02,.03,.04],tint,true,[],true).glow[0]).toBeGreaterThan(done.glow[0]!);
    expect(Math.max(...done.glow)).toBeLessThan(.6);
  });
  it('falls off locally without affecting the full interior', () => {
    const p = {x:0,y:0,z:0};
    const near = spillWeight(p,{x:1,y:0,z:0});
    expect(near).toBeGreaterThan(0);
    expect(spillWeight(p,{x:3,y:0,z:0})).toBe(0);
    expect(spillWeight(p,p)).toBe(0);
    expect(panelOptics([0,0,0],[0,0,1],false,[{tint:[1,0,0],weight:near}]).glow).toEqual([near,0,0]);
  });
});

describe('real interior glass geometry', () => {
  it('has real depth and non-coplanar facets, with inward-facing front', () => {
    const f=panelFacets(0,0,3.11,4);
    const z=f.flatMap(q=>q.points.map(v=>v[2]));
    expect(Math.max(...z)-Math.min(...z)).toBeCloseTo(FACE_Z-BASE_Z);
    expect(f.some(q=>new Set(q.points.map(v=>v[2])).size>1)).toBe(true);
    const [a,b,c]=f.at(-1)!.points;
    expect((b![0]-a![0])*(c![1]-a![1])-(b![1]-a![1])*(c![0]-a![0])).toBeGreaterThan(0);
  });
  it('mitres both edges for triangular, square and hexagonal lanterns', () => {
    for(const k of [3,4,6]){
      const r=6.22/(2*Math.tan(Math.PI/k));
      for(const x of [-2.5,2.5]) for(const f of panelFacets(x,0,r,k))
        for(const v of f.points)expect(Math.abs(v[0])).toBeLessThanOrEqual(innerHalfWidth(r,k,v[2])+1e-9);
    }
  });
});
