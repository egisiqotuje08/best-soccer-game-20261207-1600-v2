// Pitch rendering: midnight stadium bowl, emerald diagonal mowing, amber floodlight pools,
// LED boards and dimensional goals. The identity is built to read in a 1280x720 frame and
// remain unmistakable in a 768px contact sheet. Signature: amber goal frames + a giant
// "LANEWARD" mown into the near touchline turf.
import { PITCH } from './config.js';
import { proj, projLine, projRectPath } from './projection.js';

const AMBER = '#ffd166';
const NAVY = '#061524';
const TURF_DARK = [15, 88, 51];
const TURF_MID = [24, 128, 68];
const TURF_LIT = [40, 160, 84];

function quad(ctx, pts) {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
}

function mixRgb(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function rgb(c) {
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function projectedCirclePath(ctx, cx, cy, r, steps = 56) {
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const p = proj(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
}

function projectedArc(ctx, cx, cy, r, a0, a1, steps = 18) {
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * (i / steps);
    const p = proj(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
}

export function drawPitch(ctx, state) {
  const { x, y, width, height } = PITCH;
  drawStadiumBowl(ctx);

  // One projected surface clip makes the diagonal mowing feel like a real broadcast pitch,
  // not a checkerboard grid. Bands are drawn oversized and clipped to the pitch.
  ctx.save();
  projRectPath(ctx, x, y, width, height);
  ctx.clip();

  const baseGrad = ctx.createLinearGradient(0, proj(x, y).y, 0, proj(x, y + height).y);
  baseGrad.addColorStop(0, '#0d5a38');
  baseGrad.addColorStop(0.45, '#178449');
  baseGrad.addColorStop(1, '#1d9b54');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 70, 1280, 580);

  const bandW = 118;
  for (let i = -8; i < 18; i++) {
    const lx1 = x - 520 + i * bandW;
    const lx2 = lx1 + bandW * 0.52;
    const p1 = proj(lx1, y - 12);
    const p2 = proj(lx2, y - 12);
    const p3 = proj(lx2 + height * 0.74, y + height + 18);
    const p4 = proj(lx1 + height * 0.74, y + height + 18);
    const tone = i % 2 === 0 ? mixRgb(TURF_MID, TURF_LIT, 0.28) : mixRgb(TURF_DARK, TURF_MID, 0.36);
    ctx.fillStyle = rgb(tone);
    quad(ctx, [p1, p2, p3, p4]);
    ctx.fill();
  }

  // Fine turf grain, deterministic from stripe index.
  for (let i = 0; i < 38; i++) {
    const ly = y + 10 + i * (height / 38);
    const a = proj(x, ly), b = proj(x + width, ly);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,20,10,0.045)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Giant tonal LANEWARD mown into the near-touchline turf — the singular signature,
  // darker/lighter green only, drawn under the markings so it never fights the lines.
  drawMownWordmark(ctx);

  // Warm floodlight pools and lane-like sheens.
  for (const [sx, sw, alpha] of [[x + 92, 280, 0.13], [x + 520, 300, 0.10], [x + 770, 270, 0.12]]) {
    const a = proj(sx, y), b = proj(sx + sw, y + height);
    const sheen = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    sheen.addColorStop(0, 'rgba(255,209,102,0)');
    sheen.addColorStop(0.48, `rgba(255,209,102,${alpha})`);
    sheen.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 1280, 720);
  }

  drawMownCupEmblem(ctx);

  // Worn patches near goals and centre, sized to read but not muddy the markings.
  for (const [wx, wy, rx, ry, a] of [
    [x + width / 2, y + height / 2, 122, 58, 0.10],
    [x + 68, y + height / 2, 92, 48, 0.16],
    [x + width - 68, y + height / 2, 92, 48, 0.16],
    [x + 160, y + 78, 72, 24, 0.08],
    [x + width - 160, y + height - 78, 72, 24, 0.08],
  ]) {
    const c = proj(wx, wy);
    const wear = ctx.createRadialGradient(c.x, c.y, 6, c.x, c.y, rx * c.s);
    wear.addColorStop(0, `rgba(220,190,115,${a})`);
    wear.addColorStop(1, 'rgba(220,190,115,0)');
    ctx.fillStyle = wear;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, rx * c.s, ry * c.s, -0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  const mid = proj(x + width / 2, y + height / 2);
  const pool = ctx.createRadialGradient(mid.x, mid.y, 30, mid.x, mid.y, 560);
  pool.addColorStop(0, 'rgba(255,246,198,0.11)');
  pool.addColorStop(0.55, 'rgba(255,246,198,0.035)');
  pool.addColorStop(1, 'rgba(255,246,198,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, 1280, 720);

  if (state.weather === 'rain') {
    for (let i = 0; i < 18; i++) {
      const px = x + 58 + ((i * 173.3) % (width - 116));
      const py = y + 30 + ((i * 211.7) % (height - 60));
      const c = proj(px, py);
      const w = (30 + (i % 5) * 9) * c.s;
      ctx.fillStyle = 'rgba(180,225,255,0.12)';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, w, w * 0.17, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(235,250,255,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(c.x - w * 0.38, c.y - 1);
      ctx.lineTo(c.x + w * 0.22, c.y - 3);
      ctx.stroke();
    }
  }

  ctx.restore();

  drawMarkings(ctx, state);
  drawCornerFlags(ctx);
  drawBoards(ctx);
  drawFloodlights(ctx);

  // Thin amber keyline: turns the screenshot into a premium broadcast plate.
  ctx.strokeStyle = 'rgba(255,209,102,0.72)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10.5, 10.5, 1259, 699);
}

// Signature: "LANEWARD" mown into the turf along the near touchline, inside the pitch.
// Tonal only (darker/lighter green), low alpha, drawn before markings so the white lines
// always sit on top and stay crisp. Deterministic block letters on a projected baseline.
function drawMownWordmark(ctx) {
  const { x, y, width, height } = PITCH;
  // 5x7 block glyphs — only the letters we need.
  const G = {
    L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
    R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  };
  const word = 'LANEWARD';
  const baseY = y + height - 42;          // just inside the near touchline
  const cell = 7.6;                       // logical units per block cell
  const glyphW = 5 * cell, gap = cell * 1.5;
  const totalW = word.length * glyphW + (word.length - 1) * gap;
  const startX = x + (width - totalW) / 2;

  for (let gi = 0; gi < word.length; gi++) {
    const rows = G[word[gi]];
    const gx = startX + gi * (glyphW + gap);
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (rows[r][col] !== '1') continue;
        const lx = gx + col * cell;
        const ly = baseY + r * cell;
        const p1 = proj(lx, ly), p2 = proj(lx + cell, ly);
        const p3 = proj(lx + cell, ly + cell), p4 = proj(lx, ly + cell);
        // Alternate tone per cell for a mown ribbed look; very subtle.
        const lighter = (r + col) % 2 === 0;
        ctx.fillStyle = lighter ? 'rgba(210,255,205,0.055)' : 'rgba(0,30,15,0.07)';
        quad(ctx, [p1, p2, p3, p4]);
        ctx.fill();
      }
    }
  }
}

function drawMownCupEmblem(ctx) {
  const { x, y, width, height } = PITCH;
  const cx = x + width / 2;
  const cy = y + height / 2;
  const c = proj(cx, cy);
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = '#d4f8ce';
  ctx.lineWidth = 2.2;
  projectedCirclePath(ctx, cx, cy, 54, 42);
  ctx.stroke();

  // Amber ring accent around the emblem — part of the singular identity.
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 2.4;
  projectedCirclePath(ctx, cx, cy, 60, 42);
  ctx.stroke();

  const cup = [
    proj(cx - 28, cy - 30), proj(cx + 28, cy - 30), proj(cx + 20, cy + 15),
    proj(cx + 8, cy + 28), proj(cx + 8, cy + 43), proj(cx + 28, cy + 43),
    proj(cx + 28, cy + 52), proj(cx - 28, cy + 52), proj(cx - 28, cy + 43),
    proj(cx - 8, cy + 43), proj(cx - 8, cy + 28), proj(cx - 20, cy + 15),
  ];
  ctx.fillStyle = '#eaffd8';
  quad(ctx, cup);
  ctx.fill();

  ctx.strokeStyle = '#eaffd8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const l1 = proj(cx - 28, cy - 23), l2 = proj(cx - 54, cy - 16), l3 = proj(cx - 40, cy + 4), l4 = proj(cx - 23, cy - 3);
  ctx.moveTo(l1.x, l1.y); ctx.quadraticCurveTo(l2.x, l2.y, l3.x, l3.y); ctx.quadraticCurveTo(l4.x, l4.y, l1.x, l1.y);
  ctx.stroke();
  ctx.beginPath();
  const r1 = proj(cx + 28, cy - 23), r2 = proj(cx + 54, cy - 16), r3 = proj(cx + 40, cy + 4), r4 = proj(cx + 23, cy - 3);
  ctx.moveTo(r1.x, r1.y); ctx.quadraticCurveTo(r2.x, r2.y, r3.x, r3.y); ctx.quadraticCurveTo(r4.x, r4.y, r1.x, r1.y);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,209,102,0.34)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + 6, 88 * c.s, 35 * c.s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMarkings(ctx, state) {
  const { x, y, width, height } = PITCH;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,248,0.96)';
  ctx.lineWidth = 3.1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  projRectPath(ctx, x, y, width, height);
  ctx.stroke();

  ctx.beginPath();
  projLine(ctx, x + width / 2, y, x + width / 2, y + height, 12);
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i <= 56; i++) {
    const a = (i / 56) * Math.PI * 2;
    const p = proj(x + width / 2 + Math.cos(a) * 74, y + height / 2 + Math.sin(a) * 74);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();

  const spot = proj(x + width / 2, y + height / 2);
  ctx.fillStyle = '#fffef2';
  ctx.beginPath();
  ctx.arc(spot.x, spot.y, 4.2, 0, Math.PI * 2);
  ctx.fill();

  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + width;
    const dir = side === 0 ? 1 : -1;
    projRectPath(ctx, side === 0 ? x : x + width - 150, y + height / 2 - 130, 150, 260);
    ctx.stroke();
    projRectPath(ctx, side === 0 ? x : x + width - 58, y + height / 2 - 64, 58, 128);
    ctx.stroke();

    const ps = proj(gx + dir * 104, y + height / 2);
    ctx.beginPath();
    ctx.arc(ps.x, ps.y, 3.6, 0, Math.PI * 2);
    ctx.fill();

    const arcCx = gx + dir * 150;
    const arcBase = side === 0 ? -0.92 : Math.PI - 0.92;
    projectedArc(ctx, arcCx, y + height / 2, 56, arcBase, arcBase + 1.84, 18);
    ctx.stroke();

    drawGoal(ctx, gx, dir, state);
  }

  for (const [cx, cy, a0] of [
    [x, y, 0],
    [x + width, y, Math.PI / 2],
    [x + width, y + height, Math.PI],
    [x, y + height, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const a = a0 + (i / 10) * (Math.PI / 2);
      const p = proj(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }

  ctx.restore();
}

function drawCornerFlags(ctx) {
  const { x, y, width, height } = PITCH;
  const flags = [
    [x, y, 1],
    [x + width, y, -1],
    [x + width, y + height, -1],
    [x, y + height, 1],
  ];
  for (const [fx, fy, dir] of flags) {
    const p = proj(fx, fy);
    const sc = p.s;
    ctx.strokeStyle = '#fff7d8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y - 24 * sc);
    ctx.stroke();

    ctx.fillStyle = dir > 0 ? '#12c9b8' : '#ff6a4d';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 24 * sc);
    ctx.lineTo(p.x + dir * 18 * sc, p.y - 19 * sc);
    ctx.lineTo(p.x, p.y - 14 * sc);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 10 * sc, 3.5 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Midnight stadium architecture: tiered far stand, angled end bowls, amber rim lighting.
function drawStadiumBowl(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#030914');
  sky.addColorStop(0.16, '#06192c');
  sky.addColorStop(0.52, '#071a2b');
  sky.addColorStop(1, '#030813');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);

  const tiers = [
    [0, 17, '#071827'],
    [17, 35, '#0b2135'],
    [35, 55, '#102c43'],
    [55, 75, '#12364f'],
  ];
  for (const [ty, by, color] of tiers) {
    ctx.fillStyle = color;
    ctx.fillRect(0, ty, 1280, by - ty);
  }

  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,209,102,0.12)' : 'rgba(18,201,184,0.10)';
    ctx.fillRect(70 + i * 135, 36, 72, 3);
  }

  ctx.fillStyle = 'rgba(255,209,102,0.78)';
  ctx.fillRect(0, 73, 1280, 2.5);

  for (const side of [0, 1]) {
    const topX = side === 0 ? 0 : 1280;
    const innerTop = side === 0 ? 170 : 1110;
    const innerBot = side === 0 ? 36 : 1244;
    ctx.fillStyle = side === 0 ? '#091d31' : '#0a2034';
    quad(ctx, [{ x: topX, y: 0 }, { x: innerTop, y: 112 }, { x: innerBot, y: 720 }, { x: topX, y: 720 }]);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,209,102,0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(innerTop, 112);
    ctx.lineTo(innerBot, 720);
    ctx.stroke();

    for (let r = 0; r < 5; r++) {
      ctx.strokeStyle = `rgba(255,255,255,${0.06 - r * 0.004})`;
      ctx.beginPath();
      const y0 = 150 + r * 94;
      ctx.moveTo(side === 0 ? innerTop - r * 22 : innerTop + r * 22, y0);
      ctx.lineTo(side === 0 ? innerBot + r * 8 : innerBot - r * 8, y0 + 330);
      ctx.stroke();
    }
  }

  const roof = ctx.createLinearGradient(0, 0, 0, 96);
  roof.addColorStop(0, 'rgba(1,5,12,0.78)');
  roof.addColorStop(1, 'rgba(1,5,12,0)');
  ctx.fillStyle = roof;
  ctx.fillRect(0, 0, 1280, 96);
}

export function drawFloodlights(ctx) {
  const pylons = [[118, 38, 1], [1162, 38, 1], [24, 626, 0.66], [1256, 626, 0.66]];
  for (const [fx, fy, sc] of pylons) {
    const glow = ctx.createRadialGradient(fx, fy, 4, fx, fy, 310 * sc);
    glow.addColorStop(0, 'rgba(255,230,165,0.34)');
    glow.addColorStop(0.22, 'rgba(255,209,102,0.13)');
    glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 310 * sc, fy - 310 * sc, 620 * sc, 620 * sc);

    ctx.fillStyle = 'rgba(255,226,155,0.045)';
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(640 + (fx < 640 ? -360 : 360), 362 + (fy < 360 ? -120 : 120));
    ctx.lineTo(640 + (fx < 640 ? 70 : -70), 398 + (fy < 360 ? 150 : -150));
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(160,194,216,0.72)';
    ctx.lineWidth = 3 * sc;
    ctx.beginPath();
    ctx.moveTo(fx, fy + 8 * sc);
    ctx.lineTo(fx, fy + (fy < 360 ? 46 : -8) * sc);
    ctx.stroke();

    ctx.fillStyle = '#071827';
    ctx.fillRect(fx - 23 * sc, fy - 14 * sc, 46 * sc, 28 * sc);
    ctx.fillStyle = '#fff5c9';
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 5; c++) {
        ctx.beginPath();
        ctx.arc(fx - 16 * sc + c * 8 * sc, fy - 6 * sc + r * 12 * sc, 2.9 * sc, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = 'rgba(255,248,214,0.62)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(fx - 23 * sc, fy - 14 * sc, 46 * sc, 28 * sc);
  }

  const vig = ctx.createRadialGradient(640, 372, 380, 640, 372, 890);
  vig.addColorStop(0, 'rgba(2,8,16,0)');
  vig.addColorStop(0.76, 'rgba(2,8,16,0.10)');
  vig.addColorStop(1, 'rgba(2,8,16,0.46)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1280, 720);
}

// Net bulge at a point: strongest at the impact height, cresting then easing away.
// Round 8: amplitude up ~30% so the goal moment punches in a still.
function netBulge(ripple, dir, py) {
  if (!ripple) return 0;
  const rise = Math.sin(Math.min(1, ripple.t / 1.0) * Math.PI);
  const amp = 52 * rise * Math.exp(-Math.max(0, ripple.t - 0.5) * 0.95);
  const falloff = Math.exp(-Math.pow((py - ripple.y) / 34, 2));
  return -dir * amp * falloff * (0.72 + 0.28 * Math.cos((py - ripple.y) * 0.16 - ripple.t * 11));
}

export function drawGoal(ctx, gx, dir, state) {
  const topY = PITCH.y + PITCH.height / 2 - PITCH.goalMouth / 2;
  const botY = PITCH.y + PITCH.height / 2 + PITCH.goalMouth / 2;
  const ripple = state && state.netRipple && ((dir > 0 && state.netRipple.side === 'PRE') || (dir < 0 && state.netRipple.side === 'LAN')) ? state.netRipple : null;

  const fTop = proj(gx, topY);
  const fBot = proj(gx, botY);
  const out = dir > 0 ? -1 : 1;
  const bTop = { x: fTop.x + out * 32, y: fTop.y - 17 };
  const bBot = { x: fBot.x + out * 32, y: fBot.y - 4 };
  const roofTop = { x: bTop.x + out * 8, y: bTop.y + 5 };
  const roofBot = { x: bBot.x + out * 8, y: bBot.y - 4 };

  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  quad(ctx, [fTop, bTop, bBot, fBot]);
  ctx.fill();

  ctx.strokeStyle = ripple ? 'rgba(255,255,255,0.96)' : 'rgba(255,255,255,0.58)';
  ctx.lineWidth = 1.15;
  for (let i = 0; i <= 7; i++) {
    const f = i / 7;
    const fy = fTop.y + (fBot.y - fTop.y) * f;
    const by = bTop.y + (bBot.y - bTop.y) * f;
    const logicalY = topY + PITCH.goalMouth * f;
    const bulge = netBulge(ripple, dir, logicalY);
    ctx.beginPath();
    ctx.moveTo(fTop.x, fy);
    ctx.quadraticCurveTo((fTop.x + bTop.x) / 2 + bulge * 0.55, (fy + by) / 2, bTop.x + bulge, by);
    ctx.stroke();
  }
  for (let i = 0; i <= 4; i++) {
    const f = i / 4;
    ctx.beginPath();
    ctx.moveTo(fTop.x + (bTop.x - fTop.x) * f, fTop.y + (bTop.y - fTop.y) * f);
    ctx.lineTo(fBot.x + (bBot.x - fBot.x) * f, fBot.y + (bBot.y - fBot.y) * f);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.beginPath();
  ctx.moveTo(bTop.x, bTop.y);
  ctx.lineTo(roofTop.x, roofTop.y);
  ctx.lineTo(roofBot.x, roofBot.y);
  ctx.lineTo(bBot.x, bBot.y);
  ctx.stroke();

  // Signature amber goal frame: a soft amber glow behind the posts + crossbar, then the
  // amber frame itself. No other entry has amber posts — this reads instantly in the sheet.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,209,102,0.30)';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fTop.x, fTop.y);
  ctx.lineTo(fBot.x, fBot.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(fTop.x, fTop.y);
  ctx.lineTo(bTop.x, bTop.y);
  ctx.lineTo(bBot.x, bBot.y);
  ctx.lineTo(fBot.x, fBot.y);
  ctx.stroke();
  ctx.restore();

  // Amber front posts + crossbar.
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fTop.x, fTop.y);
  ctx.lineTo(fBot.x, fBot.y);
  ctx.stroke();

  // Amber side-bars (depth frame).
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(fTop.x, fTop.y);
  ctx.lineTo(bTop.x, bTop.y);
  ctx.lineTo(bBot.x, bBot.y);
  ctx.lineTo(fBot.x, fBot.y);
  ctx.stroke();

  // Bright inner highlight so the amber posts gleam.
  ctx.strokeStyle = 'rgba(255,244,214,0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(fTop.x, fTop.y);
  ctx.lineTo(fBot.x, fBot.y);
  ctx.stroke();

  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.arc(fTop.x, fTop.y, 5.0, 0, Math.PI * 2);
  ctx.arc(fBot.x, fBot.y, 5.0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,244,214,0.9)';
  ctx.beginPath();
  ctx.arc(fTop.x, fTop.y, 1.9, 0, Math.PI * 2);
  ctx.arc(fBot.x, fBot.y, 1.9, 0, Math.PI * 2);
  ctx.fill();

  if (ripple && ripple.t < 0.58) {
    const rp = proj(gx, ripple.y);
    ctx.strokeStyle = `rgba(255,209,102,${0.88 - ripple.t * 1.35})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(rp.x + out * 18, rp.y - 8, 10 + ripple.t * 46, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawBoards(ctx) {
  const a = proj(PITCH.x, PITCH.y);
  const b = proj(PITCH.x + PITCH.width, PITCH.y);
  const top = 89;
  const bot = Math.max(a.y, b.y) + 1;

  ctx.fillStyle = '#061827';
  quad(ctx, [{ x: a.x, y: top }, { x: b.x, y: top }, { x: b.x, y: bot }, { x: a.x, y: bot }]);
  ctx.fill();

  const messages = [
    ['LANEWARD CUP', '#ffd166'],
    ['THREAD THE GAP', '#12c9b8'],
    ['NIGHT BOOTS', '#f8f9fa'],
    ['PRESSFORD', '#ff6a4d'],
    ['xG LIVE', '#ffd166'],
  ];

  const span = b.x - a.x;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  messages.forEach(([label, color], i) => {
    const bx = a.x + span * ((i + 0.5) / messages.length);
    const bw = span / messages.length - 8;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(18,201,184,0.055)';
    ctx.fillRect(bx - bw / 2, top + 4, bw, bot - top - 8);
    ctx.fillStyle = color;
    ctx.font = 'bold 13px Arial Narrow, Arial, sans-serif';
    ctx.fillText(label, bx, top + (bot - top) / 2 + 1);
  });

  ctx.strokeStyle = 'rgba(255,209,102,0.62)';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(a.x, top);
  ctx.lineTo(b.x, top);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.beginPath();
  ctx.moveTo(a.x, bot);
  ctx.lineTo(b.x, bot);
  ctx.stroke();
}

// Sponsor hoardings along the near touchline, in front of the near crowd and above the broadcast strip.
export const SPONSOR_Y = 642, SPONSOR_H = 24;

const SPONSORS = [
  ['LANEWARD PARK', '#083b4c', '#a7f3e8'],
  ['KESTREL ALE', '#8a5a12', '#ffe9b0'],
  ['NIGHT LEAGUE', '#102a4f', '#bcd8ff'],
  ['LANTERN BOOTS', '#14532d', '#c8f7d4'],
  ['HARBOUR AIR', '#303a63', '#d7e4ff'],
];

export function drawSponsorBoards(ctx) {
  const x0 = 40, x1 = 1240, gap = 6;
  const bw = (x1 - x0 - gap * (SPONSORS.length - 1)) / SPONSORS.length;
  ctx.font = 'bold 15px Arial Narrow, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  SPONSORS.forEach(([label, bg, fg], i) => {
    const bx = x0 + i * (bw + gap);
    ctx.fillStyle = bg;
    ctx.fillRect(bx, SPONSOR_Y, bw, SPONSOR_H);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,209,102,0.20)' : 'rgba(18,201,184,0.18)';
    ctx.fillRect(bx, SPONSOR_Y, bw, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(bx, SPONSOR_Y + SPONSOR_H - 3, bw, 3);
    ctx.fillStyle = fg;
    ctx.fillText(label, bx + bw / 2, SPONSOR_Y + 17);
  });
}