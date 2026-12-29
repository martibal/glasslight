// Combined interior: reuse the existing inward-facing A6 backing meshes and floor.
// No extra draw calls, render targets, lights, transparency or animation loop.
declare const lantern: any;
declare const Tt: any; // BufferGeometry
declare const Bt: any; // BufferAttribute
declare const Dt: any; // MeshStandardMaterial
declare const ze: any;
declare function faceDone(f: any): boolean; // Color

type RGB = readonly [number, number, number];
type Point = { x: number; y: number; z: number };
type Cell = { id: number; tint: { r: number; g: number; b: number }; anchor: any };
type Panel = { cell: Cell; face: number; point: Point; index: number; near: { index: number; weight: number }[] };
type Back = { mesh: any; panels: Panel[]; colors: any; glow: any; weights: number[]; starts: number[] };
type Interior = { backs: Back[]; panels: Panel[]; signature: string; tints: Float64Array; floorGlow: {value: any[]} };

export const BACK_TINT = 0.20;
export const OWN_LIGHT = 0.85;
export const SIDE_LIGHT = 0.52;
export const NEAR_LIGHT = 0.32;
const SMOKE = '#171e29';
const FLOOR = '#0c141f';

export function spillWeight(a: Point, b: Point): number {
  const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  return d > 0.001 && d < 2.3 ? (1 - d / 2.3) ** 2 * NEAR_LIGHT : 0;
}

export function panelOptics(smoke: RGB, tint: RGB, lit: boolean, nearby: readonly { tint: RGB; weight: number }[], completed = false): { color: number[]; glow: number[] } {
  const color = smoke.map((v, i) => (v * (1 - BACK_TINT) + tint[i]! * BACK_TINT)*.67);
  const power = completed ? SIDE_LIGHT + (lit ? .22 : 0) : lit ? OWN_LIGHT : 0;
  // A frosted diffuser mixes source pigment with warm neutral light.
  const glow = tint.map((v) => (v*.75+.15)*power);
  if (!completed) for (const source of nearby) for (let i = 0; i < 3; i++) glow[i] = Math.min(0.95, glow[i]! + source.tint[i]! * source.weight);
  return { color, glow };
}

function rgb(c: Cell['tint']): RGB { return [c.r, c.g, c.b]; }
const interiors = new WeakMap<object, Interior>();

// Local +Z points into the lantern. Each layer is clipped to the polygon's
// interior (with clearance), not to the outer width: adjacent sides cannot
// overlap or z-fight at the corners, even at the raised inner face.
export const BASE_Z = -0.12;
export const FACE_Z = 0.14;
const CORNER_CLEARANCE = 0.018;
export function innerHalfWidth(radius: number, sides: number, z: number): number {
  return (radius - 0.32 - z) * Math.tan(Math.PI/sides) - CORNER_CLEARANCE;
}

type V = readonly [number, number, number];
type Facet = { points: V[]; weight: number };
/** Eight-sided glass bevel with a genuine raised back surface and rounded steps. */
export function panelFacets(x: number, y: number, radius: number, sides: number): Facet[] {
  const ring = (z: number, inset: number, corner: number): V[] => {
    const half = innerHalfWidth(radius,sides,z);
    const l = Math.max(x-.473+inset,-half), r = Math.min(x+.473-inset,half);
    const b = y-.473+inset, t = y+.473-inset;
    const c = Math.min(corner,(r-l)*.24,(t-b)*.24);
    return [[l+c,b,z],[r-c,b,z],[r,b+c,z],[r,t-c,z],[r-c,t,z],[l+c,t,z],[l,t-c,z],[l,b+c,z]];
  };
  const rings = [ring(BASE_Z,.025,.075),ring(-.045,0,.075),ring(.075,.015,.075),
    ring(.125,.052,.075),ring(FACE_Z,.085,.075)];
  const facets: Facet[] = [];
  for(let k=0;k<rings.length-1;k++) {
    const low=rings[k]!,high=rings[k+1]!;
    for(let i=0;i<8;i++) {
      const j=(i+1)%8;
      facets.push({points:[low[i]!,low[j]!,high[j]!,low[i]!,high[j]!,high[i]!],weight:[.38,.66,1,.94][k]!});
    }
  }
  const top=rings[rings.length-1]!;
  const center: V=[(top[0]![0]+top[1]![0])/2,y,FACE_Z];
  for(let i=0;i<8;i++)facets.push({points:[center,top[i]!,top[(i+1)%8]!],weight:1});
  return facets;
}

function makeBack(mesh: any, cells: Cell[], face: number, root: any, panels: Panel[], radius: number, sides: number): Back {
  const pos: number[] = [], weights: number[] = [], starts: number[] = [], localUV: number[] = [];
  const local: Panel[] = [];
  // Recessed dark substrate, only seen in the narrow seams. It is part of
  // the same mesh and sits BEHIND the three-dimensional glass.
  const half=innerHalfWidth(radius,sides,BASE_Z-.012);
  const ymin=Math.min(...cells.map(c=>c.anchor.position.y))-.5;
  const ymax=Math.max(...cells.map(c=>c.anchor.position.y))+.5;
  const z=BASE_Z-.012;
  pos.push(-half,ymin,z,half,ymin,z,half,ymax,z,-half,ymin,z,half,ymax,z,-half,ymax,z);
  weights.push(0,0,0,0,0,0);
  localUV.push(0,0,0,0,0,0,0,0,0,0,0,0);
  for (const cell of cells) {
    const x = -cell.anchor.position.x, y = cell.anchor.position.y;
    starts.push(weights.length);
    for (const facet of panelFacets(x,y,radius,sides)) for (const vertex of facet.points) {
      pos.push(...vertex); weights.push(facet.weight); localUV.push(vertex[0]-x,vertex[1]-y);
    }
    const point = cell.anchor.position.clone().applyQuaternion(root.quaternion).add(root.position);
    const p = {cell, face, index: panels.length, point, near: []};
    panels.push(p); local.push(p);
  }
  starts.push(weights.length);
  const geo = new Tt();
  geo.setAttribute('position', new Bt(new Float32Array(pos), 3));
  geo.computeVertexNormals();
  const colors = new Bt(new Float32Array(pos.length), 3);
  const glow = new Bt(new Float32Array(pos.length), 3);
  const seam = new ze('#0b111a');
  for(let i=0;i<6;i++)colors.setXYZ(i,seam.r,seam.g,seam.b);
  geo.setAttribute('color', colors);
  geo.setAttribute('glPanelGlow', glow);
  geo.setAttribute('glPanelUv', new Bt(new Float32Array(localUV),2));
  geo.computeBoundingSphere();
  const mat = new Dt({color: 0xffffff, vertexColors: true, roughness: 0.62, metalness: 0.035, side: 0, envMapIntensity: 0});
  // The bevels now have real geometric normals. Existing scene lights create
  // specular highlights without adding an environment map or transmission pass.
  mat.onBeforeCompile = (shader: any) => {
    shader.vertexShader = 'attribute vec3 glPanelGlow; attribute vec2 glPanelUv; varying vec3 vPanelGlow; varying vec2 vPanelUv;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPanelGlow=glPanelGlow;vPanelUv=glPanelUv;');
    shader.fragmentShader = 'varying vec3 vPanelGlow; varying vec2 vPanelUv;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat mist=exp(-dot(vPanelUv,vPanelUv)*3.8);float lip=smoothstep(.35,.48,max(abs(vPanelUv.x),abs(vPanelUv.y)));totalEmissiveRadiance += vPanelGlow*(.29+.48*mist)*(1.-.38*lip);');
  };
  mat.customProgramCacheKey = () => 'gl-lantern-interior-frost-v3';
  mesh.geometry.dispose(); mesh.material.dispose();
  mesh.geometry = geo; mesh.material = mat;
  mesh.name = 'glLanternInterior';
  return {mesh, panels: local, colors, glow, starts, weights};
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
  const backs: Back[] = l.faces.map((f: any, i: number) => makeBack(meshes[i], f.cells.filter((c: any) => !c.missing), i, f.root, panels, l.radius, l.faces.length));
  for (const p of panels) for (const q of panels) {
    const weight = spillWeight(p.point, q.point);
    if (weight) p.near.push({index:q.index, weight});
  }
  const floorGlow = { value: Array.from({length:l.faces.length},()=>new ze(0)) };
  const floor = l.a6.children.find((q: any) => q.isMesh && q.material?.color?.getHexString() === '65717b');
  if (floor) {
    // Keep existing geometry and underside. No transmission or environment pass.
    const m = floor.material;
    m.color.set(FLOOR); m.transmission = 0; m.roughness = .66; m.metalness = .05;
    m.clearcoat = .1; m.clearcoatRoughness = .4; m.envMapIntensity = 0;
    const count = l.faces.length, radius = Number(l.radius).toFixed(4);
    m.onBeforeCompile = (shader: any) => {
      shader.uniforms.glFloorGlow = floorGlow;
      shader.vertexShader = 'varying vec3 glFloorPos;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nglFloorPos=position;');
      shader.fragmentShader = `varying vec3 glFloorPos;uniform vec3 glFloorGlow[${count}];\n` + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      for(int i=0;i<${count};i++){float a=float(i)*6.2831853/float(${count});float d=max(0.,${radius}-dot(glFloorPos.xz,vec2(sin(a),cos(a))));totalEmissiveRadiance+=glFloorGlow[i]*exp(-d*d*.85)*.07;}`);
    };
    m.customProgramCacheKey = () => 'gl-interior-floor-'+count+'-'+radius;
    m.needsUpdate = true;
  }
  // Decorative finial and collar floated over the open top. Keep the frame.
  if (l.a6.userData.p5Knob) l.a6.userData.p5Knob.visible = false;
  if (l.a6.userData.s3Collar) l.a6.userData.s3Collar.visible = false;
  const s = {backs, panels, floorGlow, signature: '', tints: new Float64Array(panels.length*3).fill(NaN)}; interiors.set(l,s); return s;
}

function sync(l: any): void {
  const s = install(l); if (!s) return;
  const selected: number[][] = l.faces.map((f: any) => f.response.ids());
  const done: boolean[] = l.faces.map((f: any) => faceDone(f));
  const sig = selected.map((a,i) => a.join(',')+':'+Number(done[i])).join('|');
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
  for (let i=0; i<s.backs.length; i++) {
    const litPanels = s.backs[i]!.panels.filter(lit);
    const c=s.floorGlow.value[i]; c.setRGB(0,0,0);
    for (const p of litPanels) c.add(p.cell.tint);
    if(litPanels.length) c.multiplyScalar((done[i] ? .53 : Math.min(.42,litPanels.length*.065))/litPanels.length);
  }
  for (const back of s.backs) {
    back.panels.forEach((p, i) => {
      const nearby = p.near.filter(n => lit(s.panels[n.index]!)).map(n => ({tint: rgb(s.panels[n.index]!.cell.tint), weight:n.weight}));
      const v = panelOptics(smoke, rgb(p.cell.tint), lit(p), nearby, done[p.face]);
      for (let j = back.starts[i]!; j < back.starts[i+1]!; j++) {
        const w = back.weights[j]!;
        back.colors.setXYZ(j, v.color[0]!*w, v.color[1]!*w, v.color[2]!*w);
        back.glow.setXYZ(j, v.glow[0]!*w, v.glow[1]!*w, v.glow[2]!*w);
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
