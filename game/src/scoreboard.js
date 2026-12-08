// Angled two-tier broadcast scorebug with one restrained live-stat line.
export const SCOREBOARD_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { CUP_ROUNDS, DIFFICULTY, TEAM_AWAY, TEAM_HOME } from './config.js';
import { matchClockText } from './state.js';

const NAVY = 'rgba(5,19,31,.96)';
const AMBER = '#f4bd55';

export function possessionPct(state) {
  const total = state.stats.LAN.possession + state.stats.PRE.possession || 1;
  return Math.round(state.stats.LAN.possession / total * 100);
}
export function featureStripText(state) {
  const l = (state.stats.LAN.xg || 0).toFixed(2);
  const p = (state.stats.PRE.xg || 0).toFixed(2);
  return `xG ${l}–${p} · POSSESSION ${possessionPct(state)}–${100 - possessionPct(state)} · CORNERS ${state.stats.LAN.corners || 0}–${state.stats.PRE.corners || 0} · FOULS ${state.stats.LAN.fouls || 0}–${state.stats.PRE.fouls || 0}`;
}
function cutPanel(ctx, x, y, w, h, cut = 12) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + h / 2);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h / 2);
  ctx.closePath();
}
function roundName(state) {
  const round = CUP_ROUNDS[state.cupRound || 0];
  return round ? round.name.toUpperCase() : 'CUP TIE';
}
export function drawScoreboard(ctx, state) {
  const x = 326, y = 10, w = 628, topH = 52, statH = 23;
  ctx.save();

  ctx.shadowColor = 'rgba(0,0,0,.42)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = NAVY;
  cutPanel(ctx, x, y, w, topH, 15); ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.strokeStyle = 'rgba(244,189,85,.7)';
  ctx.lineWidth = 1.4;
  cutPanel(ctx, x, y, w, topH, 15); ctx.stroke();

  ctx.fillStyle = TEAM_HOME.shirt;
  ctx.beginPath();
  ctx.moveTo(x + 15, y); ctx.lineTo(x + 173, y); ctx.lineTo(x + 185, y + topH);
  ctx.lineTo(x + 15, y + topH); ctx.lineTo(x, y + topH / 2); ctx.closePath(); ctx.fill();

  ctx.fillStyle = TEAM_AWAY.shirt;
  ctx.beginPath();
  ctx.moveTo(x + w - 173, y); ctx.lineTo(x + w - 15, y); ctx.lineTo(x + w, y + topH / 2);
  ctx.lineTo(x + w - 15, y + topH); ctx.lineTo(x + w - 185, y + topH); ctx.closePath(); ctx.fill();

  ctx.fillStyle = '#071522';
  cutPanel(ctx, x + 181, y, 266, topH, 9); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 1;
  cutPanel(ctx, x + 181, y, 266, topH, 9); ctx.stroke();

  ctx.font = 'bold 12px "Arial Narrow",Arial,sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#06242a';
  ctx.fillText('LANEWARD', x + 100, y + 20);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 29px "Arial Narrow",Arial,sans-serif';
  ctx.fillText(String(state.score.LAN), x + 100, y + 44);

  ctx.font = 'bold 12px "Arial Narrow",Arial,sans-serif';
  ctx.fillStyle = '#39130d';
  ctx.fillText((state.oppShort || 'PRE').toUpperCase(), x + w - 100, y + 20);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 29px "Arial Narrow",Arial,sans-serif';
  ctx.fillText(String(state.score.PRE), x + w - 100, y + 44);

  ctx.fillStyle = '#b8d3df';
  ctx.font = 'bold 9px "Arial Narrow",Arial,sans-serif';
  const difficulty = DIFFICULTY[state.difficulty];
  ctx.fillText(`${roundName(state)} · ${difficulty ? difficulty.name.toUpperCase() : ''}${state.weather === 'rain' ? ' · RAIN' : ''}`, x + w / 2, y + 13);

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px "Arial Narrow",Arial,sans-serif';
  ctx.fillText(matchClockText(state), x + w / 2, y + 36);
  ctx.fillStyle = AMBER;
  ctx.font = 'bold 10px "Arial Narrow",Arial,sans-serif';
  const phase = state.phase === 'fulltime' ? 'FULL TIME' :
    state.phase === 'halftime' ? 'HALF TIME' :
    `${state.half === 1 ? '1ST' : '2ND'} HALF`;
  ctx.fillText(phase, x + w / 2, y + 49);

  ctx.fillStyle = NAVY;
  cutPanel(ctx, x + 44, y + topH + 2, w - 88, statH, 8); ctx.fill();
  ctx.fillStyle = AMBER;
  ctx.fillRect(x + 60, y + topH + 2, w - 120, 2);

  ctx.fillStyle = '#dcebf2';
  ctx.font = 'bold 11px "Arial Narrow",Arial,sans-serif';
  ctx.fillText(featureStripText(state), x + w / 2, y + topH + 18);

  ctx.fillStyle = '#ff5f49';
  ctx.beginPath(); ctx.arc(x + 22, y + 11, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 9px "Arial Narrow",Arial,sans-serif';
  ctx.textAlign = 'left'; ctx.fillText('LIVE', x + 30, y + 14);

  ctx.restore();
}
export function drawFeatureStrip(ctx, state) {
  return;
}