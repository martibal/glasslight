// P1 · Lysavtrykk — art prototype for Glasslys.
// A solved lantern in a snowy fjord street at blue hour. Each face of the lantern projects its
// own solved glass pattern (regions + lights) out into the street, so the player's solution
// lies as coloured light on snow and walls. House paint only shows where that light falls.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {generatePuzzle, hashSeed, createTopology, solutionCells} from '../../src/engine/index.js';

/* ---------- palette (art direction doc) ---------- */
const P = {night: '#0E1A2B', blue: '#1F3A5F', snowShade: '#6E8CB3', snow: '#DCE6F2', oxide: '#8E2F25', ochre: '#C8933B', lime: '#E9E2D3', tar: '#2A2420', flame: '#FFD9A0'};
const GLASS = ['#E8A33D', '#C6283E', '#2D5BB8', '#2E9E6A', '#8A4FC1', '#2FA3A0', '#F2D16B', '#E58FB0'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- renderer, scene, camera ---------- */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#182d4a', 0.03);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
scene.add(camera);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.6, 0.82);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h;
  // portrait phones see the lantern and the snow in front; wide screens see more street
  const portrait = h > w;
  camera.fov = portrait ? 56 : 40;
  camera.position.set(0, portrait ? 4.2 : 3.4, portrait ? 10.5 : 9.5);
  camera.lookAt(0, portrait ? 0.7 : 0.9, -1.2);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

/* ---------- small helpers ---------- */
let seedRng = 1;
const rand = () => ((seedRng = (Math.imul(seedRng, 1664525) + 1013904223) >>> 0) / 4294967296);
function canvasTexture(size, paint, srgb = true) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  paint(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function glowTexture() {
  return canvasTexture(128, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,240,210,.8)'); r.addColorStop(0.55, 'rgba(255,200,140,.15)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, s, s);
  });
}
const GLOW = glowTexture();

/* ---------- sky: blue hour gradient, stars and a slow aurora ---------- */
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {uTime: {value: 0}, uAurora: {value: 0.35}},
  vertexShader: 'varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 vDir;uniform float uTime,uAurora;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){
    float y=clamp(vDir.y,-.2,1.);
    vec3 zen=vec3(.02,.04,.09),mid=vec3(.06,.12,.24),hor=vec3(.2,.3,.48);
    vec3 col=mix(hor,mid,smoothstep(0.,.25,y));col=mix(col,zen,smoothstep(.25,.85,y));
    // stars
    vec2 sp=vDir.xz/(vDir.y+.35)*90.;float s=step(.9965,h(floor(sp)))*smoothstep(.12,.4,y);
    col+=vec3(.85,.9,1.)*s*(.6+.4*sin(uTime*2.+h(floor(sp))*40.));
    // aurora: two folded ribbons drifting
    float a=atan(vDir.x,-vDir.z);
    for(int i=0;i<2;i++){float fi=float(i);
      float band=.34+fi*.1+.06*sin(a*3.+uTime*.07+fi*2.)+.04*n(vec2(a*4.+uTime*.05,fi*7.));
      float d=abs(y-band);float curtain=exp(-d*d*900.)+exp(-max(0.,y-band)*16.)*step(band,y)*.35*n(vec2(a*30.,uTime*.3+fi));
      float fade=smoothstep(-1.6,-.6,a)*smoothstep(1.6,.6,a);
      col+=mix(vec3(.36,.95,.69),vec3(.55,.42,1.),fi*.8+.2*sin(a*2.+uTime*.1))*curtain*fade*uAurora*.9;}
    gl_FragColor=vec4(col,1.);}`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), skyMat);
scene.add(sky);

/* ---------- landscape: fjord, mountains, snow ground ---------- */
function mountains() {
  const g = new THREE.Group();
  const ring = (radius, height, color, seed) => {
    seedRng = seed;
    const pts = [], N = 90;
    for (let i = 0; i <= N; i++) {
      const a = -Math.PI * 0.95 + (i / N) * Math.PI * 0.9;
      const hgt = height * (0.45 + 0.55 * Math.abs(Math.sin(i * 0.21 + seed))) * (0.8 + rand() * 0.35);
      pts.push([Math.sin(a) * radius, hgt, -Math.cos(a) * radius * 0.6 - 18]);
    }
    const pos = [];
    for (let i = 0; i < N; i++) {
      const [x0, y0, z0] = pts[i], [x1, y1, z1] = pts[i + 1];
      pos.push(x0, -1, z0, x1, -1, z1, x1, y1, z1, x0, -1, z0, x1, y1, z1, x0, y0, z0);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color, roughness: 1, flatShading: true})));
  };
  ring(70, 26, '#30496d', 3);
  ring(52, 17, '#22395a', 7);
  return g;
}
scene.add(mountains());
const water = new THREE.Mesh(new THREE.PlaneGeometry(200, 40), new THREE.MeshStandardMaterial({color: '#0c1c2e', roughness: 0.25, metalness: 0.4}));
water.rotation.x = -Math.PI / 2; water.position.set(0, -0.05, -34); scene.add(water);

const snowTex = canvasTexture(512, (g, s) => {
  g.fillStyle = '#e8eef6'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) { const v = 200 + rand() * 55 | 0; g.fillStyle = `rgba(${v - 20},${v - 8},${v},${0.08 + rand() * 0.1})`; g.fillRect(rand() * s, rand() * s, 2 + rand() * 3, 1 + rand() * 2); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(150,170,200,.12)'; g.lineWidth = 3; g.beginPath(); const x = rand() * s, y = rand() * s; g.moveTo(x, y); g.bezierCurveTo(x + 40, y + 10, x + 70, y - 12, x + 120, y + 6); g.stroke(); }
});
snowTex.wrapS = snowTex.wrapT = THREE.RepeatWrapping; snowTex.repeat.set(8, 8);
const groundGeo = new THREE.PlaneGeometry(60, 40, 120, 80);
{ const p = groundGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x * 0.7) * 0.04 + Math.cos(y * 0.9 + x * 0.3) * 0.05 + (Math.abs(x) > 6 ? (Math.abs(x) - 6) * 0.08 : 0)); } groundGeo.computeVertexNormals(); }
const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({color: P.snow, map: snowTex, roughness: 0.92}));
ground.rotation.x = -Math.PI / 2; ground.position.z = -6; ground.receiveShadow = true; scene.add(ground);

/* ---------- cold light: moon and sky ---------- */
const hemi = new THREE.HemisphereLight('#4a6aa0', '#141c2a', 0.4); scene.add(hemi);
const moon = new THREE.DirectionalLight('#9fbde8', 0.4); moon.position.set(-14, 18, -10); scene.add(moon);

/* ---------- houses: paint shows only where warm or coloured light falls ---------- */
function boardTexture() {
  return canvasTexture(256, (g, s) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
    const n = 10, w = s / n;
    for (let i = 0; i < n; i++) {
      const v = 225 + rand() * 30 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * w, 0, w, s);
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(i * w, 0, 2, s);
      for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(80,60,40,${0.04 + rand() * 0.06})`; g.fillRect(i * w + rand() * w, rand() * s, 1, 20 + rand() * 60); }
    }
  });
}
const BOARDS = boardTexture();
BOARDS.wrapS = BOARDS.wrapT = THREE.RepeatWrapping;
const windows = []; const chimneys = [];
function house({x, z, w, d, h, color, rot = 0, roof = P.tar}) {
  const g = new THREE.Group();
  const tex = BOARDS.clone(); tex.needsUpdate = true; tex.repeat.set(w / 1.2, h / 1.2);
  const wall = new THREE.MeshStandardMaterial({color, map: tex, roughness: 0.85});
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wall);
  body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  // gable roof with a snow layer
  const rh = d * 0.42, shape = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.15, 0), new THREE.Vector2(d / 2 + 0.15, 0), new THREE.Vector2(0, rh)]);
  const roofGeo = new THREE.ExtrudeGeometry(shape, {depth: w + 0.3, bevelEnabled: false}); roofGeo.translate(0, 0, -(w + 0.3) / 2); roofGeo.rotateY(Math.PI / 2);
  const roofM = new THREE.Mesh(roofGeo, new THREE.MeshStandardMaterial({color: roof, roughness: 0.9}));
  roofM.position.y = h; roofM.castShadow = roofM.receiveShadow = true; g.add(roofM);
  const snowGeo = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-d / 2 - 0.2, 0.06), new THREE.Vector2(d / 2 + 0.2, 0.06), new THREE.Vector2(0, rh + 0.11)]), {depth: w + 0.4, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2});
  snowGeo.translate(0, 0, -(w + 0.4) / 2); snowGeo.rotateY(Math.PI / 2);
  const snowRoof = new THREE.Mesh(snowGeo, new THREE.MeshStandardMaterial({color: P.snow, roughness: 0.95}));
  snowRoof.position.y = h; snowRoof.receiveShadow = true; g.add(snowRoof);
  // windows facing the street (+z), warm inside once the street is lit
  const nWin = Math.max(1, Math.floor(w / 0.9));
  for (let i = 0; i < nWin; i++) {
    const wx = -w / 2 + (i + 0.5) * (w / nWin);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.04), new THREE.MeshStandardMaterial({color: P.lime, roughness: 0.8}));
    frame.position.set(wx, h * 0.55, d / 2 + 0.02); g.add(frame);
    const glassM = new THREE.MeshStandardMaterial({color: '#0f1724', emissive: new THREE.Color(P.flame), emissiveIntensity: 0, roughness: 0.3});
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.5), glassM);
    pane.position.set(wx, h * 0.55, d / 2 + 0.045); g.add(pane);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 0.02), frame.material); bar.position.set(wx, h * 0.55, d / 2 + 0.05); g.add(bar);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.03, 0.02), frame.material); bar2.position.set(wx, h * 0.55, d / 2 + 0.05); g.add(bar2);
    windows.push({mat: glassM, delay: rand()});
  }
  // chimney
  const ch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.7, 0.28), new THREE.MeshStandardMaterial({color: '#5a5552', roughness: 1}));
  ch.position.set(w * 0.25, h + rh * 0.6, -d * 0.1); ch.castShadow = true; g.add(ch);
  chimneys.push(new THREE.Vector3(w * 0.25, h + rh * 0.6 + 0.4, -d * 0.1));
  g.position.set(x, 0, z); g.rotation.y = rot;
  chimneys[chimneys.length - 1].applyEuler(new THREE.Euler(0, rot, 0)).add(g.position);
  scene.add(g);
}
seedRng = 11;
house({x: -5.4, z: -4.4, w: 3.2, d: 2.6, h: 2.3, color: P.oxide, rot: 0.42});
house({x: -0.6, z: -7.0, w: 3.6, d: 2.8, h: 2.7, color: P.lime, rot: 0.05});
house({x: 4.4, z: -5.4, w: 3.0, d: 2.6, h: 2.2, color: P.ochre, rot: -0.38});
house({x: 7.6, z: -1.2, w: 2.6, d: 2.4, h: 2.0, color: P.oxide, rot: -1.0});
house({x: -8.2, z: -0.2, w: 2.6, d: 2.4, h: 2.1, color: P.ochre, rot: 1.05});
// a tarred boathouse by the water
house({x: 1.2, z: -13, w: 4.2, d: 3.2, h: 2.4, color: '#3b302a', rot: 0.0, roof: '#1d1915'});

/* spruces and a fence: cold silhouettes that frame the square */
function spruce(x, z, s) {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({color: '#1d3a3a', roughness: 1}), snowM = new THREE.MeshStandardMaterial({color: P.snow, roughness: 1});
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry((0.9 - i * 0.18) * s, 1.0 * s, 9), mat); c.position.y = (0.6 + i * 0.55) * s; c.castShadow = true; g.add(c);
    const cs = new THREE.Mesh(new THREE.ConeGeometry((0.78 - i * 0.17) * s, 0.35 * s, 9), snowM); cs.position.y = (0.98 + i * 0.55) * s; g.add(cs);
  }
  g.position.set(x, 0, z); scene.add(g);
}
[[-9.5, -6, 1.6], [9.4, -5.2, 1.8], [-10.5, -1.5, 1.3], [8.8, 2.5, 1.1], [-2.8, -9.5, 1.4], [5.5, -9.5, 1.6]].forEach(a => spruce(...a));

/* ---------- the puzzle: a real generated board, already solved ---------- */
const K = 4, N = 5;
let board = null;
function newBoard(seed) {
  for (let i = 0; i < 60 && !board?.fresh; i++) {
    const a = generatePuzzle(K, N, hashSeed('p1|' + seed + '|' + i), {wrap: true, minL: 2, maxL: 4});
    if (a) {
      const topo = createTopology(K, N);
      const regions = Math.max(...a.reg) + 1;
      // colour regions so neighbours never share a glass colour
      const adj = Array.from({length: regions}, () => new Set());
      for (let c = 0; c < topo.N; c++) for (const o of topo.orth[c]) if (a.reg[o] !== a.reg[c]) { adj[a.reg[c]].add(a.reg[o]); }
      const col = new Array(regions).fill(-1);
      for (let r = 0; r < regions; r++) { const used = new Set([...adj[r]].map(x => col[x])); let c = (r * 3) % GLASS.length; while (used.has(c)) c = (c + 1) % GLASS.length; col[r] = c; }
      return {topo, reg: a.reg, lights: solutionCells(topo, a.sol), color: col, fresh: true};
    }
  }
  return null;
}

/* ---------- lantern ---------- */
const W = 0.74, HALF = W / 2, CENTER = new THREE.Vector3(0, 1.55, 0);
const lantern = new THREE.Group(); lantern.position.copy(CENTER); scene.add(lantern);
const iron = new THREE.MeshStandardMaterial({color: '#2b2622', metalness: 0.75, roughness: 0.45});
const brass = new THREE.MeshStandardMaterial({color: '#b98a45', metalness: 0.8, roughness: 0.35});
// post and base
const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, CENTER.y - HALF - 0.12, 10), iron);
post.position.set(0, (CENTER.y - HALF - 0.12) / 2, 0); post.castShadow = true; scene.add(post);
const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.16, 12), iron); foot.position.y = 0.08; foot.castShadow = true; scene.add(foot);
// frame: corner posts, top and bottom plates, a pointed cap and a ring
for (let i = 0; i < K; i++) {
  const a = (i + 0.5) * Math.PI / 2, r = HALF * Math.SQRT2;
  const p = new THREE.Mesh(new THREE.BoxGeometry(0.055, W + 0.1, 0.055), iron);
  p.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); p.rotation.y = a; p.castShadow = true; lantern.add(p);
}
const plateB = new THREE.Mesh(new THREE.BoxGeometry(W + 0.16, 0.07, W + 0.16), iron); plateB.position.y = -HALF - 0.06; lantern.add(plateB);
const plateT = new THREE.Mesh(new THREE.BoxGeometry(W + 0.12, 0.05, W + 0.12), iron); plateT.position.y = HALF + 0.05; lantern.add(plateT);
const cap = new THREE.Mesh(new THREE.ConeGeometry(W * 0.78, 0.42, 4), iron); cap.rotation.y = Math.PI / 4; cap.position.y = HALF + 0.28; cap.castShadow = true; lantern.add(cap);
const finial = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), brass); finial.position.y = HALF + 0.53; lantern.add(finial);
const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.016, 8, 20), brass); ring.position.y = HALF + 0.64; lantern.add(ring);

// faces: glass texture (what you see) and projection texture (what the light carries)
const faces = [];
function drawFace(g, s, f, litCount, forProjection) {
  const n = N, m = s * 0.04, cell = (s - 2 * m) / n;
  g.fillStyle = forProjection ? '#000' : '#14100c'; g.fillRect(0, 0, s, s);
  const order = board.lights;
  const lit = new Set(order.slice(0, litCount));
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const idx = f * n * n + r * n + c, region = board.reg[idx];
    const base = new THREE.Color(GLASS[board.color[region]]);
    const x = m + c * cell, y = m + r * cell;
    // hand-blown glass: a little uneven, brighter at the centre
    const grd = g.createRadialGradient(x + cell * 0.45, y + cell * 0.4, cell * 0.05, x + cell / 2, y + cell / 2, cell * 0.75);
    const k = forProjection ? 0.85 : 1;
    grd.addColorStop(0, '#' + base.clone().lerp(new THREE.Color('#fff'), forProjection ? 0.1 : 0.25).multiplyScalar(k).getHexString());
    grd.addColorStop(1, '#' + base.clone().multiplyScalar(forProjection ? 0.55 : 0.7).getHexString());
    g.fillStyle = grd; g.fillRect(x, y, cell, cell);
    if (!forProjection) { g.fillStyle = 'rgba(255,255,255,.08)'; for (let b = 0; b < 3; b++) { g.beginPath(); g.arc(x + (0.2 + 0.6 * ((idx * 7 + b * 13) % 10) / 10) * cell, y + (0.2 + 0.6 * ((idx * 3 + b * 5) % 10) / 10) * cell, 1.5 + b, 0, 7); g.fill(); } }
    if (lit.has(idx)) {
      const lg = g.createRadialGradient(x + cell / 2, y + cell / 2, 0, x + cell / 2, y + cell / 2, cell * 0.5);
      lg.addColorStop(0, '#fffaf0'); lg.addColorStop(0.35, '#ffe9c0'); lg.addColorStop(1, 'rgba(255,220,160,0)');
      g.fillStyle = lg; g.fillRect(x, y, cell, cell);
    }
  }
  // soft, slightly organic lead lines between regions
  g.strokeStyle = forProjection ? '#000' : '#1a1410'; g.lineCap = 'round'; g.lineWidth = s * 0.022;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const idx = f * n * n + r * n + c, x = m + c * cell, y = m + r * cell;
    const right = c < n - 1 ? board.reg[idx + 1] : -1, down = r < n - 1 ? board.reg[idx + n] : -1;
    if (right !== board.reg[idx]) { g.beginPath(); g.moveTo(x + cell, y + 1); g.lineTo(x + cell + Math.sin(idx) * 0.8, y + cell - 1); g.stroke(); }
    if (down !== board.reg[idx]) { g.beginPath(); g.moveTo(x + 1, y + cell); g.lineTo(x + cell - 1, y + cell + Math.cos(idx) * 0.8); g.stroke(); }
  }
  g.lineWidth = s * 0.03; g.strokeRect(m, m, s - 2 * m, s - 2 * m);
}
for (let f = 0; f < K; f++) {
  const a = f * Math.PI / 2;
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({map: tex, emissiveMap: tex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.05, roughness: 0.25, metalness: 0.05});
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, W), mat);
  mesh.position.set(Math.sin(a) * HALF, 0, Math.cos(a) * HALF); mesh.rotation.y = a; lantern.add(mesh);
  // projection: a spot light at the flame, aimed through this face, carrying the face's pattern
  const pcv = document.createElement('canvas'); pcv.width = pcv.height = 256;
  const ptex = new THREE.CanvasTexture(pcv); ptex.colorSpace = THREE.SRGBColorSpace;
  const spot = new THREE.SpotLight('#fff1dc', 0, 30, Math.atan2(HALF, HALF) * 0.98, 0.08, 0.9);
  spot.map = ptex; spot.castShadow = true; spot.shadow.mapSize.set(512, 512); spot.shadow.bias = -0.002; spot.shadow.camera.near = 0.2;
  spot.position.set(0, 0, 0);
  const target = new THREE.Object3D(); target.position.set(Math.sin(a) * 2, -0.55, Math.cos(a) * 2);
  lantern.add(spot); lantern.add(target); spot.target = target;
  faces.push({cv, tex, mat, pcv, ptex, spot});
}
const flame = new THREE.Sprite(new THREE.SpriteMaterial({map: GLOW, color: P.flame, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
flame.scale.set(0.35, 0.5, 1); lantern.add(flame);
const flameLight = new THREE.PointLight(P.flame, 0, 4, 2); lantern.add(flameLight);

function paintFaces(litCount) {
  faces.forEach((f, i) => {
    drawFace(f.cv.getContext('2d'), 512, i, litCount, false); f.tex.needsUpdate = true;
    drawFace(f.pcv.getContext('2d'), 256, i, litCount, true); f.ptex.needsUpdate = true;
  });
}

/* ---------- snowfall and chimney smoke ---------- */
const FLAKES = 1400, flakeGeo = new THREE.BufferGeometry(), fp = new Float32Array(FLAKES * 3), fv = new Float32Array(FLAKES);
for (let i = 0; i < FLAKES; i++) { fp[i * 3] = (Math.random() - 0.5) * 24; fp[i * 3 + 1] = Math.random() * 9; fp[i * 3 + 2] = (Math.random() - 0.5) * 18 - 1; fv[i] = 0.25 + Math.random() * 0.45; }
flakeGeo.setAttribute('position', new THREE.BufferAttribute(fp, 3));
const flakes = new THREE.Points(flakeGeo, new THREE.PointsMaterial({map: GLOW, size: 0.07, color: '#eaf2ff', transparent: true, opacity: 0.85, depthWrite: false}));
scene.add(flakes);
const smoke = chimneys.map(pos => Array.from({length: 6}, (_, i) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: GLOW, color: '#c7d3e6', transparent: true, opacity: 0, depthWrite: false}));
  s.userData = {base: pos, life: i / 6}; scene.add(s); return s;
})).flat();

/* ---------- papercut foreground: dark cut-out spruce boughs with a warm rim ---------- */
function papercut(side) {
  const tex = canvasTexture(512, (g, s) => {
    g.clearRect(0, 0, s, s);
    const dir = side < 0 ? 1 : -1, X = v => (side < 0 ? v : s - v) ;
    const path = new Path2D();
    // a spruce cut from one sheet: trunk at the edge, tiers that step out in scissor cuts
    const trunk = s * 0.07, top = s * 0.08, tiers = 7;
    path.moveTo(X(-30), s); path.lineTo(X(-30), top);
    for (let i = 0; i < tiers; i++) {
      const y0 = top + (i / tiers) * s * 0.86, y1 = top + ((i + 1) / tiers) * s * 0.86, reach = s * (0.12 + 0.07 * i);
      path.lineTo(X(trunk * 0.4), y0);
      path.quadraticCurveTo(X(reach * 0.6), y0 + (y1 - y0) * 0.35, X(reach), y1 - (y1 - y0) * 0.05);
      // fringe: little cuts along the underside of the bough
      for (let k = 0; k < 4; k++) { const fx = reach - k * reach * 0.18; path.lineTo(X(fx - reach * 0.05), y1 - (y1 - y0) * (0.22 + (k % 2) * 0.1)); path.lineTo(X(fx - reach * 0.09), y1 + 2); }
      path.lineTo(X(trunk * 0.6), y1 - (y1 - y0) * 0.25);
    }
    path.lineTo(X(trunk), s); path.closePath();
    // a snow drift across the bottom corner
    const drift = new Path2D(); drift.moveTo(X(-30), s * 0.86); drift.bezierCurveTo(X(s * 0.25), s * 0.8, X(s * 0.45), s * 0.9, X(s * 0.75), s); drift.lineTo(X(-30), s); drift.closePath();
    g.shadowColor = 'rgba(255,200,130,.9)'; g.shadowBlur = 10; g.fillStyle = '#ffcf8a'; g.fill(path); g.fill(drift);
    g.shadowBlur = 0; g.fillStyle = '#070d16'; g.save(); g.translate(dir * -2.5, 1.5); g.fill(path); g.fill(drift); g.restore();
    // a cut-out star and two hearts, like a folded-paper window decoration
    g.globalCompositeOperation = 'destination-out';
    const star = (cx, cy, R) => { g.beginPath(); for (let k = 0; k < 16; k++) { const r = k % 2 ? R * 0.42 : R, a = k * Math.PI / 8; g.lineTo(cx + Math.sin(a) * r, cy - Math.cos(a) * r); } g.fill(); };
    star(X(s * 0.16), s * 0.62, s * 0.035); star(X(s * 0.3), s * 0.8, s * 0.018); star(X(s * 0.1), s * 0.38, s * 0.016);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: tex, transparent: true, depthTest: false, fog: false}));
  m.renderOrder = 10; camera.add(m);
  return m;
}
const cutL = papercut(-1), cutR = papercut(1);
function placeCuts() {
  const d = 1.2, h = 2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), w = h * camera.aspect, size = Math.min(w * 0.55, h * 0.45);
  cutL.scale.set(size, size * 1.5, 1); cutR.scale.set(size, size * 1.5, 1);
  cutL.position.set(-w / 2 + size / 2, -h / 2 + size * 0.75, -d); cutR.position.set(w / 2 - size / 2, -h / 2 + size * 0.75, -d);
}
const cutBase = {l: 0, r: 0};
addEventListener('resize', () => { placeCuts(); cutBase.l = cutL.position.x; cutBase.r = cutR.position.x; }); placeCuts(); cutBase.l = cutL.position.x; cutBase.r = cutR.position.x;

/* ---------- sound: glass bells in D dorian, a string drone, a glass-harmonica glide ---------- */
let ac = null, master = null, rev = null, soundOn = true, drone = null;
const DORIAN = [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81];
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function audio() {
  if (ac || !soundOn) return;
  ac = new (window.AudioContext || window.webkitAudioContext)();
  master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
  const len = ac.sampleRate * 3.2, buf = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4); }
  rev = ac.createConvolver(); rev.buffer = buf; const wet = ac.createGain(); wet.gain.value = 0.55; rev.connect(wet); wet.connect(master);
  // drone: two soft strings a fifth apart with sympathetic shimmer, always low
  const dg = ac.createGain(); dg.gain.value = 0; dg.connect(master); dg.connect(rev);
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.connect(dg);
  for (const [m, det] of [[38, -4], [38, 5], [45, 0], [50, 3]]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det; const g = ac.createGain(); g.gain.value = m === 50 ? 0.012 : 0.03; o.connect(g); g.connect(lp); o.start(); }
  dg.gain.linearRampToValueAtTime(0.5, ac.currentTime + 4);
  drone = {gain: dg, lp};
}
function bell(midi, t0 = 0, vol = 0.16) {
  if (!ac || !soundOn) return;
  const t = ac.currentTime + t0, out = ac.createGain(); out.connect(master); out.connect(rev);
  // glass: a pure fundamental with inharmonic partials that die faster
  for (const [ratio, amp, dec] of [[1, 1, 3.2], [2.76, 0.35, 1.4], [5.4, 0.16, 0.6], [8.9, 0.06, 0.3]]) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = hz(midi) * ratio;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * amp, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dec + 0.05);
  }
}
function harmonica(fromMidi, toMidi, dur = 2.2) {
  if (!ac || !soundOn) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), vib = ac.createOscillator(), vg = ac.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(hz(fromMidi), t); o.frequency.exponentialRampToValueAtTime(hz(toMidi), t + dur * 0.6);
  vib.frequency.value = 5.2; vg.gain.value = 4; vib.connect(vg); vg.connect(o.frequency);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.4); g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(g); g.connect(master); g.connect(rev); o.start(t); vib.start(t); o.stop(t + dur + 0.1); vib.stop(t + dur + 0.1);
}

/* ---------- the sequence: light, solve, project ---------- */
const hint = document.getElementById('hint');
let spinDone = false, state = 'dark', litCount = 0, litTimer = null, solvedAt = 0, spin = 0, yaw = 0, yawVel = 0, intensity = 0, warmth = 0;
function reset(seed) {
  board = null; board = newBoard(seed);
  litCount = 0; state = 'dark'; solvedAt = 0; intensity = 0; warmth = 0;
  paintFaces(0);
  hint.textContent = 'Tap the lantern to light it'; hint.style.opacity = 1;
}
function regionTone(cell) { return DORIAN[board.reg[cell] % DORIAN.length]; }
function lightUp() {
  if (state !== 'dark') return;
  audio();
  state = 'lighting'; hint.style.opacity = 0;
  if (drone && ac) { drone.gain.gain.cancelScheduledValues(ac.currentTime); drone.gain.gain.linearRampToValueAtTime(0.12, ac.currentTime + 0.8); }
  const step = reduced ? 60 : 150;
  litTimer = setInterval(() => {
    const cell = board.lights[litCount];
    litCount++; paintFaces(litCount);
    bell(regionTone(cell), 0, 0.12);
    // turn the lantern so the face being lit is in view
    yaw += (-(board.topo.face(cell)) * Math.PI / 2 - yaw) * 0.25;
    if (litCount >= board.lights.length) { clearInterval(litTimer); solved(); }
  }, step);
}
function solved() {
  state = 'solved'; solvedAt = performance.now();
  // the chord of every region, low to high, then the glide as the light spreads
  const tones = [...new Set(board.lights.map(regionTone))].sort((a, b) => a - b);
  tones.forEach((m, i) => bell(m, 0.25 + i * 0.07, 0.1));
  bell(50, 0.2, 0.14);
  setTimeout(() => harmonica(62, 74, 2.6), 500);
  if (drone && ac) { drone.gain.gain.cancelScheduledValues(ac.currentTime); drone.gain.gain.linearRampToValueAtTime(0.75, ac.currentTime + 2.5); drone.lp.frequency.linearRampToValueAtTime(900, ac.currentTime + 3); }
  setTimeout(() => { hint.textContent = 'Your solution, cast onto the street'; hint.style.opacity = 1; }, 2600);
  setTimeout(() => { hint.style.opacity = 0; }, 6500);
}

/* ---------- input: tap to light, drag to turn ---------- */
const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
let drag = null;
canvas.addEventListener('pointerdown', e => { drag = {x: e.clientX, yaw, moved: false, t: performance.now()}; audio(); if (ac && ac.state === 'suspended') ac.resume(); });
canvas.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (Math.abs(dx) > 6) drag.moved = true;
  if (drag.moved) { yaw = drag.yaw + dx * 0.008; yawVel = 0; }
});
canvas.addEventListener('pointerup', e => {
  if (drag && !drag.moved) {
    pt.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(pt, camera);
    if (ray.intersectObject(lantern, true).length || state === 'dark') lightUp();
  }
  drag = null;
});
document.getElementById('bNew').onclick = () => { clearInterval(litTimer); reset(Math.floor(Math.random() * 1e6)); bell(69, 0, 0.08); };
const bSound = document.getElementById('bSound');
bSound.onclick = () => { soundOn = !soundOn; bSound.textContent = soundOn ? 'Sound on' : 'Sound off'; bSound.classList.toggle('lit', soundOn); if (master) master.gain.value = soundOn ? 0.8 : 0; if (soundOn) audio(); };
bSound.classList.add('lit');

/* ---------- loop ---------- */
reset(7);
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
  skyMat.uniforms.uTime.value = t;
  // light comes up after the solve: flame first, then the projection spreads, then windows warm
  const since = state === 'solved' ? (performance.now() - solvedAt) / 1000 : -1;
  const goal = state === 'solved' ? Math.min(1, Math.max(0, (since - 0.3) / 1.5)) : state === 'lighting' ? 0.12 * litCount / board.lights.length : 0;
  intensity = state === 'solved' ? Math.max(intensity, goal) : intensity + (goal - intensity) * Math.min(1, dt * 3);
  warmth = state === 'solved' ? Math.min(1, Math.max(0, (since - 1.2) / 2)) : 0;
  const flicker = 0.92 + 0.05 * Math.sin(t * 13) + 0.03 * Math.sin(t * 7.3);
  faces.forEach(f => { f.spot.intensity = intensity * 60 * flicker; f.mat.emissiveIntensity = 0.06 + (state === 'dark' ? 0 : 0.25) + intensity * 1.1; });
  flameLight.intensity = (state === 'dark' ? 0.0 : 0.6 + intensity * 2.2) * flicker;
  flame.material.opacity = state === 'dark' ? 0.15 : 0.6 + intensity * 0.4;
  flame.scale.set(0.3 + intensity * 0.12, 0.42 + intensity * 0.2 + 0.02 * Math.sin(t * 11), 1);
  skyMat.uniforms.uAurora.value = 0.35 + warmth * 0.45;
  bloom.strength = 0.45 + intensity * 0.35;
  windows.forEach(w => { w.mat.emissiveIntensity = Math.max(0, Math.min(1, warmth * 1.6 - w.delay * 0.6)) * 1.4 * flicker; });
  // the lantern: a full turn on solve, then a very slow drift so the light sweeps the street
  if (state === 'solved' && !drag) {
    const turn = reduced ? 0 : Math.min(1, since / 2.4); spinDone = since > 2.4;
    spin = (1 - Math.cos(turn * Math.PI)) / 2 * Math.PI * 2;
    if (since > 2.4 && !reduced) yaw += dt * 0.06;
  } else spin += (0 - spin) * Math.min(1, dt * 4);
  lantern.rotation.y = yaw + spin;
  lantern.position.y = CENTER.y + Math.sin(t * 0.9) * 0.006;
  // snow
  const p = flakeGeo.attributes.position;
  for (let i = 0; i < FLAKES; i++) {
    let y = p.getY(i) - fv[i] * dt * (reduced ? 0.3 : 1);
    if (y < 0) y = 9;
    p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t * 0.5 + i) * dt * 0.08);
  }
  p.needsUpdate = true;
  // chimney smoke, once the houses are warm
  smoke.forEach(s => {
    s.userData.life = (s.userData.life + dt * 0.12) % 1;
    const l = s.userData.life, b = s.userData.base;
    s.position.set(b.x + l * 0.5, b.y + l * 1.6, b.z - l * 0.2);
    s.scale.setScalar(0.25 + l * 0.8);
    s.material.opacity = Math.sin(l * Math.PI) * 0.22 * warmth;
  });
  // papercut parallax from the drag
  // papercut parallax: the foreground leans against the lantern's turn
  const par = Math.sin(lantern.rotation.y * 0.5) * 0.012; cutL.position.x = cutBase.l + par; cutR.position.x = cutBase.r + par;
  composer.render();
}
frame();
window.__p1 = {light: () => lightUp(), state: () => ({state, litCount, intensity})};
