// Slim match-centre strip: active-player card, charge feedback and whole-pitch radar.
export const HUD_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { PITCH, TEAM_HOME } from './config.js';
import { ballOwner } from './state.js';
import { proj } from './projection.js';

export const STRIP_Y = 668, STRIP_H = 52;
const AMBER = '#f4bd55';

export function drawHud(ctx, state, input) {
  if (state.phase === 'menu' || state.paused) {
    ctx.fillStyle = 'rgba(5,19,31,.96)';
    ctx.fillRect(0, 688, 1280, 32);
    ctx.fillStyle = AMBER; ctx.fillRect(0, 688, 1280, 2);
    ctx.fillStyle = '#dcebf2';
    ctx.font = 'bold 11px "Arial Narrow",Arial,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD MOVE · MOUSE AIM · CLICK PASS · E THROUGH BALL · HOLD CLICK / K SHOOT · SHIFT SPRINT / PRESS · Q SWITCH · P PAUSE · R RESTART', 640, 708);
  }

  if (!state.charging) return;
  const owner = ballOwner(state);
  if (!owner) return;
  const c = proj(owner.x, owner.y);
  const y = c.y - 59 * c.s;

  ctx.fillStyle = 'rgba(5,19,31,.88)';
  ctx.beginPath(); ctx.roundRect(c.x - 35, y, 70, 10, 3); ctx.fill();
  ctx.fillStyle = state.charge > .8 ? '#ff6a4d' : AMBER;
  ctx.beginPath(); ctx.roundRect(c.x - 33, y + 2, 66 * state.charge, 6, 2); ctx.fill();

  ctx.strokeStyle = 'rgba(244,189,85,.7)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);
  ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(input.mouseX, input.mouseY); ctx.stroke();
  ctx.setLineDash([]);
}
function cutChip(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + w - 8, y); ctx.lineTo(x + w, y + 8);
  ctx.lineTo(x + w, y + h); ctx.lineTo(x + 8, y + h); ctx.lineTo(x, y + h - 8);
  ctx.closePath();
}
export function drawPlayerCard(ctx, state) {
  const active = state.players.find(p => p.id === state.activeId) || state.players.find(p => p.team === 'LAN');
  if (!active) return;
  const speed = Math.round(Math.hypot(active.vx || 0, active.vy || 0) * .11);
  const x = 12, y = STRIP_Y + 7;

  ctx.fillStyle = TEAM_HOME.shirt;
  cutChip(ctx, x, y, 42, 38); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 1.2;
  cutChip(ctx, x, y, 42, 38); ctx.stroke();

  ctx.fillStyle = 'rgba(244,189,85,.9)';
  ctx.save(); cutChip(ctx, x, y, 42, 38); ctx.clip();
  ctx.translate(x + 4, y + 2); ctx.rotate(-.65); ctx.fillRect(0, 13, 42, 5); ctx.restore();

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 21px "Arial Narrow",Arial,sans-serif';
  ctx.textAlign = 'center'; ctx.fillText(String(active.number), x + 21, y + 28);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px "Arial Narrow",Arial,sans-serif';
  ctx.fillText(`#${active.number}  ${active.role}`, 64, STRIP_Y + 22);
  ctx.fillStyle = '#91afbd';
  ctx.font = 'bold 10px "Arial Narrow",Arial,sans-serif';
  const action = active.hasBall ? 'ON THE BALL' : 'LANE RUN';
  const combo = state.combo && state.combo.count >= 2 ? ` · COMBO ×${state.combo.count}` : '';
  ctx.fillText(`${speed} KM/H · ${action}${combo}`, 64, STRIP_Y + 40);

  const bx = 247;
  ctx.fillStyle = '#9db8c5';
  ctx.font = 'bold 9px "Arial Narrow",Arial,sans-serif';
  ctx.fillText('STAMINA', bx, STRIP_Y + 18);
  ctx.fillText('SHOT', bx, STRIP_Y + 39);

  ctx.fillStyle = 'rgba(255,255,255,.13)';
  ctx.fillRect(bx + 54, STRIP_Y + 11, 101, 7);
  ctx.fillRect(bx + 54, STRIP_Y + 32, 101, 7);
  ctx.fillStyle = active.stamina > 30 ? '#82e9a8' : '#ff6a4d';
  ctx.fillRect(bx + 54, STRIP_Y + 11, 101 * Math.max(0, active.stamina) / 100, 7);
  ctx.fillStyle = AMBER;
  ctx.fillRect(bx + 54, STRIP_Y + 32, 101 * (state.charging ? state.charge : 0), 7);
}
export function drawRadar(ctx, state) {
  const rx = 1061, ry = STRIP_Y + 7, rw = 207, rh = 38;
  const g = ctx.createLinearGradient(rx, ry, rx + rw, ry + rh);
  g.addColorStop(0, '#0b4f36'); g.addColorStop(1, '#173e2d');
  ctx.fillStyle = g; ctx.fillRect(rx, ry, rw, rh);

  ctx.save();
  ctx.beginPath(); ctx.rect(rx, ry, rw, rh); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 7;
  for (let i = -rh; i < rw + rh; i += 25) {
    ctx.beginPath(); ctx.moveTo(rx + i, ry); ctx.lineTo(rx + i - rh, ry + rh); ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1;
  ctx.strokeRect(rx, ry, rw, rh);
  ctx.beginPath(); ctx.moveTo(rx + rw / 2, ry); ctx.lineTo(rx + rw / 2, ry + rh); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(rx + rw / 2, ry + rh / 2, 11, 6.5, 0, 0, Math.PI * 2); ctx.stroke();

  const px = x => rx + 3 + (x - PITCH.x) / PITCH.width * (rw - 6);
  const py = y => ry + 2 + (y - PITCH.y) / PITCH.height * (rh - 4);
  for (const p of state.players) {
    if (p.sentOff) continue;
    ctx.fillStyle = p.team === 'LAN' ? '#12c9b8' : '#ff6a4d';
    ctx.beginPath(); ctx.arc(px(p.x), py(p.y), p.id === state.activeId ? 3.4 : 2.4, 0, Math.PI * 2); ctx.fill();
    if (p.id === state.activeId) {
      ctx.strokeStyle = AMBER; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(px(p.x), py(p.y), 4.8, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(px(state.ball.x), py(state.ball.y), 2.8, 0, Math.PI * 2); ctx.fill();
}