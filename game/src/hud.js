// Slim match-centre strip: compact active-player card, one stamina bar and tucked radar.
export const HUD_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { PITCH, TEAM_HOME } from './config.js';
import { ballOwner } from './state.js';
import { proj } from './projection.js';

export const STRIP_Y = 676, STRIP_H = 44;
const AMBER = '#f4bd55';

export function drawHud(ctx, state, input) {
  if (state.phase === 'menu' || state.paused) {
    ctx.fillStyle = 'rgba(5,19,31,.96)';
    ctx.fillRect(0, 692, 1280, 28);
    ctx.fillStyle = AMBER;
    ctx.fillRect(0, 692, 1280, 2);
    ctx.fillStyle = '#dcebf2';
    ctx.font = 'bold 10px "Arial Narrow",Arial,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD MOVE · MOUSE AIM · CLICK PASS · E THROUGH BALL · HOLD CLICK / K SHOOT · SHIFT SPRINT / PRESS · Q SWITCH · P PAUSE · R RESTART', 640, 710);
  }

  if (!state.charging) return;
  const owner = ballOwner(state);
  if (!owner) return;
  const c = proj(owner.x, owner.y);
  const y = c.y - 59 * c.s;

  ctx.fillStyle = 'rgba(5,19,31,.88)';
  ctx.beginPath();
  ctx.roundRect(c.x - 35, y, 70, 10, 3);
  ctx.fill();
  ctx.fillStyle = state.charge > .8 ? '#ff6a4d' : AMBER;
  ctx.beginPath();
  ctx.roundRect(c.x - 33, y + 2, 66 * state.charge, 6, 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(244,189,85,.7)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(c.x, c.y);
  ctx.lineTo(input.mouseX, input.mouseY);
  ctx.stroke();
  ctx.setLineDash([]);
}

function cutChip(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w - 7, y);
  ctx.lineTo(x + w, y + 7);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + 7, y + h);
  ctx.lineTo(x, y + h - 7);
  ctx.closePath();
}

export function drawPlayerCard(ctx, state) {
  const active = state.players.find(p => p.id === state.activeId) ||
    state.players.find(p => p.team === 'LAN');
  if (!active) return;

  const x = 12;
  const y = STRIP_Y + 5;

  ctx.fillStyle = TEAM_HOME.shirt;
  cutChip(ctx, x, y, 36, 34);
  ctx.fill();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 1.2;
  cutChip(ctx, x, y, 36, 34);
  ctx.stroke();

  ctx.fillStyle = 'rgba(244,189,85,.95)';
  ctx.save();
  cutChip(ctx, x, y, 36, 34);
  ctx.clip();
  ctx.translate(x + 2, y);
  ctx.rotate(-.65);
  ctx.fillRect(0, 12, 40, 5);
  ctx.restore();

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px "Arial Narrow",Arial,sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(active.number), x + 18, y + 24);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px "Arial Narrow",Arial,sans-serif';
  ctx.fillText(`#${active.number}  ${active.role}`, 58, STRIP_Y + 18);

  const combo = state.combo && state.combo.count >= 2 ? `  ·  COMBO ×${state.combo.count}` : '';
  ctx.fillStyle = '#91afbd';
  ctx.font = 'bold 9px "Arial Narrow",Arial,sans-serif';
  ctx.fillText(`${active.hasBall ? 'ON THE BALL' : 'LANE RUN'}${combo}`, 58, STRIP_Y + 33);

  const bx = 214;
  const by = STRIP_Y + 13;
  ctx.fillStyle = '#9db8c5';
  ctx.font = 'bold 9px "Arial Narrow",Arial,sans-serif';
  ctx.fillText('STAMINA', bx, by + 6);

  ctx.fillStyle = 'rgba(255,255,255,.13)';
  ctx.beginPath();
  ctx.roundRect(bx + 50, by, 126, 8, 4);
  ctx.fill();

  ctx.fillStyle = active.stamina > 30 ? '#82e9a8' : '#ff6a4d';
  ctx.beginPath();
  ctx.roundRect(bx + 50, by, 126 * Math.max(0, active.stamina) / 100, 8, 4);
  ctx.fill();
}

export function drawRadar(ctx, state) {
  // Smaller, unframed radar tucked into the strip's right end.
  const rx = 1110, ry = STRIP_Y + 7, rw = 156, rh = 30;

  ctx.fillStyle = 'rgba(13,83,55,.68)';
  ctx.fillRect(rx, ry, rw, rh);

  ctx.save();
  ctx.beginPath();
  ctx.rect(rx, ry, rw, rh);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,.06)';
  ctx.lineWidth = 6;
  for (let i = -rh; i < rw + rh; i += 23) {
    ctx.beginPath();
    ctx.moveTo(rx + i, ry);
    ctx.lineTo(rx + i - rh, ry + rh);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,.34)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(rx + rw / 2, ry);
  ctx.lineTo(rx + rw / 2, ry + rh);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(rx + rw / 2, ry + rh / 2, 8, 5, 0, 0, Math.PI * 2);
  ctx.stroke();

  const px = x => rx + 2 + (x - PITCH.x) / PITCH.width * (rw - 4);
  const py = y => ry + 2 + (y - PITCH.y) / PITCH.height * (rh - 4);

  for (const p of state.players) {
    if (p.sentOff) continue;
    ctx.fillStyle = p.team === 'LAN' ? '#12c9b8' : '#ff6a4d';
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), p.id === state.activeId ? 3 : 2, 0, Math.PI * 2);
    ctx.fill();
    if (p.id === state.activeId) {
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px(p.x), py(p.y), 4.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(px(state.ball.x), py(state.ball.y), 2.4, 0, Math.PI * 2);
  ctx.fill();
}