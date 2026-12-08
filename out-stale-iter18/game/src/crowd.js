// The Laneward Park crowd: tiered stands of individual fans who bounce, wave scarves and
// surge in a travelling crest when a goal goes in.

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
function drawFan(ctx, fan, x, y, jump, surge) {
  const top = y - jump;
  ctx.fillStyle = fan.color;
  ctx.fillRect(x - 3.4, top + 2.6, 6.8, 5.8); // shoulders / shirt
  ctx.fillStyle = fan.skin;
  ctx.beginPath(); ctx.arc(x, top, 3.3, 0, Math.PI * 2); ctx.fill(); // head
  if (surge > 0.25 && fan.arm > 0.3) {
    ctx.strokeStyle = fan.color; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 2.4, top + 3); ctx.lineTo(x - 4.6, top - 3.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 2.4, top + 3); ctx.lineTo(x + 4.6, top - 3.4); ctx.stroke();
  }
  if (surge > 0.55 && fan.scarf > 0.72) {
    ctx.fillStyle = fan.scarf > 0.86 ? '#0fb5a8' : '#ffd166';
    ctx.fillRect(x - 5, top - 6.5, 10, 2.2); // scarf held aloft
  }
}
// Layered stand architecture behind the fans: tier bands, gold separators and aisle gaps,
// so the crowd reads as modeled stands rather than confetti dots.
function drawStandTiers(ctx) {
  const T = ['#16283d', '#1b3049', '#213a57'], G = 'rgba(255,209,102,0.35)';
  T.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * 26, 1280, 26); });
  ctx.fillStyle = G; ctx.fillRect(0, 26, 1280, 2); ctx.fillRect(0, 52, 1280, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let y = 13; y <= 61; y += 8) ctx.fillRect(26, y - 4, 1228, 1);
  [[0, 28], [28, 56], [56, 84], [1196, 1224], [1224, 1252], [1252, 1280]].forEach(([x0, x1], i) => {
    ctx.fillStyle = T[i % 3]; ctx.fillRect(x0, 110, x1 - x0, 512);
  });
  ctx.fillStyle = G; [28, 56, 1224, 1252].forEach((x) => ctx.fillRect(x, 110, 2, 512));
  ctx.fillStyle = '#1b3049'; ctx.fillRect(0, 616, 1280, 32);
  ctx.fillStyle = G; ctx.fillRect(0, 616, 1280, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  [320, 640, 960].forEach((x) => ctx.fillRect(x - 5, 0, 10, 80));
}
export function drawCrowd(ctx, state, time) {
  if (!state.crowd) state.crowd = createCrowd(state.seed);
  drawStandTiers(ctx);
  const energy = state.crowdEnergy;
  const surgeAmp = energy * energy * 15;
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
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.fillStyle = c.color; ctx.fillRect(-4, -2, 8, 4); ctx.restore();
  }
}
