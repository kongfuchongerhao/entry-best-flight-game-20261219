// Headless checks + local grade: physics invariants, exploit/dead-control
// probes, and an autopilot that flies the ring course and lands, so the
// reported score is measured from the same model the player flies.
import assert from 'node:assert';
import { newSortie, stepFlight, dropCrate, gradeLanding, nextObjective, wrapAngle, PHASE } from '../game/src/flight.js';
import { terrainHeight, isOnRunway } from '../game/src/terrain.js';
import { MISSIONS } from '../game/src/missions.js';

const idle = { roll: 0, pitch: 0, throttle: 0, rudder: 0 };
let checks = 0;
const ok = (cond, name) => { assert.ok(cond, name); checks++; console.log(`ok - ${name}`); };

// Every mission card is a real, distinct sortie.
ok(MISSIONS.length === 3 && new Set(MISSIONS.map((m) => m.id)).size === 3, 'three distinct sorties');
ok(MISSIONS[0].rings.length === 8 && MISSIONS[1].drops.length === 3 && MISSIONS[2].wind > 10,
  'ring run, mail drops and storm wind differ');

// Controls answer: bank turns the nose, throttle burns fuel, pitch trades speed.
{
  const s = newSortie('rings');
  const h0 = s.heading;
  for (let i = 0; i < 240; i++) stepFlight(s, { ...idle, roll: 1 }, 1 / 60);
  ok(Math.abs(wrapAngle(s.heading - h0)) > 0.25, 'banking turns the aircraft');
  const f0 = s.fuel;
  for (let i = 0; i < 600; i++) stepFlight(s, { ...idle, throttle: 1 }, 1 / 60);
  ok(s.fuel < f0 && s.throttle === 1, 'full throttle burns fuel');
}
// Stall: slow + nose-up drops the nose and shakes; recovery by pushing over.
{
  const s = newSortie('rings');
  Object.assign(s, { speed: 22, pitch: 0.4, throttle: 0.1, alt: 900 });
  for (let i = 0; i < 90; i++) stepFlight(s, { ...idle, pitch: 1 }, 1 / 60);
  ok(s.stalled || s.pitch < 0.1, 'slow nose-up flight stalls and drops the nose');
}
// Fuel exhaustion kills the engine but the glider still flies.
{
  const s = newSortie('storm');
  s.fuel = 0.05;
  for (let i = 0; i < 300; i++) stepFlight(s, { ...idle, throttle: 1 }, 1 / 60);
  ok(s.engineOut && s.phase === PHASE.FLYING, 'empty tank = engine out, still gliding');
}
// Crate drop: finite crates, gravity, scoring only inside the target.
{
  const s = newSortie('mail');
  Object.assign(s, { x: -1500, y: 500, alt: 220, speed: 34, heading: 0 });
  const before = s.cratesLeft;
  ok(dropCrate(s) && s.cratesLeft === before - 1, 'crate leaves the rack');
  for (let i = 0; i < 60 * 12 && !s.crates[0].landed; i++) stepFlight(s, idle, 1 / 60);
  ok(s.crates[0].landed, 'crate falls and lands');
  s.cratesLeft = 0;
  ok(!dropCrate(s), 'empty rack refuses to drop (no infinite crates)');
}
// Landing grades reward soft, centred, gear-down arrivals; punish the rest.
ok(gradeLanding(-1.2, 3, 34, true).grade === 'GREASED IT', 'soft centred landing greases');
ok(gradeLanding(-1.2, 3, 34, false).damage >= 40, 'belly landing hurts');
ok(gradeLanding(-9, 0, 50, true).damage === 100, 'sledgehammer arrival wrecks her');
ok(isOnRunway(0, 0) && !isOnRunway(200, 0) && terrainHeight(0, 0) < 30, 'runway strip is flat and bounded');
// Terrain collision is real: fly into a peak and the sortie ends.
{
  const s = newSortie('rings');
  Object.assign(s, { x: 1800, y: 6400, alt: 500, heading: 0, speed: 60 });
  for (let i = 0; i < 60 * 20 && s.phase === PHASE.FLYING; i++) stepFlight(s, idle, 1 / 60);
  ok(s.phase === PHASE.CRASHED, 'flying into the mountain crashes');
}
// Determinism: same seed, same inputs, same sky.
{
  const run = () => {
    const s = newSortie('storm', 7);
    for (let i = 0; i < 1800; i++) stepFlight(s, { ...idle, roll: Math.sin(i / 90) }, 1 / 60);
    return [s.x, s.y, s.alt, s.score].map((v) => v.toFixed(3)).join(',');
  };
  ok(run() === run(), 'same seed replays identically');
}
// Local grade: an autopilot flies the ring course, then lands at Ember Field.
function autopilotGrade() {
  const s = newSortie('rings', 7);
  const dt = 1 / 30;
  for (let t = 0; t < 30 * 720 && s.phase === PHASE.FLYING; t++) {
    const o = nextObjective(s);
    const landing = o.kind === 'land';
    // Downwind gate south of the field, then a straight final up runway 36.
    const onFinal = landing && s.y < 600 && Math.abs(s.x) < 420 && Math.abs(wrapAngle(s.heading)) < 0.65 && s.alt < 340;
    const targetX = landing ? (onFinal ? 0 : 0) : o.x;
    const targetY = landing ? (onFinal ? 250 : -2400) : o.y;
    const desired = onFinal
      ? Math.max(-0.55, Math.min(0.55, -s.x * 0.0045))
      : Math.atan2(targetX - s.x, targetY - s.y);
    const err = wrapAngle(desired - s.heading);
    const roll = Math.max(-1, Math.min(1, err * 2.4 - s.bank * 0.9));
    const targetAlt = landing
      ? (onFinal ? Math.max(14.5, 14.5 + Math.max(0, -s.y) * 0.07) : 320)
      : o.alt;
    const pitch = Math.max(-1, Math.min(1, (targetAlt - s.alt) * 0.02 - s.vsi * 0.07));
    const targetSpeed = onFinal ? 35 : landing ? 48 : 60;
    const throttle = s.speed < targetSpeed - 2 ? 1 : s.speed > targetSpeed + 3 ? -1 : 0;
    if (landing) { s.flaps = onFinal; s.gear = true; s.brake = onFinal && s.speed > 40; }
    stepFlight(s, { roll, pitch, throttle, rudder: 0 }, dt);
  }
  return s;
}
const graded = autopilotGrade();
console.log(`grade-local: phase=${graded.phase} rings=${graded.ringIndex}/8 score=${graded.score} ` +
  `time=${graded.time.toFixed(0)}s fuel=${graded.fuel.toFixed(0)}% hull=${graded.hull}% ` +
  `landing=${graded.landing?.grade ?? 'none'}`);
ok(graded.ringIndex === 8, 'autopilot threads all 8 rings');
ok(graded.phase === PHASE.LANDED, 'autopilot lands back at Ember Field');
console.log(`ALL PASS (${checks} checks)`);
