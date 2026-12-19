// Instruments lit against the dusk: speed and altitude tapes, a compass strip,
// six round gauges on a brass-rimmed panel, warning lamps and the mission card.
// Altitude, speed and heading stay readable at contact-sheet size.
import { VIEW, PALETTE, PLANE } from './config.js';
import { knots, feet, headingDeg, nextObjective, objectiveDistance } from './flight.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20,24,43,0.78)';
  ctx.strokeStyle = 'rgba(232,179,75,0.65)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
}
export function drawHud(ctx, s, objectivePoint) {
  drawCompass(ctx, s);
  drawTape(ctx, 26, 'SPD', knots(s.speed), 'kt', 24, (v) => v % 20 === 0);
  drawTape(ctx, VIEW.width - 116, 'ALT', feet(s.alt), 'ft', 260, (v) => v % 500 === 0);
  drawMissionCard(ctx, s);
  drawObjectiveMarker(ctx, s, objectivePoint);
  drawInstrumentPanel(ctx, s);
  if (s.messageT > 0 && s.message) {
    ctx.font = '600 21px Georgia, serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(s.message).width + 36;
    panel(ctx, VIEW.width / 2 - w / 2, 96, w, 38);
    ctx.fillStyle = PALETTE.cream; ctx.fillText(s.message, VIEW.width / 2, 122);
  }
}
function drawCompass(ctx, s) {
  const cx = VIEW.width / 2, hdg = headingDeg(s.heading);
  panel(ctx, cx - 210, 16, 420, 46);
  ctx.save(); ctx.beginPath(); ctx.rect(cx - 200, 18, 400, 42); ctx.clip();
  ctx.textAlign = 'center';
  for (let deg = Math.floor((hdg - 60) / 10) * 10; deg <= hdg + 60; deg += 10) {
    const shown = ((deg % 360) + 360) % 360;
    const x = cx + (deg - hdg) * 3.2;
    ctx.fillStyle = shown % 90 === 0 ? PALETTE.brass : PALETTE.cream;
    ctx.font = shown % 90 === 0 ? '700 19px Georgia, serif' : '600 14px Georgia, serif';
    const label = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[shown] || String(shown / 10).padStart(2, '0');
    ctx.fillText(label, x, 46);
    ctx.fillRect(x - 1, 50, 2, 7);
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.moveTo(cx - 8, 14); ctx.lineTo(cx + 8, 14); ctx.lineTo(cx, 26); ctx.closePath(); ctx.fill();
  ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(`HDG ${String(hdg).padStart(3, '0')}°`, cx, 84);
}
function drawTape(ctx, x, name, value, unit, step, major) {
  const y = 150, h = 300, cy = y + h / 2;
  panel(ctx, x, y, 90, h);
  ctx.save(); ctx.beginPath(); ctx.rect(x + 3, y + 3, 84, h - 6); ctx.clip();
  ctx.textAlign = 'center';
  const base = Math.round(value / step) * step;
  for (let v = base - step * 7; v <= base + step * 7; v += step) {
    if (v < 0) continue;
    const yy = cy - (v - value) * (step > 100 ? 0.11 : 1.15);
    if (yy < y + 12 || yy > y + h - 8) continue;
    ctx.fillStyle = major(v) ? PALETTE.cream : 'rgba(246,234,210,0.55)';
    ctx.font = major(v) ? '700 16px Georgia, serif' : '600 12px Georgia, serif';
    ctx.fillText(String(v), x + 45, yy + 5);
    ctx.fillRect(x + 8, yy, major(v) ? 16 : 9, 2);
    ctx.fillRect(x + 90 - (major(v) ? 24 : 17), yy, major(v) ? 16 : 9, 2);
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.roundRect(x + 6, cy - 21, 78, 42, 7); ctx.fill();
  ctx.fillStyle = PALETTE.ink; ctx.textAlign = 'center';
  ctx.font = '800 24px Georgia, serif'; ctx.fillText(String(value), x + 45, cy + 3);
  ctx.font = '700 12px Georgia, serif'; ctx.fillText(`${name} ${unit}`, x + 45, cy + 17);
}
function drawMissionCard(ctx, s) {
  panel(ctx, 26, 16, 300, 108);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.brass; ctx.font = '800 19px Georgia, serif';
  ctx.fillText(s.mission.short, 42, 44);
  ctx.fillStyle = PALETTE.cream; ctx.font = '600 16px Georgia, serif';
  const o = nextObjective(s);
  ctx.fillText(`▸ ${o.label}`, 42, 70);
  ctx.fillText(`${(objectiveDistance(s) / 1000).toFixed(1)} km · SCORE ${s.score}`, 42, 94);
  const mins = Math.floor(s.time / 60), secs = Math.floor(s.time % 60);
  ctx.fillText(`TIME ${mins}:${String(secs).padStart(2, '0')} · CRATES ${s.cratesLeft}`, 42, 116);
  panel(ctx, VIEW.width - 326, 16, 300, 74);
  ctx.fillStyle = PALETTE.brass; ctx.font = '800 17px Georgia, serif';
  ctx.fillText('EMBER POST · DUSK SORTIE', VIEW.width - 310, 44);
  ctx.fillStyle = PALETTE.cream; ctx.font = '600 15px Georgia, serif';
  ctx.fillText(`WIND ${Math.round(s.gust * 1.944)} kt · ${s.camera.toUpperCase()} CAM (C)`, VIEW.width - 310, 70);
}
function drawObjectiveMarker(ctx, s, p) {
  const o = nextObjective(s);
  let x = VIEW.width / 2, y = 210, onScreen = false;
  if (p && p.x > 70 && p.x < VIEW.width - 70 && p.y > 90 && p.y < 560) { x = p.x; y = p.y; onScreen = true; }
  else {
    const bearing = Math.atan2(o.x - s.x, o.y - s.y) - s.heading;
    x = VIEW.width / 2 + Math.sin(bearing) * 430;
    y = 230 - Math.cos(bearing) * 60;
    x = Math.max(150, Math.min(VIEW.width - 150, x));
  }
  ctx.save();
  ctx.translate(x, y); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = PALETTE.ringNext; ctx.shadowColor = PALETTE.ringNext; ctx.shadowBlur = 14;
  const r = onScreen ? 11 : 14;
  ctx.fillRect(-r / 1.4, -r / 1.4, r * 1.42, r * 1.42);
  ctx.restore();
  ctx.font = '700 14px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.cream;
  ctx.fillText(`${(objectiveDistance(s) / 1000).toFixed(1)} km`, x, y + 34);
}
function gauge(ctx, x, y, r, label, fraction, text, danger) {
  ctx.save();
  ctx.shadowColor = 'rgba(255,201,77,0.55)'; ctx.shadowBlur = 12;
  ctx.fillStyle = '#191624'; ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i >= 9 && danger ? PALETTE.danger : PALETTE.cream; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = PALETTE.ringNext; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 12), y + Math.sin(a) * (r - 12)); ctx.stroke();
  ctx.fillStyle = PALETTE.brass; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill();
  ctx.fillStyle = PALETTE.cream; ctx.textAlign = 'center';
  ctx.font = '700 11px Georgia, serif'; ctx.fillText(label, x, y + r - 21);
  ctx.font = '800 14px Georgia, serif'; ctx.fillText(text, x, y + 15);
  ctx.restore();
}
function drawInstrumentPanel(ctx, s) {
  const y = VIEW.height - 118;
  const grad = ctx.createLinearGradient(0, y, 0, VIEW.height);
  grad.addColorStop(0, '#322c42'); grad.addColorStop(1, '#171422');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(150, VIEW.height); ctx.lineTo(215, y); ctx.lineTo(VIEW.width - 215, y);
  ctx.lineTo(VIEW.width - 150, VIEW.height); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  const cy = y + 54, r = 45;
  gauge(ctx, 330, cy, r, 'AIRSPEED', knots(s.speed) / 180, `${knots(s.speed)}`, true);
  // Attitude ball: sky over ground, rolled with the bank.
  ctx.save();
  ctx.beginPath(); ctx.arc(452, cy, r, 0, 7); ctx.clip();
  ctx.translate(452, cy); ctx.rotate(-s.bank); ctx.translate(0, s.pitch * 60);
  ctx.fillStyle = '#3d6f9e'; ctx.fillRect(-r, -r * 1.6, r * 2, r * 1.6);
  ctx.fillStyle = '#7a5230'; ctx.fillRect(-r, 0, r * 2, r * 1.6);
  ctx.fillStyle = PALETTE.cream; ctx.fillRect(-r, -1.5, r * 2, 3);
  ctx.restore();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(452, cy, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = PALETTE.ringNext; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(452 - 26, cy); ctx.lineTo(452 - 8, cy); ctx.lineTo(452, cy + 8);
  ctx.lineTo(452 + 8, cy); ctx.lineTo(452 + 26, cy); ctx.stroke();
  gauge(ctx, 574, cy, r, 'ALTIMETER', (feet(s.alt) % 1000) / 1000, `${feet(s.alt)}`, false);
  gauge(ctx, 696, cy, r, 'HEADING', headingDeg(s.heading) / 360, `${String(headingDeg(s.heading)).padStart(3, '0')}°`, false);
  gauge(ctx, 818, cy, r, 'VERT SPEED', 0.5 + s.vsi / 24, `${s.vsi >= 0 ? '+' : ''}${Math.round(s.vsi * 197)}`, false);
  gauge(ctx, 940, cy, r, 'FUEL', s.fuel / PLANE.fuelCapacity, `${Math.round(s.fuel)}%`, false);
  // Throttle quadrant and warning lamps.
  ctx.fillStyle = '#191624'; ctx.strokeStyle = PALETTE.brass;
  ctx.beginPath(); ctx.roundRect(1012, y + 18, 34, 86, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PALETTE.ringNext;
  ctx.fillRect(1018, y + 24 + (1 - s.throttle) * 66, 22, 12);
  ctx.fillStyle = PALETTE.cream; ctx.font = '700 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('THR', 1029, y + 116);
  const lamps = [
    ['STALL', s.stalled, PALETTE.danger], ['FUEL', s.fuel < 18, PALETTE.ringNext],
    ['GEAR', s.gear, PALETTE.ok], ['FLAP', s.flaps, PALETTE.ringAhead],
    ['HULL', s.hull < 60, PALETTE.danger],
  ];
  lamps.forEach(([name, lit, colour], i) => {
    const lx = 258 + i * 0, ly = y + 22 + i * 19;
    ctx.save();
    if (lit) { ctx.shadowColor = colour; ctx.shadowBlur = 12; }
    ctx.fillStyle = lit ? colour : '#2c2838';
    ctx.beginPath(); ctx.roundRect(238, ly - 8, 58, 16, 4); ctx.fill();
    ctx.restore();
    ctx.fillStyle = lit ? PALETTE.ink : 'rgba(246,234,210,0.45)';
    ctx.font = '800 10px Georgia, serif'; ctx.fillText(name, 267, ly + 3.5);
    void lx;
  });
  ctx.fillStyle = PALETTE.cream; ctx.font = '600 13px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(`HULL ${Math.round(s.hull)}%`, 238, y + 116);
}
