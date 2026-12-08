// Ticker: two-zone commentary strip, lower-third headline, and banners rendered from live state.
export const TICKER_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { TEAM_AWAY, TEAM_HOME } from './config.js';

export function clipText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 4 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1);
  return `${out}…`;
}
export function scoreLine(state) {
  return `${TEAM_HOME.name} ${state.score.LAN} - ${state.score.PRE} ${TEAM_AWAY.name}`;
}
// Two fixed zones: commentary clipped to the left zone, scorers in the right zone, divider between.
export function drawTicker(ctx, state) {
  ctx.fillStyle = '#04121c'; ctx.fillRect(0, 650, 1280, 34);
  ctx.fillStyle = '#ff5d47'; ctx.beginPath(); ctx.arc(20, 667, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'left'; ctx.fillText('LIVE', 30, 671);
  ctx.font = '14px Arial'; ctx.fillStyle = '#e8f6ff';
  ctx.fillText(clipText(ctx, state.commentary || '', 690), 74, 672);
  ctx.strokeStyle = 'rgba(255,209,102,0.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(782, 656); ctx.lineTo(782, 678); ctx.stroke();
  const scorerText = (state.scorers || []).map((s) => `${s.team} #${s.number} ${s.minute}'`).join('  ·  ');
  if (scorerText) {
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'right';
    ctx.fillText(clipText(ctx, scorerText, 470), 1268, 671);
  }
}
// Headline as a lower-third above the ticker: clear of the boards and the top crowd.
export function drawHeadline(ctx, state) {
  if (!state.headline) return;
  ctx.fillStyle = 'rgba(4,18,28,0.92)'; ctx.fillRect(340, 560, 600, 46);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.strokeRect(340, 560, 600, 46);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 23px Arial'; ctx.textAlign = 'center';
  ctx.fillText(state.headline.text, 640, 585);
  ctx.fillStyle = '#ffffff'; ctx.font = '13px Arial'; ctx.fillText(state.headline.sub || '', 640, 601);
}
export function drawBanner(ctx, state) {
  if (!state.banner) return;
  const big = state.banner.text === 'GOAL!' || state.banner.text === 'FULL TIME';
  ctx.textAlign = 'center';
  if (big) {
    // A broadcast flash panel, narrower than the old slab, so the pitch stays in the moment.
    ctx.fillStyle = 'rgba(4,18,28,0.94)';
    ctx.fillRect(380, 292, 520, 106);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.strokeRect(380, 292, 520, 106);
    ctx.fillStyle = '#12c9b8'; ctx.fillRect(380, 292, 520, 6);
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 58px Arial';
    ctx.fillText(state.banner.text, 640, 356);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 19px Arial';
    // The GOAL banner always renders the score from live state, never a stored string.
    ctx.fillText(state.banner.text === 'GOAL!' ? scoreLine(state) : (state.banner.sub || ''), 640, 386);
  } else {
    ctx.fillStyle = 'rgba(4,18,28,0.9)';
    ctx.fillRect(380, 606, 520, 40);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.strokeRect(380, 606, 520, 40);
    ctx.fillStyle = '#ffd166';
    const bannerText = `${state.banner.text} — ${state.banner.sub || ''}`;
    let bannerSize = 19;
    ctx.font = `bold ${bannerSize}px Arial`;
    while (bannerSize > 12 && ctx.measureText(bannerText).width > 500) { bannerSize -= 1; ctx.font = `bold ${bannerSize}px Arial`; }
    ctx.fillText(bannerText, 640, 632);
  }
}
