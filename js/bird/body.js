// From how Yuzu is moving to where she stands and how she is posed.
import * as THREE from 'three';
import { bird, setPose, tick } from './draw.js';
import { HIP } from '../cat/model.js';

const { sin, max, min, exp } = Math,
  V3 = THREE.Vector3;
export const LEG = HIP; // height of the point she turns about above the paws, metres

const M = new THREE.Matrix4(),
  X = new V3(),
  Y = new V3(),
  Z = new V3(),
  tmp = new V3();
let clock = 0;

/**
 * f: flight or walk state. at: the point she turns about; q: orientation (x forward, y up, z right)
 * gait, fly, jump come from the play mode.
 */
export function hold(f, at, q, dt) {
  clock += dt;
  const fly = !!f.fly;
  const gait = f.gait || (fly ? 'fly' : 'idle');
  setPose({
    gait,
    speed: f.v ?? 0,
    fly,
    jump: f.jump ?? 0,
  });
  M.makeRotationFromQuaternion(q);
  M.extractBasis(X, Y, Z);
  const bob = fly ? 0.04 * sin(clock * 2.2) : 0;
  tmp.copy(at).addScaledVector(Y, -LEG);
  tmp.y += bob;
  M.setPosition(tmp);
  bird.matrix.copy(M);
  bird.radius = 3.6;
  bird.centre.copy(at);
  bird.way.set(X.x, X.z).normalize();
  tick(dt);
  return f;
}
