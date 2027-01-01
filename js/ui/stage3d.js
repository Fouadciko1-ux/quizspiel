// Lebendige 3D-Figuren. Jede <x-fig> auf dem Bildschirm bekommt eine eigene Zeichenfläche;
// alle teilen sich einen WebGL-Renderer. Modelle: art/3d/<name>.bin (erzeugt mit art-src/robots.py).
// Kann das Gerät kein schnelles 3D, bleiben die Standbilder aus art/figuren stehen (siehe art.js).
import * as T from '../vendor/three.js';

const SS = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t), bell = t => Math.sin(Math.PI * clamp(t));
const bump = (t, a, b, soft = 0.12) => ease(clamp((t - a) / soft)) * ease(clamp((b - t) / soft)); // 0 → 1 → 0 zwischen a und b
const models = new Map(), stages = new Map(), pointer = { x: 0, y: 0, at: -1e9 };
let renderer, env, PX = 0, running = false, last = 0, still = false, slow = 0, rate = 1000 / 61;

/* ---------- Modelle ---------- */
async function load(id) {
  const buf = await (await fetch(`art/3d/${id}.bin`)).arrayBuffer(), n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), { parts } = head;
  let at = 4 + n; const take = (Kind, count) => { const a = new Kind(buf.slice(at, at + count * Kind.BYTES_PER_ELEMENT)); at += count * Kind.BYTES_PER_ELEMENT; return a; };
  const pos = parts.map(p => take(Int16Array, p[2] * 3)), idx = parts.map(p => take(Uint16Array, p[3])), nor = parts.map(p => take(Int8Array, p[2] * 3)), uv = parts.map(p => take(Uint8Array, p[2] * 2));
  head.geo = parts.map((p, i) => {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(pos[i], v => v * head.scale), 3)); g.setAttribute('normal', new T.BufferAttribute(nor[i], 3, true));
    if (head.mats[p[1]].face) g.setAttribute('uv', new T.BufferAttribute(uv[i], 2, true)); g.setIndex(new T.BufferAttribute(idx[i], 1)); return g;
  });
  return head;
}
const model = id => { if (!models.has(id)) models.set(id, load(id).catch(e => { models.delete(id); throw e; })); return models.get(id); };

/* ---------- Licht: helles Studio mit farbigen Flächen, die sich im Lack spiegeln ---------- */
function studio() {
  const s = new T.Scene(), panel = (color, k, x, y, z, w, h) => { const m = new T.Mesh(new T.BoxGeometry(w, h, 0.1), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new T.Mesh(new T.SphereGeometry(30, 24, 16), new T.MeshBasicMaterial({ color: new T.Color('#6a5cff').multiplyScalar(0.55), side: T.BackSide })));
  panel('#ffffff', 9, -5, 9, 8, 7, 4); panel('#ffffff', 5, 7, 6, 7, 2, 7); panel('#38e8ff', 6, 11, 0, -2, 3, 12); panel('#c24bff', 6, -11, 0, -2, 3, 12); panel('#ffd27a', 2.5, 0, -9, 4, 12, 4); panel('#ffffff', 4, 0, 10, -8, 12, 3);
  const g = new T.PMREMGenerator(renderer), t = g.fromScene(s, 0.02).texture; g.dispose(); return t;
}
function boot() {
  renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.22; renderer.setPixelRatio(1); env = studio();
  renderer.domElement.addEventListener('webglcontextlost', () => { running = false; document.documentElement.classList.remove('live'); });
}

/* ---------- Gesicht ---------- */
const FACES = { // oben, unten: Lid 0…1; Form: −1 traurig … 1 fröhlich
  normal: { open: 1, smile: 0.55, brow: 0, w: 1 }, happy: { open: 1, smile: 1, brow: 0.15, w: 1.06, grin: 1 }, sad: { open: 0.72, smile: -0.8, brow: 0.9, w: 0.94 }, wow: { open: 1.18, smile: 0.2, brow: 0.3, w: 1.05, o: 1 }, joy: { open: 0.02, smile: 1, brow: 0.2, w: 1.1, grin: 1, arc: 1 }, mad: { open: 0.62, smile: -0.35, brow: -1, w: 1 },
};
const TRAIT = { hard: { brow: -0.75, open: 0.86, smile: 0.25, slant: 1 }, extreme: { brow: -0.45, open: 0.94, smile: 0.4, slant: 0.7 }, drago: { brow: -0.3, slant: 0.5 }, haiko: { brow: -0.3, slant: 0.5 }, ninja: { brow: -0.5, slant: 0.5 }, lava: { brow: -0.35, slant: 0.5 } };
function paintFace(g, f, color) {
  const W = 320, H = 192; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#070a24'; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, 170); glow.addColorStop(0, color + '30'); glow.addColorStop(1, color + '00'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
  g.lineCap = g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const x = W / 2 + s * 56 + f.lx * 15, y = 84 - f.ly * 11, w = 24 * f.w, h = 33 * f.w, open = clamp(f.open * (1 - f.blink), 0, 1.25);
    g.save(); g.translate(x, y); g.shadowColor = color; g.shadowBlur = 20;
    const arc = Math.max(f.arc ?? 0, 0);
    if (arc > 0.5 || open < 0.14) { g.strokeStyle = color; g.lineWidth = 11; g.beginPath(); const k = arc > 0.5 ? -20 : 5; g.moveTo(-w, arc > 0.5 ? 8 : 0); g.quadraticCurveTo(0, k - 4, w, arc > 0.5 ? 8 : 0); g.stroke(); g.strokeStyle = '#ffffffd0'; g.shadowBlur = 0; g.lineWidth = 4; g.stroke(); }
    else {
      // Lid schneidet das Auge oben schräg an: böse nach innen, traurig nach außen
      const lid = -h + (1 - clamp(open)) * h * 1.25, tilt = f.brow * 15 + (f.slant ?? 0) * -4; g.beginPath(); g.moveTo(-60, lid - s * tilt); g.lineTo(60, lid + s * tilt); g.lineTo(60, 60); g.lineTo(-60, 60); g.closePath(); if (open < 1.02 || Math.abs(tilt) > 1) g.clip();
      g.scale(1, Math.min(1.15, 0.4 + 0.6 * open + (open > 1 ? 0.1 : 0)));
      const r = g.createRadialGradient(-w * 0.2, -h * 0.25, 2, 0, 0, h); r.addColorStop(0, '#ffffff'); r.addColorStop(0.42, f.core); r.addColorStop(1, color); g.fillStyle = r; g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, 7); g.fill(); g.shadowBlur = 0;
      g.fillStyle = '#0b1030'; g.beginPath(); g.ellipse(f.lx * 7, 2 - f.ly * 7, w * 0.5, h * 0.52, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(f.lx * 7 - 5, -8 - f.ly * 7, 6.5, 7.5, 0, 0, 7); g.fill(); g.beginPath(); g.arc(f.lx * 7 + 6, 8 - f.ly * 7, 3, 0, 7); g.fill();
    }
    g.restore();
    if (f.cheek > 0.05) { g.globalAlpha = f.cheek * 0.6; g.fillStyle = '#ff6fae'; g.beginPath(); g.ellipse(x + s * 22, y + 42, 15, 8, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
  }
  const mx = W / 2 + f.lx * 13, my = 142 - f.ly * 9, mw = 25, k = f.smile * 19; g.shadowColor = color; g.shadowBlur = 14; g.strokeStyle = g.fillStyle = color; g.lineWidth = 8;
  if (f.o > 0.5) { g.beginPath(); g.ellipse(mx, my + 2, 10, 13, 0, 0, 7); g.fill(); }
  else if (f.grin > 0.5) { g.beginPath(); g.moveTo(mx - mw, my - 9); g.quadraticCurveTo(mx, my - 4, mx + mw, my - 9); g.quadraticCurveTo(mx + mw * 0.8, my + 21, mx, my + 21); g.quadraticCurveTo(mx - mw * 0.8, my + 21, mx - mw, my - 9); g.fill(); g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(mx - mw * 0.78, my - 4); g.quadraticCurveTo(mx, my, mx + mw * 0.78, my - 4); g.lineTo(mx + mw * 0.66, my + 4); g.quadraticCurveTo(mx, my + 8, mx - mw * 0.66, my + 4); g.fill(); }
  else { g.beginPath(); g.moveTo(mx - mw, my - k * 0.5); g.quadraticCurveTo(mx, my + k, mx + mw, my - k * 0.5); g.stroke(); }
}

/* ---------- Bewegungen. t läuft 0 → 1, p ist die Haltung ---------- */
// Haltung: hx Nicken, hy Drehen, hz Neigen, y Höhe, r Körperdrehung, tilt, sq Stauchen; Arme: aL/aR heben (0 hängt, 1 waagerecht, 2 hoch), fL/fR Unterarm beugen, oL/oR nach vorn
const ACTS = {
  greet: [1500, (t, p) => { const k = bump(t, 0, 1, 0.16); p.aR += 1.35 * k; p.fR += (0.5 + 0.55 * Math.sin(t * 28)) * k; p.hz += 0.16 * k; p.y += 0.1 * bell(t * 4) * (t < 0.25); p.face = 'happy'; }],
  jump: [1150, (t, p) => { const j = t < 0.16 ? 0 : bell((t - 0.16) / 0.5), crouch = bump(t, 0, 0.2, 0.08) + 0.6 * bump(t, 0.64, 0.84, 0.08), up = bump(t, 0.1, 0.95, 0.14); p.y += 0.85 * j; p.sq += 0.12 * crouch - 0.05 * j; p.aL += 1.5 * up; p.aR += 1.5 * up; p.hx -= 0.16 * up; p.face = 'joy'; }],
  hit: [900, (t, p) => { const d = Math.exp(-3.4 * t); p.r += 0.34 * Math.sin(t * 24) * d; p.hz += 0.24 * Math.sin(t * 24 + 0.7) * d; p.hx += 0.24 * bump(t, 0.05, 1, 0.3); p.y -= 0.14 * bump(t, 0, 1, 0.2); p.aL += 0.35 * d; p.aR += 0.35 * d; p.face = t < 0.35 ? 'wow' : 'sad'; }],
  // Auftritte bei der Wahl der Stufe: Volta dreht sich und winkt, Omega pumpt die Fäuste, Inferno steigt auf
  'pick-medium': [1900, (t, p) => { p.r += Math.PI * 2 * ease(clamp(t / 0.48)); p.y += 0.55 * bell(t / 0.48) * (t < 0.48); const k = bump(t, 0.34, 1, 0.14); p.aR += 1.4 * k; p.fR += (0.5 + 0.6 * Math.sin(t * 34)) * k; p.hz += 0.17 * k; p.face = t < 0.45 ? 'joy' : 'happy'; }],
  'pick-hard': [1900, (t, p) => { const k = bump(t, 0.02, 1, 0.1), punch = s => ease(clamp(Math.sin(t * 21 + s) * 1.4)); p.oL += (0.9 + 0.55 * punch(0)) * k; p.oR += (0.9 + 0.55 * punch(Math.PI)) * k; p.fL += (1.5 - 1.1 * punch(0)) * k; p.fR += (1.5 - 1.1 * punch(Math.PI)) * k; p.r += 0.2 * Math.sin(t * 21) * k; p.hx += 0.2 * k; p.z += 0.5 * bump(t, 0.05, 1, 0.3); p.face = 'mad'; }],
  'pick-extreme': [2300, (t, p) => { const gather = bump(t, 0, 0.34, 0.16), rise = bump(t, 0.3, 1, 0.12); p.sq += 0.1 * gather; p.hx += 0.3 * gather - 0.1 * rise; p.y += -0.16 * gather + 0.62 * rise + 0.05 * Math.sin(t * 30) * rise; p.aL += 1.25 * rise; p.aR += 1.25 * rise; p.fL += -0.15 * rise + 1.2 * gather; p.fR += -0.15 * rise + 1.2 * gather; p.oL += 0.7 * gather; p.oR += 0.7 * gather; p.flare += rise; p.face = rise > 0.4 ? 'happy' : 'mad'; }],
};
function loopPose(s, now, p) { // Dauerbewegung je Stimmung
  const t = now / 1000 + s.phase, b = Math.sin(t * 2.1);
  p.y += 0.035 * b; p.sq += 0.012 * b; p.hz += 0.05 * Math.sin(t * 0.83); p.hx += 0.03 * Math.sin(t * 1.27); p.aL += 0.17 + 0.05 * b; p.aR += 0.17 + 0.05 * Math.sin(t * 2.1 + 0.6); p.fL += 0.3; p.fR += 0.3; p.r += 0.07 * Math.sin(t * 0.6);
  if (s.mood === 'happy') { const q = Math.abs(Math.sin(t * 3.1)); p.y += 0.07 * q; p.hz += 0.09 * Math.sin(t * 3.1); p.aL += 0.18 * q; p.aR += 0.18 * q; }
  if (s.mood === 'sad') { p.hx += 0.16; p.hz += 0.07 * Math.sin(t * 0.9); p.y -= 0.16; p.aL -= 0.14; p.aR -= 0.14; p.fL -= 0.22; p.fR -= 0.22; p.r += 0.05 * Math.sin(t * 1.5); }
  if (s.mood === 'cheer') { const q = (t * 1.25) % 1, j = bell(q * 1.35), side = Math.sin(t * 3.9); p.y += 0.5 * j; p.sq += 0.08 * bump(q, 0.72, 1, 0.1); p.aL += 1.35 + 0.22 * side; p.aR += 1.35 - 0.22 * side; p.fL += 0.3 * j; p.fR += 0.3 * j; p.hz += 0.12 * side; p.r += 0.16 * side; p.face = q < 0.62 ? 'joy' : 'happy'; }
  if (s.mood === 'lost') { p.hx += 0.2 + 0.03 * Math.sin(t * 1.3); p.hy += 0.28 * Math.sin(t * 1.5) * bump((t * 0.16) % 1, 0.1, 0.7, 0.1); p.y -= 0.26; p.aL -= 0.15; p.aR -= 0.15; p.oL += 0.18; p.oR += 0.18; p.fL -= 0.24; p.fR -= 0.24; p.tilt += 0.1; p.face = 'sad'; }
  if (s.id === 'hard' && s.mood === 'normal') { p.hx += 0.07; p.fL += 0.35; p.fR += 0.35; p.aL += 0.12; p.aR += 0.12; }
  if (s.id === 'extreme' && s.mood === 'normal') { p.y += 0.05 * Math.sin(t * 1.4); p.hx -= 0.05; p.aL += 0.1; p.aR += 0.1; }
}
const MOOD_FACE = { normal: 'normal', happy: 'happy', sad: 'sad', cheer: 'happy', lost: 'sad' };
const KEYS = ['hx', 'hy', 'hz', 'y', 'z', 'r', 'tilt', 'sq', 'aL', 'aR', 'fL', 'fR', 'oL', 'oR', 'flare'], zero = () => Object.fromEntries(KEYS.map(k => [k, 0]));

class Stage {
  constructor(fig, head) {
    this.fig = fig; this.id = fig.dataset.id; this.mood = fig.dataset.mood; this.phase = Math.random() * 20; this.pose = zero(); this.vel = zero(); this.look = [0, 0]; this.blink = 1 + Math.random() * 3; this.born = performance.now();
    this.face = { open: 1, smile: 0.5, brow: 0, w: 1, cheek: 0, core: '#' + new T.Color(head.eye).lerp(new T.Color('#fff'), 0.45).getHexString(), slant: TRAIT[this.id]?.slant ?? 0 }; this.color = '#' + new T.Color(head.eye).getHexString();
    this.scene = new T.Scene(); this.scene.environment = env; this.scene.environmentIntensity = 0.92; this.cam = new T.PerspectiveCamera(24, 1, 1, 60);
    const key = new T.DirectionalLight('#fff4e0', 2.1), rim = new T.DirectionalLight('#7be9ff', 1.3); key.position.set(-4, 6, 8); rim.position.set(5, 3, -6); this.scene.add(key, rim);
    this.fcv = document.createElement('canvas'); this.fcv.width = 320; this.fcv.height = 192; this.fg = this.fcv.getContext('2d'); this.tex = new T.CanvasTexture(this.fcv); this.tex.colorSpace = T.SRGBColorSpace; this.tex.anisotropy = 4;
    this.glows = [];
    const mats = head.mats.map(m => {
      if (m.face) return new T.MeshPhysicalMaterial({ color: '#05081c', emissive: '#ffffff', emissiveMap: this.tex, emissiveIntensity: 1.15, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 });
      const o = { color: new T.Color(...m.c), roughness: clamp(m.r + 0.04, 0.12), metalness: m.m * 0.5 }; if (m.e) { o.emissive = new T.Color(...m.e); o.emissiveIntensity = m.s * 0.85; }
      const x = m.k > 0.5 && !m.e ? new T.MeshPhysicalMaterial({ ...o, clearcoat: m.k * 0.8, clearcoatRoughness: 0.08 }) : new T.MeshStandardMaterial(o); if (m.e) this.glows.push([x, o.emissiveIntensity]); return x;
    });
    const N = this.nodes = Object.fromEntries(Object.keys(head.pivots).map(k => [k, new T.Group()])), P = head.pivots, put = (k, parent, origin) => { N[k].position.set(P[k][0] - origin[0], P[k][1] - origin[1], P[k][2] - origin[2]); parent.add(N[k]); if (k.startsWith('fore')) N[k].scale.setScalar(1.28); };
    this.rig = new T.Group(); this.scene.add(this.rig); put('body', this.rig, [0, 0, 0]); put('head', N.body, [0, 0, 0]); put('armL', N.body, [0, 0, 0]); put('armR', N.body, [0, 0, 0]); put('foreL', N.armL, P.armL); put('foreR', N.armR, P.armR);
    head.parts.forEach((p, i) => N[p[0]].add(new T.Mesh(head.geo[i], mats[p[1]]))); this.base = { hx: 0 };
    this.cv = document.createElement('canvas'); this.ctx = this.cv.getContext('2d'); this.cv.className = 'live-fig'; fig.append(this.cv); this.frame(performance.now(), 0); fig.classList.add('is-live');
  }
  act(name) { const k = ACTS[`${name}-${this.id}`] ? `${name}-${this.id}` : ACTS[name] ? name : 'jump'; this.now = { f: ACTS[k][1], len: ACTS[k][0], from: performance.now() }; }
  frame(now, dt) {
    const s = this, want = zero(); want.face = MOOD_FACE[s.mood] ?? 'normal'; s.mood = s.fig.dataset.mood; loopPose(s, now, want);
    if (s.now) { const t = (now - s.now.from) / s.now.len; if (t >= 1) { s.now = null; for (const k of ['r']) s.pose[k] %= Math.PI * 2; if (s.pose.r > Math.PI) s.pose.r -= Math.PI * 2; } else s.now.f(t, want); }
    // Blick folgt dem Finger, sonst schweift er umher
    const box = s.box, near = box && now - pointer.at < 2600, wander = now / 1000 * 0.45 + s.phase, lx = near ? clamp((pointer.x - box.x - box.width / 2) / 260, -1, 1) : Math.sin(wander * 1.7) * Math.sin(wander * 0.61) * 0.7, ly = near ? clamp(-(pointer.y - box.y - box.height * 0.35) / 260, -1, 1) : Math.sin(wander * 1.13) * 0.25;
    const q = 1 - Math.exp(-dt * 7); s.look[0] += (lx - s.look[0]) * q; s.look[1] += (ly - s.look[1]) * q; want.hy += s.look[0] * 0.38; want.hx -= s.look[1] * 0.2; want.r += s.look[0] * 0.1;
    for (const k of KEYS) { // gefederte Übergänge geben jeder Bewegung Nachschwung
      if (still || !dt) { s.pose[k] = want[k]; continue; }
      const fast = k === 'r' || k === 'y', h = Math.min(dt, 0.034); s.vel[k] += ((want[k] - s.pose[k]) * (fast ? 420 : 190) - s.vel[k] * (fast ? 34 : 19)) * h; s.pose[k] += s.vel[k] * h;
    }
    const p = s.pose, N = s.nodes, F = s.face, f = FACES[want.face], tr = TRAIT[s.id], keep = ['normal'].includes(want.face) ? 1 : 0.45, e = still || !dt ? 1 : 1 - Math.exp(-dt * 14);
    s.rig.position.set(0, p.y, p.z); s.rig.rotation.set(p.tilt, p.r, 0); s.rig.scale.set(1 + p.sq * 0.6, 1 - p.sq, 1 + p.sq * 0.6); N.head.rotation.set(p.hx, p.hy, p.hz);
    N.armL.rotation.set(-p.oL, 0, p.aL * 1.45); N.armR.rotation.set(-p.oR, 0, -p.aR * 1.45); N.foreL.rotation.set(-p.fL, 0, p.fL * 0.35); N.foreR.rotation.set(-p.fR, 0, -p.fR * 0.35);
    for (const [m, k] of s.glows) m.emissiveIntensity = k * (1 + 0.16 * Math.sin(now / 420 + s.phase) + 1.6 * clamp(p.flare));
    s.blink -= dt; if (s.blink < 0) s.blink = Math.random() < 0.2 ? 0.32 : 2 + Math.random() * 3.4; F.blink = s.blink < 0.15 ? bell(s.blink / 0.15) : 0;
    F.open += ((f.open * (want.face === 'normal' ? tr?.open ?? 1 : 1)) - F.open) * e; F.smile += (f.smile * (want.face === 'normal' && tr?.smile != null ? tr.smile / 0.55 : 1) - F.smile) * e; F.brow += (f.brow + (tr?.brow ?? 0) * keep - F.brow) * e; F.w += (f.w - F.w) * e; F.cheek += ((f.grin && !tr?.slant ? 1 : 0) - F.cheek) * e; F.grin = f.grin ?? 0; F.o = f.o ?? 0; F.arc = f.arc ?? 0; F.lx = s.look[0]; F.ly = s.look[1];
    if (!still || !dt) { paintFace(s.fg, F, s.color); s.tex.needsUpdate = true; }
    s.draw();
  }
  measure() { const r = this.fig.getBoundingClientRect(); this.box = r; const dpr = Math.min(2, devicePixelRatio || 1); this.size = Math.round(Math.min(520, (this.fig.offsetWidth || 1) * 1.5 * dpr)); return r.width > 2 && r.bottom > -40 && r.top < innerHeight + 40; }
  draw() {
    if (!this.size) this.measure(); const n = Math.max(48, this.size); if (this.cv.height !== n || this.cv.width !== n) this.cv.width = this.cv.height = n;
    if (PX < n) { PX = n; renderer.setSize(n, n, false); }
    // Ausschnitt: Zeichenfläche ist anderthalbmal so groß wie die Figur, damit Sprünge und Arme nicht abgeschnitten werden
    // Kleine Figuren zeigen vor allem den Kopf, große den ganzen Roboter
    const bust = (this.small ??= !!this.fig.closest('.side,.answer')) && this.fig.offsetWidth < 92, y = bust ? 0.12 : -0.72; this.cam.position.set(0, y + 0.42, bust ? 11.4 : 15.9); this.cam.lookAt(0, y, 0); renderer.setViewport(0, 0, n, n); renderer.render(this.scene, this.cam);
    this.ctx.clearRect(0, 0, n, n); this.ctx.drawImage(renderer.domElement, 0, PX - n, n, n, 0, 0, n, n);
  }
  free() { this.tex.dispose(); this.scene.traverse(o => o.material?.dispose?.()); }
}

/* ---------- Schleife ---------- */
function tick(now) {
  if (!running) return; requestAnimationFrame(tick); if (now - last < rate) return;
  const dt = Math.min(0.06, (now - last) / 1000); last = now; if (document.hidden) return;
  for (const [fig, s] of stages) { if (!fig.isConnected) { s.free(); stages.delete(fig); continue; } if (s.measure() && !fig.closest('.paused')) { s.frame(now, dt); } }
  // Kommt das Gerät nicht mit, halb so oft zeichnen
  slow += (dt > 0.03 ? 1 : -0.5) * (rate < 20 ? 1 : 0); if (slow < 0) slow = 0; if (slow > 90 && rate < 20) { rate = 1000 / 31; slow = 0; }
}
async function adopt(fig) {
  if (fig.stage || fig.dataset.still !== undefined) return; fig.stage = 'lädt';
  try { const head = await model(fig.dataset.id); if (!fig.isConnected || !running) { fig.stage = null; return; } const s = new Stage(fig, head); fig.stage = s; stages.set(fig, s); if (fig.pending) { s.act(fig.pending); fig.pending = null; } } catch (e) { fig.stage = null; console.warn('Figur ohne 3D', e); }
}
export function start(reduced) {
  still = reduced; boot(); running = true; document.documentElement.classList.add('live'); last = performance.now();
  const scan = root => { if (root.matches?.('x-fig')) adopt(root); root.querySelectorAll?.('x-fig').forEach(adopt); };
  new MutationObserver(list => { for (const m of list) m.addedNodes.forEach(scan); }).observe(document.body, { childList: true, subtree: true }); scan(document.body);
  for (const e of ['pointerdown', 'pointermove']) addEventListener(e, ev => { pointer.x = ev.clientX; pointer.y = ev.clientY; pointer.at = performance.now(); }, { passive: true, capture: true });
  if (still) setInterval(() => { for (const [fig, s] of stages) if (fig.isConnected && s.measure() && s.seen !== s.mood + s.size) { s.seen = s.mood + s.size; s.frame(performance.now(), 0); } }, 200); else requestAnimationFrame(tick);
}
export const warm = ids => ids.forEach(id => model(id).catch(() => {}));
export const act = (fig, name) => { if (still) return; if (fig.stage?.act) fig.stage.act(name); else fig.pending = name; };
