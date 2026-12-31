// Draws Yuzu in the city: a vertex-coloured cat in the main scene, marked as moving so the film camera does not smear her.
import * as THREE from 'three';
import * as E from '../engine.js';
import { moving, ashore } from '../traffic/moving.js';
import { VS, FS } from '../cat/shade.js';
import { makeCat, animate, HIP, SCALE } from '../cat/model.js';

const { Matrix4: M4, Vector2: V2, Vector3: V3, Vector4: V4 } = THREE;

export const bird = {
  on: false,
  matrix: new M4(),
  radius: 2.4,
  centre: new V3(),
  shade: false,
  foot: new V4(0, 0, 0, 9),
  way: new V2(1, 0),
};

export let cat = null;
const _s = new THREE.Vector3();
let mat = null,
  clock = 0,
  pose = { gait: 'idle', speed: 0, fly: false, jump: 0 };

export function setPose(p) {
  pose = { ...pose, ...p };
}

export function mark() {}

export function show(on) {
  bird.on = on;
  if (cat) cat.root.visible = on;
}

export function tick(dt) {
  if (!cat) return;
  clock += dt;
  cat.root.visible = bird.on;
  if (!bird.on) return;
  // matrixAutoUpdate is off so the film camera can place her; scale has to be written into the matrix by hand
  cat.root.matrixAutoUpdate = false;
  cat.root.matrix.copy(bird.matrix).scale(_s.set(SCALE, SCALE, SCALE));
  cat.root.matrixWorldNeedsUpdate = true;
  cat.root.traverse((o) => {
    o.frustumCulled = false;
  });
  animate(cat, { ...pose, t: clock });
}

export function init() {
  mat = moving(
    E.mat(VS, FS, {}, { vertexColors: true, side: THREE.FrontSide }),
  );
  cat = makeCat(mat);
  cat.root.matrixAutoUpdate = false;
  cat.root.visible = false;
  ashore(cat.root);
  E.scene.add(cat.root);
  bird.radius = HIP + 2.4;
}

export { HIP };
