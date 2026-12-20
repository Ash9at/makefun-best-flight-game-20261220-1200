// Small WebAudio voices: burner roar, canvas creak, the soft thud of a bag
// finding the green. All synthesized, no files, starts on first keypress.
let ctx = null, burnerGain = null;

export function ensureAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 420;
    burnerGain = ctx.createGain(); burnerGain.gain.value = 0;
    src.connect(filter).connect(burnerGain).connect(ctx.destination);
    src.start();
  } catch { ctx = null; }
}

export function setBurner(on) {
  if (ctx && burnerGain) burnerGain.gain.linearRampToValueAtTime(on ? 0.16 : 0, ctx.currentTime + 0.12);
}

export function thud(good) {
  if (!ctx) return;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.frequency.setValueAtTime(good ? 220 : 90, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.25);
  gain.gain.setValueAtTime(0.22, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
  osc.connect(gain).connect(ctx.destination);
  osc.start(); osc.stop(ctx.currentTime + 0.32);
  if (good) [523, 659, 784].forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f; g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.09);
    g.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + i * 0.09 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.09 + 0.4);
    o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + i * 0.09); o.stop(ctx.currentTime + i * 0.09 + 0.45);
  });
}
