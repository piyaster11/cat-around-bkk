// Hero malls the shadow height map does not see. Outlines are east, north; the engine stores north as negative z.
// A walker who steps inside is turned back, and the camera treats the volume as solid so it does not sit in the roof.

const VOL = [
  // CentralWorld mall body
  {
    h: 36,
    p: [
      [911.5, 151.8],
      [974.5, 143.4],
      [973, 132.3],
      [982.8, 131],
      [988.4, 168.7],
      [997.9, 242.9],
      [998.6, 247.8],
      [1008.6, 325.6],
      [1009.5, 334.5],
      [935.3, 344.5],
      [929, 294.4],
      [861.8, 303.2],
      [861.4, 300],
      [850, 212.8],
      [918.3, 203.8],
    ],
  },
  // ICONSIAM hall and river front, including the stepped roof
  {
    h: 52,
    p: [
      [-2288.7, -2080.9],
      [-2204, -2075.6],
      [-2158, -2072.5],
      [-2120, -2062.5],
      [-2098, -2070.5],
      [-2085.6, -2052],
      [-2091.5, -2003],
      [-2084.5, -1965],
      [-2074.6, -1941],
      [-2087, -1922.8],
      [-2113, -1932],
      [-2142, -1954],
      [-2190, -1955],
      [-2181, -1954.8],
      [-2194.5, -1954.8],
      [-2214.1, -1871.6],
      [-2221.9, -1868.4],
      [-2307.7, -1885.3],
      [-2307.6, -1893.7],
      [-2297.1, -1996.2],
      [-2291.1, -2053.8],
    ],
  },
];

function pip(x, z, p) {
  let n = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const xi = p[i][0],
      zi = -p[i][1],
      xj = p[j][0],
      zj = -p[j][1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi || 1e-9) + xi) n = !n;
  }
  return n;
}

/** Roof height of a covered mall at this point, or 0 in the open. */
export function top(x, z) {
  let h = 0;
  for (const v of VOL) if (pip(x, z, v.p)) h = Math.max(h, v.h);
  return h;
}

/** Inside a mall, below its roof. */
export function inside(x, y, z, r = 0.6) {
  const h = top(x, z);
  return h > 0 && y < h + r && y > -2;
}
