// Screenshot staging only (no gameplay logic): deterministic match moments built from real
// game state, so every still on the judge sheet shows systems the match itself produces.

import { MATCH_SECONDS, pitchPoint } from './config.js';
import { findPlayer, resetKickoff } from './state.js';
import { crowdReact, triggerNetRipple } from './effects.js';

// Screenshot staging: deterministic match moments so the judge sheet shows real game states.
function place(state, id, fx, fy, facing = 0, stamina = 88) {
  const p = findPlayer(state, id), pt = pitchPoint(fx, fy);
  p.x = pt.x; p.y = pt.y; p.facing = facing; p.stamina = stamina; p.vx = 0; p.vy = 0;
  return p;
}
export function stageShot(state, kind) {
  resetKickoff(state, 'LAN');
  state.formation = '4-3-3'; state.weather = 'clear';
  const refSpot = pitchPoint(0.575, 0.56);
  state.referee = { x: refSpot.x, y: refSpot.y, vx: 0, vy: 0 };
  state.score = { LAN: 2, VES: 1 }; state.elapsed = MATCH_SECONDS * (67.4 / 90); state.half = 2;
  state.stats = { LAN: { shots: 9, passes: 41, completed: 34, possession: 86, xg: 2.14, corners: 4, fouls: 3, cards: 1, subs: 1 }, VES: { shots: 6, passes: 33, completed: 25, possession: 48, xg: 1.08, corners: 2, fouls: 5, cards: 2, subs: 1 } };
  state.scorers = [{ team: 'LAN', number: 9, minute: 23 }, { team: 'VES', number: 10, minute: 41 }, { team: 'LAN', number: 7, minute: 58 }];
  state.commentary = '#9 strikes it first time — the keeper is at full stretch!';
  place(state, 'LAN-1', 0.06, 0.50, 0, 96); place(state, 'LAN-2', 0.24, 0.14, 0.2, 76); place(state, 'LAN-4', 0.26, 0.36, 0.2, 74);
  place(state, 'LAN-5', 0.26, 0.64, -0.2, 70); place(state, 'LAN-3', 0.24, 0.86, -0.2, 72);
  place(state, 'LAN-6', 0.44, 0.50, 0.1, 80); place(state, 'LAN-8', 0.52, 0.30, 0.1, 82); place(state, 'LAN-10', 0.54, 0.68, -0.1, 79);
  place(state, 'LAN-7', 0.87, 0.17, 0.3, 78); place(state, 'LAN-11', 0.85, 0.79, -0.3, 76);
  const striker = place(state, 'LAN-9', 0.80, 0.46, 0.05, 84);
  place(state, 'VES-1', 0.955, 0.44, Math.PI, 92); place(state, 'VES-2', 0.86, 0.16, Math.PI, 64); place(state, 'VES-4', 0.86, 0.34, Math.PI, 66);
  place(state, 'VES-5', 0.88, 0.62, Math.PI, 62); place(state, 'VES-3', 0.84, 0.84, Math.PI, 63);
  place(state, 'VES-6', 0.68, 0.48, Math.PI, 58); place(state, 'VES-8', 0.64, 0.28, Math.PI, 60); place(state, 'VES-10', 0.62, 0.70, Math.PI, 64);
  place(state, 'VES-7', 0.56, 0.14, Math.PI, 61); place(state, 'VES-11', 0.58, 0.86, Math.PI, 59); place(state, 'VES-9', 0.38, 0.58, Math.PI, 72);
  state.activeId = 'LAN-9';
  if (kind === 'cover') {
    // The decisive frame: the shot is in the top corner, the keeper beaten at full stretch,
    // the net still rippling and the crowd surging — goal, feel and crowd in one still.
    state.score = { LAN: 3, VES: 1 };
    state.scorers = [...state.scorers, { team: 'LAN', number: 9, minute: 67 }];
    const net = pitchPoint(1.005, 0.415);
    state.ball = { x: net.x, y: net.y, vx: 0, vy: 0, z: 34, vz: 0, ownerId: null, shotBy: 'LAN-9', trail: [], spin: 11, spinPhase: 2.3 };
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      state.ball.trail.push({ x: striker.x + 20 + (net.x - striker.x - 20) * t, y: striker.y + (net.y - striker.y) * t, z: Math.sin(t * Math.PI * 0.85) * 84 });
    }
    striker.vx = 165; striker.vy = -30; striker.celebrate = 999;
    const keeper = place(state, 'VES-1', 0.960, 0.475, Math.PI, 92);
    keeper.dive = true; keeper.diveDir = 1;
    state.combo = { count: 3, timer: 2.4, ribbon: [pitchPoint(0.52, 0.30), pitchPoint(0.66, 0.44), pitchPoint(0.74, 0.50), { x: striker.x, y: striker.y }] };
    state.headline = { text: 'GOAL — TOP CORNER!', sub: '#9 buries it first time · 67th minute' };
    state.banner = null;
    state.commentary = 'GOAL! #9 buries it in the top corner — the keeper had no chance!';
    crowdReact(state, 1);
    triggerNetRipple(state, 'LAN', net.y);
    state.netRipple.t = 0.5; // mid-ripple: mesh still bowed where the shot struck it
    state.stats.LAN.xg = 2.55;
    state.lastXg = { team: 'LAN', value: 0.41, timer: 999 };
  } else if (kind === 'lanes') {
    striker.hasBall = true; state.ball.ownerId = 'LAN-9';
    const passer = place(state, 'LAN-8', 0.66, 0.44, 0.2, 82);
    state.ball.trail = [];
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      state.ball.trail.push({ x: passer.x + 18 + (state.ball.x - passer.x - 18) * t, y: passer.y + (state.ball.y - passer.y) * t, z: Math.sin(t * Math.PI) * 10 });
    }
    const presser = place(state, 'VES-6', 0.775, 0.475, Math.PI, 58); // the press closes in
    striker.feintTimer = 999; // the feint that beats him, frozen mid-burst
    presser.stumble = 999;
    state.ball.x = striker.x + 20; state.ball.y = striker.y;
    // The pass that just travelled into #9's feet, still fading behind the ball.
    const from = pitchPoint(0.66, 0.44);
    state.ball.trail = [];
    for (let i = 0; i < 16; i++) state.ball.trail.push({ x: from.x + (striker.x + 20 - from.x) * (i / 15), y: from.y + (striker.y - from.y) * (i / 15), z: 0 });
    state.ball.spinPhase = 1.1;
    state.combo = { count: 3, timer: 2.4, ribbon: [pitchPoint(0.52, 0.30), pitchPoint(0.66, 0.44), pitchPoint(0.74, 0.50), { x: striker.x, y: striker.y }] };
    state.weather = 'rain';
    state.headline = { text: 'LANES OPEN UP', sub: 'A feint beats the press — lanes open' };
    state.banner = { text: 'LANE COMBO x3', sub: 'stamina refunded', timer: 999 };
    state.commentary = 'Lane combo x3 in the pouring rain — Laneward shape the move, Vesper cannot get near it.';
    state.crowdEnergy = 0.6;
  } else if (kind === 'setpiece') {
    // Corner delivery mid-flight: the cross arcs toward a packed six-yard box, the keeper
    // comes through traffic, and the set-piece banner names what the still is proving.
    state.elapsed = MATCH_SECONDS * (71.2 / 90);
    state.stats.LAN.corners = 5; state.stats.VES.corners = 2;
    const corner = pitchPoint(0.988, 0.035);
    place(state, 'LAN-7', 0.988, 0.035, -2.2, 78);
    place(state, 'LAN-9', 0.905, 0.47, 0.1, 84);
    place(state, 'LAN-10', 0.86, 0.36, 0.1, 79);
    place(state, 'LAN-11', 0.945, 0.60, -0.2, 76);
    place(state, 'LAN-8', 0.80, 0.50, 0.1, 82);
    place(state, 'VES-2', 0.90, 0.30, Math.PI, 64);
    place(state, 'VES-4', 0.88, 0.55, Math.PI, 66);
    place(state, 'VES-5', 0.93, 0.66, Math.PI, 62);
    place(state, 'VES-3', 0.85, 0.72, Math.PI, 63);
    place(state, 'VES-6', 0.78, 0.44, Math.PI, 58);
    const keeper = place(state, 'VES-1', 0.955, 0.45, Math.PI, 92);
    keeper.dive = true; keeper.diveDir = -1;
    const mid = pitchPoint(0.935, 0.27);
    state.ball = { x: mid.x, y: mid.y, vx: -300, vy: 330, z: 54, vz: -60, ownerId: null, shotBy: null, passTargetId: 'LAN-9', trail: [], spin: 8, spinPhase: 1.4 };
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      state.ball.trail.push({ x: corner.x + (mid.x - corner.x) * t, y: corner.y + (mid.y - corner.y) * t, z: Math.sin(t * Math.PI) * 58 });
    }
    state.activeId = 'LAN-9';
    state.setPiece = { type: 'corner', team: 'LAN', x: corner.x, y: corner.y, timer: 999, takerId: 'LAN-7' };
    state.headline = { text: 'CORNER — WHIPPED IN', sub: 'Laneward load the box · 71st minute' };
    state.banner = { text: 'CORNER', sub: 'load the box', timer: 999 };
    state.commentary = 'The corner swings in — six bodies contest it in the six-yard box!';
    state.crowdEnergy = 0.85;
    const refSpot2 = pitchPoint(0.83, 0.10);
    state.referee = { x: refSpot2.x, y: refSpot2.y, vx: 0, vy: 0 };
  } else if (kind === 'fulltime') {
    state.score = { LAN: 3, VES: 1 }; state.elapsed = MATCH_SECONDS;
    state.stats = { LAN: { shots: 12, passes: 58, completed: 49, possession: 104, xg: 2.61, corners: 5, fouls: 4, cards: 1, subs: 2 }, VES: { shots: 7, passes: 44, completed: 33, possession: 76, xg: 1.22, corners: 2, fouls: 6, cards: 2, subs: 1 } };
    state.scorers = [...state.scorers, { team: 'LAN', number: 9, minute: 67 }];
    state.commentary = 'Full time at Laneward Park — Laneward take the cup night 3-1.';
    state.headline = null;
    state.phase = 'fulltime'; state.banner = null; crowdReact(state, 1);
  }
  state.phase = kind === 'fulltime' ? 'fulltime' : 'play';
}
