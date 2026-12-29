// Töne und Menümusik, live erzeugt (keine Audiodateien, daher sofort geladen).
let ctx, musicBus, soundBus, noise, timer = null, wantMusic = false, step = 0, nextAt = 0;
let vol = { music: 0.6, sound: 0.8, vibrate: true };

function boot() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  const out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
  musicBus = ctx.createGain(); soundBus = ctx.createGain(); musicBus.connect(out); soundBus.connect(out);
  noise = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  apply(); return true;
}
function apply() {
  if (!ctx) return;
  musicBus.gain.setTargetAtTime(vol.music * 0.34, ctx.currentTime, 0.05);
  soundBus.gain.setTargetAtTime(vol.sound * 0.75, ctx.currentTime, 0.02);
}
function unlock() {
  try { if (!ctx && !boot()) return; if (ctx.state !== 'running') ctx.resume().catch(() => {}); if (wantMusic) startMusic(); } catch { /* ohne Ton spielbar */ }
}
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, unlock, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend().catch(() => {}) : ctx.resume().catch(() => {}); });

function tone(bus, { f, to, at = 0, len = 0.12, type = 'triangle', g = 0.4 }) {
  const t = (bus === musicBus ? 0 : ctx.currentTime) + at, o = ctx.createOscillator(), a = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(a).connect(bus); o.start(t); o.stop(t + len + 0.03);
}
function hiss(bus, t, len, g, freq = 6000) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain();
  s.buffer = noise; f.type = 'highpass'; f.frequency.value = freq;
  a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(a).connect(bus); s.start(t); s.stop(t + len);
}
const N = n => 440 * 2 ** ((n - 69) / 12);
const run = (notes, gap, o) => notes.map((n, i) => ({ f: N(n), at: i * gap, ...o }));
const PAD = [60, 64, 67, 72, 76, 79];
const SOUNDS = {
  tap: () => [{ f: 520, to: 760, len: 0.07, g: 0.25 }], back: () => [{ f: 620, to: 400, len: 0.08, g: 0.22 }],
  tick: () => [{ f: N(69), len: 0.16, type: 'square', g: 0.16 }], go: () => [{ f: N(81), len: 0.4, type: 'square', g: 0.18 }, { f: N(76), len: 0.4, g: 0.3 }],
  good: n => [{ f: N(72 + Math.min(n ?? 0, 7) * 2), len: 0.09, g: 0.34 }, { f: N(79 + Math.min(n ?? 0, 7) * 2), at: 0.06, len: 0.14, g: 0.3 }],
  bad: () => [{ f: 190, to: 90, len: 0.25, type: 'sawtooth', g: 0.22 }], signal: () => [{ f: N(84), len: 0.14, type: 'square', g: 0.16 }],
  pad: n => [{ f: N(PAD[n]), len: 0.3, g: 0.42 }, { f: N(PAD[n] + 12), len: 0.18, g: 0.1 }],
  win: () => run([67, 72, 76, 79, 84], 0.1, { len: 0.28, type: 'square', g: 0.15 }).concat(run([48, 55, 60], 0.18, { len: 0.4, g: 0.35 })),
  lose: () => run([67, 65, 62, 57], 0.17, { len: 0.32, g: 0.32 }), draw: () => run([67, 67, 71], 0.14, { len: 0.25, g: 0.3 }),
  level: () => run([72, 76, 79, 84, 88, 91], 0.075, { len: 0.3, g: 0.3 }), end: () => run([76, 72], 0.12, { len: 0.22, type: 'square', g: 0.14 }),
};
export function play(name, arg) {
  if (!ctx || ctx.state !== 'running' || !vol.sound) return;
  try { for (const n of SOUNDS[name](arg)) tone(soundBus, n); } catch { /* egal */ }
}
export function buzz(ms) { if (vol.vibrate) try { navigator.vibrate?.(ms); } catch { /* egal */ } }

// Menümusik: 8 Takte in Schleife, vorausgeplant damit nichts stottert
const CHORDS = [[48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 69], [41, 60, 65, 69], [48, 60, 64, 67], [43, 59, 62, 67], [41, 57, 60, 65], [43, 59, 62, 65]];
const LEAD = [76, 0, 79, 0, 76, 74, 72, 0, 74, 0, 0, 71, 0, 74, 79, 0, 72, 0, 76, 0, 81, 0, 79, 76, 77, 0, 76, 0, 74, 72, 0, 0,
  76, 0, 79, 0, 84, 83, 79, 0, 83, 0, 0, 79, 0, 74, 71, 0, 72, 0, 77, 0, 81, 0, 77, 0, 79, 77, 74, 0, 71, 0, 74, 0];
const BEAT = 60 / 116 / 2;
function plan() {
  if (ctx.state !== 'running') return;
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
  while (nextAt < ctx.currentTime + 0.5) {
    const c = CHORDS[Math.floor(step / 8) % 8], b = step % 8, t = nextAt, m = o => tone(musicBus, { at: t, ...o });
    if ([0, 3, 6].includes(b)) m({ f: N(c[0]), len: 0.24, g: 0.5 });
    if (b % 2) m({ f: N(c[1 + ((b - 1) / 2) % 3]), len: 0.14, type: 'square', g: 0.07 });
    if (LEAD[step % 64]) m({ f: N(LEAD[step % 64]), len: 0.24, g: 0.26 });
    if (b === 0 || b === 4) m({ f: 150, to: 45, len: 0.13, type: 'sine', g: 0.6 });
    hiss(musicBus, t, b === 2 || b === 6 ? 0.12 : 0.03, b === 2 || b === 6 ? 0.16 : 0.06, b === 2 || b === 6 ? 2500 : 7000);
    step++; nextAt += BEAT;
  }
}
function startMusic() { if (timer || !ctx) return; step = 0; nextAt = 0; plan(); timer = setInterval(plan, 120); apply(); }
export function music(on) {
  wantMusic = on;
  if (on) { startMusic(); return; }
  clearInterval(timer); timer = null;
  if (ctx) { musicBus.gain.cancelScheduledValues(ctx.currentTime); musicBus.gain.setTargetAtTime(0, ctx.currentTime, 0.08); }
}
export function setAudio(settings) { vol = { ...vol, ...settings }; if (timer || !ctx) apply(); else soundBus.gain.setTargetAtTime(vol.sound * 0.75, ctx.currentTime, 0.02); }
export const audioState = () => ({ state: ctx?.state ?? 'none', playing: !!timer });
