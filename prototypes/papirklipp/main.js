// P2 · Papirklipp — art prototype for Glasslys.
// The whole town is a paper diorama: every house, tree, hill and snowbank is a cut sheet with a
// real thickness, a pale cut edge and a soft shadow on the layer behind. The one thing that is
// not paper is the lantern — glass and iron — and its light is the only colour in the street.
// Reward hierarchy: a cell = one glass note; a lantern = its pattern cast on the street and one
// house waking for good; three lanterns = the district wakes (all windows, tissue-paper aurora).
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {generatePuzzle, hashSeed, createTopology, solutionCells} from '../../src/engine/index.js';

const P = {night: '#0E1A2B', blue: '#1F3A5F', shade: '#6E8CB3', snow: '#DCE6F2', oxide: '#8E2F25', ochre: '#C8933B', lime: '#E9E2D3', tar: '#2A2420', flame: '#FFD9A0'};
const GLASS = ['#E8A33D', '#C6283E', '#2D5BB8', '#2E9E6A', '#8A4FC1', '#2FA3A0', '#F2D16B', '#E58FB0'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let seed = 5;
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const lerp = (a, b, t) => a + (b - a) * t, clamp01 = v => Math.max(0, Math.min(1, v));
const ease = t => 1 - Math.pow(1 - clamp01(t), 3);

/* ---------- renderer ---------- */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#1a2d4a', 14, 42);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.5, 0.86);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const view = {x: 0, tx: 0, dist: 13, intro: 0};
function resize() {
  const w = innerWidth, h = innerHeight, a = w / h;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  camera.aspect = a; camera.fov = a < 0.75 ? 52 : 38;
  view.dist = a < 0.75 ? 13.5 : 12;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

/* ---------- paper ---------- */
function canvasTex(size, paint, srgb = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  paint(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// laid paper: fibres, a faint chain-line grain and pressed mottling
const FIBRE = canvasTex(512, (g, s) => {
  g.fillStyle = '#ececec'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 700; i++) { const v = 200 + rnd() * 55 | 0; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.beginPath(); g.ellipse(rnd() * s, rnd() * s, 6 + rnd() * 26, 4 + rnd() * 14, rnd() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 2600; i++) { const v = rnd() < 0.5 ? 255 : 170; g.strokeStyle = `rgba(${v},${v},${v},${0.12 + rnd() * 0.18})`; g.lineWidth = 0.6 + rnd(); g.beginPath(); const x = rnd() * s, y = rnd() * s, a = rnd() * 6.3, l = 3 + rnd() * 12; g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + 0.6) * l * 1.6, y + Math.sin(a + 0.6) * l * 1.6); g.stroke(); }
  for (let x = 0; x < s; x += 22) { g.fillStyle = 'rgba(0,0,0,.025)'; g.fillRect(x, 0, 2, s); }
}, false);
FIBRE.wrapS = FIBRE.wrapT = THREE.RepeatWrapping; FIBRE.repeat.set(0.45, 0.45);
const mats = new Map();
function paper(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({color, map: FIBRE, bumpMap: FIBRE, bumpScale: 0.5, roughness: 0.96, metalness: 0, ...extra}));
  return mats.get(key);
}
const EDGE = new THREE.MeshStandardMaterial({color: '#f3ece0', roughness: 1});
const V = p => new THREE.Vector2(p[0], p[1]);
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
// one cut sheet: outline + holes, extruded to paper thickness, front cap paper, sides the white core
function sheet(outline, holes, color, z, {depth = 0.035, shadow = true, mat} = {}) {
  const shape = new THREE.Shape(outline.map(V));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(V)));
  const geo = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: false, curveSegments: 10});
  const m = new THREE.Mesh(geo, [mat || paper(color), EDGE]);
  m.position.z = z; m.castShadow = shadow; m.receiveShadow = true;
  scene.add(m); return m;
}
const circle = (cx, cy, r, n = 28) => Array.from({length: n}, (_, i) => [cx + Math.cos(i / n * 6.2832) * r, cy + Math.sin(i / n * 6.2832) * r]);
// sample a polyline densely so snow and hills can wobble along it
function densify(line, step = 0.12) {
  const out = [];
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) out.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
  }
  out.push(line[line.length - 1]); return out;
}
const yAt = (line, x) => { for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]]; if (x >= Math.min(a[0], b[0]) && x <= Math.max(a[0], b[0])) return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0] || 1)); } return line[0][1]; };

/* ---------- glow helpers (light that the paper receives) ---------- */
const POOL = canvasTex(128, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(255,214,150,1)'); r.addColorStop(0.5, 'rgba(255,190,120,.35)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });

/* ---------- sky, moon, mountains, fjord ---------- */
const skyTex = canvasTex(1024, (g, s) => {
  const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#08111f'); gr.addColorStop(0.55, '#16294a'); gr.addColorStop(1, '#2f4f7c');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 260; i++) { const y = rnd() * s * 0.6, a = 0.3 + rnd() * 0.6; g.fillStyle = `rgba(233,226,211,${a})`; const r = rnd() < 0.08 ? 1.8 : 0.8; g.fillRect(rnd() * s, y, r, r); }
  g.globalAlpha = 0.08; g.drawImage(FIBRE.image, 0, 0, s, s); g.globalAlpha = 1;
});
const sky = new THREE.Mesh(new THREE.PlaneGeometry(130, 60), new THREE.MeshBasicMaterial({map: skyTex, fog: false}));
sky.position.set(0, 16, -30); scene.add(sky);
// moon: a cut disc with a cut halo ring, a sheet in front of the sky
const moonMat = paper('#efe6cf', {emissive: new THREE.Color('#efe6cf'), emissiveIntensity: 0.55, fog: false});
sheet(circle(4.2, 12.2, 1.0, 40), [], null, -26, {mat: moonMat, shadow: false});
sheet(circle(4.2, 12.2, 1.45, 9).map(([x, y], i) => [x + (i % 2) * 0.06, y]), [], null, -26.2, {mat: paper('#3a5784', {emissive: new THREE.Color('#2f4a74'), emissiveIntensity: 0.5, fog: false}), shadow: false});
function range(z, peaks, color, capColor, capFrom) {
  seed = Math.floor(z * -97);
  const line = [[-40, 0]];
  peaks.forEach(([px, py, w]) => { line.push([px - w, py * 0.35 + rnd() * 0.6]); line.push([px - w * 0.25, py * 0.8]); line.push([px, py]); line.push([px + w * 0.3, py * 0.75]); });
  line.push([40, 0]);
  sheet([[-40, -1], [40, -1], ...line.slice().reverse()], [], color, z, {shadow: false});
  // snow caps: a jagged sheet hugging each peak above capFrom
  peaks.forEach(([px, py, w]) => {
    if (py < capFrom) return;
    const drop = (py - capFrom) * 0.8, l = [px - w * 0.25 - 0.3, py * 0.8 - 0.05], r = [px + w * 0.3 + 0.2, py * 0.75 - 0.05];
    const bottom = []; for (let i = 0; i <= 6; i++) bottom.push([lerp(r[0], l[0], i / 6), py - drop * (0.6 + 0.4 * ((i % 2) ? 1 : 0.45)) ]);
    sheet([l, [px, py + 0.02], r, ...bottom], [], capColor, z + 0.05, {shadow: false});
  });
}
range(-22, [[-17, 11, 5], [-9, 8, 4], [-1, 12.5, 6], [8, 9, 4], [16, 12, 5]], '#3b5b88', '#a8bbd6', 7);
range(-17, [[-13, 7, 4], [-5, 5.5, 3.5], [4, 7.5, 4], [12, 6, 3.5]], '#2a4569', '#c9d6e8', 5.2);
// fjord: dark water sheet with cut ripple lines, and the far shore with a row of tiny lit houses
sheet(rect(-40, -1, 80, 1.6), [], '#10233b', -12.5, {shadow: false});
for (let i = 0; i < 14; i++) { const x = -18 + i * 2.7 + rnd(), w = 0.6 + rnd() * 1.4; sheet(rect(x, 0.15 + rnd() * 0.35, w, 0.035), [], '#3d5f8e', -12.4, {shadow: false, depth: 0.01}); }
const farLights = [];
{
  const shore = [[-40, 0.6]], houses = [];
  for (let x = -16; x < 16; x += 1.2 + rnd() * 1.4) houses.push(x);
  let px = -40;
  for (const x of houses) { const w = 0.35 + rnd() * 0.25, h = 0.3 + rnd() * 0.2, base = 1.0 + Math.sin(x * 0.3) * 0.25; shore.push([x - w, base], [x - w, base + h], [x, base + h + w * 0.7], [x + w, base + h], [x + w, base]); px = x; if (rnd() < 0.6) farLights.push([x - 0.08, base + h * 0.4]); }
  shore.push([40, 0.8]);
  const holes = farLights.map(([x, y]) => rect(x, y, 0.13, 0.13));
  sheet([[-40, -1], [40, -1], ...shore.slice().reverse()], holes, '#1c3150', -11, {shadow: false});
  const farMat = new THREE.MeshBasicMaterial({color: '#ffcf8a', transparent: true, opacity: 0.0, fog: false});
  farLights.forEach(([x, y]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), farMat); m.position.set(x + 0.065, y + 0.065, -11.05); scene.add(m); });
  farLights.mat = farMat;
}

/* ---------- ground: a lying snow sheet and cut snowbanks ---------- */
const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 44), paper(P.snow));
ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 8); ground.receiveShadow = true; scene.add(ground);
function bank(z, y, amp, color, x0 = -30, x1 = 30, s0 = 1) {
  seed = s0; const top = [];
  for (let x = x0; x <= x1; x += 0.25) top.push([x, y + Math.sin(x * 0.55 + s0) * amp + Math.sin(x * 1.7 + s0 * 2) * amp * 0.35 + rnd() * 0.03]);
  return sheet([[x0, -0.5], [x1, -0.5], ...top.reverse()], [], color, z);
}
bank(-6.2, 0.5, 0.18, '#c9d6e8', -30, 30, 3);  // quay edge behind the street

/* ---------- houses ---------- */
const houses = [];
function house(o, rec) {
  const {x, z, w, h, color, y0 = 0} = o, xl = x - w / 2, xr = x + w / 2;
  rec = rec || {windows: [], chimneys: [], x, z, pool: null};
  let line = o.line || (o.roof === 'gambrel' ? [[xl, h], [xl + w * 0.13, h + w * 0.3], [x, h + w * 0.44], [xr - w * 0.13, h + w * 0.3], [xr, h]]
    : o.roof === 'salt' ? [[xl, h], [x + w * 0.18, h + w * 0.4], [xr, o.h2 ?? h]] : [[xl, h], [x, h + w / 2 * (o.pitch ?? 0.8)], [xr, h]]);
  line = line.map(([a, b]) => [a, b + y0]);
  const wins = (o.windows || []).map(([cx, cy, ww, hh]) => [x + cx, y0 + cy, ww, hh]);
  sheet([[xl, y0], [xr, y0], ...line.slice().reverse()], wins.map(([cx, cy, ww, hh]) => rect(cx - ww / 2, cy - hh / 2, ww, hh)), color, z);
  // vertical board grooves: thin darker strips cut and laid on the wall, never on window holes
  if (o.boards !== false) {
    seed = Math.floor(x * 31 + 7);
    for (let bx = xl + 0.22; bx < xr - 0.1; bx += 0.22 + rnd() * 0.06) {
      const top = yAt(line, bx) - 0.08, hit = wins.find(([cx, cy, ww]) => Math.abs(bx - cx) < ww / 2 + 0.08);
      const segs = hit ? [[y0 + 0.02, hit[1] - hit[3] / 2 - 0.09], [hit[1] + hit[3] / 2 + 0.09, top]] : [[y0 + 0.02, top]];
      for (const [a, b] of segs) if (b - a > 0.1) sheet(rect(bx, a, 0.018, b - a), [], new THREE.Color(color).multiplyScalar(0.78).getStyle(), z + 0.035, {depth: 0.004, shadow: false});
    }
  }
  // windows: cut hole, a pale frame laid on top with four panes, and a dark room behind that can wake
  wins.forEach(([cx, cy, ww, hh]) => {
    const f = 0.05, pw = (ww - f) / 2, ph = (hh - f) / 2;
    sheet(rect(cx - ww / 2 - f, cy - hh / 2 - f, ww + 2 * f, hh + 2 * f), [rect(cx - ww / 2, cy - hh / 2, pw, ph), rect(cx + f / 2, cy - hh / 2, pw, ph), rect(cx - ww / 2, cy + f / 2, pw, ph), rect(cx + f / 2, cy + f / 2, pw, ph)], o.trim || P.lime, z + 0.04, {depth: 0.02});
    const mat = new THREE.MeshStandardMaterial({color: '#0b1320', emissive: new THREE.Color('#ffb866'), emissiveIntensity: 0, roughness: 1});
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(ww + 0.1, hh + 0.1), mat); pane.position.set(cx, cy, z - 0.06); scene.add(pane);
    rec.windows.push({mat, d: rnd(), f: rnd() * 6});
  });
  // doors
  (o.doors || []).forEach(([cx, dw, dh, dc]) => {
    const X = x + cx;
    sheet(rect(X - dw / 2 - 0.05, y0, dw + 0.1, dh + 0.05), [], o.trim || P.lime, z + 0.04, {depth: 0.015});
    sheet(rect(X - dw / 2, y0, dw, dh), [], dc || P.tar, z + 0.055, {depth: 0.015});
    if (dw > 0.9) { // naust doors: two leaves with a Z brace
      sheet(rect(X - 0.012, y0, 0.024, dh), [], '#120f0c', z + 0.072, {depth: 0.005, shadow: false});
      for (const s of [-1, 1]) { const a = X + s * dw / 4; sheet([[a - dw * 0.2, y0 + 0.15], [a - dw * 0.2 + 0.08, y0 + 0.15], [a + dw * 0.2, dh - 0.2], [a + dw * 0.2 - 0.08, dh - 0.2]].map(([px, py]) => [px, py]), [], new THREE.Color(dc || P.tar).multiplyScalar(1.5).getStyle(), z + 0.075, {depth: 0.01, shadow: false}); }
    }
  });
  // roof band laid over the gable, overhanging the walls, and a wobbly snow sheet on top
  const ext = line.map(p => p.slice());
  const push = (i, j) => { const dx = ext[i][0] - ext[j][0], dy = ext[i][1] - ext[j][1], l = Math.hypot(dx, dy); ext[i][0] += dx / l * 0.28; ext[i][1] += dy / l * 0.28; };
  push(0, 1); push(ext.length - 1, ext.length - 2);
  const outer = ext.map(([a, b]) => [a, b + 0.15]), inner = ext.map(([a, b]) => [a, b - 0.11]).reverse();
  sheet([...outer, ...inner], [], o.roofColor || P.tar, z + 0.06);
  if (o.trimRoof) sheet([...ext.map(([a, b]) => [a, b - 0.11]), ...ext.map(([a, b]) => [a, b - 0.17]).reverse()], [], o.trim || P.lime, z + 0.065, {depth: 0.012});
  seed = Math.floor(x * 13 + 3);
  const d = densify(outer, 0.1);
  const top = d.map(([a, b], i) => [a, b + 0.07 + Math.sin(i * 1.3) * 0.025 + rnd() * 0.04]);
  sheet([...d.map(([a, b]) => [a, b - 0.03]), ...top.reverse()], [], '#e9eef6', z + 0.085, {depth: 0.02});
  // chimneys sit behind the roof band
  (o.chimneys || []).forEach(cx => {
    const X = x + cx, base = yAt(line, X);
    sheet(rect(X - 0.15, base - 0.2, 0.3, 0.85), [], '#5b524c', z + 0.03);
    sheet(rect(X - 0.2, base + 0.62, 0.4, 0.1), [], '#e9eef6', z + 0.05, {depth: 0.02});
    rec.chimneys.push(new THREE.Vector3(X, base + 0.75, z + 0.04));
  });
  // features that give each house its own silhouette
  const f = o.feat || {};
  if (f.dormer !== undefined) { const cx = x + f.dormer, b = yAt(line, cx) - 0.35; house({x: cx, y0: b, z: z + 0.11, w: 0.85, h: 0.55, pitch: 1, color, trim: o.trim, windows: [[0, 0.3, 0.32, 0.32]], boards: false}, rec); }
  if (f.gallery) {
    const gy = y0 + f.gallery, gx0 = xl - 0.15, gw = (f.galleryW || w) + 0.3, holes = [];
    for (let bx = gx0 + 0.1; bx < gx0 + gw - 0.12; bx += 0.15) holes.push(rect(bx, gy - 0.44, 0.09, 0.34));
    sheet(rect(gx0, gy - 0.6, gw, 0.62), holes, o.trim2 || '#5e2a20', z + 0.18, {depth: 0.03});
    for (const px of [gx0 + 0.05, gx0 + gw - 0.12]) sheet(rect(px, y0, 0.08, gy - 0.6 - y0), [], o.trim2 || '#5e2a20', z + 0.18, {depth: 0.03});
    if (f.stair) {
      const n = 7, sx = gx0 + gw - 0.05, run = 1.5, rise = (gy - 0.6 - y0) / n, step = run / n, prof = [[sx + run, y0]];
      for (let i = 0; i < n; i++) { const X = sx + run - i * step; prof.push([X, y0 + (i + 1) * rise], [X - step, y0 + (i + 1) * rise]); }
      const under = [[sx - 0.05, gy - 0.6 - 0.18], [sx + run - 0.22, y0]];
      sheet([...prof, ...under], [], o.trim2 || '#5e2a20', z + 0.2, {depth: 0.03});
    }
  }
  if (f.tower !== undefined) {
    const cx = x + f.tower, b = yAt(line, cx) - 0.25;
    sheet(rect(cx - 0.35, b, 0.7, 1.15), [rect(cx - 0.22, b + 0.55, 0.14, 0.38), rect(cx + 0.08, b + 0.55, 0.14, 0.38)], P.lime, z + 0.02);
    sheet([[cx - 0.5, b + 1.1], [cx + 0.5, b + 1.1], [cx, b + 2.3]], [], P.tar, z + 0.04);
    sheet([[cx - 0.012, b + 2.25], [cx + 0.012, b + 2.25], [cx + 0.012, b + 2.75], [cx - 0.012, b + 2.75]], [], '#b98a45', z + 0.04, {depth: 0.01});
    sheet([[cx, b + 2.6], [cx + 0.28, b + 2.66], [cx + 0.22, b + 2.72], [cx, b + 2.7]], [], '#b98a45', z + 0.04, {depth: 0.01}); // weathervane
    sheet(circle(cx, b + 0.7, 0.09, 14), [], '#b98a45', z + 0.0, {depth: 0.01}); // the bell behind the louvres
  }
  if (f.hoist) {
    const top = line.reduce((a, b) => (b[1] > a[1] ? b : a));
    sheet(rect(top[0] - 0.09, top[1] - 0.55, 0.18, 0.18), [], '#3a2c22', z + 0.1);
    sheet(rect(top[0] - 0.008, top[1] - 1.3, 0.016, 0.75), [], '#c9b48a', z + 0.1, {depth: 0.006, shadow: false});
    sheet([[top[0] - 0.06, top[1] - 1.3], [top[0] + 0.06, top[1] - 1.3], [top[0] + 0.03, top[1] - 1.45], [top[0] - 0.08, top[1] - 1.42]], [], '#2b2622', z + 0.1, {depth: 0.01});
  }
  if (f.oars) for (let i = 0; i < 3; i++) { const ox = xr + 0.15 + i * 0.12; sheet([[ox, 0], [ox + 0.05, 0], [ox + 0.22, 1.7 - i * 0.12], [ox + 0.17, 1.7 - i * 0.12]], [], '#8a6a46', z + 0.12, {depth: 0.015}); }
  if (!o.y0) houses.push(rec);
  return rec;
}
seed = 21;
// five houses, five silhouettes: boathouse, tall house with dormer, the white gallery house the
// lantern faces, the bakery with a bell tower, a long saltbox with a lean-to
house({x: -7.6, z: -4.4, w: 3.1, h: 1.55, pitch: 1.25, color: '#4a3426', roofColor: '#1d1712', trim: '#c9b48a', windows: [[0, 2.35, 0.34, 0.34]], doors: [[0, 1.5, 1.35, '#2a1f18']], feat: {hoist: true, oars: true}, boards: true});
house({x: -4.15, z: -3.7, w: 2.0, h: 3.0, pitch: 0.95, color: P.oxide, trim: P.lime, trimRoof: true, windows: [[-0.45, 0.95, 0.42, 0.56], [0.45, 0.95, 0.42, 0.56], [-0.45, 2.15, 0.42, 0.56], [0.45, 2.15, 0.42, 0.56]], doors: [[0, 0.55, 0.0001]], chimneys: [0.5], feat: {dormer: -0.15}});
house({x: -0.2, z: -4.0, w: 3.6, h: 2.6, roof: 'gambrel', color: '#e4ddcf', trim: '#5e2a20', trim2: '#5e2a20', windows: [[-1.1, 0.85, 0.44, 0.58], [0, 0.85, 0.44, 0.58], [1.1, 0.85, 0.44, 0.58], [-0.7, 2.05, 0.4, 0.5], [0.7, 2.05, 0.4, 0.5]], chimneys: [-0.9], feat: {gallery: 1.75, stair: true}});
house({x: 3.75, z: -3.6, w: 2.6, h: 2.1, pitch: 0.75, color: P.ochre, trim: P.lime, trimRoof: true, windows: [[-0.7, 0.95, 0.5, 0.62], [0.65, 1.2, 0.36, 0.46]], doors: [[0.65, 0.6, 0.85, '#5e2a20']], chimneys: [-0.6], feat: {tower: 0.25}});
house({x: 7.3, z: -4.3, w: 3.4, h: 1.8, roof: 'salt', h2: 1.5, color: '#6f2820', trim: P.lime, windows: [[-0.9, 0.9, 0.42, 0.5], [0.2, 0.9, 0.42, 0.5]], doors: [[1.15, 0.6, 1.05, P.tar]], chimneys: [-0.3]});
house({x: 9.6, z: -4.1, w: 1.3, h: 1.1, line: [[8.95, 1.45], [10.25, 1.0]], color: '#6f2820', trim: P.lime, windows: [], boards: true});
// light pools on the snow in front of each house, used when it wakes
houses.forEach(r => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), new THREE.MeshBasicMaterial({map: POOL, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending})); m.rotation.x = -Math.PI / 2; m.position.set(r.x, 0.012, r.z + 1.2); scene.add(m); r.pool = m; });

/* ---------- spruces, rocks and the foreground cut ---------- */
function spruce(x, z, H, color = '#163030', s0 = 1, snowy = true) {
  seed = s0; const tiers = 6, trunk = 0.07 * H, l = [], r = [];
  for (let i = 0; i < tiers; i++) {
    const yb = H * (0.12 + i * 0.13), rad = H * (0.33 - i * 0.045) * (0.85 + rnd() * 0.3);
    l.push([x - rad, yb - 0.04 * H], [x - rad * 0.3, yb + 0.05 * H]);
    r.push([x + rad * (0.9 + rnd() * 0.2), yb - 0.04 * H * (0.6 + rnd())], [x + rad * 0.3, yb + 0.05 * H]);
  }
  const out = [[x - trunk, 0], [x + trunk, 0], [x + trunk, H * 0.1], ...r, [x, H], ...l.reverse(), [x - trunk, H * 0.1]];
  sheet(out, [], color, z, {depth: 0.04});
  if (snowy) for (let i = 0; i < tiers; i++) {
    const yb = H * (0.12 + i * 0.13), rad = H * (0.3 - i * 0.045);
    for (const sd of [-1, 1]) { const a = [x + sd * rad * 0.95, yb - 0.02 * H], b = [x + sd * rad * 0.35, yb + 0.055 * H]; sheet([a, b, [b[0], b[1] + 0.05], [a[0], a[1] + 0.035]], [], '#e9eef6', z + 0.045, {depth: 0.015, shadow: false}); }
  }
}
[[-10.6, -5.2, 3.6, 4], [-9.4, -6.0, 2.6, 5], [11.6, -5.4, 3.9, 6], [1.9, -5.6, 2.2, 7], [5.6, -5.8, 2.6, 8], [-2.6, -5.9, 1.9, 9]].forEach(([x, z, h, s]) => spruce(x, z, h, '#1a3838', s));
bank(-1.9, 0.12, 0.08, '#d4deec', -30, -1.6, 4); bank(-1.9, 0.1, 0.07, '#d4deec', 1.7, 30, 5);
// foreground: a big cut spruce on the left, a low drift with a rock and a fence on the right. Not mirrored.
spruce(-2.75, 5.4, 3.5, '#12232d', 11, true);
spruce(-1.95, 5.9, 1.4, '#12232d', 12, true);
bank(6.2, 0.22, 0.16, '#b8c7dc', -30, 30, 13);
sheet([[1.5, 0.0], [1.8, 0.42], [2.3, 0.5], [2.7, 0.22], [2.6, 0.0]], [], '#3d4c63', 5.6);
for (let i = 0; i < 7; i++) { const fx = 1.15 + i * 0.42; sheet([[fx, 0], [fx + 0.09, 0], [fx + 0.09, 0.85 + (i % 2) * 0.1], [fx + 0.045, 0.95 + (i % 2) * 0.1], [fx, 0.85 + (i % 2) * 0.1]], [], '#3a2c22', 3.6, {depth: 0.03}); }
sheet(rect(1.05, 0.55, 2.9, 0.07), [], '#3a2c22', 3.63, {depth: 0.02});
sheet(rect(1.05, 0.25, 2.9, 0.06), [], '#3a2c22', 3.63, {depth: 0.02});
bank(3.75, 0.14, 0.07, '#d4deec', -30, 30, 14);
// the quay edge right in front of us: a drift in deep shadow
bank(8.2, 0.3, 0.12, '#7f93b3', -30, 30, 15);

/* ---------- the lantern: the only glass in a paper town ---------- */
const K = 4, N = 5, W = 0.7, HALF = W / 2, CENTER = new THREE.Vector3(0.15, 1.5, 1.0);
const lantern = new THREE.Group(); lantern.position.copy(CENTER); scene.add(lantern);
const iron = new THREE.MeshStandardMaterial({color: '#2b2622', metalness: 0.7, roughness: 0.45});
const brass = new THREE.MeshStandardMaterial({color: '#b98a45', metalness: 0.8, roughness: 0.35});
{
  const postH = CENTER.y - HALF - 0.1;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, postH, 10), iron); post.position.set(CENTER.x, postH / 2, CENTER.z); post.castShadow = true; scene.add(post);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.14, 12), iron); foot.position.set(CENTER.x, 0.07, CENTER.z); foot.castShadow = true; scene.add(foot);
  for (let i = 0; i < K; i++) { const a = (i + 0.5) * Math.PI / 2, rr = HALF * Math.SQRT2, p = new THREE.Mesh(new THREE.BoxGeometry(0.045, W + 0.08, 0.045), iron); p.position.set(Math.sin(a) * rr, 0, Math.cos(a) * rr); p.rotation.y = a; p.castShadow = true; lantern.add(p); }
  const pb = new THREE.Mesh(new THREE.BoxGeometry(W + 0.14, 0.06, W + 0.14), iron); pb.position.y = -HALF - 0.05; lantern.add(pb);
  const pt = new THREE.Mesh(new THREE.BoxGeometry(W + 0.1, 0.045, W + 0.1), iron); pt.position.y = HALF + 0.045; lantern.add(pt);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(W * 0.76, 0.38, 4), iron); cap.rotation.y = Math.PI / 4; cap.position.y = HALF + 0.25; cap.castShadow = true; lantern.add(cap);
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), brass); fin.position.y = HALF + 0.48; lantern.add(fin);
}
let board = null;
function newBoard(s) {
  for (let i = 0; i < 80; i++) {
    const a = generatePuzzle(K, N, hashSeed('p2|' + s + '|' + i), {wrap: true, minL: 2, maxL: 4});
    if (!a) continue;
    const topo = createTopology(K, N), regions = Math.max(...a.reg) + 1, adj = Array.from({length: regions}, () => new Set());
    for (let c = 0; c < topo.N; c++) for (const o of topo.orth[c]) if (a.reg[o] !== a.reg[c]) adj[a.reg[c]].add(a.reg[o]);
    const col = new Array(regions).fill(-1);
    for (let r = 0; r < regions; r++) { const used = new Set([...adj[r]].map(q => col[q])); let c = (r * 3 + s) % GLASS.length; while (used.has(c)) c = (c + 1) % GLASS.length; col[r] = c; }
    return {topo, reg: a.reg, lights: solutionCells(topo, a.sol), color: col};
  }
}
const faces = [];
function drawFace(g, s, f, lit, proj) {
  const m = s * 0.04, cell = (s - 2 * m) / N;
  g.fillStyle = proj ? '#000' : '#14100c'; g.fillRect(0, 0, s, s);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const idx = f * N * N + r * N + c, base = new THREE.Color(GLASS[board.color[board.reg[idx]]]), x = m + c * cell, y = m + r * cell;
    const gr = g.createRadialGradient(x + cell * 0.45, y + cell * 0.4, cell * 0.05, x + cell / 2, y + cell / 2, cell * 0.75);
    gr.addColorStop(0, '#' + base.clone().lerp(new THREE.Color('#fff'), proj ? 0.08 : 0.22).getHexString());
    gr.addColorStop(1, '#' + base.clone().multiplyScalar(proj ? 0.6 : 0.68).getHexString());
    g.fillStyle = gr; g.fillRect(x, y, cell, cell);
    if (lit.has(idx)) { const lg = g.createRadialGradient(x + cell / 2, y + cell / 2, 0, x + cell / 2, y + cell / 2, cell * 0.5); lg.addColorStop(0, '#fffaf0'); lg.addColorStop(0.4, '#ffe6b8'); lg.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = lg; g.fillRect(x, y, cell, cell); }
  }
  g.strokeStyle = proj ? '#000' : '#1a1410'; g.lineCap = 'round'; g.lineWidth = s * 0.024;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const idx = f * N * N + r * N + c, x = m + c * cell, y = m + r * cell;
    if (c < N - 1 && board.reg[idx + 1] !== board.reg[idx]) { g.beginPath(); g.moveTo(x + cell, y + 1); g.lineTo(x + cell, y + cell - 1); g.stroke(); }
    if (r < N - 1 && board.reg[idx + N] !== board.reg[idx]) { g.beginPath(); g.moveTo(x + 1, y + cell); g.lineTo(x + cell - 1, y + cell); g.stroke(); }
  }
  g.lineWidth = s * 0.03; g.strokeRect(m, m, s - 2 * m, s - 2 * m);
}
for (let f = 0; f < K; f++) {
  const a = f * Math.PI / 2, cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({map: tex, emissiveMap: tex, emissive: new THREE.Color('#fff'), emissiveIntensity: 0.05, roughness: 0.22});
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, W), mat); mesh.position.set(Math.sin(a) * HALF, 0, Math.cos(a) * HALF); mesh.rotation.y = a; lantern.add(mesh);
  const pcv = document.createElement('canvas'); pcv.width = pcv.height = 256;
  const ptex = new THREE.CanvasTexture(pcv); ptex.colorSpace = THREE.SRGBColorSpace;
  const spot = new THREE.SpotLight('#fff1dc', 0, 30, Math.atan2(HALF, HALF) * 0.98, 0.06, 0.8);
  spot.map = ptex; spot.castShadow = true; spot.shadow.mapSize.set(512, 512); spot.shadow.bias = -0.002; spot.shadow.camera.near = 0.2; spot.visible = false;
  const target = new THREE.Object3D(); target.position.set(Math.sin(a) * 2, -0.3, Math.cos(a) * 2);
  lantern.add(spot, target); spot.target = target;
  faces.push({cv, tex, mat, pcv, ptex, spot, mesh});
}
const GLOW = canvasTex(128, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, '#fff'); r.addColorStop(0.2, 'rgba(255,236,200,.8)'); r.addColorStop(0.6, 'rgba(255,190,120,.12)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
const flame = new THREE.Sprite(new THREE.SpriteMaterial({map: GLOW, color: P.flame, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); flame.scale.set(0.3, 0.44, 1); lantern.add(flame);
const flameLight = new THREE.PointLight(P.flame, 0, 5, 2); lantern.add(flameLight);
let litSet = new Set();
function paintFaces() { faces.forEach((f, i) => { drawFace(f.cv.getContext('2d'), 512, i, litSet, false); f.tex.needsUpdate = true; drawFace(f.pcv.getContext('2d'), 256, i, litSet, true); f.ptex.needsUpdate = true; }); }

/* ---------- cold light ---------- */
scene.add(new THREE.HemisphereLight('#45679c', '#121a28', 0.55));
const moon = new THREE.DirectionalLight('#b4c8ea', 1.05);
moon.position.set(-7, 11, 9); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
Object.assign(moon.shadow.camera, {left: -14, right: 14, top: 10, bottom: -4, near: 1, far: 40}); moon.shadow.bias = -0.0008; moon.shadow.radius = 4;
scene.add(moon);

/* ---------- paper snow, chimney puffs, tissue-paper aurora ---------- */
const FLAKE = canvasTex(64, (g, s) => { g.translate(s / 2, s / 2); g.fillStyle = '#fff'; for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.fillRect(-2, 0, 4, s * 0.42); g.fillRect(-7, s * 0.22, 14, 3); } g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); });
const NF = 260, flakes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.11), new THREE.MeshBasicMaterial({map: FLAKE, color: '#e8eef8', transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, depthWrite: false}), NF);
const fl = Array.from({length: NF}, () => ({x: (Math.random() - 0.5) * 22, y: Math.random() * 9, z: -5 + Math.random() * 10, v: 0.25 + Math.random() * 0.35, r: Math.random() * 6, s: 0.6 + Math.random() * 0.8}));
scene.add(flakes);
const PUFF = canvasTex(128, (g, s) => { g.fillStyle = '#dfe7f2'; g.beginPath(); for (const [x, y, r] of [[0.5, 0.55, 0.26], [0.32, 0.6, 0.18], [0.68, 0.6, 0.18], [0.45, 0.38, 0.2], [0.62, 0.42, 0.16]]) { g.moveTo(x * s + r * s, y * s); g.arc(x * s, y * s, r * s, 0, 7); } g.fill(); });
const puffs = [];
houses.forEach(h => h.chimneys.forEach(c => { for (let i = 0; i < 5; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: PUFF, transparent: true, opacity: 0, depthWrite: false})); sp.userData = {c, l: i / 5, h}; scene.add(sp); puffs.push(sp); } }));
const auroraTex = canvasTex(512, (g, s) => {
  g.clearRect(0, 0, s, s); seed = 77;
  for (let x = 0; x < s; x += 2) {
    const t = x / s, c = new THREE.Color('#5CF2B0').lerp(new THREE.Color('#8D6BFF'), 0.5 + 0.5 * Math.sin(t * 6.5));
    const len = s * (0.45 + 0.3 * Math.sin(t * 23) * Math.sin(t * 7) + rnd() * 0.12), a = 0.55 + 0.45 * Math.sin(t * 40 + rnd());
    const gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.75, c.clone().multiplyScalar(a).getStyle()); gr.addColorStop(1, c.clone().multiplyScalar(a * 0.6).getStyle());
    g.fillStyle = gr; g.fillRect(x, s * 0.1, 2, len);
  }
});
const auroraGeo = new THREE.PlaneGeometry(36, 3.2, 90, 4), auroraBase = auroraGeo.attributes.position.array.slice();
const aurora = new THREE.Mesh(auroraGeo, new THREE.MeshBasicMaterial({map: auroraTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false}));
aurora.position.set(0, 11.5, -19); scene.add(aurora);

/* ---------- sound: modal glass, a wind bed, a string drone, a glass harmonica ---------- */
// Placeholder synthesis. The spec in the art bible calls for recorded glass, harmonica and fiddle.
let ac = null, out = null, rev = null, soundOn = true, drone = null, wind = null;
const DORIAN = [50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76];
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function audio() {
  if (ac || !soundOn) return;
  ac = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.connect(ac.destination);
  out = ac.createGain(); out.gain.value = 0.9; out.connect(comp);
  const len = ac.sampleRate * 4, buf = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) * (i < 900 ? i / 900 : 1); }
  rev = ac.createConvolver(); rev.buffer = buf; const wet = ac.createGain(); wet.gain.value = 0.5; rev.connect(wet); wet.connect(out);
  // wind: shaped noise, slowly breathing
  const nb = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), nd = nb.getChannelData(0); let b = 0; for (let i = 0; i < nd.length; i++) { b = 0.98 * b + 0.02 * (Math.random() * 2 - 1); nd[i] = b * 6; }
  const ns = ac.createBufferSource(); ns.buffer = nb; ns.loop = true;
  const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 380; bp.Q.value = 0.6;
  const wg = ac.createGain(); wg.gain.value = 0.05; ns.connect(bp); bp.connect(wg); wg.connect(out); ns.start();
  const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 0.03; lfo.connect(lg); lg.connect(wg.gain); lfo.start();
  wind = wg;
  // drone: open D and A strings, bowed, with a body formant
  const dg = ac.createGain(); dg.gain.value = 0; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; const fm = ac.createBiquadFilter(); fm.type = 'peaking'; fm.frequency.value = 1100; fm.gain.value = 5;
  lp.connect(fm); fm.connect(dg); dg.connect(out); dg.connect(rev);
  for (const [m, det, v] of [[38, -5, 0.03], [38, 4, 0.03], [45, 2, 0.025], [50, -2, 0.012]]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det; const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 4.6 + Math.random(); vg.gain.value = 2.5; vib.connect(vg); vg.connect(o.detune); const g = ac.createGain(); g.gain.value = v; o.connect(g); g.connect(lp); o.start(); vib.start(); }
  dg.gain.linearRampToValueAtTime(0.35, ac.currentTime + 5);
  drone = {g: dg, lp};
}
function glass(midi, t0 = 0, vel = 0.5, pan = 0) {
  if (!ac || !soundOn) return;
  const t = ac.currentTime + t0, f0 = hz(midi), bus = ac.createGain(), p = ac.createStereoPanner(); p.pan.value = pan; bus.connect(p); p.connect(out); p.connect(rev);
  // strike: a few ms of bright noise
  const nb = ac.createBuffer(1, 512, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < 512; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 60);
  const ns = ac.createBufferSource(); ns.buffer = nb; const nf = ac.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = f0 * 4; nf.Q.value = 2; const ng = ac.createGain(); ng.gain.value = vel * 0.25; ns.connect(nf); nf.connect(ng); ng.connect(bus); ns.start(t);
  // modes of a wine glass, each a beating pair
  for (const [ratio, amp, dec] of [[1, 1, 4.2], [2.32, 0.42, 2.0], [4.25, 0.22, 0.9], [6.63, 0.09, 0.45]]) for (const beat of [-0.7, 0.7]) {
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f0 * ratio + beat * ratio;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * amp * 0.07, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dec + 0.05);
  }
}
function harmonica(notes, dur = 3.2) {
  if (!ac || !soundOn) return;
  notes.forEach((m, i) => {
    const t = ac.currentTime + i * 0.35, o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), vib = ac.createOscillator(), vg = ac.createGain();
    o.frequency.value = hz(m); o2.frequency.value = hz(m) * 2.005; vib.frequency.value = 5; vg.gain.value = 3; vib.connect(vg); vg.connect(o.frequency);
    const g2 = ac.createGain(); g2.gain.value = 0.18; o2.connect(g2); g2.connect(g); o.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.6); g.gain.setValueAtTime(0.05, t + dur - 1); g.gain.linearRampToValueAtTime(0, t + dur);
    g.connect(out); g.connect(rev); [o, o2, vib].forEach(x => { x.start(t); x.stop(t + dur + 0.1); });
  });
}
const droneTo = (v, s, f) => { if (!drone) return; const t = ac.currentTime; drone.g.gain.cancelScheduledValues(t); drone.g.gain.setValueAtTime(drone.g.gain.value, t); drone.g.gain.linearRampToValueAtTime(v, t + s); if (f) drone.lp.frequency.linearRampToValueAtTime(f, t + s); };

/* ---------- the sequence ---------- */
const hint = document.getElementById('hint'), tally = [...document.querySelectorAll('.tally i')], bNext = document.getElementById('bNext');
const WAKE_ORDER = [2, 1, 3];
let state = 'dark', solvedAt = -1, lantIdx = 0, timer = null, breath = 0, district = -1;
const woke = new Map(); // house index -> time it woke
const toneOf = cell => DORIAN[3 + board.reg[cell] % 9];
function setHint(t, hold = 0) { hint.textContent = t; hint.style.opacity = 1; if (hold) setTimeout(() => { if (hint.textContent === t) hint.style.opacity = 0; }, hold); }
function reset() {
  board = newBoard(lantIdx * 17 + 3); litSet = new Set(); paintFaces();
  state = 'dark'; solvedAt = -1;
  setHint(lantIdx === 0 ? 'Tap the lantern to light it' : 'Tap the lantern to light it');
}
function light() {
  if (state !== 'dark') return;
  audio(); if (ac?.state === 'suspended') ac.resume();
  state = 'lighting'; hint.style.opacity = 0;
  let i = 0; const step = reduced ? 70 : 170;
  timer = setInterval(() => {
    const cell = board.lights[i++]; litSet.add(cell); paintFaces();
    glass(toneOf(cell), 0, 0.42, (board.topo.face(cell) - 1.5) * 0.3);
    breath = 0.25;
    if (i >= board.lights.length) { clearInterval(timer); solved(); }
  }, step);
}
function solved() {
  state = 'solved'; solvedAt = performance.now(); breath = 1;
  const root = DORIAN[3]; [0, 4, 7].forEach((d, i) => glass(root + d + (i === 2 ? 2 : 0), 0.18 + i * 0.07, 0.55, (i - 1) * 0.4));
  droneTo(0.5, 1.5, 820);
  const h = WAKE_ORDER[lantIdx];
  if (h !== undefined) setTimeout(() => wake(h), 1500);
  tally[lantIdx]?.classList.add('on');
  lantIdx++;
  if (lantIdx === 3) { bNext.textContent = 'Wake Naustene'; setTimeout(() => setHint('Three lanterns lit. The district is ready.'), 2600); }
  else setTimeout(() => setHint('A house wakes. Its light stays.', 3200), 2600);
}
function wake(i) { if (!woke.has(i)) woke.set(i, performance.now()); }
function wakeDistrict() {
  if (district > 0) return;
  hint.style.opacity = 0; droneTo(0.0, 0.35);
  setTimeout(() => {
    district = performance.now();
    houses.forEach((_, i) => setTimeout(() => wake(i), 250 * i));
    droneTo(0.7, 3, 1100);
    harmonica([62, 69, 74, 76], 4.2);
    [86, 83, 81, 79, 76, 74].forEach((m, k) => glass(m, 0.9 + k * 0.16, 0.25, Math.sin(k) * 0.6));
    setTimeout(() => setHint('Naustene is awake'), 3600);
  }, reduced ? 0 : 450);
  bNext.textContent = 'Start over';
}
bNext.onclick = () => {
  if (state === 'lighting') return;
  audio();
  if (bNext.textContent === 'Start over') { location.reload(); return; }
  if (lantIdx >= 3) { wakeDistrict(); return; }
  if (state === 'dark') { light(); return; }
  glass(74, 0, 0.2); reset();
};
const bSound = document.getElementById('bSound');
bSound.onclick = () => { soundOn = !soundOn; bSound.textContent = soundOn ? 'Sound on' : 'Sound off'; if (out) out.gain.value = soundOn ? 0.9 : 0; if (soundOn) audio(); };

/* ---------- input: drag the street to look, drag the lantern to turn it, tap to light ---------- */
const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
let drag = null, yaw = 0;
const hitsLantern = e => { pt.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(pt, camera); return ray.intersectObject(lantern, true).length > 0; };
canvas.addEventListener('pointerdown', e => { drag = {x: e.clientX, lant: hitsLantern(e), yaw, vx: view.tx, moved: false}; });
canvas.addEventListener('pointermove', e => {
  if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 6) drag.moved = true; if (!drag.moved) return;
  if (drag.lant) yaw = drag.yaw + dx * 0.009; else view.tx = Math.max(-5, Math.min(5, drag.vx - dx * 0.012));
});
canvas.addEventListener('pointerup', () => { if (drag && !drag.moved && state === 'dark') light(); drag = null; });

/* ---------- loop ---------- */
reset();
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime, now = performance.now();
  // camera: one slow settle on load, then follows the drag; near layers slide more than far ones
  view.intro = Math.min(1, view.intro + dt / (reduced ? 0.01 : 3.2));
  view.x += (view.tx - view.x) * Math.min(1, dt * 4);
  const dIn = view.dist * (1 + 0.12 * (1 - ease(view.intro))), dist = district > 0 ? dIn * (1 + 0.05 * ease((now - district) / 4000)) : dIn;
  camera.position.set(view.x, 2.6 + 0.6 * (1 - ease(view.intro)), CENTER.z + dist * 0.92);
  camera.lookAt(view.x * 0.55, 1.75, -3);
  // lantern light: cells brighten the glass only; the street gets the pattern on the solve
  const since = solvedAt > 0 ? (now - solvedAt) / 1000 : -1;
  const open = since < 0 ? 0 : ease((since - 0.35) / 1.3), flick = 0.93 + 0.04 * Math.sin(t * 12.7) + 0.03 * Math.sin(t * 7.1);
  const glassGlow = state === 'dark' ? 0.04 : state === 'lighting' ? 0.12 + 0.35 * litSet.size / board.lights.length : 0.5 + open * 0.7;
  faces.forEach((f, i) => { f.mat.emissiveIntensity = glassGlow; f.spot.visible = open > 0.001; f.spot.intensity = open * 26 * flick * (i === 0 ? 0.3 : 1); });
  flameLight.intensity = (state === 'dark' ? 0.05 : 0.5 + open * 2) * flick;
  flame.material.opacity = state === 'dark' ? 0.12 : 0.6 + open * 0.4;
  breath = Math.max(0, breath - dt * 2.2);
  const s = 1 + 0.035 * Math.sin(Math.min(1, 1 - breath) * Math.PI) * (breath > 0 ? 1 : 0);
  lantern.scale.setScalar(s); flame.scale.set(0.28 + open * 0.1, 0.42 + open * 0.16 + 0.02 * Math.sin(t * 11), 1);
  if (!drag || !drag.lant) yaw += (0 - yaw) * Math.min(1, dt * 0.6);
  lantern.rotation.y = yaw;
  // houses that woke stay awake: windows warm one by one, a pool of light on the snow, smoke
  houses.forEach((h, i) => {
    const w0 = woke.get(i); const k = w0 ? (now - w0) / 1000 : -1;
    h.windows.forEach(w => { const on = k < 0 ? 0 : ease((k - w.d * 0.9) / 0.6); w.mat.emissiveIntensity = on * (1.5 + 0.12 * Math.sin(t * 3 + w.f)); });
    h.pool.material.opacity = k < 0 ? 0 : ease(k / 1.6) * 0.16;
    h.warm = k < 0 ? 0 : ease((k - 0.8) / 2);
  });
  puffs.forEach(p => { const u = p.userData; u.l = (u.l + dt * 0.11) % 1; p.position.set(u.c.x + u.l * 0.6 + Math.sin(u.l * 5) * 0.08, u.c.y + u.l * 1.8, u.c.z); p.scale.setScalar(0.16 + u.l * 0.42); p.material.opacity = Math.sin(u.l * Math.PI) * 0.4 * (u.h.warm || 0); });
  // district: far shore lights, the tissue aurora lifting into place
  const dk = district > 0 ? (now - district) / 1000 : -1;
  farLights.mat.opacity = dk < 0 ? 0 : ease((dk - 0.6) / 2);
  aurora.material.opacity = dk < 0 ? 0 : ease((dk - 1.2) / 3) * 0.7;
  aurora.position.y = 11.5 + (dk < 0 ? -1.5 : -1.5 * (1 - ease((dk - 1.2) / 3.5)));
  if (dk >= 0) { const pa = auroraGeo.attributes.position; for (let i = 0; i < pa.count; i++) { const x = auroraBase[i * 3], y = auroraBase[i * 3 + 1]; pa.setZ(i, Math.sin(x * 0.25 + t * 0.35) * 1.2 + Math.sin(x * 0.7 - t * 0.2) * 0.3); pa.setY(i, y + Math.sin(x * 0.15 + t * 0.25) * 0.6 * (y > 0 ? 1 : 0.6)); } pa.needsUpdate = true; }
  // snow: cut paper flakes, tumbling slowly
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  fl.forEach((f, i) => { f.y -= f.v * dt * (reduced ? 0.3 : 1) * (dk > 0 ? 0.6 : 1); if (f.y < 0) f.y = 9; f.r += dt * f.v; e.set(f.r, f.r * 0.7, 0); q.setFromEuler(e); ps.set(f.x + Math.sin(t * 0.4 + i) * 0.2, f.y, f.z); sc.setScalar(f.s); m4.compose(ps, q, sc); flakes.setMatrixAt(i, m4); });
  flakes.instanceMatrix.needsUpdate = true;
  bloom.strength = 0.35 + open * 0.1;
  composer.render();
}
frame();
window.__p2 = {light, next: () => bNext.onclick(), district: () => { lantIdx = 3; [0, 1, 2].forEach(i => { tally[i].classList.add('on'); }); wakeDistrict(); }, state: () => ({state, lantIdx, woke: [...woke.keys()]})};
