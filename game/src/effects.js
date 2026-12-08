// Crowd and celebration effects: tiered stands, flags, banner, wave and confetti.
// Fans sit inside the stadium bowl drawn by pitch-render.js, turning still screenshots into
// cup-run moments rather than a flat backdrop.
export function createCrowd(seed = 1) {
  const fans = [];
  let s = seed * 7919 + 13;
  const rand = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };

  const colors = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f8f9fa', '#ff8fa3', '#90e0a8', '#f4a261', '#12c9b8', '#ff6a4d'];
  const skins = ['#f2c79b', '#c98a5e', '#8a5a3b', '#f8dcc0', '#b77954'];
  const pick = () => ({
    color: colors[Math.floor(rand() * colors.length)],
    skin: skins[Math.floor(rand() * skins.length)],
    phase: rand() * Math.PI * 2,
    arm: rand(),
    scarf: rand(),
    hair: rand(),
    flag: rand() > 0.93,
  });

  // Far stand: crisp rows, enough density for texture, enough scale to read as people.
  const tierRows = [12, 24, 36, 49, 62];
  tierRows.forEach((ry, row) => {
    for (let i = 0; i < 142; i++) {
      fans.push({
        x: 26 + i * 8.65 + rand() * 3,
        y: ry + rand() * 1.4,
        row,
        size: 0.95 + row * 0.03,
        ...pick(),
      });
    }
  });

  // End stands along the angled walls.
  for (const side of [0, 1]) {
    for (let i = 0; i < 168; i++) {
      const f = rand();
      const wallX = side === 0 ? 166 - f * 126 : 1114 + f * 126;
      fans.push({
        x: side === 0 ? wallX - 12 - rand() * 88 : wallX + 12 + rand() * 88,
        y: 96 + f * 566 + rand() * 9,
        row: 2 + f * 4,
        size: 0.72 + f * 0.48,
        side,
        ...pick(),
      });
    }
  }

  // Foreground row: backs of heads, deliberately dark so the pitch stays readable.
  for (let i = 0; i < 48; i++) {
    fans.push({
      x: 10 + i * 27 + rand() * 8,
      y: 636 + rand() * 4,
      row: 6,
      size: 2.15 + rand() * 0.25,
      near: true,
      ...pick(),
    });
  }

  return fans;
}

// Round 8: confetti denser and concentrated toward the scoring end. scoreX is the
// screen-x of the goal that was scored into; confetti biases toward it.
export function crowdReact(state, energy, scoreX = 640) {
  state.crowdEnergy = Math.max(state.crowdEnergy, energy);
  let s = (state.seed || 1) * 104729 + Math.round(energy * 1000);
  const rand = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };

  state.confetti = [];
  for (let i = 0; i < 260; i++) {
    // Bias the spawn toward the scoring end while still raining across the arc.
    const bias = rand() * rand(); // skew toward 0
    const cx = scoreX + (rand() - 0.5) * 520;
    const x = cx * (1 - bias) + (145 + rand() * 990) * bias;
    state.confetti.push({
      x: Math.max(60, Math.min(1220, x)),
      y: 48 + rand() * 96,
      vx: (rand() - 0.5) * 82 + (640 - scoreX) * -0.04,
      vy: 58 + rand() * 150,
      rot: rand() * Math.PI,
      color: ['#ffd166', '#12c9b8', '#ff6a4d', '#ffffff', '#ffd166'][i % 5],
      life: 2.6,
    });
  }
  state.surgeX = scoreX;
}

export function triggerNetRipple(state, side, impactY) {
  state.netRipple = { side, t: 0, y: impactY };
}

export function updateEffects(state, dt) {
  state.crowdEnergy = Math.max(0.22, state.crowdEnergy - dt * 0.22);

  if (state.netRipple) {
    state.netRipple.t += dt;
    if (state.netRipple.t > 2.2) state.netRipple = null;
  }

  if (state.lastXg) {
    state.lastXg.timer -= dt;
    if (state.lastXg.timer <= 0) state.lastXg = null;
  }

  if (state.confetti) {
    for (const c of state.confetti) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += dt * 4;
      c.life -= dt;
    }
    state.confetti = state.confetti.filter((c) => c.life > 0 && c.y < 700);
  }

  if (state.banner && state.banner.timer < 900) {
    state.banner.timer -= dt;
    if (state.banner.timer <= 0) state.banner = null;
  }

  if (state.combo && state.combo.timer > 0) {
    state.combo.timer -= dt;
    if (state.combo.timer <= 0) state.combo = { count: 0, timer: 0, ribbon: [] };
  }
}

function drawFan(ctx, fan, jump, surge, time) {
  const sc = fan.size || 1;
  const top = fan.y - jump;

  if (fan.near) {
    ctx.fillStyle = 'rgba(3,9,17,0.94)';
    ctx.beginPath();
    ctx.arc(fan.x, top, 7 * sc * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(fan.x - 8.5, top + 2, 17, 10);

    if (surge > 0.3 && fan.arm > 0.35) {
      ctx.strokeStyle = 'rgba(3,9,17,0.95)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fan.x - 6, top + 4);
      ctx.lineTo(fan.x - 11, top - 9);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(fan.x + 6, top + 4);
      ctx.lineTo(fan.x + 11, top - 9);
      ctx.stroke();
    }
    return;
  }

  // Shirt block with subtle stadium-shadow underside.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(fan.x - 3.6 * sc, top + 6.5 * sc, 7.2 * sc, 1.8 * sc);

  ctx.fillStyle = fan.color;
  ctx.fillRect(fan.x - 3.2 * sc, top + 2.3 * sc, 6.4 * sc, 5.4 * sc);

  if (fan.color === '#12c9b8' || fan.color === '#06d6a0') {
    ctx.fillStyle = 'rgba(255,209,102,0.55)';
    ctx.beginPath();
    ctx.moveTo(fan.x - 3.2 * sc, top + 2.3 * sc);
    ctx.lineTo(fan.x - 0.6 * sc, top + 2.3 * sc);
    ctx.lineTo(fan.x + 3.2 * sc, top + 7.7 * sc);
    ctx.lineTo(fan.x + 0.6 * sc, top + 7.7 * sc);
    ctx.closePath();
    ctx.fill();
  } else if (fan.color === '#ff6a4d' || fan.color === '#ef476f') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(fan.x - 3.2 * sc, top + 4.1 * sc, 6.4 * sc, 1.5 * sc);
  }

  ctx.fillStyle = fan.skin;
  ctx.beginPath();
  ctx.arc(fan.x, top, 3.05 * sc, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = fan.hair > 0.55 ? 'rgba(28,17,8,0.88)' : 'rgba(65,38,18,0.88)';
  ctx.beginPath();
  ctx.arc(fan.x, top - 0.8 * sc, 2.75 * sc, Math.PI, Math.PI * 2);
  ctx.fill();

  if (surge > 0.25 && fan.arm > 0.28) {
    ctx.strokeStyle = fan.color;
    ctx.lineWidth = 1.9 * sc;
    ctx.lineCap = 'round';
    const sway = Math.sin(time * 7 + fan.phase) * 1.5 * sc;
    ctx.beginPath();
    ctx.moveTo(fan.x - 2.8 * sc, top + 3.4 * sc);
    ctx.lineTo(fan.x - 5.8 * sc - sway, top - 4.2 * sc);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(fan.x + 2.8 * sc, top + 3.4 * sc);
    ctx.lineTo(fan.x + 5.8 * sc + sway, top - 4.2 * sc);
    ctx.stroke();
  }

  if (surge > 0.43 && fan.scarf > 0.62) {
    ctx.fillStyle = fan.scarf > 0.84 ? '#12c9b8' : '#ffd166';
    ctx.fillRect(fan.x - 8.5 * sc, top - 9.5 * sc, 17 * sc, 3.8 * sc);
    ctx.fillStyle = fan.scarf > 0.84 ? '#ffd166' : '#0a8a7d';
    ctx.fillRect(fan.x - 1.5 * sc, top - 9.5 * sc, 3 * sc, 3.8 * sc);
  }

  if (fan.flag && surge > 0.38) {
    const poleX = fan.x + 6 * sc;
    ctx.strokeStyle = 'rgba(245,250,255,0.8)';
    ctx.lineWidth = 1.1 * sc;
    ctx.beginPath();
    ctx.moveTo(poleX, top + 2 * sc);
    ctx.lineTo(poleX, top - 13 * sc);
    ctx.stroke();

    const flutter = Math.sin(time * 8 + fan.phase) * 1.8 * sc;
    ctx.fillStyle = fan.color === '#ff6a4d' ? '#ff6a4d' : '#12c9b8';
    ctx.beginPath();
    ctx.moveTo(poleX, top - 13 * sc);
    ctx.lineTo(poleX + 11 * sc, top - 10.5 * sc + flutter);
    ctx.lineTo(poleX, top - 7.5 * sc);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffd166';
    ctx.fillRect(poleX + 2 * sc, top - 12 * sc, 3.5 * sc, 3.2 * sc);
  }
}

function drawLaneWardBanner(ctx, energy, time) {
  const x = 430;
  const y = 41 + Math.sin(time * 2.5) * energy * 1.4;
  const w = 420;
  const h = 28;

  ctx.save();
  ctx.fillStyle = 'rgba(3,13,24,0.88)';
  ctx.fillRect(x, y, w, h);

  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#12c9b8');
  grad.addColorStop(0.5, '#ffd166');
  grad.addColorStop(1, '#ff6a4d');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

  ctx.font = 'bold 22px Arial Narrow, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fff8';
  ctx.fillText('LANEWARD', x + w / 2, y + h / 2 + 1);

  ctx.fillStyle = 'rgba(255,209,102,0.72)';
  for (let i = 0; i < 6; i++) {
    const px = x + 28 + i * 68;
    ctx.beginPath();
    ctx.moveTo(px, y + 5);
    ctx.lineTo(px + 28, y + h - 5);
    ctx.lineTo(px + 20, y + h - 5);
    ctx.lineTo(px - 8, y + 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawTifoCards(ctx, energy, time) {
  const cardColors = ['#12c9b8', '#ffd166', '#f8f9fa', '#12c9b8', '#0a8a7d', '#ff6a4d'];
  for (let i = 0; i < 52; i++) {
    const lift = Math.sin(time * 5.2 + i * 0.5) * (1 + energy * 2.3);
    const x = 414 + i * 8.7;
    const y = 14 + lift - energy * 2;
    ctx.fillStyle = cardColors[i % cardColors.length];
    ctx.fillRect(x, y, 7.5, 12.5);
  }
}

function drawConfetti(ctx, state) {
  if (!state.confetti) return;
  for (const c of state.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-5.5, -2.8, 11, 5.6);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-5.5, -2.8, 11, 1.2);
    ctx.restore();
  }
}

function drawSurgeBand(ctx, state, time, energy) {
  if (energy <= 0.45) return;

  const centre = Number.isFinite(state.surgeX) ? state.surgeX : 640;
  const travel = ((time * 190) % 620) - 310;
  const x = Math.max(130, Math.min(1150, centre + travel));
  const alpha = Math.min(0.72, 0.2 + (energy - 0.45) * 0.9);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const glow = ctx.createLinearGradient(x - 190, 0, x + 190, 0);
  glow.addColorStop(0, 'rgba(255,209,102,0)');
  glow.addColorStop(0.36, `rgba(255,209,102,${alpha * 0.28})`);
  glow.addColorStop(0.5, `rgba(255,238,181,${alpha})`);
  glow.addColorStop(0.64, `rgba(18,201,184,${alpha * 0.25})`);
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 190, 16, 380, 47);

  ctx.strokeStyle = `rgba(255,232,166,${alpha})`;
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const px = x - 180 + i * 9;
    const py = 39 + Math.sin(i * 0.48 - time * 7) * 4;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawCrowd(ctx, state, time) {
  if (!state.crowd) state.crowd = createCrowd(state.seed);

  const energy = state.crowdEnergy;
  const surgeAmp = energy * energy * 15.5;

  drawTifoCards(ctx, energy, time);

  for (const fan of state.crowd) {
    const wave = Math.max(0, Math.sin(fan.x * 0.011 - time * 6.5 + fan.row * 0.68));
    const bounce = Math.max(0, Math.sin(time * (3.5 + energy * 5) + fan.phase)) * (1 + energy * 2.6);
    const jump = bounce + wave * surgeAmp * (fan.near ? 0.34 : 1);
    const surge = Math.min(1, energy * wave * 1.65 + (energy > 0.8 ? 0.35 : 0));
    drawFan(ctx, fan, jump, surge, time);
  }

  drawSurgeBand(ctx, state, time, energy);
  drawLaneWardBanner(ctx, energy, time);

  if (energy > 0.45) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.48, (energy - 0.35) * 0.58);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.8;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      for (let i = 0; i <= 44; i++) {
        const x = 170 + i * 22;
        const y = 24 + r * 14 + Math.sin(i * 0.5 - time * 5 + r) * 5;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  drawConfetti(ctx, state);
}