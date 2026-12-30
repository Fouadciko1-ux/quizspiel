import { num } from '../i18n.js';
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORS = ['#ff3b4e', '#2747ff', '#ffd12e', '#1fcfc4', '#ff6fb5', '#fff'];

/** Konfetti (Sieg) auf eigener Zeichenfläche, die sich danach selbst entfernt */
export function confetti(host, amount = 130) {
  if (calm()) return;
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
  cv.className = 'confetti'; host.append(cv);
  const w = host.clientWidth, h = host.clientHeight; cv.width = w * dpr; cv.height = h * dpr; g.scale(dpr, dpr);
  const bits = Array.from({ length: amount }, (_, i) => {
    const left = i % 2, a = (left ? -65 : -115) * Math.PI / 180 + (Math.random() - 0.5) * 0.9, v = (0.55 + Math.random() * 0.75) * Math.min(h, 900);
    return { x: left ? -5 : w + 5, y: h * 0.62, vx: Math.cos(a) * v * 0.9, vy: Math.sin(a) * v, r: Math.random() * 7, s: 6 + Math.random() * 8, c: COLORS[i % 6], round: i % 5 === 0 };
  });
  let last = performance.now(), age = 0;
  const frame = now => {
    const dt = Math.min(0.033, (now - last) / 1000); last = now; age += dt; g.clearRect(0, 0, w, h);
    for (const b of bits) {
      b.vy += 900 * dt; b.vx *= 1 - 0.9 * dt; b.vy *= 1 - 0.7 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += dt * 6;
      g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.scale(1, Math.cos(b.r * 1.7)); g.fillStyle = b.c;
      if (b.round) { g.beginPath(); g.arc(0, 0, b.s / 2, 0, 7); g.fill(); } else g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * 0.66);
      g.restore();
    }
    if (age < 3.6 && cv.isConnected) requestAnimationFrame(frame); else cv.remove();
  };
  requestAnimationFrame(frame);
}
export function countUp(el, to, ms = 700, format = num) {
  if (calm() || !to) { el.textContent = format(to); return; }
  const t0 = performance.now();
  const f = now => { const p = Math.min(1, (now - t0) / ms); el.textContent = format(Math.round(to * (1 - (1 - p) ** 3))); if (p < 1 && el.isConnected) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
export function floatText(host, text, cls = '') {
  const el = document.createElement('b'); el.className = 'float ' + cls; el.textContent = text; host.append(el); setTimeout(() => el.remove(), 800);
}
/** Reagiert schon beim Berühren (nicht erst beim Loslassen) und per Tastatur. */
export function onTap(el, fn) {
  el.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); fn(e); });
  el.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); fn(e); } });
}
