// Street-level roaming: walk, run, jump, slide along walls, stay on whatever is under the paws.
import { Vector3 } from 'three';
import * as solid from '../bird/solid.js';
import { EDGE } from '../place.js';
import { HIP } from './model.js';

const { sin, cos, max, min, hypot, atan2 } = Math,
  cl = (x, a, b) => max(a, min(b, x));

export const W = {
  p: new Vector3(),
  vel: new Vector3(),
  yaw: 0,
  v: 0,
  vy: 0,
  grounded: true,
  gait: 'idle',
  jump: 0,
};

const RADIUS = 0.7;
const STEP = 0.7;
const WALK = 3.6;
const RUN = 7.8;
const JUMP = 5.6;
const GRAV = 16;

const ground = (x, z) => max(0, solid.top(x, z));

function wall(x, z, feet) {
  return ground(x, z) > feet + STEP;
}

/** Blocked only by a rise ahead or under the paws, so a wall beside the street does not freeze a walk along it. */
function blocked(x, z, feet, dx = 0, dz = 0) {
  if (wall(x, z, feet)) return true;
  const len = hypot(dx, dz);
  if (len < 1e-4) return false;
  return wall(x + (dx / len) * RADIUS, z + (dz / len) * RADIUS, feet);
}

function outdoor(x, z) {
  if (ground(x, z) > 1.15) return false;
  if (wall(x, z, 0)) return false;
  // open sky above, and room for a camera a few metres back
  if (solid.free(x, 2.2, z, 0, 1, 0, 18, 0.4) < 12) return false;
  return true;
}
export function findStreet(x, z) {
  if (solid.ready && outdoor(x, z)) return [x, z];
  for (let r = 4; r <= 140; r += 4)
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI) / 10,
        nx = x + cos(a) * r,
        nz = z + sin(a) * r;
      if (outdoor(nx, nz)) return [nx, nz];
    }
  return [x, z];
}

export function start(p, yaw) {
  const [x, z] = findStreet(p.x, p.z);
  const y = ground(x, z);
  W.p.set(x, y + HIP, z);
  W.vel.set(0, 0, 0);
  W.yaw = yaw;
  W.v = 0;
  W.vy = 0;
  W.grounded = true;
  W.gait = 'idle';
  W.jump = 0;
  snapped = solid.ready;
}

export function place(x, z, yaw) {
  start({ x, z }, yaw);
}

/** hand: x strafe, y forward, flap jump, dive run, lookX camera */
let snapped = false;
function tick(dt, hand, camYaw) {
  if (solid.ready && !snapped) {
    snapped = true;
    const [x, z] = findStreet(W.p.x, W.p.z);
    W.p.x = x;
    W.p.z = z;
    W.p.y = ground(x, z) + HIP;
  }
  const feetNow = W.p.y - HIP;
  if (solid.ready && wall(W.p.x, W.p.z, feetNow) && W.grounded) {
    const [x, z] = findStreet(W.p.x, W.p.z);
    W.p.x = x;
    W.p.z = z;
    W.p.y = ground(x, z) + HIP;
    W.vel.set(0, 0, 0);
  }
  const run = hand.dive > 0.4 || hand.run;
  const wish = run ? RUN : WALK;
  let fx = hand.y,
    sx = hand.x;
  if (hand.auto && hypot(fx, sx) < 0.1) {
    fx = 1;
    sx = 0.18 * sin(W.p.x * 0.015 + W.p.z * 0.01);
  }
  const moving = hypot(fx, sx) > 0.08;
  if (moving) {
    const yaw = camYaw + atan2(sx, fx);
    let d = yaw - W.yaw;
    d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
    W.yaw += d * (1 - Math.exp(-dt * 10));
  }
  const speed = moving ? wish * min(1, hypot(fx, sx)) : 0;
  const vx = -sin(W.yaw) * speed,
    vz = -cos(W.yaw) * speed;
  W.vel.x += (vx - W.vel.x) * (1 - Math.exp(-dt * 8));
  W.vel.z += (vz - W.vel.z) * (1 - Math.exp(-dt * 8));

  if ((hand.flap > 0.5 || hand.jump) && W.grounded) {
    W.vy = JUMP;
    W.grounded = false;
    W.jump = 1;
  }
  W.jump = max(0, W.jump - dt * 1.6);

  const feet = W.p.y - HIP;
  let nx = W.p.x + W.vel.x * dt,
    nz = W.p.z + W.vel.z * dt;
  if (blocked(nx, W.p.z, feet, nx - W.p.x, 0)) {
    nx = W.p.x;
    W.vel.x = 0;
    if (hand.auto) W.yaw += 0.55;
  }
  if (blocked(nx, nz, feet, nx - W.p.x, nz - W.p.z)) {
    nz = W.p.z;
    W.vel.z = 0;
    if (hand.auto) W.yaw += 0.85;
  }
  nx = cl(nx, EDGE.west, EDGE.east);
  nz = cl(nz, EDGE.north, EDGE.south);

  W.vy -= GRAV * dt;
  let ny = W.p.y + W.vy * dt;
  const floor = ground(nx, nz) + HIP;
  if (ny <= floor + 0.02) {
    ny = floor;
    W.vy = 0;
    W.grounded = true;
  } else W.grounded = false;

  W.p.set(nx, ny, nz);
  W.v = hypot(W.vel.x, W.vel.z);
  W.gait = !W.grounded ? 'jump' : W.v > 5.2 ? 'run' : W.v > 0.35 ? 'walk' : 'idle';
}

export function step(dt, hand, camYaw) {
  // Real time, even when a frame is slow. Short steps keep a run from skipping through a wall.
  dt = min(max(dt, 0), 0.1);
  const n = max(1, Math.ceil(dt / 0.034));
  for (let i = 0; i < n; i++) tick(dt / n, hand, camYaw);
  return W;
}
