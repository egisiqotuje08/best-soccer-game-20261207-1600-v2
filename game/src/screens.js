// Screens: cup setup menu and full-time board as broadcast studio panels over the stadium.
export const SCREENS_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { CUP_ROUNDS, FORMATIONS, FORMATION_NAMES, TEAM_AWAY, TEAM_HOME } from './config.js';

export function drawFormationBoard(ctx, x, y, w, h, slots, color, label) {
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#1d7a42'); grad.addColorStop(1, '#145c31');
  ctx.fillStyle = grad; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.4; ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, h * 0.20, h * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
  for (const [num, [fx, fy]] of Object.entries(slots)) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + fx * w, y + fy * h, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center'; ctx.fillText(num, x + fx * w, y + fy * h + 3.5);
  }
  ctx.fillStyle = '#e8f6ff'; ctx.font = 'bold 14px Arial'; ctx.fillText(label, x + w / 2, y + h + 19);
}
function awaySlots() {
  const slots = {};
  for (const [n, [fx, fy]] of Object.entries(FORMATIONS['4-5-1'].slots)) slots[n] = [1 - fx, fy];
  return slots;
}
function drawTrophy(ctx, cx, cy, s, lit) {
  ctx.fillStyle = lit ? '#ffd166' : 'rgba(159,216,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(cx - 11 * s, cy - 12 * s); ctx.lineTo(cx + 11 * s, cy - 12 * s);
  ctx.lineTo(cx + 8 * s, cy + 2 * s); ctx.lineTo(cx - 8 * s, cy + 2 * s); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = lit ? '#ffd166' : 'rgba(159,216,255,0.35)'; ctx.lineWidth = 2.4 * s;
  ctx.beginPath(); ctx.arc(cx - 13 * s, cy - 7 * s, 5 * s, Math.PI * 0.4, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx + 13 * s, cy - 7 * s, 5 * s, -Math.PI * 0.5, Math.PI * 0.6); ctx.stroke();
  ctx.fillRect(cx - 2.5 * s, cy + 2 * s, 5 * s, 6 * s);
  ctx.fillRect(cx - 7 * s, cy + 8 * s, 14 * s, 3.4 * s);
}
function panel(ctx, x, y, w, h) {
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, 'rgba(6,24,40,0.97)'); grad.addColorStop(1, 'rgba(4,14,24,0.97)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(x, y, w, 5);
  ctx.strokeStyle = 'rgba(18,201,184,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke();
}
export function drawMenu(ctx, state) {
  panel(ctx, 210, 100, 860, 548);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 66px Arial'; ctx.fillText('LANEWARD', 640, 184);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 21px Arial'; ctx.fillText('Shape the move. Beat the press. Own the lanes.', 640, 216);
  ctx.font = 'bold 28px Arial';
  ctx.fillStyle = TEAM_HOME.shirt; ctx.fillText('LANEWARD FC', 448, 254);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px Arial'; ctx.fillText('vs', 640, 254);
  ctx.fillStyle = TEAM_AWAY.shirt; ctx.font = 'bold 28px Arial'; ctx.fillText((state.oppName || TEAM_AWAY.name).toUpperCase(), 832, 254);
  ctx.fillStyle = '#e8f6ff'; ctx.font = '16px Arial';
  ctx.fillText('A full 90-minute cup night in 3 minutes: passing lanes, a rising shot, xG,', 640, 284);
  ctx.fillText('a live offside line, corner delivery, free kicks and a crowd that surges.', 640, 306);
  // Cup ladder: three knockout cards with the trophy waiting at the end of the road.
  CUP_ROUNDS.forEach((round, i) => {
    const cx = 288 + i * 196, current = (state.cupRound || 0) === i, done = (state.cupRound || 0) > i;
    ctx.fillStyle = current ? 'rgba(255,209,102,0.20)' : done ? 'rgba(15,181,168,0.18)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(cx, 318, 182, 58, 6); ctx.fill();
    ctx.strokeStyle = current ? '#ffd166' : done ? '#0fb5a8' : 'rgba(159,216,255,0.4)'; ctx.lineWidth = current ? 2.5 : 1.2;
    ctx.beginPath(); ctx.roundRect(cx, 318, 182, 58, 6); ctx.stroke();
    ctx.fillStyle = current ? '#ffd166' : done ? '#7CFC9B' : '#9fd8ff'; ctx.font = 'bold 14px Arial';
    ctx.fillText(`${done ? '✓ ' : ''}${round.name.toUpperCase()}`, cx + 91, 342);
    ctx.fillStyle = '#e8f6ff'; ctx.font = 'bold 13px Arial';
    ctx.fillText(`vs ${round.opp}`, cx + 91, 363);
    if (i < 2) { ctx.fillStyle = '#ffd166'; ctx.font = 'bold 18px Arial'; ctx.fillText('›', cx + 189, 352); }
  });
  drawTrophy(ctx, 992, 348, 1.15, (state.cupRound || 0) >= 2);
  ctx.fillStyle = '#7CFC9B'; ctx.font = 'bold 23px Arial'; ctx.fillText('Press ENTER or click to kick off', 640, 404);
  const cards = [[1, 'AMATEUR', 'gentle press'], [2, 'PRO', 'the real cup night'], [3, 'LEGEND', 'relentless press']];
  cards.forEach(([n, name, sub], i) => {
    const cx = 430 + i * 150, selected = state.difficulty === n;
    ctx.fillStyle = selected ? 'rgba(255,209,102,0.22)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.roundRect(cx, 416, 130, 56, 6); ctx.fill();
    ctx.strokeStyle = selected ? '#ffd166' : 'rgba(159,216,255,0.5)'; ctx.lineWidth = selected ? 3 : 1.5;
    ctx.beginPath(); ctx.roundRect(cx, 416, 130, 56, 6); ctx.stroke();
    ctx.fillStyle = selected ? '#ffd166' : '#9fd8ff'; ctx.font = 'bold 16px Arial';
    ctx.fillText(`${n} · ${name}`, cx + 65, 440);
    ctx.fillStyle = '#cfe8ff'; ctx.font = '12px Arial'; ctx.fillText(sub, cx + 65, 459);
  });
  FORMATION_NAMES.forEach((name, i) => {
    const cx = 368 + i * 140, selected = state.formation === name;
    ctx.fillStyle = selected ? 'rgba(15,181,168,0.28)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.roundRect(cx, 482, 128, 54, 6); ctx.fill();
    ctx.strokeStyle = selected ? '#0fb5a8' : 'rgba(159,216,255,0.5)'; ctx.lineWidth = selected ? 3 : 1.5;
    ctx.beginPath(); ctx.roundRect(cx, 482, 128, 54, 6); ctx.stroke();
    ctx.fillStyle = selected ? '#7CFC9B' : '#9fd8ff'; ctx.font = 'bold 17px Arial';
    ctx.fillText(name, cx + 64, 506);
    ctx.fillStyle = '#cfe8ff'; ctx.font = '12px Arial'; ctx.fillText(FORMATIONS[name].blurb, cx + 64, 524);
  });
  drawFormationBoard(ctx, 292, 544, 168, 62, FORMATIONS[state.formation].slots, TEAM_HOME.shirt, `LANEWARD ${state.formation}`);
  drawFormationBoard(ctx, 820, 544, 168, 62, awaySlots(), TEAM_AWAY.shirt, `${(state.oppShort || 'PRE')} 4-5-1`);
  ctx.fillStyle = '#9fd8ff'; ctx.font = '13px Arial'; ctx.fillText('F formation · T weather · win to advance', 640, 632);
}
export function drawFullTime(ctx, state) {
  panel(ctx, 250, 156, 780, 416);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 52px Arial'; ctx.fillText('FULL TIME', 640, 220);
  ctx.font = 'bold 30px Arial';
  ctx.fillStyle = TEAM_HOME.shirt; ctx.fillText('LANEWARD FC', 424, 268);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 38px Arial'; ctx.fillText(`${state.score.LAN} - ${state.score.PRE}`, 640, 270);
  ctx.fillStyle = TEAM_AWAY.shirt; ctx.font = 'bold 30px Arial'; ctx.fillText((state.oppName || TEAM_AWAY.name).toUpperCase(), 856, 268);
  const won = state.score.LAN > state.score.PRE, drew = state.score.LAN === state.score.PRE;
  const round = state.cupRound || 0;
  ctx.font = 'bold 22px Arial'; ctx.fillStyle = '#9fd8ff';
  ctx.fillText(drew ? 'Honours shared — the tie is replayed' : won ? (round >= 2 ? 'LANEWARD LIFT THE CUP!' : `LANEWARD WIN THE ${CUP_ROUNDS[round].name.toUpperCase()}!`) : `${state.oppName || TEAM_AWAY.name} take it — the cup run ends`, 640, 304);
  if (won && round >= 2) drawTrophy(ctx, 640, 336, 1.3, true);
  // Stat rows with dividers, broadcast results style.
  const poss = state.stats.LAN.possession + state.stats.PRE.possession || 1;
  const rows = [
    `Shots ${state.stats.LAN.shots} - ${state.stats.PRE.shots}   ·   Passes ${state.stats.LAN.completed}/${state.stats.LAN.passes} - ${state.stats.PRE.completed}/${state.stats.PRE.passes}`,
    `Possession ${Math.round((state.stats.LAN.possession / poss) * 100)}% - ${Math.round((state.stats.PRE.possession / poss) * 100)}%   ·   xG ${(state.stats.LAN.xg || 0).toFixed(2)} - ${(state.stats.PRE.xg || 0).toFixed(2)}`,
    `Corners ${state.stats.LAN.corners || 0} - ${state.stats.PRE.corners || 0}   ·   Fouls ${state.stats.LAN.fouls || 0} - ${state.stats.PRE.fouls || 0}   ·   Cards ${state.stats.LAN.cards || 0} - ${state.stats.PRE.cards || 0}   ·   Subs ${state.stats.LAN.subs || 0} - ${state.stats.PRE.subs || 0}`,
  ];
  ctx.font = '18px Arial'; ctx.fillStyle = '#e8f6ff';
  rows.forEach((row, i) => {
    ctx.fillText(row, 640, 338 + i * 27);
    if (i < 2) { ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(340, 346 + i * 27, 600, 1.5); ctx.fillStyle = '#e8f6ff'; }
  });
  const scorerText = (state.scorers || []).map((s) => `${s.team} #${s.number} ${s.minute}'`).join('  ·  ');
  ctx.font = 'bold 15px Arial'; ctx.fillStyle = '#ffd166';
  ctx.fillText(scorerText, 640, 430);
  drawFormationBoard(ctx, 378, 436, 190, 76, FORMATIONS[state.formation].slots, TEAM_HOME.shirt, `LANEWARD ${state.formation}`);
  drawFormationBoard(ctx, 712, 436, 190, 76, awaySlots(), TEAM_AWAY.shirt, `${state.oppShort || 'PRE'} 4-5-1`);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 18px Arial';
  ctx.fillText(won && round < 2 ? `Press ENTER: ${CUP_ROUNDS[round + 1].name} vs ${CUP_ROUNDS[round + 1].opp}` : won ? 'Press R for a new cup run' : 'Press R or ENTER to run it back', 640, 560);
}
