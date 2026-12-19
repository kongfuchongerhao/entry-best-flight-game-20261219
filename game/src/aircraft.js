// The courier herself: a brass-and-cream taildragger drawn from the chase view,
// banking with the turn, prop disc blurred, nav lights lit. In cockpit view
// only the nose and windscreen frame show over the instrument panel.
import { VIEW, PALETTE } from './config.js';

export function drawAircraft(ctx, s) {
  const shake = s.shake ? (Math.sin(s.time * 47) * 3 * s.shake) : 0;
  const cx = VIEW.width / 2 + shake;
  if (s.camera === 'cockpit') return drawCockpit(ctx, s, cx);
  const cy = 478 - s.pitch * 130 + Math.sin(s.time * 2.1) * 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(s.bank * 0.92);
  ctx.scale(0.84, 0.84);
  const wingSpan = 430, wingY = 6;
  // Wing with dihedral, cream tops, brass leading edge, aileron lines.
  for (const side of [-1, 1]) {
    const tipX = side * wingSpan / 2, tipY = wingY - 26;
    const grad = ctx.createLinearGradient(0, wingY, tipX, tipY);
    grad.addColorStop(0, '#e8d9b8'); grad.addColorStop(1, '#c9a86a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(side * 26, wingY - 22); ctx.lineTo(tipX, tipY - 13);
    ctx.lineTo(tipX - side * 14, tipY + 17); ctx.lineTo(side * 30, wingY + 30);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,64,32,0.65)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(90,64,32,0.4)';
    ctx.beginPath();
    ctx.moveTo(side * 120, wingY - 12); ctx.lineTo(side * 118, wingY + 22);
    ctx.moveTo(side * 196, wingY - 20); ctx.lineTo(side * 192, wingY + 10);
    ctx.stroke();
    // Roundel and nav light at each tip.
    ctx.fillStyle = '#33587d'; ctx.beginPath(); ctx.arc(side * 168, wingY - 4, 17, 0, 7); ctx.fill();
    ctx.fillStyle = PALETTE.brass; ctx.beginPath(); ctx.arc(side * 168, wingY - 4, 8, 0, 7); ctx.fill();
    ctx.save();
    ctx.shadowColor = side < 0 ? PALETTE.danger : PALETTE.ok; ctx.shadowBlur = 16;
    ctx.fillStyle = side < 0 ? PALETTE.danger : PALETTE.ok;
    ctx.beginPath(); ctx.arc(tipX - side * 6, tipY + 2, 5, 0, 7); ctx.fill();
    ctx.restore();
    // Struts down to the fuselage, gear legs and spatted wheels.
    ctx.strokeStyle = '#5a4020'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(side * 150, wingY + 14); ctx.lineTo(side * 34, 58); ctx.stroke();
    if (s.gear) {
      ctx.beginPath(); ctx.moveTo(side * 40, 52); ctx.lineTo(side * 74, 104); ctx.stroke();
      ctx.fillStyle = '#2b2b33';
      ctx.beginPath(); ctx.ellipse(side * 78, 112, 15, 21, side * 0.15, 0, 7); ctx.fill();
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath(); ctx.arc(side * 78, 112, 6, 0, 7); ctx.fill();
    }
  }
  // Tailplane and fin with the courier stripe.
  ctx.fillStyle = '#dcc491';
  ctx.beginPath();
  ctx.moveTo(-104, 66); ctx.lineTo(104, 66); ctx.lineTo(88, 88); ctx.lineTo(-88, 88);
  ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(90,64,32,0.6)'; ctx.stroke();
  ctx.fillStyle = '#b5542f';
  ctx.beginPath();
  ctx.moveTo(-7, 88); ctx.lineTo(0, 6); ctx.lineTo(9, 88); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.cream; ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
  // Fuselage: shaded spine from tail to cowling, canopy glinting at dusk.
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, '#8a5a34'); body.addColorStop(0.38, '#e0b878');
  body.addColorStop(0.55, '#f4e2ba'); body.addColorStop(1, '#96683c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.bezierCurveTo(40, -104, 48, -52, 44, 6);
  ctx.bezierCurveTo(40, 58, 20, 92, 0, 96);
  ctx.bezierCurveTo(-20, 92, -40, 58, -44, 6);
  ctx.bezierCurveTo(-48, -52, -40, -104, 0, -118);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,64,32,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#b5542f'; ctx.fillRect(-43, 30, 86, 13);
  ctx.fillStyle = PALETTE.cream; ctx.fillText('EMBER POST', 0, 41);
  const canopy = ctx.createLinearGradient(-24, -92, 24, -30);
  canopy.addColorStop(0, '#9fd4e8'); canopy.addColorStop(0.5, '#2e5a78'); canopy.addColorStop(1, '#16283e');
  ctx.fillStyle = canopy;
  ctx.beginPath(); ctx.ellipse(0, -62, 25, 37, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#5a4020'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,217,160,0.75)';
  ctx.beginPath(); ctx.ellipse(-9, -80, 7, 15, -0.4, 0, 7); ctx.fill();
  // Cowling, exhaust stacks and the blurred prop disc ahead of the nose.
  ctx.fillStyle = '#6e4525';
  ctx.beginPath(); ctx.ellipse(0, -112, 30, 17, 0, 0, 7); ctx.fill();
  ctx.save();
  ctx.globalAlpha = 0.2 + s.throttle * 0.22;
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.ellipse(0, -122, 96, 15, 0, 0, 7); ctx.fill();
  ctx.globalAlpha = 0.5;
  const blade = s.prop % Math.PI;
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(Math.cos(blade) * -92, -122 + Math.sin(blade) * -13);
  ctx.lineTo(Math.cos(blade) * 92, -122 + Math.sin(blade) * 13);
  ctx.stroke(); ctx.restore();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(0, -122, 9, 0, 7); ctx.fill();
  ctx.restore();
}
function drawCockpit(ctx, s, cx) {
  // Nose and windscreen frame over the panel; the world does the moving.
  ctx.save(); ctx.translate(cx, 0); ctx.rotate(s.bank * 0.12);
  const nose = ctx.createLinearGradient(-190, 0, 190, 0);
  nose.addColorStop(0, '#7a4e2c'); nose.addColorStop(0.5, '#e8c184'); nose.addColorStop(1, '#7a4e2c');
  ctx.fillStyle = nose;
  ctx.beginPath();
  ctx.moveTo(-210, 640); ctx.quadraticCurveTo(-120, 470, 0, 452);
  ctx.quadraticCurveTo(120, 470, 210, 640); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b5542f'; ctx.fillRect(-150, 566, 300, 16);
  ctx.save(); ctx.globalAlpha = 0.16 + s.throttle * 0.2; ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.ellipse(0, 446, 250, 26, 0, 0, 7); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(-560, 720); ctx.lineTo(-330, 250); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(560, 720); ctx.lineTo(330, 250); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-330, 250); ctx.lineTo(330, 250); ctx.stroke();
  ctx.restore();
}
