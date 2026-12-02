// RQ-X01 stage: plays X01–X06 on the 0.6.0 lantern (same scene, camera, bloom, backdrop, glass, finish and
// particles as main.js). X00 never comes through here: it runs on the unchanged native game.
import {Vector3, CylinderGeometry, Mesh, MeshBasicMaterial, SphereGeometry, Sprite, SpriteMaterial, AdditiveBlending, CanvasTexture, SRGBColorSpace, DoubleSide, Quaternion, Raycaster, Vector2, Group} from 'three';
import {createEngine} from '../logic/engine';
import {createCues} from '../../../experiments/rq-x01/creative/sfx.js';
import {TOKENS, cellRect} from '../../../experiments/rq-x01/creative/signals.js';
import {createParticles} from '../../effects/particles.js';
import {updateFinish, glowOf} from '../../rendering/finish.js';
import {disposeTree} from '../../rendering/dispose.ts';
import {E, createFaces} from './shell.js';
import {embed, paintX01, paintX02, paintX03Face, paintX04} from './paint.js';
import {createRingsView} from './rings.js';
import {createCrystalView, drawSlice, sliceHit, axisName, sliceLayout} from './crystal.js';
import {x01Geometry} from '../logic/x01';
import {x04Geometry} from '../logic/x04';

const TAU = Math.PI * 2;
const FACE_MARGIN = 18 / 512;

export function createStage(ctx) {
  const {Ze, qe, dr, Ts, backdrop, at, snd, toast, reduced} = ctx;
  const cues = createCues({ye: snd.ye, vibrate: snd.ur});
  let eng = null, task = null, view = null, built = null, group = null, yaw = 0, yawT = 0, pitch = .12, hint = null, hintUntil = 0, lastCheck = null, dirty = true, active = false, glowPulse = 0, drag = null, geo = null, chords = [], channelFocus = -1;
  let particles = null, onChange = () => {}, onSolved = () => {}, ringBar = null, slicePanel = null, sliceCtl = null;
  const ray = new Raycaster(), ndc = new Vector2(), tmp = new Vector3();
  const flow = {actions: 0, conflicts: 0, hints: [0, 0, 0], undos: 0, resets: 0};

  // ------------------------------------------------------------------------------------------ building
  function dispose() {
    if (!group) return;
    particles?.clear();
    Ze.remove(group); disposeTree(group, new Set([ctx.Fc, ctx.S1])); group = null; built = null; view = null; chords = [];
    ringBar?.remove(); ringBar = null; slicePanel?.remove(); slicePanel = null; sliceCtl?.remove(); sliceCtl = null;
  }
  function frame() {
    if (!view) return;
    const k = view.k || 4, fc = view.kind === 'faces';
    const r = fc ? (k === 1 ? E * .62 : k === 2 ? 1.45 : E / (2 * Math.sin(Math.PI / k)) + .4) : view.radius, w = 2 * r + .5, h = fc ? (k === 1 ? E + 1.6 : E + 2.8) : view.height;
    const f = qe.fov * Math.PI / 180, dh = h / 2 / Math.tan(f / 2), dw = w / 2 / Math.tan(f / 2) / qe.aspect, d = (Math.max(dh, dw) + r * .5) * (view.kind === 'rings' ? 1.1 + .07 * Math.max(0, task.model.rings - 2) : 1);
    const look = view.kind === 'crystal' ? -1.1 : view.kind === 'rings' ? -(.35 + (view.height - 2.4) * .3) : 0.05;
    qe.position.set(0, look + d * .2, d); qe.lookAt(0, look, 0);
  }
  function cellWorld(face, row, col, z = .04) { // centre of a pane in group-local space
    const n = built.n, a = (1 - 2 * FACE_MARGIN) / n, l = FACE_MARGIN + (col + .5) * a - .5, c = .5 - (FACE_MARGIN + (row + .5) * a);
    tmp.set(l * E, c * E, z); const w = built.faces[face].localToWorld(tmp.clone()); return group.worldToLocal(w);
  }
  function build(t, engine) {
    dispose(); task = t; eng = engine; hint = null; flow.actions = 0; flow.conflicts = 0; flow.hints = [0, 0, 0]; flow.undos = 0; flow.resets = 0;
    const m = t.model, fam = t.family; let v;
    if (fam === 'X01') { geo = x01Geometry(m); const {n, ro, co} = embed(m.w, m.h); v = faces(1, n, (f, r, c) => { const gx = c - co, gy = r - ro; return gx < 0 || gy < 0 || gx >= m.w || gy >= m.h || geo.varOf[gy * m.w + gx] < 0; }, 2); }
    else if (fam === 'X02') { const {n, ro, co} = embed(m.w, m.h); v = faces(1, n, (f, r, c) => { const gx = c - co, gy = r - ro; return gx < 0 || gy < 0 || gx >= m.w || gy >= m.h; }, 4); }
    else if (fam === 'X03') { v = faces(m.faces, m.n, () => false, 1); }
    else if (fam === 'X04') { geo = x04Geometry(m); const {n, ro, co} = embed(m.w, m.h); v = faces(1, n, (f, r, c) => { const gx = c - co, gy = r - ro; return gx < 0 || gy < 0 || gx >= m.w || gy >= m.h; }, 3); }
    else if (fam === 'X05') v = createRingsView({model: m, glowTexture: ctx.Fc, reduced});
    else if (fam === 'X06') v = createCrystalView({model: m, glowTexture: ctx.Fc, reduced});
    view = v; group = v.root; Ze.add(group); group.updateMatrixWorld(true);
    if (fam === 'X03') makeChords();
    particles = createParticles({scene: Ze, glowTexture: ctx.Fc, ringTexture: ctx.S1, reducedMotion: reduced, cellPosition: id => particleAt(id), cellNormal: () => new Vector3(0, 0, 1)});
    yaw = yawT = 0; pitch = .12; backdrop.setChapter(({X01: 0, X02: 1, X03: 2, X04: 3, X05: 4, X06: 5})[fam] ?? 0, 'chapter', true);
    frame(); buildControls(); dirty = true; active = true;
    refreshHud(); paintAll(0);
  }
  function faces(k, n, hidden, chapter) {
    built = createFaces({k, n, glowTexture: ctx.Fc, hidden, chapter});
    built.n = n; built.kind = 'faces'; built.k = k;
    if (task.family === 'X03') for (const f of built.faces) { f.material.transparent = true; f.material.opacity = .62; f.material.depthWrite = false; f.material.side = DoubleSide; }
    if (task.family === 'X03') { const seen = new Set(); for (const p of built.glass.panes) { const mat = p.mesh.material; if (seen.has(mat)) continue; seen.add(mat); mat.transparent = true; mat.opacity = .5; mat.depthWrite = false; mat.side = DoubleSide; } }
    return built;
  }
  const particleAt = id => {
    if (!view || !group) return new Vector3();
    if (built && task.family === 'X03') { const n = task.model.n; return group.localToWorld(cellWorld((id / (n * n)) | 0, (((id % (n * n)) / n) | 0), id % n, .06)); }
    if (built) { const m = task.model, n = built.n, {ro, co} = embed(m.w ?? n, m.h ?? n); let g = id; if (task.family === 'X01') g = geo.white[id]; return group.localToWorld(cellWorld(0, ro + ((g / m.w) | 0), co + (g % m.w), .06)); }
    return group.localToWorld(new Vector3(0, 0, 0));
  };
  // The interior channels of X03: one straight chord per channel, from the real pane centres of the two faces.
  function makeChords() {
    const m = task.model; chords = [];
    m.channels.forEach((ch, k) => {
      const a = cellWorld(ch.a[0], ch.a[1], ch.a[2], .09), b = cellWorld(ch.b[0], ch.b[1], ch.b[2], .09);
      const len = a.distanceTo(b), g = new Group();
      const body = new Mesh(new CylinderGeometry(.014, .014, len, 8), new MeshBasicMaterial({color: TOKENS.cold, transparent: true, opacity: .85, blending: AdditiveBlending, depthWrite: false}));
      body.position.copy(a).add(b).multiplyScalar(.5); body.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize());
      const orb = (p) => { const o = new Mesh(new SphereGeometry(.05, 12, 10), new MeshBasicMaterial({color: TOKENS.cold, transparent: true, opacity: .95})); o.position.copy(p); return o; };
      const label = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#0b1018'; x.beginPath(); x.arc(32, 32, 26, 0, TAU); x.fill(); x.strokeStyle = TOKENS.cold; x.lineWidth = 4; x.stroke(); x.fillStyle = '#eaf3ff'; x.font = '700 34px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ABCDEF'[k] ?? '*', 32, 34); const tx = new CanvasTexture(c); tx.colorSpace = SRGBColorSpace; const s = new Sprite(new SpriteMaterial({map: tx, transparent: true, depthTest: false})); s.scale.setScalar(.2); s.position.copy(a).add(b).multiplyScalar(.5); return s; })();
      const oa = orb(a), ob = orb(b); g.add(body, oa, ob, label); group.add(g); chords.push({g, body, oa, ob, label, k});
    });
  }
  function updateChords() {
    if (!chords.length) return;
    const n = task.model.n, s = eng.state, ch = lastCheck;
    chords.forEach(c => {
      const def = task.model.channels[c.k], la = s.c[def.a[0] * n * n + def.a[1] * n + def.a[2]] === 1, lb = s.c[def.b[0] * n * n + def.b[1] * n + def.b[2]] === 1;
      const bad = la && lb, foc = channelFocus === c.k || (hint && hint.focus.some(f => f.t === 'channel' && f.id === c.k));
      const col = bad ? TOKENS.crack : (la || lb) ? TOKENS.gold : TOKENS.cold;
      for (const o of [c.body, c.oa, c.ob]) o.material.color.set(col);
      c.oa.material.color.set(la ? TOKENS.gold : bad ? TOKENS.crack : TOKENS.cold); c.ob.material.color.set(lb ? TOKENS.gold : bad ? TOKENS.crack : TOKENS.cold);
      c.body.scale.set(foc ? 2.2 : 1, 1, foc ? 2.2 : 1); void ch;
    });
  }

  // ------------------------------------------------------------------------------------------ painting
  function paintAll(t) {
    if (!eng || !view) return;
    const check = lastCheck = eng.check(), s = eng.state, h = hint && performance.now() < hintUntil ? hint : null, m = task.model;
    if (view.kind === 'faces') {
      built.faces.forEach((_, f) => {
        const c = built.textures[f].c.getContext('2d');
        if (task.family === 'X01') paintX01(c, geo, s, check, h, t, task);
        else if (task.family === 'X02') paintX02(c, m, s, check, h, t, task, task.index === 1 && !eng.canUndo ? firstTurnTile() : null);
        else if (task.family === 'X03') paintX03Face(c, m, f, s, check, h, t, channelFocus);
        else paintX04(c, geo, s, check, h, t);
        built.textures[f].tex.needsUpdate = true;
      });
      updateChords();
    } else view.sync(s, check, h, t, 1 / 60);
    if (slicePanel) drawSlice(slicePanel, m, s, check, view.slice().axis, view.slice().index, h);
    if (!h) { const nc = check.conflicts.length; setNotice(nc && !eng.solved ? `${nc} rule ${nc === 1 ? 'conflict' : 'conflicts'} marked with ✕ — press the bulb to see why` : ''); }
    backdrop.setProgress(eng.solved ? 1 : check.progress);
    refreshHud();
  }
  // Task 1 of X02: a pane that is wrong right now gets the rotate arrow (the first one that still has to turn).
  function firstTurnTile() { const a = eng.adapter, s = eng.state; const i = a.csp.domains.findIndex((d, k) => d.length === 1 && d[0] !== s.o[k]); return i >= 0 ? i : null; }

  // ------------------------------------------------------------------------------------------ input
  function uvToHit(face, u, v) {
    const m = task.model, n = built.n, x = (u - FACE_MARGIN) / (1 - 2 * FACE_MARGIN), y = (1 - v - FACE_MARGIN) / (1 - 2 * FACE_MARGIN);
    if (x < 0 || y < 0 || x >= 1 || y >= 1) return null;
    const col = Math.floor(x * n), row = Math.floor(y * n), fx = x * n - col, fy = y * n - row;
    if (task.family === 'X03') return {kind: 'cell', id: face * n * n + row * n + col};
    const {ro, co} = embed(m.w, m.h), gx = col - co, gy = row - ro;
    if (gx < 0 || gy < 0 || gx >= m.w || gy >= m.h) return null;
    if (task.family === 'X01') { const vv = geo.varOf[gy * m.w + gx]; return vv < 0 ? null : {kind: 'cell', id: vv}; }
    if (task.family === 'X02') return {kind: 'tile', id: gy * m.w + gx};
    // X04: the nearest joint of the pane that was touched
    const cand = [[fy, 'N'], [1 - fy, 'S'], [fx, 'W'], [1 - fx, 'E']].sort((a, b) => a[0] - b[0])[0];
    if (cand[0] > .36) return null;
    const g = gy * m.w + gx, other = cand[1] === 'N' ? g - m.w : cand[1] === 'S' ? g + m.w : cand[1] === 'W' ? g - 1 : g + 1;
    if ((cand[1] === 'N' && gy === 0) || (cand[1] === 'S' && gy === m.h - 1) || (cand[1] === 'W' && gx === 0) || (cand[1] === 'E' && gx === m.w - 1)) return null;
    const pair = [Math.min(g, other), Math.max(g, other)], id = geo.edges.findIndex(([a, b]) => a === pair[0] && b === pair[1]);
    return id < 0 ? null : {kind: 'edge', id};
  }
  function pickAt(x, y) {
    if (!view) return null;
    if (view.kind !== 'faces') return view.pick(qe, x, y, innerWidth, innerHeight);
    ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, qe);
    const hit = ray.intersectObjects(built.faces, false)[0];
    if (!hit || !hit.uv) return null;
    const normal = new Vector3(0, 0, 1).applyQuaternion(hit.object.getWorldQuaternion(new Quaternion()));
    if (task.family !== 'X03' && normal.dot(qe.position.clone().sub(hit.point).normalize()) < .2) return null;
    const hh = uvToHit(hit.object.userData.face, hit.uv.x, hit.uv.y);
    return hh && {...hh, face: hit.object.userData.face};
  }
  function act(a) {
    if (!eng || eng.solved) return false;
    const before = eng.check(), s0 = before.satisfied.length, c0 = before.conflicts.length;
    if (!eng.act(a)) return false;
    flow.actions++; hint = null; dirty = true; onChange({type: 'action', action: a});
    const after = eng.check(); paintAll(performance.now() / 1000 % 1);
    if (after.conflicts.length > c0 && (a.type === 'tap' || a.type === 'rotate' || a.type === 'turn' || a.type === 'lock')) { flow.conflicts++; cues.conflict(); backdrop.flash('#ff5a5a', .45); }
    else if (eng.solved) solved();
    else if (after.satisfied.length > s0) { cues.partial(); backdrop.pulse(.4); }
    else sound(a);
    return true;
  }
  function sound(a) {
    const s = eng.state;
    if (a.type === 'mark') cues.mark();
    else if (a.type === 'rotate' || a.type === 'turn') cues.rotate(a.id + (a.value ?? 1));
    else if (a.type === 'lock') cues.mark();
    else if (task.family === 'X04') cues.cut();
    else if (task.family === 'X06') cues.voxel(s.v[a.id] === 1);
    else if ((s.c ? s.c[a.id] : 0) === 1) { cues.place(a.id); backdrop.pulse(.3); particles?.emit(a.id, 14); } else cues.remove();
  }
  function solved() {
    glowPulse = 1; cues.solved(); backdrop.flash('#ffe2b0', 1); backdrop.ripple(0, 0, 1.6); backdrop.pulse(1);
    if (!reduced) for (let i = 0; i < 24; i++) setTimeout(() => particles?.emit(Math.floor(Math.random() * 12), 12), Math.random() * 900);
    onSolved(task, flow);
  }
  function tapHit(h) {
    if (!h) return;
    const f = task.family;
    if (f === 'X01' || f === 'X03' || f === 'X06') { if (f === 'X03' && eng.adapter.act(eng.state, {type: 'tap', id: h.id}) === null) { toast('Fixed light'); cues.conflict(); return; } act({type: 'tap', id: h.id}); }
    else if (f === 'X02') { if (eng.state.lock[h.id]) { toast('Locked · hold to unlock'); return; } act({type: 'rotate', id: h.id}); }
    else if (f === 'X04') act({type: 'tap', id: h.id});
    else if (f === 'X05') { if (task.model.fixed.includes(h.id)) { toast('Frame ring · fixed'); return; } if (eng.state.lock[h.id]) { toast('Locked · hold to unlock'); return; } act({type: 'turn', id: h.id, value: 1}); }
  }
  function holdHit(h) {
    if (!h) return;
    const f = task.family;
    if (f === 'X02' || f === 'X05') { if (f === 'X05' && task.model.fixed.includes(h.id)) return; act({type: 'lock', id: h.id}); }
    else act({type: 'mark', id: h.id});
  }
  let pe = null, holdTimer = 0;
  Ts.addEventListener('pointerdown', ev => {
    if (!active || !view || at('game').hidden) return;
    snd.wn(); Ts.setPointerCapture(ev.pointerId);
    const h = pickAt(ev.clientX, ev.clientY);
    pe = {t0: performance.now(), x: ev.clientX, y: ev.clientY, yaw0: yaw, pitch0: pitch, moved: false, held: false, vx: 0, lx: ev.clientX, lt: performance.now(), hit: h, ringDrag: null};
    if (view.kind === 'rings' && h && h.kind === 'ring' && !task.model.fixed.includes(h.id) && !eng.state.lock[h.id]) { const r = view.ringState(h.id); pe.ringDrag = {id: h.id, shown0: r.shown}; r.drag = true; }
    clearTimeout(holdTimer); holdTimer = setTimeout(() => { if (pe && !pe.moved && pe.hit) { pe.held = true; holdHit(pe.hit); } }, 380);
  });
  Ts.addEventListener('pointermove', ev => {
    if (!pe) return;
    const dx = ev.clientX - pe.x, dy = ev.clientY - pe.y;
    if (!pe.moved && Math.hypot(dx, dy) > 9) { pe.moved = true; clearTimeout(holdTimer); at('intro').hidden = true; }
    if (!pe.moved) return;
    if (pe.ringDrag) { const r = view.ringState(pe.ringDrag.id), slots = task.model.slots; r.shown = pe.ringDrag.shown0 - dx / 90 * 1; r.g.rotation.y = -r.shown * TAU / slots; return; }
    if (task.family === 'X05' || task.family === 'X06' || (built && built.k > 1)) { yaw = pe.yaw0 + dx * .0085; yawT = yaw; } else { yaw = Math.max(-.35, Math.min(.35, pe.yaw0 + dx * .0025)); yawT = yaw; }
    pitch = Math.max(-.25, Math.min(.5, pe.pitch0 + dy * .004)); const now = performance.now(); pe.vx = (ev.clientX - pe.lx) / Math.max(1, now - pe.lt); pe.lx = ev.clientX; pe.lt = now;
  });
  Ts.addEventListener('pointerup', ev => {
    clearTimeout(holdTimer); if (!pe) return; const p = pe; pe = null;
    if (p.ringDrag) {
      const r = view.ringState(p.ringDrag.id); r.drag = false;
      if (p.moved) { const slots = task.model.slots; let steps = Math.round(r.shown) - eng.state.o[p.ringDrag.id]; steps = ((steps % slots) + slots * 1.5) % slots - slots / 2; steps = Math.round(steps); if (steps) act({type: 'turn', id: p.ringDrag.id, value: steps}); else { r.shown = eng.state.o[p.ringDrag.id]; } return; }
    }
    if (p.moved) { if (built && built.k > 1) { const st = TAU / built.k; yawT = Math.round((yaw + p.vx * .35) / st) * st; } else if (built) yawT = 0; snd.ye(900, .05, .015); return; }
    if (!p.held && p.hit && performance.now() - p.t0 >= 380) { p.held = true; holdHit(p.hit); } // a slow frame must not turn a long press into a tap
    if (p.held) return;
    if (view.kind === 'crystal') { if (p.hit) act({type: 'tap', id: p.hit.id}); return; }
    tapHit(p.hit);
  });
  Ts.addEventListener('pointercancel', () => { clearTimeout(holdTimer); if (pe?.ringDrag) view.ringState(pe.ringDrag.id).drag = false; pe = null; });

  // ------------------------------------------------------------------------------------------ controls
  function buildControls() {
    const m = task.model, bottom = document.querySelector('.bottom');
    const hasFaces = task.family === 'X03' && m.faces > 1;
    at('faces').hidden = !hasFaces; at('hintSwipe').hidden = !hasFaces;
    at('faces').innerHTML = hasFaces ? [...Array(m.faces)].map((_, i) => `<button type="button" aria-label="Turn to face ${i + 1}" data-face="${i}"></button>`).join('') : '';
    if (task.family === 'X05') {
      ringBar = document.createElement('div'); ringBar.className = 'rq-rings'; ringBar.setAttribute('role', 'group'); ringBar.setAttribute('aria-label', 'Rings');
      for (let i = 0; i < m.rings; i++) {
        const fixed = m.fixed.includes(i), row = document.createElement('div'); row.className = 'rq-ring' + (fixed ? ' fixed' : '');
        row.innerHTML = `<span>Ring ${i + 1}${fixed ? ' · fixed' : ''}</span>` + (fixed ? '' : `<button type="button" data-ring="${i}" data-dir="-1" aria-label="Turn ring ${i + 1} right">▶</button><button type="button" data-ring="${i}" data-dir="1" aria-label="Turn ring ${i + 1} left">◀</button><button type="button" data-ring="${i}" data-lock="1" aria-label="Lock ring ${i + 1}" aria-pressed="false">Lock</button>`);
        ringBar.append(row);
      }
      ringBar.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; const i = +b.dataset.ring; if (b.dataset.lock) act({type: 'lock', id: i}); else if (eng.state.lock[i]) toast('Locked · unlock first'); else act({type: 'turn', id: i, value: +b.dataset.dir}); };
      document.body.append(ringBar); requestAnimationFrame(place);
    }
    if (task.family === 'X06') {
      slicePanel = document.createElement('canvas'); slicePanel.className = 'rq-slice'; slicePanel.width = 440; slicePanel.height = 360; slicePanel.setAttribute('aria-label', 'Layer editor'); slicePanel.setAttribute('role', 'img');
      sliceCtl = document.createElement('div'); sliceCtl.className = 'rq-slicectl';
      sliceCtl.innerHTML = `<div class="seg" role="group" aria-label="Slice direction">${[0, 1, 2].map(a => `<button type="button" data-axis="${a}" aria-pressed="${a === 2}">Across ${axisName(a)}</button>`).join('')}</div><div class="seg"><button type="button" data-layer="-1" aria-label="Previous layer">‹</button><b></b><button type="button" data-layer="1" aria-label="Next layer">›</button></div>`;
      view.setSlice(2, 0);
      sliceCtl.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; const s = view.slice(); if (b.dataset.axis != null) view.setSlice(+b.dataset.axis, 0); else view.setSlice(s.axis, s.index + +b.dataset.layer); sliceBar(); paintAll(0); snd.ye(660, .08, .025); };
      slicePanel.addEventListener('pointerdown', ev => { const r = slicePanel.getBoundingClientRect(), s = view.slice(); const id = sliceHit(m, s.axis, s.index, slicePanel, (ev.clientX - r.left) * slicePanel.width / r.width, (ev.clientY - r.top) * slicePanel.height / r.height); if (id == null) return; ev.preventDefault(); slicePanel.setPointerCapture(ev.pointerId); let held = false; const t0 = performance.now(), timer = setTimeout(() => { held = true; act({type: 'mark', id}); }, 380); const up = () => { clearTimeout(timer); slicePanel.removeEventListener('pointerup', up); if (!held && performance.now() - t0 >= 380) { held = true; act({type: 'mark', id}); } if (!held) act({type: 'tap', id}); }; slicePanel.addEventListener('pointerup', up); slicePanel.addEventListener('pointercancel', () => clearTimeout(timer), {once: true}); });
      document.body.append(slicePanel, sliceCtl); sliceBar(); requestAnimationFrame(place);
    }
    void bottom;
  }
  function sliceBar() { if (!sliceCtl) return; const s = view.slice(); sliceCtl.querySelectorAll('[data-axis]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.axis === s.axis))); sliceCtl.querySelector('b').textContent = `Layer ${s.index + 1}/${task.model.dims[s.axis]}`; }
  function refreshHud() {
    if (!eng) return;
    at('prog').firstElementChild.style.width = (eng.solved ? 100 : (lastCheck?.progress ?? 0) * 100) + '%';
    at('bUndo').disabled = !eng.canUndo; at('bReset').disabled = !eng.canUndo && !eng.solved && !JSON.stringify(eng.state).match(/[1-9]/g)?.length;
    at('hint').disabled = eng.solved; at('title').textContent = task.title;
    const step = view?.k > 1 ? TAU / view.k : 0;
    if (built && built.k > 1) { const act_ = ((Math.round(-yawT / step) % built.k) + built.k) % built.k; [...at('faces').children].forEach((b, i) => { b.classList.toggle('on', i === act_); b.classList.toggle('done', !!lastCheck?.satisfied.some(f => f.t === 'face' && f.id === i)); }); }
    if (ringBar) ringBar.querySelectorAll('[data-lock]').forEach(b => b.setAttribute('aria-pressed', String(!!eng.state.lock[+b.dataset.ring])));
  }
  at('faces').addEventListener('click', ev => { const b = ev.target.closest('[data-face]'); if (!b || !active || !built) return; const st = TAU / built.k; let target = -Number(b.dataset.face) * st; while (target - yaw > Math.PI) target -= TAU; while (yaw - target > Math.PI) target += TAU; yawT = target; snd.ye(660, .08, .025); });

  // ------------------------------------------------------------------------------------------ frame loop
  function tick(dt, now) {
    if (!active || !group) return;
    const t = now / 1000;
    if (!pe) yaw += (yawT - yaw) * Math.min(1, dt * 8);
    group.rotation.set(pitch * .6, yaw, 0);
    group.position.set(0, Math.sin(t * .8) * .04, 0);
    glowPulse = Math.max(0, glowPulse - dt * .5);
    const o = eng.solved ? 1 : (lastCheck?.progress ?? 0), flick = .85 + .08 * Math.sin(t * 13) + .05 * Math.sin(t * 7.3), fl = view.flame;
    fl.sprite.scale.set((.7 + o * .9 + glowPulse * 1.6) * flick * (view.kind === 'faces' && built.k === 1 ? 2 : 1), (1 + o * 1.1 + glowPulse * 2) * flick * (view.kind === 'faces' && built.k === 1 ? 1.4 : 1), 1);
    fl.sprite.material.color.setHSL(.09 - .04 * (1 - o), 1, .55 + o * .25); fl.light.intensity = (1.2 + o * 5 + glowPulse * 10) * flick;
    ctx.Wu.strength = .3 + o * .15 + glowPulse * 1.3;
    if (view.kind === 'faces') {
      built.faces.forEach(f => { const n = new Vector3(0, 0, 1).applyQuaternion(f.getWorldQuaternion(new Quaternion())), l = qe.position.clone().sub(f.getWorldPosition(new Vector3())).normalize(); f.material.emissiveIntensity = (.72 + glowPulse * .4) * (.35 + .65 * Math.pow(Math.max(0, n.dot(l)), 1.5)) * glowOf(built.finish); });
      updateFinish(built.faces, built.finish, t);
      built.glass.update(now);
    }
    // repaint while a hint is up (pulsing) or the board animates; otherwise only on change
    const hintOn = hint && now < hintUntil;
    if (hintOn || dirty || (hint && !hintOn)) { if (hint && !hintOn) { hint = null; setNotice(''); } paintAll(reduced ? 0 : (t * .8) % 1); dirty = false; }
    else if (view.kind !== 'faces' || task.family === 'X01') { /* beams glint */ if (!reduced && task.family === 'X01' && eng.state.c.includes(1)) paintAll((t * .5) % 1); else if (view.kind === 'rings' || view.kind === 'crystal') view.sync(eng.state, lastCheck, null, t, dt); }
    particles?.update(dt, now);
  }
  function setNotice(text) { const n = at('ruleNotice'); if (n.textContent === text && n.hidden === !text) return; n.textContent = text; n.hidden = !text; requestAnimationFrame(place); }
  // The ring and slice controls sit just above the rules bar, wherever its hint text makes it grow to.
  function place() {
    const r = at('liveRules').getBoundingClientRect(); if (!r.height) return;
    const b = Math.max(0, innerHeight - r.top + 8) + 'px';
    if (ringBar) ringBar.style.bottom = b;
    if (sliceCtl) { sliceCtl.style.bottom = b; if (slicePanel) slicePanel.style.bottom = (parseFloat(b) + sliceCtl.offsetHeight + 8) + 'px'; }
  }

  return {
    tick,
    // Test and playtest support: where on screen is a thing, and turn the lantern to a face. Read-only.
    probe: {
      lastHint: () => hint,
      sliceClient(id) {
        if (!slicePanel) return null; const sl = view.slice(), r = slicePanel.getBoundingClientRect();
        for (let y = 0; y < slicePanel.height; y += 3) for (let x = 0; x < slicePanel.width; x += 3) if (sliceHit(task.model, sl.axis, sl.index, slicePanel, x, y) === id) return [r.left + x * r.width / slicePanel.width + 4, r.top + y * r.height / slicePanel.height + 4];
        return null;
      },
      turnTo(face) { if (built && built.k > 1) { yaw = yawT = -face * TAU / built.k; group.rotation.y = yaw; group.updateMatrixWorld(true); } },
      screenOf(kind, id) {
        group.updateMatrixWorld(true); qe.updateMatrixWorld(true);
        const proj = w => { const v = group.localToWorld(w.clone()).project(qe); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
        const m = task.model;
        if (kind === 'ring') { const g = view.ringState(id).g, o = new Vector3(); g.getWorldPosition(o); return proj(group.worldToLocal(o).add(new Vector3(0, 0, .74))); }
        let face = 0, row, col;
        if (task.family === 'X03') { const n = m.n; face = (id / (n * n)) | 0; row = ((id % (n * n)) / n) | 0; col = id % n; }
        else if (task.family === 'X04') { const {ro, co} = embed(m.w, m.h), [a, b] = geo.edges[id], pa = cellWorld(0, ro + ((a / m.w) | 0), co + (a % m.w)), pb = cellWorld(0, ro + ((b / m.w) | 0), co + (b % m.w)); return proj(pa.add(pb).multiplyScalar(.5)); }
        else { const {ro, co} = embed(m.w, m.h), g = task.family === 'X01' ? geo.white[id] : id; row = ro + ((g / m.w) | 0); col = co + (g % m.w); }
        return proj(cellWorld(face, row, col));
      },
    },
    open: (t, engine, cb = {}) => { onChange = cb.onChange ?? (() => {}); onSolved = cb.onSolved ?? (() => {}); build(t, engine); },
    close() { active = false; dispose(); },
    get active() { return active; },
    flow: () => ({...flow, hints: [...flow.hints]}),
    undo() { if (eng?.undo()) { flow.undos++; hint = null; dirty = true; cues.remove(); return true; } return false; },
    reset() { if (!eng) return; eng.reset(); flow.resets++; hint = null; dirty = true; cues.rotate(0); toast('Fresh glass'); },
    hint() {
      if (!eng || eng.solved) return null;
      const level = hint && performance.now() < hintUntil ? Math.min(3, (hint.level ?? 1) + 1) : 1;
      const h = eng.hint(level); hint = h; hintUntil = performance.now() + 7000; flow.hints[level - 1]++; setNotice(h.text);
      const t0 = h.targets[0]; if (t0 && built && built.k > 1 && (t0.t === 'cell')) { const n = task.model.n, face = (t0.id / (n * n)) | 0, st = TAU / built.k; let target = -face * st; while (target - yaw > Math.PI) target -= TAU; while (yaw - target > Math.PI) target += TAU; yawT = target; }
      if (h.kind === 'conflict') cues.conflict(); else snd.ye(snd.xe[7], .05);
      dirty = true; return h;
    },
    clearHint() { hint = null; setNotice(''); dirty = true; },
    repaint() { dirty = true; },
    resize() { frame(); place(); },
    setChannelFocus(k) { channelFocus = k; dirty = true; },
    snapshotView: () => ({yaw, pitch}),
  };
}
