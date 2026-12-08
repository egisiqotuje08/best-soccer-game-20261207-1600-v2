// Broadcast scorebug for LANEWARD: score, clock, xG race and possession in one stack.
// Hierarchy reads in under a second: big score first, clock above it, detail below.

import { DIFFICULTY, TEAM_AWAY, TEAM_HOME } from './config.js';
import { matchClockText } from './state.js';

function drawCrestMini(ctx, x, y, color, trim, initial) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + 16, y); ctx.lineTo(x + 16, y + 10);
  ctx.quadraticCurveTo(x + 16, y + 17, x + 8, y + 19);
  ctx.quadraticCurveTo(x, y + 17, x, y + 10);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = trim; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center';
  ctx.fillText(initial, x + 8, y + 12);
}
export function drawScoreboard(ctx, state) {
  ctx.fillStyle = '#04121c'; ctx.fillRect(390, 10, 500, 62);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.strokeRect(390, 10, 500, 62);
  ctx.textAlign = 'center'; ctx.fillStyle = TEAM_HOME.shirt; ctx.font = 'bold 30px Arial';
  ctx.fillText(`${TEAM_HOME.short} ${state.score.LAN}`, 500, 50);
  drawCrestMini(ctx, 418, 22, TEAM_HOME.shirt, TEAM_HOME.trim, 'L');
  drawCrestMini(ctx, 848, 22, TEAM_AWAY.shirt, TEAM_AWAY.trim, 'V');
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 26px Arial'; ctx.fillText('-', 640, 50);
  ctx.fillStyle = TEAM_AWAY.shirt; ctx.font = 'bold 30px Arial'; ctx.fillText(`${state.score.VES} ${TEAM_AWAY.short}`, 780, 50);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 24px Arial'; ctx.fillText(matchClockText(state), 640, 28);
  ctx.fillStyle = '#cfe8ff'; ctx.font = 'bold 12px Arial';
  ctx.fillText(state.phase === 'fulltime' ? 'FULL TIME' : state.phase === 'halftime' ? 'HALF TIME' : `${state.half === 1 ? '1ST' : '2ND'} HALF · ${DIFFICULTY[state.difficulty].name.toUpperCase()}`, 640, 66);
  // xG race: each side's expected goals as a bar under the big scoreboard, plus the last shot's xG.
  const xgL = state.stats.LAN.xg || 0, xgP = state.stats.VES.xg || 0, xgMax = Math.max(3, xgL, xgP);
  ctx.fillStyle = '#04121c'; ctx.fillRect(390, 74, 500, 30);
  ctx.strokeStyle = 'rgba(255,209,102,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(390, 74, 500, 30);
  ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center';
  ctx.fillStyle = TEAM_HOME.shirt; ctx.fillText(`xG ${xgL.toFixed(2)}`, 448, 94);
  ctx.fillStyle = TEAM_AWAY.shirt; ctx.fillText(`${xgP.toFixed(2)} xG`, 832, 94);
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(492, 84, 296, 7);
  ctx.fillStyle = TEAM_HOME.shirt; ctx.fillRect(492, 84, 296 * (xgL / (xgL + xgP || 1)), 7);
  ctx.fillStyle = TEAM_AWAY.shirt; ctx.fillRect(492 + 296 * (xgL / (xgL + xgP || 1)), 84, 296 * (xgP / (xgL + xgP || 1)), 7);
  if (state.lastXg) {
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 13px Arial';
    ctx.fillText(`SHOT xG ${state.lastXg.value.toFixed(2)}`, 640, 94);
  } else {
    ctx.fillStyle = '#9fd8ff'; ctx.font = 'bold 11px Arial';
    ctx.fillText(`SHOTS ${state.stats.LAN.shots} - ${state.stats.VES.shots}`, 640, 94);
  }
  // Possession strip: one slim line under the xG race — share, shape, weather, venue.
  const possTotal = state.stats.LAN.possession + state.stats.VES.possession || 1;
  const possPct = Math.round((state.stats.LAN.possession / possTotal) * 100);
  ctx.fillStyle = 'rgba(4,18,28,0.92)'; ctx.fillRect(390, 106, 500, 18);
  ctx.strokeStyle = 'rgba(255,209,102,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(390, 106, 500, 18);
  ctx.font = 'bold 11px Arial'; ctx.textAlign = 'left'; ctx.fillStyle = TEAM_HOME.shirt;
  ctx.fillText(`${TEAM_HOME.short} ${possPct}%`, 400, 119);
  ctx.textAlign = 'right'; ctx.fillStyle = TEAM_AWAY.shirt;
  ctx.fillText(`${100 - possPct}% ${TEAM_AWAY.short}`, 880, 119);
  ctx.textAlign = 'center'; ctx.fillStyle = '#cfe8ff'; ctx.font = '11px Arial';
  ctx.fillText(`${state.formation} · ${state.weather === 'rain' ? 'RAIN' : 'CLEAR'} · LANEWARD PARK`, 640, 119);
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(540, 121, 200, 2);
  ctx.fillStyle = TEAM_HOME.shirt; ctx.fillRect(540, 121, 200 * (possPct / 100), 2);
}
