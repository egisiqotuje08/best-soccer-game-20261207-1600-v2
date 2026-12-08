// The ball for LANEWARD: spinning pentagon ball with shadow, height arc and speed trail,
// so a pass travelling and a shot rising read clearly even in a still frame.

import { BALL, clamp } from './config.js';

export function drawBall(ctx, state) {
  const b = state.ball;
  const speed = Math.hypot(b.vx, b.vy);
  const isShot = Boolean(b.shotBy);
  // Tapered motion streak: amber-hot for a shot, cool white for a pass, so travel reads in a still.
  ctx.lineCap = 'round';
  for (let i = 1; i < b.trail.length; i++) {
    const t0 = b.trail[i - 1], t1 = b.trail[i], f = i / b.trail.length;
    ctx.strokeStyle = isShot ? `rgba(255,190,80,${0.1 + f * 0.5})` : `rgba(210,245,255,${0.1 + f * 0.42})`;
    ctx.lineWidth = 2 + f * (isShot ? 16 : 10);
    ctx.beginPath(); ctx.moveTo(t0.x, t0.y - t0.z * 0.55); ctx.lineTo(t1.x, t1.y - t1.z * 0.55); ctx.stroke();
  }
  // Shadow stays on the turf: it shrinks, fades and drifts as the ball rises, with a drop line.
  const shadowScale = clamp(1 - b.z / 240, 0.32, 1);
  const shadowAlpha = clamp(0.52 - b.z / 420, 0.18, 0.52);
  const shX = b.x + b.z * 0.16, shY = b.y + 6 + b.z * 0.04;
  ctx.fillStyle = `rgba(0,0,0,${shadowAlpha * 0.5})`; ctx.beginPath(); ctx.ellipse(shX, shY, BALL.radius * shadowScale * 1.5, 7 * shadowScale, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(0,0,0,${shadowAlpha})`; ctx.beginPath(); ctx.ellipse(shX, shY, BALL.radius * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2); ctx.fill();
  // Replay ghosts: earlier positions of a shot stay faintly on screen, so the rise reads as a sequence.
  if (isShot && b.trail.length > 18) {
    for (const gi of [5, 11, 17]) {
      const g = b.trail[gi];
      ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.beginPath(); ctx.arc(g.x, g.y - g.z * 0.55, BALL.radius * 0.82, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(27,27,27,0.4)'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  const by = b.y - b.z * 0.55, r = BALL.radius * (1 + b.z / 420) * (1 + Math.min(0.22, speed / 4200));
  if (b.z > 26) {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(b.x, by + r * 0.6); ctx.lineTo(shX, shY); ctx.stroke(); ctx.setLineDash([]);
  }
  // A soft halo keeps the ball trackable at full-pitch zoom, in motion and at rest.
  const glow = ctx.createRadialGradient(b.x, by, r * 0.4, b.x, by, r * 1.9);
  glow.addColorStop(0, 'rgba(255,255,255,0.34)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(b.x, by, r * 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x, by, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 3.6; ctx.stroke();
  // Panel pattern wound by the ball's spin, plus a curved spin arc when it is travelling fast.
  const phase = b.spinPhase || 0;
  ctx.fillStyle = '#1b1b1b';
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + phase; ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * r * 0.55, by + Math.sin(a) * r * 0.55, r * 0.22, 0, Math.PI * 2); ctx.fill(); }
  ctx.beginPath(); ctx.arc(b.x, by, r * 0.3, 0, Math.PI * 2); ctx.fill();
  if (speed > 280) {
    const dir = (b.spin || 1) >= 0 ? 1 : -1;
    ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(b.x, by, r + 6, phase * dir, phase * dir + 2.1 * dir, dir < 0); ctx.stroke();
    const hx = b.x + Math.cos(phase * dir + 2.1 * dir) * (r + 6), hy = by + Math.sin(phase * dir + 2.1 * dir) * (r + 6);
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(hx, hy, 3.4, 0, Math.PI * 2); ctx.fill();
    // Speed chevrons trailing the ball along its line of travel.
    const ux = b.vx / speed, uy = b.vy / speed;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
    for (const back of [r + 12, r + 22]) {
      const cx = b.x - ux * back, cy = by - uy * back;
      ctx.beginPath(); ctx.moveTo(cx - uy * 6 - ux * 5, cy + ux * 6 - uy * 5); ctx.lineTo(cx + ux * 4, cy + uy * 4); ctx.lineTo(cx + uy * 6 - ux * 5, cy - ux * 6 - uy * 5); ctx.stroke();
    }
  }
}
