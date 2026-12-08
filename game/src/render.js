// Rendering: striped marked pitch, readable numbered kits, big ball, scoreboard and clock.
import { BALL, DIFFICULTY, PITCH, TEAM_AWAY, TEAM_HOME, clamp } from './config.js';
import { ballOwner, matchClockText } from './state.js';
import { visibleLanes } from './passing.js';
import { drawCrowd } from './effects.js';

export function drawPitch(ctx) {
  const { x, y, width, height } = PITCH;
  ctx.fillStyle = '#123524'; ctx.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#1d7a43' : '#22914f'; ctx.fillRect(x + (width / 12) * i, y, width / 12, height); }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 3;
  ctx.strokeRect(x, y, width, height);
  ctx.beginPath(); ctx.moveTo(x + width / 2, y); ctx.lineTo(x + width / 2, y + height); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + width / 2, y + height / 2, 74, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + width / 2, y + height / 2, 4, 0, Math.PI * 2); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + width, dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? x : x + width - 150, y + height / 2 - 130, 150, 260);
    ctx.strokeRect(side === 0 ? x : x + width - 58, y + height / 2 - 64, 58, 128);
    ctx.beginPath(); ctx.arc(gx + dir * 104, y + height / 2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(gx + dir * 150, y + height / 2, 56, side === 0 ? -0.9 : Math.PI - 0.9, side === 0 ? 0.9 : Math.PI + 0.9); ctx.stroke();
    drawGoal(ctx, gx, dir);
  }
  for (const [cx, cy, a] of [[x, y, 0], [x + width, y, Math.PI / 2], [x + width, y + height, Math.PI], [x, y + height, -Math.PI / 2]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 16, a, a + Math.PI / 2); ctx.stroke();
  }
  drawBoards(ctx);
  drawFloodlights(ctx);
}
export function drawFloodlights(ctx) {
  for (const [fx, fy] of [[60, 60], [1220, 60], [60, 660], [1220, 660]]) {
    const grad = ctx.createRadialGradient(fx, fy, 8, fx, fy, 330);
    grad.addColorStop(0, 'rgba(255,246,200,0.20)');
    grad.addColorStop(1, 'rgba(255,246,200,0)');
    ctx.fillStyle = grad; ctx.fillRect(fx - 330, fy - 330, 660, 660);
    ctx.fillStyle = '#fff8d6';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(fx - 9 + (i % 2) * 18, fy - 6 + Math.floor(i / 2) * 12, 3.5, 0, Math.PI * 2); ctx.fill(); }
  }
}
export function drawGoal(ctx, gx, dir) {
  const top = 366 - PITCH.goalMouth / 2, depth = PITCH.goalDepth;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(dir > 0 ? gx - depth : gx, top, depth, PITCH.goalMouth);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(dir > 0 ? gx - depth : gx, top + (PITCH.goalMouth / 4) * i); ctx.lineTo(dir > 0 ? gx : gx + depth, top + (PITCH.goalMouth / 4) * i); ctx.stroke(); }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, top + PITCH.goalMouth); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(gx, top, 4, 0, Math.PI * 2); ctx.arc(gx, top + PITCH.goalMouth, 4, 0, Math.PI * 2); ctx.fill();
}
export function drawBoards(ctx) {
  const boards = [['LANEWARD', '#0fb5a8'], ['SHAPE THE MOVE', '#ffd166'], ['PRESSFORD', '#ff5d47'], ['LANE COMBO x3', '#ffffff'], ['90 MINUTES', '#90e0a8']];
  boards.forEach(([text, color], i) => {
    const bx = 110 + i * 218;
    ctx.fillStyle = '#0b2233'; ctx.fillRect(bx, 78, 200, 26);
    ctx.fillStyle = color; ctx.font = 'bold 15px Arial'; ctx.textAlign = 'center'; ctx.fillText(text, bx + 100, 97);
  });
}
export function drawPlayer(ctx, p, state, time) {
  const team = p.team === 'LAN' ? TEAM_HOME : TEAM_AWAY;
  const bounce = p.celebrate > 0 ? Math.abs(Math.sin(time * 10 + p.number)) * 8 : 0;
  const speed = Math.hypot(p.vx, p.vy);
  const runPhase = time * 11 + p.number * 1.7;
  const stride = speed > 20 ? Math.sin(runPhase) * 5 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.ellipse(p.x + 4, p.y + 17, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (p.dive) {
    // Goalkeeper at full stretch: body horizontal, arms reaching for the ball.
    const dir = p.diveDir || 1;
    ctx.strokeStyle = team.shirt; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + dir * 30, p.y - 18); ctx.stroke();
    ctx.strokeStyle = '#f2c79b'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(p.x + dir * 27, p.y - 17); ctx.lineTo(p.x + dir * 46, p.y - 30); ctx.stroke();
    ctx.strokeStyle = team.shorts; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - dir * 22, p.y + 10); ctx.stroke();
    ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(p.x + dir * 11, p.y - 10, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center'; ctx.fillText('GK', p.x, p.y + 26);
    return;
  }
  // Legs with a run cycle, then shorts, striped torso, head and number.
  ctx.strokeStyle = '#e8b98a'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(p.x - 4, p.y + 6 - bounce); ctx.lineTo(p.x - 5 + stride, p.y + 15 - bounce); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x + 4, p.y + 6 - bounce); ctx.lineTo(p.x + 5 - stride, p.y + 15 - bounce); ctx.stroke();
  ctx.fillStyle = team.shorts; ctx.fillRect(p.x - 9, p.y + 1 - bounce, 18, 8);
  ctx.fillStyle = team.shirt;
  ctx.beginPath(); ctx.roundRect(p.x - 11, p.y - 12 - bounce, 22, 15, 5); ctx.fill();
  ctx.fillStyle = team.shirtDark; ctx.fillRect(p.x - 11, p.y - 6 - bounce, 22, 4);
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(p.x, p.y - 16 - bounce, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a1c'; ctx.beginPath(); ctx.arc(p.x, p.y - 19 - bounce, 5.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center';
  ctx.strokeStyle = '#10222e'; ctx.lineWidth = 3;
  ctx.strokeText(String(p.number), p.x, p.y - 1 - bounce);
  ctx.fillStyle = team.number; ctx.fillText(String(p.number), p.x, p.y - 1 - bounce);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 4 - bounce); ctx.lineTo(p.x + Math.cos(p.facing) * 20, p.y - 4 - bounce + Math.sin(p.facing) * 20); ctx.stroke();
  if (p.id === state.activeId && p.team === 'LAN') {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(p.x, p.y - 30); ctx.lineTo(p.x - 6, p.y - 38); ctx.lineTo(p.x + 6, p.y - 38); ctx.fill();
  }
  if (p.hasBall || p.id === state.activeId) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(p.x - 16, p.y + 22, 32, 5);
    ctx.fillStyle = p.stamina > 30 ? '#7CFC9B' : '#ff5d47'; ctx.fillRect(p.x - 16, p.y + 22, 32 * (p.stamina / 100), 5);
  }
}
export function drawBall(ctx, state) {
  const b = state.ball;
  for (let i = 0; i < b.trail.length; i++) {
    const t = b.trail[i]; ctx.fillStyle = `rgba(255,255,255,${0.05 + (i / b.trail.length) * 0.22})`;
    ctx.beginPath(); ctx.arc(t.x, t.y - t.z * 0.55, 5 + (i / b.trail.length) * 5, 0, Math.PI * 2); ctx.fill();
  }
  const shadowScale = clamp(1 - b.z / 260, 0.35, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 6, BALL.radius * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2); ctx.fill();
  const by = b.y - b.z * 0.55, r = BALL.radius * (1 + b.z / 420);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x, by, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#1b1b1b';
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + b.x * 0.02; ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * r * 0.55, by + Math.sin(a) * r * 0.55, r * 0.22, 0, Math.PI * 2); ctx.fill(); }
  ctx.beginPath(); ctx.arc(b.x, by, r * 0.3, 0, Math.PI * 2); ctx.fill();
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
  ctx.fillText(`${possPct}% poss · xG ${(state.stats.LAN.xg || 0).toFixed(2)} - ${(state.stats.PRE.xg || 0).toFixed(2)} · LANEWARD PARK`, 22, 71);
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
  ctx.fillText('WASD move · Mouse aim · Click pass · E / Right-click through pass · Hold mouse or K: charged shot · Shift sprint/press · Q switch · P pause · R restart · 1/2/3 difficulty', 640, 708);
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
  ctx.fillStyle = 'rgba(4,18,28,0.93)'; ctx.fillRect(290, 190, 700, 340);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.strokeRect(290, 190, 700, 340);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166'; ctx.font = 'bold 54px Arial'; ctx.fillText('FULL TIME', 640, 258);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 40px Arial';
  ctx.fillText(`LAN ${state.score.LAN} - ${state.score.PRE} PRE`, 640, 316);
  ctx.font = 'bold 20px Arial'; ctx.fillStyle = '#cfe8ff';
  ctx.fillText('Laneward FC vs Pressford United', 640, 344);
  ctx.font = 'bold 22px Arial'; ctx.fillStyle = '#9fd8ff';
  ctx.fillText(state.score.LAN === state.score.PRE ? 'Honours shared' : state.score.LAN > state.score.PRE ? 'LANEWARD WIN THE CUP NIGHT' : 'Pressford take it — run it back', 640, 380);
  const poss = state.stats.LAN.possession + state.stats.PRE.possession || 1;
  ctx.font = '18px Arial'; ctx.fillStyle = '#e8f6ff';
  ctx.fillText(`Shots ${state.stats.LAN.shots} - ${state.stats.PRE.shots} · Passes ${state.stats.LAN.completed}/${state.stats.LAN.passes} - ${state.stats.PRE.completed}/${state.stats.PRE.passes}`, 640, 420);
  ctx.fillText(`Possession ${Math.round((state.stats.LAN.possession / poss) * 100)}% - ${Math.round((state.stats.PRE.possession / poss) * 100)}%`, 640, 448);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 18px Arial'; ctx.fillText('Press R or ENTER for a rematch', 640, 492);
}
export function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(4,18,28,0.90)'; ctx.fillRect(240, 150, 800, 400);
  ctx.strokeStyle = '#0fb5a8'; ctx.lineWidth = 3; ctx.strokeRect(240, 150, 800, 400);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 72px Arial'; ctx.fillText('LANEWARD', 640, 240);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 22px Arial'; ctx.fillText('Shape the move. Beat the press. Own the lanes.', 640, 282);
  ctx.fillStyle = '#e8f6ff'; ctx.font = '18px Arial';
  ctx.fillText('Laneward FC (teal) vs Pressford United (coral) — a full 90-minute cup night in 3 minutes.', 640, 326);
  ctx.fillText('Pass into the green lanes, chain combos to refund stamina, press as a team,', 640, 356);
  ctx.fillText('and finish with a rising shot the crowd can feel.', 640, 382);
  ctx.fillStyle = '#7CFC9B'; ctx.font = 'bold 24px Arial'; ctx.fillText('Press ENTER or click to kick off', 640, 442);
  ctx.fillStyle = '#9fd8ff'; ctx.font = '15px Arial'; ctx.fillText('Difficulty: 1 Amateur · 2 Pro · 3 Legend', 640, 484);
}
export function renderFrame(ctx, state, input, time) {
  drawPitch(ctx);
  drawLanes(ctx, state);
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, state, time);
  drawBall(ctx, state);
  drawCrowd(ctx, state, time);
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
