// Glasslight RQ-X01 – shared visual signal layer for all seven experiment families.
// Owner: creative lead (Claude Opus). Self-made, no external assets.
//
// Draws on the same 512 × 512 face canvas that 0.6.0 uses for its glass (main.js `Pc`: size 512,
// margin 18, cell = (512 - 36) / n). Every function here draws an overlay on top of the existing
// glass; none of them replaces the glass, the lantern or the backdrop.
//
// Rules this module follows (see SIGNALS.md):
//  - one meaning, one shape, in every family (focus, conflict, satisfied, continuation …)
//  - colour is never the only carrier: every state also has a distinct line, mark or symbol
//  - warm gold = the player's light/progress, cold blue-white = information/exclusion,
//    red only together with a crack mark
//  - all motion takes a phase t in [0, 1) supplied by the caller (frame-rate independent);
//    pass t = 0 when reduced motion is on and every signal is still complete and legible.

export const FACE = {size: 512, margin: 18};

export const TOKENS = {
  gold: '#ffd27a',        // player light, satisfied state, progress
  goldDeep: '#c9962e',
  warmCore: '#fff6dc',
  cold: '#d6e8ff',        // information, exclusion, sightlines
  coldDeep: '#7fa6d9',
  lead: '#d6b478',        // lead came highlight (existing tutorial token)
  ink: '#0b1018',
  line: '#05070c',
  iron: '#2a2d36',
  ironEdge: '#5d6270',
  crack: '#ff5a5a',
  shade: 'rgba(5,7,12,0.55)',
};

const TAU = Math.PI * 2;

/** Pixel rectangle of cell (r, c) on an n × n face, matching 0.6.0's layout. */
export function cellRect(n, r, c, face = FACE) {
  const s = (face.size - 2 * face.margin) / n;
  return {x: face.margin + c * s, y: face.margin + r * s, s, cx: face.margin + (c + 0.5) * s, cy: face.margin + (r + 0.5) * s};
}

function lw(n, k = 1) { return Math.max(2, (k * 32) / n); }   // line width scaled to cell size

// ---------------------------------------------------------------- shared signals (all families)

/** Dim everything outside the given cells (hint level 1 / onboarding focus). */
export function drawFocus(ctx, n, cells) {
  const keep = new Set(cells.map(([r, c]) => r * n + c));
  ctx.save(); ctx.fillStyle = TOKENS.shade;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (keep.has(r * n + c)) continue;
    const q = cellRect(n, r, c); ctx.fillRect(q.x, q.y, q.s, q.s);
  }
  ctx.restore();
}

/** Pulsing target ring: "act here". t = phase (0 when reduced motion). */
export function drawTarget(ctx, n, r, c, t = 0) {
  const q = cellRect(n, r, c), k = 0.36 + 0.04 * Math.sin(t * TAU);
  ctx.save(); ctx.strokeStyle = TOKENS.gold; ctx.lineWidth = lw(n, 0.9);
  ctx.beginPath(); ctx.arc(q.cx, q.cy, q.s * k, 0, TAU); ctx.stroke(); ctx.restore();
}

/** Conflict: red tint plus a zig-zag crack line between the involved cells (never colour alone). */
export function drawConflict(ctx, n, cells) {
  ctx.save();
  for (const [r, c] of cells) {
    const q = cellRect(n, r, c);
    ctx.fillStyle = 'rgba(255,90,90,0.18)'; ctx.fillRect(q.x, q.y, q.s, q.s);
    ctx.strokeStyle = TOKENS.crack; ctx.lineWidth = lw(n, 0.6);
    ctx.beginPath();
    ctx.moveTo(q.x + q.s * 0.2, q.y + q.s * 0.25); ctx.lineTo(q.x + q.s * 0.45, q.y + q.s * 0.5);
    ctx.lineTo(q.x + q.s * 0.38, q.y + q.s * 0.62); ctx.lineTo(q.x + q.s * 0.8, q.y + q.s * 0.78);
    ctx.stroke();
  }
  if (cells.length >= 2) {
    const a = cellRect(n, ...cells[0]), b = cellRect(n, ...cells[1]);
    ctx.setLineDash([lw(n, 0.5), lw(n, 0.5)]); ctx.strokeStyle = TOKENS.crack; ctx.lineWidth = lw(n, 0.35);
    ctx.beginPath(); ctx.moveTo(a.cx, a.cy); ctx.lineTo(b.cx, b.cy); ctx.stroke();
  }
  ctx.restore();
}

/** Satisfied group (region, component, piece): gold border traced along the group's outer edges. */
export function drawSatisfied(ctx, n, cells) {
  const set = new Set(cells.map(([r, c]) => r * n + c));
  const inside = (r, c) => r >= 0 && c >= 0 && r < n && c < n && set.has(r * n + c);
  ctx.save(); ctx.strokeStyle = TOKENS.gold; ctx.lineWidth = lw(n, 0.45); ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [r, c] of cells) {
    const q = cellRect(n, r, c);
    if (!inside(r - 1, c)) { ctx.moveTo(q.x, q.y); ctx.lineTo(q.x + q.s, q.y); }
    if (!inside(r + 1, c)) { ctx.moveTo(q.x, q.y + q.s); ctx.lineTo(q.x + q.s, q.y + q.s); }
    if (!inside(r, c - 1)) { ctx.moveTo(q.x, q.y); ctx.lineTo(q.x, q.y + q.s); }
    if (!inside(r, c + 1)) { ctx.moveTo(q.x + q.s, q.y); ctx.lineTo(q.x + q.s, q.y + q.s); }
  }
  ctx.stroke(); ctx.restore();
}

/**
 * Continuation tick at a face edge: something (a beam, a channel, a region, a cut) carries on
 * round the corner onto the neighbouring face. side: 'left' | 'right'.
 */
export function drawContinuation(ctx, n, r, side, color = TOKENS.gold) {
  const q = cellRect(n, r, side === 'left' ? 0 : n - 1);
  const x = side === 'left' ? FACE.margin : FACE.size - FACE.margin, d = side === 'left' ? -1 : 1;
  const h = q.s * 0.22;
  ctx.save(); ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x + d * h, q.cy); ctx.lineTo(x - d * h * 0.2, q.cy - h); ctx.lineTo(x - d * h * 0.2, q.cy + h); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** A placed light: warm core with a soft halo (the glass under it is already lit by the game). */
export function drawLight(ctx, n, r, c, fixed = false) {
  const q = cellRect(n, r, c);
  ctx.save();
  const g = ctx.createRadialGradient(q.cx, q.cy, 0, q.cx, q.cy, q.s * 0.45);
  g.addColorStop(0, TOKENS.warmCore); g.addColorStop(0.35, 'rgba(255,210,122,0.85)'); g.addColorStop(1, 'rgba(255,210,122,0)');
  ctx.fillStyle = g; ctx.fillRect(q.x, q.y, q.s, q.s);
  if (fixed) {   // a light set by the puzzle: brass collar
    ctx.strokeStyle = TOKENS.goldDeep; ctx.lineWidth = lw(n, 0.5);
    ctx.beginPath(); ctx.arc(q.cx, q.cy, q.s * 0.33, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

/** A pane the player has ruled out: thin cold diagonal mark (the existing frost/X keeps its role). */
export function drawExcluded(ctx, n, r, c) {
  const q = cellRect(n, r, c);
  ctx.save(); ctx.strokeStyle = TOKENS.cold; ctx.globalAlpha = 0.8; ctx.lineWidth = lw(n, 0.3);
  ctx.beginPath(); ctx.moveTo(q.x + q.s * 0.3, q.y + q.s * 0.7); ctx.lineTo(q.x + q.s * 0.7, q.y + q.s * 0.3); ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- X01 Ringlys: beams, iron bars

/**
 * Light beam through a run of cells in one row or column. cells are in order from the light.
 * Beams are drawn as a soft band with a bright centre line; t animates a travelling glint.
 */
export function drawBeam(ctx, n, cells, t = 0) {
  if (!cells.length) return;
  ctx.save(); ctx.lineCap = 'round';
  const pts = cells.map(([r, c]) => cellRect(n, r, c));
  const band = (w, style) => { ctx.strokeStyle = style; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(pts[0].cx, pts[0].cy); for (const p of pts) ctx.lineTo(p.cx, p.cy); ctx.stroke(); };
  band(pts[0].s * 0.42, 'rgba(255,210,122,0.16)');
  band(lw(n, 0.25), 'rgba(255,246,220,0.75)');
  if (pts.length > 1) {   // travelling glint
    const k = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(k)), f = k - i;
    const x = pts[i].cx + (pts[i + 1].cx - pts[i].cx) * f, y = pts[i].cy + (pts[i + 1].cy - pts[i].cy) * f;
    ctx.fillStyle = TOKENS.warmCore; ctx.beginPath(); ctx.arc(x, y, pts[0].s * 0.07, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/** Iron bar cell (blocks light). Optional number = lights required orthogonally next to it. */
export function drawBar(ctx, n, r, c, number = null, met = null) {
  const q = cellRect(n, r, c);
  ctx.save();
  ctx.fillStyle = TOKENS.iron; ctx.fillRect(q.x + 2, q.y + 2, q.s - 4, q.s - 4);
  ctx.strokeStyle = TOKENS.ironEdge; ctx.lineWidth = 2; ctx.strokeRect(q.x + 3, q.y + 3, q.s - 6, q.s - 6);
  for (const [dx, dy] of [[0.18, 0.18], [0.82, 0.18], [0.18, 0.82], [0.82, 0.82]]) {   // rivets
    ctx.fillStyle = TOKENS.ironEdge; ctx.beginPath(); ctx.arc(q.x + q.s * dx, q.y + q.s * dy, q.s * 0.04, 0, TAU); ctx.fill();
  }
  if (number !== null) {
    ctx.fillStyle = met === true ? TOKENS.gold : met === false ? TOKENS.crack : TOKENS.lead;
    ctx.font = `600 ${Math.round(q.s * 0.46)}px Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(number), q.cx, q.cy + q.s * 0.02);
    if (met === true) {   // met = gold numeral plus a small check stroke under it (not colour alone)
      ctx.strokeStyle = TOKENS.gold; ctx.lineWidth = lw(n, 0.25);
      ctx.beginPath(); ctx.moveTo(q.cx - q.s * 0.14, q.cy + q.s * 0.3); ctx.lineTo(q.cx + q.s * 0.14, q.cy + q.s * 0.3); ctx.stroke();
    }
  }
  ctx.restore();
}

/** An unlit pane that still needs light (shown only when the player asks to see what is dark). */
export function drawDark(ctx, n, r, c) {
  const q = cellRect(n, r, c);
  ctx.save(); ctx.strokeStyle = TOKENS.coldDeep; ctx.setLineDash([lw(n, 0.25), lw(n, 0.25)]); ctx.lineWidth = lw(n, 0.2);
  ctx.strokeRect(q.x + q.s * 0.2, q.y + q.s * 0.2, q.s * 0.6, q.s * 0.6); ctx.restore();
}

// ---------------------------------------------------------------- X03 Gjennomsyn: through-view

/** Back-face light seen through the glass, mirrored by the caller: dim, dashed, never filled. */
export function drawThroughGhost(ctx, n, r, c) {
  const q = cellRect(n, r, c);
  ctx.save(); ctx.strokeStyle = 'rgba(255,210,122,0.7)'; ctx.setLineDash([lw(n, 0.3), lw(n, 0.25)]); ctx.lineWidth = lw(n, 0.3);
  ctx.beginPath(); ctx.arc(q.cx, q.cy, q.s * 0.28, 0, TAU); ctx.stroke(); ctx.restore();
}

/** Eclipse: a front light and a back light on the same sightline. Crescent shadow plus crack. */
export function drawEclipse(ctx, n, r, c) {
  const q = cellRect(n, r, c);
  ctx.save();
  ctx.fillStyle = 'rgba(5,7,12,0.7)';
  ctx.beginPath(); ctx.arc(q.cx, q.cy, q.s * 0.3, 0, TAU); ctx.arc(q.cx + q.s * 0.12, q.cy - q.s * 0.06, q.s * 0.26, 0, TAU, true); ctx.fill();
  ctx.restore();
  drawConflict(ctx, n, [[r, c]]);
}

/** The sightline itself (hint level 2): a cold line from the front cell straight into the glass. */
export function drawSightline(ctx, n, r, c) {
  const q = cellRect(n, r, c);
  ctx.save(); ctx.strokeStyle = TOKENS.cold; ctx.lineWidth = lw(n, 0.25);
  ctx.beginPath(); ctx.arc(q.cx, q.cy, q.s * 0.12, 0, TAU); ctx.moveTo(q.cx - q.s * 0.4, q.cy); ctx.lineTo(q.cx + q.s * 0.4, q.cy); ctx.moveTo(q.cx, q.cy - q.s * 0.4); ctx.lineTo(q.cx, q.cy + q.s * 0.4); ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- X02 Relay / Glass Weave: network

const DIRS = {N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0]};

/**
 * A pane with internal lead channels. mask: string of N/E/S/W (e.g. 'NE' corner, 'NS' straight).
 * powered: channel carries light (warm, solid); otherwise dark lead with a cold outline.
 */
export function drawChannel(ctx, n, r, c, mask, powered = false) {
  const q = cellRect(n, r, c), w = q.s * 0.16;
  ctx.save(); ctx.lineCap = 'round';
  for (const d of mask) {
    const [dx, dy] = DIRS[d];
    ctx.strokeStyle = powered ? 'rgba(255,210,122,0.35)' : 'rgba(214,232,255,0.25)'; ctx.lineWidth = w * 1.8;
    ctx.beginPath(); ctx.moveTo(q.cx, q.cy); ctx.lineTo(q.cx + dx * q.s * 0.5, q.cy + dy * q.s * 0.5); ctx.stroke();
    ctx.strokeStyle = powered ? TOKENS.warmCore : TOKENS.ironEdge; ctx.lineWidth = w * 0.6;
    ctx.beginPath(); ctx.moveTo(q.cx, q.cy); ctx.lineTo(q.cx + dx * q.s * 0.5, q.cy + dy * q.s * 0.5); ctx.stroke();
  }
  ctx.fillStyle = powered ? TOKENS.warmCore : TOKENS.ironEdge;
  ctx.beginPath(); ctx.arc(q.cx, q.cy, w * 0.55, 0, TAU); ctx.fill();
  ctx.restore();
}

/** Network source (the flame socket) and sink (a receiver that must be lit). */
export function drawNode(ctx, n, r, c, kind, lit = false) {
  const q = cellRect(n, r, c);
  ctx.save();
  if (kind === 'source') {
    ctx.fillStyle = TOKENS.gold; ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ctx.lineTo(q.cx + Math.cos(a) * q.s * 0.22, q.cy + Math.sin(a) * q.s * 0.22); }
    ctx.closePath(); ctx.fill();
  } else {
    ctx.strokeStyle = lit ? TOKENS.gold : TOKENS.cold; ctx.lineWidth = lw(n, 0.4);
    ctx.beginPath(); ctx.arc(q.cx, q.cy, q.s * 0.22, 0, TAU); ctx.stroke();
    if (lit) { ctx.fillStyle = TOKENS.warmCore; ctx.beginPath(); ctx.arc(q.cx, q.cy, q.s * 0.11, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}

/** Rotation in progress (X02 rotate, X05 rings): quarter-turn arc arrow around a cell. */
export function drawRotateHint(ctx, n, r, c, clockwise = true) {
  const q = cellRect(n, r, c), R = q.s * 0.4, a0 = -Math.PI * 0.75, a1 = a0 + (clockwise ? 1 : -1) * Math.PI * 0.5;
  ctx.save(); ctx.strokeStyle = TOKENS.cold; ctx.lineWidth = lw(n, 0.25);
  ctx.beginPath(); ctx.arc(q.cx, q.cy, R, a0, a1, !clockwise); ctx.stroke();
  const ex = q.cx + Math.cos(a1) * R, ey = q.cy + Math.sin(a1) * R, tang = a1 + (clockwise ? Math.PI / 2 : -Math.PI / 2);
  ctx.fillStyle = TOKENS.cold; ctx.beginPath();
  ctx.moveTo(ex + Math.cos(tang) * R * 0.25, ey + Math.sin(tang) * R * 0.25);
  ctx.lineTo(ex + Math.cos(tang + 2.5) * R * 0.2, ey + Math.sin(tang + 2.5) * R * 0.2);
  ctx.lineTo(ex + Math.cos(tang - 2.5) * R * 0.2, ey + Math.sin(tang - 2.5) * R * 0.2); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- X04 Glassmesteren: cutting glass

/**
 * A lead line drawn by the player along the grid between cells.
 * edge: {r, c, side: 'E'|'S'} = the edge to the east or south of cell (r, c).
 * state: 'draft' (being dragged), 'set' (placed), 'invalid' (breaks a rule: crack mark added).
 */
export function drawCut(ctx, n, edge, state = 'set') {
  const q = cellRect(n, edge.r, edge.c);
  const [x0, y0, x1, y1] = edge.side === 'E' ? [q.x + q.s, q.y, q.x + q.s, q.y + q.s] : [q.x, q.y + q.s, q.x + q.s, q.y + q.s];
  ctx.save(); ctx.lineCap = 'round';
  const line = (style, w) => { ctx.strokeStyle = style; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
  if (state === 'draft') { ctx.setLineDash([lw(n, 0.4), lw(n, 0.3)]); line('rgba(255,226,170,0.85)', lw(n, 0.3)); }
  else {   // set lead: soft glow, dark came, bright lead highlight on top – reads on dark and light glass
    line('rgba(255,210,122,0.22)', lw(n, 1.1)); line(TOKENS.line, lw(n, 0.6)); line(TOKENS.lead, lw(n, 0.22));
  }
  if (state === 'invalid') {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    ctx.strokeStyle = TOKENS.crack; ctx.lineWidth = lw(n, 0.3); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(mx - q.s * 0.15, my - q.s * 0.15); ctx.lineTo(mx + q.s * 0.15, my + q.s * 0.15); ctx.moveTo(mx + q.s * 0.15, my - q.s * 0.15); ctx.lineTo(mx - q.s * 0.15, my + q.s * 0.15); ctx.stroke();
  }
  ctx.restore();
}

/** Size clue engraved in the glass: a numeral inside a small brass ring. done = piece complete. */
export function drawSizeClue(ctx, n, r, c, size, done = false) {
  const q = cellRect(n, r, c);
  ctx.save();
  ctx.strokeStyle = done ? TOKENS.gold : TOKENS.lead; ctx.lineWidth = lw(n, done ? 0.4 : 0.25);
  ctx.beginPath(); ctx.arc(q.cx, q.cy, q.s * 0.3, 0, TAU); ctx.stroke();
  ctx.fillStyle = done ? TOKENS.gold : TOKENS.warmCore; ctx.font = `600 ${Math.round(q.s * 0.36)}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(size), q.cx, q.cy + q.s * 0.02);
  ctx.restore();
}

// ---------------------------------------------------------------- X05 Facet Lock: rotating rings

/**
 * A rotatable ring band on a face (rows r0..r1), shown as a brass collar with notch marks.
 * offset = current rotation in cells; period = rotational symmetry period (period < n means the
 * ring looks identical after `period` steps, so those states count as equivalent).
 */
export function drawRingBand(ctx, n, r0, r1, offset, period = n) {
  const a = cellRect(n, r0, 0), b = cellRect(n, r1, n - 1);
  ctx.save();
  ctx.strokeStyle = TOKENS.lead; ctx.lineWidth = lw(n, 0.3);
  ctx.strokeRect(a.x + 1, a.y + 1, b.x + b.s - a.x - 2, b.y + b.s - a.y - 2);
  for (let i = 0; i < n; i++) {   // notch every cell along the top edge; the home notch is a diamond
    const x = a.x + (i + 0.5) * a.s, y = a.y - 4;
    ctx.fillStyle = i === ((offset % n) + n) % n ? TOKENS.gold : TOKENS.ironEdge;
    ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 6); ctx.lineTo(x - 5, y); ctx.fill();
  }
  if (period < n) {   // symmetry badge: period written small at the left end
    ctx.fillStyle = TOKENS.cold; ctx.font = `600 ${Math.round(a.s * 0.22)}px Georgia, serif`; ctx.textBaseline = 'middle';
    ctx.fillText('↻' + period, a.x + 4, (a.y + b.y + b.s) / 2);
  }
  ctx.restore();
}

/** Alignment seam check: a short vertical tick where two ring segments must match. */
export function drawAlignTick(ctx, n, r, c, side, matched) {
  const q = cellRect(n, r, c), x = side === 'E' ? q.x + q.s : q.x;
  ctx.save(); ctx.strokeStyle = matched ? TOKENS.gold : TOKENS.cold; ctx.lineWidth = lw(n, matched ? 0.4 : 0.25);
  if (!matched) ctx.setLineDash([lw(n, 0.2), lw(n, 0.2)]);
  ctx.beginPath(); ctx.moveTo(x, q.y + q.s * 0.15); ctx.lineTo(x, q.y + q.s * 0.85); ctx.stroke(); ctx.restore();
}

// ---------------------------------------------------------------- X06 Crosscut: volume and projections

/**
 * Projection clue along a face edge: bars in the margin show how many filled voxels (or which runs)
 * a ray through that row or column meets. axis: 'row' | 'col'; runs: array of run lengths.
 * satisfied: true/false/null adds a gold underline or a crack mark.
 */
export function drawProjection(ctx, n, axis, index, runs, satisfied = null) {
  const q = cellRect(n, axis === 'row' ? index : 0, axis === 'col' ? index : 0);
  ctx.save();
  ctx.fillStyle = satisfied === true ? TOKENS.gold : TOKENS.cold;
  ctx.font = `600 ${Math.round(Math.min(14, q.s * 0.3))}px Georgia, serif`; ctx.textBaseline = 'middle';
  const label = runs.join(' ');
  if (axis === 'row') { ctx.textAlign = 'right'; ctx.fillText(label, FACE.margin - 2, q.cy); }
  else { ctx.textAlign = 'center'; ctx.fillText(label, q.cx, FACE.margin / 2); }
  if (satisfied !== null) {   // met: solid gold underline; broken: red zig-zag underline
    const x = axis === 'row' ? 4 : q.cx - 6, y = axis === 'row' ? q.cy + 7 : FACE.margin - 3;
    ctx.strokeStyle = satisfied ? TOKENS.gold : TOKENS.crack; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y);
    if (satisfied) ctx.lineTo(x + 12, y); else { ctx.lineTo(x + 4, y - 2); ctx.lineTo(x + 8, y + 2); ctx.lineTo(x + 12, y - 2); }
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Projection clues belong on the lantern frame or a wall, not in the face margin (18 px is too small
 * on a phone). This draws one clue strip on its own canvas (e.g. 512 × 64 below or beside the face):
 * one slot per row/column, each showing its runs as numerals plus a shadow bar of matching length.
 */
export function drawProjectionStrip(ctx, n, clues, state = [], {width = 512, height = 64, vertical = false} = {}) {
  ctx.save(); ctx.clearRect(0, 0, width, height);
  const len = vertical ? height : width, cell = (len - 2 * FACE.margin) / n;
  for (let i = 0; i < n; i++) {
    const runs = clues[i] || [], st = state[i] ?? null, mid = FACE.margin + (i + 0.5) * cell;
    const cx = vertical ? width / 2 : mid, cy = vertical ? mid : height / 2;
    ctx.fillStyle = st === true ? TOKENS.gold : TOKENS.cold;
    ctx.font = `600 ${Math.round(Math.min(cell * 0.42, 26))}px Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(runs.join(' '), cx, cy - (vertical ? 0 : 6));
    const filled = runs.reduce((a, b) => a + b, 0), bar = (cell * 0.8) * filled / n;   // shadow bar
    ctx.fillStyle = 'rgba(5,7,12,0.8)';
    if (!vertical) ctx.fillRect(mid - bar / 2, height - 14, bar, 6); else ctx.fillRect(width - 14, mid - bar / 2, 6, bar);
    if (st !== null) {
      ctx.strokeStyle = st ? TOKENS.gold : TOKENS.crack; ctx.lineWidth = 3; ctx.beginPath();
      const x = cx - cell * 0.25, y = cy + (vertical ? cell * 0.25 : 12);
      ctx.moveTo(x, y);
      if (st) ctx.lineTo(x + cell * 0.5, y); else { for (let k = 1; k <= 4; k++) ctx.lineTo(x + k * cell * 0.125, y + (k % 2 ? -3 : 3)); }
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A voxel the player has marked filled (solid glass block) or empty (hollow, cold dot). */
export function drawVoxel(ctx, n, r, c, state) {
  const q = cellRect(n, r, c);
  ctx.save();
  if (state === 'filled') {
    ctx.fillStyle = 'rgba(255,210,122,0.28)'; ctx.fillRect(q.x + q.s * 0.12, q.y + q.s * 0.12, q.s * 0.76, q.s * 0.76);
    ctx.strokeStyle = TOKENS.gold; ctx.lineWidth = lw(n, 0.3); ctx.strokeRect(q.x + q.s * 0.12, q.y + q.s * 0.12, q.s * 0.76, q.s * 0.76);
    ctx.beginPath(); ctx.moveTo(q.x + q.s * 0.12, q.y + q.s * 0.12); ctx.lineTo(q.x + q.s * 0.3, q.y + q.s * 0.05); ctx.lineTo(q.x + q.s * 0.94, q.y + q.s * 0.05); ctx.lineTo(q.x + q.s * 0.88, q.y + q.s * 0.12); ctx.stroke();
  } else if (state === 'empty') {
    ctx.fillStyle = TOKENS.cold; ctx.beginPath(); ctx.arc(q.cx, q.cy, q.s * 0.06, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/** Depth layer indicator for volumetric puzzles: k small pips, the active layer filled. */
export function drawLayerPips(ctx, layers, active) {
  ctx.save();
  for (let i = 0; i < layers; i++) {
    const x = FACE.size / 2 + (i - (layers - 1) / 2) * 16, y = FACE.size - FACE.margin / 2;
    ctx.fillStyle = i === active ? TOKENS.gold : TOKENS.ironEdge; ctx.beginPath(); ctx.arc(x, y, i === active ? 5 : 3.5, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/**
 * The signal vocabulary as data: every state names its colour token AND its non-colour form.
 * Tests use this to enforce that no state is distinguished by colour alone.
 */
export const VOCABULARY = [
  {state: 'focus', families: 'all', color: 'shade', form: 'everything else dimmed'},
  {state: 'target', families: 'all', color: 'gold', form: 'ring around cell'},
  {state: 'conflict', families: 'all', color: 'crack', form: 'zig-zag crack, dashed link'},
  {state: 'satisfied', families: 'all', color: 'gold', form: 'traced outer border'},
  {state: 'continuation', families: 'X00 X01 X02 X04 X05', color: 'gold', form: 'arrow at face edge'},
  {state: 'light', families: 'X00 X01 X03', color: 'warmCore', form: 'radial core'},
  {state: 'fixedLight', families: 'X00 X01 X03', color: 'goldDeep', form: 'core plus collar ring'},
  {state: 'excluded', families: 'X00 X01 X03', color: 'cold', form: 'single diagonal stroke'},
  {state: 'beam', families: 'X01', color: 'warmCore', form: 'band with centre line'},
  {state: 'bar', families: 'X01', color: 'iron', form: 'riveted block'},
  {state: 'barMet', families: 'X01', color: 'gold', form: 'numeral plus underline'},
  {state: 'dark', families: 'X01', color: 'coldDeep', form: 'dashed inner square'},
  {state: 'throughGhost', families: 'X03', color: 'gold', form: 'dashed ring'},
  {state: 'eclipse', families: 'X03', color: 'crack', form: 'crescent shadow plus crack'},
  {state: 'sightline', families: 'X03', color: 'cold', form: 'cross-hair'},
  {state: 'channelPowered', families: 'X02', color: 'warmCore', form: 'solid bright core line'},
  {state: 'channelDark', families: 'X02', color: 'ironEdge', form: 'thin dark line, cold halo'},
  {state: 'source', families: 'X02', color: 'gold', form: 'filled hexagon'},
  {state: 'sinkLit', families: 'X02', color: 'gold', form: 'ring with filled centre'},
  {state: 'sinkDark', families: 'X02', color: 'cold', form: 'empty ring'},
  {state: 'rotate', families: 'X02 X05', color: 'cold', form: 'quarter-turn arrow'},
  {state: 'cutDraft', families: 'X04', color: 'lead', form: 'dashed line'},
  {state: 'cutSet', families: 'X04', color: 'line', form: 'solid lead with highlight'},
  {state: 'cutInvalid', families: 'X04', color: 'crack', form: 'solid lead plus X mark'},
  {state: 'sizeClue', families: 'X04', color: 'lead', form: 'numeral in ring'},
  {state: 'ringBand', families: 'X05', color: 'lead', form: 'collar with notches, home diamond'},
  {state: 'alignMatched', families: 'X05', color: 'gold', form: 'solid tick'},
  {state: 'alignOpen', families: 'X05', color: 'cold', form: 'dashed tick'},
  {state: 'projection', families: 'X06', color: 'cold', form: 'run numbers in margin'},
  {state: 'projectionMet', families: 'X06', color: 'gold', form: 'run numbers plus straight underline'},
  {state: 'projectionBroken', families: 'X06', color: 'crack', form: 'run numbers plus zig-zag underline'},
  {state: 'voxelFilled', families: 'X06', color: 'gold', form: 'bevelled block'},
  {state: 'voxelEmpty', families: 'X06', color: 'cold', form: 'small dot'},
];
