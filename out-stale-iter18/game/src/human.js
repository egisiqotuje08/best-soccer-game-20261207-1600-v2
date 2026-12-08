// Human control for LANEWARD: switching the active player and turning keyboard/mouse
// input into movement, lane passes, through balls, charged shots and pressing.

import { clamp } from './config.js';
import { ballOwner, findPlayer } from './state.js';
import { aimAngle, consumeFrameInput, moveVector, sprintHeld } from './input.js';
import { movePlayer, skillMove } from './players.js';
import { passBall, throughPass } from './passing.js';
import { shootBall } from './ball.js';
import { playKick, playPass } from './audio.js';

export function switchPlayer(state) {
  const b = state.ball;
  const candidates = state.players.filter((p) => p.team === 'LAN' && p.role !== 'GK' && p.id !== state.activeId)
    .sort((a, c) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y));
  if (candidates[0]) state.activeId = candidates[0].id;
}
export function humanStep(state, input, audio, dt) {
  const active = findPlayer(state, state.activeId);
  if (!active) return;
  const owner = ballOwner(state);
  const mv = moveVector(input);
  if (mv.active) movePlayer(active, mv.x, mv.y, dt, sprintHeld(input));
  else if (owner && owner.id === active.id) active.facing = aimAngle(input, active);
  if (owner && owner.id === active.id) {
    const aim = aimAngle(input, active);
    if (input.clicked) { if (passBall(state, active, aim)) playPass(audio); }
    else if (input.rightClicked || input.pressed.has('e')) { if (throughPass(state, active, aim)) playPass(audio); }
    if (input.mouseDown || input.keys.has('k')) { state.charging = true; state.charge = clamp(state.charge + dt * 1.6, 0, 1); }
    else if (state.charging) { shootBall(state, active, aim, state.charge); playKick(audio, state.charge); state.charging = false; state.charge = 0; }
  } else if (state.charging) { state.charging = false; state.charge = 0; }
  if (input.pressed.has('q')) switchPlayer(state);
  if (input.pressed.has(' ') && owner && owner.id === active.id) skillMove(state, active);
  if (!owner || owner.team !== 'LAN') {
    const nearest = state.players.filter((p) => p.team === 'LAN' && p.role !== 'GK')
      .sort((a, c) => Math.hypot(a.x - state.ball.x, a.y - state.ball.y) - Math.hypot(c.x - state.ball.x, c.y - state.ball.y))[0];
    if (nearest && !mv.active) state.activeId = nearest.id;
  }
}
