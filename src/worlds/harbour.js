import { districtLandmark, themes } from "./landmarks.js";
import {
  vn,
  Mn,
  er,
  Re,
  ot,
  Ft,
  je,
  C,
  Rt,
  ln,
  Ee,
  ve,
  he,
  bi,
  Me,
  Ie,
  wi,
  cs,
  On,
  ao,
  lo,
  co,
  hs,
  Zs,
  us,
  Js,
  fs,
  Ks,
  po,
  ds,
  mo,
  go,
  _o,
  xo,
  Qs,
  So,
  tr,
  bo,
  ms,
  wo,
  Pe,
  Io,
  Lo,
  xs,
  Do,
} from "../rendering/three.js";
import { HemisphereLight, CanvasTexture, SRGBColorSpace, Sprite, SpriteMaterial, AdditiveBlending, Vector3 } from "three";
import { de } from "../levels/campaign.js";
import { disposeKitCaches, Builder as KitBuilder, M as KitM } from "./quay/kit.js";
import { house as kitHouse, buildQuay, BUILDING_SPOTS, glow as quayGlow, glowTexture } from "./quay/village.js";
import { cityOf, BUILDINGS, canRestore } from "../progression/city.ts";
import { walletHTML } from "../ui/city-ui.js";
export function createHarbour({ getProgress, Nc, at, pr, wn, ye, Vn, onBuilding = () => {} }) {
  return (() => {
    let renderer = null,
      scene = null,
      camera = null,
      water = null,
      moonLight = null,
      localLights = [],
      stage = null,
      canvas = null,
      markers = null,
      raf = 0,
      resize = null,
      active = 0,
      world = [],
      state = null,
      mat = new Map(),
      geo = {},
      last = 0,
      drag = null,
      angle = 0.68,
      goalAngle = 0.68,
      zoom = 1,
      goalZoom = 1,
      focus = new C(),
      target = new C(),
      first = true,
      failed = false,
      frame = 0,
      transitions = [],
      smoke = [],
      hemi = null;
    const PI = Math.PI,
      reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const names = ["The Quay", "Crystal Lane", "Moon Steps", "Prism Row", "Star Hill", "The Lighthouse"];
    const subtitles = [
      "The first lights on the waterfront",
      "Glassmakers and quiet workshops",
      "Terraces beneath the moon",
      "A street of coloured glass",
      "Above the roofs, beneath the stars",
      "A beacon for the whole harbour",
    ];
    const palette = [
      ["#a77452", "#829b93", "#b49a72", "#8b554b"],
      ["#6c9696", "#b4a98a", "#766a8e", "#a67c54"],
      ["#73819a", "#b8ad9c", "#8d777f", "#5c7786"],
      ["#a96b52", "#819c82", "#b49b5d", "#7e709a"],
      ["#8995aa", "#7c8476", "#9b7869", "#b5a98d"],
      ["#b6b0a0", "#877c66", "#6f8b95", "#ae6956"],
    ];
    const locations = [
      [-1, 0],
      [2.2, -13],
      [-2, -26],
      [2, -39],
      [-1.8, -52],
      [1.2, -65],
    ];
    const rand = (seed) => {
      let x = seed >>> 0;
      return () => {
        x = (Math.imul(1664525, x) + 1013904223) >>> 0;
        return x / 4294967296;
      };
    };
    function material(color, opts = {}) {
      let key = color + JSON.stringify(opts);
      if (!mat.has(key)) mat.set(key, new Qs({ color, roughness: 0.86, metalness: 0, ...opts }));
      return mat.get(key);
    }
    function mesh(g, m, parent, x = 0, y = 0, z = 0) {
      let o = new he(g, m);
      o.position.set(x, y, z);
      parent.add(o);
      return o;
    }
    function box(p, x, y, z, w, h, d, c, opts) {
      let o = mesh(geo.box, typeof c === "string" ? material(c, opts) : c, p, x, y, z);
      o.scale.set(w, h, d);
      return o;
    }
    function cyl(p, x, y, z, r, h, c, top = r, segments = 8) {
      let key = `c${r},${top},${h},${segments}`;
      if (!geo[key]) geo[key] = new ds(top, r, h, segments);
      return mesh(geo[key], typeof c === "string" ? material(c) : c, p, x, y, z);
    }
    function roof(p, x, y, z, w, h, d, c) {
      const k = `roof`;
      if (!geo[k]) {
        let a = new ve();
        let v = [
          -0.5, 0, -0.5, 0.5, 0, -0.5, 0, 1, -0.5, -0.5, 0, 0.5, 0, 1, 0.5, 0.5, 0, 0.5, -0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, 0.5, -0.5, 0,
          -0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5, 0, 1, -0.5, 0, 1, 0.5, -0.5, 0, -0.5, 0, 1, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5,
          0, 0.5, 0, 1, 0.5, 0.5, 0, -0.5, 0, 1, 0.5, 0, 1, -0.5,
        ];
        a.setAttribute("position", new Ee(new Float32Array(v), 3));
        a.computeVertexNormals();
        geo[k] = a;
      }
      let o = mesh(geo[k], material(c, { side: 2 }), p, x, y, z);
      o.scale.set(w, h, d);
      return o;
    }
    function line(p, x1, y1, z1, x2, y2, z2, width, color) {
      let a = new C(x1, y1, z1),
        b = new C(x2, y2, z2),
        m = a.clone().add(b).multiplyScalar(0.5),
        o = box(p, m.x, m.y, m.z, width, a.distanceTo(b), width, color);
      o.quaternion.setFromUnitVectors(new C(0, 1, 0), b.sub(a).normalize());
      return o;
    }
    function rock(p, x, y, z, sx, sy, sz, color, rot = 0) {
      let o = mesh(geo.rock, material(color), p, x, y, z);
      o.scale.set(sx, sy, sz);
      o.rotation.set(0.13, rot, 0.08);
      return o;
    }
    function island(p, rng, d) {
      let n = 16,
        ring = [];
      for (let i = 0; i < n; i++) {
        let a = (i * 2 * PI) / n,
          rad = 0.91 + rng() * 0.14;
        ring.push([Math.cos(a) * 4.6 * rad, Math.sin(a) * 3.8 * rad]);
      }
      let pos = [],
        colors = [];
      function tri(a, b, c, col) {
        let q = new Rt(col);
        for (let v of [a, b, c]) {
          pos.push(...v);
          colors.push(q.r, q.g, q.b);
        }
      }
      let grass = ["#6f7a4c", "#7a8452", "#667148", "#808a58", "#717c4e"];
      let stones = ["#8d7d6c", "#988877", "#7f705f", "#a09180", "#867664"];
      for (let i = 0; i < n; i++) {
        let a = ring[i],
          b = ring[(i + 1) % n];
        tri([0, 0.15, 0], [b[0], 0.13, b[1]], [a[0], 0.13, a[1]], grass[i % grass.length]);
        let aa = [a[0], 0.13, a[1]],
          bb = [b[0], 0.13, b[1]],
          cc = [b[0] * 1.06, -0.42, b[1] * 1.06],
          dd = [a[0] * 1.06, -0.42, a[1] * 1.06];
        tri(aa, bb, cc, stones[i % 5]);
        tri(aa, cc, dd, stones[(i + 1) % 5]);
      }
      let g = new ve();
      g.setAttribute("position", new Ee(new Float32Array(pos), 3));
      g.setAttribute("color", new Ee(new Float32Array(colors), 3));
      g.computeVertexNormals();
      mesh(g, material("#ffffff", { vertexColors: true, side: 2 }), p);
      for (let i = 0; i < 24; i++) {
        let a = rng() * PI * 2;
        rock(
          p,
          Math.cos(a) * (4.15 + rng() * 0.5),
          -0.03,
          Math.sin(a) * (3.45 + rng() * 0.4),
          0.2 + rng() * 0.55,
          0.13 + rng() * 0.27,
          0.2 + rng() * 0.5,
          stones[i % 5],
          a,
        );
      }
    }
    function cobbles(p, rng) {
      const kb = new KitBuilder();
      kb.block(KitM.stone("#b9a78a"), 0, 0.12, 1.3, 6.7, 0.12, 2.65, 2.2);
      kb.block(KitM.cobble("#c4b293"), 0, 0.24, 1.3, 6.6, 0.015, 2.55, 2.6);
      kb.block(KitM.cobble("#bba98b"), 0, 0.12, -0.5, 1.4, 0.13, 3.3, 2.6);
      kb.build(p);
    }
    function windowPane(p, x, y, z, w, h, lit, side = false) {
      let trim = side ? box(p, x, y, z, 0.055, h + 0.13, w + 0.13, "#d1c3a5") : box(p, x, y, z, w + 0.13, h + 0.13, 0.055, "#c5bda7");
      let glow = lit ? material("#ffd397", { emissive: "#ffa54e", emissiveIntensity: 1.45 }) : material("#142d3a", { roughness: 0.45 });
      if (side) {
        box(p, x + 0.035, y, z, 0.04, h, w, glow);
        box(p, x + 0.061, y, z, 0.025, h, 0.025, "#675d4e");
        box(p, x + 0.062, y, z, 0.025, 0.025, w, "#675d4e");
      } else {
        box(p, x, y, z + 0.035, w, h, 0.04, glow);
        box(p, x, y, z + 0.064, 0.026, h, 0.026, "#695d4a");
        box(p, x, y, z + 0.064, w, 0.026, 0.026, "#695d4a");
      }
      return trim;
    }
    function house(p, rng, x, z, w, d, h, c, lit, style = 0) {
      let g = new On();
      p.add(g);
      g.position.set(x, 0.24, z);
      let stone = style === 2 ? "#8e958b" : "#4f5756";
      box(g, 0, 0.1, 0, w + 0.12, 0.2, d + 0.12, stone);
      box(g, 0, h / 2 + 0.15, 0, w, h, d, c);
      let roofCol = ["#314854", "#583d3f", "#4c4b50", "#394c47"][Math.floor(rng() * 4)];
      roof(g, 0, h + 0.15, 0, w + 0.24, w * 0.54, d + 0.26, roofCol);
      line(g, 0, h + 0.15 + w * 0.54, -d / 2 - 0.14, 0, h + 0.15 + w * 0.54, d / 2 + 0.14, 0.065, "#828780");
      for (let j = 0; j < 4; j++) {
        let zz = -d / 2 + (j * d) / 3;
        line(g, -w / 2 - 0.08, h + 0.17, zz, 0, h + 0.15 + w * 0.54, zz, 0.025, "#667078");
        line(g, 0, h + 0.15 + w * 0.54, zz, w / 2 + 0.08, h + 0.17, zz, 0.025, "#667078");
      }
      let trim = "#c3bca6";
      for (let xx of [-w / 2 + 0.035, w / 2 - 0.035]) box(g, xx, h / 2 + 0.15, d / 2 + 0.03, 0.065, h, 0.06, trim);
      for (let j = 1; j < Math.floor(h / 0.16); j++) {
        let yy = 0.19 + j * 0.16;
        box(g, 0, yy, d / 2 + 0.012, w - 0.08, 0.018, 0.025, "#27363c");
        box(g, w / 2 + 0.012, yy, 0, 0.025, 0.018, d - 0.05, "#27363c");
      }
      box(g, -w * 0.18, 0.39, d / 2 + 0.06, w * 0.27, 0.54, 0.09, "#33434a");
      box(g, -w * 0.18, 0.13, d / 2 + 0.14, w * 0.36, 0.09, 0.23, "#8f9284");
      windowPane(g, w * 0.23, 0.63, d / 2 + 0.04, w * 0.23, 0.28, lit);
      if (h > 1.04) {
        windowPane(g, -w * 0.23, h - 0.17, d / 2 + 0.04, w * 0.23, 0.3, lit);
        windowPane(g, w * 0.23, h - 0.17, d / 2 + 0.04, w * 0.23, 0.3, lit);
      }
      windowPane(g, w / 2 + 0.035, h * 0.63, 0, d * 0.25, 0.34, lit, true);
      box(g, w * 0.25, h + 0.47, -d * 0.2, 0.2, 0.65, 0.23, "#77645c");
      box(g, w * 0.25, h + 0.8, -d * 0.2, 0.28, 0.08, 0.31, "#353e43");
      return g;
    }
    function tree(p, rng, x, z, s = 1) {
      cyl(p, x, 0.36 * s, z, 0.07 * s, 0.45 * s, "#675b47", 0.05 * s, 6);
      for (let j = 0; j < 3; j++)
        cyl(p, x, (0.57 + j * 0.25) * s, z, (0.33 - j * 0.075) * s, 0.52 * s, ["#294b46", "#365a50", "#4e6a58"][j], 0.02, 7);
    }
    function dock(p, rng) {
      for (let i = 0; i < 17; i++) box(p, -2.2 + i * 0.27, 0.12, 3.72, 0.25, 0.12, 1.8, ["#8a7258", "#6b6252", "#9c8060"][i % 3]);
      for (let x of [-2.25, 2.2]) for (let z of [3.0, 4.5]) cyl(p, x, -0.17, z, 0.095, 0.85, "#534a3b", 0.09, 7);
      for (let i = 0; i < 5; i++) {
        let x = -2.2 + i * 1.1;
        cyl(p, x, 0.37, 4.55, 0.08, 0.45, "#756044", 0.07, 8);
        cyl(p, x, 0.61, 4.55, 0.13, 0.06, "#b3a382", 0.13, 8);
      }
    }
    function boat(p, x, z, rot, color) {
      let g = new On();
      g.position.set(x, -0.05, z);
      g.rotation.y = rot;
      p.add(g);
      let hull = cyl(g, 0, 0, 0, 0.48, 0.26, color, 0.52, 8);
      hull.scale.set(0.65, 1, 1.5);
      let inner = cyl(g, 0, 0.15, 0, 0.45, 0.035, "#b19a79", 0.45, 8);
      inner.scale.set(0.65, 1, 1.5);
      for (let zz of [-0.35, 0, 0.35]) box(g, 0, 0.2, zz, 0.55, 0.045, 0.12, "#695a49");
      line(g, -0.55, 0.12, -0.2, 0.55, 0.12, 0.15, 0.045, "#9f8766");
      return g;
    }
    function lantern(p, x, z, lit, i) {
      let g = new On();
      g.position.set(x, 0.25, z);
      p.add(g);
      cyl(g, 0, 0.055, 0, 0.14, 0.11, "#696d64", 0.11, 8);
      cyl(g, 0, 0.37, 0, 0.045, 0.62, "#514d40", 0.035, 8);
      cyl(g, 0, 0.68, 0, 0.11, 0.07, "#96754a", 0.1, 6);
      let glass = material(
        lit ? "#ffd68c" : "#3f6975",
        lit ? { emissive: "#ffad49", emissiveIntensity: 2.3, roughness: 0.4 } : { roughness: 0.42 },
      );
      cyl(g, 0, 0.84, 0, 0.105, 0.25, glass, 0.11, 6);
      for (let a = 0; a < 6; a++) {
        let th = (a * PI) / 3;
        cyl(g, 0.112 * Math.cos(th), 0.84, 0.112 * Math.sin(th), 0.016, 0.26, "#78613e", 0.016, 5);
      }
      cyl(g, 0, 1.01, 0, 0.15, 0.12, "#8e744c", 0.035, 6);
      cyl(g, 0, 1.095, 0, 0.026, 0.08, "#ad8b50", 0.02, 6);
      let pos = new C(x, 0.25 + 1.13, z);
      if (lit) {
        let glow = new Zs(
          new hs({ map: Nc("#ffd392"), color: "#ffba67", transparent: true, opacity: 0.65, blending: Mn, depthWrite: false }),
        );
        glow.position.set(0, 0.86, 0);
        glow.scale.set(0.85, 0.85, 1);
        g.add(glow);
        let pool = mesh(
          geo.circle,
          new ln({ map: Nc("#ffbe65"), transparent: true, opacity: 0.34, depthWrite: false, blending: Mn }),
          g,
          0,
          0.025,
          0,
        );
        pool.rotation.x = -PI / 2;
        pool.scale.setScalar(1.05);
        let refl = mesh(
          geo.circle,
          new ln({ map: Nc("#ffc169"), transparent: true, opacity: 0.16, depthWrite: false, blending: Mn }),
          p,
          x,
          -0.245,
          4.2 + (i % 3) * 0.28,
        );
        refl.rotation.x = -PI / 2;
        refl.scale.set(0.45, 1.25, 1);
      }
      return { g, pos };
    }
    function lighthouse(p, lit) {
      let x = -0.4,
        z = -2.25;
      cyl(p, x, 0.49, z, 0.66, 0.7, "#777d77", 0.48, 10);
      cyl(p, x, 1.19, z, 0.45, 1.15, "#d1c8ae", 0.36, 12);
      cyl(p, x, 1.36, z, 0.43, 0.27, "#a36b58", 0.4, 12);
      cyl(p, x, 1.94, z, 0.36, 0.42, "#d1c8ae", 0.32, 12);
      cyl(p, x, 2.18, z, 0.48, 0.16, "#465762", 0.48, 12);
      cyl(
        p,
        x,
        2.49,
        z,
        0.32,
        0.48,
        material(lit ? "#ffe0a1" : "#426375", lit ? { emissive: "#ffbc59", emissiveIntensity: 2.8 } : {}),
        0.32,
        10,
      );
      for (let j = 0; j < 10; j++) {
        let a = (j * PI) / 5;
        cyl(p, x + 0.32 * Math.cos(a), 2.49, z + 0.32 * Math.sin(a), 0.027, 0.53, "#776c58", 0.027, 6);
      }
      cyl(p, x, 2.84, z, 0.48, 0.25, "#435663", 0.06, 12);
      if (lit) {
        let o = new Zs(new hs({ map: Nc("#ffe4ad"), color: "#ffd89a", transparent: true, opacity: 0.7, blending: Mn, depthWrite: false }));
        o.position.set(x, 2.5, z);
        o.scale.set(2.4, 2.4, 1);
        p.add(o);
      }
    }
    function batchDistrict(group) {
      group.updateMatrixWorld(true);
      const inv = group.matrixWorld.clone().invert(),
        batches = new Map(),
        remove = [];
      group.traverse((o) => {
        if (!o.isMesh || !o.material || o.material.transparent || o.material.map || o.material.vertexColors || Array.isArray(o.material))
          return;
        const pos = o.geometry.attributes.position,
          normal = o.geometry.attributes.normal;
        if (!pos || !normal) return;
        let b = batches.get(o.material);
        if (!b) {
          b = { positions: [], normals: [] };
          batches.set(o.material, b);
        }
        let trf = inv.clone().multiply(o.matrixWorld),
          nm = new Ft().getNormalMatrix(trf),
          index = o.geometry.index,
          ct = index ? index.count : pos.count,
          v = new C(),
          n = new C();
        for (let k = 0; k < ct; k++) {
          let j = index ? index.getX(k) : k;
          v.set(pos.getX(j), pos.getY(j), pos.getZ(j)).applyMatrix4(trf);
          n.set(normal.getX(j), normal.getY(j), normal.getZ(j)).applyMatrix3(nm).normalize();
          b.positions.push(v.x, v.y, v.z);
          b.normals.push(n.x, n.y, n.z);
        }
        remove.push(o);
      });
      remove.forEach((o) => o.removeFromParent());
      for (let [m, b] of batches) {
        let g = new ve();
        g.setAttribute("position", new Ee(new Float32Array(b.positions), 3));
        g.setAttribute("normal", new Ee(new Float32Array(b.normals), 3));
        g.computeBoundingSphere();
        let o = mesh(g, m, group);
        o.castShadow = true;
        o.receiveShadow = true;
      }
      group.traverse((o) => {
        if (o.isMesh && !o.material.transparent) o.receiveShadow = true;
      });
    }
    function stairs(p, x, z, w, steps, dir = 1) {
      for (let j = 0; j < steps; j++) box(p, x, 0.26 + j * 0.09, z - j * 0.19 * dir, w, 0.12 + j * 0.18, 0.23, "#87928a");
    }
    function bench(p, x, z) {
      box(p, x, 0.48, z, 0.78, 0.075, 0.24, "#a8906b");
      for (let q of [-0.27, 0.27]) box(p, x + q, 0.35, z, 0.065, 0.23, 0.17, "#4d5251");
      box(p, x, 0.63, z - 0.12, 0.78, 0.18, 0.05, "#8e8069");
    }
    function awning(p, x, z, w, col) {
      for (let j = 0; j < 8; j++) {
        let q = box(p, x - w / 2 + ((j + 0.5) * w) / 8, 1.0, z + 0.18, w / 8 + 0.015, 0.045, 0.53, j % 2 ? col : "#c4b495");
        q.rotation.x = 0.23;
      }
      for (let d of [-w / 2, w / 2]) line(p, x + d, 0.97, z + 0.43, x + d, 1.12, z - 0.05, 0.028, "#6f705d");
    }
    function crane(p, x, z) {
      box(p, x, 0.43, z, 0.42, 0.35, 0.42, "#696b62");
      line(p, x, 0.42, z, x, 1.78, z, 0.085, "#675a47");
      line(p, x, 1.72, z, x + 1.02, 1.42, z, 0.07, "#8e7a5b");
      line(p, x, 0.94, z, x + 0.88, 1.48, z, 0.045, "#71644e");
      line(p, x + 0.94, 1.47, z, x + 0.94, 0.77, z, 0.015, "#333e42");
      cyl(p, x + 0.94, 0.75, z, 0.055, 0.07, "#9c8966", 0.055, 8);
    }
    function observatory(p, x, z, lit) {
      cyl(p, x, 0.58, z, 0.66, 0.72, "#8c9288", 0.66, 10);
      cyl(p, x, 1.03, z, 0.75, 0.2, "#595e69", 0.75, 12);
      let dome = mesh(new go(0.69, 18, 9, 0, 2 * PI, 0, PI / 2), material("#576f7d", { metalness: 0.25, roughness: 0.48 }), p, x, 1.14, z);
      box(
        p,
        x,
        1.2,
        z + 0.625,
        0.17,
        0.37,
        0.05,
        material(lit ? "#ffdaa0" : "#203d4a", lit ? { emissive: "#f4ab54", emissiveIntensity: 1.8 } : {}),
      );
      let arm = line(p, x - 0.1, 1.64, z, x + 0.62, 2.05, z - 0.28, 0.16, "#8b948e");
      cyl(p, x + 0.62, 2.04, z - 0.28, 0.14, 0.2, "#b0a58a", 0.14, 12);
    }
    function atelier(p, x, z, lit, colors) {
      box(p, x, 0.55, z, 1.26, 0.65, 0.95, "#6f827c");
      roof(p, x, 0.88, z, 1.4, 0.67, 1.08, "#55666b");
      for (let j = 0; j < 4; j++) {
        let col = colors[j % colors.length];
        box(
          p,
          x - 0.45 + j * 0.3,
          0.59,
          z + 0.49,
          0.24,
          0.42,
          0.045,
          material(lit ? col : "#294651", lit ? { emissive: col, emissiveIntensity: 0.85 } : {}),
        );
        box(p, x - 0.45 + j * 0.3, 0.59, z + 0.53, 0.027, 0.43, 0.027, "#766e58");
      }
      box(p, x, 0.93, z + 0.5, 1.38, 0.07, 0.12, "#a18f73");
    }
    const WALLS2 = ["#e9dcc3", "#e6c79f", "#d9a27a", "#efe6d4", "#d58c64", "#e2b984", "#f1e2c6", "#c9876a", "#dfe3dc", "#cfd8e2"];
    const ROOFS2 = ["#b5603f", "#a5523a", "#c06e45", "#9c4b35"];
    const SHUTTERS2 = ["#3f6f73", "#4d7f6b", "#2f5f7f", "#7a4e3a", "#5f7f8f"];
    function buildQuayDistrict() {
      const done = de.filter((a) => a.ch === 0).map((a) => !!getProgress().done[a.id]);
      const tiers = { ...cityOf(getProgress()).tiers };
      const q = buildQuay(done, tiers);
      const [x, z] = locations[0];
      q.group.position.set(x, 0, z);
      scene.add(q.group);
      return { g: q.group, lamps: q.lamps, done, quay: q, tiers };
    }
    function buildDistrict(idx) {
      if (idx === 0) return buildQuayDistrict();
      let rng = rand(814 + idx * 953),
        g = new On(),
        [x, z] = locations[idx];
      g.position.set(x, 0, z);
      scene.add(g);
      island(g, rng, idx);
      cobbles(g, rng);
      dock(g, rng);
      let done = de.filter((a) => a.ch === idx).map((a) => !!getProgress().done[a.id]);
      let cols = palette[idx];
      const monument = districtLandmark(idx, done.filter(Boolean).length);
      monument.position.set(0, 0.2, -0.45);
      g.add(monument);
      let plans = [
        [
          [-2.75, -0.85, 1.12, 1.15, 1.1],
          [-1.25, -1.05, 1.15, 1.35, 1.45],
          [1.25, -1.05, 1.35, 1.4, 1.34],
          [2.85, -0.7, 1.0, 1.1, 1.08],
          [-2.5, -2.25, 1.15, 1.05, 0.92],
          [2.25, -2.25, 1.1, 1.0, 1.17],
        ],
        [
          [-2.8, -0.9, 1.36, 1.4, 1.05],
          [-1.0, -1.3, 1.28, 1.3, 1.6],
          [1.2, -1.4, 1.22, 1.5, 1.1],
          [2.7, -0.6, 1.06, 1.05, 1.45],
          [-2.4, -2.45, 1.15, 1.1, 1.1],
          [2.2, -2.5, 0.98, 0.92, 1.2],
        ],
        [
          [-2.9, -0.65, 1.05, 1.0, 0.96],
          [-1.35, -1.15, 1.2, 1.15, 1.1],
          [1.15, -1.4, 1.25, 1.25, 1.52],
          [2.8, -0.78, 1.08, 1.08, 1.35],
          [-2.3, -2.5, 1.08, 1.05, 1.25],
          [2.3, -2.45, 1.1, 1.0, 1.45],
        ],
        [
          [-2.8, -0.8, 1.24, 1.1, 1.65],
          [-1.38, -0.95, 1.16, 1.2, 1.35],
          [1.15, -1.1, 1.28, 1.25, 1.7],
          [2.8, -0.8, 1.06, 1.1, 1.4],
          [-2.45, -2.5, 1.1, 1.1, 1.1],
          [2.25, -2.45, 1.08, 1.1, 1.45],
        ],
        [
          [-2.9, -0.6, 1.0, 0.98, 0.8],
          [-1.38, -1.1, 1.15, 1.08, 1.05],
          [1.5, -1.3, 1.14, 1.05, 1.3],
          [2.9, -0.65, 0.94, 0.95, 0.92],
          [-2.45, -2.45, 1.05, 1.0, 0.95],
          [2.35, -2.45, 1.0, 1.0, 1.0],
        ],
        [
          [-2.8, -0.7, 1.36, 1.15, 1.05],
          [-1.5, -1.5, 1.06, 1.05, 1.35],
          [1.2, -1.0, 1.4, 1.2, 1.0],
          [2.85, -0.6, 1.0, 1.0, 0.94],
          [-2.75, -2.2, 1.12, 1.05, 0.9],
          [2.35, -2.5, 1.08, 0.98, 1.0],
        ],
      ];
      let buildings = plans[idx];
      const kb = new KitBuilder();
      for (let j = 0; j < buildings.length; j++) {
        let b = buildings[j];
        if (idx === 5 && j === 1) continue;
        if (idx === 1 && j === 2) {
          atelier(g, b[0], b[1], done[j], ["#8ac5cc", "#b796c8", "#e4b875"]);
          continue;
        }
        if (idx === 4 && j === 2) {
          observatory(g, b[0], b[1], done[j]);
          continue;
        }
        const raised = idx === 2 && j >= 4;
        if (raised) box(g, b[0], 0.45, b[1], b[2] + 0.26, 0.42, b[3] + 0.3, "#b9a78a");
        kitHouse(kb, {
          x: b[0], y: raised ? 0.66 : 0.24, z: b[1], w: b[2] * 0.92, d: b[3] * 0.85,
          floors: Math.max(2, Math.min(4, Math.round(b[4] / 0.42))),
          wall: WALLS2[(idx * 3 + j) % WALLS2.length], roofColor: ROOFS2[(idx + j) % ROOFS2.length], shutter: SHUTTERS2[(idx + j * 2) % SHUTTERS2.length],
          roof: ["gable", "hip", "flat"][(idx + j) % 3], ry: j === 0 ? -0.08 : j === 3 ? 0.1 : 0,
          litChance: done[j] ? 0.85 : 0.15, seed: 300 + idx * 31 + j * 7, chimney: j % 2 === 0, balcony: j % 2 === 1, flowers: (idx + j) % 3 === 0,
        });
        if (idx === 3 && j < 4) awning(g, b[0], b[1] + b[3] / 2 + 0.18, b[2] * 0.85, ["#9e6153", "#588b88", "#b28e58", "#776c92"][j]);
      }
      kb.build(g);
      if (idx === 0) {
        crane(g, -2.1, 3.66);
        bench(g, 1.05, 1.7);
      }
      if (idx === 1) {
        for (let j = 0; j < 3; j++) {
          let gem = cyl(g, -0.9 + j * 0.9, 0.45, -2.6, 0.16, 0.55, ["#63b9c4", "#b890ce", "#d2b46f"][j], 0, 5);
          gem.rotation.z = (j - 1) * 0.17;
        }
      }
      if (idx === 2) {
        stairs(g, -1.9, -1.55, 1.05, 4);
        stairs(g, 2, -1.65, 0.85, 4);
        for (let x of [-2.9, 2.9]) box(g, x, 0.4, -1.9, 0.12, 0.3, 1.55, "#8d9791");
      }
      if (idx === 3) {
        bench(g, -0.7, 1.65);
        bench(g, 0.9, 1.65);
        atelier(g, 0, -2.72, done.some(Boolean), ["#c98968", "#82c3bd", "#a79bcc", "#e6c681"]);
      }
      if (idx === 4) {
        for (let j = 0; j < 5; j++) {
          let a = (j * 2 * PI) / 5;
          rock(g, Math.cos(a) * 0.8, 0.28, -2.55 + Math.sin(a) * 0.58, 0.28, 0.45, 0.27, "#8a9292", a);
        }
      }
      if (idx === 5) {
        lighthouse(g, done.every(Boolean));
        box(g, -0.4, 0.34, -2.25, 1.75, 0.18, 1.6, "#8c9187");
        crane(g, 2.06, 3.65);
      }
      for (let j = 0; j < 12; j++) {
        let a = 0.95 + j * 0.36,
          xx = Math.cos(a) * 3.65,
          zz = -Math.abs(Math.sin(a)) * 2.95;
        tree(g, rng, xx, zz, 0.62 + rng() * 0.45);
      }
      for (let j = 0; j < 8; j++) {
        let xx = -3.7 + j * 1.05;
        rock(g, xx, 0.19, -3.2, 0.18 + rng() * 0.22, 0.18 + rng() * 0.22, 0.22, "#63716d", rng() * 3);
      }
      let lamps = [];
      for (let j = 0; j < 6; j++) {
        let xx = -2.8 + (j % 3) * 2.8,
          zz = j < 3 ? 0.72 : 2.42;
        lamps.push(lantern(g, xx, zz, done[j], j));
      }
      boat(g, -3.5, 4.0, -0.35, "#96674c");
      boat(g, 3.25, 4.65, 0.25, "#5e8290");
      if (idx % 2 === 0) boat(g, 3.65, 1.85, 0.1, "#b39b75");
      for (let j = 0; j < 4; j++) {
        let xx = -3.0 + j * 0.35;
        box(g, xx, 0.32, 3.4, 0.26, 0.24, 0.28, ["#887358", "#ac8b66"][j % 2]);
      }
      batchDistrict(g);
      return { g, lamps, done };
    }
    function skyTexture() {
      const c = document.createElement("canvas");
      c.width = 4;
      c.height = 256;
      const g = c.getContext("2d"),
        grd = g.createLinearGradient(0, 0, 0, 256);
      grd.addColorStop(0, "#2b3b5c");
      grd.addColorStop(0.45, "#6a6f8e");
      grd.addColorStop(0.75, "#d99a7a");
      grd.addColorStop(1, "#f2c48e");
      g.fillStyle = grd;
      g.fillRect(0, 0, 4, 256);
      const t = new CanvasTexture(c);
      t.colorSpace = SRGBColorSpace;
      return t;
    }
    function makeScene() {
      transitions = [];
      smoke = [];
      scene = new co();
      scene.background = skyTexture();
      scene.fog = new lo("#3b4a63", 0.022);
      camera = new cs(-5, 5, 5, -5, 0.1, 110);
      geo = { box: new bi(1, 1, 1), rock: new ds(0.8, 1, 1, 7), circle: new po(1, 24) };
      mat = new Map();
      scene.add(new bo("#c9c2d6", 0.32));
      hemi = new HemisphereLight("#b4c8e8", "#7a5038", 0.7);
      scene.add(hemi);
      let moon = new tr("#ffc685", 3.2);
      moonLight = moon;
      moon.position.set(-8, 12, 5);
      moon.castShadow = true;
      moon.shadow.mapSize.set(2048, 2048);
      Object.assign(moon.shadow.camera, { left: -7.5, right: 7.5, top: 7.5, bottom: -7.5, near: 0.1, far: 40 });
      moon.shadow.camera.updateProjectionMatrix();
      moon.shadow.bias = -0.0004;
      moon.shadow.normalBias = 0.025;
      scene.add(moon);
      scene.add(moon.target);
      localLights = [];
      for (let j = 0; j < 3; j++) {
        let lamp = new So("#ffc27a", 0, 3.5, 2);
        scene.add(lamp);
        localLights.push(lamp);
      }
      let warm = new tr("#8fb0e0", 0.55);
      warm.position.set(7, 6, -3);
      scene.add(warm);
      let waterMat = new Me({
        uniforms: { time: { value: 0 } },
        vertexShader: `varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
        fragmentShader: `varying vec3 wp;uniform float time;void main(){vec2 p=wp.xz;float a=sin(p.x*5.3+p.y*2.1+time*.55)+sin(p.y*10.7-p.x*1.8-time*.8);float b=sin(p.x*13.1+p.y*7.7+time*.4);float r=pow(max(0.,(a+b*.5)/2.5),5.);vec3 deep=vec3(.04,.13,.2),shallow=vec3(.1,.3,.36);vec3 col=mix(deep,shallow,.5+.5*sin(p.y*.39+p.x*.27));float glint=pow(max(0.,sin(p.x*3.1+time*.7)*sin(p.y*4.3-time*.5)),6.);col+=vec3(1.,.7,.42)*(r*.16+glint*.09);gl_FragColor=vec4(col,1.);}`,
      });
      water = mesh(new wi(140, 160), waterMat, scene, 0, -0.26, -29);
      water.rotation.x = -PI / 2;
      world = [];
      for (let i = 0; i < 6; i++) world.push(buildDistrict(i));
      for (let i = 0; i < 5; i++) {
        let [x, z] = locations[i],
          [nx, nz] = locations[i + 1];
        let bridge = new On();
        bridge.position.set((x + nx) / 2, 0, (z + nz) / 2);
        bridge.rotation.y = Math.atan2(nx - x, nz - z);
        scene.add(bridge);
        for (let j = 0; j < 21; j++) box(bridge, 0, 0.04, -3.05 + j * 0.3, 1.15, 0.16, 0.28, ["#7a827c", "#858b82", "#6b7976"][j % 3]);
        for (let d of [-0.53, 0.53]) {
          for (let k = 0; k < 8; k++) box(bridge, d, 0.3, -2.97 + k * 0.84, 0.12, 0.48, 0.14, "#65736f");
          box(bridge, d, 0.49, 0, 0.09, 0.1, 6.3, "#82918b");
        }
        for (let k of [-2.2, 0, 2.2]) box(bridge, 0, -0.45, k, 0.85, 0.84, 0.43, "#4c6265");
        batchDistrict(bridge);
      }
    }
    function setup() {
      if (renderer) return true;
      try {
        renderer = new ao({ canvas: canvas, antialias: true, alpha: false, powerPreference: "low-power" });
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
        renderer.toneMapping = er;
        renderer.toneMappingExposure = 1.3;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = 2;
        renderer.shadowMap.autoUpdate = false;
        makeScene();
        return true;
      } catch (e) {
        console.warn("Harbour WebGL unavailable", e);
        if (renderer) renderer.dispose();
        renderer = null;
        failed = true;
        return false;
      }
    }
    function refresh() {
      if (!state || !stage) return;
      const c = active,
        levels = de.map((a, i) => ({ a, i })).filter((v) => v.a.ch === c);
      let completed = levels.filter((v) => getProgress().done[v.a.id]).length;
      renderWallet();
      stage.querySelector("#districtName").textContent = names[c];
      stage.querySelector("#districtSub").textContent = completed === levels.length ? "The district has awakened." : subtitles[c];
      stage.querySelector("#districtCount").textContent = String(c + 1).padStart(2, "0") + " / 06";
      stage.querySelector("#districtProgress").textContent =
        completed === levels.length ? "Restored · " + themes[c].title : completed + " of " + levels.length + " lanterns lit · " + themes[c].title;
      stage.querySelector("#districtFill").style.width = (completed / levels.length) * 100 + "%";
      stage.querySelector("#districtOpen").textContent = state.open[c] ? "Explore lanterns" : "District locked";
      stage.querySelector("#districtOpen").disabled = !state.open[c];
      stage.querySelector("#districtOpen").dataset.district = c;
      stage.querySelector("#districtOpen").className = state.open[c] ? "district open" : "district locked";
      stage.querySelector("#districtPrev").disabled = c === 0;
      stage.querySelector("#districtNext").disabled = c === 5;
      stage.querySelectorAll("[data-view]").forEach((b) => {
        let k = +b.dataset.view;
        b.classList.toggle("selected", k === c);
        b.classList.toggle("completed", state.lit[k] >= de.filter((a) => a.ch === k).length);
        b.classList.toggle("available", state.open[k]);
        b.setAttribute("aria-pressed", k === c ? "true" : "false");
      });
      markers.innerHTML = levels
        .map(
          ({ a, i }, j) =>
            `<button id="lamp-${c}-${j}" class="harbour-pin ${getProgress().done[a.id] ? "lit" : i < getProgress().unlocked ? "ready" : "dark"}" data-lantern="${i}" aria-label="${a.name}${i < getProgress().unlocked ? "" : " (locked)"}" title="${a.name}">${getProgress().done[a.id] ? "✓" : j + 1}</button>`,
        )
        .join("") + (c === 0 && world[0]?.quay ? buildingPins() : "");
      stage.querySelector("#districtLevels").innerHTML = levels
        .map(
          ({ a, i }, j) =>
            `<button class="mini-level ${getProgress().done[a.id] ? "lit" : i < getProgress().unlocked ? "ready" : "dark"}" data-lantern="${i}" aria-label="${a.name}${i < getProgress().unlocked ? "" : " (locked)"}">${getProgress().done[a.id] ? "✓" : String(j + 1).padStart(2, "0")}</button>`,
        )
        .join("");
    }
    function renderWallet() {
      const el = stage?.querySelector("#wallet");
      if (el) el.innerHTML = walletHTML(getProgress());
    }
    function buildingPins() {
      const city = cityOf(getProgress());
      return BUILDINGS.filter((b) => b.district === 0)
        .map((b) => {
          const t = city.tiers[b.id],
            ready = canRestore(getProgress(), b.id);
          return `<button class="harbour-pin building${ready ? " can" : ""}${t >= 4 ? " max" : ""}" data-building="${b.id}" aria-label="${b.name}, ${b.tiers[t - 1].name}${ready ? ", can be restored" : ""}" title="${b.name}"><svg viewBox="0 0 24 24"><path d="M4 20h16M6 20V10l6-5 6 5v10"/><path d="M10 20v-5h4v5"/></svg><i>${"◆".repeat(t)}${"◇".repeat(4 - t)}</i></button>`;
        })
        .join("");
    }
    function updateLighting() {
      if (!moonLight || !world[active]) return;
      let [x, z] = locations[active];
      moonLight.position.set(x - 7, 5.8, z + 6);
      moonLight.target.position.set(x, 0, z);
      moonLight.target.updateMatrixWorld();
      if (renderer) renderer.shadowMap.needsUpdate = true;
      let lits = world[active].lamps.filter((v, j) => world[active].done[j]);
      localLights.forEach((l, j) => {
        let v = lits[j];
        l.intensity = v ? 2.9 : 0;
        if (v)
          l.position
            .copy(v.pos)
            .add(world[active].g.position)
            .add(new C(0, -0.2, 0));
      });
    }
    const ZMAX = 3.4;
    // The Quay climbs a cliff, so its camera looks a little further inland.
    const homeOf = (i) => new C(locations[i][0] + (i === 0 ? 0.1 : 0), 0, locations[i][1] + (i === 0 ? -1.4 : 0));
    function choose(i, instant = false) {
      active = Math.max(0, Math.min(5, i));
      let [x, z] = locations[active];
      target.copy(homeOf(active));
      if (instant || first) {
        focus.copy(target);
        first = false;
      }
      goalAngle = 0.68;
      goalZoom = active === 0 ? 0.9 : 1;
      refresh();
      updateLighting();
    }
    function measure() {
      if (!renderer || !canvas) return;
      let w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      let aspect = w / h,
        span = Math.max(9.0, 10.7 / aspect);
      camera.left = (-span * aspect) / 2;
      camera.right = (span * aspect) / 2;
      camera.top = span / 2;
      camera.bottom = -span / 2;
      camera.updateProjectionMatrix();
    }
    function animateQuay(t, dt) {
      const q = world[0]?.quay;
      if (!q || !world[0].g.visible) return;
      const tiers = world[0].tiers,
        lively = tiers.belltower >= 3;
      q.gulls.forEach((g) => {
        const u = g.userData;
        g.visible = lively;
        if (!lively) return;
        const a = t * u.speed + u.phase;
        g.position.set(u.cx + Math.cos(a) * u.r, u.h + Math.sin(t * 1.7 + u.phase) * 0.08, u.cz + Math.sin(a) * u.r * 0.6);
        g.rotation.y = -a;
        g.rotation.z = Math.sin(t * 6 + u.phase) * 0.25;
      });
      for (const { group } of Object.values(q.buildings)) {
        const an = group.userData.anim;
        (an.glows || []).forEach((s, i) => (s.material.opacity = 0.45 + 0.2 * Math.sin(t * 2.3 + i * 1.7) + 0.08 * Math.sin(t * 7.1 + i)));
        (an.lights || []).forEach((s, i) => (s.material.opacity = 0.4 + 0.25 * Math.sin(t * 1.4 + i * 2.1)));
      }
      // chimney smoke from the glassworks
      const gw = q.buildings.glassworks.group,
        sources = gw.userData.anim.smoke || [];
      while (smoke.length < sources.length * 7) {
        const sp = new Sprite(new SpriteMaterial({ map: glowTexture(), color: "#d9d2c8", transparent: true, opacity: 0, depthWrite: false }));
        sp.userData.life = Math.random();
        world[0].g.add(sp);
        smoke.push(sp);
      }
      smoke.forEach((sp, i) => {
        const src = sources[Math.floor(i / 7)];
        if (!src) return (sp.visible = false);
        sp.visible = true;
        sp.userData.life = (sp.userData.life + dt * 0.18) % 1;
        const l = sp.userData.life,
          base = gw.position.clone().add(src);
        sp.position.set(base.x + l * 0.35 + Math.sin(l * 6 + i) * 0.05, base.y + l * 1.1, base.z - l * 0.15);
        sp.scale.setScalar(0.12 + l * 0.45);
        sp.material.opacity = Math.sin(l * Math.PI) * 0.32;
      });
      // restoration transitions
      for (const tr of [...transitions]) {
        const k = Math.min(1, (performance.now() - tr.start) / tr.dur);
        tr.step(k);
        if (k >= 1) transitions.splice(transitions.indexOf(tr), 1);
      }
    }
    /** Moves the camera close to a Quay building so its restoration can be admired. */
    function focusBuilding(id, zoomTo = 2.4) {
      const spot = BUILDING_SPOTS[id];
      if (!spot) return;
      if (active !== 0) choose(0);
      const lift = at("bsheet")?.hidden === false ? 0.9 / zoomTo : -0.5 / zoomTo; // keep the pin above the building in view
      target.set(locations[0][0] + spot.x + Math.sin(angle) * lift * 1.6, 0, locations[0][1] + spot.z + spot.y * 0.6 + Math.cos(angle) * lift * 1.6);
      goalZoom = zoomTo;
    }
    /** Swaps a Quay building to a new tier with a dust-and-light transformation. */
    function restoreBuilding(id, tier) {
      const d = world[0];
      if (!d?.quay) return;
      const entry = d.quay.buildings[id],
        old = entry.group,
        spot = BUILDING_SPOTS[id];
      const next = spot.make(tier);
      next.position.copy(old.position);
      next.rotation.copy(old.rotation);
      next.scale.set(1, 0.001, 1);
      next.visible = false;
      d.g.add(next);
      d.tiers[id] = tier;
      entry.group = next;
      focusBuilding(id, 2.1);
      const anchor = old.position.clone();
      const puffs = [];
      for (let i = 0; i < 18; i++) {
        const sp = new Sprite(new SpriteMaterial({ map: glowTexture(), color: i % 3 ? "#e8dccb" : "#ffd28a", transparent: true, opacity: 0, depthWrite: false, blending: i % 3 ? 1 : AdditiveBlending }));
        sp.userData.dir = new Vector3((Math.random() - 0.5) * 1.6, 0.4 + Math.random() * 1.2, (Math.random() - 0.5) * 1.2);
        sp.position.copy(anchor).add(new Vector3(0, 0.4, 0));
        d.g.add(sp);
        puffs.push(sp);
      }
      const burst = quayGlow(d.g, anchor.x, anchor.y + 0.6, anchor.z, 0.1, "#ffd9a0", 0);
      const dispose = (g) =>
        g.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.isSprite) o.material.dispose();
        });
      transitions.push({
        start: performance.now(),
        dur: reduced ? 300 : 2600,
        step(k) {
          const a = Math.min(1, k / 0.35); // old building shakes and sinks into dust
          if (old.parent) {
            old.position.x = anchor.x + Math.sin(k * 90) * 0.02 * (1 - a);
            old.scale.set(1, 1 - a * 0.999, 1);
            if (a >= 1) {
              old.removeFromParent();
              dispose(old);
            }
          }
          puffs.forEach((sp, i) => {
            const l = Math.min(1, k / 0.6);
            sp.position.copy(anchor).add(new Vector3(0, 0.3, 0)).addScaledVector(sp.userData.dir, l);
            sp.scale.setScalar(0.2 + l * 0.6);
            sp.material.opacity = Math.sin(l * Math.PI) * 0.6;
          });
          if (k > 0.3) {
            next.visible = true;
            const b = Math.min(1, (k - 0.3) / 0.45),
              e = 1 + Math.sin(b * Math.PI * 1.5) * 0.12 * (1 - b) - (1 - b) * (1 - b); // grows with a small overshoot
            next.scale.set(1, Math.max(0.001, e), 1);
          }
          const g = Math.max(0, Math.sin(Math.min(1, Math.max(0, (k - 0.55) / 0.45)) * Math.PI));
          burst.material.opacity = g * 0.9;
          burst.scale.setScalar(0.5 + g * 3.2);
          if (k >= 1) {
            next.scale.set(1, 1, 1);
            puffs.forEach((sp) => {
              sp.removeFromParent();
              sp.material.dispose();
            });
            burst.removeFromParent();
            burst.material.dispose();
            if (renderer) renderer.shadowMap.needsUpdate = true;
            refresh();
          }
        },
      });
      if (renderer) renderer.shadowMap.needsUpdate = true;
      refresh();
    }
    function draw(ts) {
      raf = 0;
      if (!stage || !stage.isConnected || at("shelf").hidden) return;
      raf = requestAnimationFrame(draw);
      if (!renderer || failed || document.hidden) return;
      if (ts - last < (drag || transitions.length ? 18 : 45)) return;
      let dt = Math.min(0.1, (ts - last) / 1000 || 0.04);
      last = ts;
      let f = reduced ? 1 : 1 - Math.exp(-dt * 5);
      let wasFar = focus.distanceTo(target) > 1;
      focus.lerp(target, f);
      if (wasFar && focus.distanceTo(target) <= 1) renderer.shadowMap.needsUpdate = true;
      angle += (goalAngle - angle) * f;
      zoom += (goalZoom - zoom) * f;
      let dist = 12;
      camera.position.set(focus.x + Math.sin(angle) * dist, 9.7, focus.z + Math.cos(angle) * dist);
      camera.zoom = zoom;
      camera.lookAt(focus.x, 0.12, focus.z);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      water.material.uniforms.time.value = reduced ? 0 : ts / 1000;
      world.forEach((v, i) => (v.g.visible = Math.abs(v.g.position.z - focus.z) < 20));
      animateQuay(ts / 1000, dt);
      renderer.render(scene, camera);
      let w = canvas.clientWidth,
        h = canvas.clientHeight,
        group = world[active];
      if (group) {
        [...markers.children].forEach((b, j) => {
          let p;
          if (b.dataset.building) {
            const bg = group.quay?.buildings[b.dataset.building]?.group;
            if (!bg) return;
            p = bg.localToWorld(bg.userData.anchor.clone()).project(camera);
          } else p = group.lamps[j].pos.clone().add(group.g.position).project(camera);
          b.style.left = ((p.x + 1) * w) / 2 + "px";
          b.style.top = ((1 - p.y) * h) / 2 + "px";
          if (b.dataset.building && at("bsheet")?.hidden === false) b.style.visibility = "hidden";
          else b.style.visibility = Math.abs(p.x) > 1.02 || Math.abs(p.y) > 1.02 || focus.distanceTo(target) > 1.5 ? "hidden" : "visible";
        });
      }
    }
    function mount(opts) {
      state = opts;
      stage = document.getElementById("harbourStage");
      if (!stage) return;
      let nextCanvas = stage.querySelector("#harbourCanvas");
      if (renderer && canvas) {
        nextCanvas.replaceWith(canvas);
      } else canvas = nextCanvas;
      markers = stage.querySelector("#harbourMarkers");
      if (
        renderer &&
        scene &&
        (world.some((v, i) => v.done.some((d, j) => d !== !!getProgress().done[de.filter((a) => a.ch === i)[j].id])) ||
          (world[0]?.tiers && Object.entries(cityOf(getProgress()).tiers).some(([k, t]) => world[0].tiers[k] !== t)))
      ) {
        let gg = new Set(),
          mm = new Set(),
          tt = new Set();
        scene.traverse((o) => {
          if (o.geometry) gg.add(o.geometry);
          if (o.material && !Array.isArray(o.material)) {
            mm.add(o.material);
            if (o.material.map) tt.add(o.material.map);
          }
        });
        Object.values(geo).forEach((g) => gg.add(g));
        mat.forEach((m) => mm.add(m));
        gg.forEach((g) => g.dispose());
        mm.forEach((m) => m.dispose());
        tt.forEach((t) => t.dispose());
        moonLight?.shadow?.map?.dispose();
        disposeKitCaches();
        makeScene();
      }
      failed = false;
      first = true;
      focus.set(0, 0, 0);
      target.set(0, 0, 0);
      if (resize) resize.disconnect();
      choose(opts.arrive ? opts.arrive.ch : opts.cur, true);
      if (setup()) {
        refresh();
        updateLighting();
        measure();
        resize = new ResizeObserver(measure);
        resize.observe(canvas);
        if (raf) cancelAnimationFrame(raf);
        last = 0;
        raf = requestAnimationFrame(draw);
      } else {
        stage.classList.add("no-webgl");
        stage.querySelector("#harbourFallback").hidden = false;
      }
      stage.addEventListener("click", (e) => {
        let b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.lantern != null) {
          e.stopPropagation();
          let i = +b.dataset.lantern;
          if (i < getProgress().unlocked) {
            wn();
            pr(i);
          } else {
            Vn("Light the lantern before it");
            ye(220, 0.15, 0.04);
          }
          return;
        }
        if (b.dataset.building) {
          e.stopPropagation();
          wn();
          onBuilding(b.dataset.building);
          focusBuilding(b.dataset.building);
          return;
        }
        if (b.dataset.view != null) {
          e.stopPropagation();
          choose(+b.dataset.view);
          return;
        }
        if (b.id === "districtPrev" || b.id === "districtNext") {
          e.stopPropagation();
          choose(active + (b.id === "districtPrev" ? -1 : 1));
          return;
        }
        if (b.id === "harbourZoomIn" || b.id === "harbourZoomOut") {
          e.stopPropagation();
          goalZoom = Pe(goalZoom * (b.id === "harbourZoomIn" ? 1.3 : 1 / 1.3), 0.8, ZMAX);
          if (goalZoom <= 1.05) target.copy(homeOf(active));
          return;
        }
      });
      const touches = new Map();
      let pinch = null;
      canvas.onpointerdown = (e) => {
        touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        canvas.setPointerCapture(e.pointerId);
        if (touches.size === 2) {
          const [a, b] = [...touches.values()];
          pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: goalZoom };
          drag = null;
        } else drag = { x: e.clientX, y: e.clientY, a: goalAngle, t: target.clone() };
      };
      canvas.onpointermove = (e) => {
        if (!touches.has(e.pointerId)) return;
        touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch && touches.size >= 2) {
          const [a, b] = [...touches.values()];
          goalZoom = Pe((pinch.z * Math.hypot(a.x - b.x, a.y - b.y)) / Math.max(1, pinch.d), 0.8, ZMAX);
        } else if (drag) {
          // Zoomed in: drag pans across the district. Zoomed out: drag rotates.
          if (goalZoom > 1.25) {
            const k = 0.018 / goalZoom, dx = (e.clientX - drag.x) * k, dy = (e.clientY - drag.y) * k;
            const ca = Math.cos(angle), sa = Math.sin(angle);
            target.set(drag.t.x - dx * ca - dy * sa * 1.3, 0, drag.t.z + dx * sa - dy * ca * 1.3);
            const home = homeOf(active);
            target.x = Pe(target.x, home.x - 4.5, home.x + 4.5);
            target.z = Pe(target.z, home.z - 4, home.z + 4.5);
          } else goalAngle = drag.a + (e.clientX - drag.x) * 0.009;
        }
      };
      canvas.onpointerup =
        canvas.onpointercancel =
        canvas.onlostpointercapture =
          (e) => {
            touches.delete(e.pointerId);
            if (touches.size < 2) pinch = null;
            drag = null;
          };
      canvas.onwheel = (e) => {
        e.preventDefault();
        goalZoom = Pe(goalZoom - e.deltaY * 0.001, 0.8, ZMAX);
      };
    }
    function html(opts) {
      requestAnimationFrame(() => mount(opts));
      return `<section id="harbourStage" aria-label="Interactive harbour"><div class="district-heading"><span id="districtCount"></span><h2 id="districtName"></h2><p id="districtSub"></p></div><div class="harbour-scene"><div id="wallet" class="wallet" aria-label="Your resources"></div><canvas id="harbourCanvas" aria-label="Three-dimensional harbour. Drag to rotate the view."></canvas><div id="harbourMarkers"></div><div id="harbourFallback" hidden>3D view unavailable. Choose a lantern below.</div><div class="orbit-tools"><button id="harbourZoomOut" aria-label="Zoom out">−</button><button id="harbourZoomIn" aria-label="Zoom in">+</button></div><div class="scene-hint">Drag to explore · Tap a lantern</div></div><div class="district-details"><div class="district-status"><span id="districtProgress"></span><span class="district-meter"><i id="districtFill"></i></span></div><div id="districtLevels"></div><button id="districtOpen" class="district open" data-district="0">Explore lanterns</button></div><nav class="district-nav" aria-label="Districts"><button id="districtPrev" aria-label="Previous district">‹</button><div class="district-tabs">${names.map((n, i) => `<button data-view="${i}" aria-label="${n}" title="${n}"><span>${String(i + 1).padStart(2, "0")}</span></button>`).join("")}</div><button id="districtNext" aria-label="Next district">›</button></nav><div class="future-worlds">Beyond the harbour <span>The Glass Isles · The Fjord City · The Monastery of Dawn</span></div></section>`;
    }
    return { html, choose, restoreBuilding, refresh: () => refresh(), stats: () => (renderer ? { ...renderer.info.render, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures } : null) };
  })();
}
