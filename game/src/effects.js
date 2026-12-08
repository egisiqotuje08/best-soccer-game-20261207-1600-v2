// Crowd and celebration effects: the crowd reacts when the ball crosses the line.
export function createCrowd(seed = 1) {
  const fans = [];
  let s = seed * 7919 + 13;
  const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const colors = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f8f9fa', '#ff8fa3', '#90e0a8', '#f4a261'];
  for (let row = 0; row < 4; row++) for (let i = 0; i < 150; i++) {
    fans.push({ x: 30 + i * 8.2 + rand() * 3, row, top: row < 2, color: colors[Math.floor(rand() * colors.length)], phase: rand() * Math.PI * 2, arm: rand() });
  }
  for (let col = 0; col < 4; col++) for (let i = 0; i < 62; i++) {
    fans.push({ side: col < 2 ? 'left' : 'right', col: col % 2, y: 120 + i * 8.4 + rand() * 3, color: colors[Math.floor(rand() * colors.length)], phase: rand() * Math.PI * 2, arm: rand() });
  }
  return fans;
}
export function crowdReact(state, energy) {
  state.crowdEnergy = Math.max(state.crowdEnergy, energy);
  state.confetti = [];
  for (let i = 0; i < 90; i++) {
    state.confetti.push({ x: 200 + Math.random() * 880, y: 90 + Math.random() * 60, vx: (Math.random() - 0.5) * 60,
      vy: 60 + Math.random() * 120, rot: Math.random() * Math.PI, color: ['#ffd166', '#0fb5a8', '#ff5d47', '#ffffff'][i % 4], life: 2.2 });
  }
}
export function updateEffects(state, dt) {
  state.crowdEnergy = Math.max(0.22, state.crowdEnergy - dt * 0.25);
  if (state.confetti) {
    for (const c of state.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.rot += dt * 4; c.life -= dt; }
    state.confetti = state.confetti.filter((c) => c.life > 0 && c.y < 700);
  }
  if (state.banner && state.banner.timer < 900) { state.banner.timer -= dt; if (state.banner.timer <= 0) state.banner = null; }
  if (state.combo.timer > 0) { state.combo.timer -= dt; if (state.combo.timer <= 0) state.combo = { count: 0, timer: 0, ribbon: [] }; }
}
export function drawCrowd(ctx, state, time) {
  if (!state.crowd) state.crowd = createCrowd(state.seed);
  const bounce = state.crowdEnergy;
  for (const fan of state.crowd) {
    if (fan.side) {
      const baseX = fan.side === 'left' ? 22 + fan.col * 20 : 1238 - fan.col * 20;
      const jumpS = Math.max(0, Math.sin(time * (4 + bounce * 6) + fan.phase)) * (2 + bounce * 6);
      ctx.fillStyle = fan.color;
      ctx.beginPath(); ctx.arc(baseX, fan.y - jumpS, 3.4, 0, Math.PI * 2); ctx.fill();
      if (bounce > 0.6 && fan.arm > 0.4) { ctx.fillRect(baseX - 5, fan.y - jumpS - 7, 2, 6); ctx.fillRect(baseX + 3, fan.y - jumpS - 7, 2, 6); }
      continue;
    }
    const baseY = fan.top ? 18 + fan.row * 17 : 652 + (fan.row - 2) * 17;
    const jump = Math.max(0, Math.sin(time * (4 + bounce * 6) + fan.phase)) * (2 + bounce * 7);
    ctx.fillStyle = fan.color;
    ctx.beginPath(); ctx.arc(fan.x, baseY - jump, 3.4, 0, Math.PI * 2); ctx.fill();
    if (bounce > 0.6 && fan.arm > 0.4) { ctx.fillRect(fan.x - 5, baseY - jump - 7, 2, 6); ctx.fillRect(fan.x + 3, baseY - jump - 7, 2, 6); }
  }
  if (state.confetti) for (const c of state.confetti) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.fillStyle = c.color; ctx.fillRect(-4, -2, 8, 4); ctx.restore();
  }
}
