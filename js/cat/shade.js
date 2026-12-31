// A soft coat for Yuzu: warm sun, sky fill, and a light rim so the round forms read.
export const VS = `
varying vec3 vP, vN, vC;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.);
  vP = wp.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vC = color;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const FS = `
precision highp float;
uniform vec3 uSun, uSunCol, uSkyCol, uGndCol, uCam;
uniform float uNight;
varying vec3 vP, vN, vC;
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(uCam - vP);
  float ndl = max(dot(n, uSun), 0.);
  float wrap = ndl * 0.74 + 0.26;
  vec3 amb = mix(uGndCol, uSkyCol, n.y * .5 + .5);
  vec3 c = vC * (uSunCol * wrap * .5 + amb * .5);
  // round the forms: undersides fall off, the lit crown stays warm
  c *= 0.9 + 0.12 * max(n.y, 0.) - 0.08 * max(-n.y, 0.);
  float rim = pow(1. - max(dot(n, v), 0.), 2.2);
  c += uSkyCol * rim * .14;
  float spec = pow(max(dot(reflect(-uSun, n), v), 0.), 28.);
  c += uSunCol * spec * .05;
  c += vC * uNight * vec3(.55, .38, .22) * .28;
  c *= 1.28;
  gl_FragColor = vec4(c, 1.);
}
`;
