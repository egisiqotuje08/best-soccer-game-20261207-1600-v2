// Ticker: the broadcast strip's commentary zone, lower-third headline, and goal banners.
export const TICKER_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { TEAM_AWAY, TEAM_HOME } from './config.js';
import { STRIP_Y, STRIP_H } from './hud.js';

export function clipText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 4 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1);
  return `${out}…`;
}
export function scoreLine(state) {
  return `${TEAM_HOME.name} ${state.score.LAN} - ${state.score.PRE} ${TEAM_AWAY.name}`;
}
// The strip itself: dark glass bar with a gold top edge. Player chip (hud.js) sits left,
// commentary runs centre, scorers and the radar share the right end.
export function drawTicker(ctx, state) {
  ctx.fillStyle = 'rgba(4,16,26,0.94)'; ctx.fillRect(0, STRIP_Y, 1280, STRIP_H);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(0, STRIP_Y, 1280, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(452, STRIP_Y + 8, 1.5, STRIP_H - 16);
  ctx.fillRect(1048, STRIP_Y + 8, 1.5, STRIP_H - 16);
  ctx.fillStyle = '#ff5d47'; ctx.beginPath(); ctx.arc(470, STRIP_Y + 17, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'left'; ctx.fillText('LIVE', 480, STRIP_Y + 22);
  ctx.font = '15px Arial'; ctx.fillStyle = '#e8f6ff';
  ctx.fillText(clipText(ctx, state.commentary || '', 560), 468, STRIP_Y + 42);
  const scorerText = (state.scorers || []).map((s) => `${s.team} #${s.number} ${s.minute}'`).join('  ·  ');
  if (scorerText) {
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'right';
    ctx.fillText(clipText(ctx, scorerText, 560), 1036, STRIP_Y + 22);
  }
}
// Headline as a broadcast lower-third above the strip: gold rule, big line, one sub-line.
export function drawHeadline(ctx, state) {
  if (!state.headline) return;
  const w = 560, x = 640 - w / 2, y = STRIP_Y - 62;
  ctx.fillStyle = 'rgba(4,16,26,0.92)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 54, 6); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(x, y, 6, 54);
  ctx.fillStyle = '#12c9b8'; ctx.fillRect(x + 6, y, 3, 54);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 26px Arial';
  ctx.fillText(state.headline.text, 640, y + 27);
  ctx.fillStyle = '#ffffff'; ctx.font = '14px Arial'; ctx.fillText(state.headline.sub || '', 640, y + 47);
}
export function drawBanner(ctx, state) {
  if (!state.banner) return;
  const big = state.banner.text === 'GOAL!' || state.banner.text === 'FULL TIME';
  ctx.textAlign = 'center';
  if (big) {
    // A broadcast flash panel, narrower than the old slab, so the pitch stays in the moment.
    ctx.fillStyle = 'rgba(4,16,26,0.94)';
    ctx.beginPath(); ctx.roundRect(390, 296, 500, 104, 8); ctx.fill();
    ctx.fillStyle = '#12c9b8'; ctx.fillRect(390, 296, 500, 6);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(390, 394, 500, 6);
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 58px Arial';
    ctx.fillText(state.banner.text, 640, 356);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 19px Arial';
    ctx.fillText(state.banner.text === 'GOAL!' ? scoreLine(state) : (state.banner.sub || ''), 640, 386);
  } else {
    ctx.fillStyle = 'rgba(4,16,26,0.92)';
    ctx.beginPath(); ctx.roundRect(380, STRIP_Y - 52, 520, 42, 6); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(380, STRIP_Y - 52, 520, 3);
    ctx.fillStyle = '#ffd166';
    const bannerText = `${state.banner.text} — ${state.banner.sub || ''}`;
    let bannerSize = 19;
    ctx.font = `bold ${bannerSize}px Arial`;
    while (bannerSize > 13 && ctx.measureText(bannerText).width > 500) { bannerSize -= 1; ctx.font = `bold ${bannerSize}px Arial`; }
    ctx.fillText(bannerText, 640, STRIP_Y - 24);
  }
}
