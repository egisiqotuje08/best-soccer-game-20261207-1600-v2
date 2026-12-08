// Broadcast camera projection: logical pitch coordinates to screen space with a gentler cup-final lens.
// Gameplay remains flat. Rendering adds just enough depth for ball height, player scale and goal depth,
// while preserving instant whole-pitch readability in a 768px contact sheet.
import { PITCH } from './config.js';

const TOP_Y = 112;   // far touchline: high enough for stands and LED boards, not pinched
const BOT_Y = 616;   // near touchline: keeps the whole pitch and both goals inside frame
const CX = 640;

export function depthT(y) {
  return Math.max(-0.04, Math.min(1.04, (y - PITCH.y) / PITCH.height));
}

export function scaleXAt(t) {
  // Small perspective spread: far touchline only slightly narrower, avoiding the old steep skew.
  return 0.94 + 0.10 * t;
}

export function figureScale(t) {
  // Bigger crafted figures that read instantly at 768px sheet width, while near-side players
  // still never swamp the pitch. Raised baseline + spread for a stronger near-to-far read.
  return 1.04 + 0.36 * t;
}

export function proj(x, y) {
  const t = depthT(y);
  const easedY = Math.pow(Math.max(0, t), 1.035);
  return {
    x: CX + (x - CX) * scaleXAt(t),
    y: TOP_Y + (BOT_Y - TOP_Y) * easedY,
    s: figureScale(t),
    t,
  };
}

// A logical straight segment as a screen polyline. Sampling keeps projected verticals smooth.
export function projLine(ctx, x1, y1, x2, y2, steps = 10) {
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const p = proj(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
}

export function projRectPath(ctx, x, y, w, h) {
  // One continuous subpath: moveTo only at the very first point, so clip() and
  // fill() see the full rectangle instead of four zero-area open segments.
  ctx.beginPath();
  const corners = [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
  let first = true;
  for (let e = 0; e < 4; e++) {
    const [x1, y1] = corners[e], [x2, y2] = corners[e + 1];
    for (let i = 0; i <= 10; i++) {
      if (e > 0 && i === 0) continue;
      const f = i / 10;
      const p = proj(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f);
      if (first) { ctx.moveTo(p.x, p.y); first = false; } else ctx.lineTo(p.x, p.y);
    }
  }
  ctx.closePath();
}