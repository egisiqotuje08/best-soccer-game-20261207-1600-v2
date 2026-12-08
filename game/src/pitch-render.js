// Pitch rendering: floodlit stadium bowl, perspective turf, marked lines, goals and LED boards.
// Everything is drawn through the broadcast projection, so the surface has depth: tiered stands
// behind the far touchline, light pooling on the grass, goals standing at each end.
import { PITCH } from './config.js';
import { proj, projLine, projRectPath } from './projection.js';

function quad(ctx, pts) {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
}

export function drawPitch(ctx, state) {
  const { x, y, width, height } = PITCH;
  drawStadiumBowl(ctx);
  // Perspective checker turf: each mown cell is a projected quad, far cells cooler and darker,
  // near cells richer — the gradient a floodlit pitch shows from a broadcast gantry.
  const cols = 12, rows = 6;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const lx = x + (width / cols) * i, ly = y + (height / rows) * j;
    const cw = width / cols, ch = height / rows;
    const depth = j / (rows - 1);
    const lit = (i + j) % 2 === 0;
    const base = lit ? [34, 148, 74] : [21, 108, 54];
    const shade = 0.78 + depth * 0.30;
    ctx.fillStyle = `rgb(${Math.round(base[0] * shade)},${Math.round(base[1] * shade)},${Math.round(base[2] * shade)})`;
    quad(ctx, [proj(lx, ly), proj(lx + cw, ly), proj(lx + cw, ly + ch), proj(lx, ly + ch)]);
    ctx.fill();
  }
  // Floodlight sheen + worn patches, clipped to the projected surface.
  ctx.save();
  projRectPath(ctx, x, y, width, height); ctx.clip();
  for (const [sx, sw] of [[x + 90, 260], [x + 620, 320]]) {
    const a = proj(sx, y), b = proj(sx + sw, y + height);
    const sheen = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    sheen.addColorStop(0, 'rgba(255,250,215,0)'); sheen.addColorStop(0.5, 'rgba(255,250,215,0.10)'); sheen.addColorStop(1, 'rgba(255,250,215,0)');
    ctx.fillStyle = sheen; ctx.fillRect(0, 0, 1280, 720);
  }
  for (const [wx, wy, wr] of [[x + width / 2, y + height / 2, 110], [x + 70, y + height / 2, 85], [x + width - 70, y + height / 2, 85]]) {
    const c = proj(wx, wy);
    const wear = ctx.createRadialGradient(c.x, c.y, 6, c.x, c.y, wr * c.s);
    wear.addColorStop(0, 'rgba(216,198,132,0.14)'); wear.addColorStop(1, 'rgba(216,198,132,0)');
    ctx.fillStyle = wear; ctx.beginPath(); ctx.ellipse(c.x, c.y, wr * c.s, wr * c.s * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Centre light pool: the middle of the pitch glows brightest under the lights.
  const mid = proj(x + width / 2, y + height / 2);
  const pool = ctx.createRadialGradient(mid.x, mid.y, 40, mid.x, mid.y, 560);
  pool.addColorStop(0, 'rgba(255,250,215,0.10)'); pool.addColorStop(1, 'rgba(255,250,215,0)');
  ctx.fillStyle = pool; ctx.fillRect(0, 0, 1280, 720);
  // Rain sheen: shallow puddles catch the floodlights as pale streaks on the wet turf.
  if (state.weather === 'rain') {
    for (let i = 0; i < 16; i++) {
      const px = x + 60 + ((i * 173.3) % (width - 120)), py = y + 30 + ((i * 211.7) % (height - 60));
      const c = proj(px, py), w = (26 + (i % 4) * 9) * c.s;
      ctx.fillStyle = 'rgba(190,225,255,0.10)';
      ctx.beginPath(); ctx.ellipse(c.x, c.y, w, w * 0.20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(230,245,255,0.16)';
      ctx.beginPath(); ctx.ellipse(c.x - w * 0.25, c.y - 1, w * 0.45, w * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  drawMarkings(ctx, state);
  drawBoards(ctx);
  drawFloodlights(ctx);
}

function drawMarkings(ctx, state) {
  const { x, y, width, height } = PITCH;
  ctx.strokeStyle = 'rgba(255,255,255,0.97)'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
  projRectPath(ctx, x, y, width, height); ctx.stroke();
  ctx.beginPath(); projLine(ctx, x + width / 2, y, x + width / 2, y + height, 12); ctx.stroke();
  // Centre circle as a projected ellipse arc, sampled point by point.
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const p = proj(x + width / 2 + Math.cos(a) * 74, y + height / 2 + Math.sin(a) * 74);
    i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  const spot = proj(x + width / 2, y + height / 2);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(spot.x, spot.y, 4, 0, Math.PI * 2); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + width, dir = side === 0 ? 1 : -1;
    projRectPath(ctx, side === 0 ? x : x + width - 150, y + height / 2 - 130, 150, 260); ctx.stroke();
    projRectPath(ctx, side === 0 ? x : x + width - 58, y + height / 2 - 64, 58, 128); ctx.stroke();
    const ps = proj(gx + dir * 104, y + height / 2);
    ctx.beginPath(); ctx.arc(ps.x, ps.y, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const a = (side === 0 ? -0.9 : Math.PI - 0.9) + (i / 16) * 1.8;
      const p = proj(gx + dir * 150 + Math.cos(a) * 56, y + height / 2 + Math.sin(a) * 56);
      i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    drawGoal(ctx, gx, dir, state);
  }
  for (const [cx, cy, a0] of [[x, y, 0], [x + width, y, Math.PI / 2], [x + width, y + height, Math.PI], [x, y + height, -Math.PI / 2]]) {
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const a = a0 + (i / 8) * (Math.PI / 2);
      const p = proj(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16);
      i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
}

// The bowl behind the far touchline and down both ends: three dark tiers with a lit rim,
// so the crowd (drawn by effects.js) sits in architecture, not on a flat backdrop.
function drawStadiumBowl(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#050f1e'); sky.addColorStop(0.14, '#0a1e33'); sky.addColorStop(0.5, '#081a29'); sky.addColorStop(1, '#040b14');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 720);
  // Far stand: three stepped tiers across the top, each a touch lighter toward the pitch.
  const tiers = [[0, 20, '#0d2438'], [20, 40, '#102c44'], [40, 58, '#143650']];
  for (const [ty, by, color] of tiers) { ctx.fillStyle = color; ctx.fillRect(0, ty, 1280, by - ty); }
  ctx.fillStyle = 'rgba(255,209,102,0.75)'; ctx.fillRect(0, 57, 1280, 2.5); // lit rim above the boards
  // End stands: angled walls of tiers running from the far corners toward the camera.
  for (const side of [0, 1]) {
    const topX = side === 0 ? 0 : 1280, innerTop = side === 0 ? 168 : 1112, innerBot = side === 0 ? 40 : 1240;
    ctx.fillStyle = '#0c2236';
    quad(ctx, [{ x: topX, y: 0 }, { x: innerTop, y: 80 }, { x: innerBot, y: 720 }, { x: topX, y: 720 }]); ctx.fill();
    ctx.beginPath(); ctx.moveTo(innerTop, 80); ctx.lineTo(innerBot, 720); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,209,102,0.5)'; ctx.stroke();
  }
  // Roof shadow band: the top of the frame falls away so the pitch carries the light.
  const roof = ctx.createLinearGradient(0, 0, 0, 90);
  roof.addColorStop(0, 'rgba(2,6,12,0.55)'); roof.addColorStop(1, 'rgba(2,6,12,0)');
  ctx.fillStyle = roof; ctx.fillRect(0, 0, 1280, 90);
}

export function drawFloodlights(ctx) {
  // Four pylons: the far pair towers over the stand, the near pair frames the shot.
  const pylons = [[128, 34, 1], [1152, 34, 1], [22, 628, 0.7], [1258, 628, 0.7]];
  for (const [fx, fy, sc] of pylons) {
    const glow = ctx.createRadialGradient(fx, fy, 4, fx, fy, 300 * sc);
    glow.addColorStop(0, 'rgba(255,246,200,0.30)'); glow.addColorStop(1, 'rgba(255,246,200,0)');
    ctx.fillStyle = glow; ctx.fillRect(fx - 300 * sc, fy - 300 * sc, 600 * sc, 600 * sc);
    // Beam cone toward the middle of the pitch.
    ctx.fillStyle = 'rgba(255,244,190,0.05)';
    ctx.beginPath(); ctx.moveTo(fx, fy);
    ctx.lineTo(640 + (fx < 640 ? -300 : 300), 380 + (fy < 360 ? -160 : 160));
    ctx.lineTo(640 + (fx < 640 ? 40 : -40), 380 + (fy < 360 ? 170 : -170));
    ctx.closePath(); ctx.fill();
    // Mast and lamp bank.
    ctx.strokeStyle = 'rgba(180,205,230,0.8)'; ctx.lineWidth = 3 * sc;
    ctx.beginPath(); ctx.moveTo(fx, fy + 8 * sc); ctx.lineTo(fx, fy + (fy < 360 ? 44 : -6) * sc); ctx.stroke();
    ctx.fillStyle = '#0b2233'; ctx.fillRect(fx - 20 * sc, fy - 13 * sc, 40 * sc, 26 * sc);
    ctx.fillStyle = '#fff8d6';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { ctx.beginPath(); ctx.arc(fx - 14 * sc + c * 9.5 * sc, fy - 6 * sc + r * 12 * sc, 3.2 * sc, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,248,214,0.65)'; ctx.lineWidth = 1.4; ctx.strokeRect(fx - 20 * sc, fy - 13 * sc, 40 * sc, 26 * sc);
  }
  const vig = ctx.createRadialGradient(640, 380, 380, 640, 380, 880);
  vig.addColorStop(0, 'rgba(2,8,16,0)'); vig.addColorStop(0.74, 'rgba(2,8,16,0.08)'); vig.addColorStop(1, 'rgba(2,8,16,0.40)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, 1280, 720);
}

// Net bulge at a point: strongest at the impact height, cresting at t=0.5s then easing away.
function netBulge(ripple, dir, py) {
  if (!ripple) return 0;
  const rise = Math.sin(Math.min(1, ripple.t / 1.0) * Math.PI);
  const amp = 42 * rise * Math.exp(-Math.max(0, ripple.t - 0.5) * 0.9);
  const falloff = Math.exp(-Math.pow((py - ripple.y) / 34, 2));
  return -dir * amp * falloff * (0.72 + 0.28 * Math.cos((py - ripple.y) * 0.16 - ripple.t * 11));
}
export function drawGoal(ctx, gx, dir, state) {
  const topY = 366 - PITCH.goalMouth / 2, botY = 366 + PITCH.goalMouth / 2;
  const ripple = state && state.netRipple && ((dir > 0 && state.netRipple.side === 'PRE') || (dir < 0 && state.netRipple.side === 'LAN')) ? state.netRipple : null;
  const fTop = proj(gx, topY), fBot = proj(gx, botY);
  // Net box standing off the line: back frame lifted and pushed out, mesh between the frames.
  const out = dir > 0 ? -1 : 1;
  const bTop = { x: fTop.x + out * 30, y: fTop.y - 16 }, bBot = { x: fBot.x + out * 30, y: fBot.y - 4 };
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  quad(ctx, [fTop, bTop, bBot, fBot]); ctx.fill();
  ctx.strokeStyle = ripple ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2;
  for (let i = 0; i <= 5; i++) {
    const f = i / 5;
    const fy = fTop.y + (fBot.y - fTop.y) * f, by = bTop.y + (bBot.y - bTop.y) * f;
    const logicalY = topY + PITCH.goalMouth * f;
    const bulge = netBulge(ripple, dir, logicalY);
    ctx.beginPath(); ctx.moveTo(fTop.x + (fBot.x - fTop.x) * f, fy);
    ctx.quadraticCurveTo((fTop.x + bTop.x) / 2 + bulge * 0.6, (fy + by) / 2, bTop.x + bulge, by); ctx.stroke();
  }
  for (let i = 0; i <= 3; i++) {
    const f = i / 3;
    ctx.beginPath();
    ctx.moveTo(fTop.x + (bTop.x - fTop.x) * f, fTop.y + (bTop.y - fTop.y) * f);
    ctx.lineTo(fBot.x + (bBot.x - fBot.x) * f, fBot.y + (bBot.y - fBot.y) * f);
    ctx.stroke();
  }
  // Frame: front posts and crossbar read as one white goal mouth.
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fTop.x, fTop.y); ctx.lineTo(fBot.x, fBot.y); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(fTop.x, fTop.y); ctx.lineTo(bTop.x, bTop.y); ctx.lineTo(bBot.x, bBot.y); ctx.lineTo(fBot.x, fBot.y); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(fTop.x, fTop.y, 4.5, 0, Math.PI * 2); ctx.arc(fBot.x, fBot.y, 4.5, 0, Math.PI * 2); ctx.fill();
  if (ripple && ripple.t < 0.5) {
    const rp = proj(gx, ripple.y);
    ctx.strokeStyle = `rgba(255,209,102,${0.85 - ripple.t * 1.5})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(rp.x + out * 18, rp.y - 8, 10 + ripple.t * 44, 0, Math.PI * 2); ctx.stroke();
  }
}
export function drawBoards(ctx) {
  // LED boards along the far touchline, following its projected line between stand and turf.
  const a = proj(PITCH.x, PITCH.y), b = proj(PITCH.x + PITCH.width, PITCH.y);
  const top = 58, bot = Math.max(a.y, b.y) + 1;
  ctx.fillStyle = '#07182a';
  quad(ctx, [{ x: a.x, y: top }, { x: b.x, y: top }, { x: b.x, y: bot }, { x: a.x, y: bot }]); ctx.fill();
  // Two board messages sit in the gaps the scorebug leaves at each end of the far touchline.
  ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center';
  ctx.fillStyle = '#12c9b8'; ctx.fillText('LANEWARD PARK', a.x + 38, top + 16);
  ctx.fillStyle = '#ff6a4d'; ctx.fillText('PRESSFORD', b.x - 44, top + 16);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(a.x + 88, top + 3, 1.5, bot - top - 6);
  ctx.fillRect(b.x - 88, top + 3, 1.5, bot - top - 6);
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(a.x, top); ctx.lineTo(b.x, top); ctx.stroke();
}

// Sponsor hoardings along the near touchline, in front of the near crowd and above the
// broadcast strip — the colourful row a TV picture carries under the pitch.
export const SPONSOR_Y = 642, SPONSOR_H = 24;
const SPONSORS = [
  ['LANEWARD PARK', '#0a5c56', '#a7f3e8'],
  ['KESTREL ALE', '#8a5a12', '#ffe9b0'],
  ['NIGHT LEAGUE', '#1c3d6e', '#bcd8ff'],
  ['LANTERN BOOTS', '#14532d', '#c8f7d4'],
  ['HARBOUR AIR', '#3d4a6b', '#d7e4ff'],
];
export function drawSponsorBoards(ctx) {
  const x0 = 40, x1 = 1240, gap = 6;
  const bw = (x1 - x0 - gap * (SPONSORS.length - 1)) / SPONSORS.length;
  ctx.font = 'bold 15px Arial'; ctx.textAlign = 'center';
  SPONSORS.forEach(([label, bg, fg], i) => {
    const bx = x0 + i * (bw + gap);
    ctx.fillStyle = bg; ctx.fillRect(bx, SPONSOR_Y, bw, SPONSOR_H);
    ctx.fillStyle = 'rgba(255,255,255,0.20)'; ctx.fillRect(bx, SPONSOR_Y, bw, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(bx, SPONSOR_Y + SPONSOR_H - 3, bw, 3);
    ctx.fillStyle = fg; ctx.fillText(label, bx + bw / 2, SPONSOR_Y + 17);
  });
}
