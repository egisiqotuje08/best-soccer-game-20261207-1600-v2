// Crowd and celebration effects: tiered stands that surge in a travelling wave on goals.
// Fans sit in the stadium bowl drawn by pitch-render.js: three far tiers, both end stands,
// and a near foreground row of heads along the bottom edge, as a broadcast camera sees them.
export function createCrowd(seed = 1) {
  const fans = [];
  let s = seed * 7919 + 13;
  const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const colors = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f8f9fa', '#ff8fa3', '#90e0a8', '#f4a261', '#0fb5a8', '#ff5d47'];
  const skins = ['#f2c79b', '#c98a5e', '#8a5a3b', '#f8dcc0'];
  const pick = () => ({ color: colors[Math.floor(rand() * colors.length)], skin: skins[Math.floor(rand() * 4)], phase: rand() * Math.PI * 2, arm: rand(), scarf: rand() });
  // Far stand: two rows per tier, heads big enough to read as people at sheet size.
  const tierRows = [12, 24, 33, 45, 52];
  tierRows.forEach((ry, row) => {
    for (let i = 0; i < 150; i++) fans.push({ x: 20 + i * 8.4 + rand() * 3, y: ry + rand() * 1.5, row, size: 1, ...pick() });
  });
  // End stands: fans along the angled walls, shrinking toward the far corners.
  for (const side of [0, 1]) {
    for (let i = 0; i < 170; i++) {
      const f = rand();
      const wallX = side === 0 ? 168 - f * 128 : 1112 + f * 128;
      fans.push({ x: (side === 0 ? wallX - 12 - rand() * 90 : wallX + 12 + rand() * 90), y: 84 + f * 600 + rand() * 8, row: 2 + f * 3, size: 0.75 + f * 0.5, ...pick() });
    }
  }
  // Near foreground: the backs of heads along the bottom edge, out of focus and dark.
  for (let i = 0; i < 46; i++) fans.push({ x: 14 + i * 28 + rand() * 8, y: 637 + rand() * 3, row: 6, size: 2.3, near: true, ...pick() });
  return fans;
}
export function crowdReact(state, energy) {
  state.crowdEnergy = Math.max(state.crowdEnergy, energy);
  let s = (state.seed || 1) * 104729 + Math.round(energy * 1000);
  const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  state.confetti = [];
  for (let i = 0; i < 180; i++) {
    state.confetti.push({ x: 160 + rand() * 960, y: 60 + rand() * 80, vx: (rand() - 0.5) * 70,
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
function drawFan(ctx, fan, jump, surge) {
  const sc = fan.size || 1;
  const top = fan.y - jump;
  if (fan.near) {
    // Foreground silhouettes: dark heads and shoulders, arms up only in a surge.
    ctx.fillStyle = 'rgba(5,12,20,0.92)';
    ctx.beginPath(); ctx.arc(fan.x, top, 7 * sc * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(fan.x - 8, top + 2, 16, 10);
    if (surge > 0.3 && fan.arm > 0.35) {
      ctx.strokeStyle = 'rgba(5,12,20,0.92)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(fan.x - 6, top + 4); ctx.lineTo(fan.x - 11, top - 9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fan.x + 6, top + 4); ctx.lineTo(fan.x + 11, top - 9); ctx.stroke();
    }
    return;
  }
  ctx.fillStyle = fan.color;
  ctx.fillRect(fan.x - 3.1 * sc, top + 2.2 * sc, 6.2 * sc, 5.2 * sc); // shoulders / shirt
  ctx.fillStyle = fan.skin;
  ctx.beginPath(); ctx.arc(fan.x, top, 3 * sc, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = 'rgba(20,14,8,0.85)';
  ctx.beginPath(); ctx.arc(fan.x, top - 0.8 * sc, 2.7 * sc, Math.PI, Math.PI * 2); ctx.fill(); // hair
  if (surge > 0.25 && fan.arm > 0.3) {
    ctx.strokeStyle = fan.color; ctx.lineWidth = 1.9 * sc; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(fan.x - 2.8 * sc, top + 3.4 * sc); ctx.lineTo(fan.x - 5.6 * sc, top - 4 * sc); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(fan.x + 2.8 * sc, top + 3.4 * sc); ctx.lineTo(fan.x + 5.6 * sc, top - 4 * sc); ctx.stroke();
  }
  if (surge > 0.45 && fan.scarf > 0.62) {
    ctx.fillStyle = fan.scarf > 0.86 ? '#0fb5a8' : '#ffd166';
    ctx.fillRect(fan.x - 8.5 * sc, top - 9.5 * sc, 17 * sc, 3.8 * sc); // scarf held aloft
  }
}
export function drawCrowd(ctx, state, time) {
  if (!state.crowd) state.crowd = createCrowd(state.seed);
  const energy = state.crowdEnergy;
  const surgeAmp = energy * energy * 15;
  for (const fan of state.crowd) {
    // A crest travels along the stand when the crowd surges, so the wave reads in a still.
    const wave = Math.max(0, Math.sin(fan.x * 0.011 - time * 6.5 + fan.row * 0.7));
    const bounce = Math.max(0, Math.sin(time * (3.5 + energy * 5) + fan.phase)) * (1 + energy * 2.6);
    const jump = bounce + wave * surgeAmp * (fan.near ? 0.35 : 1);
    const surge = Math.min(1, energy * wave * 1.6 + (energy > 0.8 ? 0.35 : 0));
    drawFan(ctx, fan, jump, surge);
  }
  // Tifo cards in the far stand's middle tier: teal, gold and white rippling as the surge builds.
  const cardColors = ['#12c9b8', '#ffd166', '#f8f9fa', '#12c9b8', '#0a8a7d'];
  for (let i = 0; i < 44; i++) {
    const lift = Math.sin(time * 5 + i * 0.55) * (1 + energy * 2.2);
    ctx.fillStyle = cardColors[i % cardColors.length];
    ctx.fillRect(470 + i * 8, 30 + lift - energy * 2, 7, 13);
  }
  if (state.confetti) for (const c of state.confetti) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.fillStyle = c.color; ctx.fillRect(-5.5, -2.8, 11, 5.6); ctx.restore();
  }
}
