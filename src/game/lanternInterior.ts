// Combined interior: reuse the existing inward-facing A6 backing meshes and floor.
// No extra draw calls, render targets, lights, transparency or animation loop.
declare const lantern: any;
declare const Tt: any; // BufferGeometry
declare const Bt: any; // BufferAttribute
declare const Dt: any; // MeshStandardMaterial
declare const ze: any; // Color

type RGB = readonly [number, number, number];
type Point = { x: number; y: number; z: number };
type Cell = { id: number; tint: { r: number; g: number; b: number }; anchor: any };
type Panel = { cell: Cell; face: number; point: Point; index: number; near: { index: number; weight: number }[] };
type Back = { mesh: any; panels: Panel[]; colors: any; glow: any };
type Interior = { backs: Back[]; panels: Panel[]; signature: string; tints: Float64Array };

export const BACK_TINT = 0.26;
export const OWN_LIGHT = 0.7;
export const NEAR_LIGHT = 0.26;
const SMOKE = '#182330';
const FLOOR = '#0c141f';

export function spillWeight(a: Point, b: Point): number {
  const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  return d > 0.001 && d < 2.3 ? (1 - d / 2.3) ** 2 * NEAR_LIGHT : 0;
}

export function panelOptics(smoke: RGB, tint: RGB, lit: boolean, nearby: readonly { tint: RGB; weight: number }[]): { color: number[]; glow: number[] } {
  const color = smoke.map((v, i) => v * (1 - BACK_TINT) + tint[i]! * BACK_TINT);
  const glow = tint.map((v) => lit ? v * OWN_LIGHT : 0);
  for (const source of nearby) for (let i = 0; i < 3; i++) glow[i] = Math.min(0.95, glow[i]! + source.tint[i]! * source.weight);
  return { color, glow };
}

function rgb(c: Cell['tint']): RGB { return [c.r, c.g, c.b]; }
const interiors = new WeakMap<object, Interior>();

function makeBack(mesh: any, cells: Cell[], face: number, root: any, panels: Panel[]): Back {
  const pos: number[] = [], uv: number[] = [], normals: number[] = [];
  const local: Panel[] = [];
  const minX = Math.min(...cells.map(c => -c.anchor.position.x));
  const maxX = Math.max(...cells.map(c => -c.anchor.position.x));
  const minY = Math.min(...cells.map(c => c.anchor.position.y));
  const maxY = Math.max(...cells.map(c => c.anchor.position.y));
  for (const cell of cells) {
    // The original back plane is rotated PI around Y; mirror its local X to
    // align the backing exactly with the tile on the exterior.
    const x = -cell.anchor.position.x, y = cell.anchor.position.y;
    const l = x - (x === minX ? 0.61 : 0.5), r = x + (x === maxX ? 0.61 : 0.5);
    const b = y - (y === minY ? 0.61 : 0.5), t = y + (y === maxY ? 0.61 : 0.5);
    pos.push(l,b,0,r,b,0,r,t,0,l,b,0,r,t,0,l,t,0);
    uv.push(0,0,1,0,1,1,0,0,1,1,0,1);
    for (let i = 0; i < 6; i++) normals.push(0,0,1);
    const point = cell.anchor.position.clone().applyQuaternion(root.quaternion).add(root.position);
    const p = {cell, face, index: panels.length, point, near: []};
    panels.push(p); local.push(p);
  }
  const geo = new Tt();
  geo.setAttribute('position', new Bt(new Float32Array(pos), 3));
  geo.setAttribute('normal', new Bt(new Float32Array(normals), 3));
  geo.setAttribute('glPanelUV', new Bt(new Float32Array(uv), 2));
  const colors = new Bt(new Float32Array(pos.length), 3);
  const glow = new Bt(new Float32Array(pos.length), 3);
  geo.setAttribute('color', colors);
  geo.setAttribute('glPanelGlow', glow);
  geo.computeBoundingSphere();
  const mat = new Dt({color: 0xffffff, vertexColors: true, roughness: 0.28, metalness: 0.08, side: 0, envMapIntensity: 0});
  // A fine polished inner bevel and recessed joints, only on inward-facing
  // surfaces. Emission is a per-cell vertex attribute, not a new point light.
  mat.onBeforeCompile = (shader: any) => {
    shader.vertexShader = 'attribute vec2 glPanelUV; attribute vec3 glPanelGlow; varying vec2 vPanelUV; varying vec3 vPanelGlow;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPanelUV=glPanelUV; vPanelGlow=glPanelGlow;');
    shader.fragmentShader = 'varying vec2 vPanelUV; varying vec3 vPanelGlow;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 e = min(vPanelUV, 1.0-vPanelUV);
      float edge = min(e.x,e.y);
      float glass = smoothstep(.018,.048,edge);
      float bevel = smoothstep(.04,.06,edge)*(1.0-smoothstep(.065,.11,edge));
      diffuseColor.rgb *= mix(.13,1.0,glass);
      diffuseColor.rgb += vec3(.035,.027,.015)*bevel;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vPanelGlow * glass * (.75+.25*bevel);');
  };
  mat.customProgramCacheKey = () => 'gl-lantern-interior-v1';
  mesh.geometry.dispose(); mesh.material.dispose();
  mesh.geometry = geo; mesh.material = mat;
  mesh.name = 'glLanternInterior';
  return {mesh, panels: local, colors, glow};
}

function install(l: any): Interior | undefined {
  if (!l || l.config.solid || !l.a6) return;
  const existing = interiors.get(l);
  if (existing) return existing;
  // Only the existing a6Back planes of open lanterns; closed cubes, spheres,
  // cylinders and all other boards retain their original materials.
  const meshes = l.faces.map((f: any) => f.root.children.find((q: any) => q.userData.a6Back));
  if (meshes.some((q: any) => !q)) return;
  const panels: Panel[] = [];
  const backs: Back[] = l.faces.map((f: any, i: number) => makeBack(meshes[i], f.cells.filter((c: any) => !c.missing), i, f.root, panels));
  for (const p of panels) for (const q of panels) {
    const weight = spillWeight(p.point, q.point);
    if (weight) p.near.push({index:q.index, weight});
  }
  const floor = l.a6.children.find((q: any) => q.isMesh && q.material?.color?.getHexString() === '65717b');
  if (floor) {
    // Keep existing geometry and underside. No transmission or environment pass.
    const m = floor.material;
    m.color.set(FLOOR); m.transmission = 0; m.roughness = .15; m.metalness = .08;
    m.clearcoat = .5; m.clearcoatRoughness = .06; m.envMapIntensity = 0; m.needsUpdate = true;
  }
  // Decorative finial and collar floated over the open top. Keep the frame.
  if (l.a6.userData.p5Knob) l.a6.userData.p5Knob.visible = false;
  if (l.a6.userData.s3Collar) l.a6.userData.s3Collar.visible = false;
  const s = {backs, panels, signature: '', tints: new Float64Array(panels.length*3).fill(NaN)}; interiors.set(l,s); return s;
}

function sync(l: any): void {
  const s = install(l); if (!s) return;
  const selected: number[][] = l.faces.map((f: any) => f.response.ids());
  const sig = selected.map(a => a.join(',')).join('|');
  let changed = sig !== s.signature;
  for (const p of s.panels) {
    const {r,g,b} = p.cell.tint, i = p.index*3;
    if (s.tints[i] !== r || s.tints[i+1] !== g || s.tints[i+2] !== b) {
      s.tints[i] = r; s.tints[i+1] = g; s.tints[i+2] = b; changed = true;
    }
  }
  if (!changed) return;
  s.signature = sig;
  const ids = selected.map(a => new Set(a));
  const smoke = rgb(new ze(SMOKE));
  const lit = (p: Panel) => ids[p.face]!.has(p.cell.id);
  for (const back of s.backs) {
    back.panels.forEach((p, i) => {
      const nearby = p.near.filter(n => lit(s.panels[n.index]!)).map(n => ({tint: rgb(s.panels[n.index]!.cell.tint), weight:n.weight}));
      const v = panelOptics(smoke, rgb(p.cell.tint), lit(p), nearby);
      for (let j = 0; j < 6; j++) {
        back.colors.setXYZ(i*6+j, ...v.color); back.glow.setXYZ(i*6+j, ...v.glow);
      }
    });
    back.colors.needsUpdate = true; back.glow.needsUpdate = true;
  }
}

export function startLanternInterior(): void {
  const w = window as any;
  const make = w.makeLantern, core = w.syncLanternCoreVisuals;
  if (typeof make !== 'function' || typeof core !== 'function') return;
  w.makeLantern = function(this: unknown, ...args: unknown[]) {
    const result = make.apply(this,args);
    if (result) sync(lantern);
    return result;
  };
  w.syncLanternCoreVisuals = function(this: unknown, ...args: unknown[]) {
    const result = core.apply(this,args);
    sync(lantern);
    return result;
  };
}
