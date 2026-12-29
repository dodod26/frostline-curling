// Small WebAudio rink sounds, all synthesized: the release slide, the
// granite clack scaled by impact, brush swish while sweeping, and a
// soft chime when an end is scored. No audio files, works offline.

let ctx = null;
let master = null;
let sweepGain = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);

  // Looping filtered noise for the brush; gain rides the sweep input.
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 2600;
  filter.Q.value = 0.7;
  sweepGain = ctx.createGain();
  sweepGain.gain.value = 0;
  noise.connect(filter).connect(sweepGain).connect(master);
  noise.start();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

export function setSweeping(active) {
  if (!ctx || !sweepGain) return;
  sweepGain.gain.setTargetAtTime(active ? 0.16 : 0, ctx.currentTime, 0.05);
}

function tone(freq, seconds, gain, type = 'sine', slideTo = null) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
  env.gain.setValueAtTime(gain, ctx.currentTime);
  env.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  osc.connect(env).connect(master);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

export function playRelease() {
  tone(190, 0.35, 0.05, 'triangle', 120);
}

export function playClack(impact) {
  const strength = Math.min(1, impact / 260);
  tone(1250 + strength * 700, 0.09, 0.05 + strength * 0.22, 'sine', 700);
  tone(340, 0.06, 0.03 + strength * 0.1, 'triangle', 210);
}

export function playScore(points) {
  for (let i = 0; i < Math.min(4, points); i++) {
    setTimeout(() => tone(523 * Math.pow(1.335, i), 0.4, 0.08, 'sine'), i * 130);
  }
}

export function playWhistle() {
  tone(2100, 0.28, 0.04, 'sine', 2350);
}
