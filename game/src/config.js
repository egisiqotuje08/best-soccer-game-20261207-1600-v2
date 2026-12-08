// LANEWARD match constants: pitch geometry, kits, formations, difficulty levels.
export const VIEW = { width: 1280, height: 720 };
export const PITCH = { x: 96, y: 116, width: 1088, height: 500, goalMouth: 92, goalDepth: 26 };
export const MATCH_SECONDS = 180; // two 90-second halves, shown as a 90:00 clock
export const TEAM_HOME = { key: 'LAN', name: 'Laneward FC', short: 'LAN', shirt: '#0fb5a8', shirtDark: '#078478', shorts: '#083b4c', socks: '#e8fff9', number: '#ffffff' };
export const TEAM_AWAY = { key: 'PRE', name: 'Pressford United', short: 'PRE', shirt: '#ff5d47', shirtDark: '#d93a26', shorts: '#ffffff', socks: '#ff5d47', number: '#ffffff' };
export const FORMATION_HOME = [
  { role: 'GK', number: 1, x: 0.035, y: 0.50 },
  { role: 'DF', number: 2, x: 0.18, y: 0.14 }, { role: 'DF', number: 4, x: 0.16, y: 0.38 },
  { role: 'DF', number: 5, x: 0.16, y: 0.62 }, { role: 'DF', number: 3, x: 0.18, y: 0.86 },
  { role: 'MF', number: 6, x: 0.34, y: 0.50 }, { role: 'MF', number: 8, x: 0.42, y: 0.30 },
  { role: 'MF', number: 10, x: 0.42, y: 0.70 }, { role: 'MF', number: 7, x: 0.48, y: 0.12 },
  { role: 'MF', number: 11, x: 0.48, y: 0.88 }, { role: 'FW', number: 9, x: 0.58, y: 0.50 },
];
export const FORMATION_AWAY = [
  { role: 'GK', number: 1, x: 0.965, y: 0.50 },
  { role: 'DF', number: 2, x: 0.82, y: 0.14 }, { role: 'DF', number: 4, x: 0.84, y: 0.38 },
  { role: 'DF', number: 5, x: 0.84, y: 0.62 }, { role: 'DF', number: 3, x: 0.82, y: 0.86 },
  { role: 'MF', number: 6, x: 0.66, y: 0.50 }, { role: 'MF', number: 8, x: 0.58, y: 0.30 },
  { role: 'MF', number: 10, x: 0.58, y: 0.70 }, { role: 'MF', number: 7, x: 0.52, y: 0.12 },
  { role: 'MF', number: 11, x: 0.52, y: 0.88 }, { role: 'FW', number: 9, x: 0.42, y: 0.50 },
];
export const DIFFICULTY = {
  1: { name: 'Amateur', aiSpeed: 0.82, pressRange: 120, shotError: 0.16 },
  2: { name: 'Pro', aiSpeed: 0.95, pressRange: 150, shotError: 0.10 },
  3: { name: 'Legend', aiSpeed: 1.06, pressRange: 185, shotError: 0.06 },
};
export const STAMINA = { max: 100, sprintDrain: 16, pressDrain: 22, recover: 7, passRefund: 6, comboRefund: 12 };
export const BALL = { radius: 13, friction: 0.32, passSpeed: 520, shotSpeed: 760, gravity: 900 };
export function pitchPoint(fx, fy) { return { x: PITCH.x + fx * PITCH.width, y: PITCH.y + fy * PITCH.height }; }
export function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
export function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
