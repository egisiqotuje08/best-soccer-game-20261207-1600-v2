// HUD: one slim broadcast strip along the bottom — active player, stamina, commentary, radar.
// The old corner panels are gone; the strip floats over the near touchline and the pitch
// keeps the frame. drawPlayerCard and drawRadar draw their zones inside the strip.
export const HUD_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { PITCH, TEAM_HOME } from './config.js';
import { ballOwner } from './state.js';
import { proj } from './projection.js';

export const STRIP_Y = 668, STRIP_H = 52;

export function drawHud(ctx, state, input) {
  if (state.phase === 'menu' || state.paused) {
    ctx.fillStyle = 'rgba(4,18,28,0.92)'; ctx.fillRect(0, 688, 1280, 32);
    ctx.fillStyle = '#e8f6ff'; ctx.font = '13px Arial'; ctx.textAlign = 'center';
    ctx.fillText('WASD move · Mouse aim · Click pass · E through pass · Hold mouse/K: charged shot · Shift sprint/press · Q switch · F formation · T weather · P pause · R restart · 1/2/3 difficulty', 640, 709);
  }
  if (state.charging) {
    const owner = ballOwner(state);
    if (owner) {
      const c = proj(owner.x, owner.y);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(c.x - 30, c.y - 56 * c.s, 60, 9);
      ctx.fillStyle = state.charge > 0.8 ? '#ff5d47' : '#ffd166'; ctx.fillRect(c.x - 30, c.y - 56 * c.s, 60 * state.charge, 9);
      ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(input.mouseX, input.mouseY); ctx.stroke();
    }
  }
}
export function drawPlayerCard(ctx, state) {
  const active = state.players.find((p) => p.id === state.activeId) || state.players[10];
  const speedKmh = Math.round(Math.hypot(active.vx, active.vy) * 0.11);
  // Player chip: shirt swatch with number, role line, stamina and shot bars side by side.
  ctx.fillStyle = TEAM_HOME.shirt; ctx.fillRect(16, STRIP_Y + 9, 34, 34);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.strokeRect(16, STRIP_Y + 9, 34, 34);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px Arial'; ctx.textAlign = 'center'; ctx.fillText(String(active.number), 33, STRIP_Y + 34);
  ctx.textAlign = 'left'; ctx.font = 'bold 16px Arial';
  ctx.fillText(`#${active.number} ${active.role} · Laneward`, 60, STRIP_Y + 22);
  ctx.fillStyle = '#9fd8ff'; ctx.font = 'bold 13px Arial';
  const status = `${speedKmh} km/h · ${active.hasBall ? 'ON THE BALL' : 'LANE RUN'}${state.combo.count >= 2 ? ` · COMBO x${state.combo.count}` : ''}`;
  ctx.fillText(status, 60, STRIP_Y + 41);
  // Stamina + shot bars stacked in the chip's right column.
  const bx = 292;
  ctx.fillStyle = '#cfe8ff'; ctx.font = 'bold 12px Arial'; ctx.fillText('STAMINA', bx, STRIP_Y + 20);
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(bx + 66, STRIP_Y + 12, 78, 8);
  ctx.fillStyle = active.stamina > 30 ? '#7CFC9B' : '#ff5d47'; ctx.fillRect(bx + 66, STRIP_Y + 12, 78 * (active.stamina / 100), 8);
  ctx.fillStyle = '#cfe8ff'; ctx.fillText('SHOT', bx, STRIP_Y + 40);
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(bx + 66, STRIP_Y + 32, 78, 8);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(bx + 66, STRIP_Y + 32, 78 * (state.charging ? state.charge : 0), 8);
}
export function drawRadar(ctx, state) {
  // Mini radar in the strip's right end: a wide, short pitch with team dots and the ball.
  const rx = 1064, ry = STRIP_Y + 6, rw = 200, rh = 40;
  ctx.fillStyle = 'rgba(10,40,26,0.85)'; ctx.fillRect(rx, ry, rw, rh);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.2; ctx.strokeRect(rx, ry, rw, rh);
  ctx.beginPath(); ctx.moveTo(rx + rw / 2, ry); ctx.lineTo(rx + rw / 2, ry + rh); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(rx + rw / 2, ry + rh / 2, 13, 8, 0, 0, Math.PI * 2); ctx.stroke();
  const px = (x) => rx + 4 + ((x - PITCH.x) / PITCH.width) * (rw - 8);
  const py = (y) => ry + 3 + ((y - PITCH.y) / PITCH.height) * (rh - 6);
  for (const p of state.players) {
    if (p.sentOff) continue;
    ctx.fillStyle = p.team === 'LAN' ? '#12c9b8' : '#ff6a4d';
    ctx.beginPath(); ctx.arc(px(p.x), py(p.y), 2.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px(state.ball.x), py(state.ball.y), 3.2, 0, Math.PI * 2); ctx.fill();
}
