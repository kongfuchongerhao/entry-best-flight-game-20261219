// Ember Coast Courier — main loop, title/mission select, pause and debrief.
// A dusk mail plane over a procedural archipelago: rings, crate drops and a
// storm landing, flown on throttle discipline, fuel and hull.
import { VIEW, PALETTE, KEYS_HELP } from './config.js';
import { MISSIONS } from './missions.js';
import { newSortie, stepFlight, dropCrate, PHASE } from './flight.js';
import { makeProjector, drawSky, drawTerrain, drawRunway, drawObjectives, objectiveScreenPoint } from './scene.js';
import { drawAircraft } from './aircraft.js';
import { drawHud } from './hud.js';
import { createInput } from './input.js';
import { shotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width; canvas.height = VIEW.height;
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let state = shot ? shotScene(shot) : null;
let paused = false;
const buttons = [];

function startMission(id) { state = newSortie(id, 7); paused = false; }
const input = createInput(canvas, (action, event) => {
  if (shot) return;
  if (action === 'pointer') {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * VIEW.width / rect.width;
    const y = (event.clientY - rect.top) * VIEW.height / rect.height;
    const hit = buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (hit) hit.run();
    return;
  }
  if (!state || state.phase !== PHASE.FLYING) {
    if (action === 'mission1') startMission('rings');
    if (action === 'mission2') startMission('mail');
    if (action === 'mission3') startMission('storm');
    if (action === 'confirm' || action === 'restart') startMission(state?.mission.id || 'rings');
    return;
  }
  if (action === 'flaps') { state.flaps = !state.flaps; note(state.flaps ? 'Flaps down — slower, draggier' : 'Flaps up'); }
  if (action === 'gear') { state.gear = !state.gear; note(state.gear ? 'Gear down' : 'Gear up — mind the belly'); }
  if (action === 'brake') { state.brake = !state.brake; note(state.brake ? 'Air brake out' : 'Air brake in'); }
  if (action === 'camera') { state.camera = state.camera === 'chase' ? 'cockpit' : 'chase'; note(`${state.camera} camera`); }
  if (action === 'drop') dropCrate(state);
  if (action === 'pause') paused = !paused;
  if (action === 'restart') startMission(state.mission.id);
});
function note(text) { state.message = text; state.messageT = 2.5; }

function drawWorld(s) {
  const project = makeProjector(s);
  ctx.save();
  ctx.translate(VIEW.width / 2, VIEW.height / 2);
  ctx.rotate(-s.bank * 0.5);
  ctx.translate(-VIEW.width / 2, -VIEW.height / 2);
  ctx.scale(1.12, 1.12); ctx.translate(-VIEW.width * 0.054, -VIEW.height * 0.054);
  drawSky(ctx, s);
  drawTerrain(ctx, s, project);
  drawRunway(ctx, s, project);
  drawObjectives(ctx, s, project);
  ctx.restore();
  drawAircraft(ctx, s);
  drawHud(ctx, s, objectiveScreenPoint(s, project));
  if (s.stalled) banner('STALL — nose down, throttle up', PALETTE.danger);
  if (paused) banner('PAUSED — P to resume', PALETTE.cream);
}
function banner(text, colour) {
  ctx.font = '800 30px Georgia, serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 44;
  ctx.fillStyle = 'rgba(20,24,43,0.82)';
  ctx.beginPath(); ctx.roundRect(VIEW.width / 2 - w / 2, 150, w, 52, 10); ctx.fill();
  ctx.fillStyle = colour; ctx.fillText(text, VIEW.width / 2, 186);
}
function drawTitle() {
  const preview = shotScene('cover');
  drawWorld(preview);
  ctx.fillStyle = 'rgba(16,18,36,0.58)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.brass; ctx.font = '800 64px Georgia, serif';
  ctx.fillText('EMBER COAST COURIER', VIEW.width / 2, 118);
  ctx.fillStyle = PALETTE.cream; ctx.font = 'italic 600 22px Georgia, serif';
  ctx.fillText('The last mail plane of the archipelago flies at dusk.', VIEW.width / 2, 154);
  buttons.length = 0;
  MISSIONS.forEach((m, i) => {
    const x = 190 + i * 310, y = 205, w = 285, h = 168;
    ctx.fillStyle = 'rgba(32,28,48,0.92)'; ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PALETTE.brass; ctx.font = '800 21px Georgia, serif';
    wrapText(m.name, x + w / 2, y + 42, w - 30, 26);
    ctx.fillStyle = PALETTE.cream; ctx.font = '600 16px Georgia, serif';
    wrapText(m.brief, x + w / 2, y + 92, w - 36, 22);
    ctx.fillStyle = PALETTE.ringAhead; ctx.font = '700 15px Georgia, serif';
    ctx.fillText(`FUEL ${m.fuel}% · WIND ${m.wind} m/s`, x + w / 2, y + h - 18);
    buttons.push({ x, y, w, h, run: () => startMission(m.id) });
  });
  ctx.fillStyle = PALETTE.cream; ctx.font = '600 17px Georgia, serif';
  KEYS_HELP.forEach(([key, what], i) => {
    const x = 250 + (i % 3) * 300, y = 448 + Math.floor(i / 3) * 34;
    ctx.textAlign = 'right'; ctx.fillStyle = PALETTE.brass; ctx.fillText(key, x, y);
    ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.cream; ctx.fillText(what, x + 14, y);
  });
  ctx.textAlign = 'center'; ctx.font = '700 19px Georgia, serif';
  ctx.fillText('Click a sortie card, or press 1 · 2 · 3', VIEW.width / 2, 612);
}
function wrapText(text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) {
      ctx.fillText(line, cx, yy); yy += lineHeight; line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) ctx.fillText(line, cx, yy);
}
function drawDebrief(s) {
  drawWorld(s);
  ctx.fillStyle = 'rgba(16,18,36,0.55)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 620, h = 300, x = VIEW.width / 2 - w / 2, y = 170;
  ctx.fillStyle = 'rgba(32,28,48,0.95)'; ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = s.phase === PHASE.LANDED ? PALETTE.ok : PALETTE.danger;
  ctx.font = '800 40px Georgia, serif';
  ctx.fillText(s.phase === PHASE.LANDED ? 'SORTIE COMPLETE' : 'SORTIE LOST', VIEW.width / 2, y + 62);
  ctx.fillStyle = PALETTE.cream; ctx.font = '600 20px Georgia, serif';
  wrapText(s.message, VIEW.width / 2, y + 108, w - 70, 27);
  ctx.font = '800 30px Georgia, serif'; ctx.fillStyle = PALETTE.brass;
  ctx.fillText(`SCORE ${s.score}`, VIEW.width / 2, y + 196);
  ctx.font = '600 17px Georgia, serif'; ctx.fillStyle = PALETTE.cream;
  const mins = Math.floor(s.time / 60), secs = Math.floor(s.time % 60);
  ctx.fillText(`${s.mission.name} · ${mins}:${String(secs).padStart(2, '0')} · hull ${Math.round(s.hull)}% · fuel ${Math.round(s.fuel)}%`, VIEW.width / 2, y + 232);
  ctx.fillText('Press 1 · 2 · 3 for another sortie, R to refly this one', VIEW.width / 2, y + 268);
  buttons.length = 0;
  buttons.push({ x, y, w, h, run: () => startMission(s.mission.id) });
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (shot) { drawWorld(state); return; }
  if (!state) drawTitle();
  else if (state.phase === PHASE.FLYING) {
    if (!paused) stepFlight(state, input.read(), dt);
    drawWorld(state);
  } else drawDebrief(state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
