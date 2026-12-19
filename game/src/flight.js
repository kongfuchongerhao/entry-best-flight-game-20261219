// Flight model and sortie rules: energy, stall, fuel, damage, rings, mail
// drops and landing grades. Pure state + step(), so tests fly it headlessly.
import { PLANE } from './config.js';
import { terrainHeight, isOnRunway, RUNWAY } from './terrain.js';
import { missionById } from './missions.js';

export const PHASE = { TITLE: 'title', FLYING: 'flying', LANDED: 'landed', CRASHED: 'crashed' };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function newSortie(missionId, seed = 7) {
  const m = missionById(missionId);
  return {
    phase: PHASE.FLYING, mission: m, seed, time: 0, score: 0, message: m.brief, messageT: 6,
    x: m.start.x, y: m.start.y, alt: m.start.alt, heading: m.start.heading,
    speed: m.start.speed, throttle: m.start.throttle, pitch: 0, bank: 0, vsi: 0,
    fuel: m.fuel, hull: 100, flaps: false, gear: true, brake: false, camera: 'chase',
    stalled: false, engineOut: false, ringIndex: 0, dropsDone: [], crates: [],
    cratesLeft: m.drops.length + 2, windPhase: seed * 1.7, gust: 0,
    landing: null, shake: 0, prop: 0,
  };
}
export function nextObjective(s) {
  const m = s.mission;
  if (s.ringIndex < m.rings.length) {
    const r = m.rings[s.ringIndex];
    return { kind: 'ring', x: r.x, y: r.y, alt: r.alt, label: `RING ${s.ringIndex + 1}/${m.rings.length}` };
  }
  const drop = m.drops.find((d) => !s.dropsDone.includes(d.id));
  if (drop) return { kind: 'drop', x: drop.x, y: drop.y, alt: 0, label: `DROP · ${drop.name.toUpperCase()}` };
  return { kind: 'land', x: RUNWAY.x, y: 0, alt: 14, label: 'LAND · EMBER FIELD RWY 36' };
}
export function objectiveDistance(s) {
  const o = nextObjective(s);
  return Math.hypot(o.x - s.x, o.y - s.y);
}
/** Grade a touchdown: sink rate, centreline, speed and gear decide the verdict. */
export function gradeLanding(sink, centreOffset, speed, gearDown) {
  if (!gearDown) return { grade: 'BELLY LANDING', points: 60, damage: 45 };
  const soft = sink > -2.2, firm = sink > -4.5;
  const centred = Math.abs(centreOffset) < 9, aligned = Math.abs(centreOffset) < 20;
  if (soft && centred && speed < 42) return { grade: 'GREASED IT', points: 600, damage: 0 };
  if (firm && aligned) return { grade: 'FIRM BUT FAIR', points: 350, damage: 8 };
  if (sink > -7) return { grade: 'HARD ARRIVAL', points: 150, damage: 32 };
  return { grade: 'CRASHED ON TOUCHDOWN', points: 0, damage: 100 };
}
export function dropCrate(s) {
  if (s.phase !== PHASE.FLYING || s.cratesLeft <= 0) return false;
  s.cratesLeft -= 1;
  s.crates.push({
    x: s.x, y: s.y, alt: s.alt,
    vx: Math.sin(s.heading) * s.speed, vy: Math.cos(s.heading) * s.speed, vz: s.vsi, landed: false,
  });
  s.message = 'Crate away!'; s.messageT = 2;
  return true;
}
function finish(s, phase, message) { s.phase = phase; s.message = message; s.messageT = 999; }

export function stepFlight(s, input, dt) {
  if (s.phase !== PHASE.FLYING) return s;
  s.time += dt; s.messageT = Math.max(0, s.messageT - dt);
  s.prop += dt * (4 + s.throttle * 46);
  // Controls answer at every speed, but a stalled wing stops listening.
  const authority = s.stalled ? 0.25 : clamp(s.speed / 45, 0.45, 1.15);
  s.bank += clamp(input.roll * 1.9 * authority * dt, -1, 1);
  if (!input.roll) s.bank *= Math.exp(-1.6 * dt);
  s.bank = clamp(s.bank, -PLANE.maxBank, PLANE.maxBank);
  s.pitch = clamp(s.pitch + input.pitch * 0.85 * authority * dt, -PLANE.maxPitch, PLANE.maxPitch);
  if (!input.pitch) s.pitch *= Math.exp(-0.9 * dt);
  if (input.throttle) s.throttle = clamp(s.throttle + input.throttle * 0.55 * dt, 0, 1);
  // Gusting crosswind: the storm sortie pushes the nose and the airframe.
  s.windPhase += dt * 0.7;
  s.gust = s.mission.wind * (0.6 + 0.4 * Math.sin(s.windPhase) + s.mission.gusts * 0.55 * Math.sin(s.windPhase * 3.1));
  s.heading = wrapAngle(s.heading + Math.sin(s.bank) * (9.81 / Math.max(18, s.speed)) * dt
    + input.rudder * 0.22 * dt + (s.mission.gusts ? Math.sin(s.windPhase * 2.3) * 0.012 * dt * 10 : 0));
  // Energy: throttle and gravity trade speed for height; drag and flaps tax both.
  const stallAt = s.flaps ? PLANE.flapStallSpeed : PLANE.stallSpeed;
  const thrust = s.engineOut ? 0 : s.throttle * 26;
  const drag = 0.0038 * s.speed * s.speed + (s.flaps ? 3.2 : 0) + (s.gear ? 1.1 : 0) + (s.brake ? 7 : 0);
  s.speed = clamp(s.speed + (thrust - drag - Math.sin(s.pitch) * 9.81) * dt, 8, PLANE.maxSpeed);
  s.stalled = s.speed < stallAt && s.pitch > -0.05;
  if (s.stalled) { s.pitch = Math.max(-0.42, s.pitch - 0.55 * dt); s.shake = 1; }
  else s.shake = Math.max(0, s.shake - dt * 2);
  const lift = s.stalled ? 0.35 : 1;
  s.vsi = Math.sin(s.pitch) * s.speed * lift - (s.stalled ? 7 : 0)
    + (s.flaps && s.speed > stallAt ? 1.2 : 0);
  s.alt += s.vsi * dt;
  s.x += (Math.sin(s.heading) * s.speed + s.gust * 0.55) * dt;
  s.y += Math.cos(s.heading) * s.speed * dt;
  // Fuel is a decision: full throttle climbs fast and empties the tank.
  if (!s.engineOut) {
    s.fuel = Math.max(0, s.fuel - PLANE.burnPerSecond * (0.25 + s.throttle) * dt);
    if (s.fuel <= 0) { s.engineOut = true; s.message = 'ENGINE OUT — glide her home!'; s.messageT = 5; }
  }
  stepCrates(s, dt);
  checkRing(s);
  checkGround(s);
  return s;
}
function stepCrates(s, dt) {
  for (const c of s.crates) {
    if (c.landed) continue;
    c.vz -= 9.81 * dt; c.vx *= Math.exp(-0.55 * dt); c.vy *= Math.exp(-0.55 * dt);
    c.x += c.vx * dt; c.y += c.vy * dt; c.alt += c.vz * dt;
    const ground = Math.max(0, terrainHeight(c.x, c.y));
    if (c.alt <= ground + 1) {
      c.alt = ground + 1; c.landed = true;
      const target = s.mission.drops.find((d) => !s.dropsDone.includes(d.id));
      if (target) {
        const dist = Math.hypot(c.x - target.x, c.y - target.y);
        if (dist <= target.r) {
          s.dropsDone.push(target.id);
          const points = Math.round(500 * (1 - dist / target.r) + 200);
          s.score += points;
          s.message = `${target.name}: crate ${Math.round(dist)} m from the mark, +${points}`;
        } else s.message = `Crate missed ${target.name} by ${Math.round(dist)} m`;
        s.messageT = 4;
      }
    }
  }
}
function checkRing(s) {
  const ring = s.mission.rings[s.ringIndex];
  if (!ring) return;
  const dist = Math.hypot(s.x - ring.x, s.y - ring.y, (s.alt - ring.alt) * 0.8);
  if (dist < ring.r) {
    s.ringIndex += 1; s.score += 300;
    s.message = s.ringIndex >= s.mission.rings.length
      ? 'All rings threaded — bring her home!' : `Ring ${s.ringIndex} clean, +300`;
    s.messageT = 3.5;
  }
}
function checkGround(s) {
  const ground = Math.max(0, terrainHeight(s.x, s.y));
  if (s.alt > ground + 2) return;
  const onRunway = isOnRunway(s.x, s.y);
  const objectivesDone = s.ringIndex >= s.mission.rings.length
    && s.dropsDone.length >= s.mission.drops.length;
  if (onRunway && Math.abs(wrapAngle(s.heading)) < 0.5 || onRunway && Math.abs(Math.abs(wrapAngle(s.heading)) - Math.PI) < 0.5) {
    const result = gradeLanding(s.vsi, s.x - RUNWAY.x, s.speed, s.gear);
    s.landing = result; s.hull = Math.max(0, s.hull - result.damage);
    s.alt = ground + 2;
    if (result.damage >= 100 || s.hull <= 0) return finish(s, PHASE.CRASHED, 'She broke up on the runway.');
    const fuelBonus = Math.round(s.fuel * 4), hullBonus = Math.round(s.hull * 3);
    s.score += result.points + (objectivesDone ? fuelBonus + hullBonus : 0);
    return finish(s, PHASE.LANDED,
      `${result.grade} · +${result.points}${objectivesDone ? ` · fuel +${fuelBonus} · hull +${hullBonus}` : ' · objectives unfinished'}`);
  }
  if (ground <= 2 && s.vsi > -3 && s.speed < 40) {
    s.hull = Math.max(0, s.hull - 25);
    return finish(s, PHASE.LANDED, 'Ditched in the harbour shallows. She floats — barely.');
  }
  s.hull = 0;
  finish(s, PHASE.CRASHED, ground <= 2 ? 'You hit the water hard.' : 'You flew into the hillside.');
}
export const knots = (ms) => Math.round(ms * 1.944);
export const feet = (m) => Math.round(m * 3.281);
export const headingDeg = (h) => Math.round(((h * 180 / Math.PI) % 360 + 360) % 360);
