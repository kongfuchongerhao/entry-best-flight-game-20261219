// The Ember Coast at dusk: projected terrain mesh, sea, runway, rings, harbour
// and lighthouse. Everything is drawn from the same height function the flight
// model collides with, in one consistent amber-and-indigo style.
import { VIEW, PALETTE } from './config.js';
import { terrainHeight, groundColour, cellScatter, RUNWAY, LIGHTHOUSE, HARBOUR } from './terrain.js';
import { nextObjective } from './flight.js';

const FOCAL = 640;
export function makeProjector(s) {
  const sinH = Math.sin(s.heading), cosH = Math.cos(s.heading);
  const horizonY = VIEW.horizon + s.pitch * 420;
  return function project(x, y, alt) {
    const dx = x - s.x, dy = y - s.y;
    const ahead = dx * sinH + dy * cosH;
    const right = dx * cosH - dy * sinH;
    if (ahead < 12) return null;
    const scale = FOCAL / ahead;
    return { x: VIEW.width / 2 + right * scale, y: horizonY - (alt - s.alt) * scale, scale, ahead };
  };
}
export function drawSky(ctx, s) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, PALETTE.skyTop); g.addColorStop(0.42, PALETTE.skyMid);
  g.addColorStop(0.62, PALETTE.skyGlow); g.addColorStop(1, '#3a2b4a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Stars fading in overhead, sun low in the west (left when heading north).
  ctx.fillStyle = 'rgba(246,234,210,0.8)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173 + 41) % VIEW.width, y = (i * 97 + 13) % 210;
    ctx.globalAlpha = 0.25 + (i % 5) * 0.13; ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  const sunBearing = -0.95 - s.heading;
  const sunX = VIEW.width / 2 + Math.sin(sunBearing) * 640;
  const sunY = VIEW.horizon + s.pitch * 420 - 46;
  if (sunX > -220 && sunX < VIEW.width + 220) {
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 260);
    glow.addColorStop(0, 'rgba(255,217,160,0.95)'); glow.addColorStop(0.25, 'rgba(232,131,79,0.55)');
    glow.addColorStop(1, 'rgba(232,131,79,0)');
    ctx.fillStyle = glow; ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
    ctx.fillStyle = PALETTE.sun; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 7); ctx.fill();
  }
  // Layered dusk clouds drifting against the heading.
  for (let i = 0; i < 14; i++) {
    const drift = ((i * 331 - s.heading * 260 - s.time * 3) % 1700 + 1700) % 1700 - 210;
    const y = 56 + (i % 5) * 44 + s.pitch * 300, w = 130 + (i % 4) * 70;
    ctx.fillStyle = i % 3 ? 'rgba(74,58,102,0.75)' : 'rgba(214,120,84,0.55)';
    ctx.beginPath();
    ctx.ellipse(drift, y, w, 17 + (i % 3) * 6, 0, 0, 7);
    ctx.ellipse(drift + w * 0.45, y + 8, w * 0.6, 13, 0, 0, 7);
    ctx.fill();
  }
}
const ROWS = [60, 90, 130, 180, 250, 340, 460, 610, 800, 1030, 1320, 1680, 2120, 2660, 3320, 4120, 5120, 6400, 8000, 10200];
export function drawTerrain(ctx, s, project) {
  const sinH = Math.sin(s.heading), cosH = Math.cos(s.heading);
  const cols = 37;
  const grid = ROWS.map((d) => {
    const half = d * 1.35 + 120, row = [];
    for (let c = 0; c < cols; c++) {
      const lat = -half + (2 * half * c) / (cols - 1);
      const wx = s.x + sinH * d + cosH * lat, wy = s.y + cosH * d - sinH * lat;
      const h = terrainHeight(wx, wy);
      row.push({ wx, wy, h, p: project(wx, wy, Math.max(0, h)) });
    }
    return row;
  });
  for (let r = grid.length - 2; r >= 0; r--) {
    for (let c = 0; c < cols - 1; c++) {
      const a = grid[r][c], b = grid[r][c + 1], d = grid[r + 1][c + 1], e = grid[r + 1][c];
      if (!a.p || !b.p || !d.p || !e.p) continue;
      const h = (a.h + b.h + d.h + e.h) / 4;
      ctx.fillStyle = groundColour(h, (r + c) % 2 === 0);
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y); ctx.lineTo(d.p.x, d.p.y); ctx.lineTo(e.p.x, e.p.y);
      ctx.closePath(); ctx.fill();
      // Pine trees on forested cells, foam flecks on the water.
      const scatter = cellScatter(Math.round(a.wx / 160), Math.round(a.wy / 160));
      if (h > 30 && h < 300 && ROWS[r] < 2600 && scatter > 0.66) {
        const size = Math.max(3, 900 * a.p.scale * 0.02);
        ctx.fillStyle = '#27452e';
        ctx.beginPath();
        ctx.moveTo(a.p.x, a.p.y - size * 2.2); ctx.lineTo(a.p.x - size * 0.7, a.p.y);
        ctx.lineTo(a.p.x + size * 0.7, a.p.y); ctx.closePath(); ctx.fill();
      } else if (h < 0 && scatter > 0.8 && ROWS[r] < 3000) {
        ctx.fillStyle = 'rgba(207,232,221,0.5)';
        ctx.fillRect(a.p.x, a.p.y, Math.max(2, 26 * a.p.scale), 2);
      }
    }
  }
}
function poly(ctx, points, fill) {
  if (points.some((p) => !p)) return false;
  ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.closePath(); ctx.fill(); return true;
}
export function drawRunway(ctx, s, project) {
  const { x, y0, y1, halfWidth } = RUNWAY, alt = 15;
  const corners = [[x - halfWidth, y0], [x + halfWidth, y0], [x + halfWidth, y1], [x - halfWidth, y1]]
    .map(([wx, wy]) => project(wx, wy, alt));
  if (!poly(ctx, corners, '#2e2c38')) return;
  // Threshold piano keys, centreline dashes and lit edges read at a glance.
  ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    const a = project(x + i * 6, y0 + 8, alt), b = project(x + i * 6, y0 + 52, alt);
    if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  for (let y = y0 + 90; y < y1 - 60; y += 90) {
    const a = project(x, y, alt), b = project(x, y + 42, alt);
    if (a && b) { ctx.lineWidth = Math.max(1, 3 * a.scale); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  for (let y = y0; y <= y1; y += 75) {
    for (const side of [-1, 1]) {
      const p = project(x + side * (halfWidth + 5), y, alt + 2);
      if (p) {
        ctx.fillStyle = '#ffd9a0'; ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.4, 2.6 * p.scale), 0, 7); ctx.fill();
      }
    }
  }
  const num = project(x, y0 + 105, alt);
  if (num && num.ahead < 2600) {
    ctx.fillStyle = PALETTE.cream; ctx.textAlign = 'center';
    ctx.font = `700 ${Math.max(10, 44 * num.scale)}px Georgia, serif`;
    ctx.fillText('36', num.x, num.y);
  }
  // PAPI lights beside the threshold: two white, two red when on glidepath.
  const papi = project(x - halfWidth - 22, y0 + 150, alt + 3);
  if (papi && papi.ahead < 3200) {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i < 2 ? '#ffffff' : PALETTE.danger;
      ctx.beginPath(); ctx.arc(papi.x + i * Math.max(4, 9 * papi.scale), papi.y, Math.max(1.6, 3 * papi.scale), 0, 7); ctx.fill();
    }
  }
}
export function drawObjectives(ctx, s, project) {
  const m = s.mission;
  m.rings.forEach((ring, i) => {
    if (i < s.ringIndex) return;
    const p = project(ring.x, ring.y, ring.alt);
    if (!p || p.ahead > 9000) return;
    const r = Math.max(6, ring.r * p.scale), next = i === s.ringIndex;
    ctx.save();
    ctx.shadowColor = next ? PALETTE.ringNext : PALETTE.ringAhead;
    ctx.shadowBlur = next ? 26 : 10;
    ctx.strokeStyle = next ? PALETTE.ringNext : 'rgba(63,216,199,0.75)';
    ctx.lineWidth = Math.max(2, (next ? 9 : 5) * p.scale);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.94, 0, 0, 7); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(246,234,210,0.85)'; ctx.lineWidth = Math.max(1, 2 * p.scale);
    ctx.setLineDash([10, 12]); ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.86, r * 0.8, 0, 0, 7); ctx.stroke();
    ctx.restore();
    if (next) label(ctx, p.x, p.y - r - 14, `RING ${i + 1}`);
  });
  for (const drop of m.drops) {
    if (s.dropsDone.includes(drop.id)) continue;
    const ground = Math.max(0, terrainHeight(drop.x, drop.y));
    const p = project(drop.x, drop.y, ground + 2);
    if (!p || p.ahead > 9000) continue;
    const r = Math.max(8, drop.r * p.scale);
    ctx.save();
    ctx.strokeStyle = PALETTE.ringNext; ctx.lineWidth = Math.max(2, 6 * p.scale);
    ctx.shadowColor = PALETTE.ringNext; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.34, 0, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.45, r * 0.16, 0, 0, 7); ctx.stroke();
    ctx.restore();
    label(ctx, p.x, p.y - r * 0.4 - 12, drop.name.toUpperCase());
  }
  for (const crate of s.crates) {
    const p = project(crate.x, crate.y, crate.alt);
    if (!p) continue;
    const size = Math.max(3, 7 * p.scale);
    ctx.fillStyle = '#b07a3f'; ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
    if (!crate.landed) {
      ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p.x, p.y - size, size * 1.5, Math.PI, 0); ctx.stroke();
    }
  }
  drawLandmarks(ctx, s, project);
}
function label(ctx, x, y, text) {
  ctx.font = '700 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,24,43,0.72)';
  const w = ctx.measureText(text).width + 18;
  ctx.fillRect(x - w / 2, y - 16, w, 23);
  ctx.fillStyle = PALETTE.cream; ctx.fillText(text, x, y);
}
function drawLandmarks(ctx, s, project) {
  // Lighthouse on Gull Rock, beam sweeping the harbour.
  const lh = project(LIGHTHOUSE.x, LIGHTHOUSE.y, Math.max(0, terrainHeight(LIGHTHOUSE.x, LIGHTHOUSE.y)));
  if (lh && lh.ahead < 9000) {
    const h = Math.max(14, 95 * lh.scale), w = Math.max(5, 17 * lh.scale);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? PALETTE.cream : '#c94f42';
      const yTop = lh.y - h + (h / 4) * i;
      ctx.fillRect(lh.x - w / 2 + i * w * 0.06, yTop, w - i * w * 0.12, h / 4);
    }
    ctx.fillStyle = '#ffd9a0'; ctx.beginPath(); ctx.arc(lh.x, lh.y - h - 4, Math.max(3, w * 0.42), 0, 7); ctx.fill();
    const beam = Math.sin(s.time * 0.7) * 0.9;
    ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#ffe9bb';
    ctx.beginPath(); ctx.moveTo(lh.x, lh.y - h - 4);
    ctx.lineTo(lh.x + Math.cos(beam) * h * 4.2, lh.y - h + Math.sin(beam) * h * 1.4);
    ctx.lineTo(lh.x + Math.cos(beam) * h * 4.2, lh.y - h + Math.sin(beam) * h * 1.4 + h * 0.5);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // Harbour Town: lit windows along the bay.
  for (let i = 0; i < 16; i++) {
    const wx = HARBOUR.x + (cellScatter(i, 3) - 0.5) * 900;
    const wy = HARBOUR.y + (cellScatter(i, 9) - 0.5) * 1100;
    const ground = Math.max(0, terrainHeight(wx, wy));
    if (ground < 4) continue;
    const p = project(wx, wy, ground);
    if (!p || p.ahead > 6000) continue;
    const w = Math.max(4, 34 * p.scale), h = Math.max(4, 26 * p.scale);
    ctx.fillStyle = '#4a3b52'; ctx.fillRect(p.x - w / 2, p.y - h, w, h);
    ctx.fillStyle = '#8a4a3a';
    ctx.beginPath(); ctx.moveTo(p.x - w / 2 - 2, p.y - h); ctx.lineTo(p.x, p.y - h - h * 0.55);
    ctx.lineTo(p.x + w / 2 + 2, p.y - h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd9a0';
    ctx.fillRect(p.x - w * 0.28, p.y - h * 0.62, Math.max(1.5, w * 0.16), Math.max(1.5, h * 0.2));
    ctx.fillRect(p.x + w * 0.14, p.y - h * 0.62, Math.max(1.5, w * 0.16), Math.max(1.5, h * 0.2));
  }
}
export function objectiveScreenPoint(s, project) {
  const o = nextObjective(s);
  return project(o.x, o.y, o.kind === 'land' ? 60 : o.alt);
}
