// Face-canvas painters for X01–X04. They draw the same glass, lead and frame as 0.6.0's Pc and add the shared
// signal vocabulary from the creative layer (experiments/rq-x01/creative/signals.js, used unchanged).
import {FACE, TOKENS, cellRect, drawLight, drawExcluded, drawConflict, drawSatisfied, drawBeam, drawBar, drawChannel, drawNode, drawCut, drawSizeClue, drawTarget, drawRotateHint} from '../../../experiments/rq-x01/creative/signals.js';
import {x01Lit} from '../logic/x01';
import {x02Net, DIRS} from '../logic/x02';
import {x04Pieces} from '../logic/x04';

export const PALETTE = [[350, 86, 55], [197, 85, 50], [48, 95, 58], [125, 60, 42], [280, 70, 60], [23, 95, 52], [224, 82, 64], [165, 75, 44], [315, 75, 64], [90, 65, 48], [8, 80, 62], [180, 70, 46]];
const hsl = (i, t = 1, e = 1) => `hsl(${i[0]} ${Math.min(100, i[1] * t)}% ${Math.min(95, i[2] * e)}%)`;
const TAU = Math.PI * 2;

export function clearFace(ctx) { ctx.fillStyle = '#07090f'; ctx.fillRect(0, 0, FACE.size, FACE.size); }
/** The 0.6.0 glass cell: lit radial gradient and a curved highlight. T = 0 dim .. 1 lit. */
export function glassCell(ctx, q, base, T = 0) {
  const R = ctx.createRadialGradient(q.x + q.s * .3, q.y + q.s * .25, 2, q.x + q.s * .5, q.y + q.s * .5, q.s * .85);
  R.addColorStop(0, hsl(base, .45 + .55 * T, .9 + .18 * T)); R.addColorStop(.6, hsl(base, .4 + .6 * T, .58 + .14 * T)); R.addColorStop(1, hsl(base, .35 + .5 * T, .38 + .1 * T));
  ctx.fillStyle = R; ctx.fillRect(q.x, q.y, q.s, q.s);
  ctx.strokeStyle = `rgba(255,255,255,${.06 + .06 * T})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(q.x + 6, q.y + q.s * .35); ctx.quadraticCurveTo(q.x + q.s * .5, q.y + q.s * .15, q.x + q.s - 6, q.y + q.s * .4); ctx.stroke();
}
export function blankCell(ctx, q) { ctx.fillStyle = '#0b0f18'; ctx.fillRect(q.x, q.y, q.s, q.s); }
function leadGrid(ctx, n) {
  ctx.lineCap = 'square';
  for (let i = 1; i < n; i++) { const a = FACE.margin + i * (FACE.size - 2 * FACE.margin) / n; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a, FACE.margin); ctx.lineTo(a, FACE.size - FACE.margin); ctx.moveTo(FACE.margin, a); ctx.lineTo(FACE.size - FACE.margin, a); ctx.stroke(); }
}
function frameBorder(ctx) {
  const a = FACE.margin, o = FACE.size;
  ctx.strokeStyle = '#05070c'; ctx.lineWidth = 16; ctx.strokeRect(a, a, o - 2 * a, o - 2 * a); ctx.strokeStyle = 'rgba(214,180,120,.5)'; ctx.lineWidth = 2; ctx.strokeRect(a, a, o - 2 * a, o - 2 * a);
}
const dashRect = (ctx, q, color = TOKENS.gold, inset = 7) => { ctx.save(); ctx.setLineDash([12, 8]); ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.strokeRect(q.x + inset, q.y + inset, q.s - 2 * inset, q.s - 2 * inset); ctx.restore(); };
export const embed = (w, h) => { const n = Math.max(w, h); return {n, ro: (n - h) >> 1, co: (n - w) >> 1}; };

/** Overlay of a hint: dim rectangle at focus cells, solid target for the part to act on. */
function hintLayer(ctx, n, at, hint, t) {
  if (!hint) return;
  for (const f of hint.focus) { if (f.t === 'cell' || f.t === 'tile') { const [r, c] = at(f.id); dashRect(ctx, cellRect(n, r, c)); } }
  for (const f of hint.targets) { if (f.t === 'cell' || f.t === 'tile') { const [r, c] = at(f.id); const q = cellRect(n, r, c); ctx.fillStyle = 'rgba(255,210,122,.32)'; ctx.beginPath(); ctx.roundRect(q.x + q.s * .2, q.y + q.s * .2, q.s * .6, q.s * .6, 12); ctx.fill(); drawTarget(ctx, n, r, c, t); } }
}

// ------------------------------------------------------------------------------------------ X01
export function paintX01(ctx, geo, s, check, hint, t, task) {
  const {n, ro, co} = embed(geo.w, geo.h), at = g => [ro + ((g / geo.w) | 0), co + (g % geo.w)];
  clearFace(ctx);
  const lit = x01Lit(geo, s), conf = new Set(check.conflicts.filter(f => f.t === 'cell').map(f => f.id)), ok = new Set(check.satisfied.filter(f => f.t === 'wall').map(f => f.id)), bad = new Set(check.conflicts.filter(f => f.t === 'wall').map(f => f.id));
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) blankCell(ctx, cellRect(n, r, c));
  for (let g = 0; g < geo.w * geo.h; g++) {
    const [r, c] = at(g), q = cellRect(n, r, c), v = geo.varOf[g];
    if (v < 0) continue;
    glassCell(ctx, q, [48, 95, 58], lit.has(v) ? 1 : 0);
  }
  leadGrid(ctx, n);
  // beams run along the lines the lights actually see (no wrapping: they stop at bars and at the board edge)
  s.c.forEach((val, v) => {
    if (val !== 1) return;
    const g = geo.white[v], gx = g % geo.w, gy = (g / geo.w) | 0;
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const run = []; let x = gx + dx, y = gy + dy;
      while (x >= 0 && y >= 0 && x < geo.w && y < geo.h && geo.varOf[y * geo.w + x] >= 0) { run.push(at(y * geo.w + x)); x += dx; y += dy; }
      if (run.length) drawBeam(ctx, n, [at(g), ...run], t);
    }
  });
  for (const [wall, count] of geo.wallCount) { const [r, c] = at(wall); drawBar(ctx, n, r, c, count, bad.has(wall) ? false : ok.has(wall) ? true : null); }
  s.c.forEach((val, v) => { const [r, c] = at(geo.white[v]); if (val === 1) drawLight(ctx, n, r, c); else if (val === 2) drawExcluded(ctx, n, r, c); });
  if (conf.size) drawConflict(ctx, n, [...conf].map(g => at(g)));
  hintLayer(ctx, n, at, hint, t);
  frameBorder(ctx);
}

// ------------------------------------------------------------------------------------------ X02
const letters = m => 'NESW'.split('').filter((_, d) => m & (1 << d)).join('');
export function paintX02(ctx, model, s, check, hint, t, task, firstTurn) {
  const {n, ro, co} = embed(model.w, model.h), at = i => [ro + ((i / model.w) | 0), co + (i % model.w)];
  clearFace(ctx);
  const net = x02Net(model, s), conf = new Set(check.conflicts.filter(f => f.t === 'tile').map(f => f.id));
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) blankCell(ctx, cellRect(n, r, c));
  for (let i = 0; i < model.w * model.h; i++) { const [r, c] = at(i), q = cellRect(n, r, c); glassCell(ctx, q, net.powered.has(i) ? [48, 95, 58] : [205, 55, 44], net.powered.has(i) ? 1 : 0); }
  leadGrid(ctx, n);
  for (let i = 0; i < model.w * model.h; i++) {
    const [r, c] = at(i), q = cellRect(n, r, c), pow = net.powered.has(i);
    drawChannel(ctx, n, r, c, letters(s.o[i]), pow);
    // open ends: a port that meets nothing gets a hollow cap so the player sees what still needs a partner
    const x = i % model.w, y = (i / model.w) | 0;
    DIRS.forEach(([dx, dy], d) => {
      if (!(s.o[i] & (1 << d))) return;
      const nx = x + dx, ny = y + dy, inside = nx >= 0 && ny >= 0 && nx < model.w && ny < model.h, met = inside && (s.o[ny * model.w + nx] & (1 << ((d + 2) % 4)));
      if (met) return;
      ctx.save(); ctx.strokeStyle = TOKENS.cold; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q.cx + dx * q.s * .42, q.cy + dy * q.s * .42, q.s * .06, 0, TAU); ctx.stroke(); ctx.restore();
    });
    if (i === model.source) drawNode(ctx, n, r, c, 'source');
    if (s.lock[i]) { ctx.save(); ctx.fillStyle = TOKENS.goldDeep; ctx.fillRect(q.x + q.s * .74, q.y + q.s * .08, q.s * .18, q.s * .14); ctx.strokeStyle = TOKENS.goldDeep; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q.x + q.s * .83, q.y + q.s * .08, q.s * .06, Math.PI, 0); ctx.stroke(); ctx.restore(); }
  }
  if (conf.size) drawConflict(ctx, n, [...conf].map(i => at(i)));
  if (firstTurn != null && !check.solved) drawRotateHint(ctx, n, ...at(firstTurn));
  hintLayer(ctx, n, at, hint, t);
  frameBorder(ctx);
}

// ------------------------------------------------------------------------------------------ X03
const CH_LETTER = 'ABCDEF';
export function paintX03Face(ctx, model, face, s, check, hint, t, channelFocus) {
  const n = model.n, cell = (r, c) => face * n * n + r * n + c;
  clearFace(ctx);
  const conf = new Set(check.conflicts.filter(f => f.t === 'cell').map(f => f.id));
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) glassCell(ctx, cellRect(n, r, c), PALETTE[(r * 3) % PALETTE.length], s.c[cell(r, c)] === 1 ? 1 : 0);
  leadGrid(ctx, n);
  // rows are the regions: heavier lead between rows
  for (let r = 1; r < n; r++) { const y = FACE.margin + r * (FACE.size - 2 * FACE.margin) / n; ctx.strokeStyle = '#05070c'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(FACE.margin, y); ctx.lineTo(FACE.size - FACE.margin, y); ctx.stroke(); ctx.strokeStyle = 'rgba(214,180,120,.45)'; ctx.lineWidth = 2; ctx.stroke(); }
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const v = s.c[cell(r, c)], fixed = model.givens.some(([f, rr, cc]) => f === face && rr === r && cc === c);
    if (v === 1) drawLight(ctx, n, r, c, fixed); else if (v === 2) drawExcluded(ctx, n, r, c);
  }
  // channel endpoints: lettered diamond at both ends (the same letter marks the two panes a channel joins)
  model.channels.forEach((ch, k) => {
    for (const e of [ch.a, ch.b]) {
      if (e[0] !== face) continue;
      const q = cellRect(n, e[1], e[2]), on = channelFocus === k, bothLit = s.c[cell(...[e[1], e[2]])] === 1;
      ctx.save(); const x = q.x + q.s * .78, y = q.y + q.s * .22, d = q.s * .16;
      ctx.beginPath(); ctx.moveTo(x, y - d); ctx.lineTo(x + d, y); ctx.lineTo(x, y + d); ctx.lineTo(x - d, y); ctx.closePath();
      ctx.fillStyle = '#0b1018'; ctx.fill(); ctx.lineWidth = on ? 5 : 3; ctx.strokeStyle = bothLit ? TOKENS.gold : TOKENS.cold; ctx.stroke();
      ctx.fillStyle = '#eaf3ff'; ctx.font = `700 ${Math.round(q.s * .2)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(CH_LETTER[k] ?? '*', x, y + 1); ctx.restore();
    }
  });
  const here = [...conf].filter(i => ((i / (n * n)) | 0) === face).map(i => [((i % (n * n)) / n) | 0, i % n]);
  if (here.length) drawConflict(ctx, n, here);
  hintLayer(ctx, n, id => [(((id % (n * n))) / n) | 0, id % n], hint && {focus: hint.focus.filter(f => f.t === 'cell' && ((f.id / (n * n)) | 0) === face), targets: hint.targets.filter(f => f.t === 'cell' && ((f.id / (n * n)) | 0) === face)}, t);
  frameBorder(ctx);
}

// ------------------------------------------------------------------------------------------ X04
export function paintX04(ctx, geo, s, check, hint, t) {
  const {n, ro, co} = embed(geo.w, geo.h), at = g => [ro + ((g / geo.w) | 0), co + (g % geo.w)];
  clearFace(ctx);
  const pieces = x04Pieces(geo, s);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) blankCell(ctx, cellRect(n, r, c));
  for (let g = 0; g < geo.w * geo.h; g++) { const [r, c] = at(g); glassCell(ctx, cellRect(n, r, c), PALETTE[(pieces.comp[g] * 5 + 1) % PALETTE.length], pieces.good.has(g) ? 1 : .15); }
  leadGrid(ctx, n);
  geo.edges.forEach(([a, b], i) => {
    const v = s.e[i]; if (!v) return;
    const [r, c] = at(a), [r2] = at(b), side = r2 === r ? 'E' : 'S';
    if (v === 1) drawCut(ctx, n, {r, c, side}, pieces.redundant.includes(i) ? 'draft' : 'set');
    else { const q = cellRect(n, r, c), mx = side === 'E' ? q.x + q.s : q.cx, my = side === 'E' ? q.cy : q.y + q.s; ctx.save(); ctx.strokeStyle = TOKENS.cold; ctx.lineWidth = 4; ctx.beginPath(); if (side === 'E') { ctx.moveTo(mx - 8, my - 9); ctx.lineTo(mx - 8, my + 9); ctx.moveTo(mx + 8, my - 9); ctx.lineTo(mx + 8, my + 9); } else { ctx.moveTo(mx - 9, my - 8); ctx.lineTo(mx + 9, my - 8); ctx.moveTo(mx - 9, my + 8); ctx.lineTo(mx + 9, my + 8); } ctx.stroke(); ctx.restore(); }
  });
  geo.anchorCell.forEach((g, i) => { const [r, c] = at(g); drawSizeClue(ctx, n, r, c, geo.sizes[i], pieces.good.has(g)); });
  // closed pieces of the right size get the shared satisfied outline
  pieces.comps.forEach(list => { if (list.every(g => pieces.good.has(g))) drawSatisfied(ctx, n, list.map(at)); });
  const bad = [...pieces.bad].map(at); if (bad.length) drawConflict(ctx, n, bad);
  if (hint) {
    for (const f of hint.focus) if (f.t === 'cell') dashRect(ctx, cellRect(n, ...at(f.id)));
    for (const f of hint.targets) if (f.t === 'edge') {
      const [a, b] = geo.edges[f.id], [r, c] = at(a), [r2] = at(b), side = r2 === r ? 'E' : 'S', q = cellRect(n, r, c);
      const [x0, y0, x1, y1] = side === 'E' ? [q.x + q.s, q.y, q.x + q.s, q.y + q.s] : [q.x, q.y + q.s, q.x + q.s, q.y + q.s];
      ctx.save(); ctx.strokeStyle = 'rgba(255,210,122,.8)'; ctx.lineWidth = 12 + 3 * Math.sin(t * TAU); ctx.lineCap = 'round'; ctx.setLineDash([14, 10]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore();
    }
  }
  frameBorder(ctx);
}
