// Rendering: readable striped kits, a ball that reads at speed, scoreboard, xG and clock.
import { BALL, DIFFICULTY, FORMATIONS, FORMATION_NAMES, PITCH, TEAM_AWAY, TEAM_HOME, clamp } from './config.js';
import { ballOwner, matchClockText, offsideLineX } from './state.js';
import { visibleLanes } from './passing.js';
import { drawCrowd } from './effects.js';
import { drawPitch } from './pitch-render.js';

export { drawPitch };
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
    // Goalkeeper at full stretch: body horizontal, gloved arms reaching for the ball.
    const dir = p.diveDir || 1;
    ctx.strokeStyle = shirt; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + dir * 36, p.y - 22); ctx.stroke();
    ctx.strokeStyle = '#f2c79b'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(p.x + dir * 32, p.y - 20); ctx.lineTo(p.x + dir * 54, p.y - 36); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x + dir * 56, p.y - 37, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = team.shorts; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - dir * 26, p.y + 12); ctx.stroke();
    ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(p.x + dir * 13, p.y - 12, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center'; ctx.fillText('GK', p.x, p.y + 30);
    return;
  }
  // Legs with a run cycle and team socks, then shorts, a striped torso, head and a big number.
  ctx.strokeStyle = '#e8b98a'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(p.x - 5, p.y + 8 - bounce); ctx.lineTo(p.x - 6 + stride, p.y + 14 - bounce); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x + 5, p.y + 8 - bounce); ctx.lineTo(p.x + 6 - stride, p.y + 14 - bounce); ctx.stroke();
  ctx.strokeStyle = team.socks; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(p.x - 6 + stride, p.y + 13 - bounce); ctx.lineTo(p.x - 6 + stride * 1.2, p.y + 19 - bounce); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x + 6 - stride, p.y + 13 - bounce); ctx.lineTo(p.x + 6 - stride * 1.2, p.y + 19 - bounce); ctx.stroke();
  ctx.fillStyle = team.shorts; ctx.fillRect(p.x - 11, p.y + 2 - bounce, 22, 9);
  ctx.fillStyle = shirt;
  ctx.beginPath(); ctx.roundRect(p.x - 14, p.y - 15 - bounce, 28, 19, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(8,30,40,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  // Three kit stripes down the torso so the shirt reads as a kit, not a plain block.
  ctx.fillStyle = shirtDark;
  for (const sx of [-9, -2, 5]) ctx.fillRect(p.x + sx, p.y - 14 - bounce, 4, 17);
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(p.x - 14, p.y - 15 - bounce, 28, 3);
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(p.x, p.y - 20 - bounce, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a1c'; ctx.beginPath(); ctx.arc(p.x, p.y - 23 - bounce, 6.8, Math.PI, Math.PI * 2); ctx.fill();
  ctx.font = 'bold 16px Arial'; ctx.textAlign = 'center';
  ctx.strokeStyle = '#10222e'; ctx.lineWidth = 4;
  ctx.strokeText(String(p.number), p.x, p.y - 1 - bounce);
  ctx.fillStyle = team.number; ctx.fillText(String(p.number), p.x, p.y - 1 - bounce);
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
  // Tapered motion streak: amber-hot for a shot, cool white for a pass, so travel reads in a still.
  ctx.lineCap = 'round';
  for (let i = 1; i < b.trail.length; i++) {
    const t0 = b.trail[i - 1], t1 = b.trail[i], f = i / b.trail.length;
    ctx.strokeStyle = isShot ? `rgba(255,190,80,${0.06 + f * 0.4})` : `rgba(210,245,255,${0.05 + f * 0.3})`;
    ctx.lineWidth = 2 + f * (isShot ? 9 : 6);
    ctx.beginPath(); ctx.moveTo(t0.x, t0.y - t0.z * 0.55); ctx.lineTo(t1.x, t1.y - t1.z * 0.55); ctx.stroke();
  }
  // Shadow stays on the turf: it shrinks, fades and drifts as the ball rises, with a drop line.
  const shadowScale = clamp(1 - b.z / 240, 0.32, 1);
  const shadowAlpha = clamp(0.4 - b.z / 420, 0.13, 0.4);
  const shX = b.x + b.z * 0.16, shY = b.y + 6 + b.z * 0.04;
  ctx.fillStyle = `rgba(0,0,0,${shadowAlpha * 0.5})`; ctx.beginPath(); ctx.ellipse(shX, shY, BALL.radius * shadowScale * 1.5, 7 * shadowScale, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(0,0,0,${shadowAlpha})`; ctx.beginPath(); ctx.ellipse(shX, shY, BALL.radius * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2); ctx.fill();
  const by = b.y - b.z * 0.55, r = BALL.radius * (1 + b.z / 420);
  if (b.z > 26) {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(b.x, by + r * 0.6); ctx.lineTo(shX, shY); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x, by, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 1.8; ctx.stroke();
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
export function drawLanes(ctx, state) {
  const owner = ballOwner(state);
  if (!owner || owner.team !== 'LAN' || state.phase !== 'play') return;
  for (const lane of visibleLanes(state, owner)) {
    ctx.strokeStyle = lane.openness > 0.55 ? 'rgba(124,252,155,0.85)' : 'rgba(255,209,102,0.65)';
    ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(owner.x, owner.y); ctx.lineTo(lane.lead.x, lane.lead.y); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(lane.lead.x, lane.lead.y, 9, 0, Math.PI * 2); ctx.stroke();
  }
  if (state.combo.ribbon.length > 1) {
    ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 5; ctx.beginPath();
    state.combo.ribbon.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)); ctx.stroke();
  }
}
// The offside line tracks the second-last defender while a team attacks; the flag decides the rest.
export function drawOffsideLine(ctx, state) {
  const owner = ballOwner(state);
  const shooter = state.players.find((p) => p.id === state.ball.shotBy);
  const attacking = owner ? owner.team : shooter ? shooter.team : state.lastTouch;
  const inAttackingHalf = attacking === 'LAN' ? state.ball.x > 640 : state.ball.x < 640;
  if (!inAttackingHalf && state.phase !== 'offside') return;
  const lineX = state.phase === 'offside' && state.offsideCall ? state.offsideCall.x : offsideLineX(state, attacking);
  ctx.strokeStyle = state.phase === 'offside' ? 'rgba(255,93,71,0.95)' : 'rgba(255,209,102,0.8)';
  ctx.lineWidth = 3; ctx.setLineDash([10, 7]);
  ctx.beginPath(); ctx.moveTo(lineX, PITCH.y); ctx.lineTo(lineX, PITCH.y + PITCH.height); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = state.phase === 'offside' ? '#ff5d47' : '#ffd166';
  ctx.beginPath(); ctx.moveTo(lineX, PITCH.y - 2); ctx.lineTo(lineX - 7, PITCH.y - 12); ctx.lineTo(lineX + 7, PITCH.y - 12); ctx.fill();
  ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4,18,28,0.75)'; ctx.fillRect(lineX - 42, PITCH.y + 6, 84, 16);
  ctx.fillStyle = state.phase === 'offside' ? '#ff5d47' : '#ffd166';
  ctx.fillText(state.phase === 'offside' ? 'OFFSIDE' : 'OFFSIDE LINE', lineX, PITCH.y + 18);
}
function drawOfficialFigure(ctx, x, y, time, flagUp) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 16, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14181d'; ctx.fillRect(x - 7, y + 2, 14, 8);
  ctx.beginPath(); ctx.roundRect(x - 10, y - 11, 20, 15, 5); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(x + 3, y - 8, 4, 5); // card pocket
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(x, y - 15, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x, y - 17, 5, Math.PI, Math.PI * 2); ctx.fill();
  if (flagUp !== undefined) {
    // Linesman's chequered flag: raised straight up when the offside call is made.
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
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center';
  ctx.fillText('REF', ref.x, ref.y + 26);
  const lanLine = offsideLineX(state, 'LAN'), preLine = offsideLineX(state, 'PRE');
  drawOfficialFigure(ctx, lanLine, PITCH.y - 14, time, state.phase === 'offside' && state.offsideCall && state.offsideCall.team === 'LAN');
  drawOfficialFigure(ctx, preLine, PITCH.y + PITCH.height + 14, time, state.phase === 'offside' && state.offsideCall && state.offsideCall.team === 'PRE');
}
// Rain over Laneward Park: diagonal streaks and splashes, toggled with T and priced into the physics.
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
export function drawScoreboard(ctx, state) {
  ctx.fillStyle = '#04121c'; ctx.fillRect(390, 10, 500, 62);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.strokeRect(390, 10, 500, 62);
  ctx.textAlign = 'center'; ctx.fillStyle = TEAM_HOME.shirt; ctx.font = 'bold 30px Arial';
  ctx.fillText(`LAN ${state.score.LAN}`, 500, 50);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 26px Arial'; ctx.fillText('-', 640, 50);
  ctx.fillStyle = TEAM_AWAY.shirt; ctx.font = 'bold 30px Arial'; ctx.fillText(`${state.score.PRE} PRE`, 780, 50);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 24px Arial'; ctx.fillText(matchClockText(state), 640, 28);
  ctx.fillStyle = '#cfe8ff'; ctx.font = 'bold 12px Arial';
  ctx.fillText(state.phase === 'fulltime' ? 'FULL TIME' : state.phase === 'halftime' ? 'HALF TIME' : `${state.half === 1 ? '1ST' : '2ND'} HALF · ${DIFFICULTY[state.difficulty].name.toUpperCase()}`, 640, 66);
  ctx.fillStyle = '#04121c'; ctx.fillRect(10, 10, 310, 66);
  ctx.strokeStyle = '#0fb5a8'; ctx.lineWidth = 2; ctx.strokeRect(10, 10, 310, 66);
  ctx.fillStyle = '#ff5d47'; ctx.beginPath(); ctx.arc(24, 24, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9fd8ff'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'left'; ctx.fillText('LIVE · LANEWARD CUP NIGHT', 34, 28);
  ctx.fillStyle = TEAM_HOME.shirt; ctx.font = 'bold 21px Arial'; ctx.fillText(`LAN ${state.score.LAN}`, 22, 54);
  ctx.fillStyle = '#ffffff'; ctx.fillText('-', 118, 54);
  ctx.fillStyle = TEAM_AWAY.shirt; ctx.fillText(`${state.score.PRE} PRE`, 136, 54);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 17px Arial'; ctx.fillText(matchClockText(state), 238, 54);
  const possTotal = state.stats.LAN.possession + state.stats.PRE.possession || 1;
  const possPct = Math.round((state.stats.LAN.possession / possTotal) * 100);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(22, 57, 286, 4);
  ctx.fillStyle = TEAM_HOME.shirt; ctx.fillRect(22, 57, 286 * (possPct / 100), 4);
  ctx.fillStyle = '#cfe8ff'; ctx.font = '10px Arial';
  ctx.fillText(`${possPct}% poss · LAN ${state.formation} · ${state.weather === 'rain' ? 'RAIN' : 'CLEAR'} · LANEWARD PARK`, 22, 71);
  // xG race: each side's expected goals as a bar under the big scoreboard, plus the last shot's xG.
  const xgL = state.stats.LAN.xg || 0, xgP = state.stats.PRE.xg || 0, xgMax = Math.max(3, xgL, xgP);
  ctx.fillStyle = '#04121c'; ctx.fillRect(390, 74, 500, 30);
  ctx.strokeStyle = 'rgba(255,209,102,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(390, 74, 500, 30);
  ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center';
  ctx.fillStyle = TEAM_HOME.shirt; ctx.fillText(`xG ${xgL.toFixed(2)}`, 448, 94);
  ctx.fillStyle = TEAM_AWAY.shirt; ctx.fillText(`${xgP.toFixed(2)} xG`, 832, 94);
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(492, 84, 296, 7);
  ctx.fillStyle = TEAM_HOME.shirt; ctx.fillRect(492, 84, 296 * (xgL / (xgL + xgP || 1)), 7);
  ctx.fillStyle = TEAM_AWAY.shirt; ctx.fillRect(492 + 296 * (xgL / (xgL + xgP || 1)), 84, 296 * (xgP / (xgL + xgP || 1)), 7);
  if (state.lastXg) {
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 13px Arial';
    ctx.fillText(`SHOT xG ${state.lastXg.value.toFixed(2)}`, 640, 94);
  } else {
    ctx.fillStyle = '#9fd8ff'; ctx.font = 'bold 11px Arial';
    ctx.fillText(`SHOTS ${state.stats.LAN.shots} - ${state.stats.PRE.shots}`, 640, 94);
  }
  const active = state.players.find((p) => p.id === state.activeId);
  ctx.fillStyle = 'rgba(4,18,28,0.88)'; ctx.fillRect(1020, 10, 250, 62);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Arial'; ctx.fillText(active ? `YOU: #${active.number} ${active.role}` : '', 1034, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(1034, 42, 200, 9);
  ctx.fillStyle = active && active.stamina > 30 ? '#7CFC9B' : '#ff5d47';
  if (active) ctx.fillRect(1034, 42, 200 * (active.stamina / 100), 9);
  ctx.fillStyle = '#9fd8ff'; ctx.font = '11px Arial'; ctx.fillText('STAMINA', 1034, 66);
}
export function drawHud(ctx, state, input) {
  ctx.fillStyle = 'rgba(4,18,28,0.85)'; ctx.fillRect(0, 686, 1280, 34);
  ctx.fillStyle = '#e8f6ff'; ctx.font = '13px Arial'; ctx.textAlign = 'center';
  ctx.fillText('WASD move · Mouse aim · Click pass · E through pass · Hold mouse/K: charged shot · Shift sprint/press · Q switch · F formation · T weather · P pause · R restart · 1/2/3 difficulty', 640, 708);
  if (state.charging) {
    const owner = ballOwner(state);
    if (owner) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(owner.x - 30, owner.y - 44, 60, 9);
      ctx.fillStyle = state.charge > 0.8 ? '#ff5d47' : '#ffd166'; ctx.fillRect(owner.x - 30, owner.y - 44, 60 * state.charge, 9);
      ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(owner.x, owner.y); ctx.lineTo(input.mouseX, input.mouseY); ctx.stroke();
    }
  }
  if (state.combo.count >= 2) {
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 20px Arial'; ctx.fillText(`LANE COMBO x${state.combo.count}`, 640, 588);
  }
}
export function drawBanner(ctx, state) {
  if (!state.banner) return;
  const big = state.banner.text === 'GOAL!' || state.banner.text === 'FULL TIME';
  ctx.textAlign = 'center';
  if (big) {
    ctx.fillStyle = 'rgba(255,209,102,0.94)';
    ctx.fillRect(360, 292, 560, 108);
    ctx.fillStyle = '#123524'; ctx.font = 'bold 60px Arial';
    ctx.fillText(state.banner.text, 640, 356);
    ctx.font = 'bold 19px Arial';
    ctx.fillText(state.banner.sub || '', 640, 386);
  } else {
    ctx.fillStyle = 'rgba(4,18,28,0.88)';
    ctx.fillRect(390, 598, 500, 46);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.strokeRect(390, 598, 500, 46);
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 21px Arial';
    ctx.fillText(`${state.banner.text} — ${state.banner.sub || ''}`, 640, 628);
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
  ctx.fillStyle = '#9fd8ff'; ctx.font = '12px Arial'; ctx.fillText(`${speedKmh} km/h · ${active.hasBall ? 'ON THE BALL' : 'LANE RUN'}`, 66, 594);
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
  ctx.font = '14px Arial'; ctx.fillStyle = '#e8f6ff';
  ctx.fillText(state.commentary || '', 74, 672);
  const scorerText = (state.scorers || []).map((s) => `${s.team} #${s.number} ${s.minute}'`).join('  ·  ');
  if (scorerText) { ctx.fillStyle = '#ffd166'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'right'; ctx.fillText(scorerText, 1268, 671); }
}
export function drawHeadline(ctx, state) {
  if (!state.headline) return;
  ctx.fillStyle = 'rgba(4,18,28,0.92)'; ctx.fillRect(390, 108, 500, 52);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.strokeRect(390, 108, 500, 52);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'center';
  ctx.fillText(state.headline.text, 640, 134);
  ctx.fillStyle = '#ffffff'; ctx.font = '13px Arial'; ctx.fillText(state.headline.sub || '', 640, 152);
}
export function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(4,18,28,0.93)'; ctx.fillRect(280, 176, 720, 380);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.strokeRect(280, 176, 720, 380);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166'; ctx.font = 'bold 50px Arial'; ctx.fillText('FULL TIME', 640, 238);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 38px Arial';
  ctx.fillText(`LAN ${state.score.LAN} - ${state.score.PRE} PRE`, 640, 290);
  ctx.font = 'bold 19px Arial'; ctx.fillStyle = '#cfe8ff';
  ctx.fillText('Laneward FC vs Pressford United', 640, 316);
  ctx.font = 'bold 21px Arial'; ctx.fillStyle = '#9fd8ff';
  ctx.fillText(state.score.LAN === state.score.PRE ? 'Honours shared' : state.score.LAN > state.score.PRE ? 'LANEWARD WIN THE CUP NIGHT' : 'Pressford take it — run it back', 640, 348);
  const poss = state.stats.LAN.possession + state.stats.PRE.possession || 1;
  ctx.font = '17px Arial'; ctx.fillStyle = '#e8f6ff';
  ctx.fillText(`Shots ${state.stats.LAN.shots} - ${state.stats.PRE.shots} · Passes ${state.stats.LAN.completed}/${state.stats.LAN.passes} - ${state.stats.PRE.completed}/${state.stats.PRE.passes}`, 640, 382);
  ctx.fillText(`Possession ${Math.round((state.stats.LAN.possession / poss) * 100)}% - ${Math.round((state.stats.PRE.possession / poss) * 100)}% · xG ${(state.stats.LAN.xg || 0).toFixed(2)} - ${(state.stats.PRE.xg || 0).toFixed(2)}`, 640, 406);
  // The shapes that contested the night, drawn as the setup boards showed them.
  drawFormationBoard(ctx, 386, 424, 180, 78, FORMATIONS[state.formation].slots, TEAM_HOME.shirt, `LANEWARD ${state.formation}`);
  const preSlots = {}; for (const [n, [fx, fy]] of Object.entries(FORMATIONS['4-5-1'].slots)) preSlots[n] = [1 - fx, fy];
  drawFormationBoard(ctx, 714, 424, 180, 78, preSlots, TEAM_AWAY.shirt, 'PRESSFORD 4-5-1');
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 17px Arial'; ctx.fillText('Press R or ENTER for a rematch', 640, 540);
}
export function drawFormationBoard(ctx, x, y, w, h, slots, color, label) {
  ctx.fillStyle = 'rgba(20,90,50,0.85)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.2; ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, h * 0.16, 0, Math.PI * 2); ctx.stroke();
  for (const [num, [fx, fy]] of Object.entries(slots)) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + fx * w, y + fy * h, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 6px Arial'; ctx.textAlign = 'center'; ctx.fillText(num, x + fx * w, y + fy * h + 2);
  }
  ctx.fillStyle = '#e8f6ff'; ctx.font = 'bold 12px Arial'; ctx.fillText(label, x + w / 2, y + h + 16);
}
export function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(4,18,28,0.92)'; ctx.fillRect(220, 118, 840, 484);
  ctx.strokeStyle = '#0fb5a8'; ctx.lineWidth = 3; ctx.strokeRect(220, 118, 840, 484);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 64px Arial'; ctx.fillText('LANEWARD', 640, 196);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 21px Arial'; ctx.fillText('Shape the move. Beat the press. Own the lanes.', 640, 230);
  ctx.fillStyle = '#e8f6ff'; ctx.font = '16px Arial';
  ctx.fillText('Laneward FC (teal) vs Pressford United (coral) — a full 90-minute cup night in 3 minutes.', 640, 264);
  ctx.fillText('Pass into the green lanes, chain combos to refund stamina, press as a team,', 640, 288);
  ctx.fillText('mind the offside line, and finish with a rising shot the crowd can feel.', 640, 312);
  // Cup setup: formation boards for both sides, Laneward's shape chosen with F.
  drawFormationBoard(ctx, 300, 330, 190, 86, FORMATIONS[state.formation].slots, TEAM_HOME.shirt, `LANEWARD ${state.formation}`);
  const preSlots = {}; for (const [n, [fx, fy]] of Object.entries(FORMATIONS['4-5-1'].slots)) preSlots[n] = [1 - fx, fy];
  drawFormationBoard(ctx, 790, 330, 190, 86, preSlots, TEAM_AWAY.shirt, 'PRESSFORD 4-5-1');
  ctx.fillStyle = '#7CFC9B'; ctx.font = 'bold 22px Arial'; ctx.fillText('Press ENTER or click to kick off', 640, 452);
  // Difficulty select: three cards, the chosen level lit, press 1 / 2 / 3 to switch.
  const cards = [[1, 'AMATEUR', 'gentle press'], [2, 'PRO', 'the real cup night'], [3, 'LEGEND', 'relentless press']];
  cards.forEach(([n, name, sub], i) => {
    const cx = 430 + i * 150, selected = state.difficulty === n;
    ctx.fillStyle = selected ? 'rgba(255,209,102,0.22)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(cx, 464, 130, 54);
    ctx.strokeStyle = selected ? '#ffd166' : 'rgba(159,216,255,0.5)'; ctx.lineWidth = selected ? 3 : 1.5;
    ctx.strokeRect(cx, 464, 130, 54);
    ctx.fillStyle = selected ? '#ffd166' : '#9fd8ff'; ctx.font = 'bold 15px Arial';
    ctx.fillText(`${n} · ${name}`, cx + 65, 487);
    ctx.fillStyle = '#cfe8ff'; ctx.font = '11px Arial'; ctx.fillText(sub, cx + 65, 505);
  });
  // Formation select: press F to cycle Laneward's shape before kickoff.
  FORMATION_NAMES.forEach((name, i) => {
    const cx = 368 + i * 140, selected = state.formation === name;
    ctx.fillStyle = selected ? 'rgba(15,181,168,0.28)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(cx, 528, 128, 52);
    ctx.strokeStyle = selected ? '#0fb5a8' : 'rgba(159,216,255,0.5)'; ctx.lineWidth = selected ? 3 : 1.5;
    ctx.strokeRect(cx, 528, 128, 52);
    ctx.fillStyle = selected ? '#7CFC9B' : '#9fd8ff'; ctx.font = 'bold 16px Arial';
    ctx.fillText(name, cx + 64, 551);
    ctx.fillStyle = '#cfe8ff'; ctx.font = '10px Arial'; ctx.fillText(FORMATIONS[name].blurb, cx + 64, 568);
  });
  ctx.fillStyle = '#9fd8ff'; ctx.font = '12px Arial'; ctx.fillText('F formation · T weather (clear / rain)', 640, 596);
}
export function renderFrame(ctx, state, input, time) {
  drawPitch(ctx, state);
  drawLanes(ctx, state);
  drawOffsideLine(ctx, state);
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, state, time);
  drawOfficials(ctx, state, time);
  drawBall(ctx, state);
  drawCrowd(ctx, state, time);
  drawRain(ctx, state, time);
  drawScoreboard(ctx, state);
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
