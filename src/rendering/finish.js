// Cosmetic looks for a lantern: frame metal and glass finish. Purely visual.
import {Color} from 'three';

/** Glass finishes: tint of the glass, glow strength, roughness and optional colour drift. */
export const FINISHES = {
  satin: {color: '#f7f5f2', emissive: '#ffffff', glow: 1.02, rough: 0.92},
  cut: {color: '#ffffff', emissive: '#ffffff', glow: 1.3, rough: 0.06},
  classic: {color: '#ffffff', emissive: '#ffffff', glow: 1, rough: 0.28},
  frosted: {color: '#e9eef3', emissive: '#f2f6ff', glow: 0.8, rough: 0.85},
  pastel: {color: '#f4f0ff', emissive: '#fff4fa', glow: 1.35, rough: 0.4},
  stained: {color: '#ffffff', emissive: '#ffffff', glow: 1.45, rough: 0.15},
  amber: {color: '#fff1d8', emissive: '#ffd08a', glow: 1.15, rough: 0.25},
  opal: {color: '#ffffff', emissive: '#ffffff', glow: 1.2, rough: 0.2, drift: [0, 1, 0.45, 0.82]},
  night: {color: '#8a96bc', emissive: '#b4c2ff', glow: 1.0, rough: 0.2},
  aurora: {color: '#ffffff', emissive: '#ffffff', glow: 1.25, rough: 0.22, drift: [0.33, 0.8, 0.6, 0.72]},
  rime: {color: '#dcecff', emissive: '#cfe8ff', glow: 0.95, rough: 0.7},
  harvest: {color: '#ffe2c0', emissive: '#ffb860', glow: 1.25, rough: 0.25},
};

/** Materials of a face: the face itself and the bevelled panes laid on it. */
function faceMaterials(face) {
  const out = new Set([face.material]);
  for (const c of face.children) if (c.material) out.add(c.material);
  return [...out];
}

export function applyFinish(faces, name) {
  const f = FINISHES[name] || FINISHES.classic;
  for (const face of faces) for (const m of faceMaterials(face)) {
    m.color.set(f.color);
    m.emissive.set(f.emissive);
    m.roughness = m === face.material ? Math.max(0.35, f.rough) : f.rough;
    m.needsUpdate = true;
  }
  return f;
}

/** Glow multiplier for the per-frame emissive update. */
export const glowOf = name => (FINISHES[name] || FINISHES.classic).glow;

const tmp = new Color();
/** Opal and aurora shimmer slowly through a band of hues, each face a little apart. */
export function updateFinish(faces, name, seconds) {
  const f = FINISHES[name];
  if (!f || !f.drift) return;
  const [h0, h1, sat, light] = f.drift;
  faces.forEach((face, i) => {
    const u = 0.5 + 0.5 * Math.sin(seconds * 0.35 + i * 1.1);
    tmp.setHSL((h0 + (h1 - h0) * u) % 1, sat, light);
    for (const m of faceMaterials(face)) m.emissive.copy(tmp);
  });
}

/** Recolours the lantern's metal parts (posts, rings, cap, base, finials). */
export function applyFrame(root, item) {
  if (!item || !item.color) return;
  const done = new Map();
  root.traverse(o => {
    if (!o.isMesh || !o.material || (o.material.metalness < 0.5 && !(['frame-seaglass','frame-porcelain'].includes(item.id) && !o.material.map && o.material.metalness >= 0.15)) || o.userData.face != null) return;
    if (!done.has(o.material)) {
      const m = o.material.clone();
      m.color.set(item.color);
      m.roughness = item.rough ?? m.roughness;
      if (m.emissive) m.emissive.set('#000000');
      done.set(o.material, m);
    }
    o.material = done.get(o.material);
  });
}
