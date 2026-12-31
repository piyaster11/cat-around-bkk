// Visit Bangkok landmarks as Yuzu. A visit counts when the cat comes near; progress stays in this browser.
const KEY = 'cat-around-bkk-found';

export function load() {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
  } catch {
    return new Set();
  }
}

export function save(found) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...found]));
  } catch {
    /* private mode */
  }
}

export function near(spot, x, z, fly) {
  const reach = fly ? 140 : 78;
  return Math.hypot(spot[3] - x, -spot[4] - z) < reach;
}
