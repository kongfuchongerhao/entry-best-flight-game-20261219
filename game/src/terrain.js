// Procedural Ember Coast: a dusk archipelago of sea, sand, forest and snow-capped
// ridges. One height function drives both the picture and collision, so what the
// pilot sees is exactly what the airframe can hit.
const PEAKS = [
  [-2600, 5200, 780, 1500], [1800, 6800, 920, 1700], [-4200, 900, 640, 1300],
  [3600, 1800, 720, 1400], [-1500, -3200, 560, 1200], [2900, -2600, 660, 1350],
  [600, 10800, 1050, 1900], [-5200, 7600, 820, 1600], [5600, 8600, 760, 1500],
];
export const RUNWAY = { x: 0, y0: -450, y1: 450, halfWidth: 26, heading: 0 };

function ridge(x, y) {
  return Math.sin(x * 0.00042 + Math.sin(y * 0.00031) * 2.1) * 130
    + Math.cos(y * 0.00053 + Math.sin(x * 0.00027) * 1.7) * 110
    + Math.sin((x + y) * 0.0016) * 26;
}
/** Ground height in metres. Sea level is 0; the runway strip is graded flat. */
export function terrainHeight(x, y) {
  let h = ridge(x, y) - 60;
  for (const [px, py, ph, pr] of PEAKS) {
    const d2 = ((x - px) ** 2 + (y - py) ** 2) / (pr * pr);
    if (d2 < 4) h += ph * Math.exp(-d2 * 1.6);
  }
  // Carve a harbour bay west of the field so the approach crosses water.
  const bay = Math.exp(-(((x + 1900) ** 2) / 2200000 + ((y - 300) ** 2) / 5200000));
  h -= bay * 260;
  // Grade the airfield plateau and runway flat.
  const dx = Math.abs(x - RUNWAY.x), dy = Math.max(0, Math.abs(y) - 620);
  const flat = Math.max(0, 1 - Math.hypot(Math.max(0, dx - 120), dy) / 700);
  return h * (1 - flat * flat) + 14 * flat * flat;
}
export function isOnRunway(x, y) {
  return Math.abs(x - RUNWAY.x) <= RUNWAY.halfWidth && y >= RUNWAY.y0 && y <= RUNWAY.y1;
}
/** Colour band for a ground height, dusk-lit. */
export function groundColour(h, checker) {
  if (h < -14) return checker ? '#175d70' : '#14586b';
  if (h < 2) return checker ? '#2f939c' : '#2b8a94';
  if (h < 16) return checker ? '#e6c68c' : '#e0bd82';
  if (h < 120) return checker ? '#649552' : '#5d8a4c';
  if (h < 300) return checker ? '#3a6340' : '#33583a';
  if (h < 560) return checker ? '#85746a' : '#7a6a63';
  return checker ? '#f7f1e6' : '#f2ece2';
}
/** Deterministic scatter (trees, houses, lighthouse rocks) for a ground cell. */
export function cellScatter(cx, cy) {
  let n = (cx * 374761393 + cy * 668265263) >>> 0;
  n = (n ^ (n >> 13)) >>> 0; n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}
export const LIGHTHOUSE = { x: -1750, y: 2350 };
export const HARBOUR = { x: -1500, y: 250 };
