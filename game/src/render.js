// Match rendering: crafted figures, restrained tactical depth cues and airborne-ball readability.
export const RENDER_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { BALL, PITCH, TEAM_AWAY, TEAM_HOME, clamp } from './config.js';
import { ballOwner, offsideLineX } from './state.js';
import { visibleLanes } from './passing.js';
import { drawCrowd } from './effects.js';
import { drawBoards, drawPitch, drawSponsorBoards } from './pitch-render.js';
import { proj, projLine } from './projection.js';
import { drawFeatureStrip, drawScoreboard } from './scoreboard.js';
import { drawHud, drawPlayerCard, drawRadar } from './hud.js';
import { drawBanner, drawHeadline, drawTicker } from './ticker.js';
import { drawFullTime, drawMenu } from './screens.js';

export {
  drawPitch, drawScoreboard, drawFeatureStrip, drawHud, drawPlayerCard,
  drawRadar, drawTicker, drawHeadline, drawBanner, drawMenu, drawFullTime
};

const AMBER = '#f4bd55';
const NAVY = '#061522';
const SKINS = ['#f5d1ad', '#d49a70', '#ad704d', '#7d4d35', '#f0b98d', '#5d382b'];
const HAIRS = ['#171412', '#35251b', '#76502f', '#111419', '#4b3025', '#c19a62'];

function appearance(p) {
  const n = (p.number || 0) + (p.team === 'PRE' ? 13 : 0);
  return {
    skin: SKINS[n % SKINS.length],
    hair: HAIRS[(n * 5 + 2) % HAIRS.length],
    style: n % 4
  };
}
function direction(p) {
  if (Math.abs(p.vx || 0) > 10) return Math.sign(p.vx);
  return Math.cos(p.facing || 0) >= 0 ? 1 : -1;
}
function polygon(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
}
function head(ctx, skin, hair, style, x, y, r) {
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + r * .76, y - r * .12);
  ctx.lineTo(x + r * 1.17, y + r * .12);
  ctx.lineTo(x + r * .76, y + r * .31);
  ctx.fill();

  ctx.fillStyle = hair;
  if (style === 0) {
    ctx.beginPath(); ctx.arc(x - r * .12, y - r * .2, r, Math.PI * .84, Math.PI * 2.05); ctx.fill();
  } else if (style === 1) {
    ctx.beginPath(); ctx.ellipse(x, y - r * .55, r, r * .58, -.18, Math.PI, Math.PI * 2); ctx.fill();
    polygon(ctx, [[x + r * .25, y - r], [x + r, y - r * 1.3], [x + r * .68, y - r * .48]]); ctx.fill();
  } else if (style === 2) {
    ctx.beginPath(); ctx.arc(x - r * .12, y - r * .22, r, Math.PI * .85, Math.PI * 2.05); ctx.fill();
    ctx.beginPath(); ctx.arc(x - r * .95, y - r * .42, r * .43, 0, Math.PI * 2); ctx.fill();
  } else {
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(x - r * .68 + i * r * .34, y - r * .62 - (i % 2) * r * .18, r * .3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#17120f';
  ctx.beginPath(); ctx.arc(x + r * .44, y - r * .04, Math.max(1, r * .11), 0, Math.PI * 2); ctx.fill();
}
function playerPalette(p) {
  const home = p.team === 'LAN';
  const team = home ? TEAM_HOME : TEAM_AWAY;
  const gk = p.role === 'GK';
  return {
    team, gk,
    shirt: gk ? (home ? '#f3cc3e' : '#7857d9') : team.shirt,
    dark: gk ? (home ? '#b78b10' : '#4b319c') : team.shirtDark,
    shorts: gk ? (home ? '#24303b' : '#ececf2') : team.shorts,
    socks: gk ? (home ? '#f3cc3e' : '#7857d9') : team.socks,
    number: gk ? '#ffffff' : team.number
  };
}
function shirtPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(-9, -25);
  ctx.lineTo(-7, -43);
  ctx.quadraticCurveTo(0, -47, 7, -43);
  ctx.lineTo(10, -25);
  ctx.closePath();
}
function drawKitPattern(ctx, p, gk) {
  if (gk) {
    ctx.fillStyle = 'rgba(255,255,255,.82)';
    ctx.fillRect(-9, -42, 19, 3.5);
    ctx.fillRect(-9, -29, 19, 2);
  } else if (p.team === 'LAN') {
    // Home: bolder amber diagonal sash.
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 6.5;
    ctx.beginPath(); ctx.moveTo(-11, -44); ctx.lineTo(10, -24); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-11, -44); ctx.lineTo(10, -24); ctx.stroke();
  } else {
    // Away: coral with a thick white hoop.
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.fillRect(-10, -37, 21, 6.5);
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.fillRect(-10, -30, 21, 1.6);
  }
}
function groundRing(ctx, c, color, outer) {
  ctx.strokeStyle = color;
  ctx.lineWidth = outer ? 2 : 3;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + 22 * c.s, (outer ? 31 : 25) * c.s, (outer ? 11 : 8.5) * c.s, 0, 0, Math.PI * 2);
  ctx.stroke();
}
function directionWedge(ctx, p, c) {
  const a = p.facing || Math.atan2(p.vy || 0, p.vx || 1);
  const dx = Math.cos(a), dy = Math.sin(a) * .42;
  const bx = c.x + dx * 37 * c.s, by = c.y + 22 * c.s + dy * 37 * c.s;
  ctx.fillStyle = AMBER;
  polygon(ctx, [
    [bx + dx * 10, by + dy * 10],
    [bx - dy * 7 - dx * 6, by + dx * 7 - dy * 6],
    [bx + dy * 7 - dx * 6, by - dx * 7 - dy * 6]
  ]);
  ctx.fill();
}

export function drawPlayer(ctx, p, state, time) {
  const c = proj(p.x, p.y);
  const s = c.s;
  const pal = playerPalette(p);
  const look = appearance(p);
  const dir = direction(p);
  const speed = Math.hypot(p.vx || 0, p.vy || 0);
  const run = speed > 18;
  const phase = Math.sin(time * 10.5 + p.number * 1.61);
  const celebrating = p.celebrate > 0 || state.phase === 'goal';
  const bounce = celebrating
    ? Math.abs(Math.sin(time * 9 + p.number)) * 7
    : run ? Math.abs(Math.cos(time * 10.5 + p.number * 1.61)) * 1.3 : 0;

  // Ground shadows scale with the larger figures but stay proportional.
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.beginPath(); ctx.ellipse(c.x + 6 * s, c.y + 24 * s, 24 * s, 6.8 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath(); ctx.ellipse(c.x + 2 * s, c.y + 23 * s, 16 * s, 4.5 * s, 0, 0, Math.PI * 2); ctx.fill();

  if (p.id === state.activeId && p.team === 'LAN') {
    // Controlled-player double amber ring + chevron.
    groundRing(ctx, c, 'rgba(244,189,85,.5)', true);
    groundRing(ctx, c, AMBER, false);
    directionWedge(ctx, p, c);
  }

  ctx.save();
  ctx.translate(c.x, c.y + 25 * s - bounce * s);
  // Bodies drawn ~12% larger for instant readability at sheet size.
  ctx.scale(dir * s * 1.21, s * 1.21);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (p.dive) {
    // Diving keeper: stretched along the dive direction, faint motion arc, gloves reaching.
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.3)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(10, -14, 40, Math.PI * 1.05, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();

    ctx.rotate(-.39);
    ctx.scale(1.22, 0.9); // stretch along dive
    ctx.strokeStyle = pal.socks; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(-7, -3); ctx.lineTo(-22, 5); ctx.lineTo(-31, 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, 1); ctx.lineTo(-18, 13); ctx.lineTo(-24, 22); ctx.stroke();
    ctx.fillStyle = '#10161d';
    ctx.fillRect(-35, 12, 9, 4); ctx.fillRect(-28, 21, 9, 4);

    ctx.fillStyle = pal.shorts;
    ctx.beginPath(); ctx.roundRect(-11, -7, 14, 12, 3); ctx.fill();
    const dg = ctx.createLinearGradient(-5, -15, 22, 5);
    dg.addColorStop(0, pal.shirt); dg.addColorStop(1, pal.dark);
    ctx.fillStyle = dg;
    ctx.beginPath(); ctx.roundRect(-5, -15, 29, 20, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.84)'; ctx.fillRect(-5, -13, 29, 3);

    // Arms + gloves reach fully toward the ball.
    ctx.strokeStyle = look.skin; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(19, -10); ctx.lineTo(43, -20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, -4); ctx.lineTo(42, -9); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(48, -21, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(47, -9, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = AMBER; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(48, -21, 6.5, 0, Math.PI * 2); ctx.stroke();
    head(ctx, look.skin, look.hair, look.style, 25, -14, 8);

    ctx.font = 'bold 15px "Arial Narrow",Arial,sans-serif';
    ctx.textAlign = 'center'; ctx.lineWidth = 3.4; ctx.strokeStyle = NAVY;
    ctx.strokeText(String(p.number), 8, 0);
    ctx.fillStyle = '#fff'; ctx.fillText(String(p.number), 8, 0);
    ctx.restore();
    return;
  }

  const leg = (swing, front) => {
    const hx = front ? 2 : -2;
    const kx = hx + swing * 6;
    const ky = -12 - Math.abs(swing) * 1.2;
    const fx = hx + swing * 10 + 2;
    const fy = run ? -1 - Math.max(0, swing) * 3 : 0;
    ctx.strokeStyle = look.skin; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(hx, -22); ctx.lineTo(kx, ky); ctx.stroke();
    ctx.strokeStyle = pal.socks; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.fillStyle = '#10161d';
    ctx.beginPath(); ctx.roundRect(fx - 2, fy - 2.5, 9, 3.8, 1.5); ctx.fill();
  };
  const arm = (swing, front) => {
    const sx = front ? 4 : -3;
    let ex, ey, hx, hy;
    if (celebrating) {
      ex = sx + (front ? 5 : -5); ey = -48;
      hx = ex + (front ? 2 : -2); hy = -57;
    } else {
      ex = sx - swing * 4; ey = -34;
      hx = ex - swing * 3; hy = -27;
    }
    ctx.strokeStyle = pal.dark; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(sx, -40); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = look.skin; ctx.lineWidth = 4.8;
    ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
    if (pal.gk) {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(hx, hy, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  };

  const a = run ? phase : 0;
  leg(-a, false);
  arm(a, false);

  ctx.fillStyle = pal.shorts;
  ctx.beginPath(); ctx.roundRect(-9, -28, 18, 10, 3); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(-9, -21, 18, 2.4);
  // Away kit: coral shorts trim.
  if (p.team === 'PRE' && !pal.gk) {
    ctx.fillStyle = '#ff6a4d'; ctx.fillRect(-9, -28, 18, 1.8);
  }

  const grad = ctx.createLinearGradient(-9, -45, 10, -24);
  grad.addColorStop(0, pal.shirt);
  grad.addColorStop(.62, pal.shirt);
  grad.addColorStop(1, pal.dark);
  ctx.fillStyle = grad; shirtPath(ctx); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.2; ctx.stroke();

  ctx.save();
  shirtPath(ctx); ctx.clip();
  drawKitPattern(ctx, p, pal.gk);
  ctx.fillStyle = 'rgba(0,0,0,.17)'; ctx.fillRect(-10, -47, 3.4, 24);
  ctx.restore();

  // Crisper, larger shirt number on a cleaner plate.
  ctx.fillStyle = 'rgba(3,14,23,.5)';
  ctx.beginPath(); ctx.roundRect(-7.5, -42, 15, 15, 2.5); ctx.fill();
  ctx.font = 'bold 16px "Arial Narrow",Arial,sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = NAVY; ctx.lineWidth = 3.6;
  ctx.strokeText(String(p.number), 0, -29.5);
  ctx.fillStyle = pal.number; ctx.fillText(String(p.number), 0, -29.5);

  leg(a, true);
  arm(-a, true);
  head(ctx, look.skin, look.hair, look.style, 5, -50, 7.5);
  ctx.restore();
}

export function drawDepthTags(ctx, state) {
  if (!['play', 'goal', 'offside'].includes(state.phase)) return;
  const carrier = ballOwner(state) || state.players.find(p => p.id === state.ball.shotBy);
  if (!carrier) return;

  const presser = state.players
    .filter(p => p.team !== carrier.team && p.role !== 'GK' && !p.sentOff)
    .map(p => ({ p, d: Math.hypot(p.x - carrier.x, p.y - carrier.y) }))
    .sort((a, b) => a.d - b.d)[0];

  if (presser && presser.d < 175) {
    const c = proj(presser.p.x, presser.p.y);
    ctx.strokeStyle = 'rgba(255,106,77,.92)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(c.x, c.y + 22 * c.s, 27 * c.s, 9 * c.s, 0, 0, Math.PI * 2); ctx.stroke();
  }

  const c = proj(carrier.x, carrier.y);
  const text = `#${carrier.number}  ${carrier.role}`;
  ctx.font = 'bold 12px "Arial Narrow",Arial,sans-serif';
  const w = ctx.measureText(text).width + 18;
  const x = clamp(c.x - w / 2, 10, 1270 - w);
  const y = c.y - 38 * c.s - 18;
  ctx.fillStyle = 'rgba(6,21,34,.86)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 20, 3); ctx.fill();
  ctx.fillStyle = AMBER; ctx.fillRect(x, y, 3, 20);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.fillText(text, x + w / 2, y + 14);
}

// Teal pass lane: when the ball is travelling from a pass (no owner, low height),
// draw a subtle ribbon from the passer toward the receiving area so "a pass that
// travels" reads in a still frame.
function drawPassLane(ctx, state) {
  const b = state.ball;
  if (['menu', 'fulltime'].includes(state.phase)) return;
  if (b.ownerId != null && b.ownerId !== undefined) return;
  if (b.ownerId === undefined && ballOwner(state)) return;
  const z = Math.max(0, b.z || 0);
  if (z > 24) return; // passes stay low; this is not a shot/lob
  if (b.shotBy) return;
  const speed = Math.hypot(b.vx || 0, b.vy || 0);
  if (speed < 90) return;

  // Project from a little behind the ball toward where it is heading.
  const back = proj(b.x - (b.vx || 0) * 0.12, b.y - (b.vy || 0) * 0.12);
  const ahead = proj(b.x + (b.vx || 0) * 0.16, b.y + (b.vy || 0) * 0.16);
  const mx = (back.x + ahead.x) / 2;
  const my = (back.y + ahead.y) / 2 - 6;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [w, color] of [[12, 'rgba(18,201,184,.14)'], [3.2, 'rgba(120,255,225,.6)']]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(back.x, back.y);
    ctx.quadraticCurveTo(mx, my, ahead.x, ahead.y);
    ctx.stroke();
  }
  // Receiving target ring.
  ctx.strokeStyle = 'rgba(120,255,225,.7)';
  ctx.lineWidth = 1.7;
  ctx.beginPath(); ctx.ellipse(ahead.x, ahead.y, 9, 4.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

export function drawBall(ctx, state) {
  const b = state.ball;
  const c = proj(b.x, b.y);
  const z = Math.max(0, b.z || 0);
  const speed = Math.hypot(b.vx || 0, b.vy || 0);
  const flight = Boolean(b.shotBy || b.cornerFlight || z > 20);
  const trail = b.trail || [];

  ctx.lineCap = 'round';

  // Glowing amber ribbon trail: layered strokes give an additive-feel taper. On flight
  // the trail reads as a fast ribbon in a still; on the ground it is a faint whisper.
  if (trail.length > 1) {
    const layers = flight
      ? [[16, 0.10], [9, 0.20], [4.5, 0.42], [2, 0.8]]
      : [[5, 0.10], [2.4, 0.22]];
    for (const [baseW, baseA] of layers) {
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1], d = trail[i];
        const p0 = proj(a.x, a.y), p1 = proj(d.x, d.y);
        const f = i / trail.length; // taper: thin/faint at tail, thick/bright at ball
        ctx.strokeStyle = flight
          ? `rgba(255,209,102,${baseA * (0.25 + f * 0.95)})`
          : `rgba(235,247,255,${baseA * (0.3 + f * 0.8)})`;
        ctx.lineWidth = baseW * f * c.s + 0.6;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y - (a.z || 0) * .55 * p0.s);
        ctx.lineTo(p1.x, p1.y - (d.z || 0) * .55 * p1.s);
        ctx.stroke();
      }
    }
  }

  const ballY = c.y - z * .55 * c.s;
  const shadowX = c.x + z * .18 * c.s;
  const shadowY = c.y + 5 * c.s + z * .035 * c.s;
  const shrink = clamp(1 - z / 180, .2, 1);
  const alpha = clamp(.38 - z / 430, .1, .38);

  // Three short speed streaks directly behind the ball, opposite its velocity.
  if (flight && speed > 120) {
    const vlen = speed || 1;
    const ux = -(b.vx || 0) / vlen, uy = -(b.vy || 0) / vlen;
    const r0 = BALL.radius * c.s;
    for (let i = 0; i < 3; i++) {
      const off = (i - 1) * 3.4 * c.s;
      const px = -uy * off, py = ux * off * 0.55;
      const len = (16 + i % 2 * 6 + z * 0.12) * c.s;
      ctx.strokeStyle = `rgba(255,224,150,${0.5 - i * 0.12})`;
      ctx.lineWidth = (2.6 - i * 0.5) * c.s;
      ctx.beginPath();
      ctx.moveTo(c.x + px + ux * r0, ballY + py + uy * r0 * 0.55);
      ctx.lineTo(c.x + px + ux * (r0 + len), ballY + py + uy * (r0 + len) * 0.55);
      ctx.stroke();
    }
  }

  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(shadowX, shadowY, BALL.radius * 1.35 * shrink * c.s, 4.8 * shrink * c.s, 0, 0, Math.PI * 2);
  ctx.fill();

  if (z > 18) {
    ctx.strokeStyle = 'rgba(244,189,85,.72)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(c.x, ballY + 4); ctx.lineTo(shadowX, shadowY - 2); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(6,21,34,.82)';
    ctx.beginPath(); ctx.roundRect(shadowX - 12, shadowY + 5, 24, 15, 3); ctx.fill();
    ctx.fillStyle = AMBER;
    ctx.font = 'bold 9px "Arial Narrow",Arial,sans-serif';
    ctx.textAlign = 'center'; ctx.fillText(`${Math.round(z)}`, shadowX, shadowY + 16);
  }

  const r = BALL.radius * (1 + z / 300) * c.s;
  if (flight || speed > 260) {
    const halo = ctx.createRadialGradient(c.x, ballY, r * .3, c.x, ballY, r * 2.6);
    halo.addColorStop(0, 'rgba(255,209,102,.5)');
    halo.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(c.x, ballY, r * 2.6, 0, Math.PI * 2); ctx.fill();
  }

  const grad = ctx.createRadialGradient(c.x - r * .35, ballY - r * .4, r * .15, c.x, ballY, r);
  grad.addColorStop(0, '#fff');
  grad.addColorStop(.65, '#f4f5f1');
  grad.addColorStop(1, '#aab5bd');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(c.x, ballY, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#111820'; ctx.lineWidth = 2; ctx.stroke();

  const spin = b.spinPhase || 0;
  ctx.fillStyle = '#17202a';
  for (let i = 0; i < 5; i++) {
    const a = spin + i * Math.PI * 2 / 5;
    ctx.beginPath();
    ctx.arc(c.x + Math.cos(a) * r * .56, ballY + Math.sin(a) * r * .56, r * .18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath(); ctx.arc(c.x, ballY, r * .27, 0, Math.PI * 2); ctx.fill();

  if (z >= 45 && flight) {
    const label = b.cornerFlight ? 'CORNER FLIGHT' : 'RISING';
    ctx.font = 'bold 12px "Arial Narrow",Arial,sans-serif';
    const w = ctx.measureText(label).width + 18;
    const x = clamp(c.x - w / 2, 8, 1272 - w);
    const y = ballY - r - 25;
    ctx.fillStyle = AMBER;
    polygon(ctx, [[x, y], [x + w - 7, y], [x + w, y + 10], [x + w - 7, y + 21], [x, y + 21]]);
    ctx.fill();
    ctx.fillStyle = NAVY; ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + 15);
  }
}

function laneRibbon(ctx, a, b, color, width) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2 - 8;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.stroke();
}
export function drawLanes(ctx, state) {
  if (['menu', 'fulltime'].includes(state.phase)) return;

  drawPassLane(ctx, state);

  if (state.combo && state.combo.ribbon && state.combo.ribbon.length > 1) {
    const pts = state.combo.ribbon.map(p => proj(p.x, p.y));
    ctx.lineJoin = 'round';
    for (const [w, color] of [[9, 'rgba(244,189,85,.12)'], [3, 'rgba(244,189,85,.65)']]) {
      ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    }
  }

  const owner = ballOwner(state);
  if (!owner || owner.team !== 'LAN' || state.phase !== 'play') return;
  const from = proj(owner.x, owner.y);
  const lanes = visibleLanes(state, owner)
    .slice()
    .sort((a, b) => b.openness - a.openness)
    .slice(0, 2);

  for (const lane of lanes) {
    const to = proj(lane.lead.x, lane.lead.y);
    laneRibbon(ctx, from, to, 'rgba(159,255,205,.10)', 13);
    laneRibbon(ctx, from, to, lane.openness > .55 ? 'rgba(159,255,205,.62)' : 'rgba(244,189,85,.5)', 2.2);
    ctx.strokeStyle = lane.openness > .55 ? 'rgba(159,255,205,.8)' : 'rgba(244,189,85,.75)';
    ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.ellipse(to.x, to.y, 9, 4.5, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

export function drawOffsideLine(ctx, state) {
  if (state.setPiece) return;
  const owner = ballOwner(state);
  const shooter = state.players.find(p => p.id === state.ball.shotBy);
  const attacking = owner ? owner.team : shooter ? shooter.team : state.lastTouch;
  if (!attacking) return;

  const relevant = attacking === 'LAN' ? state.ball.x > 640 : state.ball.x < 640;
  if (!relevant && state.phase !== 'offside') return;

  const x = state.phase === 'offside' && state.offsideCall
    ? state.offsideCall.x
    : offsideLineX(state, attacking);
  const color = state.phase === 'offside' ? '#ff6a4d' : AMBER;

  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.setLineDash([8, 7]);
  ctx.beginPath(); projLine(ctx, x, PITCH.y, x, PITCH.y + PITCH.height, 12); ctx.stroke();
  ctx.setLineDash([]);

  const top = proj(x, PITCH.y);
  const label = state.phase === 'offside' ? 'OFFSIDE' : 'OFFSIDE LINE';
  ctx.font = 'bold 11px "Arial Narrow",Arial,sans-serif';
  const w = ctx.measureText(label).width + 18;
  const lx = clamp(top.x - w / 2, 8, 1272 - w);
  ctx.fillStyle = 'rgba(6,21,34,.88)';
  ctx.beginPath(); ctx.roundRect(lx, top.y + 7, w, 19, 3); ctx.fill();
  ctx.fillStyle = color; ctx.fillRect(lx, top.y + 7, 3, 19);
  ctx.fillStyle = color; ctx.textAlign = 'center';
  ctx.fillText(label, lx + w / 2, top.y + 21);
}

function official(ctx, x, y, kind, time) {
  const c = proj(x, y), s = c.s * .9;
  const stride = kind === 'ref' ? Math.sin(time * 8) * 3 : 0;
  ctx.fillStyle = 'rgba(0,0,0,.24)';
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 18 * s, 14 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(c.x, c.y + 20 * s); ctx.scale(s, s);
  ctx.lineCap = 'round';

  ctx.strokeStyle = '#151a20'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(-2, -18); ctx.lineTo(-4 - stride, -1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -18); ctx.lineTo(5 + stride, -1); ctx.stroke();
  ctx.fillStyle = '#10151b';
  ctx.beginPath(); ctx.roundRect(-6, -25, 12, 8, 2); ctx.fill();
  ctx.fillStyle = '#20272e';
  polygon(ctx, [[-7, -23], [-5, -37], [5, -37], [7, -23]]); ctx.fill();
  ctx.fillStyle = AMBER; ctx.fillRect(-7, -34, 14, 2.5);

  if (kind !== 'ref') {
    ctx.strokeStyle = '#dce8ef'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(5, -33); ctx.lineTo(9, kind === 'flag-up' ? -48 : -19); ctx.stroke();
    const fy = kind === 'flag-up' ? -48 : -19;
    ctx.fillStyle = '#ff6a4d'; ctx.fillRect(9, fy, 11, 7);
    ctx.fillStyle = AMBER; ctx.fillRect(9, fy, 5.5, 3.5); ctx.fillRect(14.5, fy + 3.5, 5.5, 3.5);
  }
  head(ctx, '#d49a70', '#17191d', 0, 3, -43, 5.8);
  ctx.restore();
}
export function drawOfficials(ctx, state, time) {
  if (!state.referee) return;
  official(ctx, state.referee.x, state.referee.y, 'ref', time);
  const lan = offsideLineX(state, 'LAN');
  const pre = offsideLineX(state, 'PRE');
  const lanUp = state.phase === 'offside' && state.offsideCall && state.offsideCall.team === 'LAN';
  const preUp = state.phase === 'offside' && state.offsideCall && state.offsideCall.team === 'PRE';
  official(ctx, lan, PITCH.y + 19, lanUp ? 'flag-up' : 'flag-down', time);
  official(ctx, pre, PITCH.y + PITCH.height - 19, preUp ? 'flag-up' : 'flag-down', time);
}

export function drawRain(ctx, state, time) {
  if (state.weather !== 'rain') return;
  ctx.fillStyle = 'rgba(8,18,34,.09)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.strokeStyle = 'rgba(202,225,242,.32)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 150; i++) {
    const speed = 470 + (i % 7) * 43;
    const x = ((i * 211.7 + time * speed * .28) % 1370) - 45;
    const y = ((i * 97.3 + time * speed) % 770) - 25;
    ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(214,236,248,.24)';
  for (let i = 0; i < 26; i++) {
    const f = (time * 1.9 + i * .31) % 1;
    const x = PITCH.x + 15 + (i * 239.3) % (PITCH.width - 30);
    const y = PITCH.y + 12 + (i * 167.9) % (PITCH.height - 24);
    ctx.beginPath(); ctx.ellipse(x, y, 2 + f * 6, 1 + f * 1.8, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

export function renderFrame(ctx, state, input, time) {
  drawPitch(ctx, state);
  drawLanes(ctx, state);

  const players = state.players
    .filter(p => !p.sentOff)
    .slice()
    .sort((a, b) => a.y - b.y);
  for (const p of players) drawPlayer(ctx, p, state, time);

  drawOfficials(ctx, state, time);
  drawOffsideLine(ctx, state);
  drawBall(ctx, state);
  drawDepthTags(ctx, state);
  drawCrowd(ctx, state, time);
  drawBoards(ctx); // LED boards repaint over the crowd's lower rows so sponsor text stays legible
  drawSponsorBoards(ctx);
  drawRain(ctx, state, time);
  drawScoreboard(ctx, state);
  drawFeatureStrip(ctx, state);
  drawHud(ctx, state, input);

  if (state.phase !== 'menu') {
    drawTicker(ctx, state);
    drawPlayerCard(ctx, state);
    drawRadar(ctx, state);
    drawHeadline(ctx, state);
  }

  if (state.phase === 'menu') drawMenu(ctx, state);
  else if (state.phase === 'fulltime') drawFullTime(ctx, state);
  else drawBanner(ctx, state);

  if (state.paused && state.phase === 'play') {
    ctx.fillStyle = 'rgba(6,21,34,.93)';
    polygon(ctx, [[492, 322], [772, 322], [790, 340], [790, 395], [508, 395], [490, 377]]);
    ctx.fill();
    ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 31px "Arial Narrow",Arial,sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('PAUSED', 640, 369);
  }

  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 2;
  ctx.strokeRect(5, 5, 1270, 710);
}