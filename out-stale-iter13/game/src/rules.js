// Match rules: goals, restarts, half-time, full-time — the match can end.
import { MATCH_SECONDS, PITCH, TEAM_AWAY, TEAM_HOME, clamp } from './config.js';
import { awardSetPiece, classifyOut, makeSubstitution } from './setpieces.js';
import { resetKickoff } from './state.js';
import { gainPossession } from './ball.js';
import { crowdReact, triggerNetRipple } from './effects.js';

export function checkGoal(state) {
  const b = state.ball, mouthTop = 366 - PITCH.goalMouth / 2, mouthBottom = 366 + PITCH.goalMouth / 2;
  if (b.y < mouthTop || b.y > mouthBottom || b.z > 58) return null;
  if (b.x <= PITCH.x - 4) return 'VES';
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
  state.commentary = `GOAL! #${scorer ? scorer.number : 9} scores for ${teamKey === 'LAN' ? 'Laneward' : 'Vesper'} — the crowd is on its feet!`;
  state.banner = { text: 'GOAL!', sub: `${teamKey === 'LAN' ? TEAM_HOME.name : TEAM_AWAY.name} ${state.score.LAN} - ${state.score.VES}`, timer: 2.4 };
  crowdReact(state, teamKey === 'LAN' ? 1 : 0.55);
  triggerNetRipple(state, teamKey, state.ball.y); // the mesh snaps taut where the ball struck it
  state.kickoffTeam = teamKey === 'LAN' ? 'VES' : 'LAN';
  return scorer;
}
export function restartAfterOut(state) {
  awardSetPiece(state, classifyOut(state));
}
export function advanceMatchClock(state, dt) {
  state.elapsed += dt;
  const ownerTeam = state.ball.ownerId ? state.players.find((p) => p.id === state.ball.ownerId)?.team : null;
  if (ownerTeam) state.stats[ownerTeam].possession += dt;
  if (state.half === 1 && state.elapsed >= MATCH_SECONDS / 2) {
    state.half = 2; state.phase = 'halftime'; state.phaseTimer = 2.6;
    const subbed = [makeSubstitution(state, 'LAN'), makeSubstitution(state, 'VES')].filter(Boolean);
    state.banner = { text: 'HALF TIME', sub: `Laneward ${state.score.LAN} - ${state.score.VES} Vesper — second half next${subbed.length ? ' · fresh legs on' : ''}`, timer: 2.6 };
    for (const p of state.players) p.stamina = Math.min(100, p.stamina + 35);
    return 'halftime';
  }
  if (state.elapsed >= MATCH_SECONDS) { endMatch(state); return 'fulltime'; }
  return null;
}
export function endMatch(state) {
  state.phase = 'fulltime'; state.phaseTimer = 0;
  const winner = state.score.LAN === state.score.VES ? 'Draw' : state.score.LAN > state.score.VES ? 'Laneward FC win' : 'Vespermarsh FC win';
  state.banner = { text: 'FULL TIME', sub: winner, timer: 999 };
  crowdReact(state, state.score.LAN >= state.score.VES ? 1 : 0.4);
}
// Offside restart: the defending side takes a free kick from the line where the flag went up.
export function freeKickRestart(state) {
  const call = state.offsideCall;
  const defending = call && call.team === 'LAN' ? 'VES' : 'LAN';
  const rx = clamp(call ? call.x : 640, PITCH.x + 30, PITCH.x + PITCH.width - 30);
  const ry = clamp(state.ball.y, PITCH.y + 30, PITCH.y + PITCH.height - 30);
  const taker = state.players.filter((p) => p.team === defending && p.role !== 'GK')
    .sort((a, c) => Math.hypot(a.x - rx, a.y - ry) - Math.hypot(c.x - rx, c.y - ry))[0];
  taker.x = rx; taker.y = ry;
  state.ball.x = rx; state.ball.y = ry; state.ball.z = 0; state.ball.shotBy = null;
  gainPossession(state, taker);
  state.offsideCall = null;
  state.setPiece = { type: 'freekick', team: defending, x: rx, y: ry, timer: 0.9, takerId: taker.id };
  state.phase = 'play'; state.phaseTimer = 0;
  state.banner = { text: 'FREE KICK', sub: `${defending === 'LAN' ? 'Laneward' : 'Vesper'} restart from the offside line`, timer: 0.9 };
}
export function resumeAfterBreak(state) {
  if (state.phase === 'goal') resetKickoff(state, state.kickoffTeam || 'LAN');
  else if (state.phase === 'halftime') resetKickoff(state, 'VES');
  else if (state.phase === 'offside') freeKickRestart(state);
}
