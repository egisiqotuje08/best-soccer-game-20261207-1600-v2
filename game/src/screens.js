// Screens: cup setup menu, full-time board and formation boards with full team names.
export const SCREENS_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { FORMATIONS, FORMATION_NAMES, TEAM_AWAY, TEAM_HOME } from './config.js';

export function drawFormationBoard(ctx, x, y, w, h, slots, color, label) {
  ctx.fillStyle = 'rgba(20,90,50,0.85)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.2; ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, h * 0.16, 0, Math.PI * 2); ctx.stroke();
  for (const [num, [fx, fy]] of Object.entries(slots)) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + fx * w, y + fy * h, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 6px Arial'; ctx.textAlign = 'center'; ctx.fillText(num, x + fx * w, y + fy * h + 2);
  }
  ctx.fillStyle = '#e8f6ff'; ctx.font = 'bold 13px Arial'; ctx.fillText(label, x + w / 2, y + h + 17);
}
function awaySlots() {
  const slots = {};
  for (const [n, [fx, fy]] of Object.entries(FORMATIONS['4-5-1'].slots)) slots[n] = [1 - fx, fy];
  return slots;
}
export function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(4,18,28,0.93)'; ctx.fillRect(220, 118, 840, 484);
  ctx.strokeStyle = '#0fb5a8'; ctx.lineWidth = 3; ctx.strokeRect(220, 118, 840, 484);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 64px Arial'; ctx.fillText('LANEWARD', 640, 192);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 21px Arial'; ctx.fillText('Shape the move. Beat the press. Own the lanes.', 640, 224);
  ctx.font = 'bold 27px Arial';
  ctx.fillStyle = TEAM_HOME.shirt; ctx.fillText('LANEWARD FC', 448, 262);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px Arial'; ctx.fillText('vs', 640, 262);
  ctx.fillStyle = TEAM_AWAY.shirt; ctx.font = 'bold 27px Arial'; ctx.fillText('PRESSFORD UNITED', 832, 262);
  ctx.fillStyle = '#e8f6ff'; ctx.font = '16px Arial';
  ctx.fillText('A full 90-minute cup night in 3 minutes: passing lanes, a rising shot, xG,', 640, 292);
  ctx.fillText('a live offside line, corner delivery, free kicks and a crowd that surges.', 640, 314);
  drawFormationBoard(ctx, 300, 330, 190, 86, FORMATIONS[state.formation].slots, TEAM_HOME.shirt, `LANEWARD ${state.formation}`);
  drawFormationBoard(ctx, 790, 330, 190, 86, awaySlots(), TEAM_AWAY.shirt, 'PRESSFORD 4-5-1');
  ctx.fillStyle = '#7CFC9B'; ctx.font = 'bold 22px Arial'; ctx.fillText('Press ENTER or click to kick off', 640, 452);
  const cards = [[1, 'AMATEUR', 'gentle press'], [2, 'PRO', 'the real cup night'], [3, 'LEGEND', 'relentless press']];
  cards.forEach(([n, name, sub], i) => {
    const cx = 430 + i * 150, selected = state.difficulty === n;
    ctx.fillStyle = selected ? 'rgba(255,209,102,0.22)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(cx, 464, 130, 54);
    ctx.strokeStyle = selected ? '#ffd166' : 'rgba(159,216,255,0.5)'; ctx.lineWidth = selected ? 3 : 1.5;
    ctx.strokeRect(cx, 464, 130, 54);
    ctx.fillStyle = selected ? '#ffd166' : '#9fd8ff'; ctx.font = 'bold 15px Arial';
    ctx.fillText(`${n} · ${name}`, cx + 65, 487);
    ctx.fillStyle = '#cfe8ff'; ctx.font = '11px Arial'; ctx.fillText(sub, cx + 65, 505);
  });
  FORMATION_NAMES.forEach((name, i) => {
    const cx = 368 + i * 140, selected = state.formation === name;
    ctx.fillStyle = selected ? 'rgba(15,181,168,0.28)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(cx, 528, 128, 52);
    ctx.strokeStyle = selected ? '#0fb5a8' : 'rgba(159,216,255,0.5)'; ctx.lineWidth = selected ? 3 : 1.5;
    ctx.strokeRect(cx, 528, 128, 52);
    ctx.fillStyle = selected ? '#7CFC9B' : '#9fd8ff'; ctx.font = 'bold 16px Arial';
    ctx.fillText(name, cx + 64, 551);
    ctx.fillStyle = '#cfe8ff'; ctx.font = '10px Arial'; ctx.fillText(FORMATIONS[name].blurb, cx + 64, 568);
  });
  ctx.fillStyle = '#9fd8ff'; ctx.font = '12px Arial'; ctx.fillText('F formation · T weather (clear / rain)', 640, 596);
}
export function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(4,18,28,0.94)'; ctx.fillRect(260, 164, 760, 404);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.strokeRect(260, 164, 760, 404);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166'; ctx.font = 'bold 50px Arial'; ctx.fillText('FULL TIME', 640, 226);
  ctx.font = 'bold 29px Arial';
  ctx.fillStyle = TEAM_HOME.shirt; ctx.fillText('LANEWARD FC', 428, 272);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 36px Arial'; ctx.fillText(`${state.score.LAN} - ${state.score.PRE}`, 640, 274);
  ctx.fillStyle = TEAM_AWAY.shirt; ctx.font = 'bold 29px Arial'; ctx.fillText('PRESSFORD UNITED', 856, 272);
  ctx.font = 'bold 21px Arial'; ctx.fillStyle = '#9fd8ff';
  ctx.fillText(state.score.LAN === state.score.PRE ? 'Honours shared' : state.score.LAN > state.score.PRE ? 'LANEWARD WIN THE CUP NIGHT' : 'Pressford take it — run it back', 640, 308);
  const poss = state.stats.LAN.possession + state.stats.PRE.possession || 1;
  ctx.font = '17px Arial'; ctx.fillStyle = '#e8f6ff';
  ctx.fillText(`Shots ${state.stats.LAN.shots} - ${state.stats.PRE.shots} · Passes ${state.stats.LAN.completed}/${state.stats.LAN.passes} - ${state.stats.PRE.completed}/${state.stats.PRE.passes}`, 640, 340);
  ctx.fillText(`Possession ${Math.round((state.stats.LAN.possession / poss) * 100)}% - ${Math.round((state.stats.PRE.possession / poss) * 100)}% · xG ${(state.stats.LAN.xg || 0).toFixed(2)} - ${(state.stats.PRE.xg || 0).toFixed(2)}`, 640, 364);
  ctx.fillText(`Corners ${state.stats.LAN.corners || 0} - ${state.stats.PRE.corners || 0} · Fouls ${state.stats.LAN.fouls || 0} - ${state.stats.PRE.fouls || 0} · Cards ${state.stats.LAN.cards || 0} - ${state.stats.PRE.cards || 0} · Subs ${state.stats.LAN.subs || 0} - ${state.stats.PRE.subs || 0}`, 640, 388);
  const scorerText = (state.scorers || []).map((s) => `${s.team} #${s.number} ${s.minute}'`).join('  ·  ');
  ctx.font = 'bold 14px Arial'; ctx.fillStyle = '#ffd166';
  ctx.fillText(scorerText, 640, 412);
  drawFormationBoard(ctx, 386, 428, 180, 78, FORMATIONS[state.formation].slots, TEAM_HOME.shirt, `LANEWARD ${state.formation}`);
  drawFormationBoard(ctx, 714, 428, 180, 78, awaySlots(), TEAM_AWAY.shirt, 'PRESSFORD 4-5-1');
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 17px Arial'; ctx.fillText('Press R or ENTER for a rematch', 640, 548);
}
