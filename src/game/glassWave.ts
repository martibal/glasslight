// Glass wave (press response, approved 29.12.2026 as production candidate). When a plate is lit, one wave runs out from it
// through the game's own CP15 plates: each plate rides the wave a little (lift and tilt, so its
// sides and bevels catch the light), and the glass itself bends the light per pixel, so the
// reflections, the bevels and a thin line of the plate's colour move with the crest.
// Height: 10 or 15 % of a plate's width at the crest, falling with distance by the damping table.
// Hooks live in step 31 of scripts/legacy/optimize.mjs and do nothing unless window.GLWave exists.
// The comparison buttons exist only in the test build (VITE_WAVE_TEST=1).
// Rules, presses and medals are untouched: the light is still placed on release.

interface V3 {
  x: number;
  y: number;
  z: number;
}
interface M4 {
  copy(m: M4): M4;
  invert(): M4;
  clone(): M4;
  multiply(m: unknown): M4;
  elements: number[];
}
interface Mesh {
  position: V3;
  rotation: V3;
}
interface Tile {
  col: { r: number; g: number; b: number };
  st?: { cross?: boolean };
  me: Mesh & { matrixWorld: { elements: number[] }; updateMatrixWorld?(force?: boolean): void };
  /** place and axes of the plate in board space, taken when a wave starts */
  glF?: Frame;
}
type Vec = [number, number, number];
interface Frame {
  p: Vec;
  ex: Vec;
  ey: Vec;
  ez: Vec;
}
interface Space {
  matrixWorld: M4;
}
interface Board {
  g: { matrixWorld: M4; parent: unknown };
  /** the board's root; the six faces of a cube are six boards, whose roots share one parent */
  root: Space & { parent?: Space | null };
  tiles: Tile[];
  curved?: boolean;
}

// share of full height left on the moving crest, by how far it has travelled
const DAMP: [number, number][] = [
  [0, 1],
  [0.25, 0.85],
  [0.5, 0.6],
  [0.75, 0.3],
  [1, 0],
];
export function damp(f: number): number {
  f = Math.min(1, Math.max(0, f));
  for (let i = 1; i < DAMP.length; i++)
    if (f <= DAMP[i][0]) {
      const [f0, a0] = DAMP[i - 1],
        [f1, a1] = DAMP[i];
      return a0 + ((a1 - a0) * (f - f0)) / (f1 - f0);
    }
  return 0;
}

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: Vec) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: Vec): Vec => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** Distance over the surface: on the touched face a straight line, on a face beside it the
 *  neighbour is unfolded flat across the shared edge, so the ring runs on over the edge. */
export function surfaceDist(q: Vec, n1: Vec, o: Vec, n0: Vec): number {
  const c = dot(n0, n1);
  if (c > 0.5 || c < -0.5) return len(sub(q, o));
  const S0 = dot(o, n0),
    S1 = dot(q, n1),
    t = dot(q, n0);
  const u: Vec = [0, 1, 2].map((i) => q[i] - t * n0[i] - S1 * n1[i] + S0 * n0[i] + (S1 + S0 - t) * n1[i]) as Vec;
  return len(sub(u, o));
}

export const SHAPE = { dur: 410, front: 0.85, trough: 0.24, impact: 1.2, optical: 0.43, colour: 0.96 };
export const LOCAL_RANGE = 3.7;
export const LOCAL_CUTOFF = 3.25;
export function localDecay(d: number): number {
  const t = Math.max(0, Math.min(1, (d - 1.75) / 1.5));
  return Math.exp(-.23 * d) * (1 - t*t*(3-2*t)) * (1+.22*Math.exp(-d*d/1.55));
}

// Strength and length, set by the owner on the phone (29.12.2026: milder and shorter than the
// approved 15 % / 450 ms, so 75 % of it for 350 ms), and adjustable in the hidden measurement view.
// Strength scales the lift (15 % of a plate at full), the bending of the light and the colour.
export const WAVE_DEFAULT = { strength: 0.9, dur: 410 };
const TUNE = 'Glasslight.WaveTune.v2'; // approved local profile supersedes old full-board calibration
export function readTune(raw: string | null): { strength: number; dur: number } {
  const t = { ...WAVE_DEFAULT };
  try {
    const v = JSON.parse(raw || '{}') as Partial<typeof t>;
    if ([0.5, 0.9, 1].includes(v.strength as number)) t.strength = v.strength!;
    if ([300, 410, 450].includes(v.dur as number)) t.dur = v.dur!;
  } catch {
    /* defaults */
  }
  return t;
}
function applyTune(t: { strength: number; dur: number }, st: { lift: number }): void {
  SHAPE.dur = t.dur;
  SHAPE.optical = 0.43 * t.strength / 0.9;
  SHAPE.colour = 0.96 * t.strength / 0.9;
  st.lift = 15 * t.strength;
}

export interface Wave {
  R: number;
  w: number;
  a: number;
  imp: number;
}
/** The wave at ms after the touch, for a board whose farthest plate is rEnd plates away. */
export function waveAt(ms: number, rEnd: number): Wave | null {
  const t = ms / SHAPE.dur;
  if (t >= 1 || t < 0) return null;
  const R = Math.min(LOCAL_RANGE, rEnd) * (1 - (1 - t) ** 1.8);
  const end = Math.max(0, Math.min(1, (t-.55)/.45));
  return { R, w: SHAPE.front * Math.max(0.35, 1 - 0.6 * t), a: (1-end*end*(3-2*end)) * Math.min(1, R / 0.5), imp: SHAPE.impact * Math.exp(-ms / (34 * SHAPE.dur / 410)) }; // the impact shortens with the wave
}
/** Height (1 = full crest) and its slope along the wave, at distance d from the touch. */
export function heightAt(d: number, W: Wave): [number, number] {
  const x = d - W.R,
    w = Math.max(0.05, W.w),
    tx = x + 1.35 * w,
    tw = 0.6 * w;
  const e1 = Math.exp((-x * x) / (w * w)),
    e2 = Math.exp((-tx * tx) / (tw * tw)),
    e3 = Math.exp((-d * d) / 0.25);
  const decay = localDecay(d);
  const h = decay * W.a * (e1 - SHAPE.trough * e2) - W.imp * 0.5 * e3;
  const s = decay * W.a * ((-2 * x * e1) / (w * w) + (SHAPE.trough * 2 * tx * e2) / (tw * tw)) + (W.imp * 0.5 * 2 * d * e3) / 0.25;
  return [h, s];
}

const GLSL_HEAD = `uniform mat4 glWm;uniform vec4 glWo,glWn,glWb,glWc;varying vec3 glWP,glWN;
// In board units. glWo: touch point and front radius. glWn: the touched face's normal and plane.
// glWb: width, strength, impact, optical tilt. glWc: the lit plate's colour and its gain.
float glWg(vec3 q,vec3 n1){float c=dot(glWn.xyz,n1);if(abs(c)>.5)return length(q-glWo.xyz);
 float t=dot(q,glWn.xyz),S1=dot(q,n1);vec3 u=q-t*glWn.xyz-S1*n1+glWn.w*glWn.xyz+(S1+glWn.w-t)*n1;return length(u-glWo.xyz);}
float glWdecay(float d){return exp(-.23*d)*(1.-smoothstep(1.75,3.25,d))*(1.+.22*exp(-d*d/1.55));}
float glWs(float d){float x=d-glWo.w,w=max(.05,glWb.x),tx=x+1.35*w,tw=.6*w;
 return glWdecay(d)*glWb.y*(-2.*x/(w*w)*exp(-x*x/(w*w))+${SHAPE.trough.toFixed(2)}*2.*tx/(tw*tw)*exp(-tx*tx/(tw*tw)))+glWb.z*4.*d*exp(-d*d/.25);}
`;

/** Adds the wave to a CP15 plate shader (called from optics18 in the legacy code). */
function frag(src: string): string {
  let s = GLSL_HEAD + src;
  // the bent glass: the normal follows the slope of the wave (its tilt held below 0.45, so a
  // steep impact can never turn the normal away from the eye and leave the glass black), so lighting, the studio reflections
  // and the plate's own highlight strips all move with the crest
  s = s.replace(
    '#include <normal_fragment_maps>',
    `#include <normal_fragment_maps>
 vec2 glWoff=vec2(0.);
 if(glWb.y+glWb.z>0.){vec3 glWn1=normalize(glWN);vec3 glWn0=normal;float glWd=glWg(glWP,glWn1);
  vec3 glWa=normalize(abs(glWn1.z)<.9?cross(glWn1,vec3(0.,0.,1.)):cross(glWn1,vec3(1.,0.,0.))),glWb2=cross(glWn1,glWa);
  vec3 glWdir=(glWg(glWP+glWa*.02,glWn1)-glWd)/.02*glWa+(glWg(glWP+glWb2*.02,glWn1)-glWd)/.02*glWb2;
  vec3 glWgr=(viewMatrix*glWm*vec4(glWdir*glWs(glWd),0.)).xyz;vec3 glWt0=glWb.w*glWgr*mix(1.,.42,clamp(gl18State.w,0.,1.));float glWtl=length(glWt0);if(glWtl>.45)glWt0*=.45/glWtl;normal=normalize(normal-glWt0);glWoff=(normal-glWn0).xy*.6;}`,
  );
  // light carried through the glass: a thin line of the source colour on the crest, strongest
  // in the bevels and along the rim, a little less light in the trough behind it
  s = s.replace(
    'outgoingLight+=hot*focus*(',
    `if(glWb.y+glWb.z>0.){float glWd=glWg(glWP,normalize(glWN)),glWx=glWd-glWo.w,glWw=max(.05,glWb.x),glWk=.45*glWw;
     float glWcr=exp(-glWx*glWx/(glWk*glWk)),glWq=(glWx-.45*glWk)/(.45*glWk),glWr=(glWx+1.0*glWw)/(.4*glWw),glWl=exp(-glWq*glWq),glWt=exp(-glWr*glWr);
     float glWamp=glWb.y*glWdecay(glWd)*mix(1.,.42,clamp(ink,0.,1.));
     float glWcolored=glWc.w*glWamp*glWcr;
     outgoingLight*=1.-.075*glWt*glWamp;
     outgoingLight+=glWc.rgb*(glWcolored*(.21+.36*rim+.36*bevel)+glWb.z*.8*exp(-glWd*glWd/.55)*(.07+.35*rim+.26*bevel));
     outgoingLight=mix(outgoingLight,glWc.rgb*(.45+max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b)*.32),clamp(glWcolored*.20,0.,.15));}
    outgoingLight+=hot*focus*(`,
  );
  s = s.replace('vec2 p=gl18P;', 'vec2 p=gl18P+glWoff;');
  return s;
}
function vert(src: string): string {
  return (
    'uniform mat4 glWi;varying vec3 glWP,glWN;\n' +
    src.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n glWP=(glWi*modelMatrix*vec4(transformed,1.)).xyz;glWN=(glWi*modelMatrix*vec4(0.,0.,1.,0.)).xyz;',
    )
  );
}

export function startGlassWave(test = false): void {
  const w = window as unknown as Record<string, unknown>;
  const U = {
    glWm: { value: null as M4 | null },
    glWi: { value: null as M4 | null },
    glWo: { value: [0, 0, 0, 0] },
    glWn: { value: [0, 0, 1, 0] },
    glWb: { value: [1, 0, 0, 0] },
    glWc: { value: [1, 1, 1, 1] },
  };
  const st = {
    lift: 15 * WAVE_DEFAULT.strength, // % of plate width at the crest; 0 = the game as it is today
    on: readOn(), // the player's own switch in Settings
    slow: 1,
    pulse: null as null | { root: Space; o: Vec; n0: Vec; at: number; col: Tile['col']; rEnd: number },
    W: null as Wave | null,
  };
  const PLATE = 0.9; // plate width in board units
  // the wave ends: no board, no plate and no uniform keeps anything of it
  const stop = () => {
    st.pulse = null;
    st.W = null;
    U.glWb.value = [1, 0, 0, 0];
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  // the space the wave runs in: the parent shared by all faces of a cube (the scene for a flat board)
  const sp = (F: Board): Space => F.root.parent || F.root;
  const boards = new Set<Board>();
  // where a plate is in board space, and its own axes (z = out of its face), from its matrices
  const frameOf = (F: Board, t: Tile): Frame => {
    const m = sp(F).matrixWorld.clone().invert().multiply(t.me.matrixWorld).elements;
    return { ex: unit([m[0], m[1], m[2]]), ey: unit([m[4], m[5], m[6]]), ez: unit([m[8], m[9], m[10]]), p: [m[12], m[13], m[14]] };
  };
  const api = {
    U,
    st,
    boards,
    frag,
    vert,
    board(F: Board) {
      // boards that left the scene are forgotten, so their plates can be freed; a new board ends
      // any wave of the one before
      for (const b of boards) if (!b.g.parent) boards.delete(b);
      boards.add(F);
      stop();
      U.glWm.value = sp(F).matrixWorld;
      U.glWi.value = sp(F).matrixWorld.clone();
    },
    hit(F: Board, t: Tile, now: number) {
      if (!st.lift || !st.on) return;
      // every board on the same root takes part: the six faces of a cube are six boards
      const all = [...boards].filter((b) => (b.g.parent ? sp(b) === sp(F) : (boards.delete(b), false)));
      for (const b of all) for (const o of b.tiles) o.glF = frameOf(b, o);
      const f = t.glF!;
      let far = 0;
      for (const b of all) for (const o of b.tiles) far = Math.max(far, surfaceDist(o.glF!.p, o.glF!.ez, f.p, f.ez));
      st.pulse = { root: sp(F), o: f.p, n0: f.ez, at: now, col: t.col, rEnd: far + 0.6 };
    },
    /** true only while a wave runs on this board: an ended or stopped wave never keeps it drawing */
    active(F: Board, now: number) {
      const p = st.pulse;
      return !!p && p.root === sp(F) && (now - p.at) * st.slow <= SHAPE.dur;
    },
    frame(F: Board, now: number, off: boolean) {
      const p = st.pulse;
      if (p && (now - p.at) * st.slow > SHAPE.dur) stop();
      if (!st.pulse || st.pulse.root !== sp(F)) return;
      st.W = off ? null : waveAt((now - st.pulse.at) * st.slow, st.pulse.rEnd);
      if (!st.W) stop();
      const W = st.W;
      U.glWm.value = sp(F).matrixWorld;
      if (!U.glWi.value) U.glWi.value = sp(F).matrixWorld.clone();
      U.glWi.value.copy(sp(F).matrixWorld).invert();
      if (!W) {
        U.glWb.value = [1, 0, 0, 0];
        return;
      }
      const q = st.pulse!;
      U.glWo.value = [q.o[0], q.o[1], q.o[2], W.R];
      U.glWn.value = [q.n0[0], q.n0[1], q.n0[2], dot(q.o, q.n0)];
      U.glWb.value = [W.w, W.a, W.imp, SHAPE.optical];
      U.glWc.value = [q.col.r, q.col.g, q.col.b, SHAPE.colour];
    },
    // each plate rides the wave: lifted out of its face by the height at its centre, and tilted
    // along the slope, measured over the surface so it also works across the edges of a cube
    pose(F: Board, t: Tile, k: string) {
      // the legacy code sets these angles each frame for some styles; the rest start from zero
      if (k !== 'krystall') {
        if (k !== 'knapp' && k !== 'sjo') t.me.rotation.x = 0;
        t.me.rotation.y = 0;
      }
      const W = st.W,
        p = st.pulse,
        f = t.glF;
      if (!W || !p || p.root !== sp(F) || !f) return;
      const H = (st.lift / 100) * PLATE,
        e = 0.05;
      const D = (q: Vec) => surfaceDist(q, f.ez, p.o, p.n0);
      const d = D(f.p);
      if (d > LOCAL_CUTOFF) return;
      const at = (ax: Vec) => (D([f.p[0] + ax[0] * e, f.p[1] + ax[1] * e, f.p[2] + ax[2] * e]) - d) / e;
      const [h, s] = heightAt(d, W);
      const gain = t.st?.cross ? .42 : 1;
      t.me.position.z += Math.max(h * H * gain, -0.05);
      const tilt = (v: number) => Math.max(-.18, Math.min(.18, v));
      t.me.rotation.x += tilt(s * at(f.ey) * H * gain);
      t.me.rotation.y -= tilt(s * at(f.ex) * H * gain);
    },
  };
  let tune = readTune(safeRead(TUNE));
  applyTune(tune, st);
  Object.assign(api, {
    tune: () => ({ ...tune }),
    setTune(next: Partial<typeof tune>) {
      tune = readTune(JSON.stringify({ ...tune, ...next }));
      applyTune(tune, st);
      try {
        localStorage.setItem(TUNE, JSON.stringify(tune));
      } catch {
        /* this session only */
      }
    },
  });
  w.GLWave = api;
  if (test) controls(st);
  settingsSwitch(st);
}

// Two quiet text buttons over the game screen, for comparing in the test build only.
function controls(st: { lift: number; slow: number }): void {
  const box = document.createElement('div');
  box.style.cssText =
    'position:fixed;left:0;right:0;bottom:calc(96px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:28px;z-index:60;pointer-events:none;font:500 14px/1.2 system-ui,sans-serif';
  const btn = (label: () => string, on: () => void) => {
    const b = document.createElement('button');
    b.style.cssText = 'pointer-events:auto;background:none;border:0;color:#e6d3a8;padding:10px 4px;letter-spacing:.01em';
    b.textContent = label();
    b.onclick = () => {
      on();
      b.textContent = label();
    };
    return b;
  };
  const steps = [st.lift, 0, 15];
  box.append(
    btn(
      () => (st.lift ? `Bølge ${st.lift} %` : 'Bølge av (i dag)'),
      () => (st.lift = steps[(steps.indexOf(st.lift) + 1) % steps.length]),
    ),
    btn(
      () => (st.slow < 1 ? 'Sakte film 25 %' : 'Normal fart'),
      () => (st.slow = st.slow < 1 ? 1 : 0.25),
    ),
  );
  const show = () => {
    let game = false;
    try {
      game = new Function('return screen35')() === 'game';
    } catch {
      /* not loaded yet */
    }
    box.style.display = game ? 'flex' : 'none';
  };
  document.body.append(box);
  setInterval(show, 400);
  show();
}

// The player's switch, kept on the phone. Off: no wave at all, the game as before.
const ON = 'Glasslight.GlassWave';
function readOn(): boolean {
  try {
    return localStorage.getItem(ON) !== 'off';
  } catch {
    return true;
  }
}

/** A row under the vibration switch in Settings, built like the rows around it. */
function settingsSwitch(st: { on: boolean; pulse: unknown }): void {
  const en = () => {
    try {
      return (new Function('return GL34.language')() as string) === 'en';
    } catch {
      return false;
    }
  };
  const add = () => {
    const box = document.getElementById('browseContent35');
    if (!box || box.dataset.gluiRoute !== 'settings' || box.querySelector('[data-gl-wave]')) return;
    const vib = [...box.querySelectorAll<HTMLLabelElement>('label.glDSetting')].find((l) => /^(Vibrasjon|Vibration)$/.test(l.querySelector('span')?.textContent?.trim() ?? ''));
    if (!vib) return;
    const row = document.createElement('label');
    row.className = 'glDSetting';
    row.dataset.glWave = '1';
    const text = document.createElement('span');
    const small = document.createElement('small');
    text.textContent = en() ? 'Glass wave' : 'Glassbølge';
    small.textContent = en() ? 'Light runs through the glass as a wave when you light a plate.' : 'Lyset går som en bølge gjennom glasset når du tenner en plate.';
    text.append(small);
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('role', 'switch');
    input.checked = st.on;
    input.setAttribute('aria-label', (text.firstChild?.textContent ?? '') + ' ' + small.textContent);
    input.onchange = () => {
      st.on = input.checked;
      if (!st.on) st.pulse = null;
      try {
        localStorage.setItem(ON, st.on ? 'on' : 'off');
      } catch {
        /* this session only */
      }
    };
    row.append(text, input);
    vib.after(row);
  };
  new MutationObserver(add).observe(document.body, { childList: true, subtree: true });
}

function safeRead(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
