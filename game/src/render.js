// Rendering: players, ball, passing lanes, officials and rain — HUD pieces live in their own files.
// Figures are side-profile sprites drawn through the broadcast projection at camera scale:
// striped kits, two-frame running legs, varied hair, long floodlight shadows, a keeper dive
// that fills its corner, and depth tags (name, press ring, stamina pips) over key players.
export const RENDER_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { BALL, PITCH, TEAM_AWAY, TEAM_HOME, clamp } from './config.js';
import { ballOwner, offsideLineX } from './state.js';
import { visibleLanes } from './passing.js';
import { drawCrowd } from './effects.js';
import { drawPitch, drawSponsorBoards } from './pitch-render.js';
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

// Kit stripes name the side at a glance: Laneward teal with a gold band, Pressford red
// with white stripes, keepers in their own colours with white gloves.
function kitStripes(p, isGk) {
  if (isGk) return [{ x: -8, w: 16, c: 'rgba(255,255,255,0.92)' }];
  if (p.team === 'LAN') return [{ x: -8, w: 16, c: '#ffd166' }];
  return [{ x: -5, w: 2.4, c: '#ffffff' }, { x: 2.2, w: 2.4, c: '#ffffff' }];
}
function facingDir(p) {
  if (Math.abs(p.vx) > 12) return Math.sign(p.vx);
  return Math.cos(p.facing || 0) >= 0 ? 1 : -1;
}
function drawHeadProfile(ctx, skin, hair, style, hx, hy, r) {
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(hx, hy, r, 0, Math.PI * 2); ctx.fill();
  // Nose bump sells the profile at small size.
  ctx.beginPath(); ctx.moveTo(hx + r * 0.82, hy - r * 0.1); ctx.lineTo(hx + r * 1.22, hy + r * 0.18); ctx.lineTo(hx + r * 0.78, hy + r * 0.34); ctx.fill();
  ctx.fillStyle = hair;
  if (style === 0) { // cropped cap over the crown and back
    ctx.beginPath(); ctx.arc(hx - r * 0.12, hy - r * 0.18, r * 0.98, Math.PI * 0.85, Math.PI * 2.05); ctx.fill();
    ctx.fillRect(hx - r * 1.02, hy - r * 0.5, r * 0.4, r * 0.9);
  } else if (style === 1) { // swept fringe with a tuft
    ctx.beginPath(); ctx.ellipse(hx - r * 0.05, hy - r * 0.55, r * 1.0, r * 0.62, -0.2, Math.PI, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx + r * 0.3, hy - r * 0.95); ctx.lineTo(hx + r * 0.95, hy - r * 1.35); ctx.lineTo(hx + r * 0.75, hy - r * 0.6); ctx.fill();
  } else { // bun at the back
    ctx.beginPath(); ctx.arc(hx - r * 0.1, hy - r * 0.25, r * 0.95, Math.PI * 0.9, Math.PI * 2.0); ctx.fill();
    ctx.beginPath(); ctx.arc(hx - r * 0.95, hy - r * 0.45, r * 0.42, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(20,14,8,0.9)';
  ctx.beginPath(); ctx.arc(hx + r * 0.45, hy - r * 0.05, Math.max(0.9, r * 0.11), 0, Math.PI * 2); ctx.fill();
}

export function drawPlayer(ctx, p, state, time) {
  const team = p.team === 'LAN' ? TEAM_HOME : TEAM_AWAY;
  const isGk = p.role === 'GK';
  const shirt = isGk ? (p.team === 'LAN' ? '#ffd166' : '#8a6cff') : team.shirt;
  const shirtDark = isGk ? (p.team === 'LAN' ? '#d9a514' : '#5a3fd6') : team.shirtDark;
  const { skin, hair, style } = lookOf(p);
  const c = proj(p.x, p.y);
  const s = c.s;
  const dir = facingDir(p);
  const speed = Math.hypot(p.vx, p.vy);
  const running = speed > 20;
  const phase = Math.sin(time * 11 + p.number * 1.7);
  const bounce = (p.celebrate > 0 ? Math.abs(Math.sin(time * 10 + p.number)) * 8 : running ? Math.abs(Math.cos(time * 11 + p.number * 1.7)) * 1.6 : 0);
  // Long soft shadow thrown toward the camera by the far floodlights.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(c.x + 6 * s, c.y + 24 * s, 23 * s, 6.5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(c.x + 10 * s, c.y + 27 * s, 30 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
  if (p.id === state.activeId && p.team === 'LAN') {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.ellipse(c.x, c.y + 22 * s, 26 * s, 9.5 * s, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.save();
  ctx.translate(c.x, c.y + 26 * s - bounce * s);
  ctx.scale(dir * s * 1.1, s * 1.1);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (p.dive) {
    // Full-stretch profile dive: body launched diagonally, gloves past the head, legs trailing bent.
    ctx.rotate(-0.46);
    ctx.strokeStyle = skin; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(-22, 2); ctx.lineTo(-30, 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(-20, 9); ctx.lineTo(-26, 18); ctx.stroke();
    ctx.strokeStyle = '#f4f6f8'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-26, 6); ctx.lineTo(-31, 11); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-23, 14); ctx.lineTo(-27, 19); ctx.stroke();
    ctx.fillStyle = '#14181d'; ctx.fillRect(-36, 9, 7, 3.4); ctx.fillRect(-32, 18, 7, 3.4);
    ctx.fillStyle = team.shorts; ctx.fillRect(-12, -6, 12, 10);
    const tg = ctx.createLinearGradient(-6, -14, 20, 6);
    tg.addColorStop(0, shirt); tg.addColorStop(1, shirtDark);
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.roundRect(-6, -14, 28, 19, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(-6, -14, 28, 4);
    ctx.font = 'bold 15px Arial'; ctx.textAlign = 'center';
    ctx.strokeStyle = '#10222e'; ctx.lineWidth = 3.6;
    ctx.strokeText(String(p.number), 8, 1);
    ctx.fillStyle = '#ffffff'; ctx.fillText(String(p.number), 8, 1);
    ctx.strokeStyle = skin; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(18, -9); ctx.lineTo(38, -16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, -3); ctx.lineTo(35, -6); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(42, -17, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(38, -6, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(16,34,46,0.5)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(42, -17, 6, 0, Math.PI * 2); ctx.stroke();
    drawHeadProfile(ctx, skin, hair, style, 24, -13, 8);
    ctx.restore();
    return;
  }
  // Two-frame running legs: front leg drives forward, back leg trails; idle stands planted.
  const legA = running ? phase : 0, legB = running ? -phase : 0;
  const drawLeg = (swing, front) => {
    const hipX = front ? 1.5 : -1.5, hipY = -21;
    const kneeX = hipX + 3 + swing * 6, kneeY = -12 + Math.abs(swing) * -1.5;
    const footX = hipX + 4 + swing * 10, footY = running ? -1.5 - Math.max(0, swing) * 3 : -0.5;
    ctx.strokeStyle = skin; ctx.lineWidth = 6.2;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(kneeX, kneeY); ctx.stroke();
    ctx.strokeStyle = isGk ? '#f4f6f8' : team.socks; ctx.lineWidth = 5.6;
    ctx.beginPath(); ctx.moveTo(kneeX, kneeY); ctx.lineTo(footX, footY - 1); ctx.stroke();
    ctx.fillStyle = '#14181d';
    ctx.beginPath(); ctx.roundRect(footX - 2.4, footY - 2.6, 9.4, 3.8, 1.6); ctx.fill();
  };
  drawLeg(legB, false);
  // Shorts over the hips, then the leaning striped torso.
  ctx.fillStyle = team.shorts;
  ctx.beginPath(); ctx.roundRect(-8.5, -27, 17, 9.5, 3); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(-8.5, -20.5, 17, 2.4);
  const grad = ctx.createLinearGradient(-8, -44, 10, -24);
  grad.addColorStop(0, shirt); grad.addColorStop(0.55, shirt); grad.addColorStop(1, shirtDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-9, -25); ctx.lineTo(-7, -42.5); ctx.quadraticCurveTo(0, -46, 7, -43.5);
  ctx.lineTo(9.5, -25); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-9, -25); ctx.lineTo(-7, -42.5); ctx.quadraticCurveTo(0, -46, 7, -43.5);
  ctx.lineTo(9.5, -25); ctx.closePath(); ctx.clip();
  for (const st of kitStripes(p, isGk)) { ctx.fillStyle = st.c; ctx.fillRect(st.x, -45, st.w, isGk || p.team === 'LAN' ? 5 : 21); }
  if (!isGk && p.team === 'LAN') { ctx.fillStyle = 'rgba(255,209,102,0.9)'; ctx.fillRect(4.6, -45, 2.6, 21); }
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-9.5, -27, 3.4, 21);
  ctx.restore();
  // Number on the torso side over a contrast patch, outlined so it survives sheet scale.
  ctx.fillStyle = 'rgba(6,20,30,0.28)';
  ctx.beginPath(); ctx.roundRect(-7.6, -41.5, 16.4, 15, 3); ctx.fill();
  ctx.font = 'bold 15.5px Arial'; ctx.textAlign = 'center';
  ctx.strokeStyle = '#10222e'; ctx.lineWidth = 3.8;
  ctx.strokeText(String(p.number), 0.4, -29);
  ctx.fillStyle = team.number; ctx.fillText(String(p.number), 0.4, -29);
  // Arms swing against the legs; celebrating arms go up; keeper gloves stay white.
  const armSwing = running ? phase : 0;
  const drawArm = (swing, front) => {
    const shX = front ? 3.5 : -1, shY = -40;
    let elX, elY, haX, haY;
    if (p.celebrate > 0) { elX = shX + 2; elY = shY - 7; haX = shX + 3; haY = shY - 14; }
    else { elX = shX - 1 - swing * 4; elY = shY + 7; haX = elX + 2 - swing * 3; haY = elY + 6; }
    ctx.strokeStyle = shirtDark; ctx.lineWidth = 5.8;
    ctx.beginPath(); ctx.moveTo(shX, shY); ctx.lineTo(elX, elY); ctx.stroke();
    ctx.strokeStyle = skin; ctx.lineWidth = 4.8;
    ctx.beginPath(); ctx.moveTo(elX, elY); ctx.lineTo(haX, haY); ctx.stroke();
    if (isGk) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(haX, haY, 3.4, 0, Math.PI * 2); ctx.fill(); }
  };
  drawArm(armSwing, false);
  drawLeg(legA, true);
  drawArm(-armSwing, true);
  drawHeadProfile(ctx, skin, hair, style, 5, -49.5, 7.5);
  ctx.restore();
}
// Depth made visible: the carrier's name tag, a press ring on the nearest opponent, and
// stamina pips over the carrier, the presser and the nearest support runner.
function drawStaminaPips(ctx, p) {
  const c = proj(p.x, p.y);
  const filled = Math.round(p.stamina / 20);
  const color = p.stamina > 50 ? '#7CFC9B' : p.stamina > 25 ? '#ffd166' : '#ff5d47';
  const w = 43, x = c.x - w / 2, y = c.y - 34 * c.s - 12;
  ctx.fillStyle = 'rgba(4,16,26,0.72)';
  ctx.beginPath(); ctx.roundRect(x - 3, y - 3, w + 6, 11, 4); ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < filled ? color : 'rgba(255,255,255,0.22)';
    ctx.fillRect(x + i * 9, y, 7, 5);
  }
}
export function drawDepthTags(ctx, state) {
  if (state.phase !== 'play' && state.phase !== 'goal' && state.phase !== 'offside') return;
  const carrier = ballOwner(state) || state.players.find((p) => p.id === state.ball.shotBy);
  if (!carrier) return;
  const opponents = state.players.filter((p) => p.team !== carrier.team && p.role !== 'GK' && !p.sentOff);
  const presser = opponents.sort((a, b) => Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y))[0];
  const support = state.players.filter((p) => p.team === carrier.team && p.id !== carrier.id && p.role !== 'GK' && !p.sentOff)
    .sort((a, b) => Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y))[0];
  if (presser && Math.hypot(presser.x - carrier.x, presser.y - carrier.y) < 240) {
    const pc = proj(presser.x, presser.y);
    ctx.strokeStyle = 'rgba(255,140,66,0.95)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(pc.x, pc.y + 22 * pc.s, 27 * pc.s, 9.5 * pc.s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,140,66,0.4)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(pc.x, pc.y + 22 * pc.s, 34 * pc.s, 12 * pc.s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center';
    const lw = ctx.measureText('PRESS').width + 16;
    ctx.fillStyle = 'rgba(4,16,26,0.85)';
    ctx.beginPath(); ctx.roundRect(pc.x - lw / 2, pc.y + 34 * pc.s, lw, 18, 5); ctx.fill();
    ctx.fillStyle = '#ff8c42'; ctx.fillText('PRESS', pc.x, pc.y + 34 * pc.s + 13.5);
    drawStaminaPips(ctx, presser);
  }
  if (support) drawStaminaPips(ctx, support);
  drawStaminaPips(ctx, carrier);
  const cc = proj(carrier.x, carrier.y);
  const tag = `#${carrier.number} · ${carrier.role}`;
  ctx.font = 'bold 15px Arial'; ctx.textAlign = 'center';
  const tw = ctx.measureText(tag).width + 22;
  const tx = clamp(cc.x - tw / 2, 8, 1280 - tw - 8), ty = cc.y - 34 * cc.s - 38;
  ctx.fillStyle = 'rgba(4,16,26,0.88)';
  ctx.beginPath(); ctx.roundRect(tx, ty, tw, 23, 6); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fillText(tag, tx + tw / 2, ty + 16.5);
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
  if (state.phase !== 'offside') {
    ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center';
    const lw2 = ctx.measureText('OFFSIDE LINE').width + 18;
    const lx = clamp(top.x - lw2 - 24, 90 + lw2 / 2, 1190 - lw2 / 2);
    ctx.fillStyle = 'rgba(4,18,28,0.85)';
    ctx.beginPath(); ctx.roundRect(lx - lw2 / 2, top.y + 12, lw2, 20, 5); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.fillText('OFFSIDE LINE', lx, top.y + 26.5);
    return;
  }
  ctx.font = 'bold 16px Arial'; ctx.textAlign = 'center';
  const label = 'OFFSIDE';
  const lw = ctx.measureText(label).width + 22;
  const labelX = clamp(top.x, 90 + lw / 2, 1190 - lw / 2);
  ctx.fillStyle = 'rgba(4,18,28,0.85)'; ctx.fillRect(labelX - lw / 2, top.y + 10, lw, 25);
  ctx.strokeStyle = '#ff5d47'; ctx.lineWidth = 1.5; ctx.strokeRect(labelX - lw / 2, top.y + 10, lw, 25);
  ctx.fillStyle = '#ff5d47'; ctx.fillText(label, labelX, top.y + 28);
}
function drawOfficialFigure(ctx, x, y, kind, time) {
  // Officials in the same profile language as the players: black kit, white trim.
  // The referee runs with the yellow card raised in his front hand; linesmen carry the flag.
  const c = proj(x, y), s = c.s * 0.94;
  const dir = kind === 'ref' ? 1 : (y < 366 ? 1 : -1);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(c.x + 3 * s, c.y + 20 * s, 15 * s, 4.5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(c.x, c.y + 22 * s);
  ctx.scale(dir * s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const stride = kind === 'ref' ? Math.sin(time * 9) * 4 : 0;
  ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 4.6;
  ctx.beginPath(); ctx.moveTo(-1, -18); ctx.lineTo(-2 - stride, -9); ctx.lineTo(-3 - stride * 1.4, -1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1, -18); ctx.lineTo(3 + stride, -9); ctx.lineTo(4 + stride * 1.4, -1); ctx.stroke();
  ctx.fillStyle = '#101216';
  ctx.beginPath(); ctx.roundRect(-6, -24, 12, 8, 3); ctx.fill();
  ctx.fillStyle = '#1b1b1b';
  ctx.beginPath(); ctx.moveTo(-6.5, -22); ctx.lineTo(-4.5, -37); ctx.quadraticCurveTo(0, -40, 4.5, -37.5); ctx.lineTo(6.5, -22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-6.5, -33, 13, 2.6);
  ctx.strokeStyle = '#f2c79b'; ctx.lineWidth = 4;
  if (kind === 'ref') {
    ctx.beginPath(); ctx.moveTo(3, -35); ctx.lineTo(8, -42); ctx.lineTo(11, -48); ctx.stroke();
    ctx.fillStyle = '#ffd60a'; ctx.fillRect(9.5, -56, 6.5, 9);
    ctx.strokeStyle = '#7a5c00'; ctx.lineWidth = 1; ctx.strokeRect(9.5, -56, 6.5, 9);
    ctx.strokeStyle = '#f2c79b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-2, -35); ctx.lineTo(-6, -27); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(3, -35); ctx.lineTo(7, -28); ctx.stroke();
    ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(7, -28); ctx.lineTo(9, kind === 'flag-up' ? -46 : -20); ctx.stroke();
    const fy = kind === 'flag-up' ? -46 : -20;
    ctx.fillStyle = '#ffd166'; ctx.fillRect(9, fy, 11, 7);
    ctx.fillStyle = '#ff5d47'; ctx.fillRect(9, fy, 5.5, 3.5); ctx.fillRect(14.5, fy + 3.5, 5.5, 3.5);
    ctx.strokeStyle = '#f2c79b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-2, -35); ctx.lineTo(-6, -27); ctx.stroke();
  }
  drawHeadProfile(ctx, '#f2c79b', '#22242a', 0, 3.5, -43, 6);
  ctx.restore();
}
export function drawOfficials(ctx, state, time) {
  const ref = state.referee;
  drawOfficialFigure(ctx, ref.x, ref.y, 'ref', time);
  const lanLine = offsideLineX(state, 'LAN'), preLine = offsideLineX(state, 'PRE');
  const lanFlag = state.phase === 'offside' && state.offsideCall && state.offsideCall.team === 'LAN';
  const preFlag = state.phase === 'offside' && state.offsideCall && state.offsideCall.team === 'PRE';
  drawOfficialFigure(ctx, lanLine, PITCH.y + 22, lanFlag ? 'flag-up' : 'flag-down', time);
  drawOfficialFigure(ctx, preLine, PITCH.y + PITCH.height - 22, preFlag ? 'flag-up' : 'flag-down', time);
}
export function drawRain(ctx, state, time) {
  if (state.weather !== 'rain') return;
  ctx.fillStyle = 'rgba(10,22,44,0.12)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.strokeStyle = 'rgba(190,220,255,0.36)'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 180; i++) {
    const speed = 540 + (i % 5) * 95;
    const x = ((i * 197.3 + time * speed * 0.32) % 1400) - 60;
    const y = ((i * 89.7 + time * speed) % 780) - 30;
    ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 16);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,230,255,0.35)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 32; i++) {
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
  drawDepthTags(ctx, state);
  drawCrowd(ctx, state, time);
  drawSponsorBoards(ctx);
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
