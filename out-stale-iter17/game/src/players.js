// Player movement and stamina: sprint and press drain stamina, shaping moves refunds it.
import { PITCH, STAMINA, clamp } from './config.js';

export function drainStamina(player, amount, dt) { player.stamina = clamp(player.stamina - amount * dt, 0, STAMINA.max); }
export function recoverStamina(player, dt) { player.stamina = clamp(player.stamina + STAMINA.recover * dt, 0, STAMINA.max); }
export function refundStamina(player, amount) { player.stamina = clamp(player.stamina + amount, 0, STAMINA.max); }
export function staminaSpeedFactor(player) { return 0.62 + 0.38 * (player.stamina / STAMINA.max); }
export function movePlayer(player, dirX, dirY, dt, sprinting) {
  const sprintBoost = sprinting && player.stamina > 4 ? 1.42 : 1;
  const speed = player.speed * (player.pace || 1) * (player.stumble > 0 ? 0.45 : 1) * staminaSpeedFactor(player) * sprintBoost;
  player.vx = dirX * speed; player.vy = dirY * speed;
  player.x += player.vx * dt; player.y += player.vy * dt;
  if (dirX || dirY) player.facing = Math.atan2(dirY, dirX);
  if (sprinting && (dirX || dirY)) drainStamina(player, STAMINA.sprintDrain, dt); else recoverStamina(player, dt);
  keepOnPitch(player);
  return player;
}
export function moveToward(player, tx, ty, dt, sprinting, arriveRadius = 6) {
  const dx = tx - player.x, dy = ty - player.y, d = Math.hypot(dx, dy);
  if (d <= arriveRadius) { player.vx = 0; player.vy = 0; recoverStamina(player, dt); return true; }
  movePlayer(player, dx / d, dy / d, dt, sprinting);
  return false;
}
export function keepOnPitch(player) {
  player.x = clamp(player.x, PITCH.x - 14, PITCH.x + PITCH.width + 14);
  player.y = clamp(player.y, PITCH.y - 10, PITCH.y + PITCH.height + 10);
}
// The referee shadows play from a diagonal, always in view of the ball and the offside line.
export function updateReferee(state, dt) {
  const ref = state.referee, b = state.ball;
  const tx = clamp(b.x - 150, PITCH.x + 30, PITCH.x + PITCH.width - 30);
  const ty = clamp(b.y + 120, PITCH.y + 30, PITCH.y + PITCH.height - 30);
  const dx = tx - ref.x, dy = ty - ref.y, d = Math.hypot(dx, dy);
  const speed = d > 240 ? 320 : 190;
  if (d > 8) { ref.vx = (dx / d) * speed; ref.vy = (dy / d) * speed; ref.x += ref.vx * dt; ref.y += ref.vy * dt; }
  else { ref.vx = 0; ref.vy = 0; }
  return ref;
}
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) {
    const a = players[i], b = players[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < 30) { const push = (30 - d) / 2, ux = dx / d, uy = dy / d; a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push; }
  }
}
// Skill move: a stamina-cost feint that bursts past a presser and leaves him stumbling.
// Higher skill beats the press more cleanly; a tired carrier sells a weaker fake.
export function skillMove(state, player) {
  if (!player.hasBall || player.stamina < 14 || player.feintTimer > 0) return false;
  player.stamina = clamp(player.stamina - 12, 0, 100);
  const dir = player.facing + (Math.random() < 0.5 ? 0.9 : -0.9);
  const burst = 240 + player.skill * 1.6;
  player.vx += Math.cos(dir) * burst; player.vy += Math.sin(dir) * burst;
  player.feintTimer = 0.35;
  let beaten = 0;
  for (const opp of state.players) {
    if (opp.team !== player.team && opp.role !== 'GK' && Math.hypot(opp.x - player.x, opp.y - player.y) < 52) {
      if (Math.random() * 100 < player.skill) { opp.stumble = 0.85; beaten++; }
    }
  }
  state.commentary = beaten ? `#${player.number} sells the feint — the presser is left on the turf!` : `#${player.number} tries the skill move to beat the press.`;
  return true;
}
export function updatePlayerTimers(state, dt) {
  for (const p of state.players) {
    if (p.feintTimer > 0) p.feintTimer -= dt;
    if (p.stumble > 0) p.stumble -= dt;
  }
}
