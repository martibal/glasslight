// The Quay: a terraced harbour village climbing a cliff, with three restorable buildings.
// Everything is procedural (no external assets) and merged per material for mobile GPUs.
import {
  Group, Mesh, Sprite, SpriteMaterial, CanvasTexture, SRGBColorSpace, AdditiveBlending,
  IcosahedronGeometry, MeshStandardMaterial, Vector3, PointLight, CylinderGeometry, PlaneGeometry, MeshBasicMaterial, DoubleSide,
} from 'three';
import {Builder, M, rng, gableGeo, hipGeo, uvBox} from './kit.js';

/* ---------- palette (warm Mediterranean dusk) ---------- */
const WALLS = ['#e9dcc3', '#e6c79f', '#d9a27a', '#efe6d4', '#d58c64', '#e2b984', '#f1e2c6', '#c9876a'];
const ROOFS = ['#b5603f', '#a5523a', '#c06e45', '#9c4b35'];
const SHUTTERS = ['#3f6f73', '#4d7f6b', '#2f5f7f', '#7a4e3a', '#5f7f8f'];
const TRIM = '#efe3cc', STONE = '#cbb898', DARKSTONE = '#8d7c66', ROCK = '#958473', WOOD = '#8a6142', DARKWOOD = '#4a3426';
const FH = 0.38; // floor height

let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.18, 'rgba(255,255,255,.8)'); grd.addColorStop(0.5, 'rgba(255,255,255,.18)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  glowTex = new CanvasTexture(c); glowTex.colorSpace = SRGBColorSpace;
  return glowTex;
}
export function glow(parent, x, y, z, size, color = '#ffc47a', opacity = 0.7) {
  const s = new Sprite(new SpriteMaterial({map: glowTexture(), color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false}));
  s.position.set(x, y, z); s.scale.set(size, size, 1); parent.add(s);
  return s;
}

/* ---------- small pieces ---------- */

function windowAt(b, x, y, z, w, h, {side = false, lit = false, shutter = '#3f6f73', closed = false, boarded = false, arch = false, tint = null}) {
  // Faces +z (front) or +x (side). Frame, glass, shutters, sill.
  const d = 0.03, put = (m, ox, oy, oz, ww, hh, dd) => side ? b.box(m, x + oz, y + oy, z - ox, dd, hh, ww) : b.box(m, x + ox, y + oy, z + oz, ww, hh, dd);
  put(M.solid(TRIM), 0, 0, 0.005, w + 0.07, h + 0.07, d);
  const glass = boarded ? M.wood('#6b5340') : tint ? M.glow(tint, 1.2) : lit ? M.glow('#ffc070', 2.3) : M.solid('#23313a', {roughness: 0.35, metalness: 0.2});
  put(glass, 0, 0, 0.022, w, h, d);
  if (boarded) { put(M.wood('#5a4434'), 0, h * 0.15, 0.04, w + 0.1, 0.05, 0.02); put(M.wood('#5a4434'), 0, -h * 0.2, 0.04, w + 0.1, 0.05, 0.02); }
  else if (!lit || closed) {
    if (closed) put(M.solid(shutter), 0, 0, 0.04, w, h, 0.02);
  } else {
    put(M.solid('#6d5a48'), 0, 0, 0.04, 0.018, h, 0.02);
    put(M.solid('#6d5a48'), 0, h * 0.1, 0.04, w, 0.018, 0.02);
  }
  if (!closed && !boarded) { put(M.solid(shutter), -w / 2 - 0.06, 0, 0.03, 0.08, h + 0.02, 0.02); put(M.solid(shutter), w / 2 + 0.06, 0, 0.03, 0.08, h + 0.02, 0.02); }
  if (arch) put(M.solid(TRIM), 0, h / 2 + 0.05, 0.01, w + 0.1, 0.06, 0.04);
  put(M.solid(TRIM), 0, -h / 2 - 0.04, 0.035, w + 0.12, 0.035, 0.07);
}

function door(b, x, y, z, w, h, {side = false, open = false, color = DARKWOOD}) {
  const put = (m, ox, oy, oz, ww, hh, dd) => side ? b.box(m, x + oz, y + oy, z - ox, dd, hh, ww) : b.box(m, x + ox, y + oy, z + oz, ww, hh, dd);
  put(M.stone(STONE), 0, h / 2 + 0.02, 0.01, w + 0.1, h + 0.08, 0.04, 6);
  put(open ? M.glow('#ffb35c', 1.3) : M.wood(color), 0, h / 2, 0.03, w, h, 0.03, 3);
  put(M.solid('#2b2018'), 0, 0.015, 0.06, w + 0.14, 0.03, 0.08);
}

function railing(b, x0, x1, y, z, {side = false, color = '#3a3632', posts = 0.09} = {}) {
  const len = Math.abs(x1 - x0), n = Math.max(2, Math.round(len / posts));
  const m = M.solid(color, {metalness: 0.4, roughness: 0.5});
  for (let i = 0; i <= n; i++) {
    const t = x0 + (x1 - x0) * i / n;
    side ? b.box(m, x0 === x1 ? x0 : z, y + 0.08, t, 0.012, 0.16, 0.012) : b.box(m, t, y + 0.08, z, 0.012, 0.16, 0.012);
  }
  side ? b.box(m, z, y + 0.165, (x0 + x1) / 2, 0.02, 0.02, len) : b.box(m, (x0 + x1) / 2, y + 0.165, z, len, 0.02, 0.02);
}

function pot(b, x, y, z, flower = '#d4407a') {
  b.cyl(M.solid('#b0603f'), x, y, z, 0.035, 0.025, 0.05, 7);
  b.sphere(M.solid('#4f7a3a'), x, y + 0.07, z, 0.04, 6);
  b.sphere(M.solid(flower), x + 0.01, y + 0.09, z + 0.01, 0.025, 5);
}

/** Bougainvillea: a clump of magenta and leaf spheres hugging a wall. */
function bougainvillea(b, r, x, y, z, size = 1) {
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2, rad = 0.08 * size * r();
    b.sphere(M.solid(r() < 0.6 ? (r() < 0.5 ? '#c63d82' : '#e0569a') : '#4f7a3a'), x + Math.cos(a) * rad * 1.6, y + (r() - 0.3) * 0.18 * size, z + Math.sin(a) * rad * 0.4, (0.05 + r() * 0.04) * size, 6);
  }
}

function palm(b, r, x, y, z, s = 1) {
  let px = x, py = y, pz = z; const lean = (r() - 0.5) * 0.12, leanZ = (r() - 0.5) * 0.12;
  for (let i = 0; i < 7; i++) {
    b.cyl(M.solid(i % 2 ? '#8a6a4a' : '#7a5c40'), px, py, pz, 0.035 * s, 0.045 * s, 0.13 * s, 6);
    px += lean * s * 0.6; pz += leanZ * s * 0.6; py += 0.125 * s;
  }
  const leaf = M.solid('#4c7a3c'), leaf2 = M.solid('#3d6833');
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + r() * 0.3, len = (0.42 + r() * 0.12) * s;
    for (let k = 0; k < 3; k++) {
      const t0 = k / 3, t1 = (k + 1) / 3, droop = (t) => -t * t * 0.32 * s;
      b.beam(i % 2 ? leaf : leaf2, [px + Math.cos(a) * len * t0, py + droop(t0) + 0.05 * s * (1 - t0), pz + Math.sin(a) * len * t0], [px + Math.cos(a) * len * t1, py + droop(t1) + 0.05 * s * (1 - t1), pz + Math.sin(a) * len * t1], 0.06 * s * (1.1 - t0 * 0.6));
    }
  }
  b.sphere(M.solid('#6b4f2f'), px, py - 0.02, pz, 0.05 * s, 6);
}

function cypress(b, x, y, z, s = 1) {
  b.cyl(M.solid('#5a4632'), x, y, z, 0.025 * s, 0.03 * s, 0.1 * s, 5);
  b.sphere(M.solid('#2f4f33'), x, y + 0.38 * s, z, 0.13 * s, 8, 2.7);
  b.sphere(M.solid('#3a5c3a'), x + 0.02 * s, y + 0.5 * s, z + 0.03 * s, 0.09 * s, 7, 2.4);
}

function bush(b, r, x, y, z, s = 1, flowers = false) {
  for (let i = 0; i < 4; i++) b.sphere(M.solid(['#4b6e3a', '#5a7f42', '#3f5f34'][i % 3]), x + (r() - 0.5) * 0.14 * s, y + 0.05 * s + r() * 0.05 * s, z + (r() - 0.5) * 0.14 * s, (0.07 + r() * 0.05) * s, 7);
  if (flowers) for (let i = 0; i < 5; i++) b.sphere(M.solid(r() < 0.5 ? '#e8d26a' : '#f3f0e6'), x + (r() - 0.5) * 0.18 * s, y + 0.1 * s + r() * 0.06 * s, z + (r() - 0.5) * 0.18 * s, 0.02 * s, 4);
}

const boulderGeos = [];
function boulderGeo(i) {
  if (!boulderGeos[i]) {
    const g = new IcosahedronGeometry(1, 1), p = g.attributes.position, r = rng(77 + i * 13);
    const seen = new Map();
    for (let k = 0; k < p.count; k++) {
      const key = `${p.getX(k).toFixed(3)},${p.getY(k).toFixed(3)},${p.getZ(k).toFixed(3)}`;
      if (!seen.has(key)) seen.set(key, 0.78 + r() * 0.4);
      const f = seen.get(key);
      p.setXYZ(k, p.getX(k) * f, p.getY(k) * f * 0.8, p.getZ(k) * f);
    }
    g.computeVertexNormals();
    boulderGeos[i] = g;
  }
  return boulderGeos[i];
}
function boulder(b, r, x, y, z, sx, sy, sz) {
  b.add(boulderGeo(Math.floor(r() * 6)), M.rock(ROCK), x, y, z, r() * 0.4, r() * 6, r() * 0.3, sx, sy, sz);
}

/* ---------- houses ---------- */

/**
 * A village house. Detail goes on the faces the camera sees (+z front, +x side).
 * o: {x,y,z,w,d,floors,wall,roof:'gable'|'hip'|'flat',roofColor,shutter,balcony,flowers,litChance,seed,chimney}
 */
export function house(b, o) {
  const r = rng(o.seed || 1), w = o.w, d = o.d, H = o.floors * FH + 0.08;
  b.push(o.x, o.y, o.z, o.ry || 0);
  b.block(M.stone(DARKSTONE), 0, 0, 0, w + 0.06, 0.08, d + 0.06, 5);
  b.block(M.plaster(o.wall), 0, 0.08, 0, w, H - 0.08, d, 1.3);
  // corner quoins and a cornice band
  b.block(M.solid(TRIM), 0, H - 0.04, 0, w + 0.05, 0.05, d + 0.05);
  for (const sx of [-1, 1]) b.block(M.solid(TRIM, {roughness: 0.9}), sx * (w / 2 - 0.015), 0.08, d / 2 - 0.015, 0.04, H - 0.12, 0.04);
  b.block(M.solid(TRIM, {roughness: 0.9}), w / 2 - 0.015, 0.08, -d / 2 + 0.015, 0.04, H - 0.12, 0.04);
  const lit = () => r() < (o.litChance ?? 0.5);
  const nx = Math.max(1, Math.floor((w - 0.1) / 0.34)), nz = Math.max(1, Math.floor((d - 0.1) / 0.34));
  for (let f = 0; f < o.floors; f++) {
    const y = 0.08 + f * FH + FH * 0.55;
    for (let i = 0; i < nx; i++) {
      const x = -w / 2 + (i + 0.5) * w / nx;
      if (f === 0 && i === (o.doorAt ?? Math.floor(nx / 2))) { door(b, x, 0.08, d / 2, 0.15, 0.27, {open: !o.abandoned && lit() && o.litChance > 0.4, color: o.abandoned ? '#6b5a4a' : DARKWOOD}); if (o.abandoned) { b.box(M.wood('#5a4434'), x, 0.2, d / 2 + 0.06, 0.2, 0.04, 0.02); b.box(M.wood('#5a4434'), x, 0.28, d / 2 + 0.06, 0.2, 0.04, 0.02); } continue; }
      windowAt(b, x, y, d / 2, 0.13, f === 0 ? 0.18 : 0.2, {lit: !o.abandoned && lit(), shutter: o.shutter, closed: o.abandoned ? (i + f) % 2 === 0 : !o.open && r() < 0.18, boarded: o.abandoned && (i + f) % 2 === 1, arch: f === o.floors - 1 && o.archTop});
    }
    for (let i = 0; i < nz; i++) {
      const z = d / 2 - (i + 0.5) * d / nz;
      windowAt(b, w / 2, y, z, 0.13, 0.2, {side: true, lit: !o.abandoned && lit(), shutter: o.shutter, closed: o.abandoned || r() < 0.2});
    }
  }
  if (o.balcony && o.floors > 1) {
    const y = 0.08 + FH * (o.floors - 1);
    b.block(M.stone(STONE), 0, y - 0.03, d / 2 + 0.09, w * 0.6, 0.035, 0.2, 5);
    railing(b, -w * 0.3, w * 0.3, y, d / 2 + 0.18);
    pot(b, -w * 0.22, y + 0.005, d / 2 + 0.13); pot(b, w * 0.2, y + 0.005, d / 2 + 0.13, '#e8553f');
  }
  if (o.flowers) bougainvillea(b, r, -w / 2 + 0.12, 0.5 + r() * 0.3, d / 2 + 0.04, 1.1);
  if (o.awning) {
    const aw = M.solid(o.awning, {roughness: 0.9});
    b.add(uvBox(w * 0.7, 0.02, 0.26), aw, 0, 0.42, d / 2 + 0.12, 0.35, 0, 0);
    for (let i = 0; i < 7; i++) b.box(M.solid(i % 2 ? '#f2eadb' : o.awning), -w * 0.35 + (i + 0.5) * w * 0.1, 0.37, d / 2 + 0.245, w * 0.1, 0.05, 0.01);
  }
  // roof
  const roofMat = M.roof(o.roofColor || ROOFS[0]);
  if (o.roof === 'flat') {
    b.block(M.plaster(o.wall), 0, H, 0, w, 0.07, d, 1.3);
    b.block(M.solid(TRIM), 0, H + 0.07, d / 2 - 0.02, w, 0.025, 0.05);
    b.block(M.solid(TRIM), w / 2 - 0.02, H + 0.07, 0, 0.05, 0.025, d);
    if (o.pergola) {
      for (const [px, pz] of [[-w / 2 + 0.08, d / 2 - 0.08], [w / 2 - 0.08, d / 2 - 0.08], [w / 2 - 0.08, -d / 2 + 0.1]]) b.block(M.wood(WOOD), px, H, pz, 0.03, 0.3, 0.03);
      for (let i = 0; i < 6; i++) b.block(M.wood(WOOD), -w / 2 + 0.08 + i * (w - 0.16) / 5, H + 0.3, 0, 0.025, 0.025, d - 0.1);
      bougainvillea(b, r, w / 2 - 0.1, H + 0.3, d / 2 - 0.1, 0.9);
    }
  } else if (o.roof === 'hip') {
    b.add(hipGeo(w, Math.min(w, d) * 0.32, d, 3.2), roofMat, 0, H, 0);
  } else {
    b.add(gableGeo(w, d * 0.36, d, 3.2), roofMat, 0, H, 0);
    b.box(M.solid(shade2(o.roofColor || ROOFS[0])), 0, H + d * 0.36 + 0.015, 0, w + 0.16, 0.035, 0.05);
  }
  if (o.chimney) { b.block(M.plaster(o.wall), w * 0.25, H, -d * 0.15, 0.1, 0.32, 0.1, 1.3); b.block(M.roof(o.roofColor || ROOFS[0]), w * 0.25, H + 0.32, -d * 0.15, 0.14, 0.03, 0.14, 3); }
  b.pop();
}
const shade2 = c => c === '#b5603f' ? '#8f4630' : c === '#a5523a' ? '#7f3d2a' : c === '#c06e45' ? '#97532f' : '#7a3726';

/** Lamp post on the quay; returns the world-local position of the lamp head. */
function lampPost(b, parent, x, y, z, lit) {
  const m = M.solid('#2f2a26', {metalness: 0.5, roughness: 0.45});
  b.cyl(M.stone(STONE), x, y, z, 0.06, 0.08, 0.08, 8);
  b.cyl(m, x, y + 0.08, z, 0.018, 0.026, 0.55, 8);
  b.torus(m, x, y + 0.5, z, 0.04, 0.008, Math.PI / 2);
  b.cyl(m, x, y + 0.63, z, 0.06, 0.035, 0.03, 6);
  b.cyl(lit ? M.glow('#ffd28c', 2.4) : M.solid('#34505a', {roughness: 0.3, metalness: 0.3}), x, y + 0.66, z, 0.045, 0.04, 0.11, 6);
  b.cone(m, x, y + 0.77, z, 0.07, 0.07, 6);
  b.sphere(m, x, y + 0.86, z, 0.015, 5);
  if (lit) {
    glow(parent, x, y + 0.71, z, 0.75, '#ffbf6e', 0.75);
    const pool = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({map: glowTexture(), color: '#ffb35a', transparent: true, opacity: 0.32, blending: AdditiveBlending, depthWrite: false}));
    pool.rotation.x = -Math.PI / 2; pool.position.set(x, y + 0.012, z); pool.scale.setScalar(1.2); parent.add(pool);
  }
  return new Vector3(x, y + 0.9, z);
}

function boat(b, x, y, z, ry, hull, cabin = false) {
  b.push(x, y, z, ry);
  const h = M.wood(hull);
  b.add(uvBox(0.26, 0.11, 0.62, 6), h, 0, 0.03, 0);
  b.add(uvBox(0.18, 0.11, 0.2, 6), h, 0, 0.03, 0.38, 0, Math.PI / 4, 0, 1, 1, 0.9);
  b.add(uvBox(0.18, 0.1, 0.16, 6), h, 0, 0.03, -0.37, 0, Math.PI / 4, 0, 1, 1, 0.8);
  b.box(M.solid('#f0e8d8'), 0, 0.075, 0, 0.27, 0.02, 0.64);
  b.box(M.wood('#a07a52'), 0, 0.06, 0, 0.22, 0.02, 0.56, 8);
  for (const zz of [-0.15, 0.12]) b.box(M.wood('#7a5a3c'), 0, 0.08, zz, 0.22, 0.02, 0.05);
  if (cabin) { b.block(M.solid('#efe7d8'), 0, 0.07, -0.08, 0.17, 0.12, 0.18); b.block(M.solid('#3f6f73'), 0, 0.19, -0.08, 0.2, 0.02, 0.21); b.beam(M.wood(WOOD), [0, 0.2, 0.1], [0, 0.6, 0.1], 0.015); }
  b.pop();
}

/* ---------- restorable buildings ---------- */

/** The Old Glassworks, four tiers. Built into its own group so it can be swapped. */
export function glassworks(tier, seed = 3) {
  const b = new Builder(), r = rng(seed), g = new Group(), anim = {smoke: [], glows: []};
  const w = 1.5, d = 1.0, H = 0.95;
  const wall = tier === 1 ? '#bfae96' : '#e3c9a3';
  b.block(M.stone(DARKSTONE), 0, 0, 0, w + 0.08, 0.1, d + 0.08, 5);
  b.block(M.stone(tier === 1 ? '#a59378' : STONE), 0, 0.1, 0, w, 0.32, d, 4);
  b.block(M.plaster(wall), 0, 0.42, 0, w, H - 0.42, d, 1.3);
  b.block(M.solid(TRIM), 0, H - 0.05, 0, w + 0.06, 0.06, d + 0.06);
  // big arched workshop windows
  for (let i = 0; i < 3; i++) {
    const x = -w / 2 + (i + 0.5) * w / 3;
    const tint = tier >= 3 ? ['#5fc6d6', '#e6a548', '#9fd46a'][i] : null;
    windowAt(b, x, 0.62, d / 2, 0.24, 0.3, {lit: tier >= 2, boarded: tier === 1, tint, arch: true, shutter: '#3f5f5f'});
  }
  windowAt(b, w / 2, 0.62, 0.2, 0.2, 0.28, {side: true, lit: tier >= 2, boarded: tier === 1, tint: tier >= 3 ? '#6fd0e0' : null});
  door(b, w / 2 + 0.0, 0.1, -0.22, 0.24, 0.36, {side: true, open: tier >= 2});
  // roof: broken at tier 1 (missing tiles, exposed rafters)
  const rf = M.roof(tier === 1 ? '#8c5a45' : '#b5603f');
  if (tier === 1) {
    b.add(gableGeo(w * 0.55, d * 0.4, d, 3.2), rf, -w * 0.22, H, 0);
    for (let i = 0; i < 5; i++) b.beam(M.wood('#5a4434'), [w * 0.05 + i * 0.13, H, d / 2 + 0.04], [w * 0.05 + i * 0.13, H + d * 0.4, 0], 0.03);
    b.beam(M.wood('#5a4434'), [w * 0.02, H + d * 0.4, 0], [w / 2 + 0.05, H + d * 0.4, 0], 0.04);
    for (let i = 0; i < 6; i++) b.block(M.wood(['#6b5340', '#7a5f45'][i % 2]), -w / 2 - 0.15 + r() * 0.3, 0.1, d / 2 + 0.12 + r() * 0.25, 0.08 + r() * 0.1, 0.05 + r() * 0.08, 0.08 + r() * 0.08, 6, r());
  } else {
    b.add(gableGeo(w, d * 0.4, d, 3.2), rf, 0, H, 0);
    b.box(M.solid('#8f4630'), 0, H + d * 0.4 + 0.015, 0, w + 0.16, 0.035, 0.05);
  }
  // furnace chimney (cold at tier 1)
  const cx = -w * 0.32, cz = -d * 0.18;
  b.block(M.stone(tier >= 4 ? '#c9b490' : STONE), cx, H - 0.1, cz, 0.18, tier >= 4 ? 0.95 : 0.65, 0.18, 4);
  b.block(M.solid(TRIM), cx, H + (tier >= 4 ? 0.85 : 0.55), cz, 0.24, 0.04, 0.24);
  if (tier >= 2) anim.smoke.push(new Vector3(cx, H + (tier >= 4 ? 0.95 : 0.65), cz));
  // sign board
  if (tier >= 2) { b.box(M.wood('#6b4a2e'), 0, H - 0.17, d / 2 + 0.05, 0.62, 0.12, 0.03, 4); b.box(M.solid(tier >= 4 ? '#e6c46a' : '#e9dcbf', tier >= 4 ? {metalness: 0.6, roughness: 0.3} : {}), 0, H - 0.17, d / 2 + 0.067, 0.5, 0.05, 0.01); }
  // tier 3: kiln annex with a glowing mouth, workbench and finished glass
  if (tier >= 3) {
    b.cyl(M.stone('#a8846a'), w / 2 + 0.32, 0.1, 0.25, 0.2, 0.24, 0.32, 12);
    b.sphere(M.stone('#a8846a'), w / 2 + 0.32, 0.42, 0.25, 0.2, 12, 0.8);
    b.box(M.glow('#ff8a3a', 2.6), w / 2 + 0.32, 0.25, 0.47, 0.12, 0.1, 0.04);
    anim.glows.push(glow(g, w / 2 + 0.32, 0.26, 0.52, 0.55, '#ff8a3a', 0.8));
    b.block(M.wood(WOOD), 0.1, 0.1, d / 2 + 0.3, 0.5, 0.2, 0.16, 5);
    for (let i = 0; i < 5; i++) b.cyl(M.glow(['#5fc6d6', '#e6a548', '#9fd46a', '#d77fd0', '#7fb2ff'][i], 0.9), -0.1 + i * 0.1, 0.3, d / 2 + 0.3, 0.018, 0.03, 0.09, 6);
  }
  // tier 4: a glass cupola and a crystal spire, the landmark of the Quay
  if (tier >= 4) {
    b.cyl(M.solid(TRIM), w * 0.18, H + d * 0.4 - 0.02, 0, 0.2, 0.22, 0.06, 12);
    b.cyl(M.glow('#9fe6f0', 1.1), w * 0.18, H + d * 0.4 + 0.04, 0, 0.17, 0.19, 0.2, 12);
    b.sphere(M.glow('#c9f4ff', 1.3), w * 0.18, H + d * 0.4 + 0.24, 0, 0.17, 12, 0.7);
    b.cone(M.metal('#d8b25a'), w * 0.18, H + d * 0.4 + 0.33, 0, 0.03, 0.28, 6);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.beam(M.metal('#d8b25a'), [w * 0.18 + Math.cos(a) * 0.18, H + d * 0.4 + 0.04, Math.sin(a) * 0.18], [w * 0.18 + Math.cos(a) * 0.17, H + d * 0.4 + 0.3, Math.sin(a) * 0.17], 0.012); }
    anim.glows.push(glow(g, w * 0.18, H + d * 0.4 + 0.2, 0, 1.4, '#9fe6f0', 0.55));
    b.box(M.metal('#d8b25a'), 0, H - 0.02, d / 2 + 0.035, w + 0.04, 0.03, 0.01);
  }
  b.build(g);
  if (tier >= 2) { const l = new PointLight('#ffb366', tier >= 3 ? 2.2 : 1.2, 2.2, 2); l.position.set(0, 0.6, d / 2 + 0.4); g.add(l); }
  g.userData.anim = anim;
  g.userData.anchor = new Vector3(0, H + 0.75, 0);
  return g;
}

/** The Lantern Inn, four tiers, with a terrace on the quay in front. */
export function inn(tier, seed = 5) {
  const b = new Builder(), r = rng(seed), g = new Group(), anim = {lights: [], glows: []};
  const w = 1.15, d = 0.85, floors = tier >= 4 ? 3 : 2, H = floors * FH + 0.08;
  const wall = tier === 1 ? '#c7b49b' : '#e6b17f';
  house(b, {x: 0, y: 0, z: 0, w, d, floors, wall, roof: tier >= 4 ? 'flat' : 'gable', roofColor: tier === 1 ? '#8c5a45' : '#a5523a', shutter: tier === 1 ? '#6f7f78' : '#2f5f7f', litChance: tier === 1 ? 0 : 0.85, seed, balcony: tier >= 3, open: tier >= 2, pergola: tier >= 4, doorAt: 1, abandoned: tier === 1, chimney: true});
  if (tier === 1) {
    // weeds and a fallen sign
    for (let i = 0; i < 4; i++) bush(b, r, -w / 2 + 0.1 + i * 0.3, 0, d / 2 + 0.1, 0.45);
    b.box(M.wood('#5a4434'), 0.35, 0.03, d / 2 + 0.25, 0.34, 0.03, 0.12, 4, 0.3);
  }
  if (tier >= 2) {
    // terrace tables in front
    const tables = tier >= 3 ? [[-0.4, 0.75], [0.05, 0.85], [0.45, 0.72], [-0.15, 1.15]] : [[-0.25, 0.75], [0.3, 0.8]];
    for (const [tx, tz] of tables) {
      b.cyl(M.solid('#3a3330', {metalness: 0.4}), tx, 0, tz, 0.012, 0.03, 0.17, 6);
      b.cyl(M.solid('#efe7d8'), tx, 0.17, tz, 0.09, 0.09, 0.015, 10);
      for (const a of [0.4, 2.2, 4.0]) { b.block(M.wood('#7a5537'), tx + Math.cos(a) * 0.14, 0, tz + Math.sin(a) * 0.14, 0.06, 0.1, 0.06, 6); }
      if (tier >= 3) b.cyl(M.glow('#ffcf80', 2), tx, 0.185, tz, 0.012, 0.014, 0.03, 6);
    }
    b.box(M.wood('#6b4a2e'), w / 2 - 0.25, H - 0.2, d / 2 + 0.06, 0.38, 0.11, 0.03, 4);
    b.box(M.solid(tier >= 4 ? '#e6c46a' : '#f0e2c0', tier >= 4 ? {metalness: 0.6, roughness: 0.3} : {}), w / 2 - 0.25, H - 0.2, d / 2 + 0.077, 0.3, 0.045, 0.01);
  }
  if (tier >= 3) {
    // striped awning and string lights over the terrace
    const aw = '#b5483c';
    b.add(uvBox(w * 0.9, 0.02, 0.32), M.solid(aw), 0, 0.5, d / 2 + 0.15, 0.4, 0, 0);
    for (let i = 0; i < 9; i++) b.box(M.solid(i % 2 ? '#f2eadb' : aw), -w * 0.45 + (i + 0.5) * w * 0.1, 0.43, d / 2 + 0.305, w * 0.1, 0.06, 0.01);
    const poles = [[-0.65, 1.3], [0.7, 1.25]];
    for (const [px, pz] of poles) b.cyl(M.wood(WOOD), px, 0, pz, 0.015, 0.02, 0.62, 6);
    const strands = [[[-w / 2, H - 0.1, d / 2], [-0.65, 0.62, 1.3]], [[w / 2, H - 0.1, d / 2], [0.7, 0.62, 1.25]], [[-0.65, 0.62, 1.3], [0.7, 0.62, 1.25]]];
    for (const [a, c] of strands) {
      for (let k = 0; k <= 8; k++) {
        const t = k / 8, sag = Math.sin(t * Math.PI) * 0.1;
        const p = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag, a[2] + (c[2] - a[2]) * t];
        b.sphere(M.glow(['#ffd27a', '#ffb560', '#fff0b0'][k % 3], 2.4), p[0], p[1], p[2], 0.016, 5);
        if (k % 4 === 0) anim.lights.push(glow(g, p[0], p[1], p[2], 0.22, '#ffcf80', 0.6));
      }
    }
    for (const [px, pz] of [[-0.62, 0.6], [0.62, 0.62]]) { b.cyl(M.solid('#b0603f'), px, 0, pz, 0.06, 0.05, 0.12, 8); bush(b, r, px, 0.1, pz, 0.8, true); }
  }
  b.build(g);
  if (tier >= 2) { const l = new PointLight('#ffb870', tier >= 3 ? 2.6 : 1.4, 2.4, 2); l.position.set(0, 0.55, d / 2 + 0.55); g.add(l); }
  g.userData.anim = anim;
  g.userData.anchor = new Vector3(0, H + 0.6, 0);
  return g;
}

/** The Harbour Bell Tower, four tiers. */
export function bellTower(tier, seed = 9) {
  const b = new Builder(), g = new Group(), anim = {bell: null, glows: []};
  const s = 0.5, shaft = tier === 1 ? 0.9 : 1.35, wall = '#e8d8bc';
  b.block(M.stone(STONE), 0, 0, 0, s + 0.12, 0.18, s + 0.12, 4);
  b.block(M.plaster(tier === 1 ? '#c8b89c' : wall), 0, 0.18, 0, s, shaft, s, 1.3);
  for (let f = 0; f < 3; f++) b.block(M.solid(TRIM), 0, 0.18 + (f + 1) * shaft / 3 - 0.02, 0, s + 0.04, 0.04, s + 0.04);
  windowAt(b, 0, 0.18 + shaft * 0.35, s / 2, 0.08, 0.16, {lit: tier >= 2, arch: true, shutter: '#3f6f73'});
  windowAt(b, s / 2, 0.18 + shaft * 0.35, 0, 0.08, 0.16, {side: true, lit: tier >= 2, arch: true});
  if (tier === 1) {
    // broken crown: jagged stones
    for (let i = 0; i < 5; i++) b.block(M.stone('#a59378'), -s / 2 + 0.06 + i * 0.1, 0.18 + shaft, s / 2 - 0.05, 0.09, 0.06 + (i % 3) * 0.06, 0.1, 4);
    b.block(M.stone('#a59378'), s / 2 - 0.05, 0.18 + shaft, 0, 0.1, 0.12, s - 0.1, 4);
  } else {
    const y = 0.18 + shaft;
    // belfry with four arches (posts at corners)
    b.block(M.solid(TRIM), 0, y, 0, s + 0.06, 0.05, s + 0.06);
    for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.block(M.plaster(wall), px * (s / 2 - 0.05), y + 0.05, pz * (s / 2 - 0.05), 0.1, 0.36, 0.1, 1.3);
    b.block(M.solid(TRIM), 0, y + 0.41, 0, s + 0.08, 0.06, s + 0.08);
    // bell
    const bellMat = tier >= 4 ? M.metal('#e0b44c') : M.metal('#a07338');
    b.cyl(bellMat, 0, y + 0.13, 0, 0.05, 0.12, 0.2, 12);
    b.sphere(bellMat, 0, y + 0.33, 0, 0.05, 8);
    if (tier >= 3) {
      // clock faces
      for (const side of [0, 1]) {
        const cx = side ? s / 2 + 0.012 : 0, cz = side ? 0 : s / 2 + 0.012;
        b.add(new CylinderGeometry(0.12, 0.12, 0.02, 20), M.glow('#f6ecd0', 0.9), cx, 0.18 + shaft * 0.75, cz, side ? 0 : Math.PI / 2, 0, side ? Math.PI / 2 : 0);
        b.add(new CylinderGeometry(0.135, 0.135, 0.015, 20), M.metal('#6b5a3a'), side ? cx - 0.004 : cx, 0.18 + shaft * 0.75, side ? cz : cz - 0.004, side ? 0 : Math.PI / 2, 0, side ? Math.PI / 2 : 0);
        b.box(M.solid('#2a2420'), side ? cx + 0.012 : cx, 0.18 + shaft * 0.75 + 0.04, side ? cz : cz + 0.012, side ? 0.005 : 0.012, 0.08, side ? 0.012 : 0.005);
        b.box(M.solid('#2a2420'), side ? cx + 0.012 : cx + 0.025, 0.18 + shaft * 0.75, side ? cz + 0.025 : cz + 0.012, side ? 0.005 : 0.06, 0.012, side ? 0.06 : 0.005);
      }
    }
    // roof: tiled pyramid, or gilded dome and spire at tier 4
    if (tier >= 4) {
      b.sphere(M.metal('#e0b44c'), 0, y + 0.47, 0, 0.27, 14, 0.9);
      b.cone(M.metal('#e0b44c'), 0, y + 0.66, 0, 0.04, 0.42, 6);
      b.sphere(M.glow('#fff1b8', 2.5), 0, y + 1.1, 0, 0.04, 8);
      anim.glows.push(glow(g, 0, y + 0.3, 0, 1.6, '#ffd27a', 0.5));
    } else {
      b.add(new CylinderGeometry(0.0, (s + 0.12) * 0.72, 0.42, 4, 1), M.roof('#a5523a'), 0, y + 0.47 + 0.21, 0, 0, Math.PI / 4, 0);
    }
    if (tier >= 2) anim.glows.push(glow(g, 0, y + 0.18, 0, 0.7, '#ffc47a', 0.45));
  }
  b.build(g);
  g.userData.anim = anim;
  g.userData.anchor = new Vector3(0, 0.18 + shaft + (tier === 1 ? 0.5 : 1.1), 0);
  return g;
}

export const BUILDING_SPOTS = {
  glassworks: {x: -2.55, y: 0.25, z: -0.15, ry: 0, make: glassworks},
  inn: {x: 1.25, y: 0.25, z: -0.05, ry: 0, make: inn},
  belltower: {x: 2.65, y: 1.95, z: -2.75, ry: 0, make: bellTower},
};

/* ---------- the district ---------- */

/**
 * Builds The Quay. Returns {group, lamps:[{pos}], buildings:{id:{group,spot}}, life:{boats,gulls}}.
 * done: array of 6 booleans (lanterns lit); tiers: {glassworks,inn,belltower}.
 */
export function buildQuay(done, tiers) {
  const root = new Group(), b = new Builder(), r = rng(4242);
  const litFrac = done.filter(Boolean).length / Math.max(1, done.length), litChance = 0.18 + litFrac * 0.62;
  const Q = 0.25, T1 = 1.1, T2 = 1.95, T3 = 2.7;

  /* cliff mass: terraces cut into rock */
  b.block(M.rock(ROCK), -0.2, -0.4, -1.75, 9.0, Q + 0.4, 2.9, 1.2);
  b.block(M.rock('#8f7f6e'), -0.3, -0.4, -2.55, 8.4, T1 + 0.4, 2.3, 1.2);
  b.block(M.rock(ROCK), -0.1, -0.4, -3.5, 7.6, T2 + 0.4, 1.7, 1.2);
  b.block(M.rock('#8a7a69'), 0.2, -0.4, -4.35, 6.4, T3 + 0.4, 1.1, 1.2);
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1, t = r();
    boulder(b, r, side * (3.9 + r() * 0.9), -0.2 + t * 2.2, -1.2 - t * 3.2 - r() * 0.6, 0.35 + r() * 0.5, 0.3 + r() * 0.5, 0.35 + r() * 0.4);
  }
  for (let i = 0; i < 14; i++) boulder(b, r, -4.2 + r() * 8.6, -0.25, 3.15 + r() * 0.45, 0.15 + r() * 0.25, 0.12 + r() * 0.15, 0.15 + r() * 0.2);
  // terrace retaining walls in dressed stone, with cobbled walks
  b.box(M.stone(STONE), -0.3, (Q + T1) / 2, -1.43, 8.4, T1 - Q, 0.08, 3.5);
  b.box(M.stone(STONE), -0.1, (T1 + T2) / 2, -2.68, 7.6, T2 - T1, 0.08, 3.5);
  b.box(M.stone(STONE), 0.2, (T2 + T3) / 2, -3.83, 6.4, T3 - T2, 0.08, 3.5);
  b.block(M.cobble('#b7a88f'), -0.3, T1, -1.75, 8.4, 0.02, 0.6, 2.2);
  b.block(M.cobble('#b7a88f'), -0.1, T2, -2.98, 7.6, 0.02, 0.55, 2.2);
  for (const [y, z, x0, x1] of [[T1, -1.47, -4.4, 3.9], [T2, -2.72, -3.8, 3.7], [T3, -3.87, -3.0, 3.4]]) {
    for (let x = x0; x < x1; x += 0.32) b.block(M.stone('#cdbb9c'), x, y, z, 0.26, 0.09, 0.1, 6);
  }

  /* quay: stone embankment, cobbles and a wooden pier */
  b.block(M.stone('#a8977c'), -0.2, -0.45, 1.55, 9.0, Q + 0.45, 3.1, 2.2);
  b.block(M.cobble('#c4b293'), -0.2, Q, 1.45, 8.9, 0.015, 2.85, 2.6);
  for (const zz of [0.55, 1.95]) b.block(M.stone('#d6c4a2'), -0.2, Q, zz, 8.9, 0.02, 0.16, 5);
  for (let x = -4.2; x < 4.4; x += 1.4) b.block(M.stone('#d6c4a2'), x, Q, 1.25, 0.14, 0.02, 1.4, 5);
  b.block(M.stone('#d8c8a8'), -0.2, Q, 3.05, 9.0, 0.06, 0.12, 4);
  for (let x = -4.4; x < 4.4; x += 0.9) b.cyl(M.solid('#3a3632', {metalness: 0.5}), x, Q + 0.06, 2.92, 0.03, 0.04, 0.09, 8);
  b.block(M.wood('#7d5d40'), -0.6, Q - 0.04, 3.85, 0.9, 0.05, 1.6, 2.5);
  for (const px of [-1.0, -0.2]) for (const pz of [3.3, 3.9, 4.55]) b.cyl(M.wood('#4f3a2a'), px, -0.45, pz, 0.045, 0.05, Q + 0.45, 7);
  // stairs from the quay up to the first terrace, and on to the top
  const stair = (x, z0, y0, y1, dir = -1, w = 0.42) => {
    const steps = Math.round((y1 - y0) / 0.085);
    for (let i = 0; i < steps; i++) b.block(M.stone('#cfbe9f'), x, y0, z0 + dir * i * 0.075, w, (i + 1) * (y1 - y0) / steps, 0.08, 4);
    b.block(M.stone(STONE), x - w / 2 - 0.04, y0, z0 + dir * steps * 0.0375, 0.06, y1 - y0 + 0.08, steps * 0.075 + 0.05, 4);
  };
  stair(-0.55, -0.62, Q, T1);
  stair(0.15, -1.85, T1, T2);
  stair(-1.25, -3.1, T2, T3);

  /* ordinary houses on the terraces */
  const H = (x, y, z, w, d, floors, k, extra = {}) => house(b, {x: x + (r() - 0.5) * 0.08, y, z: z + (r() - 0.5) * 0.22, ry: (r() - 0.5) * 0.07, w, d, floors, wall: WALLS[k % WALLS.length], roofColor: ROOFS[k % ROOFS.length], shutter: SHUTTERS[k % SHUTTERS.length], roof: extra.roof || (k % 3 === 0 ? 'flat' : k % 3 === 1 ? 'gable' : 'hip'), litChance, seed: 100 + k * 17, chimney: k % 2 === 0, balcony: k % 3 !== 2, flowers: k % 4 === 1, ...extra});
  H(-0.65, Q, -0.95, 0.75, 0.75, 2, 1, {balcony: false, awning: '#4f7f73'});
  H(3.25, Q, -0.75, 0.9, 0.85, 2, 3, {roof: 'gable', awning: '#c46a3b'});
  H(-3.9, T1, -2.05, 0.85, 0.85, 2, 2);
  H(-2.75, T1, -2.15, 1.0, 0.8, 3, 4, {roof: 'hip'});
  H(-1.55, T1, -2.05, 0.8, 0.8, 2, 5, {roof: 'flat', pergola: true});
  H(0.9, T1, -2.15, 0.85, 0.8, 2, 6);
  H(2.05, T1, -2.05, 0.9, 0.85, 3, 7, {roof: 'gable'});
  H(3.2, T1, -2.1, 0.75, 0.8, 2, 8, {roof: 'flat'});
  H(-3.2, T2, -3.3, 0.9, 0.8, 2, 9);
  H(-2.1, T2, -3.35, 0.8, 0.75, 2, 10, {roof: 'gable'});
  H(-0.3, T2, -3.3, 0.95, 0.8, 3, 11, {roof: 'hip'});
  H(0.9, T2, -3.35, 0.85, 0.75, 2, 12, {roof: 'flat', pergola: true});
  H(-2.2, T3, -4.35, 0.9, 0.75, 2, 13, {roof: 'gable'});
  H(-0.4, T3, -4.4, 1.1, 0.75, 2, 14, {roof: 'hip'});
  H(1.15, T3, -4.35, 0.8, 0.7, 2, 15, {roof: 'gable'});
  // a stone arch carrying a path over the rocks at the east end
  b.block(M.stone(STONE), 4.05, Q, -1.2, 0.18, T1 - Q, 0.5, 3.5);
  b.block(M.stone(STONE), 4.75, -0.3, -1.2, 0.18, T1 + 0.3, 0.5, 3.5);
  b.box(M.stone('#c2ae8e'), 4.4, T1 - 0.05, -1.2, 0.95, 0.12, 0.55, 3.5);
  b.add(new CylinderGeometry(0.34, 0.34, 0.5, 12, 1, true, 0, Math.PI), M.stone('#c2ae8e'), 4.4, T1 - 0.12, -1.2, Math.PI / 2, 0, Math.PI / 2);

  /* greenery */
  palm(b, r, -4.15, Q, 1.3, 1.25); palm(b, r, 4.05, Q, 0.55, 1.1); palm(b, r, -1.6, T1, -1.75, 0.95);
  for (const [x, y, z, s] of [[-3.45, T2, -2.95, 0.9], [-0.95, T2, -3.0, 1.0], [1.65, T2, -3.0, 0.85], [-3.0, T3, -4.0, 1.1], [0.45, T3, -4.0, 0.9], [2.2, T3, -4.2, 1.0], [3.4, T2, -3.2, 1.0], [-4.3, T1, -1.75, 0.8]]) cypress(b, x, y, z, s);
  for (let i = 0; i < 16; i++) { const tx = -4 + r() * 8, row = [[T1, -1.6], [T2, -2.85], [T3, -3.95]][i % 3]; bush(b, r, tx, row[0], row[1] - r() * 0.15, 0.7 + r() * 0.4, r() < 0.4); }
  for (let i = 0; i < 9; i++) bougainvillea(b, r, -4 + r() * 8, Q + 0.6 + r() * 1.4, -1.38 - (i % 3) * 1.25, 1.2);

  /* quay furniture: crates, barrels, nets, benches, bollards */
  for (let i = 0; i < 5; i++) b.block(M.wood(['#8a6a48', '#9c7a52'][i % 2]), -1.7 + (i % 3) * 0.17, Q + Math.floor(i / 3) * 0.15, 2.55 + (i % 2) * 0.05, 0.15, 0.15, 0.15, 6, r() * 0.3);
  for (let i = 0; i < 3; i++) { b.cyl(M.wood('#7d5a3a'), 2.6 + i * 0.19, Q, 2.6, 0.075, 0.075, 0.2, 10); b.torus(M.metal('#55504a'), 2.6 + i * 0.19, Q + 0.05, 2.6, 0.075, 0.008, Math.PI / 2); b.torus(M.metal('#55504a'), 2.6 + i * 0.19, Q + 0.15, 2.6, 0.075, 0.008, Math.PI / 2); }
  b.block(M.wood('#8a6a48'), 0.6, Q + 0.1, 2.2, 0.55, 0.035, 0.14, 6); for (const dx of [-0.22, 0.22]) b.block(M.solid('#3a3632'), 0.6 + dx, Q, 2.2, 0.035, 0.1, 0.12);
  b.add(new CylinderGeometry(0.22, 0.26, 0.06, 12), M.solid('#6d7a62', {roughness: 1}), -3.0, Q + 0.03, 2.45);
  // fountain on the quay
  b.cyl(M.stone('#d2c2a2'), -0.9, Q, 1.55, 0.36, 0.38, 0.16, 16);
  b.cyl(M.solid('#3f7f8a', {roughness: 0.2, metalness: 0.1}), -0.9, Q + 0.12, 1.55, 0.32, 0.32, 0.03, 16);
  b.cyl(M.stone('#d2c2a2'), -0.9, Q, 1.55, 0.06, 0.08, 0.42, 8);
  b.cyl(M.stone('#d2c2a2'), -0.9, Q + 0.42, 1.55, 0.13, 0.1, 0.04, 10);

  // market stalls with striped canopies
  const stall = (x, z, col, goods) => {
    b.block(M.wood('#7a5537'), x, Q, z, 0.62, 0.22, 0.34, 5);
    for (const [px, pz] of [[-0.29, -0.15], [0.29, -0.15], [-0.29, 0.15], [0.29, 0.15]]) b.block(M.wood(WOOD), x + px, Q, z + pz, 0.025, 0.52, 0.025);
    for (let i = 0; i < 6; i++) b.add(uvBox(0.11, 0.015, 0.44), M.solid(i % 2 ? '#f2eadb' : col, {roughness: 0.9}), x - 0.275 + i * 0.11, Q + 0.55, z + 0.02, 0.22, 0, 0);
    for (let i = 0; i < 8; i++) b.sphere(M.solid(goods[i % goods.length]), x - 0.24 + (i % 4) * 0.16, Q + 0.25, z - 0.08 + Math.floor(i / 4) * 0.14, 0.045, 6);
  };
  stall(1.0, 1.35, '#3f6f8a', ['#e8a23a', '#d9542f', '#8fbf4a']);
  stall(2.55, 1.2, '#b5483c', ['#c9c2b0', '#9fb7c4', '#e8d9a8']);
  stall(-1.95, 1.3, '#4d7f6b', ['#d8c35a', '#c65a8a', '#f2efe6']);
  // fishing nets drying on poles by the pier
  for (const px of [-1.55, -1.15]) b.cyl(M.wood(WOOD), px, Q, 2.85, 0.015, 0.02, 0.5, 6);
  b.add(new PlaneGeometry(0.42, 0.3), M.solid('#6f8a7a', {transparent: true, opacity: 0.75, side: DoubleSide, roughness: 1}), -1.35, Q + 0.33, 2.85);
  for (let i = 0; i < 4; i++) b.block(M.wood('#6b4a2e'), -2.45 + (i % 2) * 0.12, Q + Math.floor(i / 2) * 0.09, 2.45, 0.11, 0.09, 0.11, 8);
  // planters along the house fronts
  for (const x of [-1.25, 0.2, 2.25, 3.95]) { b.block(M.stone('#cdb998'), x, Q, 0.42, 0.34, 0.1, 0.14, 5); bush(b, r, x, Q + 0.06, 0.42, 0.55, true); }

  /* boats in the harbour */
  boat(b, -2.6, -0.25, 3.7, 0.25, '#2f6f8a', true);
  boat(b, 0.55, -0.25, 3.55, -0.2, '#b5483c');
  boat(b, 2.2, -0.25, 3.95, 0.4, '#e2c27a');
  boat(b, -3.8, -0.25, 2.6 + 1.1, -0.6, '#4d7f6b');

  /* lamp posts = the six lanterns of the district */
  // Lamp posts, one per lantern: along the waterfront first, then the square, then up the terraces.
  const lampSpots = [
    [-3.8, Q, 2.75], [-2.75, Q, 2.78], [-1.75, Q, 2.78], [-0.7, Q, 2.78], [0.35, Q, 2.78], [1.4, Q, 2.78], [2.45, Q, 2.78], [3.5, Q, 2.7],
    [3.75, Q, 1.75], [1.75, Q, 0.85], [0.05, Q, 2.0], [-1.45, Q, 0.8], [-3.3, Q, 1.8], [-0.2, Q, 0.7],
    [-3.4, T1, -1.56], [-2.2, T1, -1.56], [1.5, T1, -1.56], [2.7, T1, -1.56],
    [-2.7, T2, -2.82], [-1.6, T2, -2.82], [0.45, T2, -2.82], [1.6, T2, -2.82],
  ].slice(0, Math.max(6, done.length));
  const lamps = lampSpots.map(([x, y, z], j) => ({pos: lampPost(b, root, x, y, z, !!done[j])}));

  b.build(root);

  /* restorable buildings, each in its own group */
  const buildings = {};
  for (const [id, spot] of Object.entries(BUILDING_SPOTS)) {
    const g = spot.make(tiers[id] || 1);
    g.position.set(spot.x, spot.y, spot.z); g.rotation.y = spot.ry;
    root.add(g);
    buildings[id] = {group: g, spot};
  }

  /* moving life: boats bob, gulls circle (shown once the bell tower is clockwork) */
  const gulls = [];
  for (let i = 0; i < 5; i++) {
    const gb = new Builder(), gm = M.solid('#f4f1ea');
    gb.beam(gm, [-0.09, 0.03, 0], [0, 0, 0], 0.018); gb.beam(gm, [0, 0, 0], [0.09, 0.03, 0], 0.018);
    const gg = gb.build(null, {shadows: false});
    gg.userData = {r: 1.2 + i * 0.35, h: 2.6 + (i % 3) * 0.35, speed: 0.25 + i * 0.05, phase: i * 1.3, cx: -0.5 + (i % 2) * 1.5, cz: 0.8};
    root.add(gg); gulls.push(gg);
  }
  return {group: root, lamps, buildings, gulls};
}
