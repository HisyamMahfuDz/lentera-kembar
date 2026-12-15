// Tiny WebAudio synth: no audio files, no network. Created lazily on the
// first user gesture so browsers never block it.
let ctx = null;
let muted = false;

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.16, when = 0, slideTo = null) {
  if (muted) return;
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + when;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.08),
  found: (combo = 1) => {
    const base = 523 * Math.pow(1.059, Math.min(combo - 1, 7));
    tone(base, 0.14, 'sine', 0.18);
    tone(base * 1.5, 0.2, 'sine', 0.16, 0.07);
    tone(base * 2, 0.26, 'triangle', 0.1, 0.14);
  },
  wrong: () => tone(196, 0.22, 'sawtooth', 0.07, 0, 130),
  hint: () => { tone(880, 0.16, 'sine', 0.12); tone(1174, 0.22, 'sine', 0.12, 0.1); },
  win: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.16, i * 0.13)),
  lose: () => [392, 349, 311, 262].forEach((f, i) => tone(f, 0.32, 'triangle', 0.14, i * 0.16)),
  star: (i) => tone(784 * Math.pow(1.26, i), 0.34, 'sine', 0.18),
};
