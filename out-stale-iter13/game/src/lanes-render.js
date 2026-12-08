// Tactical overlays for LANEWARD: the passing lanes a carrier can use and the offside
// line tracking the second-last defender — the two reads that shape every move.

import { PITCH, clamp } from './config.js';
import { ballOwner, offsideLineX } from './state.js';
import { visibleLanes } from './passing.js';

export function drawLanes(ctx, state) {
  const owner = ballOwner(state);
  if (!owner || owner.team !== 'LAN' || state.phase !== 'play') return;
  for (const lane of visibleLanes(state, owner)) {
    ctx.strokeStyle = lane.openness > 0.55 ? 'rgba(124,252,155,0.85)' : 'rgba(255,209,102,0.65)';
    ctx.lineWidth = 4.5; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(owner.x, owner.y); ctx.lineTo(lane.lead.x, lane.lead.y); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(lane.lead.x, lane.lead.y, 12, 0, Math.PI * 2); ctx.stroke();
  }
  if (state.combo.ribbon.length > 1) {
    ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 7; ctx.beginPath();
    state.combo.ribbon.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)); ctx.stroke();
  }
}
// The offside line tracks the second-last defender while a team attacks; the flag decides the rest.
export function drawOffsideLine(ctx, state) {
  if (state.setPiece || state.netRipple) return; // set pieces and goal moments suspend offside
  const owner = ballOwner(state);
  const shooter = state.players.find((p) => p.id === state.ball.shotBy);
  const attacking = owner ? owner.team : shooter ? shooter.team : state.lastTouch;
  const inAttackingHalf = attacking === 'LAN' ? state.ball.x > 640 : state.ball.x < 640;
  if (!inAttackingHalf && state.phase !== 'offside') return;
  const lineX = state.phase === 'offside' && state.offsideCall ? state.offsideCall.x : offsideLineX(state, attacking);
  ctx.strokeStyle = state.phase === 'offside' ? 'rgba(255,93,71,0.95)' : 'rgba(255,209,102,0.8)';
  ctx.lineWidth = 3; ctx.setLineDash([10, 7]);
  ctx.beginPath(); ctx.moveTo(lineX, PITCH.y); ctx.lineTo(lineX, PITCH.y + PITCH.height); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = state.phase === 'offside' ? '#ff5d47' : '#ffd166';
  ctx.beginPath(); ctx.moveTo(lineX, PITCH.y - 2); ctx.lineTo(lineX - 7, PITCH.y - 12); ctx.lineTo(lineX + 7, PITCH.y - 12); ctx.fill();
  ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4,18,28,0.75)'; const labelX = clamp(lineX, PITCH.x + 46, 985);
  ctx.fillRect(labelX - 42, PITCH.y + PITCH.height - 22, 84, 16);
  ctx.fillStyle = state.phase === 'offside' ? '#ff5d47' : '#ffd166';
  ctx.fillText(state.phase === 'offside' ? 'OFFSIDE' : 'OFFSIDE LINE', labelX, PITCH.y + PITCH.height - 10);
}
