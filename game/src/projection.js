// Broadcast camera projection: logical pitch coordinates to screen space with pseudo-3D depth.
// Gameplay keeps its flat logical coordinates; only drawing passes through this lens, so the
// far touchline sits narrower and higher, the near touchline wider and lower, and every figure
// grows as it comes toward the camera — the depth a floodlit TV picture has.
import { PITCH } from './config.js';

const TOP_Y = 80;    // screen height of the far touchline (LED boards sit above it)
const BOT_Y = 640;   // screen height of the near touchline (sponsor hoardings + strip sit below it)
const CX = 640;

export function depthT(y) {
  return Math.max(-0.06, Math.min(1.06, (y - PITCH.y) / PITCH.height));
}
export function scaleXAt(t) { return 0.86 + 0.24 * t; }
export function figureScale(t) { return 0.80 + 0.58 * t; }
export function proj(x, y) {
  const t = depthT(y);
  return {
    x: CX + (x - CX) * scaleXAt(t),
    y: TOP_Y + (BOT_Y - TOP_Y) * Math.pow(Math.max(0, t), 1.10),
    s: figureScale(t),
    t,
  };
}
// A logical straight segment as a screen polyline (verticals lean under perspective).
export function projLine(ctx, x1, y1, x2, y2, steps = 10) {
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const p = proj(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
}
export function projRectPath(ctx, x, y, w, h) {
  ctx.beginPath();
  projLine(ctx, x, y, x + w, y, 8);
  projLine(ctx, x + w, y, x + w, y + h, 8);
  projLine(ctx, x + w, y + h, x, y + h, 8);
  projLine(ctx, x, y + h, x, y, 8);
  ctx.closePath();
}
