// Pitch rendering: striped marked surface, goals with rippling nets, boards and floodlights.
import { PITCH } from './config.js';

export function drawPitch(ctx, state) {
  const { x, y, width, height } = PITCH;
  // Cup-night surround: deep navy falls away from the lit turf so the pitch glows at sheet size.
  const surround = ctx.createRadialGradient(640, 366, 240, 640, 366, 820);
  surround.addColorStop(0, '#14382a'); surround.addColorStop(0.62, '#0a2233'); surround.addColorStop(1, '#040d18');
  ctx.fillStyle = surround; ctx.fillRect(0, 0, 1280, 720);
  // Checker-mown turf: alternating squares with night contrast read as a real stadium surface.
  const cols = 12, rows = 6;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    ctx.fillStyle = (i + j) % 2 ? '#156638' : '#208a47';
    ctx.fillRect(x + (width / cols) * i, y + (height / rows) * j, width / cols, height / rows);
  }
  // Floodlight sheen: two soft diagonal bands of light lie across the turf, the cup-night gloss.
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, width, height); ctx.clip();
  for (const [sx, sw] of [[x + 120, 210], [x + 640, 260]]) {
    const sheen = ctx.createLinearGradient(sx, y, sx + sw, y + height);
    sheen.addColorStop(0, 'rgba(255,250,215,0)'); sheen.addColorStop(0.5, 'rgba(255,250,215,0.075)'); sheen.addColorStop(1, 'rgba(255,250,215,0)');
    ctx.fillStyle = sheen; ctx.fillRect(sx, y, sw, height);
  }
  ctx.restore();
  // Worn patches where the game is fought hardest: centre circle and both goal mouths.
  for (const [wx, wy, wr] of [[x + width / 2, y + height / 2, 90], [x + 60, y + height / 2, 70], [x + width - 60, y + height / 2, 70]]) {
    const wear = ctx.createRadialGradient(wx, wy, 6, wx, wy, wr);
    wear.addColorStop(0, 'rgba(214,196,130,0.13)'); wear.addColorStop(1, 'rgba(214,196,130,0)');
    ctx.fillStyle = wear; ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2); ctx.fill();
  }
  // The centre stays clean: no mark under the play, the markings and the move carry the frame.
  ctx.strokeStyle = 'rgba(255,255,255,0.96)'; ctx.lineWidth = 3.5;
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
    drawGoal(ctx, gx, dir, state);
  }
  for (const [cx, cy, a] of [[x, y, 0], [x + width, y, Math.PI / 2], [x + width, y + height, Math.PI], [x, y + height, -Math.PI / 2]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 16, a, a + Math.PI / 2); ctx.stroke();
  }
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
  const vig = ctx.createRadialGradient(640, 366, 360, 640, 366, 860);
  vig.addColorStop(0, 'rgba(2,8,16,0)');
  vig.addColorStop(0.72, 'rgba(2,8,16,0.10)');
  vig.addColorStop(1, 'rgba(2,8,16,0.44)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, 1280, 720);
}
// Net bulge at a point: strongest at the impact height, cresting at t=0.5s then easing away.
function netBulge(ripple, dir, py) {
  if (!ripple) return 0;
  const rise = Math.sin(Math.min(1, ripple.t / 1.0) * Math.PI);
  const amp = 36 * rise * Math.exp(-Math.max(0, ripple.t - 0.5) * 0.9);
  const falloff = Math.exp(-Math.pow((py - ripple.y) / 34, 2));
  return -dir * amp * falloff * (0.72 + 0.28 * Math.cos((py - ripple.y) * 0.16 - ripple.t * 11)); // outward, away from the pitch
}
export function drawGoal(ctx, gx, dir, state) {
  const top = 366 - PITCH.goalMouth / 2, depth = PITCH.goalDepth;
  const backX = dir > 0 ? gx - depth : gx + depth;
  const ripple = state && state.netRipple && ((dir > 0 && state.netRipple.side === 'PRE') || (dir < 0 && state.netRipple.side === 'LAN')) ? state.netRipple : null;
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
export function drawBoards(ctx) {
  // Two slim boards sit in the gap between scorebug and touchline, clear of the pitch and the crowd.
  const boards = [
    ['LANEWARD PARK', '#12c9b8', 96], ['PRESSFORD', '#ff6a4d', 1058],
  ];
  boards.forEach(([text, color, bx]) => {
    ctx.fillStyle = '#0b2233'; ctx.fillRect(bx, 94, 126, 20);
    ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 1; ctx.strokeRect(bx, 94, 126, 20);
    ctx.fillStyle = color; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center'; ctx.fillText(text, bx + 63, 108);
  });
}
