// New Year fireworks over CentralWorld and the river in front of ICONSIAM.
// One pooled Points cloud, additive, capped so a phone stays smooth. A second, dimmer cloud is the river reflection on phones,
// where the city's own mirror is off.
import * as THREE from 'three';
import * as E from '../engine.js';
import * as sound from './sound.js';

const { sin, cos, hypot, random, max, min, floor, atan2 } = Math;
const phone = matchMedia('(pointer: coarse)').matches;
const CAP = phone ? 1400 : 2600;
const GLOW = phone ? 6 : 10;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// east, north as world z (north is negative z), launch height, burst height.
// ICONSIAM sits on the west bank, so the show is over the Chao Phraya in front of the mall.
export const SITES = [
  { id: 'cw-countdown', x: 900, z: -210, y: 48, top: 142 },
  { id: 'icon-countdown', x: -1968, z: 2008, y: 8, top: 132, river: true },
];

const PAL = [
  [1.0, 0.82, 0.38],
  [1.0, 0.28, 0.22],
  [1.0, 0.45, 0.72],
  [0.35, 0.62, 1.0],
  [0.35, 0.95, 0.48],
  [1.0, 0.95, 0.75],
];

const VS = `
uniform float uPix;
attribute float aSize;
attribute float aAlpha;
attribute vec3 aColor;
varying vec3 vC;
varying float vA;
void main() {
  vC = aColor;
  vA = aAlpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float px = aSize * (uPix / max(12.0, -mv.z));
  // a burst a kilometre away stays a bright spark, not a single lost pixel
  px = max(px, min(aSize * 0.42, 16.0));
  gl_PointSize = clamp(px, 2.0, 22.0);
  gl_Position = projectionMatrix * mv;
}`;
const FS = `
varying vec3 vC;
varying float vA;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = dot(p, p);
  if (d > 1.0 || vA < 0.02) discard;
  float core = exp(-d * 7.5);
  float halo = exp(-d * 2.2) * 0.38;
  gl_FragColor = vec4(vC * (core + halo) * 1.55, (core + halo * 0.35) * vA);
}`;

const pix = { value: 720 };

function cloud(n) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const alpha = new Float32Array(n);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({
    uniforms: { uPix: pix },
    vertexShader: VS,
    fragmentShader: FS,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
  });
  const o = new THREE.Points(g, m);
  o.frustumCulled = false;
  o.renderOrder = 3;
  return { o, g, pos, col, size, alpha, n };
}

const P = [];
const born = [];
let live = 0;
let on = true;
let sky, refl;
const wait = [0.05, 0.35];
const glow = Array.from({ length: GLOW }, () => ({ life: 0 }));
let primed = false;
let ear = null;

function spawn(x, y, z, vx, vy, vz, life, size, rgb, drag, grav, split) {
  if (live + born.length >= CAP) return null;
  const p = {};
  born.push(p);
  p.x = x;
  p.y = y;
  p.z = z;
  p.vx = vx;
  p.vy = vy;
  p.vz = vz;
  p.life = life;
  p.max = life;
  p.size = size;
  p.r = rgb[0];
  p.g = rgb[1];
  p.b = rgb[2];
  p.drag = drag;
  p.grav = grav;
  p.split = split || 0;
  p.kind = '';
  return p;
}
function flush() {
  for (const p of born) P[live++] = p;
  born.length = 0;
}

function burst(x, y, z, kind, rgb, scale, quiet) {
  const n = phone ? (kind === 'willow' ? 34 : kind === 'ring' ? 40 : 48) : kind === 'willow' ? 72 : kind === 'ring' ? 84 : 100;
  const count = calm ? Math.ceil(n * 0.55) : n;
  if (kind === 'ring') {
    const tilt = random() * 0.7;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const sp = 34 * scale;
      spawn(x, y, z, cos(a) * sp, sin(a) * sp * tilt, sin(a) * sp, 2.8, 8.6 * scale, rgb, 0.26, 5, 0);
    }
  } else if (kind === 'willow') {
    for (let i = 0; i < count; i++) {
      const a = random() * Math.PI * 2;
      const e = random() * 0.7;
      const sp = (12 + random() * 16) * scale;
      spawn(x, y, z, cos(a) * sp, 8 + e * 12, sin(a) * sp, 3.4, 7.6 * scale, rgb, 0.16, 11, 0);
    }
  } else if (kind === 'crossette') {
    const arms = phone ? 6 : 8;
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * Math.PI * 2 + random() * 0.2;
      const sp = 24 * scale;
      spawn(x, y, z, cos(a) * sp, (random() - 0.25) * 8, sin(a) * sp, 0.72, 7.4 * scale, rgb, 0.1, 3, 1);
    }
  } else {
    const chase = kind === 'chrysanthemum';
    for (let i = 0; i < count; i++) {
      const a = random() * Math.PI * 2;
      const e = Math.acos(2 * random() - 1);
      const sp = (chase ? 26 + random() * 18 : 30 + random() * 18) * scale;
      spawn(
        x,
        y,
        z,
        sin(e) * cos(a) * sp,
        cos(e) * sp,
        sin(e) * sin(a) * sp,
        chase ? 3.6 : 3.1,
        (chase ? 8.2 : 9.2) * scale,
        rgb,
        chase ? 0.26 : 0.48,
        chase ? 6 : 8,
        0,
      );
    }
  }
  const g = glow.find((q) => q.life <= 0) || glow[0];
  g.x = x;
  g.y = y;
  g.z = z;
  g.life = 0.7;
  g.rgb = rgb;
  g.scale = scale;
  // a second, lower wash so the burst lights the roofs and, at ICONSIAM, the river
  if (!quiet && ear) sound.boom?.(hypot(x - ear.x, z - ear.z), { x, z });
  const wash = glow.find((q) => q !== g && q.life <= 0);
  if (wash) {
    wash.x = x;
    wash.y = y - 28 * scale;
    wash.z = z;
    wash.life = 0.55;
    wash.rgb = rgb;
    wash.scale = scale * 1.35;
  }
}

function launch(site, bloom) {
  const rgb = PAL[floor(random() * PAL.length)];
  const kinds = ['peony', 'chrysanthemum', 'willow', 'crossette', 'ring'];
  const kind = kinds[floor(random() * kinds.length)];
  const scale = site.river ? 1.28 : 1.05;
  const top = site.top + random() * 22;
  if (bloom) {
    burst(site.x + (random() - 0.5) * 36, top, site.z + (random() - 0.5) * 36, kind, rgb, scale);
    flush();
    return;
  }
  const shell = spawn(
    site.x + (random() - 0.5) * 26,
    site.y,
    site.z + (random() - 0.5) * 26,
    (random() - 0.5) * 3,
    70 + random() * 12,
    (random() - 0.5) * 3,
    6,
    7,
    rgb,
    0.02,
    16,
    2,
  );
  if (shell) {
    shell.kind = kind;
    shell.scale = scale;
    shell.top = top;
  }
  flush();
}

export function showing() {
  return on;
}
export function set(yes) {
  on = !!yes;
  if (!on) {
    live = 0;
    born.length = 0;
    for (const g of glow) g.life = 0;
  }
  if (sky) sky.o.visible = on;
  if (refl) refl.o.visible = on && !E.Q.mirror;
  return on;
}

/** Where the camera should look so a nearby show stays in the sky, or null when the visitor is looking elsewhere. */
export function aim(p) {
  if (!on || !p) return null;
  let best = null,
    score = 0;
  for (const s of SITES) {
    const d = hypot(s.x - p.x, s.z - p.z);
    if (d > 1600) continue;
    const near = d < 70 ? d / 70 : 1;
    const k = (1 - d / 1600) * near;
    if (k > score) {
      score = k;
      best = { x: s.x, y: s.top * 0.72, z: s.z, k: min(0.7, 0.18 + k * 0.62), yaw: atan2(-(s.x - p.x), -(s.z - p.z)), d };
    }
  }
  return best;
}
/** Heading that faces the nearest countdown, for a quick-travel drop. Null when the spot is somewhere else. */
export function facing(x, z) {
  let best = null,
    near = 480;
  for (const s of SITES) {
    const d = hypot(s.x - x, s.z - z);
    if (d < near) {
      near = d;
      best = { yaw: atan2(-(s.x - x), -(s.z - z)), x: s.x, y: s.top * 0.72, z: s.z, top: s.top };
    }
  }
  return best;
}

export function init() {
  sky = cloud(CAP + GLOW);
  refl = cloud(phone ? 520 : 900);
  E.scene.add(sky.o);
  E.scene.add(refl.o);
  refl.o.material.depthTest = false;
  refl.o.renderOrder = 4;
  refl.o.visible = !E.Q.mirror;
}

function write(dst, i, x, y, z, size, rgb, alpha) {
  const k = i * 3;
  dst.pos[k] = x;
  dst.pos[k + 1] = y;
  dst.pos[k + 2] = z;
  dst.col[k] = rgb[0];
  dst.col[k + 1] = rgb[1];
  dst.col[k + 2] = rgb[2];
  dst.size[i] = size;
  dst.alpha[i] = alpha;
}

function step(dt) {
  if (on) {
    if (!primed) {
      primed = true;
      for (const s of SITES) {
        launch(s, true);
      }
    }
    for (let s = 0; s < SITES.length; s++) {
      wait[s] -= dt;
      if (wait[s] <= 0 && live < CAP * 0.72) {
        launch(SITES[s]);
        launch(SITES[s]);
        if (!phone) launch(SITES[s]);
        wait[s] = (calm ? 0.95 : phone ? 0.48 : 0.32) + random() * 0.22;
      }
    }
  }
  const n0 = live;
  let w = 0;
  for (let i = 0; i < n0; i++) {
    const p = P[i];
    p.life -= dt;
    if (p.life <= 0) continue;
    p.vy -= p.grav * dt;
    const d = Math.exp(-p.drag * dt);
    p.vx *= d;
    p.vy *= d;
    p.vz *= d;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    if (p.split === 2) {
      if (p.y >= p.top || p.vy < 10) {
        burst(p.x, p.y, p.z, p.kind, [p.r, p.g, p.b], p.scale);
        continue;
      }
      if (random() < 0.75) spawn(p.x, p.y, p.z, 0, -2, 0, 0.32, 4.2, [p.r, p.g, p.b], 0.35, 2, 0);
    } else if (p.split === 1 && p.life < p.max * 0.4) {
      burst(p.x, p.y, p.z, 'peony', [p.r, p.g, p.b], 0.48, true);
      p.split = 0;
      continue;
    } else if (p.split === 0 && p.max > 1.6 && random() < 0.28) {
      spawn(p.x, p.y, p.z, 0, -1.2, 0, 0.4, p.size * 0.42, [p.r, p.g, p.b], 0.45, 4, 0);
    }
    P[w++] = p;
  }
  live = w;
  flush();
}

export function update(dt, eye) {
  if (!sky) return;
  ear = eye;
  const buf = E.renderer.getDrawingBufferSize(new THREE.Vector2());
  pix.value = max(480, buf.y);
  let left = min(max(dt, 0), 0.1);
  if (left === 0) left = 0.001;
  while (left > 0) {
    const h = min(left, 0.034);
    step(h);
    left -= h;
  }
  let n = 0;
  for (let i = 0; i < live && n < CAP; i++, n++) {
    const p = P[i];
    const fade = min(1, p.life / (p.max * 0.42));
    write(sky, n, p.x, p.y, p.z, p.size, [p.r, p.g, p.b], fade);
  }
  for (const g of glow) {
    if (g.life <= 0 || n >= sky.n) continue;
    g.life -= min(dt, 0.1);
    const a = max(0, g.life / 0.7);
    write(sky, n++, g.x, g.y, g.z, 14 * g.scale, g.rgb, a * 0.22);
  }
  sky.g.setDrawRange(0, n);
  sky.g.attributes.position.needsUpdate = true;
  sky.g.attributes.aColor.needsUpdate = true;
  sky.g.attributes.aSize.needsUpdate = true;
  sky.g.attributes.aAlpha.needsUpdate = true;
  sky.o.visible = on;

  if (refl && !E.Q.mirror && on) {
    let r = 0;
    const water = E.WL;
    for (let i = 0; i < live && r < refl.n; i++) {
      const p = P[i];
      if (p.z < 1500 || p.y < water + 4) continue;
      const fade = min(1, p.life / (p.max * 0.42)) * 0.9;
      // phones have no river mirror, so the burst is painted onto the water under it
      write(refl, r++, p.x, water + 0.8, p.z + (p.y - water) * 0.08, p.size * 1.45, [p.r, p.g, p.b], fade);
    }
    refl.g.setDrawRange(0, r);
    refl.g.attributes.position.needsUpdate = true;
    refl.g.attributes.aColor.needsUpdate = true;
    refl.g.attributes.aSize.needsUpdate = true;
    refl.g.attributes.aAlpha.needsUpdate = true;
    refl.o.visible = r > 0;
  } else if (refl) refl.o.visible = false;
}
