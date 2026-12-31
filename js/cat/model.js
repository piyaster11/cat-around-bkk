// Yuzu, a golden British Shorthair: round face, full cheeks, chubby body, short legs, thick short tail.
// Local axes: x forward, y up, z right. Built near real size, then scaled so she reads in the city without filling the view.
import * as THREE from 'three';

export const SCALE = 4.5;
export const HIP = 0.22 * SCALE; // metres from the paws to the point the body turns about

const GOLD = new THREE.Color('#e8b45c');
const CREAM = new THREE.Color('#f8e6c0');
const HONEY = new THREE.Color('#c8883c');
const EAR = new THREE.Color('#d49a4e');
const PINK = new THREE.Color('#e8a4a6');
const NOSE = new THREE.Color('#d46b72');
const EYE = new THREE.Color('#e0a03a');
const PUPIL = new THREE.Color('#1c140e');
const WHITE = new THREE.Color('#f7f3ec');
const CAPE = new THREE.Color('#c4454e');
const CAPE2 = new THREE.Color('#f0d48a');
const PACK = new THREE.Color('#4a5564');
const JET = new THREE.Color('#8fd4ff');

const sph = (r, w = 28, h = 20) => new THREE.SphereGeometry(r, w, h);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 16);

function paint(geo, color, belly = 0.16) {
  const p = geo.attributes.position,
    n = p.count,
    c = new Float32Array(n * 3),
    gold = color,
    cream = CREAM,
    honey = HONEY;
  for (let i = 0; i < n; i++) {
    const y = p.getY(i),
      x = p.getX(i),
      under = Math.max(0, Math.min(1, 0.42 - y * 2.4)),
      back = Math.max(0, Math.min(1, 0.15 - x * 1.6 + y * 0.4)),
      lift = under * belly,
      shade = 0.9 + 0.1 * Math.max(0, Math.min(1, y * 2.4 + 0.45));
    const baseR = gold.r * (1 - back * 0.22) + honey.r * back * 0.22,
      baseG = gold.g * (1 - back * 0.22) + honey.g * back * 0.22,
      baseB = gold.b * (1 - back * 0.22) + honey.b * back * 0.22;
    c[i * 3] = (baseR * (1 - lift) + cream.r * lift) * shade;
    c[i * 3 + 1] = (baseG * (1 - lift) + cream.g * lift) * shade;
    c[i * 3 + 2] = (baseB * (1 - lift) + cream.b * lift) * shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}

function mesh(geo, color, mat, belly) {
  const m = new THREE.Mesh(paint(geo, color, belly), mat);
  m.castShadow = false;
  m.frustumCulled = false;
  return m;
}

function add(parent, geo, color, mat, x, y, z, sx = 1, sy = 1, sz = 1, belly = 0.16) {
  const m = mesh(geo, color, mat, belly);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  parent.add(m);
  return m;
}

function capeGeometry() {
  const cols = 18,
    rows = 16,
    pos = [],
    idx = [];
  for (let j = 0; j <= rows; j++) {
    const v = j / rows,
      // narrow at the clasp, billows, then a curved hem
      half = 0.06 + 0.035 * v,
      x = 0.05 - 0.52 * v,
      y = 0.09 - 0.2 * v - 0.06 * Math.sin(v * Math.PI);
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        edge = Math.abs(u - 0.5) * 2,
        z = (u - 0.5) * 2 * half,
        fold = 0.016 * Math.sin(u * Math.PI * 5) * v,
        hem = v > 0.78 ? 0.028 * Math.sin(u * Math.PI * 4) * (v - 0.78) * 4 : 0,
        lift = 0.035 * edge * edge * v;
      pos.push(x - fold, y + lift + hem, z);
    }
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i,
        b = a + cols + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.userData.base = Float32Array.from(pos);
  return geo;
}

/** Build Yuzu. mat is a vertex-coloured ShaderMaterial. */
export function makeCat(mat) {
  const root = new THREE.Group();
  root.name = 'yuzu';
  const body = new THREE.Group();
  body.position.set(0, 0.22, 0);
  root.add(body);

  // chubby round torso, cream belly, honey shading along the back
  add(body, sph(0.15, 28, 20), GOLD, mat, -0.02, -0.01, 0, 1.28, 0.94, 1.2, 0.42);
  add(body, sph(0.105, 22, 16), CREAM, mat, 0.07, -0.075, 0, 1.12, 0.7, 1.05, 0.04);
  add(body, sph(0.09, 20, 14), HONEY, mat, -0.08, 0.07, 0, 1.15, 0.55, 1.05, 0.02);
  // short neck so the head reads apart from the body
  add(body, sph(0.07, 16, 12), GOLD, mat, 0.12, 0.06, 0, 0.85, 0.7, 0.9, 0.12);

  const head = new THREE.Group();
  head.position.set(0.2, 0.16, 0);
  body.add(head);
  // big round head, full cheeks wider than the skull
  add(head, sph(0.148, 28, 20), GOLD, mat, 0.0, 0.015, 0, 1.0, 0.96, 1.08, 0.2);
  add(head, sph(0.07, 18, 14), CREAM, mat, 0.04, -0.035, 0.09, 1.05, 0.9, 1.0, 0.02);
  add(head, sph(0.07, 18, 14), CREAM, mat, 0.04, -0.035, -0.09, 1.05, 0.9, 1.0, 0.02);
  add(head, sph(0.058, 16, 12), CREAM, mat, 0.1, -0.04, 0, 1.0, 0.72, 1.2, 0.02);
  add(head, sph(0.02, 12, 8), NOSE, mat, 0.145, -0.012, 0, 0.8, 0.65, 1.15, 0);

  // small rounded ears, set wide and high enough to break the head outline
  const earL = add(head, sph(0.046, 16, 12), EAR, mat, -0.015, 0.145, 0.078, 0.7, 1.15, 0.52, 0.04);
  const earR = add(head, sph(0.046, 16, 12), EAR, mat, -0.015, 0.145, -0.078, 0.7, 1.15, 0.52, 0.04);
  earL.rotation.z = -0.2;
  earR.rotation.z = -0.2;
  earL.rotation.x = 0.35;
  earR.rotation.x = -0.35;
  add(head, sph(0.024, 12, 8), PINK, mat, -0.006, 0.142, 0.086, 0.5, 0.95, 0.38, 0);
  add(head, sph(0.024, 12, 8), PINK, mat, -0.006, 0.142, -0.086, 0.5, 0.95, 0.38, 0);

  const eyeL = add(head, sph(0.04, 16, 12), EYE, mat, 0.118, 0.034, 0.055, 0.62, 1.12, 1.05, 0);
  const eyeR = add(head, sph(0.04, 16, 12), EYE, mat, 0.118, 0.034, -0.055, 0.62, 1.12, 1.05, 0);
  add(head, sph(0.02, 12, 8), PUPIL, mat, 0.14, 0.034, 0.058, 0.42, 1.2, 0.72, 0);
  add(head, sph(0.02, 12, 8), PUPIL, mat, 0.14, 0.034, -0.058, 0.42, 1.2, 0.72, 0);
  add(head, sph(0.008, 8, 6), WHITE, mat, 0.148, 0.046, 0.068, 1, 1, 1, 0);
  add(head, sph(0.008, 8, 6), WHITE, mat, 0.148, 0.046, -0.048, 1, 1, 1, 0);

  const legs = [];
  const hip = [
    [0.1, -0.04, 0.078],
    [0.1, -0.04, -0.078],
    [-0.12, -0.04, 0.082],
    [-0.12, -0.04, -0.082],
  ];
  for (const [x, y, z] of hip) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    body.add(g);
    add(g, cap(0.038, 0.085), GOLD, mat, 0, -0.07, 0, 1, 1, 1, 0.12);
    add(g, sph(0.042, 14, 10), CREAM, mat, 0.014, -0.145, 0, 1.15, 0.62, 1.05, 0.02);
    legs.push(g);
  }

  // thick short tail. The chain curls up and out to the side so it reads from behind.
  const tail = [];
  let parent = body;
  const segs = [
    [-0.2, 0.03, 0.02, 0.054, 0.06],
    [0, 0.055, 0, 0.05, 0.055],
    [0, 0.05, 0, 0.044, 0.048],
    [0, 0.044, 0, 0.036, 0.036],
  ];
  for (const [x, y, z, r, len] of segs) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    add(g, cap(r, len), GOLD, mat, 0, len * 0.45, 0, 1, 1, 1, 0.1);
    tail.push(g);
    parent = g;
  }
  add(parent, sph(0.032, 12, 10), HONEY, mat, 0, 0.046, 0, 1, 1, 1, 0);

  const cape = new THREE.Group();
  cape.position.set(-0.01, 0.02, 0);
  cape.visible = false;
  body.add(cape);
  const capeMat = mat.clone();
  capeMat.side = THREE.DoubleSide;
  const cloth = mesh(capeGeometry(), CAPE, capeMat, 0);
  // fold shading so the cloth reads as curved, with a gold hem
  {
    const p = cloth.geometry.attributes.position,
      col = cloth.geometry.attributes.color,
      cols = 18,
      rows = 16;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i),
        row = Math.floor(i / (cols + 1)) / rows,
        fold = 0.28 + 0.08 * Math.abs(Math.sin(z * 28)),
        hem = row > 0.9 ? 0.12 : 0;
      col.setXYZ(
        i,
        (CAPE.r * (1 - hem) + CAPE2.r * hem) * fold,
        (CAPE.g * (1 - hem) + CAPE2.g * hem) * fold,
        (CAPE.b * (1 - hem) + CAPE2.b * hem) * fold,
      );
    }
  }
  cape.add(cloth);
  // gold clasp at the throat, visible above the cloth
  add(cape, sph(0.026, 12, 8), CAPE2, mat, 0.1, 0.12, 0.07, 1, 1, 1, 0);
  add(cape, sph(0.026, 12, 8), CAPE2, mat, 0.1, 0.12, -0.07, 1, 1, 1, 0);
  add(cape, sph(0.02, 10, 8), CAPE2, mat, 0.12, 0.1, 0, 1.2, 0.7, 1.4, 0);

  const pack = new THREE.Group();
  pack.visible = false;
  body.add(pack);
  add(pack, sph(0.038, 12, 10), PACK, mat, -0.12, 0.09, 0.05, 0.75, 1.05, 0.65, 0);
  add(pack, sph(0.038, 12, 10), PACK, mat, -0.12, 0.09, -0.05, 0.75, 1.05, 0.65, 0);
  const flameL = add(pack, sph(0.016, 10, 8), JET, mat, -0.17, 0.055, 0.05, 0.7, 1.5, 0.7, 0);
  const flameR = add(pack, sph(0.016, 10, 8), JET, mat, -0.17, 0.055, -0.05, 0.7, 1.5, 0.7, 0);

  root.scale.setScalar(SCALE);
  return { root, body, head, legs, tail, earL, earR, eyeL, eyeR, cape, pack, flameL, flameR, cloth };
}

const { sin } = Math;

function waveCape(cloth, t) {
  const pos = cloth.geometry.attributes.position,
    base = cloth.geometry.userData.base;
  if (!base) return;
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3],
      y = base[i * 3 + 1],
      z = base[i * 3 + 2],
      v = Math.max(0, Math.min(1, (0.05 - x) / 0.52));
    pos.setXYZ(
      i,
      x - Math.sin(t * 5.5 + v * 3.2) * 0.02 * v,
      y + Math.sin(t * 6.2 + v * 4 + z * 6) * 0.02 * v,
      z + Math.sin(t * 7 + v * 3.5) * 0.035 * v,
    );
  }
  pos.needsUpdate = true;
  cloth.geometry.computeVertexNormals();
}

/** gait: idle | walk | run | jump | fly. speed in m/s, t seconds. */
export function animate(cat, { gait = 'idle', speed = 0, t = 0, fly = false, jump = 0 } = {}) {
  const run = gait === 'run';
  const walk = gait === 'walk' || run;
  const pace = run ? 11 : 7.2;
  const swing = walk ? (run ? 0.62 : 0.42) : 0.05;
  const phase = t * pace;
  cat.body.position.y = 0.22 + (walk ? 0.012 * Math.abs(sin(phase)) : fly ? 0.014 * sin(t * 2.4) : 0.006 * sin(t * 2.1));
  cat.body.rotation.z = fly ? -0.12 : walk ? 0.035 * sin(phase) : 0.012 * sin(t * 1.4);
  cat.body.rotation.x = fly ? 0.05 * sin(t * 1.6) : 0;
  cat.head.rotation.y = fly ? 0 : 0.07 * sin(t * 0.7);
  cat.head.rotation.z = fly ? 0.06 : walk ? 0.04 * sin(phase + 0.4) : 0.025 * sin(t * 1.1);
  cat.earL.rotation.x = 0.35 + 0.06 * sin(t * 1.7);
  cat.earR.rotation.x = -0.35 - 0.05 * sin(t * 1.9 + 1);

  const blink = sin(t * 0.7) > 0.96 ? 0.12 : 1;
  cat.eyeL.scale.y = blink;
  cat.eyeR.scale.y = blink;

  for (let i = 0; i < 4; i++) {
    const front = i < 2;
    const side = i % 2 ? -1 : 1;
    const off = i % 2 ? Math.PI : 0;
    if (fly) {
      // superhero stretch: front paws reach ahead and out, hind legs trail back and out
      cat.legs[i].rotation.z = front ? 1.42 : -1.28;
      cat.legs[i].rotation.x = side * (front ? 0.55 : 0.72);
    } else if (gait === 'jump' || jump > 0.2) {
      cat.legs[i].rotation.z = front ? 0.7 : -0.45;
      cat.legs[i].rotation.x = side * 0.12;
    } else {
      cat.legs[i].rotation.z = swing * sin(phase + off + (front ? 0 : 0.45));
      cat.legs[i].rotation.x = side * 0.06;
    }
  }

  cat.tail.forEach((g, i) => {
    if (fly) {
      // thick tail streams back and a little to the side, clear of the cape
      // stream back, up, and to the side so the tail clears the rump and the cape
      g.rotation.z = -0.55 - i * 0.08;
      g.rotation.y = 0.75 + 0.08 * sin(t * 3.4 + i * 0.5);
      g.rotation.x = 0.22;
    } else {
      // curl up beside the rump so the tail is part of the outline from behind
      g.rotation.z = 0.35 + i * 0.42 + 0.04 * sin(t * 1.4 + i);
      g.rotation.y = 1.05 + (walk ? 0.12 : 0.08) * sin(t * (walk ? 2.2 : 1.5) + i * 0.55);
      g.rotation.x = 0.15;
    }
  });

  cat.cape.visible = fly;
  cat.pack.visible = fly;
  if (fly) {
    waveCape(cat.cloth, t);
    cat.cloth.rotation.z = 0.05 * sin(t * 5);
    const puff = 0.75 + 0.45 * Math.min(1, speed / 28);
    cat.flameL.scale.set(0.7 * puff, 1.3 + 0.4 * sin(t * 26), 0.7 * puff);
    cat.flameR.scale.set(0.7 * puff, 1.3 + 0.4 * sin(t * 26 + 1), 0.7 * puff);
  }
}
