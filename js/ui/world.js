// Lebendiger Hintergrund und Übergänge: Lichtpunkte und kleine Blitze in der Tiefe, Funken beim Antippen,
// Farbstimmung je Bildschirm, Bildschirmwechsel mit Richtung. Große Lichtflecken bewegt das CSS (#world).
import { calm } from './fx.js';
const world = document.getElementById('world'), root = document.documentElement;
const back = document.createElement('canvas'), front = document.createElement('canvas'); front.id = 'fx'; world.append(back); document.body.append(front);
const A = back.getContext('2d'), B = front.getContext('2d'), TINT = ['#ffffff', '#8ff6ff', '#ffd9fb', '#ffe58a'];
let W = 0, H = 0, D = 1, dust = [], sparks = [], rush = 0, last = 0, on = false, busy = false;

/* Vorgezeichnete Bildchen: leuchtender Punkt und Blitz, damit das Zeichnen fast nichts kostet */
const stamp = (size, draw) => { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); return c; };
const DOT = TINT.map(c => stamp(48, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, '#fff'); r.addColorStop(0.22, c); r.addColorStop(0.5, c + '55'); r.addColorStop(1, c + '00'); g.fillStyle = r; g.fillRect(0, 0, s, s); }));
const DISC = TINT.map(c => stamp(96, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, c + '30'); r.addColorStop(0.86, c + '4a'); r.addColorStop(0.93, c + '66'); r.addColorStop(1, c + '00'); g.fillStyle = r; g.fillRect(0, 0, s, s); }));
const boltPath = (g, s) => { g.beginPath(); [[.58, .04], [.2, .56], [.46, .56], [.38, .96], [.8, .4], [.54, .4]].forEach(([x, y]) => g.lineTo(x * s, y * s)); g.closePath(); };
const BOLT = ['#ffe27a', '#ffffff'].map(c => stamp(64, (g, s) => { g.shadowColor = c; g.shadowBlur = 9; g.fillStyle = c; g.lineJoin = 'round'; boltPath(g, s); g.fill(); }));

function size() {
  W = innerWidth; H = innerHeight; D = Math.min(1.5, devicePixelRatio || 1);
  for (const c of [back, front]) { c.width = W * D; c.height = H * D; } A.scale(D, D); B.scale(D, D);
  const n = Math.round(Math.min(64, 22 + W * H / 20000));
  dust = Array.from({ length: n }, (_, i) => { const z = 0.25 + Math.random() * 0.75, kind = i % 9 === 0 ? 'bolt' : i % 5 === 0 ? 'disc' : 'dot'; return { x: Math.random() * W, y: Math.random() * H, z, kind, img: kind === 'bolt' ? BOLT[i % 2] : (kind === 'disc' ? DISC : DOT)[i % 4], s: kind === 'disc' ? 26 + 70 * z : kind === 'bolt' ? 11 + 17 * z : 5 + 15 * z * z, t: Math.random() * 9, v: 0.6 + Math.random(), r: Math.random() - 0.5 }; });
  paint(0);
}
function paint(dt) {
  A.clearRect(0, 0, W, H);
  for (const p of dust) {
    p.t += dt; p.y -= dt * (9 + 26 * p.z) * p.v; p.x += dt * (Math.sin(p.t * 0.7) * 9 * p.z + rush * 900 * p.z);
    if (p.y < -60) { p.y = H + 50; p.x = Math.random() * W; } if (p.x < -70) p.x = W + 60; if (p.x > W + 70) p.x = -60;
    A.globalAlpha = p.kind === 'dot' ? 0.35 + 0.55 * Math.abs(Math.sin(p.t * 1.1 * p.v)) : p.kind === 'bolt' ? 0.34 + 0.2 * Math.sin(p.t * 1.7) : 0.75;
    const stretch = 1 + Math.abs(rush) * 5; A.save(); A.translate(p.x, p.y); if (p.kind === 'bolt') A.rotate(p.r + Math.sin(p.t * 0.8) * 0.3); A.drawImage(p.img, -p.s / 2 * stretch, -p.s / 2, p.s * stretch, p.s); A.restore();
  }
  rush *= Math.exp(-dt * 5);
}
function paintSparks(dt) {
  B.clearRect(0, 0, W, H);
  sparks = sparks.filter(s => (s.age += dt) < s.life);
  for (const s of sparks) {
    const k = s.age / s.life;
    if (s.ring) { B.globalAlpha = (1 - k) * 0.9; B.strokeStyle = s.c; B.lineWidth = 5 * (1 - k) + 1; B.beginPath(); B.arc(s.x, s.y, s.ring * (0.3 + 0.9 * (1 - (1 - k) ** 3)), 0, 7); B.stroke(); continue; }
    s.vx *= 1 - 2.6 * dt; s.vy = s.vy * (1 - 2.6 * dt) + 340 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.w * dt;
    B.globalAlpha = Math.min(1, 2.4 * (1 - k)); B.save(); B.translate(s.x, s.y); B.rotate(s.r); const z = s.s * (1 - 0.5 * k); B.drawImage(s.img, -z / 2, -z / 2, z, z); B.restore();
  }
}
function tick(now) {
  if (!on) return; requestAnimationFrame(tick);
  const gap = now - last; if (gap < (sparks.length || rush > 0.02 || rush < -0.02 ? 12 : busy ? 48 : 30)) return; // im Hintergrund genügen 30 Bilder je Sekunde, im Duell 20
  last = now; const dt = Math.min(0.06, gap / 1000); paint(dt); if (sparks.length || busy !== null) paintSparks(dt);
}
/** Funken und Lichtring an einer Stelle des Bildschirms */
export function burst(x, y, amount = 14, size = 46) {
  if (calm()) return;
  sparks.push({ x, y, ring: size, c: '#fff6c9', age: 0, life: 0.45 });
  for (let i = 0; i < amount; i++) { const a = Math.random() * 6.3, v = 120 + Math.random() * 330; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, s: i % 3 ? 10 + Math.random() * 14 : 20 + Math.random() * 12, img: i % 3 ? DOT[i % 4] : BOLT[0], r: Math.random() * 6, w: (Math.random() - 0.5) * 9, age: 0, life: 0.5 + Math.random() * 0.45 }); }
}
export const burstAt = (el, amount, size) => { const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, amount, size ?? Math.max(r.width, r.height) * 0.62); };

/** Farbstimmung; mit Farbe eines Spiels mischt sie sich in den Verlauf */
export function scene(name, color) {
  root.dataset.scene = name; busy = name === 'duel';
  // Über den Farbkreis gemischt, damit auch Rot und Orange kräftig bleiben; Violett und Türkis sind immer dabei
  const mix = color ? [`color-mix(in oklch, ${color} 58%, #8a5cff)`, `color-mix(in oklch, ${color} 22%, #7440ff)`, `color-mix(in oklch, ${color} 12%, #10aee0)`] : null;
  ['--w1', '--w2', '--w3'].forEach((k, i) => (mix ? root.style.setProperty(k, mix[i]) : root.style.removeProperty(k)));
}
/** Alter Bildschirm als reines Bild obenauf: ohne Kennungen, nicht bedienbar */
function haunt(old) {
  document.getElementById('ghost')?.remove(); const ghost = document.createElement('div'), y = old.querySelector('.body')?.scrollTop ?? 0, x = old.querySelector('.choose')?.scrollLeft ?? 0;
  ghost.id = 'ghost'; ghost.inert = true; ghost.ariaHidden = 'true'; ghost.append(old); document.body.append(ghost);
  const body = old.querySelector('.body'), row = old.querySelector('.choose'); if (body) body.scrollTop = y; if (row) row.scrollLeft = x;
  for (const e of [old, ...old.querySelectorAll('*')]) { e.removeAttribute('id'); for (const k of Object.keys(e.dataset)) if (!['mood', 'foe', 'n', 'mode', 'game', 'id'].includes(k)) delete e.dataset[k]; }
  return ghost;
}
/** Bildschirmwechsel: der alte gleitet hinaus, der neue federt herein. dir: 1 tiefer hinein, −1 zurück, 0 ohne */
export function swap(app, html, dir) {
  document.getElementById('ghost')?.remove(); const old = app.firstElementChild;
  if (dir && old && !calm()) {
    const ghost = haunt(old); old.className += dir > 0 ? ' out-fwd' : ' out-back'; setTimeout(() => ghost.remove(), 270); rush = dir * 1.1;
  }
  app.innerHTML = html;
  if (dir && !calm()) { const s = app.firstElementChild, cls = dir > 0 ? 'in-fwd' : 'in-back'; s.classList.add(cls); setTimeout(() => s.classList.remove(cls), 1100); }
}
/** Dreifarbiger Streifen fegt über den Bildschirm. Der neue ist sofort da, der alte deckt ihn, bis der Streifen alles verhüllt */
export function wipe(app, change) {
  if (calm()) return change();
  const old = app.firstElementChild; if (old) { const ghost = haunt(old); setTimeout(() => ghost.remove(), 400); }
  const w = document.createElement('div'); w.className = 'wipe'; w.innerHTML = '<i></i><i></i><i></i>'; document.body.append(w); rush = 1.6; change(); setTimeout(() => w.remove(), 950);
}
let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(size, 120); });
document.addEventListener('visibilitychange', () => { last = performance.now(); });
size();
if (!calm()) { on = true; requestAnimationFrame(tick); }
