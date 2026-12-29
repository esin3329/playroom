// 외부 음원 없이 Web Audio로 모든 효과음과 배경음을 합성한다.
let ctx, master, sfxBus, musicBus, noiseBuf, reverb;
const prefs = (() => { try { return JSON.parse(localStorage.getItem('playroom.audio')) ?? {}; } catch { return {}; } })();
export const volume = { sfx: prefs.sfx ?? 0.8, music: prefs.music ?? 0.5 };

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext ?? window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createDynamicsCompressor();
  master.threshold.value = -14;
  master.connect(ctx.destination);
  sfxBus = ctx.createGain(); musicBus = ctx.createGain();
  sfxBus.connect(master); musicBus.connect(master);
  setVolume({});
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  reverb = ctx.createConvolver();
  const ir = ctx.createBuffer(2, ctx.sampleRate * 2.2, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const b = ir.getChannelData(c);
    for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * (1 - i / b.length) ** 3;
  }
  reverb.buffer = ir;
  const wet = ctx.createGain(); wet.gain.value = 0.35;
  reverb.connect(wet).connect(master);
  document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else ctx.resume(); });
  return ctx;
}
export function setVolume(v) {
  Object.assign(volume, v);
  try { localStorage.setItem('playroom.audio', JSON.stringify(volume)); } catch { /* 저장소 차단 */ }
  if (sfxBus) { sfxBus.gain.value = volume.sfx; musicBus.gain.value = volume.music * 0.6; }
}
export const audio = () => ctx;

function out(o) {
  const bus = o.music ? musicBus : sfxBus;
  let head = bus;
  if (o.pan !== undefined) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); p.connect(bus); head = p; }
  const g = ctx.createGain(); g.connect(head);
  if (o.wet) { const s = ctx.createGain(); s.gain.value = o.wet * (o.music ? volume.music : volume.sfx); g.connect(s).connect(reverb); }
  return g;
}
/** 한 음. f: 주파수, to: 글라이드 목표, d: 길이, a: 어택, v: 음량 */
export function tone(o) {
  if (!ctx || o.v <= 0.0005) return;
  const t = Math.max(ctx.currentTime, o.at ?? ctx.currentTime) + (o.delay ?? 0), d = o.d ?? 0.2, v = o.v ?? 0.2;
  const osc = ctx.createOscillator(); osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t + d);
  const g = out(o);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + (o.a ?? 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  let node = osc;
  if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; node.connect(f); node = f; }
  node.connect(g); osc.start(t); osc.stop(t + d + 0.05);
}
/** 잡음 버스트. ft: 필터 종류, f→to: 필터 주파수 */
export function noise(o) {
  if (!ctx || o.v <= 0.0005) return;
  const t = Math.max(ctx.currentTime, o.at ?? ctx.currentTime) + (o.delay ?? 0), d = o.d ?? 0.2;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = o.ft ?? 'bandpass'; f.Q.value = o.q ?? 1;
  f.frequency.setValueAtTime(o.f ?? 1000, t);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + d);
  const g = out(o);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.v ?? 0.2, t + (o.a ?? 0.004));
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(f).connect(g); s.start(t, Math.random()); s.stop(t + d + 0.05);
}
/** 계속 울리는 소리. set(음량, 주파수)로 조절한다. */
export function drone({ type = 'sawtooth', f = 50, lp = 200, isNoise = false, music = false }) {
  if (!ctx) return { set() {}, stop() {} };
  const src = isNoise ? ctx.createBufferSource() : ctx.createOscillator();
  if (isNoise) { src.buffer = noiseBuf; src.loop = true; } else { src.type = type; src.frequency.value = f; }
  const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp;
  const g = ctx.createGain(); g.gain.value = 0;
  src.connect(fl).connect(g).connect(music ? musicBus : sfxBus); src.start();
  return {
    set(v, freq) { g.gain.setTargetAtTime(v, ctx.currentTime, 0.08); if (freq) (isNoise ? fl.frequency : src.frequency).setTargetAtTime(freq, ctx.currentTime, 0.08); },
    stop() { g.gain.setTargetAtTime(0, ctx.currentTime, 0.1); src.stop(ctx.currentTime + 0.6); },
  };
}
/** 스텝 시퀀서. onStep(step, time)이 각 16분음표마다 호출된다. */
export function sequencer(bpm, onStep) {
  if (!ctx) return { stop() {}, bpm() {} };
  let step = 0, next = ctx.currentTime + 0.1, tempo = bpm;
  const id = setInterval(() => {
    if (ctx.state !== 'running') return;
    if (next < ctx.currentTime - 0.3) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + 0.18) { onStep(step++, next); next += 60 / tempo / 4; }
  }, 50);
  return { stop() { clearInterval(id); }, bpm(b) { tempo = b; } };
}
