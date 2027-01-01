// Grafiken: 3D-Bilder (Ordner art/, erzeugt mit art-src/) und einfache Bedienzeichen als SVG.
import { EYES } from '../data/eyes.js';
const img = (cls, path) => `<img class="${cls}" src="art/${path}.webp" alt="" width="400" height="400" draggable="false">`;
const FIGURES = ['funke', 'mieze', 'bruno', 'quak', 'buh', 'hoppel', 'beep', 'glubsch', 'fuchsi', 'tropfi', 'haiko', 'panda', 'spross', 'lava', 'ninja', 'drago', 'astro', 'koenig', 'medium', 'hard', 'extreme'];
const known = id => (FIGURES.includes(id) ? id : 'funke'), part = (id, name) => `art/figuren/${id}-${name}.webp`;
const layer = (src, cls = '') => `<img src="${src}" class="${cls}" alt="" decoding="sync" draggable="false">`;
/* ---------- Figuren: live in 3D (stage3d.js), ersatzweise Standbilder ---------- */
let live = null;
const LOOK = { cheer: 'happy', lost: 'sad' }, look = mood => LOOK[mood] ?? mood; // Jubel und Niederlage haben als Standbild kein eigenes Gesicht
/** 3D nur, wenn das Gerät eine echte Grafikkarte dafür hat. Erzwingen zum Testen: ?3d=1, abschalten: ?3d=0 */
export async function startFigures(reduced) {
  const ask = new URLSearchParams(location.search).get('3d');
  if (ask === '0') return;
  const c = document.createElement('canvas'), g = c.getContext('webgl2', { failIfMajorPerformanceCaveat: ask !== '1' }); if (!g) return;
  g.getExtension('WEBGL_lose_context')?.loseContext();
  try { const m = await import('./stage3d.js'); m.start(reduced); live = m; } catch (e) { console.warn('3D nicht verfügbar', e); }
}
/** Figur aus Körper, Kopf und Augen. Stimmung: normal, happy, sad, cheer (Siegjubel), lost (Niederlage) */
export function avatar(id, mood = 'normal') {
  const f = known(id), n = FIGURES.indexOf(f), m = look(mood); // jede Figur blinzelt in ihrem eigenen Takt
  return `<x-fig class="avatar fig" data-id="${f}" data-mood="${mood}" style="--eye:${EYES[f][m]}%;--blink:${3.7 + n * 0.37 % 2.3}s;--lag:${-(n * 1.3 % 5)}s">${layer(part(f, 'koerper'))}<x-head>${layer(part(f, 'kopf-' + m))}${layer(part(f, 'augen-' + m), 'eyes')}</x-head></x-fig>`;
}
/** Kleines Standbild für Listen */
export const portrait = id => img('avatar', `figuren/${known(id)}`);
/** Kurze Bewegung: jump (Freude), hit (Treffer kassiert), greet (Gruß), pick (Auftritt bei der Auswahl, je Roboter anders) */
export function act(fig, name) {
  if (!fig) return;
  if (live) return live.act(fig, name);
  fig.classList.remove('act-jump', 'act-hit', 'act-greet', 'act-pick'); void fig.offsetWidth; fig.classList.add('act-' + name);
}
/** Gesicht wechseln. Erst wenn die neuen Bilder bereit sind, damit nichts flackert */
export async function setMood(fig, mood) {
  if (!fig || fig.dataset.want === mood || (!fig.dataset.want && fig.dataset.mood === mood)) return;
  fig.dataset.want = mood; if (live) { fig.dataset.mood = mood; if (fig.classList.contains('is-live')) return; }
  const { id } = fig.dataset, m = look(mood), src = ['kopf-', 'augen-'].map(k => part(id, k + m));
  await Promise.all(src.map(s => { const i = new Image(); i.src = s; return i.decode().catch(() => {}); }));
  if (fig.dataset.want !== mood) return;
  fig.querySelectorAll('x-head img').forEach((i, k) => { i.src = src[k]; }); fig.dataset.mood = mood; fig.style.setProperty('--eye', EYES[id][m] + '%');
}
/** 3D-Motiv eines Minispiels: 20 Bilder einer Drehung nebeneinander, das CSS spielt sie ab */
export const gameArt = id => `<span class="spin" style="background-image:url(art/dreh/${id}.webp)" aria-hidden="true"></span>`;
export const symbol = name => img('art', `symbole/${name}`);
// Vor dem Duell laden, damit am Ende nichts nachspringt
export const preloadFigures = (...ids) => live ? live.warm(ids.map(known)) : ids.forEach(id => ['koerper', ...['normal', 'happy', 'sad'].flatMap(m => ['kopf-' + m, 'augen-' + m])].forEach(k => { new Image().src = part(known(id), k); }));

const I = {
  play: '<path d="M7 4.500v15l13-7.500z" fill="currentColor"/>', bolt: '<path d="M13.500 2L4 13.500h6L9 22l10-12h-6.500z" fill="currentColor"/>',
  trophy: '<path d="M6 3h12v7a6 6 0 0 1-12 0zM10.500 15h3v3h-3zM7 18h10v3H7z" fill="currentColor"/><path d="M6 5H2.500c0 4 1.500 6 4 6M18 5h3.500c0 4-1.500 6-4 6" fill="none" stroke="currentColor" stroke-width="2"/>',
  cross: '<path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  back: '<path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>',
  pause: '<rect x="5" y="4" width="5" height="16" rx="2" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="2" fill="currentColor"/>',
  zoom: '<circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M15 15l6 6M10 7.200v5.600M7.200 10h5.600" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/>',
  lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.800"/><rect x="4" y="10.500" width="16" height="11" rx="3" fill="currentColor"/>',
  check: '<path d="M4 13l5.500 5.500L20 6.500" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  star: '<path d="M12 2l3 6.500 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21.100l1.400-7L2 9.300l7-.8z" fill="currentColor"/>',
  flag: '<path d="M5 2v20" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M7 3h13l-3 5 3 5H7z" fill="currentColor"/>',
};
export const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${I[name]}</svg>`;
