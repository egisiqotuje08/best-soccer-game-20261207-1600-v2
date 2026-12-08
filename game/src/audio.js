// Procedural sound with WebAudio: kicks, whistles and crowd swell, no audio files needed.
export function createAudio() { return { ctx: null, enabled: false }; }
export function unlockAudio(audio) {
  if (audio.ctx) { audio.ctx.resume(); return; }
  try { audio.ctx = new (window.AudioContext || window.webkitAudioContext)(); audio.enabled = true; } catch { audio.enabled = false; }
}
function tone(audio, freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  if (!audio.enabled) return;
  const t = audio.ctx.currentTime, osc = audio.ctx.createOscillator(), g = audio.ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(audio.ctx.destination); osc.start(t); osc.stop(t + dur);
}
export function playKick(audio, power = 0.5) { tone(audio, 110 + power * 60, 0.09, 'triangle', 0.12, -60); }
export function playWhistle(audio) { tone(audio, 2200, 0.16, 'square', 0.03); setTimeout(() => tone(audio, 2200, 0.2, 'square', 0.03), 180); }
export function playGoalCrowd(audio) { for (let i = 0; i < 6; i++) setTimeout(() => tone(audio, 300 + Math.random() * 500, 0.35, 'sawtooth', 0.02, 200), i * 70); }
export function playPass(audio) { tone(audio, 180, 0.06, 'triangle', 0.06, -40); }
