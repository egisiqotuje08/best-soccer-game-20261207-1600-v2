// Match rules: goals, restarts, half-time, full-time — the match can end.
import { MATCH_SECONDS, PITCH, clamp } from './config.js';
import { resetKickoff } from './state.js';
import { gainPossession } from './ball.js';
import { crowdReact, triggerNetRipple } from './effects.js';

export function checkGoal(state) {
  const b = state.ball, mouthTop = 366 - PITCH.goalMouth / 2, mouthBottom = 366 + PITCH.goalMouth / 2;
  if (b.y < mouthTop || b.y > mouthBottom || b.z > 58) return null;
  if (b.x <= PITCH.x - 4) return 'PRE';
  if (b.x >= PITCH.x + PITCH.width + 4) return 'LAN';
  return null;
}
export function awardGoal(state, teamKey) {
  state.score[teamKey] += 1;
  state.phase = 'goal'; state.phaseTimer = 2.4;
  const scorer = state.players.find((p) => p.id === state.ball.shotBy) || state.players.find((p) => p.team === teamKey && p.role === 'FW');
  if (scorer) scorer.celebrate = 2.4;
  const minute = Math.max(1, Math.round((state.elapsed / MATCH_SECONDS) * 90));
  state.scorers = [...(state.scorers || []), { team: teamKey, number: scorer ? scorer.number : 9, minute }];
  state.commentary = `GOAL! #${scorer ? scorer.number : 9} scores for ${teamKey === 'LAN' ? 'Laneward' : 'Pressford'} — the crowd is on its feet!`;
  state.banner = { text: 'GOAL!', sub: `${teamKey === 'LAN' ? 'Laneward FC' : 'Pressford United'} ${state.score.LAN} - ${state.score.PRE}`, timer: 2.4 };
  crowdReact(state, teamKey === 'LAN' ? 1 : 0.55);
  triggerNetRipple(state, teamKey, state.ball.y); // the mesh snaps taut where the ball struck it
  state.kickoffTeam = teamKey === 'LAN' ? 'PRE' : 'LAN';
  return scorer;
}
export function restartAfterOut(state) {
  const b = state.ball;
  const other = state.lastTouch === 'LAN' ? 'PRE' : 'LAN';
  const rx = clamp(b.x, PITCH.x + 24, PITCH.x + PITCH.width - 24);
  const ry = clamp(b.y, PITCH.y + 24, PITCH.y + PITCH.height - 24);
  const taker = state.players.filter((p) => p.team === other && p.role !== 'GK')
    .sort((a, c) => Math.hypot(a.x - rx, a.y - ry) - Math.hypot(c.x - rx, c.y - ry))[0];
  taker.x = rx; taker.y = ry;
  b.x = rx; b.y = ry; b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0; b.shotBy = null; b.passTargetId = null;
  gainPossession(state, taker);
  state.banner = { text: 'RESTART', sub: `${other === 'LAN' ? 'Laneward' : 'Pressford'} ball`, timer: 0.8 };
}
export function advanceMatchClock(state, dt) {
  state.elapsed += dt;
  const ownerTeam = state.ball.ownerId ? state.players.find((p) => p.id === state.ball.ownerId)?.team : null;
  if (ownerTeam) state.stats[ownerTeam].possession += dt;
  if (state.half === 1 && state.elapsed >= MATCH_SECONDS / 2) {
    state.half = 2; state.phase = 'halftime'; state.phaseTimer = 2.6;
    state.banner = { text: 'HALF TIME', sub: `Laneward ${state.score.LAN} - ${state.score.PRE} Pressford — second half next`, timer: 2.6 };
    for (const p of state.players) p.stamina = Math.min(100, p.stamina + 35);
    return 'halftime';
  }
  if (state.elapsed >= MATCH_SECONDS) { endMatch(state); return 'fulltime'; }
  return null;
}
export function endMatch(state) {
  state.phase = 'fulltime'; state.phaseTimer = 0;
  const winner = state.score.LAN === state.score.PRE ? 'Draw' : state.score.LAN > state.score.PRE ? 'Laneward FC win' : 'Pressford United win';
  state.banner = { text: 'FULL TIME', sub: winner, timer: 999 };
  crowdReact(state, state.score.LAN >= state.score.PRE ? 1 : 0.4);
}
// Offside restart: the defending side takes a free kick from the line where the flag went up.
export function freeKickRestart(state) {
  const call = state.offsideCall;
  const defending = call && call.team === 'LAN' ? 'PRE' : 'LAN';
  const rx = clamp(call ? call.x : 640, PITCH.x + 30, PITCH.x + PITCH.width - 30);
  const ry = clamp(state.ball.y, PITCH.y + 30, PITCH.y + PITCH.height - 30);
  const taker = state.players.filter((p) => p.team === defending && p.role !== 'GK')
    .sort((a, c) => Math.hypot(a.x - rx, a.y - ry) - Math.hypot(c.x - rx, c.y - ry))[0];
  taker.x = rx; taker.y = ry;
  state.ball.x = rx; state.ball.y = ry; state.ball.z = 0; state.ball.shotBy = null;
  gainPossession(state, taker);
  state.offsideCall = null;
  state.phase = 'play'; state.phaseTimer = 0;
  state.banner = { text: 'FREE KICK', sub: `${defending === 'LAN' ? 'Laneward' : 'Pressford'} restart from the offside line`, timer: 0.9 };
}
export function resumeAfterBreak(state) {
  if (state.phase === 'goal') resetKickoff(state, state.kickoffTeam || 'LAN');
  else if (state.phase === 'halftime') resetKickoff(state, 'PRE');
  else if (state.phase === 'offside') freeKickRestart(state);
}
