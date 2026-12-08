// Player rendering for LANEWARD: striped kits with club trim, run-cycle legs and arms,
// the keeper's full-stretch dive, celebration poses and the visible press ring.

import { TEAM_AWAY, TEAM_HOME } from './config.js';
import { ballOwner } from './state.js';

export function drawPlayer(ctx, p, state, time) {
  ctx.save();
  const depth = 1.0 + ((p.y - 116) / 500) * 0.24; // far touchline reads smaller than the near one
  ctx.translate(p.x, p.y); ctx.scale(depth, depth); ctx.translate(-p.x, -p.y);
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
  if (p.feintTimer > 0) {
    // Feint burst: speed lines trail the carrier as he sells the dummy.
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (const off of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(p.x - Math.cos(p.facing) * 16 - Math.sin(p.facing) * off, p.y - Math.sin(p.facing) * 16 + Math.cos(p.facing) * off);
      ctx.lineTo(p.x - Math.cos(p.facing) * 34 - Math.sin(p.facing) * off, p.y - Math.sin(p.facing) * 34 + Math.cos(p.facing) * off);
      ctx.stroke();
    }
  }
  if (p.stumble > 0) {
    // Beaten by the feint: stars circle the presser while he recovers.
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 3; i++) {
      const a = time * 7 + (i / 3) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * 11, p.y - 30 + Math.sin(a) * 3.4, 2.4, 0, Math.PI * 2); ctx.fill();
    }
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
