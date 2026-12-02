// X05 Facet Lock view: stacked glass rings inside the lantern frame. A ring turns by whole slots; the symbols on
// the underside of one ring face the symbols on the top of the next. Frame rings are bronze with rivets.
import {Group, Mesh, MeshStandardMaterial, BoxGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, CanvasTexture, SRGBColorSpace, Color, SphereGeometry, Raycaster, Vector2} from 'three';
import {faceTexture, flame} from './shell.js';
import {PALETTE} from './paint.js';
import {TOKENS} from '../../../experiments/rq-x01/creative/signals.js';
import {socketAt} from '../logic/x05';

const TAU = Math.PI * 2;
export const SYMBOLS = ['circle', 'triangle', 'square'];
const SYMCOL = ['#ffd27a', '#8fe0ff', '#ff9ec7'];
function drawSymbol(ctx, id, x, y, r, dim = false) {
  ctx.save(); ctx.fillStyle = dim ? 'rgba(255,255,255,.25)' : SYMCOL[id]; ctx.strokeStyle = '#05070c'; ctx.lineWidth = 6; ctx.beginPath();
  if (id === 0) ctx.arc(x, y, r, 0, TAU);
  else if (id === 1) { ctx.moveTo(x, y - r * 1.1); ctx.lineTo(x + r * 1.05, y + r * .85); ctx.lineTo(x - r * 1.05, y + r * .85); ctx.closePath(); }
  else ctx.rect(x - r * .9, y - r * .9, r * 1.8, r * 1.8);
  ctx.stroke(); ctx.fill(); ctx.restore();
}
function panelTexture(model, i, slot, fixed) {
  const c = document.createElement('canvas'); c.width = 160; c.height = 220; const ctx = c.getContext('2d');
  const base = fixed ? [30, 55, 38] : PALETTE[(i * 3 + 1) % PALETTE.length];
  const g = ctx.createLinearGradient(0, 0, 160, 220); g.addColorStop(0, `hsl(${base[0]} ${base[1] * .6}% ${Math.min(80, base[2] + 8)}%)`); g.addColorStop(1, `hsl(${base[0]} ${base[1] * .5}% ${base[2] * .55}%)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 160, 220); ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 8; ctx.strokeRect(0, 0, 160, 220);
  const sock = (row, y) => { const v = row ? row[slot] : undefined; if (row === null || row === undefined) return; if (v == null) { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(80, y, 16, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } else drawSymbol(ctx, v, 80, y, 22); };
  sock(model.top[i], 44); sock(model.bottom[i], 176);
  if (fixed) { ctx.fillStyle = '#b8914f'; for (const [x, y] of [[16, 16], [144, 16], [16, 204], [144, 204]]) { ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill(); } }
  const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace; return tex;
}

export function createRingsView({model, glowTexture, reduced}) {
  const n = model.slots, k = model.rings, R = .78, bandH = .44, gap = .16, fixed = new Set(model.fixed);
  const root = new Group(), rings = [], seamMarks = [];
  const total = k * bandH + (k - 1) * gap, top = total / 2;
  const iron = new MeshStandardMaterial({color: '#3a2c1f', metalness: .85, roughness: .38, emissive: '#140c05'});
  const base = new Mesh(new CylinderGeometry(R + .26, R + .36, .22, 24), iron); base.position.y = -top - .3; root.add(base);
  const cap = new Mesh(new CylinderGeometry(R + .22, R + .28, .16, 24), iron); cap.position.y = top + .26; root.add(cap);
  const roof = new Mesh(new ConeGeometry(R + .2, .75, 24), iron); roof.position.y = top + .72; root.add(roof);
  const hook = new Mesh(new TorusGeometry(.16, .035, 10, 24), iron); hook.position.y = top + 1.22; root.add(hook);
  for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + Math.PI / 4, post = new Mesh(new BoxGeometry(.1, total + .5, .1), new MeshStandardMaterial({color: '#c9a35c', metalness: .75, roughness: .3})); post.position.set((R + .22) * Math.sin(a), 0, (R + .22) * Math.cos(a)); root.add(post); }
  const fl = flame(glowTexture); fl.sprite.scale.set(1.1, 1.5, 1); root.add(fl.sprite, fl.light);
  const pw = TAU * R / n * .93;
  for (let i = 0; i < k; i++) {
    const g = new Group(), y = top - bandH / 2 - i * (bandH + gap); g.position.y = y; root.add(g);
    const meshes = [];
    for (let p = 0; p < n; p++) {
      const tex = panelTexture(model, i, p, fixed.has(i)), mat = new MeshStandardMaterial({map: tex, emissiveMap: tex, emissive: new Color('#ffffff'), emissiveIntensity: .5, roughness: .3, metalness: .1});
      const m = new Mesh(new BoxGeometry(pw, bandH, .07), mat), a = -p * TAU / n; m.position.set(R * Math.sin(a), 0, R * Math.cos(a)); m.rotation.y = a; m.userData.ring = i; g.add(m); meshes.push(m);
    }
    rings.push({g, y, shown: model.offsets[i], target: model.offsets[i], meshes, selected: false});
  }
  // seam markers sit between rings at every world slot
  for (let i = 0; i < k - 1; i++) {
    const y = top - bandH - i * (bandH + gap) - gap / 2; const row = [];
    for (let p = 0; p < n; p++) { const a = -p * TAU / n, m = new Mesh(new SphereGeometry(.05, 10, 8), new MeshStandardMaterial({color: '#555', emissive: '#222'})); m.position.set((R + .02) * Math.sin(a), y, (R + .02) * Math.cos(a)); root.add(m); row.push(m); }
    seamMarks.push(row);
  }
  const ray = new Raycaster(), ndc = new Vector2();
  const allMeshes = rings.flatMap(r => r.meshes);
  return {
    root, kind: 'rings', k: 0, flame: fl, radius: R + .4, height: total + 2.4,
    pick(camera, x, y, w, h) { ndc.set(x / w * 2 - 1, -(y / h) * 2 + 1); ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(allMeshes, false)[0]; return hit ? {kind: 'ring', id: hit.object.userData.ring} : null; },
    ringState(i) { return rings[i]; },
    sync(state, check, hint, t, dt) {
      const step = TAU / n, fcheck = new Map(check.conflicts.filter(f => f.t === 'edge').map(f => [f.id, 'bad'])), open = new Set((check.open ?? []).map(f => f.id)), ok = new Set(check.satisfied.filter(f => f.t === 'edge').map(f => f.id));
      rings.forEach((r, i) => {
        r.target = state.o[i];
        if (!r.drag) { let d = r.target - r.shown; d = ((d % n) + n * 1.5) % n - n / 2; r.shown = reduced ? r.target : (Math.abs(d) < .01 ? r.target : r.shown + d * Math.min(1, dt * 12)); }
        r.g.rotation.y = -r.shown * step;
        const hot = hint && hint.targets.some(f => f.t === 'ring' && f.id === i), foc = hint && hint.focus.some(f => f.t === 'ring' && f.id === i), lock = state.lock[i];
        for (const m of r.meshes) m.material.emissiveIntensity = .5 + (hot ? .35 + .15 * Math.sin(t * TAU) : foc ? .2 : 0) + (lock ? .08 : 0);
        r.g.scale.setScalar(hot ? 1.03 + .01 * Math.sin(t * TAU) : 1);
      });
      for (let i = 0; i < k - 1; i++) for (let p = 0; p < n; p++) {
        const a = socketAt(model.bottom[i], state.o[i], p, n), b = socketAt(model.top[i + 1], state.o[i + 1], p, n), key = `${i}:${p}`, mk = seamMarks[i][p], mat = mk.material;
        const both = a != null && b != null, state_ = fcheck.has(key) ? 'bad' : open.has(key) ? 'open' : both ? 'match' : 'free';
        mat.color.set(state_ === 'bad' ? TOKENS.crack : state_ === 'open' ? TOKENS.cold : state_ === 'match' ? TOKENS.gold : '#555'); mat.emissive.set(state_ === 'match' ? '#c9962e' : state_ === 'bad' ? '#7a1f1f' : state_ === 'open' ? '#33506f' : '#222');
        mk.scale.setScalar(state_ === 'match' ? 1.6 : state_ === 'free' ? .7 : 1.25);
      }
    },
  };
}
