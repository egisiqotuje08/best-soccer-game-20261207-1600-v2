// Scoreboard: one slim broadcast scorebug — score, clock and the live numbers in two rows.
export const SCOREBOARD_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { CUP_ROUNDS, DIFFICULTY, TEAM_AWAY, TEAM_HOME } from './config.js';
import { matchClockText } from './state.js';

export function possessionPct(state) {
  const total = state.stats.LAN.possession + state.stats.PRE.possession || 1;
  return Math.round((state.stats.LAN.possession / total) * 100);
}
export function featureStripText(state) {
  const xgL = (state.stats.LAN.xg || 0).toFixed(2);
  const xgP = (state.stats.PRE.xg || 0).toFixed(2);
  const corners = `${state.stats.LAN.corners || 0}–${state.stats.PRE.corners || 0}`;
  return `OFFSIDE LINE LIVE · REF · xG ${xgL}–${xgP} · ${state.formation} · CORNERS ${corners}`;
}
// Two rows only: names, score and clock big on top; xG, possession and set-piece counts below.
// The bar floats over the far stand so the pitch keeps the frame.
export function drawScoreboard(ctx, state) {
  const x = 262, y = 8, w = 756, h = 80;
  ctx.fillStyle = 'rgba(4,16,26,0.94)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(x, y + h - 4, w, 4);
  ctx.fillStyle = TEAM_HOME.shirt; ctx.fillRect(x, y, 7, h);
  ctx.fillStyle = TEAM_AWAY.shirt; ctx.fillRect(x + w - 7, y, 7, h);
  // Row 1: live pill, cup tie, clock, half.
  ctx.fillStyle = '#ff5d47'; ctx.beginPath(); ctx.arc(x + 24, y + 15, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'left';
  ctx.fillText(`LIVE · LANEWARD CUP ${CUP_ROUNDS[state.cupRound || 0].name.toUpperCase()}`, x + 36, y + 20);
  ctx.textAlign = 'right'; ctx.fillStyle = '#9fd8ff';
  ctx.fillText(state.phase === 'fulltime' ? 'FULL TIME' : state.phase === 'halftime' ? 'HALF TIME' : `${state.half === 1 ? '1ST' : '2ND'} HALF · ${DIFFICULTY[state.difficulty].name.toUpperCase()}${state.weather === 'rain' ? ' · RAIN' : ''}`, x + w - 18, y + 20);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166'; ctx.font = 'bold 20px Arial';
  ctx.fillText(matchClockText(state), 640, y + 22);
  // Row 2: the score line.
  ctx.font = 'bold 25px Arial'; ctx.fillStyle = TEAM_HOME.shirt;
  ctx.fillText('LANEWARD FC', x + 150, y + 50);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 32px Arial';
  ctx.fillText(`${state.score.LAN} – ${state.score.PRE}`, 640, y + 52);
  ctx.font = 'bold 25px Arial'; ctx.fillStyle = TEAM_AWAY.shirt;
  ctx.fillText((state.oppName || TEAM_AWAY.name).toUpperCase(), x + w - 150, y + 50);
  // Row 3: one stats line, all at readable size.
  const possPct = possessionPct(state);
  const xgL = state.stats.LAN.xg || 0, xgP = state.stats.PRE.xg || 0;
  ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center'; ctx.fillStyle = '#cfe8ff';
  const stats = state.lastXg
    ? `xG ${xgL.toFixed(2)}–${xgP.toFixed(2)} · SHOT xG ${state.lastXg.value.toFixed(2)} · POSS ${possPct}% · CORNERS ${state.stats.LAN.corners || 0}–${state.stats.PRE.corners || 0} · FOULS ${state.stats.LAN.fouls || 0}–${state.stats.PRE.fouls || 0}`
    : `xG ${xgL.toFixed(2)}–${xgP.toFixed(2)} · SHOTS ${state.stats.LAN.shots}–${state.stats.PRE.shots} · POSS ${possPct}% · CORNERS ${state.stats.LAN.corners || 0}–${state.stats.PRE.corners || 0} · FOULS ${state.stats.LAN.fouls || 0}–${state.stats.PRE.fouls || 0}`;
  ctx.fillText(stats, 640, y + h - 11);
  // Possession split as a hairline under the stats, home teal against away coral.
  const barY = y + h - 4;
  ctx.fillStyle = TEAM_HOME.shirt; ctx.fillRect(x + 7, barY, (w - 14) * (possPct / 100), 4);
  ctx.fillStyle = TEAM_AWAY.shirt; ctx.fillRect(x + 7 + (w - 14) * (possPct / 100), barY, (w - 14) * (1 - possPct / 100), 4);
}
export function drawFeatureStrip(ctx, state) {
  return; // the scorebug carries the live numbers; a second bar would only crowd the pitch
}
