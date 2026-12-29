import { describe, expect, it } from 'vitest';
import { panelOptics, spillWeight } from '../src/game/lanternInterior';

describe('lantern inner optics', () => {
  it('tints a dark backing and emits only on a lit tile', () => {
    const dark = panelOptics([.02,.03,.04],[1,0,0],false,[]);
    expect(dark.color[0]).toBeCloseTo(.2748);
    expect(dark.glow).toEqual([0,0,0]);
    expect(panelOptics([.02,.03,.04],[1,0,0],true,[]).glow).toEqual([.7,0,0]);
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
