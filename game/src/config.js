// Ember Coast Courier — shared constants: airframe limits, palette, view geometry.
export const VIEW = { width: 1280, height: 720, horizon: 318 };
export const PLANE = {
  stallSpeed: 26,        // m/s, clean wing
  flapStallSpeed: 21,    // m/s, flaps down
  maxSpeed: 92,
  cruiseThrottle: 0.62,
  maxBank: 1.05,         // radians
  maxPitch: 0.52,
  fuelCapacity: 100,     // percent units, shown on the gauge
  burnPerSecond: 0.16,   // at full throttle; a sortie is minutes, not seconds
};
export const PALETTE = {
  skyTop: '#1b2450', skyMid: '#5a4a7d', skyGlow: '#e8834f', sun: '#ffd9a0',
  seaDeep: '#14586b', seaShallow: '#2b8a94', foam: '#cfe8dd',
  sand: '#e0bd82', grass: '#5d8a4c', forest: '#33583a', rock: '#7a6a63', snow: '#f2ece2',
  brass: '#e8b34b', cream: '#f6ead2', ink: '#14182b', panel: '#23202e',
  ringNext: '#ffc94d', ringAhead: '#3fd8c7', danger: '#ff5a4e', ok: '#7ee787',
};
export const KEYS_HELP = [
  ['A / D or ← →', 'bank and turn'], ['↑ / ↓', 'pitch (pull / push)'],
  ['W / S', 'throttle up / down'], ['F', 'flaps'], ['G', 'gear'],
  ['Space', 'drop mail crate'], ['C', 'chase / cockpit camera'],
  ['B', 'air brake'], ['P', 'pause'], ['R', 'restart sortie'],
];
