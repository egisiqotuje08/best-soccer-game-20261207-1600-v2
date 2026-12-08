// Match officials for LANEWARD: the referee tracking play and the two linesmen
// holding the offside lines, flags raised when the call is made.

import { PITCH } from './config.js';
import { offsideLineX } from './state.js';

function drawOfficialFigure(ctx, x, y, time, flagUp) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 16, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14181d'; ctx.fillRect(x - 7, y + 2, 14, 8);
  ctx.beginPath(); ctx.roundRect(x - 10, y - 11, 20, 15, 5); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(x + 3, y - 8, 4, 5); // card pocket
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(x, y - 15, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x, y - 17, 5, Math.PI, Math.PI * 2); ctx.fill();
  if (flagUp !== undefined) {
    // Linesman's chequered flag: raised straight up when the offside call is made.
    const fx = x + 12, topY = flagUp ? y - 30 : y - 8;
    ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(fx, y + 4); ctx.lineTo(fx, topY); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(fx, topY, 11, 7);
    ctx.fillStyle = '#ff5d47'; ctx.fillRect(fx, topY, 5.5, 3.5); ctx.fillRect(fx + 5.5, topY + 3.5, 5.5, 3.5);
  }
}
export function drawOfficials(ctx, state, time) {
  const ref = state.referee;
  drawOfficialFigure(ctx, ref.x, ref.y, time);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center';
  ctx.fillText('REF', ref.x, ref.y + 26);
  const lanLine = offsideLineX(state, 'LAN'), preLine = offsideLineX(state, 'VES');
  drawOfficialFigure(ctx, lanLine, PITCH.y + 16, time, state.phase === 'offside' && state.offsideCall && state.offsideCall.team === 'LAN');
  drawOfficialFigure(ctx, preLine, PITCH.y + PITCH.height - 16, time, state.phase === 'offside' && state.offsideCall && state.offsideCall.team === 'VES');
}
