// A small coat for Yuzu. Kept slim on purpose: the city's COMMON lighting is far too heavy for a character shader.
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
  vec3 amb = mix(uGndCol, uSkyCol, n.y * .5 + .5);
  vec3 c = vC * (uSunCol * ndl * .22 + amb * .55);
  float spec = pow(max(dot(reflect(-uSun, n), v), 0.), 24.);
  c += uSunCol * spec * .04;
  c += vC * uNight * vec3(.55, .38, .22) * .35;
  c *= 1.15;
  gl_FragColor = vec4(c, 1.);
}
`;
