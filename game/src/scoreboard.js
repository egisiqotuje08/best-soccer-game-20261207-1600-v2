// Scoreboard: one broadcast scorebug carrying score, clock, possession, xG race, corners and fouls.
export const SCOREBOARD_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { DIFFICULTY, TEAM_AWAY, TEAM_HOME } from './config.js';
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
// One scorebug only: big full team names and score, clock in the middle, one slim stats strip below.
export function drawScoreboard(ctx, state) {
  const x = 230, y = 8, w = 820, h = 84;
  ctx.fillStyle = '#04121c'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#ff5d47'; ctx.beginPath(); ctx.arc(x + 18, y + 20, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9fd8ff'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'left';
  ctx.fillText('LIVE · LANEWARD CUP NIGHT', x + 30, y + 24);
  ctx.textAlign = 'right';
  ctx.fillText(state.phase === 'fulltime' ? 'FULL TIME' : state.phase === 'halftime' ? 'HALF TIME' : `${state.half === 1 ? '1ST' : '2ND'} HALF · ${DIFFICULTY[state.difficulty].name.toUpperCase()}`, x + w - 14, y + 24);
  ctx.textAlign = 'center';
  ctx.fillStyle = TEAM_HOME.shirt; ctx.font = 'bold 27px Arial';
  ctx.fillText('LANEWARD FC', x + 150, y + 58);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 38px Arial';
  ctx.fillText(`${state.score.LAN} - ${state.score.PRE}`, 640, y + 60);
  ctx.fillStyle = TEAM_AWAY.shirt; ctx.font = 'bold 27px Arial';
  ctx.fillText('PRESSFORD UNITED', x + w - 150, y + 58);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 21px Arial';
  ctx.fillText(matchClockText(state), 640, y + 26);
  // Slim strip: possession bar, xG race, corners/fouls, formation and weather in one row.
  const possPct = possessionPct(state);
  const xgL = state.stats.LAN.xg || 0, xgP = state.stats.PRE.xg || 0;
  const stripY = y + h - 16;
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x + 14, stripY, 150, 7);
  ctx.fillStyle = TEAM_HOME.shirt; ctx.fillRect(x + 14, stripY, 150 * (possPct / 100), 7);
  ctx.fillStyle = TEAM_AWAY.shirt; ctx.fillRect(x + 14 + 150 * (possPct / 100), stripY, 150 * (1 - possPct / 100), 7);
  ctx.fillStyle = '#cfe8ff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'left';
  ctx.fillText(`POSS ${possPct}%`, x + 172, stripY + 7);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 13px Arial';
  ctx.fillText(state.lastXg ? `xG ${xgL.toFixed(2)}–${xgP.toFixed(2)} · SHOT xG ${state.lastXg.value.toFixed(2)}` : `xG ${xgL.toFixed(2)}–${xgP.toFixed(2)} · SHOTS ${state.stats.LAN.shots}–${state.stats.PRE.shots}`, 640, stripY + 7);
  ctx.fillStyle = '#cfe8ff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'right';
  ctx.fillText(`CORNERS ${state.stats.LAN.corners || 0}–${state.stats.PRE.corners || 0} · FOULS ${state.stats.LAN.fouls || 0}–${state.stats.PRE.fouls || 0} · ${state.formation} · ${state.weather === 'rain' ? 'RAIN' : 'CLEAR'}`, x + w - 14, stripY + 7);
}
// Slim feature strip under the scorebug so the cover names the live systems at a glance.
export function drawFeatureStrip(ctx, state) {
  if (state.phase === 'menu' || state.phase === 'fulltime') return;
  ctx.fillStyle = 'rgba(4,18,28,0.92)'; ctx.fillRect(340, 96, 600, 22);
  ctx.strokeStyle = 'rgba(255,209,102,0.75)'; ctx.lineWidth = 1.5; ctx.strokeRect(340, 96, 600, 22);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center';
  ctx.fillText(featureStripText(state), 640, 112);
}
