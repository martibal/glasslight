// Glasslight P3 r2 — creative quality reference for Q01–Q06 in The Quay.
// Everything on screen and in the speakers is produced by the P3 package (SVG diorama, generated
// textures, generated sound). Boards, givens, onboarding text and hints come read-only from production
// at f1/p3-foundation (P3 manifest l001/l002/l003/l013/l101/l106, getP3Hint, onboardingFor). Nothing here
// looks up a stored solution for the player; only the Master review jump uses it.
//
// Q01–Q03  three 4x4 panes, each set into the three-sided first lantern; each wakes part of the
//          Lanternmaker's house; Q03 finishes the lantern and it lights the street (milestone 1).
// Q04      the quay lantern opposite: three separate faces, turn it.
// Q05      the first joined lantern: light reaches round the corner. In Focus the neighbour panes
//          swing open on their hinges so cause, corner and affected pane are read as one relation.
// Q06      a joined lantern on your own; the Quay's first evening (milestone 2), one window left dark.
import * as THREE from 'three';
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {createTopology, solutionCells} from '@gl/engine/index.js';
import {P3} from '@gl/levels/p3-manifest.js';
import {onboardingFor} from '@gl/gameplay/p3-onboarding.js';
import {getP3Hint} from '@gl/gameplay/p3-hint.js';
import {conflicts, completedFace, isSolved} from '@gl/gameplay/board-state.ts';
import DIO from '@p3/diorama/quay-street/diorama.json';
import MOTION from '@p3/motion/motion.json';
import GLASSMETA from '@p3/glass/glass.json';
import SPRITE from '@p3/icons/sprite.svg?raw';

const svgs = import.meta.glob('@p3/diorama/quay-street/*.svg', {query: '?raw', import: 'default', eager: true});
const tex = import.meta.glob(['@p3/lite/glass/*/*.jpg', '@p3/frost/frost_[0-3]_*.png', '@p3/lite/paper/*.jpg'], {query: '?url', import: 'default', eager: true});
const snd = import.meta.glob(['@p3/audio/mp3/*.mp3', '!**/demo_*', '!**/*_rr1.mp3'], {query: '?url', import: 'default', eager: true});
const T = key => Object.entries(tex).find(([k]) => k.endsWith(key))[1];
document.getElementById('sprite').innerHTML = SPRITE;

/* ---------------------------------------------------------------- settings (remembered, never required) */
const SETTINGS_KEY = 'glasslys-p3-settings';
const settings = {sfx: true, music: true, haptics: true, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches};
try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) { /* storage unavailable */ }
const saveSettings = () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ } };
const reduced = () => settings.reduced;

const GLASS_KEYS = Object.keys(GLASSMETA);
const lerp = (a, b, t) => a + (b - a) * t, clamp01 = v => Math.max(0, Math.min(1, v));
function bezier([x1, y1, x2, y2]) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t, dX = t => (3 * ax * t + 2 * bx) * t + cx;
  return x => { let t = x; for (let i = 0; i < 6; i++) { const d = dX(t); if (Math.abs(d) < 1e-6) break; t -= (X(t) - x) / d; } return Y(clamp01(t)); };
}
const CURVE = Object.fromEntries(Object.entries(MOTION.curves).filter(([, c]) => c.type === 'cubic-bezier').map(([k, c]) => [k, bezier(c.p)]));
const spring = k => 1 - Math.exp(-6 * k) * Math.cos(9 * k);   // settle: one soft overshoot

/* ---------------------------------------------------------------- renderer */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(DIO.fog.color, DIO.fog.near, DIO.fog.far);
const ENV = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;   // glass and iron only
const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 200);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.5, 0.88);
composer.addPass(bloom); composer.addPass(new OutputPass());
let portrait = true;
function resize() { const w = innerWidth, h = innerHeight; portrait = h > w * 1.2; renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const loader = new THREE.TextureLoader();
const loadTex = (url, srgb = true, rep = 1) => { const t = loader.load(url); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4; return t; };

/* ---------------------------------------------------------------- the paper diorama */
const FIBRE = loadTex(T('paper/fibre.jpg'), false, 0.45), PNORM = loadTex(T('paper/normal.jpg'), false, 0.45);
const mats = new Map();
const paper = (color, extra = {}) => { const k = color + JSON.stringify(extra); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({color, map: FIBRE, normalMap: PNORM, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.95, ...extra})); return mats.get(k); };
const EDGE = new THREE.MeshStandardMaterial({color: '#f3ece0', roughness: 1});
const svgLoader = new SVGLoader();
const tiers = {};          // tier id -> [{pivot, mesh, anim, hinge, emissive}]
let sheetCount = 0, mergedCalls = 0;
function buildLayer(svgText) {
  const data = svgLoader.parse(svgText), groups = new Map();
  for (const path of data.paths) {
    const node = path.userData.node;
    if (!node.hasAttribute('data-z')) continue;
    const A = k => node.getAttribute('data-' + k);
    const z = +A('z'), depth = +A('depth'), tier = A('tier'), color = node.getAttribute('fill'), role = A('role');
    const shadow = A('shadow') === '1', emissive = node.hasAttribute('data-emissive'), ground = A('plane') === 'ground';
    const shapes = SVGLoader.createShapes(path).map(s => {
      const conv = pts => pts.map(p => new THREE.Vector2(p.x / 100, -p.y / 100));
      const sh = new THREE.Shape(conv(s.getPoints(8))); sh.holes = s.holes.map(h => new THREE.Path(conv(h.getPoints(8)))); return sh;
    });
    if (!shapes.length) continue;
    const geo = new THREE.ExtrudeGeometry(shapes, {depth, bevelEnabled: false, curveSegments: 8});
    geo.translate(0, 0, z); if (ground) geo.rotateX(-Math.PI / 2); sheetCount++;
    if (tier || role === 'moon') {
      const mat0 = role === 'moon' ? paper('#efe6cf', {emissive: new THREE.Color('#efe6cf'), emissiveIntensity: 0.5, fog: false}) : emissive ? new THREE.MeshStandardMaterial({color, map: FIBRE, emissive: new THREE.Color(color), emissiveIntensity: 0, roughness: 0.9}) : paper(color);
      const m = new THREE.Mesh(geo, [mat0, EDGE]); m.castShadow = shadow; m.receiveShadow = true;
      if (!tier) { scene.add(m); continue; }
      geo.computeBoundingBox(); const bb = geo.boundingBox, hinge = A('hinge') || 'bottom', anim = A('anim') || 'pop';
      const px = hinge === 'left' ? bb.min.x : hinge === 'right' ? bb.max.x : (bb.min.x + bb.max.x) / 2, py = hinge === 'top' ? bb.max.y : hinge === 'bottom' ? bb.min.y : (bb.min.y + bb.max.y) / 2;
      const pivot = new THREE.Group(); pivot.position.set(px, py, z); geo.translate(-px, -py, -z); pivot.add(m); scene.add(pivot);
      const d = {pivot, mesh: m, anim, hinge, emissive, at: -1};
      setTier(d, 0); (tiers[tier] ||= []).push(d);
      continue;
    }
    const key = color + '|' + (shadow ? 1 : 0); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(geo);
  }
  for (const [key, geos] of groups) { const [color, sh] = key.split('|'), m = new THREE.Mesh(mergeGeometries(geos, true), [paper(color), EDGE]); m.castShadow = sh === '1'; m.receiveShadow = true; scene.add(m); mergedCalls++; }
}
// a tier element at progress k (0 = before the change, 1 = after): pop-ups fold up, shutters swing open
function setTier(d, k) {
  const p = d.pivot;
  if (d.anim === 'open') { const a = THREE.MathUtils.degToRad(160) * CURVE.paper(k); p.rotation.set(0, d.hinge === 'left' ? -a : a, 0); return; }
  p.visible = k > 0.001;
  const e = d.hinge === 'top' ? spring(k) : CURVE.popup(k);
  if (d.hinge === 'bottom') p.rotation.set(Math.PI / 2 * (1 - e), 0, 0);
  else if (d.hinge === 'top') p.rotation.set(-Math.PI / 2 * (1 - e), 0, 0);
  else p.rotation.set(0, (d.hinge === 'left' ? -1 : 1) * Math.PI / 2 * (1 - e), 0);
}
Object.keys(svgs).sort().forEach(k => buildLayer(svgs[k]));
{ // sky card and the lying snow sheet
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, '#08111f'); gr.addColorStop(0.55, '#16294a'); gr.addColorStop(1, '#2f4f7c'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(233,226,211,${0.3 + Math.random() * 0.6})`; const r = Math.random() < 0.08 ? 1.8 : 0.8; g.fillRect(Math.random() * 1024, Math.random() * 600, r, r); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(130, 60), new THREE.MeshBasicMaterial({map: t, fog: false})); sky.position.set(0, 16, -30); scene.add(sky);
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(80, 44), paper(DIO.ground.color)); gnd.rotation.x = -Math.PI / 2; gnd.position.set(0, 0, 8); gnd.receiveShadow = true; scene.add(gnd);
}

/* ---------------------------------------------------------------- windows, pools, smoke, far shore, aurora */
const mkTex = draw => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); return new THREE.CanvasTexture(c); };
const POOL = mkTex(g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,214,150,1)'); r.addColorStop(0.5, 'rgba(255,190,120,.35)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const PUFF = mkTex(g => { g.fillStyle = '#dfe7f2'; g.beginPath(); for (const [x, y, r] of [[0.5, 0.55, 0.26], [0.32, 0.6, 0.18], [0.68, 0.6, 0.18], [0.45, 0.38, 0.2]]) { g.moveTo(x * 128 + r * 128, y * 128); g.arc(x * 128, y * 128, r * 128, 0, 7); } g.fill(); });
const houses = {};
for (const [id, h] of Object.entries(DIO.houses)) {
  const rec = {id, windows: [], pool: null, puffs: [], lit: 0, wokeAt: -1, smokeAt: -1, x: h.x, z: h.z};
  [...h.windows].sort((a, b) => a.order - b.order).forEach(w => {
    const [x, y, ww, hh] = w.rect, mat = new THREE.MeshStandardMaterial({color: '#0b1320', emissive: new THREE.Color('#ffb866'), emissiveIntensity: 0, roughness: 1, fog: id !== 'far-shore'});
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ww, hh), mat); m.position.set(x + ww / 2, y + hh / 2, w.z); scene.add(m);
    rec.windows.push({mat, onAt: -1, f: Math.random() * 6});
  });
  if (h.transom) { const [x, y, ww, hh] = h.transom.rect, mat = new THREE.MeshStandardMaterial({color: '#0b1320', emissive: new THREE.Color(h.transom.glass), emissiveIntensity: 0}); const m = new THREE.Mesh(new THREE.PlaneGeometry(ww, hh), mat); m.position.set(x + ww / 2, y + hh / 2, h.transom.z); scene.add(m); rec.transom = {mat, onAt: -1, f: 0}; }
  if (id !== 'far-shore') { const m = new THREE.Mesh(new THREE.PlaneGeometry(h.w * 1.05, 2.2), new THREE.MeshBasicMaterial({map: POOL, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending})); m.rotation.x = -Math.PI / 2; m.position.set(h.x, 0.012, h.z + 1.2); scene.add(m); rec.pool = m; }
  for (const c of h.chimneys || []) for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: PUFF, transparent: true, opacity: 0, depthWrite: false})); s.userData = {c, l: i / 5}; scene.add(s); rec.puffs.push(s); }
  houses[id] = rec;
}
const now = () => performance.now();
function lightWindows(id, n, delay = 0, gap = 120) { const h = houses[id]; for (let i = h.lit; i < Math.min(n, h.windows.length); i++) h.windows[i].onAt = now() + delay + (i - h.lit) * gap; h.lit = Math.max(h.lit, Math.min(n, h.windows.length)); }
function wakeHouse(id, delay = 0) { const h = houses[id]; lightWindows(id, 99, delay); if (h.transom) h.transom.onAt = now() + delay + 900; h.wokeAt = now() + delay; h.smokeAt = now() + delay + 2000; }
function revealTier(id, delay = 0, gap = 140) { (tiers[id] || []).forEach((d, i) => { d.at = now() + delay + i * gap; }); }
const auroraTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); let s = 77; const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let x = 0; x < 512; x += 2) { const t = x / 512, col = new THREE.Color('#5CF2B0').lerp(new THREE.Color('#8D6BFF'), 0.5 + 0.5 * Math.sin(t * 6.5)); const len = 512 * (0.45 + 0.3 * Math.sin(t * 23) * Math.sin(t * 7) + rnd() * 0.12), a = 0.55 + 0.45 * Math.sin(t * 40 + rnd());
    const gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.75, col.clone().multiplyScalar(a).getStyle()); gr.addColorStop(1, col.clone().multiplyScalar(a * 0.6).getStyle()); g.fillStyle = gr; g.fillRect(x, 51, 2, len); }
  return new THREE.CanvasTexture(c); })();
const auroraGeo = new THREE.PlaneGeometry(36, 3.2, 90, 4), auroraBase = auroraGeo.attributes.position.array.slice();
const aurora = new THREE.Mesh(auroraGeo, new THREE.MeshBasicMaterial({map: auroraTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false}));
aurora.position.set(0, 11.5, -19); scene.add(aurora);
let milestoneAt = -1;

/* ---------------------------------------------------------------- cold light */
const hemi = new THREE.HemisphereLight('#45679c', '#121a28', 0.55); scene.add(hemi);
const moon = new THREE.DirectionalLight('#b4c8ea', 1.0); moon.position.set(-7, 11, 9); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
Object.assign(moon.shadow.camera, {left: -14, right: 14, top: 10, bottom: -4, near: 1, far: 40}); moon.shadow.bias = -0.0008; scene.add(moon);

/* ---------------------------------------------------------------- glass images and frost growth frames */
const IMG = {}, imgReady = [];
const loadImg = (k, url) => imgReady.push(new Promise(res => { const im = new Image(); im.onload = () => { IMG[k] = im; res(); }; im.src = url; }));
GLASS_KEYS.forEach(k => { loadImg(k + ':a', T(`glass/${k}/albedo.jpg`)); loadImg(k + ':n', T(`glass/${k}/normal.jpg`)); });
for (let v = 0; v < 4; v++) { loadImg('fa' + v, T(`frost/frost_${v}_alpha.png`)); loadImg('fg' + v, T(`frost/frost_${v}_growth.png`)); }
const FROST = [];
function buildFrost() {
  for (let v = 0; v < 4; v++) {
    const get = im => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, 256, 256).data; };
    const a = get(IMG['fa' + v]), gr = get(IMG['fg' + v]); FROST[v] = [];
    for (let s = 0; s < 8; s++) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), id = g.createImageData(256, 256), lim = (s + 1) / 8 * 255;
      for (let i = 0; i < 65536; i++) { id.data[i * 4] = 232; id.data[i * 4 + 1] = 242; id.data[i * 4 + 2] = 255; id.data[i * 4 + 3] = gr[i * 4] <= lim ? a[i * 4] : 0; } g.putImageData(id, 0, 0); FROST[v].push(c); }
  }
}

/* ---------------------------------------------------------------- boards (engine read-only) */
function makeBoard(pos) {
  const b = pos.board, topo = createTopology(b.k, b.n, !!b.open), reg = b.reg, NR = Math.max(...reg) + 1, adj = Array.from({length: NR}, () => new Set());
  for (let c = 0; c < topo.N; c++) for (const o of topo.nb[c]) if (reg[o] !== reg[c] && reg[o] >= 0 && reg[c] >= 0) adj[reg[c]].add(reg[o]);
  const col = new Array(NR).fill(-1);
  for (let r = 0; r < NR; r++) { const used = new Set([...adj[r]].map(q => col[q])); let c = (r * 3 + pos.id.charCodeAt(2)) % 8; while (used.has(c)) c = (c + 1) % 8; col[r] = c; }
  const given = new Set(b.given || []), cells = new Array(topo.N).fill(0); given.forEach(i => { cells[i] = 3; });
  // sol is kept only for the Master review jump; the player never sees it (hints come from getP3Hint)
  return {k: b.k, n: b.n, topo, reg, cons: b.cons || [], given, sol: solutionCells(topo, b.sol), cells, anim: new Array(topo.N).fill(1), color: col, history: [], satisfied: new Set(), facesDone: new Set(), solved: false};
}

/* ---------------------------------------------------------------- lanterns */
const iron = new THREE.MeshStandardMaterial({color: '#2b2622', metalness: 0.75, roughness: 0.42, envMap: ENV, envMapIntensity: 0.35});
const brass = new THREE.MeshStandardMaterial({color: '#b98a45', metalness: 0.85, roughness: 0.32, envMap: ENV, envMapIntensity: 0.5});
const lanterns = DIO.lanterns.map((def, li) => {
  const K = def.faces, W = def.face_size, HALF = W / 2, STEP = Math.PI * 2 / K;
  const A = W / (2 * Math.tan(Math.PI / K)), R = W / (2 * Math.sin(Math.PI / K));   // apothem (face distance) and corner radius
  const C = new THREE.Vector3(...def.center), g = new THREE.Group(); g.position.copy(C); scene.add(g);
  const postH = C.y - HALF - 0.12;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, postH, 12), iron); post.position.set(C.x, postH / 2, C.z); post.castShadow = true; scene.add(post);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, 0.12, 12), iron); foot.position.set(C.x, 0.06, C.z); scene.add(foot);
  for (let i = 0; i < K; i++) { const a = (i + 0.5) * STEP, p = new THREE.Mesh(new THREE.BoxGeometry(0.032, W + 0.06, 0.032), iron); p.position.set(Math.sin(a) * R, 0, Math.cos(a) * R); p.rotation.y = a; p.castShadow = true; g.add(p); }
  const prism = (r, h, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, K, 1, false, Math.PI / K), iron); m.position.y = y; m.castShadow = true; g.add(m); };
  prism(R + 0.05, 0.045, -HALF - 0.035); prism(R + 0.07, 0.03, HALF + 0.03); prism(R * 0.35, 0.05, -HALF - 0.08);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(R * 1.22, 0.24, K, 1, true, Math.PI / K), iron); cap.position.y = HALF + 0.16; cap.castShadow = true; g.add(cap);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 8, 20), iron); ring.position.y = HALF + 0.35; g.add(ring);
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), brass); fin.position.y = HALF + 0.29; g.add(fin);
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({map: POOL, color: '#FFD9A0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); flame.scale.set(0.2, 0.3, 1); g.add(flame);
  const flameLight = new THREE.PointLight('#FFD9A0', 0.2, 4, 2); g.add(flameLight);
  const hinges = [];
  const hingeMat = brass.clone(); hingeMat.emissive = new THREE.Color('#ffcf8a'); hingeMat.emissiveIntensity = 0;
  for (let i = 0; i < K; i++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, W * 0.98, 8), hingeMat); h.visible = false; g.add(h); hinges.push(h); }
  const faces = [];
  for (let f = 0; f < K; f++) {
    const mk = s => { const c = document.createElement('canvas'); c.width = c.height = s; return c; };
    const cv = mk(512), nv = mk(512), pv = mk(256);
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const nmap = new THREE.CanvasTexture(nv), pmap = new THREE.CanvasTexture(pv); pmap.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({map, emissiveMap: map, emissive: new THREE.Color('#fff'), emissiveIntensity: 0.25, normalMap: nmap, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.12, envMap: ENV, envMapIntensity: 0.25, side: THREE.DoubleSide});
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, W), mat); mesh.userData = {li, f}; mesh.visible = false; g.add(mesh);
    const spot = new THREE.SpotLight('#fff1dc', 0, 26, Math.atan2(HALF, A) * 0.98, 0.12, 1.4);
    spot.map = pmap; spot.castShadow = false; spot.shadow.mapSize.set(512, 512); spot.shadow.bias = -0.002; spot.shadow.camera.near = 0.2; spot.visible = false;
    const tgt = new THREE.Object3D(); const a = f * STEP; tgt.position.set(Math.sin(a) * 2, -0.45, Math.cos(a) * 2); g.add(spot, tgt); spot.target = tgt;
    faces.push({cv, nv, pv, map, nmap, pmap, mat, mesh, spot, bind: null, seat: 1, unfold: 0, proj: 0});
  }
  return {def, li, K, STEP, A, R, g, hingeMat, C, W, HALF, faces, hinges, flame, flameLight, yaw: 0, yawFrom: 0, yawTo: 0, yawAt: -1e9, yawDur: 450, spinAt: -1, projectAt: -1, permanent: 0, breath: 0};
});

/* ---------------------------------------------------------------- quests Q01–Q06 */
// Presentation per production position. Boards, givens and texts are production's; this table only says
// where each position lives in the street and what its permanent world change looks like.
const STAGING = {
  Q01: {li: 0, lf: 0, music: 1, world: () => { revealTier('h3-q01', 450); lightWindows('h3', 1, 900); }, say: 'A star in the Lanternmaker\'s window', l5: 'level5_small'},
  Q02: {li: 0, lf: 1, music: 1, world: () => { revealTier('h3-q02', 450, 90); lightWindows('h3', 4, 1500, 180); }, say: 'The shutters open', l5: 'level5_small'},
  Q03: {li: 0, lf: 2, music: 2, lanternDone: true, big: true, world: () => { wakeHouse('h3', 450); revealTier('h3-q03', 900, 130); }, say: 'The first lantern is whole. The Lanternmaker\'s house wakes.', l5: 'level5_house'},
  Q04: {li: 1, music: 2, world: () => {}, say: 'The quay lantern answers', l5: 'level5_small'},
  Q05: {li: 2, music: 3, world: () => { wakeHouse('h4', 450); revealTier('h4-q05', 900, 140); }, say: 'The bakery is awake', l5: 'level5_house', bell: true},
  Q06: {li: 3, music: 3, big: true, milestone: true, world: () => { wakeHouse('h2', 450); revealTier('h2-q06', 900, 140); milestone(); }, say: 'The Quay\'s first evening', l5: null},
};
const QUESTS = P3.map(pos => {
  const st = STAGING[pos.id], b = pos.board;
  return {...st, id: pos.id, name: pos.title, pos, board: makeBoard(pos), joined: b.k > 1 && !b.open, faces: b.k === 1 ? [st.lf] : Array.from({length: b.k}, (_, f) => f),
    lightFirst: pos.id === 'Q01'};   // contextual first action: frost is introduced by Q02, so Q01's tap lights directly
});
let qi = 0;
const quest = () => QUESTS[qi];
function bindQuest(q) {
  const L = lanterns[q.li];
  q.faces.forEach((lf, bf) => { const F = L.faces[lf]; F.bind = {q, bf}; F.mesh.visible = true; redraw(q.li, lf); });
}

/* ---------------------------------------------------------------- drawing a pane */
function neighbourAcross(B, i, side) {
  const t = B.topo, f = t.face(i);
  return t.orth[i].find(j => t.face(j) !== f && (side > 0 ? t.col(j) === 0 : t.col(j) === B.n - 1));
}
function drawFace(li, lf) {
  const L = lanterns[li], F = L.faces[lf]; if (!F.bind || !FROST.length) return;
  const {q, bf} = F.bind, B = q.board, N = B.n, topo = B.topo, REG = B.reg, cells = B.cells;
  const g = F.cv.getContext('2d'), n = F.nv.getContext('2d'), p = F.pv.getContext('2d');
  const S = 512, m = 14, cs = (S - 2 * m) / N, k = 256 / S;
  const conf = new Set(conflicts(topo, REG, cells).flatMap(([a, b]) => [a, b]));
  const lit = cells.flatMap((v, j) => v === 3 ? [j] : []), spill = new Set(lit.flatMap(j => topo.nb[j]).filter(j => cells[j] !== 3));
  g.fillStyle = '#16120e'; g.fillRect(0, 0, S, S); n.fillStyle = '#8080ff'; n.fillRect(0, 0, S, S); p.fillStyle = '#000'; p.fillRect(0, 0, 256, 256);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const i = bf * N * N + r * N + c, reg = REG[i], x = m + c * cs, y = m + r * cs;
    if (reg < 0) { g.fillStyle = '#0d0b09'; g.fillRect(x, y, cs, cs); continue; }
    const key = GLASS_KEYS[B.color[reg]], sx = ((bf * N + c) * 97) % 410, sy = (r * 97) % 410;
    g.drawImage(IMG[key + ':a'], sx, sy, 100, 100, x, y, cs, cs); n.drawImage(IMG[key + ':n'], sx, sy, 100, 100, x, y, cs, cs);
    p.globalAlpha = 0.5; p.drawImage(IMG[key + ':a'], sx, sy, 100, 100, x * k, y * k, cs * k, cs * k); p.globalAlpha = 1;
    // unlit glass is deep and dark; light, its spill and a satisfied region wake the colour (the restoration is in the glass itself)
    const sleep = cells[i] === 3 ? 0 : spill.has(i) ? 0.16 : B.satisfied.has(reg) ? 0.26 : 0.44;
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#bdb19c'; g.fillRect(x, y, cs, cs); g.globalCompositeOperation = 'source-over';
    g.fillStyle = `rgba(9,13,22,${sleep})`; g.fillRect(x, y, cs, cs);
    const a = B.anim[i];
    if (cells[i] === 3) { const core = lerp(0.12, 0.62, CURVE.lift(a)) * cs; for (const [ctx, s] of [[g, 1], [p, k]]) { const gr = ctx.createRadialGradient((x + cs / 2) * s, (y + cs / 2) * s, 0, (x + cs / 2) * s, (y + cs / 2) * s, core * s); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(0.35, '#ffe6b8'); gr.addColorStop(1, 'rgba(255,220,160,0)'); ctx.fillStyle = gr; ctx.fillRect(x * s, y * s, cs * s, cs * s); } }
    else if (spill.has(i)) { g.fillStyle = 'rgba(255,214,150,0.13)'; g.fillRect(x, y, cs, cs); }   // light reaching a neighbour: it cannot hold a light
    if (cells[i] === 1) { const fr = FROST[i % 4][Math.min(7, Math.floor(CURVE.lift(a) * 7.999))]; g.globalAlpha = 0.92; g.drawImage(fr, x, y, cs, cs); g.globalAlpha = 1; g.fillStyle = 'rgba(220,234,255,0.18)'; g.fillRect(x, y, cs, cs); p.globalAlpha = 0.6; p.drawImage(fr, x * k, y * k, cs * k, cs * k); p.globalAlpha = 1; }
    if (B.given.has(i)) { g.strokeStyle = '#c9a15a'; g.lineWidth = 4; g.beginPath(); g.arc(x + cs / 2, y + cs / 2, cs * 0.36, 0, 7); g.stroke(); g.fillStyle = '#c9a15a'; for (let k2 = 0; k2 < 4; k2++) { const an = k2 * Math.PI / 2 + Math.PI / 4; g.beginPath(); g.arc(x + cs / 2 + Math.cos(an) * cs * 0.36, y + cs / 2 + Math.sin(an) * cs * 0.36, 3, 0, 7); g.fill(); } }   // given: a brass collar, set by the maker
    if (conf.has(i)) { g.fillStyle = 'rgba(110,140,179,0.38)'; g.fillRect(x, y, cs, cs); g.strokeStyle = '#dfe8f5'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + cs * 0.2, y + cs * 0.8); g.lineTo(x + cs * 0.8, y + cs * 0.2); g.stroke(); }   // conflict: crack line, not colour alone
    if (hint && hint.q === q && !hint.focus.has(i)) { g.fillStyle = 'rgba(8,12,20,0.55)'; g.fillRect(x, y, cs, cs); }
    if (hint && hint.q === q && hint.action && hint.action.cells.includes(i)) { g.strokeStyle = 'rgba(255,230,180,0.95)'; g.lineWidth = 5; g.setLineDash([10, 7]); g.strokeRect(x + 6, y + 6, cs - 12, cs - 12); g.setLineDash([]); }
    const ob = guide.q === q ? guide : null;
    if (ob && ob.cause === i) { g.strokeStyle = 'rgba(255,226,170,.95)'; g.lineWidth = 4; g.beginPath(); g.arc(x + cs / 2, y + cs / 2, cs * 0.44, 0, 7); g.stroke(); }
    if (ob && ob.target === i) { g.strokeStyle = 'rgba(214,232,255,.95)'; g.lineWidth = 4; g.setLineDash([8, 6]); g.strokeRect(x + 5, y + 5, cs - 10, cs - 10); g.setLineDash([]); g.fillStyle = 'rgba(214,232,255,.16)'; g.fillRect(x, y, cs, cs); }
    if (ob && ob.plain && ob.plain.includes(i) && cells[i] === 0) { g.strokeStyle = 'rgba(255,226,170,.85)'; g.lineWidth = 3; g.setLineDash([8, 6]); g.strokeRect(x + 5, y + 5, cs - 10, cs - 10); g.setLineDash([]); }
    if (kb.on && kb.i === i && mode === 'focus') { g.strokeStyle = '#F2D16B'; g.lineWidth = 6; g.strokeRect(x + 3, y + 3, cs - 6, cs - 6); }
  }
  // Q05: cause light and affected pane drawn as one beam running to the shared edge of the two panes
  if (guide.q === q && guide.cause !== undefined) {
    const fc = topo.face(guide.cause), ft = topo.face(guide.target), mid = j => m + topo.row(j) * cs + cs / 2, ctr = j => ({x: m + topo.col(j) * cs + cs / 2, y: mid(j)});
    const yEdge = (mid(guide.cause) + mid(guide.target)) / 2;
    if (fc === bf) beam(g, ctr(guide.cause), {x: S - m + 4, y: yEdge});
    if (ft === bf) beam(g, {x: m - 4, y: yEdge}, ctr(guide.target));
  }
  const came = (x1, y1, x2, y2, warm, w = 11) => {
    for (const [ctx, s] of [[g, 1], [p, k]]) { ctx.strokeStyle = ctx === p ? '#000' : warm ? '#7c6a52' : '#2e2e33'; ctx.lineWidth = w * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1 * s, y1 * s); ctx.lineTo(x2 * s, y2 * s); ctx.stroke(); }
    g.strokeStyle = warm ? 'rgba(255,220,170,.55)' : 'rgba(200,205,215,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x1 - 1, y1 - 1); g.lineTo(x2 - 1, y2 - 1); g.stroke();
    n.strokeStyle = '#8080ff'; n.lineWidth = w; n.beginPath(); n.moveTo(x1, y1); n.lineTo(x2, y2); n.stroke();
  };
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const i = bf * N * N + r * N + c, x = m + c * cs, y = m + r * cs, warm = B.satisfied.has(REG[i]);
    if (c < N - 1 && REG[i + 1] !== REG[i]) came(x + cs, y, x + cs, y + cs, warm && B.satisfied.has(REG[i + 1]));
    else if (c < N - 1) { g.strokeStyle = 'rgba(20,16,12,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + cs, y + 3); g.lineTo(x + cs, y + cs - 3); g.stroke(); }
    if (r < N - 1 && REG[i + N] !== REG[i]) came(x, y + cs, x + cs, y + cs, warm && B.satisfied.has(REG[i + N]));
    else if (r < N - 1) { g.strokeStyle = 'rgba(20,16,12,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 3, y + cs); g.lineTo(x + cs - 3, y + cs); g.stroke(); }
  }
  // frame: top and bottom always full lead; at a seam the lead is thin where a colour carries on round the corner
  g.strokeStyle = '#1c1a1a'; g.lineWidth = 16; g.beginPath(); g.moveTo(m - 6, m - 4); g.lineTo(S - m + 6, m - 4); g.moveTo(m - 6, S - m + 4); g.lineTo(S - m + 6, S - m + 4); g.stroke();
  for (const side of [-1, 1]) for (let r = 0; r < N; r++) {
    const i = bf * N * N + r * N + (side > 0 ? N - 1 : 0), j = q.joined ? neighbourAcross(B, i, side) : undefined;
    const carries = j !== undefined && REG[j] === REG[i], x = side > 0 ? S - m + 4 : m - 4, y0 = m + r * cs, y1 = y0 + cs;
    g.strokeStyle = carries ? '#6b5d48' : '#1c1a1a'; g.lineWidth = carries ? 4 : 16; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke();
    if (guide.q === q && guide.cause !== undefined && [guide.cause, guide.target].some(j => topo.face(j) === bf && topo.row(j) === r && (side > 0 ? topo.col(j) === N - 1 : topo.col(j) === 0))) { g.strokeStyle = '#e8b86a'; g.lineWidth = 8; g.beginPath(); g.moveTo(x, y0 + 4); g.lineTo(x, y1 - 4); g.stroke(); }   // the shared corner itself lights where the relation crosses it
    if (carries) { g.fillStyle = '#b98a45'; for (const yy of [y0 + cs * 0.3, y0 + cs * 0.7]) { g.beginPath(); g.arc(x, yy, 3.5, 0, 7); g.fill(); } }   // brass rivets: a continuing colour, not shown by colour alone
  }
  F.map.needsUpdate = F.nmap.needsUpdate = F.pmap.needsUpdate = true;
}
function beam(g, p0, p1) {
  const gr = g.createLinearGradient(p0.x, p0.y, p1.x, p1.y); gr.addColorStop(0, 'rgba(255,226,170,.95)'); gr.addColorStop(1, 'rgba(214,232,255,.95)');
  g.strokeStyle = 'rgba(8,10,16,.7)'; g.lineWidth = 10; g.lineCap = 'round'; g.setLineDash([2, 10]); g.beginPath(); g.moveTo(p0.x, p0.y); g.lineTo(p1.x, p1.y); g.stroke();
  g.strokeStyle = gr; g.lineWidth = 6; g.setLineDash([2, 10]); g.beginPath(); g.moveTo(p0.x, p0.y); g.lineTo(p1.x, p1.y); g.stroke(); g.setLineDash([]);
}
const dirty = new Set();
const redraw = (li, lf) => dirty.add(li * 4 + lf);
const redrawQuest = q => q.faces.forEach(lf => redraw(q.li, lf));

/* ---------------------------------------------------------------- sound: two buses, music in layers */
let ac = null, bus = {}, buf = {}, layers = {};
const DORIAN = [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81];
async function bytes(url) { if (!url.startsWith('data:')) return (await fetch(url)).arrayBuffer(); const b = atob(url.slice(url.indexOf(',') + 1)), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; }
async function audio() {
  if (ac) return;
  ac = new (window.AudioContext || window.webkitAudioContext)();
  const master = ac.createGain(); master.connect(ac.destination);
  for (const k of ['sfx', 'music']) { bus[k] = ac.createGain(); bus[k].gain.value = settings[k] ? 1 : 0; bus[k].connect(master); }
  await Promise.all(Object.entries(snd).map(async ([k, url]) => { const name = k.split('/').pop().replace('.mp3', ''); try { buf[name] = await ac.decodeAudioData(await bytes(url)); } catch (e) { /* skip */ } }));
  const start = ac.currentTime + 0.05;
  for (const [name, b] of [['ambience_quay_loop', 'sfx'], ['drone_quay_loop', 'music'], ['arps_quay_loop', 'music'], ['pad_quay_loop', 'music']]) {
    if (!buf[name]) continue; const s = ac.createBufferSource(); s.buffer = buf[name]; s.loop = true; const g = ac.createGain(); g.gain.value = 0; s.connect(g); g.connect(bus[b]); s.start(start); layers[name] = g;
  }
  applyMusic(1.5);
}
const dbg = db => Math.pow(10, db / 20);
function cue(name, gain = 1, delay = 0, b = 'sfx') { if (!ac || !buf[name]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[name]; g.gain.value = gain; s.connect(g); g.connect(bus[b]); s.start(ac.currentTime + delay); }
let duckDb = 0, hush = false;
function applyMusic(sec = 0.8) {
  if (!ac) return; const M = MOTION.modes[mode], t = ac.currentTime, lvl = quest().music, ramp = (g, v) => { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(v, t + sec); };
  if (layers.ambience_quay_loop) ramp(layers.ambience_quay_loop, dbg(M.ambience_db + 14));
  const base = hush ? 0.0001 : dbg(M.drone_db + 12 + duckDb);
  if (layers.drone_quay_loop) ramp(layers.drone_quay_loop, base);
  if (layers.arps_quay_loop) ramp(layers.arps_quay_loop, lvl >= 2 ? base * 1.1 : 0.0001);
  if (layers.pad_quay_loop) ramp(layers.pad_quay_loop, lvl >= 3 ? base * 1.2 : 0.0001);
}
const noteFor = (B, i) => 'glass_' + DORIAN[(B.reg[i] * 5) % 12] + '_rr0';
const vibrate = ms => { if (!settings.haptics) return; try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* none */ } };

/* ---------------------------------------------------------------- modes and camera */
let mode = 'discover', curFace = 0;
const cam = {pos: new THREE.Vector3(), look: new THREE.Vector3(), from: null, to: null, t0: 0, dur: 0};
function anchor(name) {
  const q = quest(), L = lanterns[q.li];
  if (name === 'focus') {
    const v = THREE.MathUtils.degToRad(camera.fov / 2), h = Math.atan(Math.tan(v) * camera.aspect);
    const fill = q.joined ? 0.58 : 0.84;   // joined: room for both unfolded neighbours (three panes wide)
    const d = Math.max(L.W / (fill * 2 * Math.tan(h)), L.W / (0.62 * 2 * Math.tan(v)));
    return {pos: new THREE.Vector3(L.C.x, L.C.y + 0.02, L.C.z + L.A + d), look: new THREE.Vector3(L.C.x, L.C.y + 0.02, L.C.z + L.A)};
  }
  if (name === 'celebrate') {
    if (q.milestone) return {pos: new THREE.Vector3(0, 3.4, 16.5), look: new THREE.Vector3(0, 2.8, -4)};
    const hx = L.def.wakes ? DIO.houses[L.def.wakes].x : L.C.x;
    if (q.big) return {pos: new THREE.Vector3((L.C.x + hx) / 2, 2.6, L.C.z + 8.2), look: new THREE.Vector3((L.C.x + hx) / 2, 2.0, -3.5)};
    return {pos: new THREE.Vector3((L.C.x + hx) / 2, 2.3, L.C.z + 6.8), look: new THREE.Vector3((L.C.x + hx) / 2, 1.8, -3.5)};
  }
  const a = DIO.camera.discover, pp = portrait && a.pos_portrait;
  const pos = new THREE.Vector3(...(pp ? a.pos_portrait : a.pos)), look = new THREE.Vector3(...(pp ? a.look_portrait : a.look));
  const lean = L.C.x * (portrait ? 0.35 : 0.2); pos.x += lean; look.x += lean;
  return {pos, look};
}
function moveCam(name, ms) {
  const fovs = {discover: [52, 38], focus: [48, 34], celebrate: [54, 40]}[name]; camera.fov = portrait ? fovs[0] : fovs[1]; camera.updateProjectionMatrix();
  cam.from = {pos: cam.pos.clone(), look: cam.look.clone()}; cam.to = anchor(name); cam.t0 = now(); cam.dur = reduced() ? 250 : ms;
}
const ui = id => document.getElementById(id), show = (id, on) => ui(id).classList.toggle('hide', !on);
function setMode(m) {
  mode = m;
  show('bBack', m === 'focus'); show('bUndo', m === 'focus'); show('bHint', m === 'focus'); show('notches', m === 'focus' && quest().faces.length > 1); if (m !== 'celebrate') show('bGo', false);
  ui('title').style.opacity = m === 'discover' ? 1 : 0; ui('quest').style.opacity = m === 'focus' ? 1 : 0;
  applyMusic(); cue('paper_turn', 0.8);
}
function enterFocus() {
  const q = quest(); if (mode === 'focus') return;
  setMode('focus'); ui('quest').textContent = `${q.id} · ${q.name}`;
  buildNotches(q); turnTo(q.id === 'Q05' ? 1 : q.faces[0], true); moveCam('focus', MOTION.camera.discover_to_focus.ms); say('');
  updateGuide(q); if (kb.on) kb.i = firstFree(q);
}
function leaveFocus() { setMode('discover'); moveCam('discover', MOTION.camera.focus_to_discover.ms); hint = null; redrawQuest(quest()); note(''); }
/* production onboarding, presented in the lantern; it fades after the action it is about */
let guide = {q: null};
const guideDone = {};
function updateGuide(q) {
  const B = q.board, ob = onboardingFor(q.pos, B.cells, true);
  let text = ob.text; guide = {q};
  if (q.id === 'Q05') {
    const [cause, target] = ob.focus;
    if (!guideDone.Q05 && B.cells[target] === 0) Object.assign(guide, {cause, target}); else { guideDone.Q05 = true; text = ''; }
  } else if (q.id === 'Q02') {
    if (B.cells[ob.focus[0] ?? 0] === 1 || !ob.focus.length) { guide.plain = null; if (guideDone.Q02) text = ''; else { guideDone.Q02 = true; note(text, 4500); return; } }
    else guide.plain = ob.focus.filter(i => !B.given.has(i));
  } else if (q.acted) text = '';
  note(text, 0);
}
function buildNotches(q) { const n = ui('notches'); n.innerHTML = ''; for (let i = 0; i < lanterns[q.li].K; i++) n.appendChild(document.createElement('i')); }
function turnTo(f, instant) {
  const q = quest(), L = lanterns[q.li]; curFace = ((f % L.K) + L.K) % L.K;
  L.yawFrom = L.g.rotation.y; L.yawTo = -curFace * L.STEP;
  while (L.yawTo - L.yawFrom > Math.PI) L.yawTo -= Math.PI * 2; while (L.yawFrom - L.yawTo > Math.PI) L.yawTo += Math.PI * 2;
  L.yawAt = instant ? -1e9 : now();
  [...ui('notches').children].forEach((n, i) => { n.classList.toggle('cur', i === curFace); n.classList.toggle('done', q.board.facesDone.has(q.faces.indexOf(i))); n.classList.toggle('none', !q.faces.includes(i)); });
}
let noteTimer = 0;
function note(text, ms = 0) { const n = ui('note'); clearTimeout(noteTimer); if (!text) { n.classList.add('hide'); return; } n.textContent = text; n.classList.remove('hide'); if (ms) noteTimer = setTimeout(() => n.classList.add('hide'), ms); }
function say(text) { ui('say').textContent = text; ui('say').style.opacity = text ? 1 : 0; }

/* ---------------------------------------------------------------- rules → six feedback levels */
let hint = null;
function afterChange(q, i, kind) {
  q.acted = true; hint = null;
  const B = q.board, conf = conflicts(B.topo, B.reg, B.cells), cc = new Set(conf.flatMap(([a, b]) => [a, b]));
  if (kind === 'light') { if (cc.has(i)) cue('glass_conflict', 0.9); else { cue(noteFor(B, i), 0.85); vibrate(8); lanterns[q.li].breath = 1; } }   // L1 (L0 on conflict)
  const before = new Set(B.satisfied); B.satisfied.clear();
  const lit = B.cells.flatMap((v, j) => v === 3 ? [j] : []), per = {};
  lit.forEach(j => { per[B.reg[j]] = (per[B.reg[j]] || 0) + 1; });
  for (const [r, n] of Object.entries(per)) if (n === 1 && !lit.some(j => B.reg[j] === +r && cc.has(j))) B.satisfied.add(+r);
  if (kind === 'light' && !cc.has(i) && [...B.satisfied].some(r => !before.has(r))) { cue('level2_region', 0.7, 0.12); vibrate([6, 40, 6]); }   // L2
  for (let bf = 0; bf < B.k; bf++) {   // L3 for a pane of a joined lantern (rule met on that pane; not a verdict)
    const done = completedFace(B.topo, B.reg, B.cells, bf);
    if (done && !B.facesDone.has(bf)) { B.facesDone.add(bf); if (q.faces.length > 1) { cue('level3_face', 0.85, 0.15); vibrate(18); } }
    if (!done) B.facesDone.delete(bf);
  }
  [...ui('notches').children].forEach((n, f) => n.classList.toggle('done', B.facesDone.has(q.faces.indexOf(f))));
  if (!B.solved && isSolved(B.topo, B.reg, B.cells, B.cons)) solved(q); else if (mode === 'focus') updateGuide(q);
  redrawQuest(q);
}
function setCell(q, i, v, record = true) {
  const B = q.board; if (B.solved || B.given.has(i) || B.cells[i] === v) return;
  if (record) B.history.push([i, B.cells[i]]);
  const kind = v === 3 ? 'light' : v === 1 ? 'frost' : B.cells[i] === 1 ? 'clear' : 'remove';
  B.cells[i] = v; B.anim[i] = 0;
  if (kind === 'frost') cue('frost_mark', 0.8); if (kind === 'clear') cue('frost_clear', 0.8); if (kind === 'remove') cue('glass_remove', 0.9);
  afterChange(q, i, kind);
}
function solved(q) {
  q.board.solved = true; const L = lanterns[q.li];
  q.faces.forEach(lf => { L.faces[lf].seatAt = now(); });
  const whole = q.lanternDone || q.faces.length > 1, single = q.faces.length === 1;
  if (single) { cue('level3_face', 0.85, 0.05); cue('pane_seat', 0.85, 0.5); vibrate(18); }                 // L3: the solved pane seats in its frame
  if (whole) { cue('level4_lantern', 1, single ? 0.9 : 0); vibrate([12, 60, 24]); L.projectAt = now() + (single ? 1300 : 300); L.permanent = 1; if (q.lanternDone) L.spinAt = now() + 300; }   // L4: a whole lantern
  hint = null; note('');
  setTimeout(() => { setMode('celebrate'); moveCam('celebrate', MOTION.camera.celebrate_pullback.ms); }, reduced() ? 0 : 650);
  setTimeout(() => worldChange(q), reduced() ? 200 : (whole ? 2300 : 1100));
}
function worldChange(q) {   // L5 (and L6): 450 ms of quiet, then the change; input is never blocked
  hush = true; applyMusic(0.3);
  setTimeout(() => {
    hush = false; applyMusic(2.5); q.world();
    if (q.l5) cue(q.l5, 1, 0, 'music');
    if (q.bell) cue('bell_bakery', 0.9, 1.2);
    vibrate(q.l5 === 'level5_house' ? [30, 40, 30, 40, 60] : [20, 40, 20]);
    setTimeout(() => say(q.say), q.milestone ? 3000 : 1600);
    setTimeout(() => { if (qi < QUESTS.length - 1) { ui('bGo').textContent = QUESTS[qi + 1].li === q.li ? 'Next pane' : 'Next lantern'; show('bGo', true); } }, 600);
  }, 450);
}
// The Quay's first evening. One house is left dark on purpose: the visible next goal (content is F2's, not P3's).
let goalAt = -1;
function milestone() { milestoneAt = now() + 600; cue('level6_milestone', 1, 0.2, 'music'); lightWindows('far-shore', 99, 1500, 70); ['h1', 'h6'].forEach((h, i) => wakeHouse(h, 2400 + i * 700)); goalAt = now() + 7000; setTimeout(() => say('The Quay is lit. One window is still dark.'), reduced() ? 1500 : 7600); }
function nextQuest() {
  show('bGo', false); say(''); if (qi >= QUESTS.length - 1) return;
  qi++; bindQuest(quest()); applyMusic(1.5);
  mode = 'discover'; enterFocus();
}
ui('bGo').onclick = () => { cue('paper_tap', 0.8); nextQuest(); };
ui('bBack').onclick = () => { cue('paper_tap', 0.8); leaveFocus(); };
ui('bUndo').onclick = () => { cue('paper_tap', 0.8); const q = quest(), h = q.board.history.pop(); if (h) setCell(q, h[0], h[1], false); };
ui('bHint').onclick = () => {   // production hint engine (getP3Hint): deduction only, never the stored solution
  cue('paper_tap', 0.8); const q = quest(), B = q.board; if (B.solved) return;
  const level = hint && hint.q === q ? Math.min(3, hint.level + 1) : 1;
  const h = getP3Hint(B.topo, B.reg, B.cells, B.cons, [...B.given], level);
  if (!h) { hint = null; note('No single safe step from here. Try another face.', 3500); redrawQuest(q); return; }
  hint = {q, level, focus: new Set(h.focus), action: h.action};
  const anchorCell = h.action ? h.action.cells[0] : h.focus[0]; if (anchorCell !== undefined) turnTo(q.faces[B.topo.face(anchorCell)] ?? curFace);
  note(level === 1 ? 'Look at the lit panes.' : level === 2 ? h.reason : (h.action ? (h.action.type === 'light' ? 'Place a light in the marked pane.' : h.action.type === 'frost' ? 'Mark the framed pane with frost.' : 'Clear the framed pane.') : h.reason), 0);
  redrawQuest(q);
};
const card = ui('card');
ui('bSet').onclick = () => { cue('paper_tap', 0.6); const hidden = card.classList.toggle('hide'); ui('bSet').setAttribute('aria-expanded', String(!hidden)); };
card.querySelectorAll('.sw').forEach(sw => {
  const k = sw.dataset.k; sw.setAttribute('aria-checked', String(!!settings[k]));
  sw.onclick = () => { settings[k] = !settings[k]; sw.setAttribute('aria-checked', String(settings[k])); saveSettings(); if (bus[k]) bus[k].gain.value = settings[k] ? 1 : 0; if (k === 'haptics' && settings.haptics) vibrate(12); cue('paper_tap', 0.6); };
});
card.querySelectorAll('[data-q]').forEach(b => { b.onclick = () => { card.classList.add('hide'); jump(+b.dataset.q); }; });
function jump(target) {   // review tool: finish earlier quests instantly, land in Focus on the target
  audio();
  while (qi < target) { const q = quest(), L = lanterns[q.li]; if (!q.board.solved) { q.board.sol.forEach(i => { q.board.cells[i] = 3; }); q.board.solved = true; q.acted = true; q.board.facesDone = new Set(q.faces.map((_, i) => i)); q.faces.forEach(lf => { L.faces[lf].seatAt = now() - 5000; }); if (q.lanternDone || q.faces.length > 1) { L.permanent = 1; L.projectAt = now() - 10000; } q.world(); redrawQuest(q); } qi++; bindQuest(quest()); }
  Object.values(tiers).flat().forEach(d => { if (d.at > 0) d.at = now() - 10000; });
  Object.values(houses).forEach(h => { h.windows.forEach(w => { if (w.onAt > 0) w.onAt = now() - 10000; }); if (h.transom && h.transom.onAt > 0) h.transom.onAt = now() - 10000; if (h.smokeAt > 0) h.smokeAt = now() - 10000; if (h.wokeAt > 0) h.wokeAt = now() - 10000; });
  lanterns.forEach(L => { if (L.projectAt > 0) L.projectAt = now() - 10000; if (L.spinAt > 0) L.spinAt = now() - 10000; });
  if (milestoneAt > 0) milestoneAt = now() - 10000; if (goalAt > 0) goalAt = now() - 1000;
  mode = 'discover'; enterFocus(); applyMusic();
}

/* ---------------------------------------------------------------- input */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function cellAt(e) {
  const q = quest(), L = lanterns[q.li]; ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(q.faces.map(lf => L.faces[lf].mesh), false)[0]; if (!hit || !hit.uv) return null;
  const lf = hit.object.userData.f, bf = L.faces[lf].bind.bf, N = q.board.n, m = 14 / 512, u = (hit.uv.x - m) / (1 - 2 * m), v = (1 - hit.uv.y - m) / (1 - 2 * m);
  if (u < 0 || u >= 1 || v < 0 || v >= 1) return null;
  const i = bf * N * N + Math.floor(v * N) * N + Math.floor(u * N); return q.board.reg[i] < 0 ? null : {i, lf};
}
// contextual first action: Q01 lights on the first tap (frost does not exist yet); from Q02: empty → frost → light → empty
const cycle = (q, v) => q.lightFirst ? (v === 3 ? 0 : 3) : (v === 0 ? 1 : v === 1 ? 3 : 0);
let drag = null;
canvas.addEventListener('pointerdown', e => { audio(); if (ac?.state === 'suspended') ac.resume(); card.classList.add('hide'); drag = {x: e.clientX, y: e.clientY, hit: mode === 'focus' ? cellAt(e) : null, moved: false, painted: new Set(), paint: null}; if (mode === 'focus') { duckDb = MOTION.modes.focus.finger_down_duck_db; applyMusic(0.15); } });
canvas.addEventListener('pointermove', e => {
  if (!drag) return; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) drag.moved = true;
  if (mode === 'focus' && drag.hit && drag.moved) {
    const q = quest(), B = q.board; if (q.lightFirst) return; if (drag.paint === null) drag.paint = B.cells[drag.hit.i] === 0;
    for (const c of [drag.hit, cellAt(e)]) if (drag.paint && c && B.cells[c.i] === 0 && !drag.painted.has(c.i)) { drag.painted.add(c.i); setCell(q, c.i, 1); }
  }
});
canvas.addEventListener('pointerup', e => {
  if (!drag) return; const dx = e.clientX - drag.x, q = quest();
  if (mode === 'focus') { duckDb = 0; applyMusic(0.4); }
  if (mode === 'discover' && !drag.moved) enterFocus();
  else if (mode === 'focus') {
    if (!drag.moved && drag.hit) { kb.on = false; setCell(q, drag.hit.i, cycle(q, q.board.cells[drag.hit.i])); }   // neighbours can be played directly, across the seam
    else if (!drag.hit && Math.abs(dx) > 50 && q.faces.length > 1) { turnTo(curFace + (dx < 0 ? 1 : -1)); cue('paper_turn', 0.4); }
  }
  drag = null;
});

/* ---------------------------------------------------------------- keyboard: the lantern is playable without a pointer */
const kb = {on: false, i: 0};
function firstFree(q) { const B = q.board, N = B.n, bf = Math.max(0, q.faces.indexOf(curFace)); for (let j = bf * N * N; j < (bf + 1) * N * N; j++) if (B.reg[j] >= 0 && !B.given.has(j)) return j; return bf * N * N; }
function announce(q) { const B = q.board, t = B.topo, v = B.cells[kb.i]; ui('live').textContent = `${B.k > 1 ? 'Face ' + (t.face(kb.i) + 1) + ', ' : ''}row ${t.row(kb.i) + 1}, column ${t.col(kb.i) + 1}: ${B.given.has(kb.i) ? 'fixed light' : v === 3 ? 'light' : v === 1 ? 'frost' : 'empty'}`; }
function kbMove(dr, dc) {
  const q = quest(), B = q.board, t = B.topo, N = B.n; let f = t.face(kb.i), r = Math.max(0, Math.min(N - 1, t.row(kb.i) + dr)), c = t.col(kb.i) + dc;
  if (c < 0 || c >= N) { if (B.k > 1) { f = (f + (c < 0 ? -1 : 1) + B.k) % B.k; c = c < 0 ? N - 1 : 0; turnTo(q.faces[f]); cue('paper_turn', 0.4); } else c = Math.max(0, Math.min(N - 1, c)); }
  kb.i = f * N * N + r * N + c; redrawQuest(q); announce(q);
}
addEventListener('keydown', e => {
  const q = quest(), B = q.board, k = e.key; audio();
  if (mode === 'discover') { if (k === 'Enter' || k === ' ') { e.preventDefault(); kb.on = true; enterFocus(); } return; }
  if (mode === 'celebrate') { if ((k === 'Enter' || k === ' ') && !ui('bGo').classList.contains('hide')) { e.preventDefault(); nextQuest(); } return; }
  const wasOn = kb.on; kb.on = true; if (!wasOn) { kb.i = firstFree(q); redrawQuest(q); announce(q); if (k.startsWith('Arrow')) { e.preventDefault(); return; } }
  const t = B.topo, act = {ArrowLeft: () => kbMove(0, -1), ArrowRight: () => kbMove(0, 1), ArrowUp: () => kbMove(-1, 0), ArrowDown: () => kbMove(1, 0),
    ' ': () => setCell(q, kb.i, cycle(q, B.cells[kb.i])), Enter: () => setCell(q, kb.i, cycle(q, B.cells[kb.i])),
    f: () => { if (!q.lightFirst) setCell(q, kb.i, B.cells[kb.i] === 1 ? 0 : 1); }, l: () => setCell(q, kb.i, B.cells[kb.i] === 3 ? 0 : 3),
    q: () => { if (B.k > 1) { const f = (t.face(kb.i) + B.k - 1) % B.k; kb.i = f * B.n * B.n + t.row(kb.i) * B.n + t.col(kb.i); turnTo(q.faces[f]); redrawQuest(q); announce(q); } },
    e: () => { if (B.k > 1) { const f = (t.face(kb.i) + 1) % B.k; kb.i = f * B.n * B.n + t.row(kb.i) * B.n + t.col(kb.i); turnTo(q.faces[f]); redrawQuest(q); announce(q); } },
    Escape: () => leaveFocus(), h: () => ui('bHint').onclick(), z: () => ui('bUndo').onclick(), Backspace: () => ui('bUndo').onclick()}[k.length === 1 ? k.toLowerCase() : k];
  if (act) { e.preventDefault(); act(); if (B.cells[kb.i] !== undefined) announce(q); }
});

/* ---------------------------------------------------------------- snow and frame loop */
const FLAKE = mkTex(g => { g.translate(64, 64); g.fillStyle = '#fff'; for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.fillRect(-4, 0, 8, 54); g.fillRect(-14, 28, 28, 6); } });
const NF = 240, flakes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshBasicMaterial({map: FLAKE, color: '#e8eef8', transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, depthWrite: false}), NF);
const fl = Array.from({length: NF}, () => ({x: (Math.random() - 0.5) * 22, y: Math.random() * 9, z: -5 + Math.random() * 12, v: 0.25 + Math.random() * 0.35, r: Math.random() * 6, s: 0.6 + Math.random() * 0.8})); scene.add(flakes);
const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
const level = {street: 1, glass: 0.25, snow: 1, bloom: 0.32};
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime, T0 = now(), q = quest(), M = MOTION.modes[mode];
  for (const [k, target] of [['street', Math.min(1.1, M.street_light)], ['glass', M.lantern_glass], ['snow', M.snow_speed], ['bloom', M.bloom]]) level[k] += (target - level[k]) * Math.min(1, dt * 3);
  hemi.intensity = 0.55 * level.street; moon.intensity = Math.min(1, level.street);
  scene.fog.near = lerp(4, DIO.fog.near, Math.min(1, level.street)); scene.fog.far = lerp(16, DIO.fog.far, Math.min(1, level.street));
  bloom.strength = Math.min(0.36, level.bloom);
  if (cam.to) { const k = clamp01((T0 - cam.t0) / cam.dur), e = reduced() ? k : CURVE.paper(k); cam.pos.lerpVectors(cam.from.pos, cam.to.pos, e); cam.look.lerpVectors(cam.from.look, cam.to.look, e); if (k >= 1) cam.to = null; }
  camera.position.copy(cam.pos); camera.lookAt(cam.look);
  const flick = 0.93 + 0.04 * Math.sin(t * 12.7) + 0.03 * Math.sin(t * 7.1);
  let shadowSpots = 0;
  lanterns.forEach((L, li) => {
    const active = li === q.li, focusing = active && mode === 'focus';
    const yk = clamp01((T0 - L.yawAt) / L.yawDur); L.yaw = lerp(L.yawFrom, L.yawTo, reduced() ? yk : spring(yk));
    const spin = L.spinAt > 0 && !reduced() ? CURVE.paper(clamp01((T0 - L.spinAt) / 2400)) * Math.PI * 2 : 0;
    L.g.rotation.y = L.yaw + spin; L.g.rotation.z = reduced() ? 0 : Math.sin(t * Math.PI * 2 / 4 + li) * THREE.MathUtils.degToRad(0.4) * (focusing ? 0.15 : 1);
    L.breath = Math.max(0, L.breath - dt * 3); L.g.scale.setScalar(1 + 0.02 * Math.sin(Math.min(1, L.breath) * Math.PI));
    const open = L.projectAt > 0 ? CURVE.lift(clamp01((T0 - L.projectAt) / 1300)) : 0, celebrating = active && mode === 'celebrate';
    L.faces.forEach((F, lf) => {
      const rel = ((lf - curFace) % L.K + L.K) % L.K, side = rel === 1 ? 1 : rel === L.K - 1 ? -1 : 0;
      F.unfold += ((side && focusing && q.joined ? 1 : 0) - F.unfold) * Math.min(1, dt * 5);
      const B = F.bind && F.bind.q.board, seatK = F.seatAt ? clamp01((T0 - F.seatAt) / 450) : 0;
      const loose = B && !B.solved && F.bind.q.faces.length === 1 ? 1 : 1 - (F.seatAt ? spring(seatK) : 1);
      const a = lf * L.STEP, d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
      const lift = focusing && lf === curFace ? 0.04 : 0;
      let pos = d.clone().multiplyScalar(L.A + 0.02 * loose + lift), rotY = a, rotX = 0.07 * loose;
      if (F.unfold > 0.001) {   // swing open on the hinge shared with the pane in focus, until coplanar with it
        const fa = curFace * L.STEP, fd = new THREE.Vector3(Math.sin(fa), 0, Math.cos(fa)), fr = new THREE.Vector3(Math.cos(fa), 0, -Math.sin(fa));
        const hinge = fd.multiplyScalar(L.A).add(fr.multiplyScalar(side * L.HALF)), th = -side * F.unfold * L.STEP;
        pos = d.clone().multiplyScalar(L.A).sub(hinge).applyAxisAngle(Y, th).add(hinge); rotY = a + th; rotX = 0;
      }
      F.mesh.position.copy(pos); F.mesh.rotation.set(0, rotY, 0); F.mesh.rotateX(rotX);
      const glass = active ? level.glass * (side && focusing ? 0.8 : 1) : (L.permanent ? 0.7 : 0.25);
      F.mat.emissiveIntensity = glass * (0.8 + 0.2 * flick) + open * 0.6;
      F.proj += ((B && F.bind.q.joined && B.facesDone.has(F.bind.bf) ? 0.25 : 0) - F.proj) * Math.min(1, dt * 2.5);
      const p = Math.max(F.proj, open * (celebrating ? 1 : 0.55));
      F.spot.visible = p > 0.01 && F.mesh.visible && F.unfold < 0.05; F.spot.intensity = p * 14 * flick;
      const wantShadow = celebrating && shadowSpots < 4 && F.spot.visible; if (F.spot.castShadow !== wantShadow) F.spot.castShadow = wantShadow; if (wantShadow) shadowSpots++;
    });
    L.hinges.forEach((h, i) => { const a = (i + 0.5) * L.STEP; h.position.set(Math.sin(a) * L.R, 0, Math.cos(a) * L.R); h.visible = focusing && q.joined && (i === curFace || i === (curFace + L.K - 1) % L.K); });
    const seamLit = active && guide.q === q && guide.cause !== undefined; L.hingeMat.emissiveIntensity = seamLit ? 0.55 + 0.25 * Math.sin(t * 3) : 0;   // Q05: the physical corner glows with the relation
    const waiting = active && mode === 'discover' && !q.board.solved;   // the one warm accent in the street: the lantern that waits
    L.flameLight.intensity = ((L.permanent || active ? 0.4 : 0.05) + (active ? level.glass * 1.0 : 0) + open * 1.0 + (waiting ? 0.5 + 0.3 * Math.sin(t * 2.4) : 0)) * flick;
    L.flame.material.opacity = L.permanent || active ? 0.55 + level.glass * 0.3 : 0.12;
  });
  if (goalAt > 0 && T0 > goalAt) { const w = houses.h5.windows[0]; w.mat.emissive.set('#8fb4e8'); w.mat.emissiveIntensity = 0.18 + 0.12 * Math.sin(t * 1.6); }   // the dark window that waits
  for (const h of Object.values(houses)) {
    if (h.id === 'h5' && goalAt > 0) continue;
    const ws = h.transom ? [...h.windows, h.transom] : h.windows;
    ws.forEach(w => { const k = w.onAt > 0 ? clamp01((T0 - w.onAt) / 500) : 0; w.mat.emissiveIntensity = CURVE.lift(k) * (1.4 + 0.1 * Math.sin(t * 3 + w.f)) * Math.max(0.55, Math.min(1, level.street)); });
    if (h.pool) h.pool.material.opacity = h.wokeAt > 0 ? CURVE.lift(clamp01((T0 - h.wokeAt) / 1600)) * 0.12 : (h.lit ? 0.05 : 0);
    const warm = h.smokeAt > 0 ? clamp01((T0 - h.smokeAt) / 2000) : 0;
    h.puffs.forEach(p => { const u = p.userData; u.l = (u.l + dt * 0.11) % 1; p.position.set(u.c[0] + u.l * 0.6 + Math.sin(u.l * 5) * 0.08, u.c[1] + u.l * 1.8, u.c[2]); p.scale.setScalar(0.16 + u.l * 0.42); p.material.opacity = Math.sin(u.l * Math.PI) * 0.4 * warm; });
  }
  for (const list of Object.values(tiers)) list.forEach(d => { const k = d.at > 0 ? clamp01((T0 - d.at) / (reduced() ? 200 : d.anim === 'open' ? 700 : 500)) : 0; setTier(d, k); if (d.emissive) d.mesh.material[0].emissiveIntensity = k * (1.1 + 0.15 * Math.sin(t * 2)); });
  const mk = milestoneAt > 0 ? (T0 - milestoneAt) / 1000 : -1;
  aurora.material.opacity = mk < 0 ? 0 : CURVE.lift(clamp01((mk - 1.2) / 3)) * 0.7; aurora.position.y = 11.5 - (mk < 0 ? 1.5 : 1.5 * (1 - CURVE.lift(clamp01((mk - 1.2) / 3.5))));
  if (mk >= 0) { const pa = auroraGeo.attributes.position; for (let i = 0; i < pa.count; i++) { const x = auroraBase[i * 3], y = auroraBase[i * 3 + 1]; pa.setZ(i, Math.sin(x * 0.25 + t * 0.35) * 1.2 + Math.sin(x * 0.7 - t * 0.2) * 0.3); pa.setY(i, y + Math.sin(x * 0.15 + t * 0.25) * 0.6); } pa.needsUpdate = true; }
  const B = q.board; for (let i = 0; i < B.topo.N; i++) if (B.anim[i] < 1) { B.anim[i] = Math.min(1, B.anim[i] + dt / (B.cells[i] === 1 ? 0.28 : 0.18)); redraw(q.li, q.faces[B.topo.face(i)]); }
  if (FROST.length) { dirty.forEach(k => drawFace(Math.floor(k / 4), k % 4)); dirty.clear(); }
  fl.forEach((f, i) => { f.y -= f.v * dt * level.snow * (reduced() ? 0.3 : 1); if (f.y < 0) f.y = 9; f.r += dt * f.v * level.snow; eu.set(f.r, f.r * 0.7, 0); qt.setFromEuler(eu); ps.set(f.x + Math.sin(t * 0.4 + i) * 0.2, f.y, f.z); sc.setScalar(f.s); m4.compose(ps, qt, sc); flakes.setMatrixAt(i, m4); });
  flakes.instanceMatrix.needsUpdate = true;
  composer.render();
}
Promise.all(imgReady).then(() => { buildFrost(); QUESTS.forEach(redrawQuest); });
bindQuest(quest());
const start = anchor('discover'); cam.pos.copy(start.pos).add(new THREE.Vector3(0, 0.5, 1.2)); cam.look.copy(start.look); moveCam('discover', reduced() ? 1 : 3000);
frame();

window.__p3 = {
  focus: enterFocus, back: leaveFocus, jump, next: nextQuest, q: () => quest().id, mode: () => mode, sounds: () => Object.keys(buf).length,
  given: () => [...quest().board.given], guide: () => ({...guide, q: guide.q && guide.q.id}), kb: () => ({...kb}), set: (i, v) => setCell(quest(), i, v), sol: () => quest().board.sol, solveFace: bf => quest().board.sol.filter(i => quest().board.topo.face(i) === bf).forEach(i => setCell(quest(), i, 3)),
  solveAll: () => quest().board.sol.forEach(i => setCell(quest(), i, 3)), turn: f => turnTo(f), hint: () => ui('bHint').onclick(), settings: () => ({...settings}),
  reg: () => quest().board.reg, stats: () => { renderer.render(scene, camera); return {sheets: sheetCount, mergedDrawCalls: mergedCalls, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, textures: renderer.info.memory.textures}; }, cells: () => [...quest().board.cells], hintNow: () => hint && {level: hint.level, focus: [...hint.focus], action: hint.action}, face: () => curFace, mode2: () => mode,
};
