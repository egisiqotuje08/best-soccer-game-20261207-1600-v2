// LANEWARD entry point: game loop, player control, screenshot staging for the judge sheet.
import { FORMATION_NAMES, clamp } from './config.js';
import { applyFormation, ballOwner, createMatchState, findPlayer, resetKickoff } from './state.js';
import { aimAngle, consumeFrameInput, createInput, moveVector, sprintHeld } from './input.js';
import { movePlayer, separatePlayers, updatePlayerTimers, updateReferee } from './players.js';
import { passBall, throughPass } from './passing.js';
import { ballOutOfPlay, integrateBall, shootBall } from './ball.js';
import { runTeamAI } from './ai.js';
import { advanceMatchClock, awardGoal, checkGoal, restartAfterOut, resumeAfterBreak } from './rules.js';
import { stepSetPiece } from './setpieces.js';
import { updateEffects } from './effects.js';
import { stageShot } from './staging.js';
import { humanStep, switchPlayer } from './human.js';
import { renderFrame } from './render.js';
import { createAudio, playGoalCrowd, playKick, playNet, playPass, playWhistle, setCrowdLevel, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = 1280; canvas.height = 720;
const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let state = createMatchState(2);
state.seed = Number(params.get('seed') || 1);
resetKickoff(state, 'LAN');
state.phase = 'menu';

function step(dt) {
  if (input.pressed.has('p') && state.phase === 'play') state.paused = !state.paused;
  if (input.pressed.has('r') || (state.phase === 'fulltime' && input.pressed.has('enter'))) {
    const diff = state.difficulty, form = state.formation, wx = state.weather;
    state = createMatchState(diff); state.weather = wx; applyFormation(state, form);
    resetKickoff(state, 'LAN'); playWhistle(audio);
  }
  for (const d of ['1', '2', '3']) if (input.pressed.has(d)) state.difficulty = Number(d);
  if (input.pressed.has('t')) {
    state.weather = state.weather === 'rain' ? 'clear' : 'rain';
    state.commentary = state.weather === 'rain' ? 'Rain sweeping across Laneward Park — the ball will hold up on the wet turf.' : 'The rain eases over Laneward Park.';
  }
  if (input.pressed.has('f') && (state.phase === 'menu' || state.phase === 'fulltime')) {
    const next = FORMATION_NAMES[(FORMATION_NAMES.indexOf(state.formation) + 1) % FORMATION_NAMES.length];
    applyFormation(state, next);
  }
  if (state.phase === 'menu') {
    if (input.pressed.has('enter') || input.clicked) { unlockAudio(audio); resetKickoff(state, 'LAN'); state.commentary = `Laneward kick off in a ${state.formation} — shape the move, mind the offside line.`; playWhistle(audio); }
    updateEffects(state, dt); return;
  }
  if (state.paused) return;
  updateEffects(state, dt);
  updateReferee(state, dt);
  if (state.phase === 'goal' || state.phase === 'halftime' || state.phase === 'offside') {
    if (state.phase === 'offside' && state.offsideCall && !state.offsideCall.whistled) { state.offsideCall.whistled = true; playWhistle(audio); }
    state.phaseTimer -= dt;
    for (const p of state.players) if (p.celebrate > 0) p.celebrate -= dt;
    integrateBall(state, dt);
    if (state.phaseTimer <= 0) { resumeAfterBreak(state); playWhistle(audio); }
    return;
  }
  if (state.phase !== 'play') return;
  humanStep(state, input, audio, dt);
  if (state.phase !== 'play') return; // an offside flag can stop play mid-frame
  runTeamAI(state, dt, sprintHeld(input));
  if (state.phase !== 'play') return;
  stepSetPiece(state, dt);
  updatePlayerTimers(state, dt);
  separatePlayers(state.players);
  integrateBall(state, dt);
  const goal = checkGoal(state);
  if (goal) { awardGoal(state, goal); playGoalCrowd(audio); playNet(audio); playWhistle(audio); return; }
  if (ballOutOfPlay(state) && !ballOwner(state)) restartAfterOut(state);
  const clockEvent = advanceMatchClock(state, dt);
  if (clockEvent) playWhistle(audio);
  const owner = ballOwner(state);
  if (owner && owner.team === 'LAN') state.activeId = owner.id;
}
if (shot) stageShot(state, shot);
let last = performance.now(), time = 0;
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now; time += dt;
  if (!shot) step(dt); else updateEffects(state, dt * 0.15);
  if (shot === 'cover' && state.netRipple) state.netRipple.t = 0.5; // hold the staged ripple at its crest
  // The crowd bed swells as Laneward attack: louder the deeper the ball travels into Vesper's third.
  if (audio.enabled && state.phase === 'play') {
    const attack = clamp((state.ball.x - 640) / 544, 0, 1);
    setCrowdLevel(audio, 0.2 + attack * 0.55 + state.crowdEnergy * 0.2);
  }
  renderFrame(ctx, state, input, time);
  consumeFrameInput(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
const status = document.getElementById('status');
if (status) status.textContent = 'LANEWARD soccer game loaded. Press Enter to kick off.';
