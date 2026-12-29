// Spheres get a quiet inner surface just under the tiles, so the
// narrow gaps between tiles show a calm, dim glass colour instead of the board's hollow inside
// and the far side. Spheres also get a soft light from below and one from the player's side, so
// the colours stay apart wherever the sphere is turned; flat boards look as before.
//
// The legacy layer builds every board in rebuild(); this wraps it and adds both after the build.
// The three.js classes are the legacy bundle's own (minified names): Sphere and Cylinder geometry,
// the standard material, the mesh and the directional light.

/* eslint-disable @typescript-eslint/no-explicit-any */
declare const board: { orbital?: boolean; wrap?: boolean } | null;
declare const root: any;
declare const scene: any;
declare const cam: any;
declare const cells: { anchor?: any; missing?: boolean; pitch?: number }[];
declare const Hn: any; // SphereGeometry
declare const kt: any; // CylinderGeometry
declare const Dt: any; // MeshStandardMaterial
declare const Qe: any; // Mesh
declare const ho: any; // DirectionalLight

export const SHELL_DEPTH = 0.42; // below the tile surface, in cell widths: under the deepest press
export const FILL = 0.9;
export const VIEW_FILL = 0.8; // from the camera: whatever side of the sphere faces the player

let fill: any = null;
let view: any = null;

/** The radii of the tile surface, in the board's own space. */
export function radii(points: { x: number; y: number; z: number }[], sphere: boolean): { rx: number; ry: number; rz: number; h: number } {
  if (sphere) {
    const r = Math.min(...points.map((p) => Math.hypot(p.x, p.y, p.z)));
    return { rx: r, ry: r, rz: r, h: 0 };
  }
  const rx = Math.max(...points.map((p) => Math.abs(p.x)));
  const rz = Math.max(...points.map((p) => Math.abs(p.z)));
  const ys = points.map((p) => p.y);
  return { rx, ry: 0, rz, h: Math.max(...ys) - Math.min(...ys) };
}

function addShell(): void {
  // cylinders have none (29.12.2026): seen from above, the open tube stood as a dark shape inside
  if (!board || !root || !board.orbital || typeof Hn !== 'function') return;
  const live = cells.filter((c) => c.anchor && !c.missing);
  if (!live.length) return;
  root.updateMatrixWorld(true);
  const pts = live.map((c) => root.worldToLocal(c.anchor.getWorldPosition(c.anchor.position.clone())));
  const sphere = !!board.orbital;
  const r = radii(pts, sphere);
  const d = SHELL_DEPTH * (live[0]!.pitch || 1);
  const mat = new Dt({ color: '#2a2430', emissive: '#1b130d', emissiveIntensity: 0.55, roughness: 0.72, metalness: 0 });
  const shell = sphere ? new Qe(new Hn(1, 64, 32), mat) : new Qe(new kt(1, 1, 1, 64, 1, true), mat);
  if (sphere) shell.scale.set(r.rx - d, r.ry - d, r.rz - d);
  else shell.scale.set(r.rx - d, r.h + 1, r.rz - d);
  shell.name = 'glCurvedShell';
  shell.renderOrder = -1;
  root.add(shell);
}

function setFill(): void {
  if (!scene || typeof ho !== 'function') return;
  if (!fill) {
    fill = new ho('#e2e8ff', 0);
    fill.position.set(0, -6, 4);
    fill.name = 'glBottomFill';
    scene.add(fill);
  }
  fill.intensity = board?.orbital ? FILL : 0;
  // the camera stays put and the board turns, so a light where the camera is lights the side the
  // player turned towards them, the bottom included
  if (!view && cam) {
    view = new ho('#fff6ea', 0);
    view.position.copy(cam.position).normalize().multiplyScalar(10);
    view.name = 'glViewFill';
    scene.add(view);
  }
  if (view) view.intensity = board?.orbital ? VIEW_FILL : 0;
}

export function startCurved(): void {
  const w = window as unknown as { rebuild?: (...a: unknown[]) => unknown };
  const rebuild = w.rebuild;
  if (typeof rebuild !== 'function') return;
  w.rebuild = function (this: unknown, ...a: unknown[]) {
    const r = rebuild.apply(this, a);
    try {
      addShell();
      setFill();
    } catch (e) {
      console.warn('Glasslight curved boards', e);
    }
    return r;
  };
}
