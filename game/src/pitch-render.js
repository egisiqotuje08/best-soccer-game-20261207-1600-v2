// Pitch rendering: striped marked surface, goals with rippling nets, boards and floodlights.
import { PITCH } from './config.js';


// Sponsor boards hug the top touchline: club crests and cup slogans in one strip,
// the broadcast furniture that makes the ground read as a stadium, not a diagram.
function drawCrest(ctx, x, y, color, trim, initials) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + 14, y); ctx.lineTo(x + 14, y + 9);
  ctx.quadraticCurveTo(x + 14, y + 15, x + 7, y + 17);
  ctx.quadraticCurveTo(x, y + 15, x, y + 9);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = trim; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 7px Arial'; ctx.textAlign = 'center';
  ctx.fillText(initials, x + 7, y + 10);
}
export function drawBoards(ctx) {
  const segs = [
    ['LANEWARD CUP NIGHT', '#0fb5a8'], ['SHAPE THE MOVE', '#ffd166'], ['LANEWARD PARK', '#e8f6ff'],
    ['VESPERMARSH FC', '#ff5d47'], ['BEAT THE PRESS', '#ffd166'],
  ];
  const w = 217.6;
  segs.forEach(([text, color], i) => {
    const bx = 96 + i * w;
    ctx.fillStyle = '#0e2c42'; ctx.fillRect(bx, 98, w - 4, 17);
    ctx.strokeStyle = 'rgba(255,209,102,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(bx, 98, w - 4, 17);
    ctx.fillStyle = color; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center';
    ctx.fillText(text, bx + w / 2 - 2, 111);
  });
  drawCrest(ctx, 102, 97, '#0fb5a8', '#ffd166', 'LAN');
  drawCrest(ctx, 1160, 97, '#ff5d47', '#ffffff', 'VFC');
}
export function drawPitch(ctx, state) {
  const { x, y, width, height } = PITCH;
  ctx.fillStyle = '#123524'; ctx.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#1d7a43' : '#22914f'; ctx.fillRect(x + (width / 12) * i, y, width / 12, height); }
  // Worn grass: deterministic speckle and scuffed patches at the spots play wears down.
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let i = 0; i < 260; i++) {
    const sx = PITCH.x + ((i * 173.3) % PITCH.width), sy = PITCH.y + ((i * 97.7) % PITCH.height);
    ctx.fillRect(sx, sy, 3, 1.4);
  }
  ctx.fillStyle = 'rgba(120,90,40,0.10)';
  for (const [wx, wy] of [[640, 366], [200, 366], [1080, 366], [640, 200], [640, 532]]) {
    ctx.beginPath(); ctx.ellipse(wx, wy, 46, 15, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 3;
  ctx.strokeRect(x, y, width, height);
  ctx.beginPath(); ctx.moveTo(x + width / 2, y); ctx.lineTo(x + width / 2, y + height); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + width / 2, y + height / 2, 74, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + width / 2, y + height / 2, 4, 0, Math.PI * 2); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + width, dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? x : x + width - 150, y + height / 2 - 130, 150, 260);
    ctx.strokeRect(side === 0 ? x : x + width - 58, y + height / 2 - 64, 58, 128);
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(gx + dir * 104, y + height / 2, 3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(gx + dir * 150, y + height / 2, 56, side === 0 ? -0.9 : Math.PI - 0.9, side === 0 ? 0.9 : Math.PI + 0.9); ctx.stroke();
    drawGoal(ctx, gx, dir, state);
  }
  for (const [cx, cy, a] of [[x, y, 0], [x + width, y, Math.PI / 2], [x + width, y + height, Math.PI], [x, y + height, -Math.PI / 2]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 16, a, a + Math.PI / 2); ctx.stroke();
  }
  const depthGrad = ctx.createLinearGradient(0, y, 0, y + height);
  depthGrad.addColorStop(0, 'rgba(6,24,38,0.20)'); depthGrad.addColorStop(0.45, 'rgba(6,24,38,0)');
  depthGrad.addColorStop(1, 'rgba(255,214,140,0.07)');
  ctx.fillStyle = depthGrad; ctx.fillRect(x, y, width, height);
  drawFloodlights(ctx);
  drawBoards(ctx);
}
export function drawFloodlights(ctx) {
  // Floodlit cup night: corner pylons throw beams and warm pools across the pitch, edges fall to dark.
  for (const [fx, fy] of [[60, 60], [1220, 60], [60, 660], [1220, 660]]) {
    const grad = ctx.createRadialGradient(fx, fy, 8, fx, fy, 420);
    grad.addColorStop(0, 'rgba(255,246,200,0.26)');
    grad.addColorStop(1, 'rgba(255,246,200,0)');
    ctx.fillStyle = grad; ctx.fillRect(fx - 420, fy - 420, 840, 840);
    ctx.fillStyle = 'rgba(255,244,190,0.055)';
    ctx.beginPath(); ctx.moveTo(fx, fy);
    ctx.lineTo(640 + (fx < 640 ? -260 : 260), 366 + (fy < 366 ? -190 : 190));
    ctx.lineTo(640 + (fx < 640 ? 60 : -60), 366 + (fy < 366 ? 190 : -190));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff8d6';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(fx - 12 + (i % 3) * 12, fy - 6 + Math.floor(i / 3) * 12, 3.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,248,214,0.5)'; ctx.lineWidth = 1.5; ctx.strokeRect(fx - 17, fy - 12, 34, 24);
  }
  for (const [px, py] of [[368, 241], [912, 241], [368, 491], [912, 491], [640, 366]]) {
    const pool = ctx.createRadialGradient(px, py, 10, px, py, 260);
    pool.addColorStop(0, 'rgba(255,250,215,0.10)');
    pool.addColorStop(1, 'rgba(255,250,215,0)');
    ctx.fillStyle = pool; ctx.fillRect(px - 260, py - 260, 520, 520);
  }
  const vig = ctx.createRadialGradient(640, 366, 420, 640, 366, 900);
  vig.addColorStop(0, 'rgba(2,8,16,0)');
  vig.addColorStop(1, 'rgba(2,8,16,0.34)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, 1280, 720);
}
// Net bulge at a point: strongest at the impact height, waving outward as the ripple ages.
function netBulge(ripple, dir, py) {
  if (!ripple) return 0;
  const prog = ripple.t / 2.2;
  const amp = 20 * Math.sin(Math.min(1, prog * 1.6) * Math.PI) * Math.exp(-prog * 1.3);
  const falloff = Math.exp(-Math.pow((py - ripple.y) / 34, 2));
  return dir * amp * falloff * (0.72 + 0.28 * Math.cos((py - ripple.y) * 0.16 - ripple.t * 11));
}
export function drawGoal(ctx, gx, dir, state) {
  const top = 366 - PITCH.goalMouth / 2, depth = PITCH.goalDepth;
  const backX = dir > 0 ? gx - depth : gx + depth;
  const ripple = state && state.netRipple && ((dir > 0 && state.netRipple.side === 'VES') || (dir < 0 && state.netRipple.side === 'LAN')) ? state.netRipple : null;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(dir > 0 ? gx - depth : gx, top, depth, PITCH.goalMouth);
  // Mesh: horizontal strands bow with the ripple, vertical strands follow the same bulge.
  ctx.strokeStyle = ripple ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2;
  for (let i = 0; i <= 6; i++) {
    const py = top + (PITCH.goalMouth / 6) * i, bulge = netBulge(ripple, dir, py);
    ctx.beginPath(); ctx.moveTo(gx, py);
    ctx.quadraticCurveTo((gx + backX) / 2 + bulge * 0.6, py, backX + bulge, py); ctx.stroke();
  }
  for (let i = 0; i <= 3; i++) {
    const px = gx + ((backX - gx) / 3) * i;
    ctx.beginPath();
    for (let j = 0; j <= 8; j++) {
      const py = top + (PITCH.goalMouth / 8) * j;
      const px2 = px + netBulge(ripple, dir, py) * (i / 3);
      j === 0 ? ctx.moveTo(px2, py) : ctx.lineTo(px2, py);
    }
    ctx.stroke();
  }
  if (ripple && ripple.t < 0.5) {
    ctx.strokeStyle = `rgba(255,209,102,${0.85 - ripple.t * 1.5})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(backX, ripple.y, 10 + ripple.t * 46, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, top + PITCH.goalMouth); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(gx, top, 4, 0, Math.PI * 2); ctx.arc(gx, top + PITCH.goalMouth, 4, 0, Math.PI * 2); ctx.fill();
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
