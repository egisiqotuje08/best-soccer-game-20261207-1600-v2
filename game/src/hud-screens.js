// Match screens for LANEWARD: event banner, headline, full-time card and cup setup menu.
// These own the moments between play; the live HUD lives in hud-scorebug/hud-panels.

import { FORMATIONS, FORMATION_NAMES, TEAM_AWAY, TEAM_HOME } from './config.js';

export function drawBanner(ctx, state) {
  if (!state.banner) return;
  const big = state.banner.text === 'GOAL!' || state.banner.text === 'FULL TIME';
  ctx.textAlign = 'center';
  if (big) {
    ctx.fillStyle = 'rgba(255,209,102,0.94)';
    ctx.fillRect(360, 292, 560, 108);
    ctx.fillStyle = '#123524'; ctx.font = 'bold 60px Arial';
    ctx.fillText(state.banner.text, 640, 356);
    ctx.font = 'bold 19px Arial';
    ctx.fillText(state.banner.sub || '', 640, 386);
  } else {
    ctx.fillStyle = 'rgba(4,18,28,0.88)';
    ctx.fillRect(390, 598, 500, 46);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.strokeRect(390, 598, 500, 46);
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 21px Arial';
    ctx.fillText(`${state.banner.text} — ${state.banner.sub || ''}`, 640, 628);
  }
}
export function drawHeadline(ctx, state) {
  if (!state.headline) return;
  ctx.fillStyle = 'rgba(4,18,28,0.88)'; ctx.fillRect(14, 78, 362, 46);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.strokeRect(14, 78, 362, 46);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'center';
  ctx.fillText(state.headline.text, 195, 100);
  ctx.fillStyle = '#ffffff'; ctx.font = '13px Arial'; ctx.fillText(state.headline.sub || '', 195, 118);
}
function topScorer(state) {
  const tally = new Map();
  for (const s of state.scorers || []) {
    const key = `${s.team}-${s.number}`;
    tally.set(key, { team: s.team, number: s.number, goals: (tally.get(key)?.goals || 0) + 1 });
  }
  return [...tally.values()].sort((a, b) => b.goals - a.goals)[0] || null;
}
export function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(4,18,28,0.93)'; ctx.fillRect(280, 176, 720, 380);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.strokeRect(280, 176, 720, 380);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166'; ctx.font = 'bold 50px Arial'; ctx.fillText('FULL TIME', 640, 238);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 38px Arial';
  ctx.fillText(`${TEAM_HOME.short} ${state.score.LAN} - ${state.score.VES} ${TEAM_AWAY.short}`, 640, 290);
  ctx.font = 'bold 19px Arial'; ctx.fillStyle = '#cfe8ff';
  ctx.fillText('Laneward FC vs Vespermarsh FC', 640, 316);
  ctx.font = 'bold 21px Arial'; ctx.fillStyle = '#9fd8ff';
  ctx.fillText(state.score.LAN === state.score.VES ? 'Honours shared' : state.score.LAN > state.score.VES ? 'LANEWARD WIN THE CUP NIGHT' : 'Vesper take it — run it back', 640, 348);
  const poss = state.stats.LAN.possession + state.stats.VES.possession || 1;
  ctx.font = '19px Arial'; ctx.fillStyle = '#e8f6ff';
  ctx.fillText(`Shots ${state.stats.LAN.shots} - ${state.stats.VES.shots} · Passes ${state.stats.LAN.completed}/${state.stats.LAN.passes} - ${state.stats.VES.completed}/${state.stats.VES.passes}`, 640, 382);
  ctx.fillText(`Possession ${Math.round((state.stats.LAN.possession / poss) * 100)}% - ${Math.round((state.stats.VES.possession / poss) * 100)}% · xG ${(state.stats.LAN.xg || 0).toFixed(2)} - ${(state.stats.VES.xg || 0).toFixed(2)}`, 640, 406);
  ctx.fillText(`Corners ${state.stats.LAN.corners || 0} - ${state.stats.VES.corners || 0} · Fouls ${state.stats.LAN.fouls || 0} - ${state.stats.VES.fouls || 0} · Cards ${state.stats.LAN.cards || 0} - ${state.stats.VES.cards || 0} · Subs ${state.stats.LAN.subs || 0} - ${state.stats.VES.subs || 0}`, 640, 430);
  const potm = topScorer(state);
  if (potm) { ctx.fillStyle = '#ffd166'; ctx.font = 'bold 15px Arial'; ctx.fillText(`PLAYER OF THE MATCH · #${potm.number} ${potm.team === 'LAN' ? 'Laneward' : 'Vesper'} (${potm.goals} goal${potm.goals > 1 ? 's' : ''})`, 640, 452); ctx.fillStyle = '#e8f6ff'; ctx.font = '19px Arial'; }
  // The shapes that contested the night, drawn as the setup boards showed them.
  drawFormationBoard(ctx, 386, 462, 180, 48, FORMATIONS[state.formation].slots, TEAM_HOME.shirt, `LANEWARD ${state.formation}`);
  const preSlots = {}; for (const [n, [fx, fy]] of Object.entries(FORMATIONS['4-5-1'].slots)) preSlots[n] = [1 - fx, fy];
  drawFormationBoard(ctx, 714, 462, 180, 48, preSlots, TEAM_AWAY.shirt, `${TEAM_AWAY.short} 4-5-1`);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 17px Arial'; ctx.fillText('Press R or ENTER for a rematch', 640, 542);
}
export function drawFormationBoard(ctx, x, y, w, h, slots, color, label) {
  ctx.fillStyle = 'rgba(20,90,50,0.85)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.2; ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, h * 0.16, 0, Math.PI * 2); ctx.stroke();
  for (const [num, [fx, fy]] of Object.entries(slots)) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + fx * w, y + fy * h, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 6px Arial'; ctx.textAlign = 'center'; ctx.fillText(num, x + fx * w, y + fy * h + 2);
  }
  ctx.fillStyle = '#e8f6ff'; ctx.font = 'bold 12px Arial'; ctx.fillText(label, x + w / 2, y + h + 16);
}
export function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(4,18,28,0.92)'; ctx.fillRect(220, 118, 840, 484);
  ctx.strokeStyle = '#0fb5a8'; ctx.lineWidth = 3; ctx.strokeRect(220, 118, 840, 484);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 64px Arial'; ctx.fillText('LANEWARD', 640, 196);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 21px Arial'; ctx.fillText('Shape the move. Beat the press. Own the lanes.', 640, 230);
  ctx.fillStyle = '#e8f6ff'; ctx.font = '16px Arial';
  ctx.fillText('Laneward FC (teal) vs Vespermarsh FC (coral) — a full 90-minute cup night in 3 minutes.', 640, 264);
  ctx.fillText('Pass into the green lanes, chain combos to refund stamina, press as a team,', 640, 288);
  ctx.fillText('mind the offside line, and finish with a rising shot the crowd can feel.', 640, 312);
  // Cup setup: formation boards for both sides, Laneward's shape chosen with F.
  drawFormationBoard(ctx, 300, 330, 190, 86, FORMATIONS[state.formation].slots, TEAM_HOME.shirt, `LANEWARD ${state.formation}`);
  const preSlots = {}; for (const [n, [fx, fy]] of Object.entries(FORMATIONS['4-5-1'].slots)) preSlots[n] = [1 - fx, fy];
  drawFormationBoard(ctx, 790, 330, 190, 86, preSlots, TEAM_AWAY.shirt, `${TEAM_AWAY.short} 4-5-1`);
  ctx.fillStyle = '#7CFC9B'; ctx.font = 'bold 22px Arial'; ctx.fillText('Press ENTER or click to kick off', 640, 452);
  // Difficulty select: three cards, the chosen level lit, press 1 / 2 / 3 to switch.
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
  // Formation select: press F to cycle Laneward's shape before kickoff.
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
