// Frame composition for LANEWARD: pitch, players, crowd, then the broadcast HUD stack.
// Each layer is drawn by its own module; this file only decides the order.

import { drawCrowd } from './crowd.js';
import { drawPitch } from './pitch-render.js';
import { drawPlayer } from './players-render.js';
import { drawLanes, drawOffsideLine } from './lanes-render.js';
import { drawOfficials } from './officials-render.js';
import { drawRain } from './pitch-render.js';
import { drawBall } from './ball-render.js';
import { drawScoreboard } from './hud-scorebug.js';
import { drawHud, drawPlayerCard, drawRadar, drawTicker } from './hud-panels.js';
import { drawBanner, drawFullTime, drawHeadline, drawMenu } from './hud-screens.js';

export { drawPitch };
export function renderFrame(ctx, state, input, time) {
  drawPitch(ctx, state);
  drawLanes(ctx, state);
  drawOffsideLine(ctx, state);
  const sorted = state.players.filter((p) => !p.sentOff).sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, state, time);
  drawOfficials(ctx, state, time);
  drawBall(ctx, state);
  drawCrowd(ctx, state, time);
  drawRain(ctx, state, time);
  drawScoreboard(ctx, state);
  drawHud(ctx, state, input);
  drawPlayerCard(ctx, state);
  drawRadar(ctx, state);
  drawTicker(ctx, state);
  drawHeadline(ctx, state);
  if (state.phase === 'menu') drawMenu(ctx, state);
  else if (state.phase === 'fulltime') drawFullTime(ctx, state);
  else drawBanner(ctx, state);
  if (state.paused && state.phase === 'play') {
    ctx.fillStyle = 'rgba(4,18,28,0.8)'; ctx.fillRect(490, 320, 300, 80);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 34px Arial'; ctx.textAlign = 'center'; ctx.fillText('PAUSED', 640, 370);
  }
}
