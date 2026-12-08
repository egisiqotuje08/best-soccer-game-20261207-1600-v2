// Match state: teams, ball, clock, score, combo ribbon and statistics.
import { FORMATION_AWAY, FORMATION_HOME, MATCH_SECONDS, TEAM_AWAY, TEAM_HOME, pitchPoint } from './config.js';

export function createPlayer(team, spec, index) {
  const home = pitchPoint(spec.x, spec.y);
  return { id: `${team.key}-${spec.number}`, team: team.key, role: spec.role, number: spec.number, index,
    x: home.x, y: home.y, homeX: home.x, homeY: home.y, vx: 0, vy: 0, facing: team.key === 'LAN' ? 0 : Math.PI,
    stamina: 100, speed: spec.role === 'GK' ? 150 : 205, hasBall: false, pressTarget: null, celebrate: 0 };
}
export function createMatchState(difficulty = 2) {
  const players = [
    ...FORMATION_HOME.map((s, i) => createPlayer(TEAM_HOME, s, i)),
    ...FORMATION_AWAY.map((s, i) => createPlayer(TEAM_AWAY, s, i)),
  ];
  return { phase: 'menu', paused: false, difficulty, elapsed: 0, half: 1, phaseTimer: 0,
    score: { LAN: 0, PRE: 0 }, players, activeId: 'LAN-8', lastTouch: 'LAN',
    ball: { x: 640, y: 366, vx: 0, vy: 0, z: 0, vz: 0, ownerId: null, trail: [] },
    combo: { count: 0, timer: 0, ribbon: [] }, charge: 0, charging: false,
    stats: { LAN: { shots: 0, passes: 0, completed: 0, possession: 0, xg: 0 }, PRE: { shots: 0, passes: 0, completed: 0, possession: 0, xg: 0 } },
    banner: null, crowdEnergy: 0.25, seed: 1, message: 'Press ENTER or click to kick off',
    commentary: 'Welcome to Laneward Park — Laneward FC host Pressford United under the lights.',
    scorers: [], headline: null };
}
export function resetKickoff(state, teamKey) {
  for (const p of state.players) { p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0; p.hasBall = false; p.celebrate = 0; }
  const taker = state.players.find((p) => p.team === teamKey && p.role === 'MF') || state.players[3];
  const c = pitchPoint(0.5, 0.5);
  taker.x = c.x - (teamKey === 'LAN' ? 18 : -18); taker.y = c.y;
  state.ball = { x: c.x, y: c.y, vx: 0, vy: 0, z: 0, vz: 0, ownerId: taker.id, trail: [] };
  taker.hasBall = true; state.lastTouch = teamKey; state.activeId = 'LAN-8';
  state.combo = { count: 0, timer: 0, ribbon: [] }; state.charge = 0; state.charging = false;
  state.phase = 'play'; state.phaseTimer = 0;
  return state;
}
export function matchClockText(state) {
  const shown = Math.min(90 * 60, Math.floor((state.elapsed / MATCH_SECONDS) * 90 * 60));
  return `${String(Math.floor(shown / 60)).padStart(2, '0')}:${String(shown % 60).padStart(2, '0')}`;
}
export function findPlayer(state, id) { return state.players.find((p) => p.id === id) || null; }
export function ballOwner(state) { return findPlayer(state, state.ball.ownerId); }
export function teammatesOf(state, player) { return state.players.filter((p) => p.team === player.team && p.id !== player.id); }
export function opponentsOf(state, player) { return state.players.filter((p) => p.team !== player.team); }
