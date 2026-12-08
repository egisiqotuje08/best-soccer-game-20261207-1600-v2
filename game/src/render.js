// Match rendering: readable wet-night football with visible combination play.
export const RENDER_VOCAB = 'passing combinations · shot flight · wet-night football · offside · crowd surge';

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
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(x + r * .76, y - r * .12);
  ctx.lineTo(x + r * 1.17, y + r * .12);
  ctx.lineTo(x + r * .76, y + r * .31);
  ctx.fill();

  ctx.fillStyle = hair;
  if (style === 0) {
    ctx.beginPath();
    ctx.arc(x - r * .12, y - r * .2, r, Math.PI * .84, Math.PI * 2.05);
    ctx.fill();
  } else if (style === 1) {
    ctx.beginPath();
    ctx.ellipse(x, y - r * .55, r, r * .58, -.18, Math.PI, Math.PI * 2);
    ctx.fill();
    polygon(ctx, [
      [x + r * .25, y - r],
      [x + r, y - r * 1.3],
      [x + r * .68, y - r * .48]
    ]);
    ctx.fill();
  } else if (style === 2) {
    ctx.beginPath();
    ctx.arc(x - r * .12, y - r * .22, r, Math.PI * .85, Math.PI * 2.05);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - r * .95, y - r * .42, r * .43, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(
        x - r * .68 + i * r * .34,
        y - r * .62 - (i % 2) * r * .18,
        r * .3,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  ctx.fillStyle = '#17120f';
  ctx.beginPath();
  ctx.arc(x + r * .44, y - r * .04, Math.max(1, r * .11), 0, Math.PI * 2);
  ctx.fill();
}

function playerPalette(p) {
  const home = p.team === 'LAN';
  const team = home ? TEAM_HOME : TEAM_AWAY;
  const gk = p.role === 'GK';
  return {
    team,
    gk,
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
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(-11, -44);
    ctx.lineTo(10, -24);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-11, -44);
    ctx.lineTo(10, -24);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.fillRect(-10, -37, 21, 6.5);
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.fillRect(-10, -30, 21, 1.6);
  }
}

function groundRing(ctx, c, color, outer) {
  ctx.strokeStyle = color;
  ctx.lineWidth = outer ? 1.4 : 2.4;
  ctx.beginPath();
  ctx.ellipse(
    c.x,
    c.y + 22 * c.s,
    (outer ? 30 : 24) * c.s,
    (outer ? 10 : 8) * c.s,
    0,
    0,
    Math.PI * 2
  );
  ctx.stroke();
}

function directionWedge(ctx, p, c) {
  const a = p.facing || Math.atan2(p.vy || 0, p.vx || 1);
  const dx = Math.cos(a);
  const dy = Math.sin(a) * .42;
  const bx = c.x + dx * 37 * c.s;
  const by = c.y + 22 * c.s + dy * 37 * c.s;

  ctx.fillStyle = AMBER;
  polygon(ctx, [
    [bx + dx * 10, by + dy * 10],
    [bx - dy * 7 - dx * 6, by + dx * 7 - dy * 6],
    [bx + dy * 7 - dx * 6, by - dx * 7 - dy * 6]
  ]);
  ctx.fill();
}

function comboPoints(state) {
  return state.combo && Array.isArray(state.combo.ribbon)
    ? state.combo.ribbon
    : [];
}

function playerInCombo(p, state) {
  return comboPoints(state).some(point => {
    if (point.playerId != null) return point.playerId === p.id;
    if (point.id != null) return point.id === p.id;
    return Number.isFinite(point.x) &&
      Number.isFinite(point.y) &&
      Math.hypot(point.x - p.x, point.y - p.y) < 30;
  });
}

function scorerForGoal(state) {
  if (state.ball && state.ball.shotBy != null) {
    const shooter = state.players.find(p => p.id === state.ball.shotBy);
    if (shooter) return shooter;
  }

  const scorer = state.scorers && state.scorers[state.scorers.length - 1];
  if (scorer) {
    const byId = state.players.find(p => p.id === scorer.playerId || p.id === scorer.id);
    if (byId) return byId;

    const byNumber = state.players.find(
      p => p.team === scorer.team && p.number === scorer.number
    );
    if (byNumber) return byNumber;
  }

  return state.players.find(p => p.team === 'LAN' && p.celebrate > 0) ||
    state.players.find(p => p.team === 'LAN' && p.role === 'FW');
}

function celebrationRole(p, state) {
  if (state.phase !== 'goal' && !(p.celebrate > 0)) return 'none';

  const scorer = scorerForGoal(state);
  if (!scorer || p.team !== scorer.team) return 'none';
  if (p.id === scorer.id) return 'scorer';

  const converging = state.players
    .filter(q =>
      !q.sentOff &&
      q.team === scorer.team &&
      q.id !== scorer.id &&
      q.role !== 'GK'
    )
    .sort((a, b) =>
      Math.hypot(a.x - scorer.x, a.y - scorer.y) -
      Math.hypot(b.x - scorer.x, b.y - scorer.y)
    )
    .slice(0, 2);

  return converging.some(q => q.id === p.id) ? 'converge' : 'none';
}

function drawPlayerReflection(ctx, p, state, c, pal, look, dir) {
  const wet = state.weather === 'rain';
  const alpha = wet ? .13 : .055;
  const height = 42 * c.s;
  const width = 12 * c.s;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(c.x + dir * 3 * c.s, c.y + 26 * c.s);
  ctx.scale(1, .52);

  const fade = ctx.createLinearGradient(0, 0, 0, height * 1.75);
  fade.addColorStop(0, pal.shirt);
  fade.addColorStop(.42, pal.dark);
  fade.addColorStop(1, 'rgba(4,18,26,0)');
  ctx.fillStyle = fade;

  ctx.beginPath();
  ctx.moveTo(-width * .72, 0);
  ctx.lineTo(-width, height * .58);
  ctx.lineTo(-width * .34, height);
  ctx.lineTo(0, height * .68);
  ctx.lineTo(width * .36, height);
  ctx.lineTo(width, height * .55);
  ctx.lineTo(width * .7, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = look.skin;
  ctx.beginPath();
  ctx.ellipse(dir * 4 * c.s, height * 1.05, 6.2 * c.s, 8.5 * c.s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalCompositeOperation = 'destination-out';
  const erase = ctx.createLinearGradient(0, height * .18, 0, height * 1.55);
  erase.addColorStop(0, 'rgba(0,0,0,0)');
  erase.addColorStop(1, 'rgba(0,0,0,.94)');
  ctx.fillStyle = erase;
  ctx.fillRect(-30 * c.s, 0, 60 * c.s, height * 1.7);
  ctx.restore();
}

function drawComboUnderGlow(ctx, p, state, c) {
  if (!playerInCombo(p, state)) return;

  const glow = ctx.createRadialGradient(
    c.x,
    c.y + 22 * c.s,
    2,
    c.x,
    c.y + 22 * c.s,
    35 * c.s
  );
  glow.addColorStop(0, 'rgba(255,221,137,.38)');
  glow.addColorStop(.45, 'rgba(244,189,85,.17)');
  glow.addColorStop(1, 'rgba(244,189,85,0)');

  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + 22 * c.s, 36 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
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
  const celebrateRole = celebrationRole(p, state);
  const celebrating = celebrateRole !== 'none';
  const bounce = celebrateRole === 'scorer'
    ? Math.abs(Math.sin(time * 9 + p.number)) * 7
    : run
      ? Math.abs(Math.cos(time * 10.5 + p.number * 1.61)) * 1.3
      : 0;

  drawPlayerReflection(ctx, p, state, c, pal, look, dir);
  drawComboUnderGlow(ctx, p, state, c);

  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.beginPath();
  ctx.ellipse(c.x + 6 * s, c.y + 24 * s, 24 * s, 6.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath();
  ctx.ellipse(c.x + 2 * s, c.y + 23 * s, 16 * s, 4.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  if (p.id === state.activeId && p.team === 'LAN') {
    groundRing(ctx, c, 'rgba(244,189,85,.42)', true);
    groundRing(ctx, c, AMBER, false);
    directionWedge(ctx, p, c);
  }

  ctx.save();
  ctx.translate(c.x, c.y + 25 * s - bounce * s);
  ctx.scale(dir * s * 1.21, s * 1.21);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (p.dive) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.3)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(10, -14, 40, Math.PI * 1.05, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();

    ctx.rotate(-.39);
    ctx.scale(1.22, .9);

    ctx.strokeStyle = pal.socks;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-7, -3);
    ctx.lineTo(-22, 5);
    ctx.lineTo(-31, 14);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-8, 1);
    ctx.lineTo(-18, 13);
    ctx.lineTo(-24, 22);
    ctx.stroke();

    ctx.fillStyle = '#10161d';
    ctx.fillRect(-35, 12, 9, 4);
    ctx.fillRect(-28, 21, 9, 4);

    ctx.fillStyle = pal.shorts;
    ctx.beginPath();
    ctx.roundRect(-11, -7, 14, 12, 3);
    ctx.fill();

    const dg = ctx.createLinearGradient(-5, -15, 22, 5);
    dg.addColorStop(0, pal.shirt);
    dg.addColorStop(1, pal.dark);
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.roundRect(-5, -15, 29, 20, 6);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,.84)';
    ctx.fillRect(-5, -13, 29, 3);

    ctx.strokeStyle = look.skin;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(19, -10);
    ctx.lineTo(43, -20);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(20, -4);
    ctx.lineTo(42, -9);
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(48, -21, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(47, -9, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(48, -21, 6.5, 0, Math.PI * 2);
    ctx.stroke();

    head(ctx, look.skin, look.hair, look.style, 25, -14, 8);

    ctx.font = 'bold 15px "Arial Narrow",Arial,sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = NAVY;
    ctx.strokeText(String(p.number), 8, 0);
    ctx.fillStyle = '#fff';
    ctx.fillText(String(p.number), 8, 0);
    ctx.restore();
    return;
  }

  const leg = (swing, front) => {
    const hx = front ? 2 : -2;
    const kx = hx + swing * 6;
    const ky = -12 - Math.abs(swing) * 1.2;
    const fx = hx + swing * 10 + 2;
    const fy = run ? -1 - Math.max(0, swing) * 3 : 0;

    ctx.strokeStyle = look.skin;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(hx, -22);
    ctx.lineTo(kx, ky);
    ctx.stroke();

    ctx.strokeStyle = pal.socks;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();

    ctx.fillStyle = '#10161d';
    ctx.beginPath();
    ctx.roundRect(fx - 2, fy - 2.5, 9, 3.8, 1.5);
    ctx.fill();
  };

  const arm = (swing, front) => {
    const sx = front ? 4 : -3;
    let ex;
    let ey;
    let hx;
    let hy;

    if (celebrateRole === 'scorer') {
      ex = sx + (front ? 7 : -7);
      ey = -49;
      hx = ex + (front ? 3 : -3);
      hy = -60;
    } else if (celebrateRole === 'converge') {
      ex = sx + (front ? 8 : -4);
      ey = -38;
      hx = ex + (front ? 7 : -3);
      hy = -34;
    } else {
      ex = sx - swing * 4;
      ey = -34;
      hx = ex - swing * 3;
      hy = -27;
    }

    ctx.strokeStyle = pal.dark;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(sx, -40);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.strokeStyle = look.skin;
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    if (pal.gk) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(hx, hy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const a = run || celebrateRole === 'converge' ? phase : 0;
  leg(-a, false);
  arm(a, false);

  ctx.fillStyle = pal.shorts;
  ctx.beginPath();
  ctx.roundRect(-9, -28, 18, 10, 3);
  ctx.fill();

  ctx.fillStyle = 'rgba(0,0,0,.2)';
  ctx.fillRect(-9, -21, 18, 2.4);

  if (p.team === 'PRE' && !pal.gk) {
    ctx.fillStyle = '#ff6a4d';
    ctx.fillRect(-9, -28, 18, 1.8);
  }

  const grad = ctx.createLinearGradient(-9, -45, 10, -24);
  grad.addColorStop(0, pal.shirt);
  grad.addColorStop(.62, pal.shirt);
  grad.addColorStop(1, pal.dark);
  ctx.fillStyle = grad;
  shirtPath(ctx);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.save();
  shirtPath(ctx);
  ctx.clip();
  drawKitPattern(ctx, p, pal.gk);
  ctx.fillStyle = 'rgba(0,0,0,.17)';
  ctx.fillRect(-10, -47, 3.4, 24);
  ctx.restore();

  ctx.fillStyle = 'rgba(3,14,23,.5)';
  ctx.beginPath();
  ctx.roundRect(-7.5, -42, 15, 15, 2.5);
  ctx.fill();

  ctx.font = 'bold 16px "Arial Narrow",Arial,sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 3.6;
  ctx.strokeText(String(p.number), 0, -29.5);
  ctx.fillStyle = pal.number;
  ctx.fillText(String(p.number), 0, -29.5);

  leg(a, true);
  arm(-a, true);
  head(ctx, look.skin, look.hair, look.style, 5, -50, 7.5);
  ctx.restore();
}

// Only the nearest defender receives a restrained press ring. No floating labels.
export function drawDepthTags(ctx, state) {
  if (!['play', 'goal', 'offside'].includes(state.phase)) return;

  const carrier = ballOwner(state) ||
    state.players.find(p => p.id === state.ball.shotBy);
  if (!carrier) return;

  const presser = state.players
    .filter(p => p.team !== carrier.team && p.role !== 'GK' && !p.sentOff)
    .map(p => ({
      p,
      d: Math.hypot(p.x - carrier.x, p.y - carrier.y)
    }))
    .sort((a, b) => a.d - b.d)[0];

  if (!presser || presser.d >= 175) return;

  const c = proj(presser.p.x, presser.p.y);
  ctx.strokeStyle = 'rgba(255,106,77,.76)';
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + 22 * c.s, 25 * c.s, 8 * c.s, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawBallReflection(ctx, state, c, z, speed) {
  const wet = state.weather === 'rain';
  const alpha = wet ? .28 : .1;
  const stretch = wet ? 18 + Math.min(34, speed * .055) : 12;
  const offset = z * .13 * c.s;

  const reflection = ctx.createLinearGradient(
    c.x - stretch,
    c.y,
    c.x + stretch,
    c.y
  );
  reflection.addColorStop(0, 'rgba(225,241,247,0)');
  reflection.addColorStop(.35, `rgba(225,241,247,${alpha * .55})`);
  reflection.addColorStop(.5, `rgba(255,235,175,${alpha})`);
  reflection.addColorStop(.72, `rgba(225,241,247,${alpha * .38})`);
  reflection.addColorStop(1, 'rgba(225,241,247,0)');

  ctx.fillStyle = reflection;
  ctx.beginPath();
  ctx.ellipse(
    c.x + offset,
    c.y + 7 * c.s,
    stretch * c.s,
    (wet ? 2.8 : 1.8) * c.s,
    -.04,
    0,
    Math.PI * 2
  );
  ctx.fill();
}

export function drawBall(ctx, state) {
  const b = state.ball;
  const c = proj(b.x, b.y);
  const z = Math.max(0, b.z || 0);
  const speed = Math.hypot(b.vx || 0, b.vy || 0);
  const flight = Boolean(b.shotBy || b.cornerFlight || z > 20);
  const trail = b.trail || [];

  ctx.lineCap = 'round';

  if (trail.length > 1) {
    const layers = flight
      ? [[15, .08], [8, .17], [4, .37], [1.8, .72]]
      : [[4, .08], [1.8, .18]];

    for (const [baseW, baseA] of layers) {
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1];
        const d = trail[i];
        const p0 = proj(a.x, a.y);
        const p1 = proj(d.x, d.y);
        const f = i / trail.length;

        ctx.strokeStyle = flight
          ? `rgba(255,209,102,${baseA * (.25 + f * .95)})`
          : `rgba(235,247,255,${baseA * (.3 + f * .8)})`;
        ctx.lineWidth = baseW * f * c.s + .5;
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

  drawBallReflection(ctx, state, c, z, speed);

  if (flight && speed > 120) {
    const vlen = speed || 1;
    const ux = -(b.vx || 0) / vlen;
    const uy = -(b.vy || 0) / vlen;
    const r0 = BALL.radius * c.s;

    for (let i = 0; i < 3; i++) {
      const off = (i - 1) * 3.4 * c.s;
      const px = -uy * off;
      const py = ux * off * .55;
      const len = (16 + i % 2 * 6 + z * .12) * c.s;

      ctx.strokeStyle = `rgba(255,224,150,${.5 - i * .12})`;
      ctx.lineWidth = (2.6 - i * .5) * c.s;
      ctx.beginPath();
      ctx.moveTo(c.x + px + ux * r0, ballY + py + uy * r0 * .55);
      ctx.lineTo(
        c.x + px + ux * (r0 + len),
        ballY + py + uy * (r0 + len) * .55
      );
      ctx.stroke();
    }
  }

  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(
    shadowX,
    shadowY,
    BALL.radius * 1.35 * shrink * c.s,
    4.8 * shrink * c.s,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  if (z > 18) {
    ctx.strokeStyle = 'rgba(244,189,85,.68)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(c.x, ballY + 4);
    ctx.lineTo(shadowX, shadowY - 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const r = BALL.radius * (1 + z / 300) * c.s;
  if (flight || speed > 260) {
    const halo = ctx.createRadialGradient(c.x, ballY, r * .3, c.x, ballY, r * 2.5);
    halo.addColorStop(0, 'rgba(255,209,102,.42)');
    halo.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(c.x, ballY, r * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const grad = ctx.createRadialGradient(
    c.x - r * .35,
    ballY - r * .4,
    r * .15,
    c.x,
    ballY,
    r
  );
  grad.addColorStop(0, '#fff');
  grad.addColorStop(.65, '#f4f5f1');
  grad.addColorStop(1, '#aab5bd');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(c.x, ballY, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#111820';
  ctx.lineWidth = 2;
  ctx.stroke();

  const spin = b.spinPhase || 0;
  ctx.fillStyle = '#17202a';
  for (let i = 0; i < 5; i++) {
    const a = spin + i * Math.PI * 2 / 5;
    ctx.beginPath();
    ctx.arc(
      c.x + Math.cos(a) * r * .56,
      ballY + Math.sin(a) * r * .56,
      r * .18,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(c.x, ballY, r * .27, 0, Math.PI * 2);
  ctx.fill();
}

function laneRibbon(ctx, a, b, color, width) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2 - 8;

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(mx, my, b.x, b.y);
  ctx.stroke();
}

function resolveComboPoint(point, state) {
  const id = point.playerId != null ? point.playerId : point.id;
  if (id != null) {
    const player = state.players.find(p => p.id === id);
    if (player) return { x: player.x, y: player.y, player };
  }

  if (Number.isFinite(point.x) && Number.isFinite(point.y)) {
    const player = state.players
      .filter(p => !p.sentOff)
      .map(p => ({ p, d: Math.hypot(p.x - point.x, p.y - point.y) }))
      .sort((a, b) => a.d - b.d)[0];

    return {
      x: point.x,
      y: point.y,
      player: player && player.d < 40 ? player.p : null
    };
  }

  return null;
}

function drawCombinationRibbon(ctx, state) {
  const raw = comboPoints(state);
  if (raw.length < 2) return;

  const resolved = raw
    .map(point => resolveComboPoint(point, state))
    .filter(Boolean);
  if (resolved.length < 2) return;

  const pts = resolved.map(point => proj(point.x, point.y));

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(244,189,85,.75)';
  ctx.shadowBlur = 14;

  for (const [width, color] of [
    [18, 'rgba(244,189,85,.09)'],
    [10, 'rgba(244,189,85,.2)'],
    [4.5, 'rgba(255,211,111,.9)']
  ]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);

    for (let i = 1; i < pts.length; i++) {
      const previous = pts[i - 1];
      const point = pts[i];
      const mx = (previous.x + point.x) / 2;
      const my = (previous.y + point.y) / 2 - 9;
      ctx.quadraticCurveTo(mx, my, point.x, point.y);
    }
    ctx.stroke();
  }

  ctx.shadowBlur = 8;
  const numbered = pts.slice(0, 3);
  numbered.forEach((point, index) => {
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fff3cb';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = NAVY;
    ctx.font = 'bold 12px "Arial Narrow",Arial,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(index + 1), point.x, point.y + .5);
  });

  const end = pts[pts.length - 1];
  ctx.strokeStyle = 'rgba(255,241,202,.95)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(end.x, end.y, 18, 7, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

export function drawLanes(ctx, state) {
  if (['menu', 'fulltime'].includes(state.phase)) return;

  drawCombinationRibbon(ctx, state);

  const owner = ballOwner(state);
  const shotInFlight = Boolean(
    state.ball.shotBy ||
    state.ball.cornerFlight ||
    (state.ball.z || 0) > 20
  );

  if (
    !owner ||
    owner.team !== 'LAN' ||
    state.phase !== 'play' ||
    shotInFlight
  ) return;

  const from = proj(owner.x, owner.y);
  const lanes = visibleLanes(state, owner)
    .slice()
    .sort((a, b) => b.openness - a.openness)
    .slice(0, 2);

  for (const lane of lanes) {
    const to = proj(lane.lead.x, lane.lead.y);
    laneRibbon(ctx, from, to, 'rgba(159,255,205,.075)', 10);
    laneRibbon(
      ctx,
      from,
      to,
      lane.openness > .55
        ? 'rgba(159,255,205,.5)'
        : 'rgba(244,189,85,.42)',
      1.8
    );

    ctx.strokeStyle = lane.openness > .55
      ? 'rgba(159,255,205,.65)'
      : 'rgba(244,189,85,.62)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(to.x, to.y, 8, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawOffsideLine(ctx, state) {
  if (state.setPiece) return;

  const owner = ballOwner(state);
  const shooter = state.players.find(p => p.id === state.ball.shotBy);
  const attacking = owner ? owner.team : shooter ? shooter.team : state.lastTouch;
  if (!attacking) return;

  const relevant = attacking === 'LAN'
    ? state.ball.x > 640
    : state.ball.x < 640;
  if (!relevant && state.phase !== 'offside') return;

  const x = state.phase === 'offside' && state.offsideCall
    ? state.offsideCall.x
    : offsideLineX(state, attacking);
  const color = state.phase === 'offside' ? '#ff6a4d' : AMBER;

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.65;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  projLine(ctx, x, PITCH.y, x, PITCH.y + PITCH.height, 12);
  ctx.stroke();
  ctx.setLineDash([]);

  const far = proj(x, PITCH.y);
  const w = 48;
  const h = 14;
  const lx = clamp(far.x - w / 2, 8, 1272 - w);
  const ly = far.y + 4;

  ctx.fillStyle = 'rgba(6,21,34,.84)';
  ctx.beginPath();
  ctx.roundRect(lx, ly, w, h, 7);
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = 'bold 7px "Arial Narrow",Arial,sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OFFSIDE', lx + w / 2, ly + h / 2 + .5);
}

function official(ctx, x, y, kind, time) {
  const c = proj(x, y);
  const s = c.s * .9;
  const stride = kind === 'ref' ? Math.sin(time * 8) * 3 : 0;

  ctx.fillStyle = 'rgba(0,0,0,.24)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + 18 * s, 14 * s, 4 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(c.x, c.y + 20 * s);
  ctx.scale(s, s);
  ctx.lineCap = 'round';

  ctx.strokeStyle = '#151a20';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-2, -18);
  ctx.lineTo(-4 - stride, -1);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(2, -18);
  ctx.lineTo(5 + stride, -1);
  ctx.stroke();

  ctx.fillStyle = '#10151b';
  ctx.beginPath();
  ctx.roundRect(-6, -25, 12, 8, 2);
  ctx.fill();

  ctx.fillStyle = '#20272e';
  polygon(ctx, [[-7, -23], [-5, -37], [5, -37], [7, -23]]);
  ctx.fill();

  ctx.fillStyle = AMBER;
  ctx.fillRect(-7, -34, 14, 2.5);

  if (kind !== 'ref') {
    ctx.strokeStyle = '#dce8ef';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(5, -33);
    ctx.lineTo(9, kind === 'flag-up' ? -48 : -19);
    ctx.stroke();

    const fy = kind === 'flag-up' ? -48 : -19;
    ctx.fillStyle = '#ff6a4d';
    ctx.fillRect(9, fy, 11, 7);
    ctx.fillStyle = AMBER;
    ctx.fillRect(9, fy, 5.5, 3.5);
    ctx.fillRect(14.5, fy + 3.5, 5.5, 3.5);
  }

  head(ctx, '#d49a70', '#17191d', 0, 3, -43, 5.8);
  ctx.restore();
}

export function drawOfficials(ctx, state, time) {
  if (!state.referee) return;

  official(ctx, state.referee.x, state.referee.y, 'ref', time);

  const lan = offsideLineX(state, 'LAN');
  const pre = offsideLineX(state, 'PRE');
  const lanUp = state.phase === 'offside' &&
    state.offsideCall &&
    state.offsideCall.team === 'LAN';
  const preUp = state.phase === 'offside' &&
    state.offsideCall &&
    state.offsideCall.team === 'PRE';

  official(ctx, lan, PITCH.y + 19, lanUp ? 'flag-up' : 'flag-down', time);
  official(
    ctx,
    pre,
    PITCH.y + PITCH.height - 19,
    preUp ? 'flag-up' : 'flag-down',
    time
  );
}

function drawVolumetricFloodlightBeams(ctx, state) {
  const rainBoost = state.weather === 'rain' ? 1.35 : 1;
  const beams = [
    {
      source: [118, 38],
      inner: [340, 152],
      outer: [604, 520]
    },
    {
      source: [1162, 38],
      inner: [940, 152],
      outer: [676, 520]
    },
    {
      source: [24, 626],
      inner: [212, 530],
      outer: [520, 248]
    },
    {
      source: [1256, 626],
      inner: [1068, 530],
      outer: [760, 248]
    }
  ];

  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  for (const beam of beams) {
    const [sx, sy] = beam.source;
    const gradient = ctx.createRadialGradient(sx, sy, 8, sx, sy, 690);
    gradient.addColorStop(0, `rgba(255,236,181,${.075 * rainBoost})`);
    gradient.addColorStop(.42, `rgba(255,216,133,${.032 * rainBoost})`);
    gradient.addColorStop(1, 'rgba(255,209,102,0)');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(beam.inner[0], beam.inner[1]);
    ctx.lineTo(beam.outer[0], beam.outer[1]);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export function drawRain(ctx, state, time) {
  if (state.weather !== 'rain') return;

  ctx.fillStyle = 'rgba(8,18,34,.055)';
  ctx.fillRect(0, 0, 1280, 720);

  ctx.strokeStyle = 'rgba(202,225,242,.24)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 112; i++) {
    const speed = 470 + (i % 7) * 43;
    const x = ((i * 211.7 + time * speed * .28) % 1370) - 45;
    const y = ((i * 97.3 + time * speed) % 770) - 25;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 13);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(214,236,248,.19)';
  for (let i = 0; i < 20; i++) {
    const f = (time * 1.9 + i * .31) % 1;
    const x = PITCH.x + 15 + (i * 239.3) % (PITCH.width - 30);
    const y = PITCH.y + 12 + (i * 167.9) % (PITCH.height - 24);
    ctx.beginPath();
    ctx.ellipse(x, y, 2 + f * 5, 1 + f * 1.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function renderFrame(ctx, state, input, time) {
  drawPitch(ctx, state);
  drawVolumetricFloodlightBeams(ctx, state);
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
  drawBoards(ctx);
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
    polygon(ctx, [
      [492, 322],
      [772, 322],
      [790, 340],
      [790, 395],
      [508, 395],
      [490, 377]
    ]);
    ctx.fill();

    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 31px "Arial Narrow",Arial,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 369);
  }

  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 2;
  ctx.strokeRect(5, 5, 1270, 710);
}