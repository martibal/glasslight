// X06 Crosscut view: the crystal is rebuilt as real voxels inside the lantern. Three slate walls show the shadow
// counts of every line along each axis; a slice editor (2D) shows one layer at a time with all three clue kinds.
import {Group, Mesh, MeshStandardMaterial, BoxGeometry, EdgesGeometry, LineSegments, LineBasicMaterial, PlaneGeometry, CanvasTexture, SRGBColorSpace, DoubleSide, Raycaster, Vector2, CylinderGeometry, ConeGeometry, TorusGeometry, Color} from 'three';
import {flame} from './shell.js';
import {TOKENS} from '../../../experiments/rq-x01/creative/signals.js';
import {voxelIndex, voxelXYZ, lineCells} from '../logic/x06';

const TAU = Math.PI * 2, AXIS = ['X', 'Y', 'Z'];
export const axisName = a => AXIS[a];
/** Clue for the line along `axis` that passes through voxel coordinate `p`. */
export function clueAt(model, axis, p) {
  const rest = [0, 1, 2].filter(a => a !== axis).map(a => p[a]);
  const j = model.clues.findIndex(c => c.axis === axis && c.at[0] === rest[0] && c.at[1] === rest[1]);
  return {j, count: j < 0 ? null : model.clues[j].count};
}
function slate(w, h, draw) {
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.max(64, Math.round(256 * h / w)); const ctx = c.getContext('2d');
  const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace;
  return {c, ctx, tex, draw: () => { draw(ctx, c.width, c.height); tex.needsUpdate = true; }};
}

export function createCrystalView({model, glowTexture, reduced}) {
  const d = model.dims, vs = .5, root = new Group();
  const size = d.map(x => x * vs), half = size.map(x => x / 2);
  const iron = new MeshStandardMaterial({color: '#3a2c1f', metalness: .85, roughness: .38, emissive: '#140c05'});
  const H = Math.max(...size) + .9;
  const base = new Mesh(new CylinderGeometry(1.45, 1.6, .22, 4), iron); base.rotation.y = Math.PI / 4; base.position.y = -H / 2 - .15; root.add(base);
  const lid = new Mesh(new CylinderGeometry(1.4, 1.5, .16, 4), iron); lid.rotation.y = Math.PI / 4; lid.position.y = H / 2 + .12; root.add(lid);
  const roof = new Mesh(new ConeGeometry(1.42, .75, 4), iron); roof.rotation.y = Math.PI / 4; roof.position.y = H / 2 + .55; root.add(roof);
  const hook = new Mesh(new TorusGeometry(.16, .035, 10, 24), iron); hook.position.y = H / 2 + 1.05; root.add(hook);
  for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + Math.PI / 4, post = new Mesh(new BoxGeometry(.1, H, .1), new MeshStandardMaterial({color: '#c9a35c', metalness: .75, roughness: .3})); post.position.set(1.0 * Math.sin(a) * 1.41, 0, 1.0 * Math.cos(a) * 1.41); root.add(post); }
  const fl = flame(glowTexture); fl.sprite.scale.set(.9, 1.2, 1); fl.sprite.position.y = -H / 2 + .35; root.add(fl.sprite, fl.light);
  // voxels: x -> world x, y -> world y (up), z -> world z
  const pos = i => { const [x, y, z] = voxelXYZ(d, i); return [(x + .5) * vs - half[0], (y + .5) * vs - half[1], (z + .5) * vs - half[2]]; };
  const N = d[0] * d[1] * d[2], cubes = [], geom = new BoxGeometry(vs * .86, vs * .86, vs * .86), edges = new EdgesGeometry(geom);
  for (let i = 0; i < N; i++) {
    const m = new Mesh(geom, new MeshStandardMaterial({color: '#ffd27a', emissive: '#c9780e', emissiveIntensity: .7, roughness: .25, metalness: .1, transparent: true, opacity: .96}));
    const line = new LineSegments(edges, new LineBasicMaterial({color: '#d6e8ff', transparent: true, opacity: .5}));
    m.add(line); m.position.set(...pos(i)); m.userData.voxel = i; root.add(m); cubes.push({m, line});
  }
  // slates: shadows of every line on three walls (behind, left, floor)
  const slates = [];
  const mk = (axis, planeW, planeH, place) => {
    const s = slate(planeW, planeH, () => {}); const mesh = new Mesh(new PlaneGeometry(planeW, planeH), new MeshStandardMaterial({map: s.tex, emissiveMap: s.tex, emissive: new Color('#fff'), emissiveIntensity: .5, side: DoubleSide, transparent: true, opacity: .92}));
    place(mesh); root.add(mesh); slates.push({axis, s, mesh}); return s;
  };
  // axis 2 (z) shadow on the back wall (x by y), axis 0 (x) on the left wall (z by y), axis 1 (y) on the floor (x by z)
  mk(2, size[0], size[1], m => m.position.set(0, 0, -half[2] - .06));
  mk(0, size[2], size[1], m => { m.position.set(-half[0] - .06, 0, 0); m.rotation.y = Math.PI / 2; });
  mk(1, size[0], size[2], m => { m.position.set(0, -half[1] - .06, 0); m.rotation.x = -Math.PI / 2; });
  const ray = new Raycaster(), ndc = new Vector2();
  let sliceAxis = 2, sliceIndex = 0;
  const inSlice = i => voxelXYZ(d, i)[sliceAxis] === sliceIndex;
  function drawSlates(check) {
    const bad = new Set(check.conflicts.filter(f => f.t === 'line').map(f => f.id)), ok = new Set(check.satisfied.filter(f => f.t === 'line').map(f => f.id));
    for (const sl of slates) {
      const axis = sl.axis, [u, v] = axis === 2 ? [0, 1] : axis === 0 ? [2, 1] : [0, 2], {ctx, c} = sl.s;
      ctx.fillStyle = '#0b1018'; ctx.fillRect(0, 0, c.width, c.height);
      const cw = c.width / d[u], ch = c.height / d[v];
      for (let a = 0; a < d[u]; a++) for (let b = 0; b < d[v]; b++) {
        const p = [0, 0, 0]; p[u] = a; p[v] = b; const {j, count} = clueAt(model, axis, p);
        const x = a * cw, y = (d[v] - 1 - b) * ch;
        ctx.strokeStyle = '#3a4560'; ctx.lineWidth = 2; ctx.strokeRect(x + 2, y + 2, cw - 4, ch - 4);
        ctx.fillStyle = bad.has(j) ? TOKENS.crack : ok.has(j) ? TOKENS.gold : '#eaf3ff'; ctx.font = `700 ${Math.round(Math.min(cw, ch) * .55)}px Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(count), x + cw / 2, y + ch / 2 + 2);
        if (ok.has(j)) { ctx.strokeStyle = TOKENS.gold; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + cw * .3, y + ch * .86); ctx.lineTo(x + cw * .7, y + ch * .86); ctx.stroke(); }
        if (bad.has(j)) { ctx.strokeStyle = TOKENS.crack; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + cw * .2, y + ch * .2); ctx.lineTo(x + cw * .8, y + ch * .8); ctx.stroke(); }
      }
      sl.s.tex.needsUpdate = true;
    }
  }
  return {
    root, kind: 'crystal', k: 0, flame: fl, radius: 1.6, height: H + 1.6, dims: d,
    setSlice(axis, index) { sliceAxis = axis; sliceIndex = Math.max(0, Math.min(d[axis] - 1, index)); return {axis: sliceAxis, index: sliceIndex}; },
    slice: () => ({axis: sliceAxis, index: sliceIndex}),
    pick(camera, x, y, w, h) { ndc.set(x / w * 2 - 1, -(y / h) * 2 + 1); ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(cubes.filter((_, i) => inSlice(i)).map(c => c.m), false)[0]; return hit ? {kind: 'voxel', id: hit.object.userData.voxel} : null; },
    sync(state, check, hint, t) {
      drawSlates(check);
      const hot = new Set((hint?.targets ?? []).filter(f => f.t === 'voxel').map(f => f.id)), foc = new Set((hint?.focus ?? []).filter(f => f.t === 'voxel').map(f => f.id));
      const conflicted = new Set(check.conflicts.filter(f => f.t === 'line').flatMap(f => lineCells(d, model.clues[f.id].axis, model.clues[f.id].at)));
      cubes.forEach(({m, line}, i) => {
        const v = state.v[i], on = inSlice(i);
        m.visible = v === 1 || on || foc.has(i);
        m.material.opacity = v === 1 ? .96 : on ? (v === 2 ? .1 : .2) : .08; m.material.color.set(v === 1 ? '#ffd27a' : '#9bb4d6');
        m.material.emissive.set(v === 1 ? '#c9780e' : hot.has(i) ? '#8a6a1e' : '#0a1220'); m.material.emissiveIntensity = v === 1 ? .7 + (conflicted.has(i) ? 0 : 0) : hot.has(i) ? .8 + .3 * Math.sin(t * TAU) : .25;
        line.material.color.set(hot.has(i) ? TOKENS.gold : on ? '#ffffff' : '#7fa6d9'); line.material.opacity = on ? .9 : .3; line.visible = true;
        m.scale.setScalar(hot.has(i) ? 1 + .08 * Math.sin(t * TAU) : 1);
      });
    },
  };
}

// ----------------------------------------------------------------- 2D slice editor (readable clues for all three axes)
export function sliceLayout(model, axis, canvas) {
  const [u, v] = [0, 1, 2].filter(a => a !== axis), d = model.dims, W = canvas.width, Hh = canvas.height, pad = 36;
  const cell = Math.min((W - pad * 2) / d[u], (Hh - pad * 2) / d[v]), x0 = (W - cell * d[u]) / 2 - pad / 4, y0 = pad * .7;
  return {u, v, cell, x0, y0, cols: d[u], rows: d[v]};
}
export function sliceHit(model, axis, index, canvas, x, y) {
  const L = sliceLayout(model, axis, canvas), c = Math.floor((x - L.x0) / L.cell), r = Math.floor((y - L.y0) / L.cell);
  if (c < 0 || r < 0 || c >= L.cols || r >= L.rows) return null;
  const p = [0, 0, 0]; p[axis] = index; p[L.u] = c; p[L.v] = L.rows - 1 - r;
  return voxelIndex(model.dims, p[0], p[1], p[2]);
}
export function drawSlice(canvas, model, state, check, axis, index, hint) {
  const ctx = canvas.getContext('2d'), L = sliceLayout(model, axis, canvas), d = model.dims;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const bad = new Set(check.conflicts.filter(f => f.t === 'line').map(f => f.id)), ok = new Set(check.satisfied.filter(f => f.t === 'line').map(f => f.id));
  const hot = new Set((hint?.targets ?? []).filter(f => f.t === 'voxel').map(f => f.id));
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const num = (j, count, x, y, size, round) => { ctx.fillStyle = bad.has(j) ? TOKENS.crack : ok.has(j) ? TOKENS.gold : '#cfe0ff'; ctx.font = `700 ${size}px Georgia, serif`; ctx.fillText(String(count), x, y); if (ok.has(j)) { ctx.strokeStyle = TOKENS.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - size * .35, y + size * .62); ctx.lineTo(x + size * .35, y + size * .62); ctx.stroke(); } if (bad.has(j)) { ctx.strokeStyle = TOKENS.crack; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - size * .4, y - size * .4); ctx.lineTo(x + size * .4, y + size * .4); ctx.stroke(); } void round; };
  for (let r = 0; r < L.rows; r++) for (let c = 0; c < L.cols; c++) {
    const p = [0, 0, 0]; p[axis] = index; p[L.u] = c; p[L.v] = L.rows - 1 - r;
    const i = voxelIndex(d, p[0], p[1], p[2]), v = state.v[i], x = L.x0 + c * L.cell, y = L.y0 + r * L.cell;
    ctx.fillStyle = v === 1 ? 'rgba(255,200,100,.88)' : '#101827'; ctx.strokeStyle = hot.has(i) ? TOKENS.gold : '#5d7096'; ctx.lineWidth = hot.has(i) ? 4 : 2;
    ctx.beginPath(); ctx.roundRect(x + 4, y + 4, L.cell - 8, L.cell - 8, 10); ctx.fill(); ctx.stroke();
    if (v === 2) { ctx.strokeStyle = TOKENS.cold; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + L.cell * .3, y + L.cell * .7); ctx.lineTo(x + L.cell * .7, y + L.cell * .3); ctx.stroke(); }
    const through = clueAt(model, axis, p); // the line that runs through this layer
    ctx.globalAlpha = .9; num(through.j, through.count, x + L.cell * .78, y + L.cell * .24, Math.round(L.cell * .24)); ctx.globalAlpha = 1;
    if (v === 1) { ctx.fillStyle = '#3a2108'; ctx.beginPath(); ctx.arc(x + L.cell * .5, y + L.cell * .56, L.cell * .17, 0, TAU); ctx.fill(); }
  }
  // clues for the two lines that lie inside this layer: row sums on the right, column sums below
  for (let r = 0; r < L.rows; r++) { const p = [0, 0, 0]; p[axis] = index; p[L.v] = L.rows - 1 - r; const {j, count} = clueAt(model, L.u, p); num(j, count, L.x0 + L.cols * L.cell + 20, L.y0 + (r + .5) * L.cell, 20); }
  for (let c = 0; c < L.cols; c++) { const p = [0, 0, 0]; p[axis] = index; p[L.u] = c; const {j, count} = clueAt(model, L.v, p); num(j, count, L.x0 + (c + .5) * L.cell, L.y0 + L.rows * L.cell + 20, 20); }
  ctx.fillStyle = '#8f97a8'; ctx.font = '600 12px system-ui'; ctx.textAlign = 'left'; ctx.fillText(`Layer ${index + 1} of ${d[axis]} · across ${axisName(axis)}  ·  →${axisName(L.u)} ↑${axisName(L.v)}`, 8, 12);
}
