// Yuzu in Bangkok: street roaming or flying with a cape and a little jetpack, third-person camera, collision.
//
//   enter({ auto, fresh, fly })  begin. auto: she walks or flies herself until somebody steers.
//   leave()                      back to the map
//   setPlay('walk'|'fly')        switch modes
//   travel(x, z, yaw)            drop her at a landmark
//   flying()                     in the air     exploring()  in play at all
import * as THREE from 'three';
import * as E from '../engine.js';
import * as solid from '../bird/solid.js';
import * as F from '../bird/flight.js';
import { hold, LEG } from '../bird/body.js';
import * as draw from '../bird/draw.js';
import * as walk from '../cat/walk.js';
import { START } from '../place.js';
import { CITY } from '../city.js';
import * as fireworks from './fireworks.js';
const { sin, cos, max, min, abs, exp, PI, hypot, atan2, asin } = Math,
  V3 = THREE.Vector3,
  cl = (x, a, b) => max(a, min(b, x)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => ((x = cl((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x)),
  wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));
export const state = F.S;
export let on = false;
export let play = 'walk';
export const exploring = () => on;
export const flying = () => on && play === 'fly';
export const walking = () => on && play === 'walk';
export const settings = { calm: false, zoom: 1 };
let ctx,
  mods = null,
  hand = { x: 0, y: 0, flap: 0, dive: 0, land: false, lookX: 0, lookY: 0, idle: 0 },
  read = null; // gives the hand its orders; see Stick in controls.js
export const onChange = []; // called with 'enter', 'leave', 'steer', 'glide', 'perch', 'away', 'nowhere'
const tell = (w) => onChange.forEach((f) => f(w));
export const input = (f) => (read = f);

// ---- the camera: just behind and above, a little late in everything, like someone flying after it ----
const cam = {
  yaw: 0,
  pit: 0,
  roll: 0,
  dist: 7.6,
  room: 1,
  fov: 52,
  orbit: 0, // where the visitor, or the film, has swung it round to
  tilt: 0,
  low: 0.17, // how far above it the camera flies, as an angle
  t: 0,
  look: new V3(),
  far: 40,
};
const v = new V3(),
  w = new V3(),
  P = new V3();
function follow(dt, snap) {
  const S = F.S,
    c = E.camera,
    k = (r) => (snap ? 1 : 1 - exp(-dt * r)),
    calm = settings.calm,
    film = S.auto && S.mode === 'air';
  cam.t += dt;
  const sat = S.stand;
  // Left to itself the camera wanders round it; it comes back behind as soon as someone steers. It begins by looking to the
  // left, at the screens of Siam Square and MBK, and has swung over to the right when the way turns back towards the towers.
  const wander = film && !calm ? 0.52 * sin(cam.t * 0.085 + 2.4) + 0.22 * sin(cam.t * 0.21) : 0,
    lift = film && !calm ? 0.07 * sin(cam.t * 0.13 + 2) : 0;
  cam.orbit += wrap(hand.lookX + wander + sat * 2.4 - cam.orbit) * k(film ? 0.7 : 2.6);
  cam.tilt += (hand.lookY + lift - cam.tilt) * k(2.4);
  cam.yaw += wrap(S.yaw - cam.yaw) * k(mix(3.1, 1, sat));
  cam.pit += (S.gam * 0.72 - cam.pit) * k(2.7);
  const speed = ss(13, 34, S.v);
  const want =
    (mix(14.5, 17.5, speed) + 1.1 * S.beat * ss(20, 40, S.v) + (film ? 0.5 + 0.8 * sin(cam.t * 0.11) : 0) - sat * 0.6) *
    settings.zoom *
    (c.aspect < 0.8 ? 1.15 : 1);
  cam.dist += (want - cam.dist) * k(1.9);
  cam.low += ((film ? 0.2 : 0.3) - sat * 0.07 - cam.low) * k(1.2);
  const yaw = cam.yaw + cam.orbit,
    // low enough behind it to have the skyline in the upper third and the cat against the city, not against the ground
    pit = cl(cam.low + cam.tilt - cam.pit * 0.9, -0.5, 1.2),
    // a little off the tail, so the flying cat, cape and tail read instead of stacking into one shape
    view = yaw + 0.46;
  // from there back to the camera; stop short of a wall
  v.set(sin(view) * cos(pit), sin(pit), cos(view) * cos(pit));
  P.copy(S.p);
  P.y += 0.75 + 0.1 * sat;
  const open = solid.free(P.x, P.y, P.z, v.x, v.y, v.z, cam.dist + 1.6, 0.4),
    fit = cl((open - 0.4) / cam.dist, 0.35, 1);
  cam.room += (fit - cam.room) * (fit < cam.room ? k(16) : k(1.6));
  c.position.copy(P).addScaledVector(v, cam.dist * cam.room);
  // look down a little so the flying cat, cape and tail read against the city
  c.position.y += 2.2;
  // a wall behind the cat: climb the camera so the street stays in view
  if (cam.room < 0.72) c.position.y = max(c.position.y, P.y + 5.5 + (0.72 - cam.room) * 10);
  // rough air shakes the hand that holds it
  if (!calm) {
    const s = (0.006 + 0.05 * S.rough + 0.03 * speed) * (1 - sat * 0.9);
    c.position.x += s * (sin(cam.t * 7.3) + sin(cam.t * 11.9 + 2)) * 0.5;
    c.position.y += s * (sin(cam.t * 8.7 + 1) + sin(cam.t * 13.1)) * 0.5;
  }
  c.position.y = max(c.position.y, 0.9);
  // look past it, further ahead the faster it goes. Aim along the flight, not the offset camera.
  const ahead = mix(5, 10, speed) * (1 - sat * 0.95);
  w.set(P.x - sin(yaw) * ahead * cos(pit), P.y, P.z - cos(yaw) * ahead * cos(pit));
  w.y += mix(1, 0.1, sat) + 0.35 * cam.pit * ahead;
  // near a countdown the camera lifts toward the bursts, unless the visitor is looking around
  const show = fireworks.aim?.(S.p);
  if (show && abs(hand.lookY) < 0.14 && abs(hand.lookX) < 0.22) {
    w.x += (show.x - w.x) * show.k * 0.72;
    w.z += (show.z - w.z) * show.k * 0.72;
    w.y += (P.y + 34 - w.y) * show.k * 0.85;
  }
  cam.look.copy(w);
  c.up.set(0, 1, 0);
  c.lookAt(w);
  cam.roll += (-S.bank * (calm ? 0 : 0.42) * (1 - min(abs(cam.orbit), 1.2) * 0.6) - cam.roll) * k(3.4);
  c.rotateZ(cam.roll);
  const fov = calm ? 52 : mix(50, 50 + 20 * ss(13, 44, S.v), 1 - sat) + (sat ? -8 * sat : 0);
  cam.fov += (fov - cam.fov) * k(1.8);
  c.fov = cam.fov * (c.aspect < 0.8 ? 1.18 : 1);
}
// What the renderer needs to know: where to put its sharpest shadows and how near the nearest thing may be
function focus(C) {
  const c = E.camera.position,
    S = F.S;
  let near = max(c.y - 1, 2);
  for (let i = 0; i < 8; i++) near = min(near, solid.free(c.x, c.y, c.z, cos((i * PI) / 4), 0, sin((i * PI) / 4), 60, 0.3) + 0.6);
  const d = cl(near * 6, 9, 420);
  if (d > cam.far * 1.7 || d < cam.far * 0.6) cam.far = d;
  E.camera.getWorldDirection(w);
  C.t.copy(c).addScaledVector(w, cl(cam.far, 30, 160));
  C.t.y = max(C.t.y, 0);
  C.d = cam.far;
  // The lens focuses on the city around, not on the tuk-tuk, which is drawn sharp anyway: closer in when the street is close, and
  // with half the blur, because everything here is meant to be looked at.
  const L = mods?.lens;
  L?.set?.({ focus: cl(near * 4, 28, 160), dof: L.current === 'clean' ? 0 : 0.5 });
}
const refocus = () => {
  const L = mods?.lens;
  L?.focusOn?.(null);
  L?.preset?.(L.current);
};

const streetYaw = () => 0.4;
function beginWalk(x, z, yaw, auto) {
  play = 'walk';
  walk.start({ x, z }, yaw);
  F.S.p.copy(walk.W.p);
  F.S.yaw = walk.W.yaw;
  F.S.v = 0;
  F.S.vel.set(0, 0, 0);
  F.S.auto = !!auto;
  F.S.mode = 'walk';
  F.S.q.setFromEuler(new THREE.Euler(0, yaw + PI / 2, 0, 'YZX'));
}
function beginFly(p, yaw, auto, fresh) {
  play = 'fly';
  F.start(p, yaw, 16, 0.04);
  F.S.auto = false;
  if (auto) F.glide(fresh);
}
export function enter({ auto = false, fresh = false, fly: wantFly = false } = {}) {
  const { C } = ctx,
    c = E.camera;
  if (!on) {
    C.stop?.();
    C.hold?.(fresh ? 0 : 1.5);
    c.getWorldDirection(w);
    const yaw = atan2(-w.x, -w.z);
    if (wantFly) {
      const lowest = max(solid.top(c.position.x, c.position.z), 0) + 26;
      P.copy(c.position).addScaledVector(w, 9);
      if (c.position.y > 620) P.set(C.t.x + sin(yaw) * 420, 240, C.t.z + cos(yaw) * 420);
      P.y = cl(P.y, lowest, 620);
      beginFly(P, yaw, auto, fresh);
    } else {
      // Rama I, just east of Siam: open street, not the mall floor the landmark point sits on
      const x = fresh ? 522 : c.position.y > 620 ? C.t.x : c.position.x,
        z = fresh ? -106 : c.position.y > 620 ? C.t.z : c.position.z;
      beginWalk(x, z, fresh ? streetYaw() : yaw, auto);
    }
    on = draw.bird.on = true;
    draw.show(true);
    C.pilot = pilot;
  } else if (wantFly && play !== 'fly') setPlay('fly');
  else if (!wantFly && play !== 'walk' && !auto) setPlay('walk');
  if (play === 'fly') {
    F.S.auto = false;
    if (auto) F.glide(fresh);
  } else F.S.auto = !!auto;
  cam.t = 0;
  cam.yaw = play === 'walk' ? walk.W.yaw : F.S.yaw;
  cam.pit = play === 'walk' ? 0.18 : F.S.gam * 0.7;
  cam.orbit = auto && fresh ? 0.3 : 0;
  cam.room = 1;
  hand.lookX = hand.lookY = 0;
  if (play === 'walk') followWalk(0, true);
  else {
    hold(F.S, F.S.p, F.S.q, 0);
    follow(0, true);
  }
  tell('enter');
}
function skyAbove(x, z) {
  let top = max(solid.top(x, z), 0);
  for (let dx = -28; dx <= 28; dx += 14) for (let dz = -28; dz <= 28; dz += 14) top = max(top, solid.top(x + dx, z + dz), 0);
  let y = max(top + 24, 54);
  for (let i = 0; i < 24 && solid.hit(x, y, z, 3.2); i++) y += 4;
  return y;
}
export function setPlay(next) {
  if (!on || next === play) return play;
  if (next === 'fly') {
    P.copy(walk.W.p);
    P.y = skyAbove(P.x, P.z);
    beginFly(P, walk.W.yaw, false, false);
    tell('fly');
  } else {
    beginWalk(F.S.p.x, F.S.p.z, F.S.yaw, false);
    tell('walk');
  }
  return play;
}
export function travel(x, z, yaw = 0.2) {
  if (!on) enter({ auto: false });
  if (play === 'fly') {
    P.set(x, skyAbove(x, z), z);
    beginFly(P, yaw, false, false);
  } else beginWalk(x, z, yaw, false);
  cam.yaw = yaw;
  tell('travel');
}
export function leave() {
  if (!on) return;
  const { C } = ctx,
    c = E.camera;
  on = draw.bird.on = false;
  draw.show(false);
  C.pilot = null;
  C.hold?.(1.3);
  c.getWorldDirection(w);
  // carry on looking the same way, from higher up and further back, clear of the roofs
  const pit = cl(-asin(cl(w.y, -1, 1)), 0.5, 1.2),
    d = cl(c.position.y * 3.4, 340, 1400),
    yaw = atan2(-w.x, -w.z);
  C.set({ x: c.position.x - sin(yaw) * d * 0.6, z: c.position.z - cos(yaw) * d * 0.6, y: 0, d, yaw, pit });
  refocus();
  tell('leave');
}
export function steer() {
  if (!on || !F.S.auto) return;
  F.S.auto = false;
  tell('steer');
}
export function glide() {
  if (!on || F.S.auto) return;
  if (play === 'walk') F.S.auto = true;
  else F.glide(false);
  tell('glide');
}
/** Come down on the nearest roof, or leave it again */
export function land() {
  if (!on) return;
  if (F.S.auto) steer();
  if (F.S.mode === 'perch') F.takeOff();
  else if (F.S.mode === 'air' && !F.land()) tell('nowhere');
}
export const current = { place: '', height: 0, kmh: 0 };
let mode = '';
function followWalk(dt, snap) {
  const c = E.camera,
    k = (r) => (snap ? 1 : 1 - exp(-dt * r)),
    S = walk.W;
  cam.t += dt;
  cam.orbit += wrap(hand.lookX - cam.orbit) * k(2.8);
  cam.tilt += (hand.lookY - cam.tilt) * k(2.6);
  cam.yaw += wrap(S.yaw - cam.yaw) * k(3.4);
  const want = (c.aspect < 0.8 ? 16.5 : 17.5) * settings.zoom;
  cam.dist += (want - cam.dist) * k(2.2);
  const yaw = cam.yaw + cam.orbit,
    pit = cl(0.26 + cam.tilt, 0.1, 0.9);
  v.set(sin(yaw) * cos(pit), sin(pit), cos(yaw) * cos(pit));
  P.copy(S.p);
  P.y += 0.2;
  const open = solid.free(P.x, P.y, P.z, v.x, v.y, v.z, cam.dist + 1.2, 0.45),
    fit = cl((open - 0.45) / cam.dist, 0.72, 1);
  cam.room += (fit - cam.room) * (fit < cam.room ? k(18) : k(1.8));
  c.position.copy(P).addScaledVector(v, cam.dist * cam.room);
  // keep the camera back even beside a wall, by lifting it rather than crowding the cat
  if (cam.room < 0.92) c.position.y = max(c.position.y, P.y + 3.2 + (0.92 - cam.room) * 8);
  c.position.y = max(c.position.y, P.y + 2.6);
  w.copy(S.p);
  w.x -= sin(S.yaw) * 5.5;
  w.z -= cos(S.yaw) * 5.5;
  w.y += 0.7;
  const show = fireworks.aim?.(S.p);
  if (show && abs(hand.lookY) < 0.14 && abs(hand.lookX) < 0.22) {
    w.x += (show.x - w.x) * show.k * 0.55;
    w.z += (show.z - w.z) * show.k * 0.55;
    w.y += (S.p.y + 28 - w.y) * show.k * 0.8;
  }
  cam.look.copy(w);
  c.up.set(0, 1, 0);
  c.lookAt(w);
  cam.roll += (0 - cam.roll) * k(4);
  cam.fov += ((c.aspect < 0.8 ? 58 : 50) - cam.fov) * k(2);
  c.fov = cam.fov;
}
function pilot(dt) {
  if (read) read(dt, hand);
  const S = F.S;
  if (play === 'walk') {
    hand.auto = S.auto;
    hand.run = hand.dive > 0.4;
    hand.jump = hand.flap > 0.5;
    walk.step(dt, hand, cam.yaw);
    S.p.copy(walk.W.p);
    S.vel.copy(walk.W.vel);
    S.yaw = walk.W.yaw;
    S.v = walk.W.v;
    S.mode = 'walk';
    S.height = walk.W.p.y - LEG;
    S.q.setFromEuler(new THREE.Euler(0, walk.W.yaw + PI / 2, 0, 'YZX'));
    hold({ ...S, gait: walk.W.gait, fly: false, jump: walk.W.jump }, S.p, S.q, dt);
    followWalk(dt);
    focus(ctx.C);
    solid.update(S.p, S.vel);
    current.height = S.height;
    current.kmh = S.v * 3.6;
    return;
  }
  if (hand.land) land();
  F.step(dt, hand);
  if (S.mode !== mode) {
    if (S.mode === 'perch') tell('perch');
    else if (mode === 'perch') tell('away');
    mode = S.mode;
  }
  hold({ ...S, wind: S.rough, fly: true, gait: S.mode === 'perch' ? 'idle' : 'fly' }, S.p, S.q, dt);
  const low = S.mode === 'perch' ? LEG : S.height;
  draw.bird.foot.set(S.p.x, S.p.y - low, S.p.z, low - LEG);
  shade(S.p);
  follow(dt);
  focus(ctx.C);
  solid.update(S.p, S.vel);
  current.height = S.height;
  current.kmh = S.v * 3.6;
}
// Whether its shadow falls anywhere near enough to be seen
function shade(p) {
  const s = E.G.uSun.value;
  draw.bird.shade = s.y > 0.06 && E.G.uSunCol.value.y > 0.25 && solid.free(p.x, p.y, p.z, -s.x, -s.y, -s.z, 78, 0.2) < 78;
}
/** A still one: f as in js/bird/body.js, p a position, yaw a heading; dist, side and up place the camera behind it */
export function poseAt(f, p, yaw, { dist = 8.5, orbit = 0, tilt = 0, fov = 50, bank = 0, pitch = 0.04 } = {}) {
  on = draw.bird.on = true;
  play = 'fly';
  F.start(p, yaw, 16, 0);
  F.S.bank = bank;
  F.step(0.0001, hand);
  F.S.p.copy(p);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-bank, yaw + PI / 2, pitch, 'YZX'));
  hold({ bank, load: 1, turn: bank, v: 20, wind: 0.2, beat: 0.4, fly: true, gait: 'fly', ...f }, p, q, 0);
  const a = 0.2 + tilt,
    c = E.camera;
  v.set(sin(yaw + orbit) * cos(a), sin(a), cos(yaw + orbit) * cos(a));
  c.up.set(0, 1, 0);
  c.position.copy(p).addScaledVector(v, dist);
  c.lookAt(
    w
      .copy(p)
      .addScaledVector(v, -5)
      .setY(p.y - v.y * 5 + 1.2),
  );
  c.rotateZ(-bank * 0.42);
  c.fov = fov;
  shade(p);
  focus(ctx.C);
}
export async function init(c) {
  ctx = c;
  settings.calm = !c.still && matchMedia('(prefers-reduced-motion: reduce)').matches;
  draw.init();
  solid.init();
  ({ mods } = await import('../mods.js'));
  if (mods.rail?.line) solid.rail(mods.rail.line);
}
export function update() {
  // the state of the air, from the weather and the hour
  const n = mods?.weather?.now ?? { rain: 0, cover: 0 },
    sun = max(E.G.uSun.value.y, 0) * (1 - E.G.uNight.value);
  F.weather.gust = 0.16 + 0.5 * n.rain + 0.1 * n.cover;
  F.weather.sun = ss(0.15, 0.7, sun) * (1 - ss(0.1, 0.6, n.rain)) * (1 - 0.6 * n.cover);
}
export { solid, F as flight };
