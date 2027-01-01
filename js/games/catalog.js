// Verzeichnis der Minispiele. Ein neues Spiel braucht: Eintrag hier,
// Generator in tasks.js und (falls der Modus neu ist) Ansicht, Wertung und Gegnerverhalten.
import { tr } from '../i18n.js';
import { HIDDEN } from '../config.js';
const texts = o => { for (const k of ['name', 'short', 'rule', 'note', 'unit', 'text']) if (o[k]) o[k] = tr(o[k]); return o; };
export const ALL_GAMES = [
  { id: 'laender', mode: 'quiz', name: 'Länder erraten', color: '#2f6bff', short: 'Erkenne die Flagge',
    rule: 'Sieh dir die Flagge an und tippe auf das richtige Land.', note: '10 Flaggen aus allen 195 Staaten der Welt. Schnelle richtige Antworten geben mehr Punkte, falsche geben keine.', unit: 'Antwortzeit' },
  { id: 'staedte', mode: 'quiz', name: 'Hauptstädte erraten', color: '#ff6a1f', short: 'Finde die Hauptstadt',
    rule: 'Du siehst ein Land mit seiner Flagge. Tippe auf die richtige Hauptstadt.', note: '10 Länder aus der ganzen Welt. Schnelle richtige Antworten geben mehr Punkte, falsche geben keine.', unit: 'Antwortzeit' },
  { id: 'tiere', mode: 'quiz', name: 'Tier-Quiz', color: '#12b85c', short: 'Erkenne das Tier',
    rule: 'Sieh dir das Foto an und tippe auf den Namen des Tieres.', note: '10 Tiere, von bekannt bis exotisch. Je höher die Stufe, desto seltener die Tiere.', unit: 'Antwortzeit' },
  { id: 'vereine', mode: 'quiz', name: 'Vereine erraten', color: '#f0357f', short: 'Erkenne das Vereinslogo',
    rule: 'Sieh dir das Vereinslogo an und tippe auf den richtigen Verein.', note: '10 Logos aus der ganzen Welt, ohne Namen und Kürzel. Mittel: bekannte Vereine. Schwer: auch zweite Ligen. Extrem: Experten.', unit: 'Antwortzeit' },
  { id: 'fussball', mode: 'quiz', name: 'Fußball-Quiz', color: '#00b39a', short: 'Zeig dein Fußballwissen',
    rule: 'Lies die Frage und tippe auf die richtige von vier Antworten.', note: '10 Fragen zu Vereinen, Nationalteams, Spielern, Transfers und Titeln, von leicht bis Experte. Schnelle richtige Antworten geben mehr Punkte.', unit: 'Antwortzeit' },
  { id: 'vergleich', mode: 'quiz', name: 'Mehr oder Weniger', color: '#f59a0a', short: 'Vergleiche zwei Länder',
    rule: 'Zwei Länder, eine Frage: Tippe auf das richtige.', note: '10 Vergleiche zu Einwohnern, Fläche und Menschen pro km². Je höher die Stufe, desto knapper die Unterschiede.', unit: 'Antwortzeit' },
  { id: 'autos', mode: 'quiz', name: 'Automarken erraten', color: '#f5324a', short: 'Erkenne das Auto',
    rule: 'Sieh dir das Auto an und tippe auf die richtige Marke.', note: '10 echte Fotos von vorn, hinten und der Seite, 99 Marken aus aller Welt. Mittel: bekannte Marken. Schwer: kniffligere Modelle. Extrem: seltene Marken.', unit: 'Antwortzeit' },
  { id: 'marken', mode: 'quiz', name: 'Marken erkennen', color: '#e0279b', short: 'Erkenne das Produkt',
    rule: 'Sieh dir das Produkt an und tippe auf die richtige Marke.', note: '10 echte Produktfotos: Kleidung, Luxus, Technik, Essen, Spielzeug, Autos und mehr. Markennamen sind verpixelt. Schnelle richtige Antworten geben mehr Punkte.', unit: 'Antwortzeit' },
  { id: 'spieler', mode: 'quiz', name: 'Fußballspieler erkennen', color: '#4f9a12', short: 'Erkenne den Spieler',
    rule: 'Sieh dir das Gesicht an und tippe auf den richtigen Spieler.', note: '10 echte Fotos. Mittel: vor allem Weltstars. Schwer: auch weniger bekannte Spieler. Extrem: schwierige Spieler und Stars von früher.', unit: 'Antwortzeit' },
  { id: 'unterschied', mode: 'spot', name: 'Finde den Unterschied', color: '#0fa4e6', short: 'Vergleiche zwei Bilder',
    rule: 'Zwei Bilder, fast gleich: Tippe auf jede Stelle, die anders ist.', note: 'Mittel: erst 3, dann zweimal 5 Unterschiede. Schwer: zweimal 7. Extrem: zweimal 10 sehr kleine. Jeder Fehltipp kostet 3 Sekunden.', unit: 'Zeit pro Fund' },
  { id: 'memory', mode: 'memory', name: 'Gedächtnis', color: '#9a40ff', short: 'Merke die Folge',
    rule: 'Merke dir, welche Farben aufleuchten. Tippe sie in derselben Reihenfolge an.', note: '4 Runden mit immer längeren Folgen. Schnelles Nachtippen gibt Extrapunkte.', unit: 'Zeit pro Feld' },
].map(texts);
export const GAMES = ALL_GAMES.filter(g => !HIDDEN.includes(g.id));
export const gameById = id => GAMES.find(g => g.id === id);
// Zufall ist kein eigenes Spiel: Erst beim Start wird eines der anderen gezogen.
export const RANDOM = texts({ id: 'zufall', name: 'Zufall', color: '#5a35f0',
  rule: 'Lass dich überraschen! Erst beim Start erfährst du, welches Minispiel kommt.', note: 'Jedes Mal ist ein anderes Spiel dran, nie zweimal hintereinander dasselbe.' });
export const CHOICES = [...GAMES, RANDOM];
export const choiceById = id => CHOICES.find(g => g.id === id);

export const DIFFS = [
  { id: 'medium', name: 'Mittel', bot: 'Volta', text: 'Bekanntes und Kniffliges gemischt, solider Gegner', xp: 1.3 },
  { id: 'hard', name: 'Schwer', bot: 'Omega', text: 'Blitzschnell, knifflige Aufgaben', xp: 1.6 },
  { id: 'extreme', name: 'Extrem', bot: 'Inferno', text: 'Fast unschlagbar, vor allem seltene Aufgaben', xp: 2 },
].map(texts);
export const diffById = id => DIFFS.find(d => d.id === id);
/* ---------- Solo: so viele Aufgaben am Stück, ohne Zeit und ohne Gegner ---------- */
export const SOLO = Object.fromEntries(Object.entries({
  laender: [50, '50 Länder am Stück', 'Land'], staedte: [50, '50 Hauptstädte am Stück', 'Stadt'], tiere: [50, '50 Tiere am Stück', 'Tier'],
  vereine: [50, '50 Vereine am Stück', 'Verein'], fussball: [50, '50 Fußballfragen am Stück', 'Frage'], vergleich: [30, '30 Vergleiche am Stück', 'Vergleich'],
  autos: [50, '50 Autos am Stück', 'Auto'], marken: [50, '50 Marken am Stück', 'Marke'], spieler: [50, '50 Fußballspieler am Stück', 'Spieler§Fußball'],
  unterschied: [10, '10 Suchbilder am Stück', 'Bild'], memory: [15, '15 Folgen am Stück', 'Folge'], zufall: [30, '30 gemischte Aufgaben am Stück', 'Aufgabe'],
}).map(([id, [count, goal, unit]]) => [id, { count, goal: tr(goal), unit: tr(unit) }]));
// Ab so vielen richtigen Antworten hintereinander gibt es Bronze, Silber und Gold
export const medalSteps = id => { const n = SOLO[id].count; return [Math.round(n / 5), Math.round(n / 2), n]; };
// Die frühere Stufe „Einfach“ steht noch in alten Bestenlisten
export const diffName = id => diffById(id)?.name ?? tr('Einfach');
// Bedenkzeit pro Quizfrage in Sekunden, vor dem Duell wählbar
export const SECONDS = { min: 10, max: 20, start: 10 };
