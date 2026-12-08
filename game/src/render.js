// Rendering: players, ball, passing lanes, officials and rain — HUD pieces live in their own files.
export const RENDER_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { BALL, PITCH, TEAM_AWAY, TEAM_HOME, clamp } from './config.js';
import { ballOwner, offsideLineX } from './state.js';
import { visibleLanes } from './passing.js';
import { drawCrowd } from './effects.js';
import { drawPitch } from './pitch-render.js';
import { drawFeatureStrip, drawScoreboard } from './scoreboard.js';
import { drawHud, drawPlayerCard, drawRadar } from './hud.js';
import { drawBanner, drawHeadline, drawTicker } from './ticker.js';
import { drawFullTime, drawMenu } from './screens.js';

export { drawPitch, drawScoreboard, drawFeatureStrip, drawHud, drawPlayerCard, drawRadar, drawTicker, drawHeadline, drawBanner, drawMenu, drawFullTime };
export function drawPlayer(ctx, p, state, time) {
  const team = p.team === 'LAN' ? TEAM_HOME : TEAM_AWAY;
  const isGk = p.role === 'GK';
  const shirt = isGk ? (p.team === 'LAN' ? '#ffd166' : '#7c5cff') : team.shirt;
  const shirtDark = isGk ? (p.team === 'LAN' ? '#d9a514' : '#5a3fd6') : team.shirtDark;
  const bounce = p.celebrate > 0 ? Math.abs(Math.sin(time * 10 + p.number)) * 9 : 0;
  const speed = Math.hypot(p.vx, p.vy);
  const runPhase = time * 11 + p.number * 1.7;
  const stride = speed > 20 ? Math.sin(runPhase) * 6 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.34)'; ctx.beginPath(); ctx.ellipse(p.x + 5, p.y + 21, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (p.dive) {
    const dir = p.diveDir || 1;
    ctx.strokeStyle = shirt; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + dir * 36, p.y - 22); ctx.stroke();
    ctx.strokeStyle = '#f2c79b'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(p.x + dir * 32, p.y - 20); ctx.lineTo(p.x + dir * 54, p.y - 36); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x + dir * 56, p.y - 37, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = team.shorts; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - dir * 26, p.y + 12); ctx.stroke();
    ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(p.x + dir * 13, p.y - 12, 8, 0, Math.PI * 2); ctx.fill();
    return;
  }
  ctx.strokeStyle = '#e8b98a'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(p.x - 5, p.y + 8 - bounce); ctx.lineTo(p.x - 6 + stride, p.y + 14 - bounce); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x + 5, p.y + 8 - bounce); ctx.lineTo(p.x + 6 - stride, p.y + 14 - bounce); ctx.stroke();
  ctx.strokeStyle = team.socks; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(p.x - 6 + stride, p.y + 13 - bounce); ctx.lineTo(p.x - 6 + stride * 1.2, p.y + 19 - bounce); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x + 6 - stride, p.y + 13 - bounce); ctx.lineTo(p.x + 6 - stride * 1.2, p.y + 19 - bounce); ctx.stroke();
  ctx.fillStyle = team.shorts; ctx.fillRect(p.x - 13.5, p.y + 3 - bounce, 27, 10);
  ctx.fillStyle = shirt;
  ctx.beginPath(); ctx.roundRect(p.x - 17.5, p.y - 18 - bounce, 35, 23, 7); ctx.fill();
  // A pale rim lifts every kit off the turf under the floodlights, so teams read at sheet size.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(8,30,40,0.5)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = shirtDark;
  for (const sx of [-12, -3, 6]) ctx.fillRect(p.x + sx, p.y - 17 - bounce, 4.5, 21);
  // One chest band names the side at a glance: Laneward gold, Pressford white, keepers plain.
  if (!isGk) { ctx.fillStyle = p.team === 'LAN' ? '#ffd166' : '#ffffff'; ctx.fillRect(p.x - 17.5, p.y - 9 - bounce, 35, 4.5); }
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fillRect(p.x - 17.5, p.y - 18 - bounce, 35, 3.5);
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(p.x, p.y - 24 - bounce, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a1c'; ctx.beginPath(); ctx.arc(p.x, p.y - 27.5 - bounce, 8.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.font = 'bold 22px Arial'; ctx.textAlign = 'center';
  ctx.strokeStyle = '#10222e'; ctx.lineWidth = 5;
  ctx.strokeText(String(p.number), p.x, p.y - 0.5 - bounce);
  ctx.fillStyle = team.number; ctx.fillText(String(p.number), p.x, p.y - 0.5 - bounce);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 5 - bounce); ctx.lineTo(p.x + Math.cos(p.facing) * 24, p.y - 5 - bounce + Math.sin(p.facing) * 24); ctx.stroke();
  if (p.id === state.activeId && p.team === 'LAN') {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 27, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(p.x, p.y - 36); ctx.lineTo(p.x - 7, p.y - 45); ctx.lineTo(p.x + 7, p.y - 45); ctx.fill();
  }
  if (p.hasBall || p.id === state.activeId) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(p.x - 19, p.y + 26, 38, 6);
    ctx.fillStyle = p.stamina > 30 ? '#7CFC9B' : '#ff5d47'; ctx.fillRect(p.x - 19, p.y + 26, 38 * (p.stamina / 100), 6);
  }
}
export function drawBall(ctx, state) {
  const b = state.ball;
  const speed = Math.hypot(b.vx, b.vy);
  const isShot = Boolean(b.shotBy);
  const isCorner = Boolean(b.cornerFlight);
  // Widened tapered streak: amber-hot and climbing for a rising shot or corner cross.
  ctx.lineCap = 'round';
  for (let i = 1; i < b.trail.length; i++) {
    const t0 = b.trail[i - 1], t1 = b.trail[i], f = i / b.trail.length;
    ctx.strokeStyle = isShot || isCorner ? `rgba(255,190,80,${0.20 + f * 0.5})` : `rgba(210,245,255,${0.05 + f * 0.3})`;
    ctx.lineWidth = 3 + f * (isShot || isCorner ? 15 : 6);
    ctx.beginPath(); ctx.moveTo(t0.x, t0.y - t0.z * 0.55); ctx.lineTo(t1.x, t1.y - t1.z * 0.55); ctx.stroke();
  }
  // Shadow stays on the turf: it shrinks hard, fades and drifts as the ball rises.
  const shadowScale = clamp(1 - b.z / 170, 0.22, 1);
  const shadowAlpha = clamp(0.42 - b.z / 340, 0.10, 0.42);
  const shX = b.x + b.z * 0.22, shY = b.y + 6 + b.z * 0.05;
  ctx.fillStyle = `rgba(0,0,0,${shadowAlpha * 0.5})`; ctx.beginPath(); ctx.ellipse(shX, shY, BALL.radius * shadowScale * 1.6, 7 * shadowScale, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(0,0,0,${shadowAlpha})`; ctx.beginPath(); ctx.ellipse(shX, shY, BALL.radius * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2); ctx.fill();
  const by = b.y - b.z * 0.55, r = BALL.radius * (1 + b.z / 250);
  if (b.z > 22) {
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(b.x, by + r * 0.6); ctx.lineTo(shX, shY); ctx.stroke(); ctx.setLineDash([]);
  }
  // A struck ball carries a warm halo so it reads at speed against the lit turf.
  if (isShot || isCorner || speed > 280) {
    const halo = ctx.createRadialGradient(b.x, by, r * 0.4, b.x, by, r * 2.3);
    halo.addColorStop(0, 'rgba(255,209,102,0.5)'); halo.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(b.x, by, r * 2.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x, by, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#14181d'; ctx.lineWidth = 2.6; ctx.stroke();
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
    const ux = b.vx / speed, uy = b.vy / speed;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
    for (const back of [r + 12, r + 22]) {
      const cx = b.x - ux * back, cy = by - uy * back;
      ctx.beginPath(); ctx.moveTo(cx - uy * 6 - ux * 5, cy + ux * 6 - uy * 5); ctx.lineTo(cx + ux * 4, cy + uy * 4); ctx.lineTo(cx + uy * 6 - ux * 5, cy - ux * 6 - uy * 5); ctx.stroke();
    }
  }
  if (b.z >= 48 && (isShot || isCorner)) {
    const tag = isCorner ? 'CORNER DELIVERY' : 'BALL RISING';
    ctx.font = 'bold 15px Arial';
    const tw = ctx.measureText(tag).width + 22;
    const tx = clamp(b.x - tw / 2, 8, 1280 - tw - 8), ty = by - r - 34;
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.roundRect(tx, ty, tw, 24, 7); ctx.fill();
    ctx.strokeStyle = '#123524'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#123524'; ctx.textAlign = 'center'; ctx.fillText(tag, tx + tw / 2, ty + 17);
  }
}
export function drawLanes(ctx, state) {
  // The combo ribbon (the passes that built this move) shows even while a shot flies.
  if (state.combo.ribbon.length > 1 && state.phase !== 'menu' && state.phase !== 'fulltime') {
    ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath();
    state.combo.ribbon.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)); ctx.stroke();
    for (const pt of state.combo.ribbon) { ctx.fillStyle = 'rgba(255,209,102,0.9)'; ctx.beginPath(); ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2); ctx.fill(); }
  }
  const owner = ballOwner(state);
  if (!owner || owner.team !== 'LAN' || state.phase !== 'play') {
    // While a LAN shot flies, faint lanes from the shooter mark the options he turned down.
    const shooter = state.players.find((p) => p.id === state.ball.shotBy);
    if (shooter && shooter.team === 'LAN' && state.phase === 'play') {
      const mates = state.players.filter((p) => p.team === 'LAN' && p.id !== shooter.id && p.role !== 'GK')
        .sort((a, b) => Math.hypot(a.x - shooter.x, a.y - shooter.y) - Math.hypot(b.x - shooter.x, b.y - shooter.y)).slice(0, 2);
      for (const mate of mates) {
        ctx.strokeStyle = 'rgba(124,252,155,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(shooter.x, shooter.y); ctx.lineTo(mate.x, mate.y); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(mate.x, mate.y, 10, 0, Math.PI * 2); ctx.stroke();
      }
    }
    return;
  }
  for (const lane of visibleLanes(state, owner)) {
    ctx.strokeStyle = lane.openness > 0.55 ? 'rgba(124,252,155,0.85)' : 'rgba(255,209,102,0.65)';
    ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(owner.x, owner.y); ctx.lineTo(lane.lead.x, lane.lead.y); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(lane.lead.x, lane.lead.y, 9, 0, Math.PI * 2); ctx.stroke();
  }
}
// The offside line tracks the second-last defender; its label reads at cover size.
export function drawOffsideLine(ctx, state) {
  if (state.setPiece) return; // set pieces suspend offside: the line would only mislead
  const owner = ballOwner(state);
  const shooter = state.players.find((p) => p.id === state.ball.shotBy);
  const attacking = owner ? owner.team : shooter ? shooter.team : state.lastTouch;
  const inAttackingHalf = attacking === 'LAN' ? state.ball.x > 640 : state.ball.x < 640;
  if (!inAttackingHalf && state.phase !== 'offside') return;
  const lineX = state.phase === 'offside' && state.offsideCall ? state.offsideCall.x : offsideLineX(state, attacking);
  ctx.strokeStyle = state.phase === 'offside' ? 'rgba(255,93,71,0.95)' : 'rgba(255,209,102,0.85)';
  ctx.lineWidth = 3.5; ctx.setLineDash([10, 7]);
  ctx.beginPath(); ctx.moveTo(lineX, PITCH.y); ctx.lineTo(lineX, PITCH.y + PITCH.height); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = state.phase === 'offside' ? '#ff5d47' : '#ffd166';
  ctx.beginPath(); ctx.moveTo(lineX, PITCH.y - 2); ctx.lineTo(lineX - 10, PITCH.y - 16); ctx.lineTo(lineX + 10, PITCH.y - 16); ctx.fill();
  // The line and its marker speak for themselves; a text label appears only on an offside call.
  if (state.phase !== 'offside') return;
  ctx.font = 'bold 16px Arial'; ctx.textAlign = 'center';
  const label = 'OFFSIDE';
  const lw = ctx.measureText(label).width + 22;
  const labelX = clamp(lineX, PITCH.x + lw / 2 + 4, PITCH.x + PITCH.width - lw / 2 - 4);
  ctx.fillStyle = 'rgba(4,18,28,0.85)'; ctx.fillRect(labelX - lw / 2, PITCH.y + 8, lw, 25);
  ctx.strokeStyle = state.phase === 'offside' ? '#ff5d47' : '#ffd166'; ctx.lineWidth = 1.5; ctx.strokeRect(labelX - lw / 2, PITCH.y + 8, lw, 25);
  ctx.fillStyle = state.phase === 'offside' ? '#ff5d47' : '#ffd166';
  ctx.fillText(label, labelX, PITCH.y + 26);
}
function drawOfficialFigure(ctx, x, y, time, flagUp) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 16, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14181d'; ctx.fillRect(x - 7, y + 2, 14, 8);
  ctx.beginPath(); ctx.roundRect(x - 10, y - 11, 20, 15, 5); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(x + 3, y - 8, 4, 5);
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(x, y - 15, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x, y - 17, 5, Math.PI, Math.PI * 2); ctx.fill();
  if (flagUp !== undefined) {
    const fx = x + 12, topY = flagUp ? y - 30 : y - 8;
    ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(fx, y + 4); ctx.lineTo(fx, topY); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(fx, topY, 11, 7);
    ctx.fillStyle = '#ff5d47'; ctx.fillRect(fx, topY, 5.5, 3.5); ctx.fillRect(fx + 5.5, topY + 3.5, 5.5, 3.5);
  }
}
export function drawOfficials(ctx, state, time) {
  const ref = state.referee;
  drawOfficialFigure(ctx, ref.x, ref.y, time);
  const lanLine = offsideLineX(state, 'LAN'), preLine = offsideLineX(state, 'PRE');
  // Linesmen patrol just inside the touchlines so neither figure is clipped by the frame.
  drawOfficialFigure(ctx, lanLine, PITCH.y + 20, time, state.phase === 'offside' && state.offsideCall && state.offsideCall.team === 'LAN');
  drawOfficialFigure(ctx, preLine, PITCH.y + PITCH.height - 20, time, state.phase === 'offside' && state.offsideCall && state.offsideCall.team === 'PRE');
}
export function drawRain(ctx, state, time) {
  if (state.weather !== 'rain') return;
  ctx.fillStyle = 'rgba(10,22,44,0.12)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.strokeStyle = 'rgba(190,220,255,0.42)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 240; i++) {
    const speed = 540 + (i % 5) * 95;
    const x = ((i * 197.3 + time * speed * 0.32) % 1400) - 60;
    const y = ((i * 89.7 + time * speed) % 780) - 30;
    ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 13);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,230,255,0.35)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 42; i++) {
    const phase = (time * 2.2 + i * 0.37) % 1;
    const sx = 110 + ((i * 263.7) % 1060), sy = 126 + ((i * 173.3) % 480);
    ctx.beginPath(); ctx.ellipse(sx, sy, 2 + phase * 6, 1 + phase * 2.4, 0, 0, Math.PI * 2); ctx.stroke();
  }
}
export function renderFrame(ctx, state, input, time) {
  drawPitch(ctx, state);
  drawLanes(ctx, state);
  const sorted = state.players.filter((p) => !p.sentOff).sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, state, time);
  drawOfficials(ctx, state, time);
  drawOffsideLine(ctx, state); // after officials so the label is never hidden behind a linesman
  drawBall(ctx, state);
  drawCrowd(ctx, state, time);
  drawRain(ctx, state, time);
  drawScoreboard(ctx, state);
  drawFeatureStrip(ctx, state);
  drawHud(ctx, state, input);
  drawPlayerCard(ctx, state);
  drawRadar(ctx, state);
  drawTicker(ctx, state);
  drawHeadline(ctx, state);
  if (state.phase === 'menu') drawMenu(ctx, state);
  else if (state.phase === 'fulltime') drawFullTime(ctx, state);
  else drawBanner(ctx, state);
  if (state.paused && state.phase === 'play') {
    ctx.fillStyle = 'rgba(4,18,28,0.8)'; ctx.fillRect(490, 320, 300, 80);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 34px Arial'; ctx.textAlign = 'center'; ctx.fillText('PAUSED', 640, 370);
  }
}
