// Match rules: goals, restarts, half-time, full-time — the match can end.
import { MATCH_SECONDS, PITCH, TEAM_AWAY, TEAM_HOME, clamp } from './config.js';
import { resetKickoff } from './state.js';
import { gainPossession } from './ball.js';
import { moveToward } from './players.js';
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
// Set pieces: every restart is classified by where the ball left play — throw-in on the
// sidelines, corner when a defender puts it behind, goal kick when an attacker does.
const otherTeam = (t) => (t === 'LAN' ? 'VES' : 'LAN');
export function classifyOut(state) {
  const { ball, lastTouch } = state;
  if (ball.y < PITCH.y || ball.y > PITCH.y + PITCH.height) {
    return {
      type: 'throw',
      team: otherTeam(lastTouch),
      x: clamp(ball.x, PITCH.x + 18, PITCH.x + PITCH.width - 18),
      y: ball.y < PITCH.y ? PITCH.y + 14 : PITCH.y + PITCH.height - 14,
    };
  }
  const atk = ball.x > PITCH.x + PITCH.width ? 'LAN' : 'VES';
  const def = otherTeam(atk);
  const gx = atk === 'LAN' ? PITCH.x + PITCH.width : PITCH.x;
  const dir = atk === 'LAN' ? -1 : 1;
  if (lastTouch === atk) return { type: 'goalkick', team: def, x: gx + dir * 58, y: 366 };
  return { type: 'corner', team: atk, x: gx + dir * 10, y: ball.y < 366 ? PITCH.y + 10 : PITCH.y + PITCH.height - 10 };
}
export function awardSetPiece(state, sp) {
  const spoken = sp.team === 'LAN' ? 'Laneward' : 'Vesper';
  const eligible = state.players.filter((p) => p.team === sp.team && (sp.type === 'goalkick' ? p.role === 'GK' : p.role !== 'GK'));
  const taker = sp.type === 'goalkick'
    ? state.players.find((p) => p.team === sp.team && p.role === 'GK')
    : eligible.sort((a, b) => Math.hypot(a.x - sp.x, a.y - sp.y) - Math.hypot(b.x - sp.x, b.y - sp.y))[0];
  taker.x = sp.x; taker.y = sp.y;
  Object.assign(state.ball, { x: sp.x, y: sp.y, vx: 0, vy: 0, z: 0, vz: 0, shotBy: null, passTargetId: null, trail: [] });
  gainPossession(state, taker);
  state.setPiece = { type: sp.type, team: sp.team, x: sp.x, y: sp.y, timer: sp.type === 'corner' ? 1.1 : 0.7, takerId: taker.id };
  if (sp.type === 'corner') state.stats[sp.team].corners = (state.stats[sp.team].corners || 0) + 1;
  let bn, cm;
  if (sp.type === 'corner') { bn = { text: 'CORNER', sub: 'load the box', timer: 1.1 }; cm = `Corner to ${spoken} — the box fills up.`; }
  else if (sp.type === 'throw') { bn = { text: 'THROW-IN', sub: `${spoken} ball`, timer: 0.8 }; cm = `Throw-in to ${spoken}.`; }
  else { bn = { text: 'GOAL KICK', sub: `${spoken} restart`, timer: 0.8 }; cm = `Goal kick — ${spoken} rebuild from the back.`; }
  state.banner = bn;
  state.commentary = cm;
}
// While a set piece is set, opponents retreat 9.15 m; the AI then delivers its corner
// into the box, throws to a midfielder, or plays out from the goal kick.
export function stepSetPiece(state, dt) {
  if (!state.setPiece) return;
  const sp = state.setPiece, ball = state.ball;
  sp.timer -= dt;
  for (const p of state.players) if (p.team !== sp.team && p.role !== 'GK' && Math.hypot(p.x - sp.x, p.y - sp.y) < 95) moveToward(p, p.x + (p.x - sp.x) * 2, p.y + (p.y - sp.y) * 2, dt, false);
  if (ball.ownerId !== sp.takerId) { state.setPiece = null; return; }
  if (sp.timer > 0) return;
  if (sp.team === 'LAN') { state.setPiece = null; return; }
  const taker = state.players.find((p) => p.id === sp.takerId);
  const nearest = (ps, x, y) => ps.reduce((a, p) => (!a || Math.hypot(p.x - x, p.y - y) < Math.hypot(a.x - x, a.y - y) ? p : a), null);
  let spot, receiver;
  if (sp.type === 'corner') {
    const gx = sp.team === 'LAN' ? PITCH.x + PITCH.width : PITCH.x;
    spot = { x: gx + (sp.team === 'LAN' ? -104 : 104), y: 366 };
    receiver = nearest(state.players.filter((p) => p.team === sp.team && p.role === 'FW'), spot.x, spot.y);
  } else {
    receiver = nearest(state.players.filter((p) => p.team === sp.team && p.id !== sp.takerId && p.role === 'MF'), ball.x, ball.y);
    spot = { x: receiver.x, y: receiver.y };
  }
  const dx = spot.x - ball.x, dy = spot.y - ball.y, d = Math.hypot(dx, dy) || 1, speed = 430;
  ball.vx = dx / d * speed; ball.vy = dy / d * speed; ball.vz = sp.type === 'corner' ? 300 : 60; ball.z = 2;
  ball.ownerId = null; ball.passTargetId = receiver.id; ball.shotBy = null;
  taker.hasBall = false; state.lastTouch = sp.team; state.setPiece = null;
  state.commentary = sp.type === 'corner' ? 'The corner swings in — bodies everywhere in the box!' : state.commentary;
}
// A press that oversteps it concedes a free kick where the foul happened.
export function awardFreeKick(state, team, x, y, offender) {
  const spoken = team === 'LAN' ? 'Laneward' : 'Vesper';
  state.stats[offender.team].fouls = (state.stats[offender.team].fouls || 0) + 1;
  const rx = clamp(x, PITCH.x + 24, PITCH.x + PITCH.width - 24);
  const ry = clamp(y, PITCH.y + 24, PITCH.y + PITCH.height - 24);
  const taker = state.players.filter((p) => p.team === team && p.role !== 'GK')
    .sort((a, b) => Math.hypot(a.x - rx, a.y - ry) - Math.hypot(b.x - rx, b.y - ry))[0];
  taker.x = rx; taker.y = ry;
  Object.assign(state.ball, { x: rx, y: ry, vx: 0, vy: 0, z: 0, vz: 0, shotBy: null, passTargetId: null, trail: [] });
  gainPossession(state, taker);
  state.setPiece = { type: 'freekick', team, x: rx, y: ry, timer: 0.9, takerId: taker.id };
  state.banner = { text: 'FREE KICK', sub: `${spoken} ball — #${offender.number} penalised`, timer: 1.0 };
  state.commentary = `Free kick to ${spoken} — the press oversteps it.`;
}

// Cards: a second yellow sends a player off and his team finishes with ten.
export function awardCard(state, offender) {
  const spoken = offender.team === 'LAN' ? 'Laneward' : 'Vesper';
  offender.yellows = (offender.yellows || 0) + 1;
  state.stats[offender.team].cards = (state.stats[offender.team].cards || 0) + 1;
  if (offender.yellows >= 2) {
    offender.sentOff = true; offender.hasBall = false;
    state.banner = { text: 'RED CARD', sub: `#${offender.number} sent off — ${spoken} down to ten`, timer: 1.4 };
    state.commentary = `Red card! #${offender.number} walks — ${spoken} finish with ten.`;
    if (state.ball.ownerId === offender.id) {
      const opps = state.players.filter((p) => p.team !== offender.team && !p.sentOff);
      const nearest = opps.sort((a, b) => (a.x - offender.x) ** 2 + (a.y - offender.y) ** 2 - ((b.x - offender.x) ** 2 + (b.y - offender.y) ** 2))[0];
      if (nearest) gainPossession(state, nearest);
    }
    return 'red';
  }
  state.banner = { text: 'YELLOW CARD', sub: `#${offender.number} booked`, timer: 1.0 };
  state.commentary = `Yellow card for #${offender.number} — the referee keeps his book open.`;
  return 'yellow';
}

// Substitutions: fresh legs replace the most tired outfield player, once per half per side.
export function makeSubstitution(state, team) {
  const spoken = team === 'LAN' ? 'Laneward' : 'Vesper';
  const candidates = state.players.filter((p) => p.team === team && p.role !== 'GK' && !p.sentOff && p.stamina < 45);
  if (!candidates.length) return null;
  const p = candidates.sort((a, b) => a.stamina - b.stamina)[0];
  p.stamina = 100; p.subbed = true;
  state.stats[team].subs = (state.stats[team].subs || 0) + 1;
  state.commentary = `Substitution for ${spoken}: #${p.number} makes way, fresh legs enter the cup night.`;
  return p;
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
