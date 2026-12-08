// Restrained broadcast lower-third: one ticker line, scorers right, narrow headline.
export const TICKER_VOCAB = 'match ticker · scorers · broadcast headline';

import { TEAM_AWAY, TEAM_HOME } from './config.js';
import { STRIP_Y, STRIP_H } from './hud.js';

const AMBER = '#f4bd55';
const NAVY = 'rgba(5,19,31,.965)';

export function clipText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;

  let out = text;
  while (
    out.length > 4 &&
    ctx.measureText(`${out}…`).width > maxWidth
  ) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

export function scoreLine(state) {
  return `${TEAM_HOME.name} ${state.score.LAN} - ${state.score.PRE} ${TEAM_AWAY.name}`;
}

function cutPanel(ctx, x, y, w, h, cut = 10) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + h / 2);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h / 2);
  ctx.closePath();
}

export function drawTicker(ctx, state) {
  const g = ctx.createLinearGradient(0, STRIP_Y, 1280, STRIP_Y);
  g.addColorStop(0, 'rgba(5,19,31,.98)');
  g.addColorStop(.5, 'rgba(8,29,43,.96)');
  g.addColorStop(1, 'rgba(5,19,31,.98)');

  ctx.fillStyle = g;
  ctx.fillRect(0, STRIP_Y, 1280, STRIP_H);

  ctx.fillStyle = AMBER;
  ctx.fillRect(0, STRIP_Y, 1280, 2);

  ctx.fillStyle = TEAM_HOME.shirt;
  ctx.fillRect(0, STRIP_Y + 2, 8, STRIP_H - 2);

  ctx.fillStyle = TEAM_AWAY.shirt;
  ctx.fillRect(1272, STRIP_Y + 2, 8, STRIP_H - 2);

  ctx.fillStyle = 'rgba(255,255,255,.13)';
  ctx.fillRect(392, STRIP_Y + 8, 1, STRIP_H - 16);
  ctx.fillRect(1046, STRIP_Y + 8, 1, STRIP_H - 16);

  ctx.fillStyle = '#ff604b';
  ctx.beginPath();
  ctx.arc(414, STRIP_Y + 22, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#dcebf2';
  ctx.font = 'bold 13px "Arial Narrow",Arial,sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(
    clipText(ctx, state.commentary || '', 590),
    426,
    STRIP_Y + 27
  );

  const scorers = (state.scorers || [])
    .map(s => `${s.team} #${s.number} ${s.minute}'`)
    .join('  ·  ');

  if (scorers) {
    ctx.fillStyle = AMBER;
    ctx.font = 'bold 11px "Arial Narrow",Arial,sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(
      clipText(ctx, scorers, 205),
      1034,
      STRIP_Y + 27
    );
  }
}

export function drawHeadline(ctx, state) {
  if (!state.headline) return;

  const w = 500;
  const h = 47;
  const x = (1280 - w) / 2;
  const y = STRIP_Y - 76;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur = 13;
  ctx.fillStyle = NAVY;
  cutPanel(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 12, y);
  ctx.lineTo(x + 12, y + h);
  ctx.lineTo(x, y + h / 2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = TEAM_HOME.shirt;
  ctx.fillRect(x + 15, y, 3, h);

  ctx.textAlign = 'left';
  ctx.fillStyle = AMBER;
  ctx.font = 'bold 20px "Arial Narrow",Arial,sans-serif';
  ctx.fillText(
    clipText(ctx, state.headline.text || '', 442),
    x + 31,
    y + 23
  );

  ctx.fillStyle = '#dcebf2';
  ctx.font = '11px "Arial Narrow",Arial,sans-serif';
  ctx.fillText(
    clipText(ctx, state.headline.sub || '', 442),
    x + 31,
    y + 39
  );
  ctx.restore();
}

export function drawBanner(ctx, state) {
  if (!state.banner) return;

  const big = state.banner.text === 'GOAL!' ||
    state.banner.text === 'FULL TIME';
  ctx.textAlign = 'center';

  if (big) {
    const x = 410;
    const y = 292;
    const w = 460;
    const h = 105;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.55)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = NAVY;
    cutPanel(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 2;
    cutPanel(ctx, x, y, w, h, 18);
    ctx.stroke();

    ctx.fillStyle = TEAM_HOME.shirt;
    ctx.fillRect(x + 18, y, 145, 5);

    ctx.fillStyle = TEAM_AWAY.shirt;
    ctx.fillRect(x + w - 163, y, 145, 5);

    ctx.fillStyle = AMBER;
    ctx.font = 'bold 55px "Arial Narrow",Arial,sans-serif';
    ctx.fillText(state.banner.text, 640, y + 61);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px "Arial Narrow",Arial,sans-serif';
    ctx.fillText(
      state.banner.text === 'GOAL!'
        ? scoreLine(state)
        : (state.banner.sub || ''),
      640,
      y + 87
    );
    ctx.restore();
    return;
  }

  const text = `${state.banner.text}${state.banner.sub ? ` · ${state.banner.sub}` : ''}`;
  const x = 420;
  const y = STRIP_Y - 69;
  const w = 440;
  const h = 36;

  ctx.fillStyle = NAVY;
  cutPanel(ctx, x, y, w, h, 9);
  ctx.fill();

  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 1.4;
  cutPanel(ctx, x, y, w, h, 9);
  ctx.stroke();

  ctx.fillStyle = AMBER;
  ctx.fillRect(x + 9, y, 68, 3);

  let size = 16;
  ctx.font = `bold ${size}px "Arial Narrow",Arial,sans-serif`;
  while (size > 12 && ctx.measureText(text).width > w - 35) {
    size--;
    ctx.font = `bold ${size}px "Arial Narrow",Arial,sans-serif`;
  }

  ctx.fillStyle = '#fff';
  ctx.fillText(text, 640, y + 24);
}