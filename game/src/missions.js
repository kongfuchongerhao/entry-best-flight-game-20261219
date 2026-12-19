// Three sorties with different goals, so a run is a decision, not a demo:
// thread the rings against the clock, drop mail on accuracy, or bring her home
// through a gusting crosswind on a tight fuel gauge.
export const MISSIONS = [
  {
    id: 'rings', name: '1 · Dawn Ring Run', short: 'RING RUN',
    brief: 'Thread all 8 harbour rings in order, then land back at Ember Field.',
    start: { x: 0, y: -2600, alt: 420, heading: 0, speed: 58, throttle: 0.66 },
    fuel: 78, wind: 2, gusts: 0,
    rings: [
      [0, -900, 380], [700, 500, 460], [1500, 1900, 540], [900, 3300, 620],
      [-500, 4400, 700], [-1700, 3400, 560], [-2100, 1800, 430], [-1100, 500, 330],
    ].map(([x, y, alt], i) => ({ x, y, alt, r: 95 - i * 4, id: i })),
    drops: [],
  },
  {
    id: 'mail', name: '2 · Mail for the Isles', short: 'MAIL DROP',
    brief: 'Drop a crate (Space) into each lit target ring. Low and slow scores; then land.',
    start: { x: 0, y: -2400, alt: 480, heading: 0, speed: 56, throttle: 0.64 },
    fuel: 84, wind: 3, gusts: 0.4,
    rings: [],
    drops: [
      [-1500, 900, 'Harbour Town'], [2100, 2600, 'Pinewatch'], [-2600, 4800, 'Gull Rock'],
    ].map(([x, y, name], i) => ({ x, y, name, r: 210, id: i })),
  },
  {
    id: 'storm', name: '3 · Storm Return', short: 'STORM RETURN',
    brief: 'A squall is crossing the coast. Ride the gusts home and put her on the runway.',
    start: { x: 2600, y: 5200, alt: 760, heading: Math.PI * 1.22, speed: 62, throttle: 0.7 },
    fuel: 46, wind: 13, gusts: 1,
    rings: [[900, 3200, 640], [-200, 1500, 480]].map(([x, y, alt], i) => ({ x, y, alt, r: 110, id: i })),
    drops: [],
  },
];
export function missionById(id) { return MISSIONS.find((m) => m.id === id) || MISSIONS[0]; }
