// Screenshot scenes (?shot=cover|rings|mail|landing): real sorties placed at
// the moments that show the whole game — chase view over the coast with a ring
// and the runway ahead, a low ring threading, a mail drop over Harbour Town,
// and a graded final approach. Same engine, same renderer, fixed seed.
import { newSortie, stepFlight, dropCrate } from './flight.js';

export function shotScene(name) {
  if (name === 'rings') {
    const s = newSortie('rings', 7);
    Object.assign(s, { x: 1180, y: 1250, alt: 505, heading: 0.42, speed: 64, bank: -0.38, pitch: 0.05, throttle: 0.72, ringIndex: 2, score: 600, time: 74, fuel: 66 });
    s.message = 'Ring 2 clean, +300'; s.messageT = 4;
    return settle(s);
  }
  if (name === 'mail') {
    const s = newSortie('mail', 7);
    Object.assign(s, { x: -1620, y: 180, alt: 300, heading: 0.1, speed: 44, bank: 0.22, pitch: -0.04, throttle: 0.48, flaps: true, score: 0, time: 96, fuel: 71 });
    dropCrate(s);
    s.crates[0].alt = 170; s.crates[0].y += 430; s.crates[0].x += 150;
    s.message = 'Crate away — Harbour Town below'; s.messageT = 4;
    return settle(s);
  }
  if (name === 'landing') {
    const s = newSortie('storm', 7);
    Object.assign(s, {
      x: 35, y: -1080, alt: 98, heading: 0.03, speed: 38, bank: 0.1, pitch: -0.09,
      throttle: 0.34, flaps: true, gear: true, ringIndex: 2, score: 600, time: 312, fuel: 21, hull: 92,
    });
    s.message = 'Final approach — two white, two red'; s.messageT = 5;
    return settle(s);
  }
  // Cover: the whole promise in one frame — coast, harbour, lighthouse, the
  // next ring dead ahead, Ember Field's lit runway beyond it, panel glowing.
  const s = newSortie('rings', 7);
  Object.assign(s, { x: -90, y: -1520, alt: 345, heading: 0.06, speed: 61, bank: -0.16, pitch: 0.03, throttle: 0.68, time: 38, fuel: 72 });
  s.message = 'Thread the gold ring, then bring her home'; s.messageT = 5;
  return settle(s);
}
function settle(s) {
  // A few real physics steps so gauges, gust and prop sit where flight puts them.
  for (let i = 0; i < 20; i++) stepFlight(s, { roll: 0, pitch: 0, throttle: 0, rudder: 0 }, 1 / 60);
  return s;
}
