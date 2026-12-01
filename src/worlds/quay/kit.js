// Building kit for the city dioramas: procedural textures and a geometry builder that
// merges everything per material, so a detailed district stays a handful of draw calls.
import {
  BufferGeometry, Float32BufferAttribute, Matrix4, Quaternion, Euler, Vector3, Color,
  CanvasTexture, RepeatWrapping, SRGBColorSpace, MeshStandardMaterial, Mesh, Group,
  CylinderGeometry, SphereGeometry, ConeGeometry, TorusGeometry,
} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function rng(seed) {
  let x = (seed >>> 0) || 1;
  return () => { x = (Math.imul(1664525, x) + 1013904223) >>> 0; return x / 4294967296; };
}

/* ---------- Procedural textures ---------- */

const texCache = new Map();
function canvasTex(key, size, paint) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  paint(g, size, rng([...key].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261)));
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}
const shade = (hex, f) => { const c = new Color(hex); c.multiplyScalar(f); return '#' + c.getHexString(); };
function speckle(g, s, r, n, alpha, light = false) {
  for (let i = 0; i < n; i++) {
    const v = light ? 255 : 0;
    g.fillStyle = `rgba(${v},${v},${v},${alpha * r()})`;
    const w = 1 + r() * 3;
    g.fillRect(r() * s, r() * s, w, w);
  }
}

/** Lime plaster: warm base, mottling, rain streaks and a darker damp band at the foot. */
export function plaster(color) {
  return canvasTex('plaster' + color, 256, (g, s, r) => {
    g.fillStyle = color; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {
      const x = r() * s, y = r() * s, rad = 10 + r() * 40, lighter = r() < 0.5;
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      grd.addColorStop(0, lighter ? 'rgba(255,248,230,.10)' : 'rgba(60,40,20,.08)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 14; i++) {
      const x = r() * s, len = 20 + r() * 90;
      const grd = g.createLinearGradient(0, 0, 0, len);
      grd.addColorStop(0, 'rgba(70,50,30,.10)'); grd.addColorStop(1, 'rgba(70,50,30,0)');
      g.fillStyle = grd; g.fillRect(x, 0, 1.5 + r() * 3, len);
    }
    speckle(g, s, r, 1400, 0.10); speckle(g, s, r, 700, 0.08, true);
    // a few hairline cracks
    g.strokeStyle = 'rgba(60,40,25,.18)'; g.lineWidth = 0.8;
    for (let i = 0; i < 4; i++) {
      let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 18; y += 4 + r() * 10; g.lineTo(x, y); }
      g.stroke();
    }
  });
}

/** Terracotta barrel tiles in rows; one texture repeat = 4 courses. */
export function roofTiles(color) {
  return canvasTex('roof' + color, 256, (g, s, r) => {
    g.fillStyle = shade(color, 0.55); g.fillRect(0, 0, s, s);
    const rows = 8, cols = 10, rh = s / rows, cw = s / cols;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const off = (y % 2) * cw * 0.5, cx = x * cw + off, base = shade(color, 0.82 + r() * 0.36);
        const grd = g.createLinearGradient(cx, 0, cx + cw, 0);
        grd.addColorStop(0, shade(base, 0.62)); grd.addColorStop(0.35, shade(base, 1.18));
        grd.addColorStop(0.6, base); grd.addColorStop(1, shade(base, 0.55));
        g.fillStyle = grd;
        g.beginPath();
        g.roundRect ? g.roundRect(cx + 1, y * rh + 1, cw - 2, rh + 2, [cw * 0.45, cw * 0.45, 2, 2]) : g.rect(cx + 1, y * rh + 1, cw - 2, rh + 2);
        g.fill();
        if (cx + cw > s) { g.save(); g.translate(-s, 0); g.fill(); g.restore(); }
        g.fillStyle = 'rgba(30,15,5,.35)'; g.fillRect(cx + 1, y * rh + rh - 2, cw - 2, 3);
        if (r() < 0.12) { g.fillStyle = 'rgba(80,90,50,.35)'; g.fillRect(cx + 3, y * rh + 4, cw * 0.4, rh * 0.5); }
      }
    }
    speckle(g, s, r, 900, 0.12);
  });
}

/** Rough coursed stone with mortar joints. */
export function stone(color) {
  return canvasTex('stone' + color, 256, (g, s, r) => {
    g.fillStyle = shade(color, 0.6); g.fillRect(0, 0, s, s);
    let y = 0;
    while (y < s) {
      const h = 18 + r() * 22; let x = -r() * 30;
      while (x < s) {
        const w = 26 + r() * 46, col = shade(color, 0.78 + r() * 0.4);
        g.fillStyle = col;
        g.beginPath(); g.roundRect ? g.roundRect(x + 2, y + 2, w - 3, h - 3, 5) : g.rect(x + 2, y + 2, w - 3, h - 3); g.fill();
        const grd = g.createLinearGradient(0, y, 0, y + h);
        grd.addColorStop(0, 'rgba(255,240,220,.16)'); grd.addColorStop(1, 'rgba(0,0,0,.22)');
        g.fillStyle = grd; g.fill();
        x += w;
      }
      y += h;
    }
    speckle(g, s, r, 1600, 0.14); speckle(g, s, r, 500, 0.10, true);
  });
}

/** Rounded cobbles for paving. */
export function cobbles(color) {
  return canvasTex('cobble' + color, 256, (g, s, r) => {
    g.fillStyle = shade(color, 0.45); g.fillRect(0, 0, s, s);
    const n = 12, cell = s / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const cx = (x + 0.5 + (y % 2) * 0.5) * cell + (r() - 0.5) * 4, cy = (y + 0.5) * cell + (r() - 0.5) * 4;
      const rad = cell * (0.40 + r() * 0.08), col = shade(color, 0.75 + r() * 0.45);
      for (const dx of [0, -s]) {
        const grd = g.createRadialGradient(cx + dx - rad * 0.3, cy - rad * 0.3, 1, cx + dx, cy, rad);
        grd.addColorStop(0, shade(col, 1.25)); grd.addColorStop(1, shade(col, 0.7));
        g.fillStyle = grd; g.beginPath(); g.ellipse(cx + dx, cy, rad, rad * 0.86, r(), 0, Math.PI * 2); g.fill();
      }
    }
    speckle(g, s, r, 600, 0.12);
  });
}

/** Weathered planks running along U. */
export function planks(color) {
  return canvasTex('plank' + color, 256, (g, s, r) => {
    const n = 8, h = s / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = shade(color, 0.75 + r() * 0.45); g.fillRect(0, i * h, s, h);
      g.strokeStyle = 'rgba(40,25,10,.25)'; g.lineWidth = 1;
      for (let k = 0; k < 6; k++) { const yy = i * h + r() * h; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(s * 0.3, yy + (r() - 0.5) * 6, s * 0.6, yy + (r() - 0.5) * 6, s, yy); g.stroke(); }
      g.fillStyle = 'rgba(20,10,0,.55)'; g.fillRect(0, i * h + h - 2, s, 2);
      const jx = r() * s; g.fillRect(jx, i * h, 2, h);
    }
    speckle(g, s, r, 700, 0.12);
  });
}

/** Rock face for cliffs: layered strata with cracks. */
export function rockFace(color) {
  return canvasTex('rock' + color, 256, (g, s, r) => {
    g.fillStyle = color; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 26; i++) {
      const y = r() * s, h = 4 + r() * 16;
      g.fillStyle = `rgba(${r() < 0.5 ? '255,235,210' : '40,25,15'},${0.05 + r() * 0.09})`;
      g.fillRect(0, y, s, h);
    }
    for (let i = 0; i < 60; i++) {
      const x = r() * s, y = r() * s, w = 10 + r() * 50, h = 6 + r() * 26;
      const grd = g.createLinearGradient(x, y, x, y + h);
      grd.addColorStop(0, 'rgba(255,240,215,.14)'); grd.addColorStop(1, 'rgba(30,18,10,.24)');
      g.fillStyle = grd; g.fillRect(x, y, w, h);
    }
    g.strokeStyle = 'rgba(30,18,10,.35)';
    for (let i = 0; i < 18; i++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 30; y += (r() - 0.3) * 20; g.lineTo(x, y); } g.stroke(); }
    speckle(g, s, r, 2000, 0.13); speckle(g, s, r, 600, 0.1, true);
  });
}

/* ---------- Materials ---------- */

const matCache = new Map();
/** Shared material by key; textured materials repeat once per `1/density` world units (set via UVs). */
export function mat(key, make) {
  if (!matCache.has(key)) matCache.set(key, make());
  return matCache.get(key);
}
export const M = {
  plaster: c => mat('pl' + c, () => new MeshStandardMaterial({map: plaster(c), roughness: 0.92})),
  roof: c => mat('rf' + c, () => new MeshStandardMaterial({map: roofTiles(c), roughness: 0.8})),
  stone: c => mat('st' + c, () => new MeshStandardMaterial({map: stone(c), roughness: 0.95})),
  cobble: c => mat('cb' + c, () => new MeshStandardMaterial({map: cobbles(c), roughness: 0.9})),
  wood: c => mat('wd' + c, () => new MeshStandardMaterial({map: planks(c), roughness: 0.85})),
  rock: c => mat('rk' + c, () => new MeshStandardMaterial({map: rockFace(c), roughness: 0.97, flatShading: true})),
  solid: (c, o = {}) => mat('so' + c + JSON.stringify(o), () => new MeshStandardMaterial({color: c, roughness: 0.75, ...o})),
  glow: (c, i = 1.6) => mat('gl' + c + i, () => new MeshStandardMaterial({color: c, emissive: new Color(c), emissiveIntensity: i, roughness: 0.4})),
  metal: c => mat('mt' + c, () => new MeshStandardMaterial({color: c, metalness: 0.7, roughness: 0.35})),
};
export function disposeKitCaches() {
  matCache.forEach(m => m.dispose()); matCache.clear();
  texCache.forEach(t => t.dispose()); texCache.clear();
}

/* ---------- Geometry ---------- */

/** Box whose UVs are in world units × density, so textures keep their scale on any size. */
export function uvBox(w, h, d, density = 1) {
  const x = w / 2, y = h / 2, z = d / 2, P = [], N = [], U = [];
  const face = (corners, n, uw, uh) => {
    const [a, b, c, dd] = corners;
    for (const [p, uv] of [[a, [0, 0]], [b, [uw, 0]], [c, [uw, uh]], [a, [0, 0]], [c, [uw, uh]], [dd, [0, uh]]]) {
      P.push(...p); N.push(...n); U.push(uv[0] * density, uv[1] * density);
    }
  };
  face([[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]], [0, 0, 1], w, h);
  face([[x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]], [0, 0, -1], w, h);
  face([[x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]], [1, 0, 0], d, h);
  face([[-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]], [-1, 0, 0], d, h);
  face([[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]], [0, 1, 0], w, d);
  face([[-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]], [0, -1, 0], w, d);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new Float32BufferAttribute(U, 2));
  return g;
}

/** Gable roof prism (ridge along X) with tile UVs following the slope. Origin at eave centre. */
export function gableGeo(w, h, d, density = 1, overhang = 0.08) {
  const x = w / 2 + overhang, z = d / 2 + overhang, slope = Math.hypot(z, h), P = [], U = [];
  const tri = (pts, uvs) => { pts.forEach(p => P.push(...p)); uvs.forEach(u => U.push(u[0] * density, u[1] * density)); };
  // slopes
  tri([[-x, 0, z], [x, 0, z], [x, h, 0]], [[0, 0], [2 * x, 0], [2 * x, slope]]);
  tri([[-x, 0, z], [x, h, 0], [-x, h, 0]], [[0, 0], [2 * x, slope], [0, slope]]);
  tri([[x, 0, -z], [-x, 0, -z], [-x, h, 0]], [[0, 0], [2 * x, 0], [2 * x, slope]]);
  tri([[x, 0, -z], [-x, h, 0], [x, h, 0]], [[0, 0], [2 * x, slope], [0, slope]]);
  // gable ends (use plaster-like UVs; they get the roof material, shaded darker by angle)
  tri([[x, 0, z], [x, 0, -z], [x, h, 0]], [[0, 0], [2 * z, 0], [z, h]]);
  tri([[-x, 0, -z], [-x, 0, z], [-x, h, 0]], [[0, 0], [2 * z, 0], [z, h]]);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}

/** Hip roof (four slopes). Origin at eave centre. */
export function hipGeo(w, h, d, density = 1, overhang = 0.08) {
  const x = w / 2 + overhang, z = d / 2 + overhang, r = Math.max(0, x - z), P = [], U = [];
  const tri = (pts) => { pts.forEach(p => { P.push(...p); U.push((p[0] + p[2]) * density, (p[1] * 1.6 + Math.abs(p[2]) * 0.2) * density); }); };
  const A = [-x, 0, z], B = [x, 0, z], C = [x, 0, -z], D = [-x, 0, -z], R1 = [-r, h, 0], R2 = [r, h, 0];
  tri([A, B, R2]); tri([A, R2, R1]); tri([C, D, R1]); tri([C, R1, R2]); tri([B, C, R2]); tri([D, A, R1]);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}

const _m = new Matrix4(), _q = new Quaternion(), _e = new Euler(), _s = new Vector3(), _p = new Vector3();

/**
 * Collects geometry per material and merges it into one mesh per material on build().
 * Transforms are given as position, optional Euler rotation and scale.
 */
export class Builder {
  constructor() { this.parts = new Map(); this.stack = [new Matrix4()]; }
  push(x = 0, y = 0, z = 0, ry = 0) {
    const m = new Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(1, 1, 1));
    this.stack.push(this.top().clone().multiply(m));
    return this;
  }
  pop() { this.stack.pop(); return this; }
  top() { return this.stack[this.stack.length - 1]; }
  add(geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!g.attributes.uv) g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(this.top().clone().multiply(_m));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!this.parts.has(material)) this.parts.set(material, []);
    this.parts.get(material).push(g);
    return this;
  }
  /** Textured box positioned by its centre. */
  box(material, x, y, z, w, h, d, density = 1, ry = 0) { return this.add(uvBox(w, h, d, density), material, x, y, z, 0, ry); }
  /** Box positioned by its base centre. */
  block(material, x, y, z, w, h, d, density = 1, ry = 0) { return this.box(material, x, y + h / 2, z, w, h, d, density, ry); }
  cyl(material, x, y, z, rTop, rBot, h, seg = 10, ry = 0) { return this.add(geom('cyl', rTop, rBot, h, seg), material, x, y + h / 2, z, 0, ry); }
  cone(material, x, y, z, r, h, seg = 10) { return this.add(geom('cone', r, h, seg), material, x, y + h / 2, z); }
  sphere(material, x, y, z, r, seg = 10, sy = 1) { return this.add(geom('sph', r, seg), material, x, y, z, 0, 0, 0, 1, sy, 1); }
  torus(material, x, y, z, r, t, rx = 0, ry = 0, arc = Math.PI * 2) { return this.add(geom('tor', r, t, arc), material, x, y, z, rx, ry); }
  /** Thin beam between two points. */
  beam(material, a, b, t = 0.04) {
    const A = new Vector3(...a), B = new Vector3(...b), len = A.distanceTo(B), mid = A.clone().add(B).multiplyScalar(0.5);
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), B.sub(A).normalize());
    const g = uvBox(t, len, t, 1);
    _m.compose(mid, q, _s.set(1, 1, 1));
    g.applyMatrix4(this.top().clone().multiply(_m));
    if (!this.parts.has(material)) this.parts.set(material, []);
    this.parts.get(material).push(g);
    return this;
  }
  build(parent, {shadows = true} = {}) {
    const group = parent || new Group();
    for (const [material, list] of this.parts) {
      const merged = mergeGeometries(list, false);
      list.forEach(g => g.dispose());
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new Mesh(merged, material);
      const transparent = material.transparent || material.emissiveIntensity > 0.5;
      mesh.castShadow = shadows && !transparent;
      mesh.receiveShadow = shadows;
      group.add(mesh);
    }
    this.parts.clear();
    return group;
  }
}

const geoCache = new Map();
function geom(kind, ...a) {
  const key = kind + a.join(',');
  if (!geoCache.has(key)) {
    geoCache.set(key,
      kind === 'cyl' ? new CylinderGeometry(a[0], a[1], a[2], a[3]) :
      kind === 'cone' ? new ConeGeometry(a[0], a[1], a[2]) :
      kind === 'sph' ? new SphereGeometry(a[0], a[1], Math.max(4, Math.round(a[1] * 0.7))) :
      new TorusGeometry(a[0], a[1], 6, 18, a[2]));
  }
  return geoCache.get(key);
}
