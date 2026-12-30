// Sprachen. Deutsch steht im Quelltext, Englisch in data/en.js mit dem deutschen Text als Schlüssel.
//   tr('Los!')            fester Text
//   tr`Level ${n}`        Text mit Werten; Schlüssel ist „Level {}“, im Englischen darf {0}, {1} die Reihenfolge ändern
//   tr('Punkte§Muster')   gleiches Wort, andere Bedeutung: alles ab § wird nicht angezeigt
// Aufgaben (games/tasks.js) bleiben immer deutsch und werden erst beim Anzeigen übersetzt. Nur so haben zwei
// Geräte mit verschiedenen Sprachen im Online-Duell dieselben Fragen.
import { EN } from './data/en.js';
const KEY = 'quick-duel-lang';
function detect() {
  if (typeof document === 'undefined') return 'de'; // Tests
  let saved; try { saved = localStorage.getItem(KEY); } catch { /* privater Modus */ }
  return saved === 'de' || saved === 'en' ? saved : /^de\b/i.test(navigator.language ?? '') ? 'de' : 'en';
}
export const lang = detect();
export const locale = lang === 'de' ? 'de-DE' : 'en-US';
if (typeof document !== 'undefined') document.documentElement.lang = lang;

const fill = (text, args) => { let i = 0; return text.replace(/\{(\d?)\}/g, (_, n) => args[n === '' ? i++ : +n]); };
/** Reine Fassung von tr für beliebige Sprachen (auch für Tests) */
export function translate(to, text, args = []) {
  const key = typeof text === 'string' ? text : text.join('{}');
  return fill((to === 'en' && EN[key]) || key.replace(/§.*/, ''), args);
}
export const tr = (text, ...args) => translate(lang, text, args);
export const num = n => n.toLocaleString(locale);
/** Rechtliche Seiten gibt es je Sprache als eigene Datei */
export const page = name => (lang === 'en' ? { impressum: 'imprint', datenschutz: 'privacy', nutzung: 'terms' }[name] : name) + '.html';
export function setLang(to) { try { localStorage.setItem(KEY, to); } catch { /* privater Modus */ } location.reload(); }
