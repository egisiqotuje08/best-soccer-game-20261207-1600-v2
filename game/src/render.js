// Rendering: players, ball, passing lanes, officials and rain — HUD pieces live in their own files.
// Figures are drawn through the broadcast projection at camera scale: bigger, shaded kits with
// varied hair and skin, long floodlight shadows, and a keeper dive that fills its corner.
export const RENDER_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { BALL, PITCH, TEAM_AWAY, TEAM_HOME, clamp } from './config.js';
import { ballOwner, offsideLineX } from './state.js';
import { visibleLanes } from './passing.js';
import { drawCrowd } from './effects.js';
import { drawPitch } from './pitch-render.js';
import { proj, projLine } from './projection.js';
import { drawFeatureStrip, drawScoreboard } from './scoreboard.js';
import { drawHud, drawPlayerCard, drawRadar } from './hud.js';
import { drawBanner, drawHeadline, drawTicker } from './ticker.js';
import { drawFullTime, drawMenu } from './screens.js';

export { drawPitch, drawScoreboard, drawFeatureStrip, drawHud, drawPlayerCard, drawRadar, drawTicker, drawHeadline, drawBanner, drawMenu, drawFullTime };

const SKINS = ['#f2c79b', '#c98a5e', '#8a5a3b', '#f8dcc0', '#a06a42'];
const HAIRS = ['#241a12', '#3a2a1c', '#6b4a2a', '#141414', '#8a6a3a', '#2c2c34'];
function lookOf(p) {
  const n = p.number + (p.team === 'PRE' ? 7 : 0);
  return { skin: SKINS[n % SKINS.length], hair: HAIRS[(n * 3 + 1) % HAIRS.length], style: n % 3 };
}

export function drawPlayer(ctx, p, state, time) {
  const team = p.team === 'LAN' ? TEAM_HOME : TEAM_AWAY;
  const isGk = p.role === 'GK';
  const shirt = isGk ? (p.team === 'LAN' ? '#ffd166' : '#8a6cff') : team.shirt;
  const shirtDark = isGk ? (p.team === 'LAN' ? '#d9a514' : '#5a3fd6') : team.shirtDark;
  const { skin, hair, style } = lookOf(p);
  const c = proj(p.x, p.y);
  const s = c.s;
  const bounce = (p.celebrate > 0 ? Math.abs(Math.sin(time * 10 + p.number)) * 9 : 0) * s;
  const speed = Math.hypot(p.vx, p.vy);
  const runPhase = time * 11 + p.number * 1.7;
  const stride = (speed > 20 ? Math.sin(runPhase) * 7 : 0) * s;
  // Long soft shadow thrown toward the camera by the far floodlights.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(c.x + 6 * s, c.y + 24 * s, 23 * s, 6.5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(c.x + 10 * s, c.y + 27 * s, 30 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
  if (p.dive) {
    // Full-stretch dive: torso launched diagonally, gloves reaching past the head, legs trailing.
    const dir = p.diveDir || 1;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(dir * -0.42);
    ctx.scale(dir * s, s);
    ctx.lineCap = 'round';
    // Trailing legs with socks and boots.
    ctx.strokeStyle = skin; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-8, 6); ctx.lineTo(-30, 13); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(-26, 22); ctx.stroke();
    ctx.strokeStyle = '#f4f6f8'; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(-24, 11.5); ctx.lineTo(-33, 14.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-21, 19); ctx.lineTo(-29, 24.5); ctx.stroke();
    ctx.fillStyle = '#14181d'; ctx.fillRect(-38, 12, 7, 3.6); ctx.fillRect(-34, 22.5, 7, 3.6);
    // Torso: shaded keeper shirt with a white chest band and the number on the back.
    const tg = ctx.createLinearGradient(-14, -12, 18, 10);
    tg.addColorStop(0, shirt); tg.addColorStop(1, shirtDark);
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.roundRect(-14, -11, 32, 22, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(-14, -11, 32, 4.5);
    ctx.font = 'bold 17px Arial'; ctx.textAlign = 'center';
    ctx.strokeStyle = '#10222e'; ctx.lineWidth = 4;
    ctx.strokeText(String(p.number), 2, 6);
    ctx.fillStyle = '#ffffff'; ctx.fillText(String(p.number), 2, 6);
    // Arms stretched to the ball, white gloves at full reach.
    ctx.strokeStyle = skin; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(14, -6); ctx.lineTo(38, -15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(34, -4); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(42, -17, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(38, -4, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(16,34,46,0.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(42, -17, 6.5, 0, Math.PI * 2); ctx.stroke();
    // Head turned toward the ball.
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(20, -9, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(19, -12, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  const baseY = c.y - bounce;
  // Legs: skin, socks, boots — stride opens with speed.
  ctx.lineCap = 'round';
  ctx.strokeStyle = skin; ctx.lineWidth = 6 * s;
  ctx.beginPath(); ctx.moveTo(c.x - 5.5 * s, baseY + 9 * s); ctx.lineTo(c.x - 6.5 * s + stride, baseY + 16 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(c.x + 5.5 * s, baseY + 9 * s); ctx.lineTo(c.x + 6.5 * s - stride, baseY + 16 * s); ctx.stroke();
  ctx.strokeStyle = team.socks; ctx.lineWidth = 5.5 * s;
  ctx.beginPath(); ctx.moveTo(c.x - 6.5 * s + stride, baseY + 15 * s); ctx.lineTo(c.x - 6.5 * s + stride * 1.25, baseY + 22 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(c.x + 6.5 * s - stride, baseY + 15 * s); ctx.lineTo(c.x + 6.5 * s - stride * 1.25, baseY + 22 * s); ctx.stroke();
  ctx.fillStyle = '#14181d';
  ctx.fillRect(c.x - 10 * s + stride * 1.25, baseY + 21 * s, 7 * s, 3.4 * s);
  ctx.fillRect(c.x + 3 * s - stride * 1.25, baseY + 21 * s, 7 * s, 3.4 * s);
  // Shorts and shaded shirt with sleeves: a gradient body, darker side panels, team chest band.
  ctx.fillStyle = team.shorts; ctx.fillRect(c.x - 14.5 * s, baseY + 3 * s, 29 * s, 11 * s);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(c.x - 14.5 * s, baseY + 11 * s, 29 * s, 3 * s);
  const grad = ctx.createLinearGradient(c.x - 19 * s, baseY - 20 * s, c.x + 19 * s, baseY + 6 * s);
  grad.addColorStop(0, shirt); grad.addColorStop(0.55, shirt); grad.addColorStop(1, shirtDark);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(c.x - 19 * s, baseY - 20 * s, 38 * s, 25 * s, 8 * s); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2 * s; ctx.stroke();
  ctx.strokeStyle = 'rgba(8,30,40,0.55)'; ctx.lineWidth = 1 * s; ctx.stroke();
  // Sleeves angled with the run, arms swinging against the stride.
  ctx.strokeStyle = shirtDark; ctx.lineWidth = 6.5 * s;
  ctx.beginPath(); ctx.moveTo(c.x - 17 * s, baseY - 14 * s); ctx.lineTo(c.x - 22 * s - stride * 0.5, baseY - 3 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(c.x + 17 * s, baseY - 14 * s); ctx.lineTo(c.x + 22 * s + stride * 0.5, baseY - 3 * s); ctx.stroke();
  ctx.strokeStyle = skin; ctx.lineWidth = 4.5 * s;
  ctx.beginPath(); ctx.moveTo(c.x - 22 * s - stride * 0.5, baseY - 3 * s); ctx.lineTo(c.x - 23 * s - stride * 0.7, baseY + 3 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(c.x + 22 * s + stride * 0.5, baseY - 3 * s); ctx.lineTo(c.x + 23 * s + stride * 0.7, baseY + 3 * s); ctx.stroke();
  if (!isGk) {
    ctx.fillStyle = p.team === 'LAN' ? '#ffd166' : '#ffffff';
    ctx.fillRect(c.x - 19 * s, baseY - 10 * s, 38 * s, 5 * s); // chest band names the side at a glance
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(c.x - 19 * s, baseY - 20 * s, 38 * s, 4 * s);
  }
  // Head with hair variety: cropped, swept, or shaved by shirt number.
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(c.x, baseY - 26 * s, 10.5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hair;
  if (style === 0) { ctx.beginPath(); ctx.arc(c.x, baseY - 29.5 * s, 9 * s, Math.PI, Math.PI * 2); ctx.fill(); }
  else if (style === 1) { ctx.beginPath(); ctx.ellipse(c.x + 1.5 * s, baseY - 30 * s, 9.5 * s, 6 * s, -0.25, Math.PI, Math.PI * 2); ctx.fill(); }
  else { ctx.beginPath(); ctx.arc(c.x, baseY - 30.5 * s, 8 * s, Math.PI * 1.05, Math.PI * 1.95); ctx.fill(); }
  // Number: large, outlined, readable at sheet size.
  ctx.font = `bold ${Math.round(23 * s)}px Arial`; ctx.textAlign = 'center';
  ctx.strokeStyle = '#10222e'; ctx.lineWidth = 5.5 * s;
  ctx.strokeText(String(p.number), c.x, baseY + 1 * s);
  ctx.fillStyle = team.number; ctx.fillText(String(p.number), c.x, baseY + 1 * s);
  if (p.id === state.activeId && p.team === 'LAN') {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.ellipse(c.x, c.y + 16 * s, 27 * s, 10 * s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.moveTo(c.x, baseY - 38 * s); ctx.lineTo(c.x - 7.5 * s, baseY - 48 * s); ctx.lineTo(c.x + 7.5 * s, baseY - 48 * s); ctx.fill();
  }
  if (p.hasBall || p.id === state.activeId) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(c.x - 20 * s, c.y + 29 * s, 40 * s, 6 * s);
    ctx.fillStyle = p.stamina > 30 ? '#7CFC9B' : '#ff5d47'; ctx.fillRect(c.x - 20 * s, c.y + 29 * s, 40 * s * (p.stamina / 100), 6 * s);
  }
}
export function drawBall(ctx, state) {
  const b = state.ball;
  const speed = Math.hypot(b.vx, b.vy);
  const isShot = Boolean(b.shotBy);
  const isCorner = Boolean(b.cornerFlight);
  const c = proj(b.x, b.y);
  ctx.lineCap = 'round';
  for (let i = 1; i < b.trail.length; i++) {
    const t0 = b.trail[i - 1], t1 = b.trail[i], f = i / b.trail.length;
    const p0 = proj(t0.x, t0.y), p1 = proj(t1.x, t1.y);
    ctx.strokeStyle = isShot || isCorner ? `rgba(255,190,80,${0.20 + f * 0.5})` : `rgba(210,245,255,${0.05 + f * 0.3})`;
    ctx.lineWidth = (3 + f * (isShot || isCorner ? 15 : 6)) * c.s;
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y - t0.z * 0.55 * p0.s); ctx.lineTo(p1.x, p1.y - t1.z * 0.55 * p1.s); ctx.stroke();
  }
  const shadowScale = clamp(1 - b.z / 170, 0.22, 1);
  const shadowAlpha = clamp(0.42 - b.z / 340, 0.10, 0.42);
  const shX = c.x + b.z * 0.22 * c.s, shY = c.y + 7 * c.s + b.z * 0.05 * c.s;
  ctx.fillStyle = `rgba(0,0,0,${shadowAlpha * 0.5})`; ctx.beginPath(); ctx.ellipse(shX, shY, BALL.radius * shadowScale * 1.6 * c.s, 7 * shadowScale * c.s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(0,0,0,${shadowAlpha})`; ctx.beginPath(); ctx.ellipse(shX, shY, BALL.radius * shadowScale * c.s, 5 * shadowScale * c.s, 0, 0, Math.PI * 2); ctx.fill();
  const by = c.y - b.z * 0.55 * c.s, r = BALL.radius * (1 + b.z / 250) * c.s;
  if (b.z > 22) {
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(c.x, by + r * 0.6); ctx.lineTo(shX, shY); ctx.stroke(); ctx.setLineDash([]);
  }
  if (isShot || isCorner || speed > 280) {
    const halo = ctx.createRadialGradient(c.x, by, r * 0.4, c.x, by, r * 2.3);
    halo.addColorStop(0, 'rgba(255,209,102,0.5)'); halo.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(c.x, by, r * 2.3, 0, Math.PI * 2); ctx.fill();
  }
  const ballGrad = ctx.createRadialGradient(c.x - r * 0.35, by - r * 0.35, r * 0.2, c.x, by, r);
  ballGrad.addColorStop(0, '#ffffff'); ballGrad.addColorStop(1, '#cfd8de');
  ctx.fillStyle = ballGrad; ctx.beginPath(); ctx.arc(c.x, by, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#14181d'; ctx.lineWidth = 2.6; ctx.stroke();
  const phase = b.spinPhase || 0;
  ctx.fillStyle = '#1b1b1b';
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + phase; ctx.beginPath(); ctx.arc(c.x + Math.cos(a) * r * 0.55, by + Math.sin(a) * r * 0.55, r * 0.22, 0, Math.PI * 2); ctx.fill(); }
  ctx.beginPath(); ctx.arc(c.x, by, r * 0.3, 0, Math.PI * 2); ctx.fill();
  if (speed > 280) {
    const dir = (b.spin || 1) >= 0 ? 1 : -1;
    ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(c.x, by, r + 6, phase * dir, phase * dir + 2.1 * dir, dir < 0); ctx.stroke();
    const hx = c.x + Math.cos(phase * dir + 2.1 * dir) * (r + 6), hy = by + Math.sin(phase * dir + 2.1 * dir) * (r + 6);
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(hx, hy, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  if (b.z >= 48 && (isShot || isCorner)) {
    const tag = isCorner ? 'CORNER DELIVERY' : 'BALL RISING';
    ctx.font = 'bold 16px Arial';
    const tw = ctx.measureText(tag).width + 24;
    const tx = clamp(c.x - tw - r - 8, 8, 1280 - tw - 8), ty = by - r - 30;
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.roundRect(tx, ty, tw, 26, 7); ctx.fill();
    ctx.strokeStyle = '#123524'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#123524'; ctx.textAlign = 'center'; ctx.fillText(tag, tx + tw / 2, ty + 18);
  }
}
export function drawLanes(ctx, state) {
  if (state.combo.ribbon.length > 1 && state.phase !== 'menu' && state.phase !== 'fulltime') {
    // The combo ribbon glows: a wide soft underlay, then the bright core the eye follows.
    for (const [w, style] of [[11, 'rgba(255,209,102,0.28)'], [5.5, 'rgba(255,209,102,0.92)']]) {
      ctx.strokeStyle = style; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
      const pts = state.combo.ribbon.map((pt) => proj(pt.x, pt.y));
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      ctx.stroke();
    }
    for (const pt of state.combo.ribbon) { const p = proj(pt.x, pt.y); ctx.fillStyle = 'rgba(255,209,102,0.95)'; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill(); }
  }
  const owner = ballOwner(state);
  if (!owner || owner.team !== 'LAN' || state.phase !== 'play') {
    const shooter = state.players.find((p) => p.id === state.ball.shotBy);
    if (shooter && shooter.team === 'LAN' && state.phase === 'play') {
      const mates = state.players.filter((p) => p.team === 'LAN' && p.id !== shooter.id && p.role !== 'GK')
        .sort((a, b) => Math.hypot(a.x - shooter.x, a.y - shooter.y) - Math.hypot(b.x - shooter.x, b.y - shooter.y)).slice(0, 2);
      const sp = proj(shooter.x, shooter.y);
      for (const mate of mates) {
        const mp = proj(mate.x, mate.y);
        ctx.strokeStyle = 'rgba(124,252,155,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(sp.x, sp.y); ctx.lineTo(mp.x, mp.y); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(mp.x, mp.y, 10, 0, Math.PI * 2); ctx.stroke();
      }
    }
    return;
  }
  const op = proj(owner.x, owner.y);
  for (const lane of visibleLanes(state, owner)) {
    const lp = proj(lane.lead.x, lane.lead.y);
    ctx.strokeStyle = lane.openness > 0.55 ? 'rgba(124,252,155,0.85)' : 'rgba(255,209,102,0.65)';
    ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(op.x, op.y); ctx.lineTo(lp.x, lp.y); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(lp.x, lp.y, 9, 0, Math.PI * 2); ctx.stroke();
  }
}
export function drawOffsideLine(ctx, state) {
  if (state.setPiece) return;
  const owner = ballOwner(state);
  const shooter = state.players.find((p) => p.id === state.ball.shotBy);
  const attacking = owner ? owner.team : shooter ? shooter.team : state.lastTouch;
  const inAttackingHalf = attacking === 'LAN' ? state.ball.x > 640 : state.ball.x < 640;
  if (!inAttackingHalf && state.phase !== 'offside') return;
  const lineX = state.phase === 'offside' && state.offsideCall ? state.offsideCall.x : offsideLineX(state, attacking);
  ctx.strokeStyle = state.phase === 'offside' ? 'rgba(255,93,71,0.95)' : 'rgba(255,209,102,0.85)';
  ctx.lineWidth = 3.5; ctx.setLineDash([10, 7]);
  ctx.beginPath(); projLine(ctx, lineX, PITCH.y, lineX, PITCH.y + PITCH.height, 12); ctx.stroke(); ctx.setLineDash([]);
  const top = proj(lineX, PITCH.y);
  ctx.fillStyle = state.phase === 'offside' ? '#ff5d47' : '#ffd166';
  ctx.beginPath(); ctx.moveTo(top.x, top.y - 2); ctx.lineTo(top.x - 10, top.y - 16); ctx.lineTo(top.x + 10, top.y - 16); ctx.fill();
  if (state.phase !== 'offside') return;
  ctx.font = 'bold 16px Arial'; ctx.textAlign = 'center';
  const label = 'OFFSIDE';
  const lw = ctx.measureText(label).width + 22;
  const labelX = clamp(top.x, 90 + lw / 2, 1190 - lw / 2);
  ctx.fillStyle = 'rgba(4,18,28,0.85)'; ctx.fillRect(labelX - lw / 2, top.y + 10, lw, 25);
  ctx.strokeStyle = '#ff5d47'; ctx.lineWidth = 1.5; ctx.strokeRect(labelX - lw / 2, top.y + 10, lw, 25);
  ctx.fillStyle = '#ff5d47'; ctx.fillText(label, labelX, top.y + 28);
}
function drawOfficialFigure(ctx, x, y, flagUp) {
  const c = proj(x, y), s = c.s * 0.82;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(c.x + 3 * s, c.y + 17 * s, 14 * s, 4.5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14181d'; ctx.fillRect(c.x - 7 * s, c.y + 2 * s, 14 * s, 8 * s);
  ctx.beginPath(); ctx.roundRect(c.x - 10 * s, c.y - 11 * s, 20 * s, 15 * s, 5 * s); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(c.x + 3 * s, c.y - 8 * s, 4 * s, 5 * s);
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(c.x, c.y - 15 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(c.x, c.y - 17 * s, 5 * s, Math.PI, Math.PI * 2); ctx.fill();
  if (flagUp !== undefined) {
    const fx = c.x + 12 * s, topY = flagUp ? c.y - 30 * s : c.y - 8 * s;
    ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(fx, c.y + 4 * s); ctx.lineTo(fx, topY); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(fx, topY, 11 * s, 7 * s);
    ctx.fillStyle = '#ff5d47'; ctx.fillRect(fx, topY, 5.5 * s, 3.5 * s); ctx.fillRect(fx + 5.5 * s, topY + 3.5 * s, 5.5 * s, 3.5 * s);
  }
}
export function drawOfficials(ctx, state, time) {
  const ref = state.referee;
  drawOfficialFigure(ctx, ref.x, ref.y);
  const lanLine = offsideLineX(state, 'LAN'), preLine = offsideLineX(state, 'PRE');
  drawOfficialFigure(ctx, lanLine, PITCH.y + 22, state.phase === 'offside' && state.offsideCall && state.offsideCall.team === 'LAN');
  drawOfficialFigure(ctx, preLine, PITCH.y + PITCH.height - 22, state.phase === 'offside' && state.offsideCall && state.offsideCall.team === 'PRE');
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
  drawOffsideLine(ctx, state);
  drawBall(ctx, state);
  drawCrowd(ctx, state, time);
  drawRain(ctx, state, time);
  drawScoreboard(ctx, state);
  drawFeatureStrip(ctx, state);
  drawHud(ctx, state, input);
  if (state.phase !== 'menu') {
    drawTicker(ctx, state); // strip background first; chip and radar draw inside it
    drawPlayerCard(ctx, state);
    drawRadar(ctx, state);
    drawHeadline(ctx, state);
  }
  if (state.phase === 'menu') drawMenu(ctx, state);
  else if (state.phase === 'fulltime') drawFullTime(ctx, state);
  else drawBanner(ctx, state);
  if (state.paused && state.phase === 'play') {
    ctx.fillStyle = 'rgba(4,18,28,0.8)'; ctx.fillRect(490, 320, 300, 80);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 34px Arial'; ctx.textAlign = 'center'; ctx.fillText('PAUSED', 640, 370);
  }
}
