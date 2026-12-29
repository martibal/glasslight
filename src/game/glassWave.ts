// Glass wave (press response, test build only). When a plate is lit, one wave runs out from it
// through the game's own CP15 plates: each plate rides the wave a little (lift and tilt, so its
// sides and bevels catch the light), and the glass itself bends the light per pixel, so the
// reflections, the bevels and a thin line of the plate's colour move with the crest.
// Height: 10 or 15 % of a plate's width at the crest, falling with distance by the damping table.
// Hooks live in step 31 of scripts/legacy/optimize.mjs and do nothing unless window.GLWave exists.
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
}
interface Mesh {
  position: V3;
  rotation: V3;
}
interface Tile {
  x: number;
  y: number;
  col: { r: number; g: number; b: number };
  me: Mesh;
}
interface Board {
  g: { matrixWorld: M4 };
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

export const SHAPE = { dur: 450, front: 1.4, trough: 0.6, impact: 1, optical: 0.55, colour: 1 };

export interface Wave {
  R: number;
  w: number;
  a: number;
  imp: number;
}
/** The wave at ms after the touch, for a board whose farthest plate is rEnd plates away. */
export function waveAt(ms: number, rEnd: number): Wave | null {
  const t = ms / SHAPE.dur;
  if (t > 1 || t < 0) return null;
  const R = rEnd * (1 - (1 - t) ** 1.8),
    f = R / rEnd;
  return { R, w: SHAPE.front * Math.max(0.35, 1 - 0.6 * f), a: damp(f), imp: SHAPE.impact * Math.exp(-ms / 45) };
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
  const h = W.a * (e1 - SHAPE.trough * e2) - W.imp * 0.5 * e3;
  const s = W.a * ((-2 * x * e1) / (w * w) + (SHAPE.trough * 2 * tx * e2) / (tw * tw)) + (W.imp * 0.5 * 2 * d * e3) / 0.25;
  return [h, s];
}

const GLSL_HEAD = `uniform mat4 glWm;uniform vec4 glWo,glWb,glWc;varying vec3 glWP;
// glWo: touch x, y and front radius in board units, on/off. glWb: width, strength, impact, optical tilt.
// glWc: the lit plate's colour and its gain.
float glWs(float d){float x=d-glWo.z,w=max(.05,glWb.x),tx=x+1.35*w,tw=.6*w;
 return glWb.y*(-2.*x/(w*w)*exp(-x*x/(w*w))+${SHAPE.trough.toFixed(2)}*2.*tx/(tw*tw)*exp(-tx*tx/(tw*tw)))+glWb.z*4.*d*exp(-d*d/.25);}
`;

/** Adds the wave to a CP15 plate shader (called from optics18 in the legacy code). */
function frag(src: string): string {
  let s = GLSL_HEAD + src;
  // the bent glass: the normal follows the slope of the wave, so lighting, the studio reflections
  // and the plate's own highlight strips all move with the crest
  s = s.replace(
    '#include <normal_fragment_maps>',
    `#include <normal_fragment_maps>
 if(glWo.w>0.){vec2 glWv=glWP.xy-glWo.xy;float glWd=length(glWv);vec2 glWdir=glWv/max(glWd,1e-3);
  vec3 glWg=(viewMatrix*glWm*vec4(glWdir*glWs(glWd),0.,0.)).xyz;normal=normalize(normal-glWb.w*glWg);}`,
  );
  // light carried through the glass: a thin line of the source colour on the crest, strongest
  // in the bevels and along the rim, a little less light in the trough behind it
  s = s.replace(
    'outgoingLight+=hot*focus*(',
    `if(glWo.w>0.){float glWd=length(glWP.xy-glWo.xy),glWx=glWd-glWo.z,glWw=max(.05,glWb.x),glWn=.65*glWw;
     float glWcr=exp(-glWx*glWx/(glWn*glWn)),glWl=exp(-pow((glWx-.45*glWn)/(.45*glWn),2.)),glWt=exp(-pow((glWx+1.35*glWw)/(.6*glWw),2.));
     outgoingLight*=1.-.12*glWt*glWb.y;
     outgoingLight+=glWc.rgb*glWc.w*glWb.y*(glWcr*(.16+.55*bevel+.45*rim)+.22*glWl);}
    outgoingLight+=hot*focus*(`,
  );
  return s;
}
function vert(src: string): string {
  return (
    'uniform mat4 glWi;varying vec3 glWP;\n' +
    src.replace('#include <project_vertex>', '#include <project_vertex>\n glWP=(glWi*modelMatrix*vec4(transformed,1.)).xyz;')
  );
}

export function startGlassWave(): void {
  const w = window as unknown as Record<string, unknown>;
  const U = {
    glWm: { value: null as M4 | null },
    glWi: { value: null as M4 | null },
    glWo: { value: [0, 0, 0, 0] },
    glWb: { value: [1, 0, 0, 0] },
    glWc: { value: [1, 1, 1, 1] },
  };
  const st = {
    lift: 10, // % of plate width; 0 = the game as it is today
    slow: 1,
    pulse: null as null | { F: Board; x: number; y: number; at: number; col: Tile['col']; rEnd: number },
    W: null as Wave | null,
  };
  const PLATE = 0.9; // plate width in board units
  const api = {
    U,
    st,
    frag,
    vert,
    board(F: Board) {
      U.glWm.value = F.g.matrixWorld;
      U.glWi.value = F.g.matrixWorld.clone();
    },
    hit(F: Board, t: Tile, now: number) {
      if (!st.lift || F.curved) return;
      let far = 0;
      for (const o of F.tiles) far = Math.max(far, Math.hypot(o.x - t.x, o.y - t.y));
      st.pulse = { F, x: t.x, y: t.y, at: now, col: t.col, rEnd: far + 0.6 };
    },
    frame(F: Board, now: number, off: boolean) {
      const p = st.pulse;
      st.W = null;
      if (p && p.F === F && !off) {
        st.W = waveAt((now - p.at) * st.slow, p.rEnd);
        if (!st.W) st.pulse = null;
      }
      const W = st.W;
      if (U.glWi.value && U.glWm.value) U.glWi.value.copy(U.glWm.value).invert();
      if (!W || !p) {
        U.glWo.value[3] = 0;
        return;
      }
      U.glWo.value = [p.x, p.y, W.R, 1];
      U.glWb.value = [W.w, W.a, W.imp, SHAPE.optical];
      U.glWc.value = [p.col.r, p.col.g, p.col.b, SHAPE.colour];
    },
    // each plate rides the wave: lifted by the height at its centre and tilted along the slope
    pose(F: Board, t: Tile, k: string) {
      // the legacy code sets these angles each frame for some styles; the rest start from zero
      if (k !== 'krystall') {
        if (k !== 'knapp' && k !== 'sjo') t.me.rotation.x = 0;
        t.me.rotation.y = 0;
      }
      const W = st.W,
        p = st.pulse;
      if (!W || !p || p.F !== F) return;
      const H = (st.lift / 100) * PLATE,
        dx = t.x - p.x,
        dy = t.y - p.y,
        d = Math.hypot(dx, dy);
      const [h, s] = heightAt(d, W);
      const gx = d > 1e-3 ? (s * dx) / d : 0,
        gy = d > 1e-3 ? (s * dy) / d : 0;
      t.me.position.z += h * H;
      t.me.rotation.x += gy * H;
      t.me.rotation.y -= gx * H;
    },
  };
  w.GLWave = api;
  controls(st);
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
  const steps = [0, 10, 15];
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
