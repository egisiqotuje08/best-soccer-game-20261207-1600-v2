// Crowd and celebration effects: a packed stand that surges in a travelling wave on goals.
export function createCrowd(seed = 1) {
  const fans = [];
  let s = seed * 7919 + 13;
  const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const colors = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f8f9fa', '#ff8fa3', '#90e0a8', '#f4a261', '#0fb5a8', '#ff5d47'];
  // Top stand: four dense rows above the boards; bottom stand: two rows above the ticker.
  for (let row = 0; row < 4; row++) for (let i = 0; i < 232; i++) {
    fans.push({ x: 26 + i * 5.3 + rand() * 2.4, y: 13 + row * 16, row, color: colors[Math.floor(rand() * colors.length)], skin: ['#f2c79b', '#c98a5e', '#8a5a3b', '#f8dcc0'][Math.floor(rand() * 4)], phase: rand() * Math.PI * 2, arm: rand(), scarf: rand() });
  }
  for (let row = 0; row < 2; row++) for (let i = 0; i < 232; i++) {
    fans.push({ x: 26 + i * 5.3 + rand() * 2.4, y: 624 + row * 14, row: row + 4, color: colors[Math.floor(rand() * colors.length)], skin: ['#f2c79b', '#c98a5e', '#8a5a3b', '#f8dcc0'][Math.floor(rand() * 4)], phase: rand() * Math.PI * 2, arm: rand(), scarf: rand() });
  }
  // Side stands behind each goal: four columns a side, the wall of noise the keeper hears.
  for (const side of ['left', 'right']) for (let col = 0; col < 4; col++) for (let i = 0; i < 66; i++) {
    fans.push({ side, col, y: 122 + i * 7.6 + rand() * 2.4, x: side === 'left' ? 14 + col * 17 : 1266 - col * 17, color: colors[Math.floor(rand() * colors.length)], skin: ['#f2c79b', '#c98a5e', '#8a5a3b', '#f8dcc0'][Math.floor(rand() * 4)], phase: rand() * Math.PI * 2, arm: rand(), scarf: rand() });
  }
  return fans;
}
export function crowdReact(state, energy) {
  state.crowdEnergy = Math.max(state.crowdEnergy, energy);
  let s = (state.seed || 1) * 104729 + Math.round(energy * 1000);
  const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  state.confetti = [];
  for (let i = 0; i < 180; i++) {
    state.confetti.push({ x: 160 + rand() * 960, y: 70 + rand() * 70, vx: (rand() - 0.5) * 70,
      vy: 55 + rand() * 130, rot: rand() * Math.PI, color: ['#ffd166', '#0fb5a8', '#ff5d47', '#ffffff'][i % 4], life: 2.4 });
  }
}
export function triggerNetRipple(state, side, impactY) {
  state.netRipple = { side, t: 0, y: impactY };
}
export function updateEffects(state, dt) {
  state.crowdEnergy = Math.max(0.22, state.crowdEnergy - dt * 0.22);
  if (state.netRipple) { state.netRipple.t += dt; if (state.netRipple.t > 2.2) state.netRipple = null; }
  if (state.lastXg) { state.lastXg.timer -= dt; if (state.lastXg.timer <= 0) state.lastXg = null; }
  if (state.confetti) {
    for (const c of state.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.rot += dt * 4; c.life -= dt; }
    state.confetti = state.confetti.filter((c) => c.life > 0 && c.y < 700);
  }
  if (state.banner && state.banner.timer < 900) { state.banner.timer -= dt; if (state.banner.timer <= 0) state.banner = null; }
  if (state.combo.timer > 0) { state.combo.timer -= dt; if (state.combo.timer <= 0) state.combo = { count: 0, timer: 0, ribbon: [] }; }
}
function drawFan(ctx, fan, x, y, jump, surge) {
  const top = y - jump;
  ctx.fillStyle = fan.color;
  ctx.fillRect(x - 2.6, top + 2, 5.2, 4.6); // shoulders / shirt
  ctx.fillStyle = fan.skin;
  ctx.beginPath(); ctx.arc(x, top, 2.5, 0, Math.PI * 2); ctx.fill(); // head
  if (surge > 0.25 && fan.arm > 0.3) {
    ctx.strokeStyle = fan.color; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 2.4, top + 3); ctx.lineTo(x - 4.6, top - 3.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 2.4, top + 3); ctx.lineTo(x + 4.6, top - 3.4); ctx.stroke();
  }
  if (surge > 0.45 && fan.scarf > 0.62) {
    ctx.fillStyle = fan.scarf > 0.86 ? '#0fb5a8' : '#ffd166';
    ctx.fillRect(x - 7.5, top - 8.5, 15, 3.4); // scarf held aloft, big enough to read in a still
  }
}
export function drawCrowd(ctx, state, time) {
  if (!state.crowd) state.crowd = createCrowd(state.seed);
  const energy = state.crowdEnergy;
  const surgeAmp = energy * energy * 22;
  for (const fan of state.crowd) {
    // A crest travels along the stand when the crowd surges, so the wave reads in a still.
    const wave = Math.max(0, Math.sin(fan.x * 0.011 - time * 6.5 + fan.row * 0.7));
    const bounce = Math.max(0, Math.sin(time * (3.5 + energy * 5) + fan.phase)) * (1.2 + energy * 3.2);
    const jump = bounce + wave * surgeAmp;
    const surge = Math.min(1, energy * wave * 1.6 + (energy > 0.8 ? 0.35 : 0));
    drawFan(ctx, fan, fan.x, fan.y, jump, surge);
  }
  // A giant supporter banner ripples along the near stand, lifted higher as the surge builds.
  const bannerY = 622 - energy * 4, wave = Math.sin(time * 5) * (1 + energy * 2);
  ctx.fillStyle = '#0fb5a8';
  ctx.beginPath();
  ctx.moveTo(470, bannerY + wave); ctx.lineTo(810, bannerY - wave); ctx.lineTo(810, bannerY + 17 - wave); ctx.lineTo(470, bannerY + 17 + wave);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center';
  ctx.fillText('LANEWARD — SHAPE THE MOVE', 640, bannerY + 13);
  if (state.confetti) for (const c of state.confetti) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.fillStyle = c.color; ctx.fillRect(-5.5, -2.8, 11, 5.6); ctx.restore();
  }
}
