// Grafiken: 3D-Bilder (Ordner art/, erzeugt mit art-src/) und einfache Bedienzeichen als SVG.
const img = (cls, path) => `<img class="${cls}" src="art/${path}.webp" alt="" width="400" height="400" draggable="false">`;
const FIGURES = ['funke', 'mieze', 'bruno', 'quak', 'buh', 'hoppel', 'beep', 'glubsch', 'fuchsi', 'tropfi', 'haiko', 'panda', 'spross', 'lava', 'ninja', 'drago', 'astro', 'koenig', 'easy', 'medium', 'hard', 'extreme'];
// Stimmung: normal, happy, sad
export const avatar = (id, mood = 'normal') => img('avatar', `figuren/${FIGURES.includes(id) ? id : 'funke'}-${mood}`);
export const gameArt = id => img('art', `spiele/${id}`);
export const symbol = name => img('art', `symbole/${name}`);
// Vor dem Duell laden, damit am Ende nichts nachspringt
export const preloadFigures = (...ids) => ids.forEach(id => ['normal', 'happy', 'sad'].forEach(m => { new Image().src = `art/figuren/${id}-${m}.webp`; }));

const I = {
  play: '<path d="M7 4.500v15l13-7.500z" fill="currentColor"/>', bolt: '<path d="M13.500 2L4 13.500h6L9 22l10-12h-6.500z" fill="currentColor"/>',
  trophy: '<path d="M6 3h12v7a6 6 0 0 1-12 0zM10.500 15h3v3h-3zM7 18h10v3H7z" fill="currentColor"/><path d="M6 5H2.500c0 4 1.500 6 4 6M18 5h3.500c0 4-1.500 6-4 6" fill="none" stroke="currentColor" stroke-width="2"/>',
  cross: '<path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  back: '<path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>',
  pause: '<rect x="5" y="4" width="5" height="16" rx="2" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="2" fill="currentColor"/>',
  lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.800"/><rect x="4" y="10.500" width="16" height="11" rx="3" fill="currentColor"/>',
  check: '<path d="M4 13l5.500 5.500L20 6.500" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  star: '<path d="M12 2l3 6.500 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21.100l1.400-7L2 9.300l7-.8z" fill="currentColor"/>',
  flag: '<path d="M5 2v20" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M7 3h13l-3 5 3 5H7z" fill="currentColor"/>',
};
export const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${I[name]}</svg>`;
