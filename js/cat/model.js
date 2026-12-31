// Yuzu, a golden British Shorthair: round face, chubby body, short legs, thick tail.
// Local axes match the old tuk-tuk: x forward, y up, z right. Built near real size, then scaled so the cat reads in the city.
import * as THREE from 'three';

export const SCALE = 8.6;
export const HIP = 0.2 * SCALE; // metres from the paws to the point the body turns about

const GOLD = new THREE.Color('#d7a24a');
const CREAM = new THREE.Color('#efd09a');
const DARK = new THREE.Color('#b07a32');
const EAR = new THREE.Color('#c4893c');
const PINK = new THREE.Color('#e0898a');
const NOSE = new THREE.Color('#c45b62');
const EYE = new THREE.Color('#d4892a');
const PUPIL = new THREE.Color('#1a120c');
const WHITE = new THREE.Color('#f4efe6');
const CAPE = new THREE.Color('#c43b4a');
const CAPE2 = new THREE.Color('#e8c15a');
const PACK = new THREE.Color('#3d4a5c');
const JET = new THREE.Color('#7ad0ff');

const sph = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);

function paint(geo, color) {
  const n = geo.attributes.position.count,
    c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    c[i * 3] = color.r;
    c[i * 3 + 1] = color.g;
    c[i * 3 + 2] = color.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}

function mesh(geo, color, mat) {
  const m = new THREE.Mesh(paint(geo, color), mat);
  m.castShadow = false;
  m.frustumCulled = false;
  return m;
}

function add(parent, geo, color, mat, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = mesh(geo, color, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  parent.add(m);
  return m;
}

/** Build Yuzu. mat is a vertex-coloured ShaderMaterial. */
export function makeCat(mat) {
  const root = new THREE.Group();
  root.name = 'yuzu';
  const body = new THREE.Group();
  body.position.set(0, 0.2, 0);
  root.add(body);

  // chubby torso, chest a little lighter, round British Shorthair head set forward
  add(body, sph(0.13, 16, 12), GOLD, mat, -0.03, 0.015, 0, 1.62, 1.16, 1.34);
  add(body, sph(0.1, 14, 10), CREAM, mat, 0.09, -0.025, 0, 1.2, 0.98, 1.08);
  add(body, sph(0.095, 12, 10), GOLD, mat, -0.16, 0.02, 0, 1.08, 1.08, 1.2);

  const head = new THREE.Group();
  head.position.set(0.22, 0.11, 0);
  body.add(head);
  add(head, sph(0.135, 16, 12), GOLD, mat, 0.01, 0.03, 0, 1.08, 1.02, 1.18);
  add(head, sph(0.072, 12, 10), CREAM, mat, 0.075, -0.035, 0, 1.08, 0.82, 1.18); // muzzle and cheeks
  add(head, sph(0.048, 10, 8), CREAM, mat, 0.055, -0.02, 0.072, 1, 0.9, 1);
  add(head, sph(0.048, 10, 8), CREAM, mat, 0.055, -0.02, -0.072, 1, 0.9, 1);
  add(head, sph(0.02, 8, 6), NOSE, mat, 0.132, -0.012, 0, 0.75, 0.65, 1.15);

  const earL = add(head, new THREE.ConeGeometry(0.052, 0.1, 8), EAR, mat, -0.015, 0.145, 0.078);
  const earR = add(head, new THREE.ConeGeometry(0.052, 0.1, 8), EAR, mat, -0.015, 0.145, -0.078);
  earL.rotation.z = -0.28;
  earR.rotation.z = -0.28;
  add(head, new THREE.ConeGeometry(0.022, 0.046, 6), PINK, mat, -0.008, 0.12, 0.074).rotation.z = -0.28;
  add(head, new THREE.ConeGeometry(0.022, 0.046, 6), PINK, mat, -0.008, 0.12, -0.074).rotation.z = -0.28;

  const eyeL = add(head, sph(0.032, 10, 8), EYE, mat, 0.1, 0.038, 0.05, 0.62, 1.05, 1);
  const eyeR = add(head, sph(0.032, 10, 8), EYE, mat, 0.1, 0.038, -0.05, 0.62, 1.05, 1);
  add(head, sph(0.012, 8, 6), PUPIL, mat, 0.122, 0.038, 0.052, 0.35, 1.15, 0.7);
  add(head, sph(0.012, 8, 6), PUPIL, mat, 0.122, 0.038, -0.052, 0.35, 1.15, 0.7);
  add(head, sph(0.007, 6, 4), WHITE, mat, 0.126, 0.05, 0.06);
  add(head, sph(0.007, 6, 4), WHITE, mat, 0.126, 0.05, -0.04);

  const legs = [];
  const hip = [
    [0.1, 0.0, 0.07],
    [0.1, 0.0, -0.07],
    [-0.12, 0.0, 0.075],
    [-0.12, 0.0, -0.075],
  ];
  for (const [x, y, z] of hip) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    body.add(g);
    add(g, cap(0.036, 0.085), GOLD, mat, 0, -0.072, 0);
    add(g, sph(0.04, 10, 8), CREAM, mat, 0.014, -0.14, 0, 1.2, 0.72, 1.08);
    legs.push(g);
  }

  const tail = [];
  let parent = body;
  const segs = [
    [-0.22, 0.05, 0, 0.042, 0.08],
    [0, 0.075, 0, 0.038, 0.075],
    [0, 0.072, 0, 0.034, 0.07],
    [0, 0.068, 0, 0.028, 0.064],
    [0, 0.058, 0, 0.022, 0.055],
  ];
  for (const [x, y, z, r, len] of segs) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    add(g, cap(r, len), GOLD, mat, 0, len * 0.45, 0);
    tail.push(g);
    parent = g;
  }
  add(parent, sph(0.024, 8, 6), DARK, mat, 0, 0.07, 0);

  const cape = new THREE.Group();
  cape.position.set(0.02, 0.1, 0);
  cape.visible = false;
  body.add(cape);
  const cloth = mesh(new THREE.BoxGeometry(0.46, 0.035, 0.34), CAPE, mat);
  cloth.position.set(-0.2, -0.02, 0);
  cloth.rotation.z = 0.35;
  cape.add(cloth);
  add(cape, sph(0.034, 8, 6), CAPE2, mat, 0.05, 0.03, 0.09);
  add(cape, sph(0.034, 8, 6), CAPE2, mat, 0.05, 0.03, -0.09);

  const pack = new THREE.Group();
  pack.visible = false;
  body.add(pack);
  add(pack, cap(0.035, 0.08), PACK, mat, -0.08, 0.1, 0.05).rotation.z = 1.2;
  add(pack, cap(0.035, 0.08), PACK, mat, -0.08, 0.1, -0.05).rotation.z = 1.2;
  const flameL = add(pack, new THREE.ConeGeometry(0.02, 0.08, 8), JET, mat, -0.16, 0.04, 0.05);
  const flameR = add(pack, new THREE.ConeGeometry(0.02, 0.08, 8), JET, mat, -0.16, 0.04, -0.05);
  flameL.rotation.z = Math.PI / 2;
  flameR.rotation.z = Math.PI / 2;

  root.scale.setScalar(SCALE);
  return { root, body, head, legs, tail, earL, earR, eyeL, eyeR, cape, pack, flameL, flameR, cloth };
}

const { sin, cos } = Math;

/** gait: idle | walk | run | jump | fly. speed in m/s, t seconds. */
export function animate(cat, { gait = 'idle', speed = 0, t = 0, fly = false, jump = 0 } = {}) {
  const run = gait === 'run';
  const walk = gait === 'walk' || run;
  const pace = run ? 11 : 7.2;
  const swing = walk ? (run ? 0.72 : 0.48) : 0.06;
  const phase = t * pace;
  cat.body.position.y = 0.2 + (walk ? 0.012 * Math.abs(sin(phase)) : 0.006 * sin(t * 2.1));
  cat.body.rotation.z = walk ? 0.04 * sin(phase) : 0.015 * sin(t * 1.4);
  cat.head.rotation.y = 0.08 * sin(t * 0.7);
  cat.head.rotation.z = walk ? 0.05 * sin(phase + 0.4) : 0.03 * sin(t * 1.1);
  cat.earL.rotation.x = 0.12 * sin(t * 1.7);
  cat.earR.rotation.x = -0.1 * sin(t * 1.9 + 1);

  const blink = (sin(t * 0.7) > 0.96 ? 0.12 : 1);
  cat.eyeL.scale.y = blink;
  cat.eyeR.scale.y = blink;

  for (let i = 0; i < 4; i++) {
    const side = i < 2 ? 1 : -1;
    const off = i % 2 ? Math.PI : 0;
    if (gait === 'jump' || jump > 0.2) cat.legs[i].rotation.z = side * 0.55;
    else if (fly) cat.legs[i].rotation.z = side * 0.85;
    else cat.legs[i].rotation.z = swing * sin(phase + off + (i < 2 ? 0 : 0.4));
    cat.legs[i].rotation.x = 0;
  }

  const sway = fly ? 0.18 : walk ? 0.28 : 0.22;
  cat.tail.forEach((g, i) => {
    g.rotation.y = sway * sin(t * (fly ? 3.2 : 1.6) + i * 0.55);
    g.rotation.z = (fly ? 0.55 : 0.35) + 0.12 * sin(t * 1.3 + i);
  });

  cat.cape.visible = fly;
  cat.pack.visible = fly;
  if (fly) {
    cat.cloth.rotation.z = 0.35 + 0.16 * sin(t * 8);
    cat.cloth.position.x = -0.2 - 0.02 * sin(t * 7);
    cat.cloth.rotation.y = 0.08 * sin(t * 5);
    const puff = 0.7 + 0.5 * Math.min(1, speed / 28);
    cat.flameL.scale.set(puff, 0.8 + 0.4 * sin(t * 28), puff);
    cat.flameR.scale.set(puff, 0.8 + 0.4 * sin(t * 28 + 1), puff);
  }
}
