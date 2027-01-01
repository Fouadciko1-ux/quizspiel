// Finde den Unterschied: zwei fast gleiche Bilder nebeneinander, getippt wird direkt ins Bild.
// Ein Grundbild, dazu kleine Ausschnitte mit Veränderung (suche/<szene>-<n>.webp), die links oder rechts eingesetzt werden.
import { tr } from '../i18n.js';
import { play, buzz } from '../core/audio.js';
import { floatText } from '../ui/fx.js';
import { icon } from '../ui/art.js';
import { loadImage } from './load.js';
import { spotPoints } from '../core/scoring.js';
import { MISS_MS } from './tasks.js';
import { SIZE } from '../data/spots.js';

const [W, H] = SIZE, ZOOM = 2.2, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** Lädt Grundbild und Ausschnitte; null, sobald eines fehlt (dann zählt das Bild für niemanden) */
export const preloadSpots = tasks => tasks.map(t => Promise.all([`suche/${t.id}.webp`, ...t.spots.map(s => `suche/${t.id}-${s.n}.webp`)].map(src => loadImage(src))).then(all => all.every(Boolean) && all));

export function paint(canvas, task, side, [base, ...patches]) {
  canvas.width = W; canvas.height = H; const g = canvas.getContext('2d'); if (task.flip) { g.translate(W, 0); g.scale(-1, 1); }
  g.drawImage(base, 0, 0, W, H); task.spots.forEach((s, k) => { if (s.side === side) g.drawImage(patches[k], ...s.box); });
}
/** Trefferfläche im gezeigten Bild (bei Spiegelung umgerechnet) */
export const area = (task, { hit: [x, y, w, h] }) => ({ x: task.flip ? W - x - w : x, y, w, h });

/** Zielmitten für die Tests */
export const centers = task => JSON.stringify(task.spots.map(d => { const a = area(task, d); return [(a.x + a.w / 2) / W, (a.y + a.h / 2) / H]; }));
/** Was wurde getroffen? Kleine Ziele bekommen rundherum Platz, damit man sie mit dem Finger trifft (mindestens 44 Punkte breit) */
export const hitsAt = (task, found, x, y, s) => task.spots.map((d, k) => { const a = area(task, d), px = Math.max(10, 22 * s - a.w / 2), py = Math.max(10, 22 * s - a.h / 2); return { k, a, in: x > a.x - px && x < a.x + a.w + px && y > a.y - py && y < a.y + a.h + py, far: Math.hypot(x - a.x - a.w / 2, y - a.y - a.h / 2) }; }).filter(h => h.in).sort((p, q) => found.has(p.k) - found.has(q.k) || p.far - q.far);
/** Tippen, Ziehen und Vergrößern in den beiden Bildern. onTap(fn) meldet Treffer in Bildpunkten, mark zeichnet Kreise, reset räumt auf */
export function touchPanes(panes, lens) {
  const views = panes.map(p => p.firstElementChild), marks = views.map(v => v.lastElementChild);
  let tap = () => {}, zoom = 1, at = [0, 0];

  /* ---------- Vergrößern: Lupe, zwei Finger oder Mausrad; beide Bilder bewegen sich gemeinsam ---------- */
  const place = () => { const w = panes[0].clientWidth, h = panes[0].clientHeight; at = [clamp(at[0], w * (1 - zoom), 0), clamp(at[1], h * (1 - zoom), 0)]; views.forEach(v => { v.style.transform = zoom === 1 ? '' : `translate(${at[0]}px,${at[1]}px) scale(${zoom})`; v.style.setProperty('--z', zoom); }); lens.setAttribute('aria-pressed', zoom > 1); };
  const scaleTo = (z, x, y) => { const k = clamp(z, 1, 3.5) / zoom; at = [x - (x - at[0]) * k, y - (y - at[1]) * k]; zoom *= k; if (zoom < 1.05) zoom = 1; place(); };
  lens.onclick = () => { play('tap'); zoom > 1 ? scaleTo(1, 0, 0) : scaleTo(ZOOM, panes[0].clientWidth / 2, panes[0].clientHeight / 2); };
  const fingers = new Map(); let moved = false, span = 0;
  panes.forEach((pane, k) => {
    const local = e => { const r = pane.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    pane.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); if (!fingers.size) moved = false; fingers.set(e.pointerId, { from: [e.clientX, e.clientY], last: [e.clientX, e.clientY] }); try { pane.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } if (fingers.size === 2) { moved = true; span = 0; } });
    pane.addEventListener('pointermove', e => {
      const f = fingers.get(e.pointerId); if (!f) return;
      const dx = e.clientX - f.last[0], dy = e.clientY - f.last[1];
      if (fingers.size === 1) { if (!moved && Math.hypot(e.clientX - f.from[0], e.clientY - f.from[1]) < (e.pointerType === 'mouse' ? 5 : 12)) return; moved = true; f.last = [e.clientX, e.clientY]; if (zoom > 1) { at = [at[0] + dx, at[1] + dy]; place(); } return; }
      f.last = [e.clientX, e.clientY]; const [a, b] = [...fingers.values()].map(v => v.last), d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = pane.getBoundingClientRect();
      if (span) scaleTo(zoom * d / span, clamp((a[0] + b[0]) / 2 - r.left, 0, r.width), clamp((a[1] + b[1]) / 2 - r.top, 0, r.height)); span = d;
    });
    const up = ok => e => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); span = 0; if (ok && !moved && !fingers.size) { const [x, y] = local(e), s = W / (pane.clientWidth * zoom); tap((x - at[0]) * s, (y - at[1]) * s, s, k); } };
    pane.addEventListener('pointerup', up(true)); pane.addEventListener('pointercancel', up(false));
    pane.addEventListener('wheel', e => { e.preventDefault(); scaleTo(zoom * (e.deltaY < 0 ? 1.18 : 1 / 1.18), ...local(e)); }, { passive: false });
  });
  const mark = (a, cls, only) => marks.forEach((m, k) => { if (only !== undefined && k !== only) return; const r = Math.max(a.w, a.h, 52) + 26, el = document.createElement('i'); el.className = cls; el.style.cssText = `left:${(a.x + a.w / 2) / W * 100}%;top:${(a.y + a.h / 2) / H * 100}%;width:${r / W * 100}%`; m.append(el); if (cls === 'miss') setTimeout(() => el.remove(), 700); });
  return { mark, onTap: fn => { tap = fn ?? (() => {}); }, reset(all = true) { if (all) marks.forEach(m => m.replaceChildren()); zoom = 1; at = [0, 0]; place(); } };
}

export async function spot(ctx) {
  const { stage, tasks, clock, opponent, oppName, images } = ctx;
  stage.innerHTML = `<div class="spot"><div class="spot-head"><div class="trail"><span>${tr('Du')}</span><i class="dots" data-side="me"></i><span>${oppName}</span><i class="dots" data-side="opp"></i></div><b class="secs-left" aria-hidden="true"></b></div>
    <span class="fuse"><i></i></span><div class="panes">${[0, 1].map(k => `<div class="pane" data-pane="${k}"><div class="view"><canvas role="img" aria-label="${k ? tr('Rechtes Bild') : tr('Linkes Bild')}"></canvas><div class="marks"></div></div></div>`).join('')}</div>
    <div class="spot-foot"><p class="ask" role="status"></p><button class="lens" aria-pressed="false" aria-label="${tr('Bilder vergrößern')}">${icon('zoom')}</button></div></div>`;
  const $ = s => stage.querySelector(s), panes = [...stage.querySelectorAll('.pane')], views = panes.map(p => p.firstElementChild), ask = $('.ask'), bar = $('.fuse i'), secs = $('.secs-left'), lens = $('.lens');
  const say = (big, small = '') => { ask.innerHTML = '<b></b><span></span>'; ask.firstChild.textContent = big; ask.lastChild.textContent = small; };
  const fill = (side, len, n, over) => { $(`.dots[data-side=${side}]`).innerHTML = Array.from({ length: len }, (_, k) => `<i class="${k < n ? 'on' : over ? 'bad' : ''}"></i>`).join(''); };
  const { mark, reset, onTap } = touchPanes(panes, lens);

  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i], n = task.spots.length, found = new Set();
    ctx.setRound(i, tasks.length); ctx.react(); fill('me', n, 0); fill('opp', n, 0); reset(); stage.firstElementChild.dataset.wait = ''; say(tr('Bild wird geladen …'));
    const img = await images[i];
    await opponent.sync?.(i);
    if (!stage.isConnected) break;
    if (!img) { say(tr('Bild fehlt'), tr('Dieses Bild zählt für niemanden.')); await clock.wait(1500); continue; }
    if (clock.paused) await clock.wait(0);
    views.forEach((v, k) => paint(v.firstElementChild, task, k, img)); $('.panes').dataset.hits = centers(task); delete stage.firstElementChild.dataset.wait;
    const todo = () => say(tr`Finde ${n} Unterschiede`, tr`${found.size} von ${n}`); todo();

    const start = clock.now();
    let me, opp, done, misses = 0, locked = 0, timeout;
    const over = new Promise(r => { done = r; }), used = () => clock.now() - start + misses * MISS_MS;
    const show = () => { if (me || !stage.isConnected) return; const left = clamp(1 - used() / task.limit, 0, 1); bar.style.transform = `scaleX(${left})`; bar.parentNode.classList.toggle('low', left < 0.2); const t = String(Math.ceil(left * task.limit / 1000)); if (secs.textContent !== t) secs.textContent = t; requestAnimationFrame(show); };
    const finish = () => {
      if (me) return;
      const all = found.size === n; me = { i, found: found.size, misses, done: all, ms: all ? Math.min(task.limit, Math.round(used())) : task.limit };
      clock.cancel(timeout); onTap(); fill('me', n, found.size, true); ctx.log(me); ctx.refresh();
      if (all) { say(tr('Alle gefunden!'), opp ? '' : tr`${oppName} sucht noch …`); play('good', 4); floatText(stage, '+' + spotPoints(task, me)); buzz([20, 40, 20]); }
      else { say(tr('Zeit abgelaufen'), tr`${found.size} von ${n} gefunden`); play('bad'); buzz([60, 40, 60]); }
      if (opp) done(); else opponent.hurry();
    };
    const arm = () => { clock.cancel(timeout); timeout = clock.after(Math.max(0, task.limit - used()), finish); };
    onTap((x, y, s, side) => {
      if (me || clock.paused) return;
      const hits = hitsAt(task, found, x, y, s);
      if (hits.length) {
        const { k, a } = hits[0]; if (found.has(k)) return;
        found.add(k); mark(a, 'hit'); fill('me', n, found.size); play('pad', Math.min(5, found.size)); buzz(20); todo();
        if (found.size === n) finish(); else opponent.progress?.(i, found.size);
      } else if (clock.now() > locked) {
        locked = clock.now() + 450; misses++; mark({ x, y, w: 0, h: 0 }, 'miss', side); play('bad'); buzz([50, 30, 50]); floatText(stage, tr`−${MISS_MS / 1000} s`, 'minus'); arm();
      }
    });
    ctx.onOpp = ev => {
      if (ev.progress) return fill('opp', n, ev.progress);
      opp = ev; fill('opp', n, ev.found, true); ctx.refresh(); if (me) done(); else if (ev.done) say(tr`${oppName} hat alle gefunden!`, tr('Du hast noch Zeit.'));
    };
    opponent.begin(i); arm(); show();
    await over;
    ctx.onOpp = null; ctx.react(me.done || me.found > opp.found, opp.done || opp.found > me.found);
    if (!me.done) { reset(false); task.spots.forEach((d, k) => { if (!found.has(k)) mark(area(task, d), 'open'); }); }
    say(me.done ? tr('Alle gefunden!') : tr`${me.found} von ${n} gefunden`, tr`${oppName}: ${opp.found} von ${n}`);
    await clock.wait(me.done ? 1700 : 3200);
  }
  onTap();
}
