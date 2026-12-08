// Crowd and celebration effects: a packed stand that surges in a travelling wave on goals.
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
