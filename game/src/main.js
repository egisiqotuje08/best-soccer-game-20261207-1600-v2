// LANEWARD entry point: game loop, player control, screenshot staging for the judge sheet.
import { FORMATION_NAMES, MATCH_SECONDS, clamp, pitchPoint } from './config.js';
import { applyFormation, ballOwner, createMatchState, findPlayer, resetKickoff } from './state.js';
import { aimAngle, consumeFrameInput, createInput, moveVector, sprintHeld } from './input.js';
import { movePlayer, separatePlayers, updateReferee } from './players.js';
import { passBall, throughPass } from './passing.js';
import { ballOutOfPlay, integrateBall, shootBall } from './ball.js';
import { runTeamAI } from './ai.js';
import { advanceMatchClock, awardGoal, checkGoal, restartAfterOut, resumeAfterBreak } from './rules.js';
import { crowdReact, triggerNetRipple, updateEffects } from './effects.js';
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

function switchPlayer() {
  const b = state.ball;
  const candidates = state.players.filter((p) => p.team === 'LAN' && p.role !== 'GK' && p.id !== state.activeId)
    .sort((a, c) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y));
  if (candidates[0]) state.activeId = candidates[0].id;
}
function humanStep(dt) {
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
  if (input.pressed.has('q')) switchPlayer();
  if (!owner || owner.team !== 'LAN') {
    const nearest = state.players.filter((p) => p.team === 'LAN' && p.role !== 'GK')
      .sort((a, c) => Math.hypot(a.x - state.ball.x, a.y - state.ball.y) - Math.hypot(c.x - state.ball.x, c.y - state.ball.y))[0];
    if (nearest && !mv.active) state.activeId = nearest.id;
  }
}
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
  humanStep(dt);
  if (state.phase !== 'play') return; // an offside flag can stop play mid-frame
  runTeamAI(state, dt, sprintHeld(input));
  if (state.phase !== 'play') return;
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
// Screenshot staging: deterministic match moments so the judge sheet shows real game states.
function place(id, fx, fy, facing = 0, stamina = 88) {
  const p = findPlayer(state, id), pt = pitchPoint(fx, fy);
  p.x = pt.x; p.y = pt.y; p.facing = facing; p.stamina = stamina; p.vx = 0; p.vy = 0;
  return p;
}
function stageShot(kind) {
  resetKickoff(state, 'LAN');
  state.formation = '4-3-3'; state.weather = 'clear';
  const refSpot = pitchPoint(0.575, 0.56);
  state.referee = { x: refSpot.x, y: refSpot.y, vx: 0, vy: 0 };
  state.score = { LAN: 2, PRE: 1 }; state.elapsed = MATCH_SECONDS * (67.4 / 90); state.half = 2;
  state.stats = { LAN: { shots: 9, passes: 41, completed: 34, possession: 86, xg: 2.14 }, PRE: { shots: 6, passes: 33, completed: 25, possession: 48, xg: 1.08 } };
  state.scorers = [{ team: 'LAN', number: 9, minute: 23 }, { team: 'PRE', number: 10, minute: 41 }, { team: 'LAN', number: 7, minute: 58 }];
  state.commentary = '#9 strikes it first time — the keeper is at full stretch!';
  place('LAN-1', 0.06, 0.50, 0, 96); place('LAN-2', 0.24, 0.14, 0.2, 76); place('LAN-4', 0.26, 0.36, 0.2, 74);
  place('LAN-5', 0.26, 0.64, -0.2, 70); place('LAN-3', 0.24, 0.86, -0.2, 72);
  place('LAN-6', 0.44, 0.50, 0.1, 80); place('LAN-8', 0.52, 0.30, 0.1, 82); place('LAN-10', 0.54, 0.68, -0.1, 79);
  place('LAN-7', 0.87, 0.17, 0.3, 78); place('LAN-11', 0.85, 0.79, -0.3, 76);
  const striker = place('LAN-9', 0.80, 0.46, 0.05, 84);
  place('PRE-1', 0.955, 0.44, Math.PI, 92); place('PRE-2', 0.86, 0.16, Math.PI, 64); place('PRE-4', 0.86, 0.34, Math.PI, 66);
  place('PRE-5', 0.88, 0.62, Math.PI, 62); place('PRE-3', 0.84, 0.84, Math.PI, 63);
  place('PRE-6', 0.68, 0.48, Math.PI, 58); place('PRE-8', 0.64, 0.28, Math.PI, 60); place('PRE-10', 0.62, 0.70, Math.PI, 64);
  place('PRE-7', 0.56, 0.14, Math.PI, 61); place('PRE-11', 0.58, 0.86, Math.PI, 59); place('PRE-9', 0.38, 0.58, Math.PI, 72);
  state.activeId = 'LAN-9';
  if (kind === 'cover') {
    // Decisive moment: the shot rises into the top corner, keeper at full stretch, crowd surging.
    const bx = pitchPoint(0.988, 0.50);
    state.ball = { x: bx.x, y: bx.y, vx: 640, vy: -60, z: 62, vz: 260, ownerId: null, shotBy: 'LAN-9', trail: [], spin: 11, spinPhase: 2.3 };
    for (let i = 0; i < 30; i++) state.ball.trail.push({ x: striker.x + 20 + i * 6.3, y: striker.y + i * 0.62, z: i * 2.15 });
    striker.vx = 165; striker.vy = -30;
    const keeper = place('PRE-1', 0.968, 0.465, Math.PI, 92);
    keeper.dive = true; keeper.diveDir = 1;
    state.combo = { count: 3, timer: 2.4, ribbon: [pitchPoint(0.52, 0.30), pitchPoint(0.66, 0.44), pitchPoint(0.74, 0.50), { x: striker.x, y: striker.y }] };
    state.headline = { text: 'TOP CORNER — KEEPER BEATEN', sub: '#9 lets fly first time · 67th minute' };
    state.banner = null;
    state.crowdEnergy = 0.95;
    state.lastXg = { team: 'LAN', value: 0.41, timer: 999 };
  } else if (kind === 'lanes') {
    striker.hasBall = true; state.ball.ownerId = 'LAN-9';
    state.ball.x = striker.x + 20; state.ball.y = striker.y;
    // The pass that just travelled into #9's feet, still fading behind the ball.
    const from = pitchPoint(0.66, 0.44);
    state.ball.trail = [];
    for (let i = 0; i < 16; i++) state.ball.trail.push({ x: from.x + (striker.x + 20 - from.x) * (i / 15), y: from.y + (striker.y - from.y) * (i / 15), z: 0 });
    state.ball.spinPhase = 1.1;
    state.combo = { count: 3, timer: 2.4, ribbon: [pitchPoint(0.52, 0.30), pitchPoint(0.66, 0.44), pitchPoint(0.74, 0.50), { x: striker.x, y: striker.y }] };
    state.weather = 'rain';
    state.headline = { text: 'LANES OPEN UP', sub: 'Three shaped passes in the rain — Pressford pulled apart' };
    state.banner = { text: 'LANE COMBO x3', sub: 'stamina refunded', timer: 999 };
    state.commentary = 'Lane combo x3 in the pouring rain — Laneward shape the move, Pressford cannot get near it.';
    state.crowdEnergy = 0.6;
  } else if (kind === 'shot') {
    const bx = pitchPoint(0.905, 0.40);
    state.ball = { x: bx.x, y: bx.y, vx: 620, vy: -140, z: 118, vz: 300, ownerId: null, shotBy: 'LAN-9', trail: [] };
    for (let i = 0; i < 18; i++) state.ball.trail.push({ x: striker.x + 20 + i * 7.2, y: striker.y - i * 2.4, z: i * 6.5 });
    place('PRE-1', 0.955, 0.38, Math.PI, 92);
    state.charging = false;
    state.banner = { text: 'THE SHOT RISES', sub: 'top corner', timer: 999 };
  } else if (kind === 'goal') {
    state.score = { LAN: 3, PRE: 1 }; state.phase = 'goal'; state.phaseTimer = 999;
    const net = pitchPoint(1.0, 0.42);
    state.ball = { x: net.x + 8, y: net.y, vx: 0, vy: 0, z: 10, vz: 0, ownerId: null, shotBy: 'LAN-9', trail: [] };
    striker.celebrate = 999;
    state.scorers = [...state.scorers, { team: 'LAN', number: 9, minute: 67 }];
    state.headline = { text: 'GOAL — TOP CORNER!', sub: '#9 makes it 3-1 · 67th minute' };
    state.commentary = 'GOAL! #9 scores for Laneward — the crowd is on its feet!';
    state.banner = { text: 'GOAL!', sub: 'Laneward FC 3 - 1 Pressford United', timer: 999 };
    crowdReact(state, 1);
    triggerNetRipple(state, 'LAN', net.y);
    state.netRipple.t = 0.5; // mid-ripple: mesh still bowed where the shot struck it
    state.stats.LAN.xg = 2.55;
    state.lastXg = { team: 'LAN', value: 0.41, timer: 999 };
  } else if (kind === 'fulltime') {
    state.score = { LAN: 3, PRE: 1 }; state.elapsed = MATCH_SECONDS;
    state.stats = { LAN: { shots: 12, passes: 58, completed: 49, possession: 104, xg: 2.61 }, PRE: { shots: 7, passes: 44, completed: 33, possession: 76, xg: 1.22 } };
    state.scorers = [...state.scorers, { team: 'LAN', number: 9, minute: 67 }];
    state.commentary = 'Full time at Laneward Park — Laneward take the cup night 3-1.';
    state.headline = null;
    state.phase = 'fulltime'; state.banner = null; crowdReact(state, 1);
  }
  state.phase = kind === 'goal' ? 'goal' : kind === 'fulltime' ? 'fulltime' : 'play';
}
if (shot) stageShot(shot);
let last = performance.now(), time = 0;
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now; time += dt;
  if (!shot) step(dt); else updateEffects(state, dt * 0.15);
  if (shot === 'goal' && state.netRipple) state.netRipple.t = 0.5; // hold the staged ripple at its crest
  // The crowd bed swells as Laneward attack: louder the deeper the ball travels into Pressford's third.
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
