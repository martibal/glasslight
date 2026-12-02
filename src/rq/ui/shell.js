// The lantern body for the RQ-X01 stage families. Same materials, glass panes, finish, crown and flame as
// the 0.6.0 lantern built in main.js (Yu); only the playable content on the faces differs.
import {Group, Mesh, MeshStandardMaterial, PlaneGeometry, BoxGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, CanvasTexture, SRGBColorSpace, Color, Sprite, SpriteMaterial, AdditiveBlending, PointLight, FrontSide} from 'three';
import {createGlassPanes, crownDetails} from '../../rendering/glass-craft.js';
import {applyFinish, applyFrame} from '../../rendering/finish.js';

export const E = 2; // face size, as in main.js ($e)
const iron = () => new MeshStandardMaterial({color: '#3a2c1f', metalness: .85, roughness: .38, emissive: '#140c05'});

export function faceTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace; tex.anisotropy = 4;
  return {c, tex};
}
export function flame(glowTexture) {
  const sprite = new Sprite(new SpriteMaterial({map: glowTexture, color: '#ffb347', transparent: true, blending: AdditiveBlending, depthWrite: false}));
  sprite.scale.set(1.1, 1.5, 1);
  const light = new PointLight('#ffb35a', 2, 6, 1.6);
  return {sprite, light};
}
/** Caps, posts and roof of a prism lantern with `e` sides. */
export function prismFrame(root, e, pillars = true) {
  const m = iron(), r = e === 2 ? 1 : E / (2 * Math.sin(Math.PI / e)), n = 2 * Math.PI / e, q = e === 2 ? 4 : e, rot = Math.PI / q + (e === 2 ? Math.PI / 4 : 0);
  const add = (geo, y, ry = rot) => { const mesh = new Mesh(geo, m); mesh.position.y = y; mesh.rotation.y = ry; root.add(mesh); return mesh; };
  const R = e === 2 ? 1.15 : r;
  if (pillars) for (let h = 0; h < e; h++) { const d = h * n + n / 2, g = new Mesh(new BoxGeometry(.11, E + .12, .11), new MeshStandardMaterial({color: '#c9a35c', metalness: .75, roughness: .3})); g.position.set(r * Math.sin(d), 0, r * Math.cos(d)); g.rotation.y = d; root.add(g); }
  add(new CylinderGeometry(R + .14, R + .24, .22, q), -E / 2 - .11); add(new CylinderGeometry(R + .1, R + .16, .16, q), E / 2 + .08);
  add(new ConeGeometry(R + .02, .75, q), E / 2 + .52);
  const ring = new Mesh(new TorusGeometry(.16, .035, 10, 24), m); ring.position.y = E / 2 + 1.02; root.add(ring);
  return r;
}
/** A single window pane in a warm frame hung from a hook (the k = 1 lanterns of 0.6.0). */
export function windowFrame(root) {
  const fm = new MeshStandardMaterial({color: '#9a7350', metalness: .15, roughness: .55});
  for (const [x, y, w, h] of [[-E / 2 - .05, 0, .1, E + .2], [E / 2 + .05, 0, .1, E + .2], [0, E / 2 + .05, E + .2, .1], [0, -E / 2 - .05, E + .2, .1]]) { const g = new Mesh(new BoxGeometry(w, h, .16), fm); g.position.set(x, y, -.02); root.add(g); }
  const hk = new Mesh(new TorusGeometry(.12, .03, 10, 24), iron()); hk.position.y = E / 2 + .24; root.add(hk);
}
/**
 * Playable faces: k planes of E x E with 512 canvases, glass panes over the n x n grid, finish and crown.
 * `hidden(face,row,col)` hides the pane glass for blank or iron cells.
 */
export function createFaces({k, n, glowTexture, hidden = () => false, chapter = 2, finish = 'classic'}) {
  const root = new Group(), faces = [], textures = [];
  const win = k === 1, s = win ? 0 : k === 2 ? .42 : E / (2 * Math.tan(Math.PI / k)), step = 2 * Math.PI / k;
  for (let f = 0; f < k; f++) {
    const t = faceTexture(), mat = new MeshStandardMaterial({map: t.tex, emissiveMap: t.tex, emissive: new Color('#ffffff'), emissiveIntensity: .62, roughness: .35, metalness: 0, side: FrontSide});
    const mesh = new Mesh(new PlaneGeometry(E, E), mat), p = f * step;
    mesh.position.set(s * Math.sin(p), 0, s * Math.cos(p)); mesh.rotation.y = p; mesh.userData.face = f;
    root.add(mesh); faces.push(mesh); textures.push(t);
  }
  let radius = E / 2;
  if (win) windowFrame(root); else radius = prismFrame(root, k);
  const glass = createGlassPanes(faces, textures, n, E, chapter, finish);
  for (let f = 0; f < k; f++) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (hidden(f, r, c)) glass.panes[f * n * n + r * n + c].mesh.visible = false;
  applyFinish(faces, finish);
  if (!win) root.add(crownDetails(radius, chapter, k));
  const fl = flame(glowTexture);
  if (win) { fl.sprite.position.z = -.7; fl.light.position.z = -.9; fl.sprite.scale.set(2.2, 2.2, 1); }
  root.add(fl.sprite, fl.light);
  return {root, faces, textures, glass, flame: fl, radius, apothem: s, step, finish};
}
export {applyFrame};
