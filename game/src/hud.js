// HUD: controls strip, active player card with stamina and shot charge, and the radar minimap.
export const HUD_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { PITCH, TEAM_HOME } from './config.js';
import { ballOwner } from './state.js';

export function drawHud(ctx, state, input) {
  // Control hints belong on the menu and pause screens; during play the pitch stays clean.
  if (state.phase === 'menu' || state.paused) {
    ctx.fillStyle = 'rgba(4,18,28,0.85)'; ctx.fillRect(0, 686, 1280, 34);
    ctx.fillStyle = '#e8f6ff'; ctx.font = '13px Arial'; ctx.textAlign = 'center';
    ctx.fillText('WASD move · Mouse aim · Click pass · E through pass · Hold mouse/K: charged shot · Shift sprint/press · Q switch · F formation · T weather · P pause · R restart · 1/2/3 difficulty', 640, 708);
  }
  if (state.charging) {
    const owner = ballOwner(state);
    if (owner) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(owner.x - 30, owner.y - 44, 60, 9);
      ctx.fillStyle = state.charge > 0.8 ? '#ff5d47' : '#ffd166'; ctx.fillRect(owner.x - 30, owner.y - 44, 60 * state.charge, 9);
      ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(owner.x, owner.y); ctx.lineTo(input.mouseX, input.mouseY); ctx.stroke();
    }
  }
  if (state.combo.count >= 2 && !state.headline) {
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 20px Arial'; ctx.textAlign = 'center';
    ctx.fillText(`LANE COMBO x${state.combo.count}`, 640, 540);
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
  if (state.combo.count >= 2) {
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 11px Arial';
    ctx.fillText(`· COMBO x${state.combo.count}`, 66 + ctx.measureText(statusText).width + 6, 594);
  }
  ctx.fillStyle = '#cfe8ff'; ctx.font = 'bold 10px Arial'; ctx.fillText('STAMINA', 24, 616);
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
    if (p.sentOff) continue;
    ctx.fillStyle = p.team === 'LAN' ? '#0fb5a8' : '#ff5d47';
    ctx.beginPath(); ctx.arc(px(p.x), py(p.y), 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px(state.ball.x), py(state.ball.y), 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9fd8ff'; ctx.font = 'bold 9px Arial'; ctx.textAlign = 'center'; ctx.fillText('RADAR', rx + rw / 2, ry + rh - 3);
}
