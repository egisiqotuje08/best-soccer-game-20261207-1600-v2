// On-pitch rendering for LANEWARD: striped kits, the spinning ball with its trail,
// passing lanes, the offside line, officials and rain. Broadcast HUD lives elsewhere.

import { BALL, PITCH, TEAM_AWAY, TEAM_HOME, clamp } from './config.js';
import { ballOwner, offsideLineX } from './state.js';
import { visibleLanes } from './passing.js';

export function drawPlayer(ctx, p, state, time) {
  ctx.save();
  ctx.translate(p.x, p.y); ctx.scale(1.12, 1.12); ctx.translate(-p.x, -p.y);
  const team = p.team === 'LAN' ? TEAM_HOME : TEAM_AWAY;
  const isGk = p.role === 'GK';
  const shirt = isGk ? (p.team === 'LAN' ? '#ffd166' : '#7c5cff') : team.shirt;
  const shirtDark = isGk ? (p.team === 'LAN' ? '#d9a514' : '#5a3fd6') : team.shirtDark;
  const skin = ['#f2c79b', '#e0ac82', '#c98a5e', '#8a5a3b'][(p.number * 2) % 4];
  const hair = ['#2b2118', '#4a3220', '#6e4f2a', '#151312', '#8a8d91'][p.number % 5];
  const bounce = p.celebrate > 0 ? 4 + Math.abs(Math.sin(time * 10 + p.number)) * 7 : 0;
  const speed = Math.hypot(p.vx, p.vy);
  const runPhase = time * 11 + p.number * 1.7;
  const stride = speed > 20 ? Math.sin(runPhase) * 6 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.34)'; ctx.beginPath(); ctx.ellipse(p.x + 5, p.y + 21, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (p.dive) {
    // Goalkeeper at full stretch: body horizontal, gloved arms reaching for the ball.
    const dir = p.diveDir || 1;
    ctx.strokeStyle = shirt; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + dir * 36, p.y - 22); ctx.stroke();
    ctx.strokeStyle = '#f2c79b'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(p.x + dir * 32, p.y - 20); ctx.lineTo(p.x + dir * 54, p.y - 36); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x + dir * 56, p.y - 37, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = team.shorts; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - dir * 26, p.y + 12); ctx.stroke();
    ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(p.x + dir * 13, p.y - 12, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center'; ctx.fillText('GK', p.x, p.y + 30);
    ctx.restore();
    return;
  }
  // Legs with a run cycle and team socks, then shorts, a striped torso, head and a big number.
  ctx.strokeStyle = skin; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(p.x - 5, p.y + 8 - bounce); ctx.lineTo(p.x - 6 + stride, p.y + 14 - bounce); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x + 5, p.y + 8 - bounce); ctx.lineTo(p.x + 6 - stride, p.y + 14 - bounce); ctx.stroke();
  ctx.strokeStyle = team.socks; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(p.x - 6 + stride, p.y + 13 - bounce); ctx.lineTo(p.x - 6 + stride * 1.2, p.y + 19 - bounce); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x + 6 - stride, p.y + 13 - bounce); ctx.lineTo(p.x + 6 - stride * 1.2, p.y + 19 - bounce); ctx.stroke();
  ctx.fillStyle = team.shorts; ctx.fillRect(p.x - 11, p.y + 2 - bounce, 22, 9);
  ctx.fillStyle = shirt;
  ctx.beginPath(); ctx.roundRect(p.x - 14, p.y - 15 - bounce, 28, 19, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(8,30,40,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  // Three kit stripes down the torso so the shirt reads as a kit, not a plain block.
  ctx.fillStyle = shirtDark;
  for (const sx of [-9, -2, 5]) ctx.fillRect(p.x + sx, p.y - 14 - bounce, 4, 17);
  ctx.fillStyle = team.trim; ctx.fillRect(p.x - 14, p.y - 15 - bounce, 28, 3); // club collar trim
  // Side shading + sleeves + swinging arms: the kit reads as a player, not a block.
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(p.x + (Math.cos(p.facing) >= 0 ? -14 : 7), p.y - 14 - bounce, 7, 17);
  const swing = Math.sin(runPhase) * Math.min(1, speed / 180) * 3;
  ctx.fillStyle = shirtDark;
  ctx.fillRect(p.x - 17, p.y - 14 - bounce, 5, 8); ctx.fillRect(p.x + 12, p.y - 14 - bounce, 5, 8);
  if (p.celebrate <= 0) {
    ctx.strokeStyle = skin; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x - 15, p.y - 7 - bounce); ctx.lineTo(p.x - 18, p.y + 2 - bounce + swing); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x + 15, p.y - 7 - bounce); ctx.lineTo(p.x + 18, p.y + 2 - bounce - swing); ctx.stroke();
  }
  ctx.fillStyle = '#14181d';
  ctx.beginPath(); ctx.arc(p.x - 6 + stride * 1.2, p.y + 20 - bounce, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(p.x + 6 - stride * 1.2, p.y + 20 - bounce, 2.6, 0, Math.PI * 2); ctx.fill();
  if (p.celebrate > 0) {
    // Arms thrown skyward: the goal celebration reads even in a still frame.
    ctx.strokeStyle = skin; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x - 10, p.y - 10 - bounce); ctx.lineTo(p.x - 20, p.y - 26 - bounce); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x + 10, p.y - 10 - bounce); ctx.lineTo(p.x + 20, p.y - 26 - bounce); ctx.stroke();
  }
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(p.x, p.y - 20 - bounce, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(p.x, p.y - 23 - bounce, 6.8, Math.PI, Math.PI * 2); ctx.fill();
  ctx.font = 'bold 17px Arial'; ctx.textAlign = 'center';
  ctx.strokeStyle = '#10222e'; ctx.lineWidth = 4;
  ctx.strokeText(String(p.number), p.x, p.y - 1 - bounce);
  ctx.fillStyle = team.number; ctx.fillText(String(p.number), p.x, p.y - 1 - bounce);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 5 - bounce); ctx.lineTo(p.x + Math.cos(p.facing) * 24, p.y - 5 - bounce + Math.sin(p.facing) * 24); ctx.stroke();
  if (p.id === state.activeId && p.team === 'LAN') {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 27, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(p.x, p.y - 36); ctx.lineTo(p.x - 7, p.y - 45); ctx.lineTo(p.x + 7, p.y - 45); ctx.fill();
  }
  if (p.hasBall || p.id === state.activeId || p.stamina < 75) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(p.x - 19, p.y + 26, 38, 6);
    ctx.fillStyle = p.stamina > 30 ? '#7CFC9B' : '#ff5d47'; ctx.fillRect(p.x - 19, p.y + 26, 38 * (p.stamina / 100), 6);
  }
  // The press is a visible mechanic: a defender closing the carrier wears a red ring.
  const owner = ballOwner(state);
  if (owner && owner.team !== p.team && p.role !== 'GK' && state.phase === 'play' && Math.hypot(p.x - owner.x, p.y - owner.y) < 42) {
    ctx.beginPath(); ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
    ctx.setLineDash([6, 5]); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,93,71,0.95)'; ctx.stroke(); ctx.setLineDash([]);
    ctx.font = 'bold 11px Arial'; ctx.fillStyle = '#ff5d47'; ctx.textAlign = 'center';
    ctx.fillText('PRESS', p.x, p.y - 34);
  }
  ctx.restore();
}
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
  if (state.setPiece) return; // set pieces suspend offside: the line would only mislead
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
// Rain over Laneward Park: diagonal streaks and splashes, toggled with T and priced into the physics.
export function drawRain(ctx, state, time) {
  if (state.weather !== 'rain') return;
  ctx.fillStyle = 'rgba(10,22,44,0.12)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.strokeStyle = 'rgba(190,220,255,0.42)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 240; i++) {
    const speed = 540 + (i % 5) * 95;
    const x = ((i * 197.3 + time * speed * 0.32) % 1400) - 60;
    const y = ((i * 89.7 + time * speed) % 780) - 30;
    ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 13);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,230,255,0.35)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 42; i++) {
    const phase = (time * 2.2 + i * 0.37) % 1;
    const sx = 110 + ((i * 263.7) % 1060), sy = 126 + ((i * 173.3) % 480);
    ctx.beginPath(); ctx.ellipse(sx, sy, 2 + phase * 6, 1 + phase * 2.4, 0, 0, Math.PI * 2); ctx.stroke();
  }
}
