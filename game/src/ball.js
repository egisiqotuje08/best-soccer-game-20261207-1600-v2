// Ball physics and shooting: the pass travels, the shot rises with height and shadow.
import { BALL, PITCH, clamp } from './config.js';
import { ballOwner } from './state.js';
import { completePass } from './passing.js';

export function shootBall(state, shooter, aim, charge) {
  const power = clamp(charge, 0.15, 1);
  const staminaFactor = 0.7 + 0.3 * (shooter.stamina / 100);
  const speed = BALL.shotSpeed * power * staminaFactor;
  state.ball.ownerId = null; shooter.hasBall = false;
  state.ball.vx = Math.cos(aim) * speed; state.ball.vy = Math.sin(aim) * speed;
  state.ball.vz = 260 + 420 * power; state.ball.z = Math.max(state.ball.z, 3);
  state.ball.shotBy = shooter.id; state.ball.passTargetId = null;
  state.stats[shooter.team].shots += 1; state.lastTouch = shooter.team;
  const goalX = shooter.team === 'LAN' ? PITCH.x + PITCH.width : PITCH.x;
  const distGoal = Math.hypot(goalX - shooter.x, 366 - shooter.y);
  state.stats[shooter.team].xg = (state.stats[shooter.team].xg || 0) + clamp(0.85 - distGoal / 1500, 0.04, 0.8);
  state.commentary = `#${shooter.number} lets fly for ${shooter.team === 'LAN' ? 'Laneward' : 'Pressford'} — it is rising toward the corner!`;
  return true;
}
export function integrateBall(state, dt) {
  const b = state.ball, owner = ballOwner(state);
  if (owner) {
    b.x = owner.x + Math.cos(owner.facing) * 20; b.y = owner.y + Math.sin(owner.facing) * 20;
    b.z = 0; b.vx = owner.vx; b.vy = owner.vy; b.trail = [];
    return;
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.z += b.vz * dt; b.vz -= BALL.gravity * dt;
  if (b.z <= 0) { b.z = 0; b.vz = Math.abs(b.vz) > 160 ? -b.vz * 0.42 : 0; }
  const drag = Math.exp(-BALL.friction * dt * (b.z > 2 ? 0.35 : 1));
  b.vx *= drag; b.vy *= drag;
  b.trail.push({ x: b.x, y: b.y, z: b.z }); if (b.trail.length > 26) b.trail.shift();
  tryReceive(state);
}
export function tryReceive(state) {
  const b = state.ball, speed = Math.hypot(b.vx, b.vy);
  if (b.z > 46) return;
  for (const p of state.players) {
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    const reach = p.role === 'GK' ? 34 : 24;
    if (d < reach && (speed < 640 || p.role === 'GK' || p.id === b.passTargetId)) {
      if (p.role === 'GK' && b.shotBy && speed > 420) { parryBall(state, p); return; }
      gainPossession(state, p);
      if (b.passTargetId) completePass(state, p);
      b.passTargetId = null; b.shotBy = null;
      return;
    }
  }
}
export function gainPossession(state, player) {
  for (const p of state.players) p.hasBall = false;
  player.hasBall = true; state.ball.ownerId = player.id;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0; state.ball.vz = 0;
  state.lastTouch = player.team;
  if (player.team === 'LAN') state.activeId = player.id;
}
export function parryBall(state, keeper) {
  const dir = keeper.team === 'LAN' ? 1 : -1;
  state.ball.vx = dir * 300; state.ball.vy = (state.ball.y < keeper.y ? -1 : 1) * 240;
  state.ball.vz = 180; state.ball.shotBy = null;
  state.banner = { text: 'SAVED!', sub: `${keeper.team === 'LAN' ? 'Laneward' : 'Pressford'} keeper parries it away`, timer: 1.0 };
}
export function ballOutOfPlay(state) {
  const b = state.ball;
  return b.x < PITCH.x - 6 || b.x > PITCH.x + PITCH.width + 6 || b.y < PITCH.y - 6 || b.y > PITCH.y + PITCH.height + 6;
}
