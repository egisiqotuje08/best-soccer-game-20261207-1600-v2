// Live match panels for LANEWARD: controls strip, player card, radar and commentary ticker.
// Each panel owns one job and one screen corner, so the pitch itself stays clear.

import { PITCH, TEAM_AWAY, TEAM_HOME } from './config.js';
import { ballOwner } from './state.js';

// Trim a line to a pixel budget with an ellipsis, so ticker text never collides.
export function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 4 && ctx.measureText(out + '…').width > maxWidth) out = out.slice(0, -1);
  return out + '…';
}

export function drawHud(ctx, state, input) {
  ctx.fillStyle = 'rgba(4,18,28,0.85)'; ctx.fillRect(0, 692, 1280, 28);
  ctx.fillStyle = '#e8f6ff'; ctx.font = '13px Arial'; ctx.textAlign = 'center';
  ctx.fillText('WASD move · Mouse aim · Click pass · E through pass · Hold mouse/K: charged shot · Shift sprint/press · Space feint · Q switch · F formation · T weather · P pause · R restart · 1/2/3 difficulty', 640, 710);
  if (state.charging) {
    const owner = ballOwner(state);
    if (owner) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(owner.x - 30, owner.y - 44, 60, 9);
      ctx.fillStyle = state.charge > 0.8 ? '#ff5d47' : '#ffd166'; ctx.fillRect(owner.x - 30, owner.y - 44, 60 * state.charge, 9);
      ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(owner.x, owner.y); ctx.lineTo(input.mouseX, input.mouseY); ctx.stroke();
    }
  }
}
export function drawPlayerCard(ctx, state) {
  const active = state.players.find((p) => p.id === state.activeId) || state.players[10];
  const speedKmh = Math.round(Math.hypot(active.vx, active.vy) * 0.11);
  ctx.fillStyle = 'rgba(4,18,28,0.92)'; ctx.fillRect(14, 548, 252, 96);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.strokeRect(14, 548, 252, 96);
  ctx.fillStyle = TEAM_HOME.shirt; ctx.fillRect(24, 560, 34, 34);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px Arial'; ctx.textAlign = 'center'; ctx.fillText(String(active.number), 41, 585);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 17px Arial';
  ctx.fillText(`#${active.number} ${active.role} · Laneward`, 66, 576);
  ctx.fillStyle = '#9fd8ff'; ctx.font = '12px Arial';
  const statusText = `${speedKmh} km/h · ${active.hasBall ? 'ON THE BALL' : 'LANE RUN'}`;
  ctx.fillText(statusText, 66, 594);
  ctx.fillStyle = '#9fd8ff'; ctx.font = '11px Arial'; ctx.fillText(`PACE ${Math.round((active.pace || 1) * 88)} · SKILL ${active.skill || 70}`, 66, 606);
  if (state.combo.count >= 2) {
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 11px Arial';
    ctx.fillText(`· COMBO x${state.combo.count}`, 66 + ctx.measureText(statusText).width + 6, 594);
  }
  ctx.fillStyle = '#cfe8ff'; ctx.font = 'bold 11px Arial'; ctx.fillText('STAMINA', 24, 616);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(24, 620, 105, 8);
  ctx.fillStyle = active.stamina > 30 ? '#7CFC9B' : '#ff5d47'; ctx.fillRect(24, 620, 105 * (active.stamina / 100), 8);
  ctx.fillStyle = '#cfe8ff'; ctx.fillText('SHOT', 142, 616);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(142, 620, 105, 8);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(142, 620, 105 * (state.charging ? state.charge : 0), 8);
}
export function drawRadar(ctx, state) {
  const rx = 1046, ry = 548, rw = 220, rh = 96;
  ctx.fillStyle = 'rgba(4,18,28,0.92)'; ctx.fillRect(rx, ry, rw, rh);
  ctx.strokeStyle = '#0fb5a8'; ctx.lineWidth = 2; ctx.strokeRect(rx, ry, rw, rh);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1;
  ctx.strokeRect(rx + 8, ry + 8, rw - 16, rh - 24);
  ctx.beginPath(); ctx.moveTo(rx + rw / 2, ry + 8); ctx.lineTo(rx + rw / 2, ry + rh - 16); ctx.stroke();
  ctx.beginPath(); ctx.arc(rx + rw / 2, ry + (rh - 8) / 2, 11, 0, Math.PI * 2); ctx.stroke();
  const px = (x) => rx + 8 + ((x - PITCH.x) / PITCH.width) * (rw - 16);
  const py = (y) => ry + 8 + ((y - PITCH.y) / PITCH.height) * (rh - 24);
  for (const p of state.players) {
    ctx.fillStyle = p.team === 'LAN' ? '#0fb5a8' : '#ff5d47';
    ctx.beginPath(); ctx.arc(px(p.x), py(p.y), 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px(state.ball.x), py(state.ball.y), 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9fd8ff'; ctx.font = 'bold 9px Arial'; ctx.textAlign = 'center'; ctx.fillText('RADAR', rx + rw / 2, ry + rh - 3);
}
export function drawTicker(ctx, state) {
  ctx.fillStyle = '#04121c'; ctx.fillRect(0, 650, 1280, 34);
  ctx.fillStyle = '#ff5d47'; ctx.beginPath(); ctx.arc(20, 667, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'left'; ctx.fillText('LIVE', 30, 671);
  ctx.font = '15px Arial'; ctx.fillStyle = '#e8f6ff';
  ctx.fillText(fitText(ctx, state.commentary || '', (state.scorers || []).length ? 800 : 1180), 74, 672);
  const scorerText = (state.scorers || []).map((s) => `${s.team === 'LAN' ? TEAM_HOME.short : TEAM_AWAY.short} #${s.number} ${s.minute}'`).join('  ·  ');
  if (scorerText) { ctx.fillStyle = '#ffd166'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'right'; ctx.fillText(scorerText, 1268, 671); }
}
