// Tiny WebAudio synth: soft marimba-ish blips, pickup chimes, quest fanfares
// and a gentle wave wash. No audio files, everything is generated.

let ctx = null;
let muted = false;
let master = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startWaves();
  } catch { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur = 0.16, type = 'sine', vol = 0.22, when = 0, slide = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export const sfx = {
  step() { tone(180 + Math.random() * 60, 0.06, 'triangle', 0.045); },
  talk() { tone(660, 0.09, 'sine', 0.14); tone(880, 0.11, 'sine', 0.12, 0.07); },
  pickup() { tone(784, 0.12, 'sine', 0.18); tone(1175, 0.18, 'sine', 0.16, 0.08); },
  chop() { tone(140, 0.09, 'square', 0.1, 0, -70); },
  splash() { tone(420, 0.22, 'sine', 0.12, 0, -260); },
  craft() { [523, 659, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.18, i * 0.1)); },
  questDone() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.26, 'sine', 0.2, i * 0.12)); },
  discover() { tone(988, 0.2, 'sine', 0.16); tone(1319, 0.3, 'sine', 0.14, 0.1); },
  denied() { tone(220, 0.16, 'sawtooth', 0.07, 0, -60); },
  finale() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.42, 'sine', 0.2, i * 0.16)); },
};

function startWaves() {
  if (!ctx) return;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 480;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
}
