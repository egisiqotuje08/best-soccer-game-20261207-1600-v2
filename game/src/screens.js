// Cup-final poster menu and broadcast-studio full-time result.
export const SCREENS_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { CUP_ROUNDS, FORMATIONS, FORMATION_NAMES, TEAM_AWAY, TEAM_HOME } from './config.js';

const NAVY = '#061522';
const AMBER = '#f4bd55';
const PALE = '#dcebf2';

function cutPanel(ctx, x, y, w, h, cut = 16) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)';
  ctx.shadowBlur = 22;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(15,42,61,.985)');
  g.addColorStop(1, 'rgba(8,29,45,.985)');
  ctx.fillStyle = g;
  cutPanel(ctx, x, y, w, h);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 2;
  cutPanel(ctx, x, y, w, h);
  ctx.stroke();
  ctx.fillStyle = TEAM_HOME.shirt;
  ctx.fillRect(x + 16, y, 170, 4);
  ctx.fillStyle = TEAM_AWAY.shirt;
  ctx.fillRect(x + w - 186, y, 170, 4);
  ctx.restore();
}

function trophy(ctx, cx, cy, s, bright = true) {
  const gold = bright ? AMBER : 'rgba(244,189,85,.28)';
  const dark = bright ? '#a86d18' : 'rgba(244,189,85,.13)';

  if (bright) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(cx, cy - 8 * s, 2, cx, cy - 8 * s, 72 * s);
    halo.addColorStop(0, 'rgba(255,226,150,.62)');
    halo.addColorStop(.32, 'rgba(244,189,85,.25)');
    halo.addColorStop(1, 'rgba(244,189,85,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy - 8 * s, 72 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const g = ctx.createLinearGradient(cx - 18 * s, cy, cx + 18 * s, cy);
  g.addColorStop(0, dark);
  g.addColorStop(.45, gold);
  g.addColorStop(.7, '#ffe2a0');
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx - 16 * s, cy - 25 * s);
  ctx.lineTo(cx + 16 * s, cy - 25 * s);
  ctx.quadraticCurveTo(cx + 13 * s, cy - 3 * s, cx, cy + 3 * s);
  ctx.quadraticCurveTo(cx - 13 * s, cy - 3 * s, cx - 16 * s, cy - 25 * s);
  ctx.fill();

  ctx.strokeStyle = gold;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.arc(cx - 18 * s, cy - 16 * s, 9 * s, Math.PI * .35, Math.PI * 1.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 18 * s, cy - 16 * s, 9 * s, -Math.PI * .55, Math.PI * .65);
  ctx.stroke();

  ctx.fillStyle = gold;
  ctx.fillRect(cx - 3 * s, cy + 1 * s, 6 * s, 13 * s);
  ctx.beginPath();
  ctx.roundRect(cx - 13 * s, cy + 13 * s, 26 * s, 6 * s, 2 * s);
  ctx.fill();

  ctx.strokeStyle = bright ? 'rgba(255,209,102,.42)' : 'rgba(244,189,85,.2)';
  ctx.lineWidth = bright ? 1.5 : 1;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.arc(cx, cy - 7 * s, (27 + i * 10) * s, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  }
}

function crest(ctx, cx, cy, s) {
  ctx.strokeStyle = 'rgba(244,189,85,.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 55 * s);
  ctx.lineTo(cx + 42 * s, cy - 36 * s);
  ctx.lineTo(cx + 34 * s, cy + 24 * s);
  ctx.quadraticCurveTo(cx, cy + 57 * s, cx - 34 * s, cy + 24 * s);
  ctx.lineTo(cx - 42 * s, cy - 36 * s);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 27 * s, cy + 25 * s);
  ctx.lineTo(cx + 27 * s, cy - 28 * s);
  ctx.stroke();
}

export function drawFormationBoard(ctx, x, y, w, h, slots, color, label) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#0c5d3b');
  g.addColorStop(1, '#174e34');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,.12)';
  ctx.lineWidth = 12;
  for (let i = -h; i < w + h; i += 38) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i - h, y + h);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,.62)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2, h * .18, h * .14, 0, 0, Math.PI * 2);
  ctx.stroke();

  for (const [num, pos] of Object.entries(slots)) {
    const px = x + pos[0] * w;
    const py = y + pos[1] * h;
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath();
    ctx.ellipse(px + 2, py + 4, 7, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px, py, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 8px "Arial Narrow",Arial,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(num, px, py + 3);
  }

  ctx.fillStyle = PALE;
  ctx.font = 'bold 12px "Arial Narrow",Arial,sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h + 16);
}

function awaySlots() {
  const out = {};
  for (const [n, pos] of Object.entries(FORMATIONS['4-5-1'].slots)) {
    out[n] = [1 - pos[0], pos[1]];
  }
  return out;
}

function option(ctx, x, y, w, h, title, sub, selected, color = AMBER) {
  ctx.fillStyle = selected ? 'rgba(244,189,85,.15)' : 'rgba(255,255,255,.045)';
  cutPanel(ctx, x, y, w, h, 7);
  ctx.fill();
  ctx.strokeStyle = selected ? color : 'rgba(220,235,242,.28)';
  ctx.lineWidth = selected ? 2 : 1;
  cutPanel(ctx, x, y, w, h, 7);
  ctx.stroke();

  if (selected) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 19, y);
    ctx.lineTo(x, y + 19);
    ctx.fill();
  }

  ctx.fillStyle = selected ? color : PALE;
  ctx.font = 'bold 14px "Arial Narrow",Arial,sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, x + w / 2, y + 20);
  ctx.fillStyle = '#abc3ce';
  ctx.font = '10px "Arial Narrow",Arial,sans-serif';
  ctx.fillText(sub, x + w / 2, y + 36);
}

export function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(3,12,22,.34)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 178, 72, 924, 574);
  crest(ctx, 640, 174, 1.2);
  trophy(ctx, 640, 160, 1.18, true);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 64px "Arial Narrow",Arial,sans-serif';
  ctx.fillText('LANEWARD CUP', 640, 252);

  ctx.fillStyle = AMBER;
  ctx.font = 'bold 14px "Arial Narrow",Arial,sans-serif';
  ctx.fillText('READ THE LANE · RISE ABOVE THE LINE · OWN THE NIGHT', 640, 278);

  ctx.fillStyle = TEAM_HOME.shirt;
  ctx.font = 'bold 22px "Arial Narrow",Arial,sans-serif';
  ctx.fillText('LANEWARD FC', 395, 315);
  ctx.fillStyle = '#98afbb';
  ctx.font = 'bold 12px "Arial Narrow",Arial,sans-serif';
  ctx.fillText('CUP NIGHT', 640, 312);
  ctx.fillStyle = TEAM_AWAY.shirt;
  ctx.font = 'bold 22px "Arial Narrow",Arial,sans-serif';
  ctx.fillText((state.oppName || TEAM_AWAY.name).toUpperCase(), 885, 315);

  const roundIndex = state.cupRound || 0;
  CUP_ROUNDS.forEach((round, i) => {
    const x = 264 + i * 245;
    const active = i === roundIndex;
    const complete = i < roundIndex;

    ctx.strokeStyle = active ? AMBER : complete ? TEAM_HOME.shirt : 'rgba(220,235,242,.27)';
    ctx.lineWidth = active ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(x + 35, 354);
    ctx.lineTo(x + 210, 354);
    ctx.stroke();

    ctx.fillStyle = active ? AMBER : complete ? TEAM_HOME.shirt : '#405866';
    ctx.beginPath();
    ctx.arc(x + 35, 354, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = NAVY;
    ctx.font = 'bold 11px "Arial Narrow",Arial,sans-serif';
    ctx.fillText(String(i + 1), x + 35, 358);

    ctx.textAlign = 'left';
    ctx.fillStyle = active ? AMBER : PALE;
    ctx.font = 'bold 14px "Arial Narrow",Arial,sans-serif';
    ctx.fillText(round.name.toUpperCase(), x + 55, 350);
    ctx.fillStyle = '#abc3ce';
    ctx.font = '11px "Arial Narrow",Arial,sans-serif';
    ctx.fillText(`vs ${round.opp}`, x + 55, 367);
    ctx.textAlign = 'center';
  });

  const difficulties = [
    [1, 'AMATEUR', 'gentle press'],
    [2, 'PRO', 'cup intensity'],
    [3, 'LEGEND', 'relentless press']
  ];
  difficulties.forEach((d, i) =>
    option(ctx, 333 + i * 205, 394, 184, 45, `${d[0]}  ${d[1]}`, d[2], state.difficulty === d[0])
  );

  FORMATION_NAMES.forEach((name, i) =>
    option(ctx, 333 + i * 205, 451, 184, 45, name, FORMATIONS[name].blurb, state.formation === name, TEAM_HOME.shirt)
  );

  drawFormationBoard(
    ctx, 262, 518, 185, 76,
    FORMATIONS[state.formation].slots,
    TEAM_HOME.shirt,
    `LANEWARD · ${state.formation}`
  );
  drawFormationBoard(
    ctx, 833, 518, 185, 76,
    awaySlots(),
    TEAM_AWAY.shirt,
    `${state.oppShort || 'PRE'} · 4-5-1`
  );

  ctx.fillStyle = AMBER;
  ctx.font = 'bold 17px "Arial Narrow",Arial,sans-serif';
  ctx.fillText('ENTER OR CLICK TO KICK OFF', 640, 548);
  ctx.fillStyle = '#abc3ce';
  ctx.font = '11px "Arial Narrow",Arial,sans-serif';
  ctx.fillText('1 / 2 / 3 DIFFICULTY     F FORMATION     T WEATHER', 640, 573);
  ctx.fillText('A THREE-MINUTE, FULL-90 CUP FINAL BROADCAST', 640, 615);
}

function statCell(ctx, x, y, w, label, home, away) {
  ctx.fillStyle = 'rgba(255,255,255,.035)';
  ctx.fillRect(x, y, w, 42);
  ctx.fillStyle = TEAM_HOME.shirt;
  ctx.font = 'bold 18px "Arial Narrow",Arial,sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(String(home), x + 15, y + 27);
  ctx.fillStyle = '#9db8c5';
  ctx.font = 'bold 10px "Arial Narrow",Arial,sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 25);
  ctx.fillStyle = TEAM_AWAY.shirt;
  ctx.font = 'bold 18px "Arial Narrow",Arial,sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(away), x + w - 15, y + 27);
}

export function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(3,12,22,.52)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 230, 116, 820, 500);

  const won = state.score.LAN > state.score.PRE;
  const drew = state.score.LAN === state.score.PRE;
  const round = state.cupRound || 0;

  ctx.textAlign = 'center';
  ctx.fillStyle = AMBER;
  ctx.font = 'bold 14px "Arial Narrow",Arial,sans-serif';
  ctx.fillText('LANEWARD CUP · FINAL WHISTLE', 640, 154);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 43px "Arial Narrow",Arial,sans-serif';
  ctx.fillText('FULL TIME', 640, 199);

  ctx.fillStyle = TEAM_HOME.shirt;
  ctx.font = 'bold 25px "Arial Narrow",Arial,sans-serif';
  ctx.fillText('LANEWARD', 412, 244);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 52px "Arial Narrow",Arial,sans-serif';
  ctx.fillText(`${state.score.LAN}  :  ${state.score.PRE}`, 640, 255);
  ctx.fillStyle = TEAM_AWAY.shirt;
  ctx.font = 'bold 25px "Arial Narrow",Arial,sans-serif';
  ctx.fillText((state.oppShort || 'PRE').toUpperCase(), 868, 244);

  ctx.fillStyle = AMBER;
  ctx.font = 'bold 17px "Arial Narrow",Arial,sans-serif';
  const verdict = drew
    ? 'THE TIE WILL BE REPLAYED'
    : won && round >= 2
      ? 'LANEWARD LIFT THE CUP'
      : won
        ? `LANEWARD ADVANCE FROM THE ${CUP_ROUNDS[round].name.toUpperCase()}`
        : 'THE CUP RUN ENDS UNDER THE LIGHTS';
  ctx.fillText(verdict, 640, 286);

  if (won && round >= 2) trophy(ctx, 640, 326, .7, true);

  const total = state.stats.LAN.possession + state.stats.PRE.possession || 1;
  const lp = Math.round(state.stats.LAN.possession / total * 100);
  const rp = 100 - lp;
  const rows = [
    ['SHOTS', state.stats.LAN.shots, state.stats.PRE.shots],
    ['xG', (state.stats.LAN.xg || 0).toFixed(2), (state.stats.PRE.xg || 0).toFixed(2)],
    ['POSSESSION', `${lp}%`, `${rp}%`],
    ['PASSES', `${state.stats.LAN.completed}/${state.stats.LAN.passes}`, `${state.stats.PRE.completed}/${state.stats.PRE.passes}`],
    ['CORNERS', state.stats.LAN.corners || 0, state.stats.PRE.corners || 0],
    ['FOULS', state.stats.LAN.fouls || 0, state.stats.PRE.fouls || 0]
  ];

  rows.forEach((r, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    statCell(ctx, 310 + col * 335, 339 + row * 50, 315, r[0], r[1], r[2]);
  });

  const scorers = (state.scorers || [])
    .map(s => `${s.team} #${s.number} ${s.minute}'`)
    .join('   ·   ');
  ctx.fillStyle = 'rgba(244,189,85,.08)';
  ctx.fillRect(310, 494, 650, 36);
  ctx.fillStyle = AMBER;
  ctx.font = 'bold 12px "Arial Narrow",Arial,sans-serif';
  ctx.fillText(scorers || 'NO GOALSCORERS', 635, 517);

  ctx.fillStyle = PALE;
  ctx.font = 'bold 14px "Arial Narrow",Arial,sans-serif';
  const action = won && round < 2
    ? `ENTER · NEXT: ${CUP_ROUNDS[round + 1].name.toUpperCase()} vs ${CUP_ROUNDS[round + 1].opp}`
    : won
      ? 'R · BEGIN A NEW CUP RUN'
      : 'R OR ENTER · RUN IT BACK';
  ctx.fillText(action, 640, 568);
  ctx.fillStyle = '#78909c';
  ctx.font = '10px "Arial Narrow",Arial,sans-serif';
  ctx.fillText('LANEWARD MATCH CENTRE', 640, 594);
}