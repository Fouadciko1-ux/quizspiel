// Verzeichnis der Minispiele. Ein neues Spiel braucht: Eintrag hier,
// Generator in tasks.js und (falls der Modus neu ist) Ansicht, Wertung und Gegnerverhalten.
import { tr } from '../i18n.js';
import { HIDDEN } from '../config.js';
const texts = o => { for (const k of ['name', 'short', 'rule', 'note', 'unit', 'text']) if (o[k]) o[k] = tr(o[k]); return o; };
export const ALL_GAMES = [
  { id: 'laender', mode: 'quiz', name: 'Länder erraten', icon: 'flag', color: '#1f55ff', short: 'Erkenne die Flagge',
    rule: 'Sieh dir die Flagge an und tippe auf das richtige Land.', note: '10 Flaggen aus allen 195 Staaten der Welt. Schnelle richtige Antworten geben mehr Punkte, falsche geben keine.', unit: 'Antwortzeit' },
  { id: 'staedte', mode: 'quiz', name: 'Hauptstädte erraten', icon: 'city', color: '#d64a00', short: 'Finde die Hauptstadt',
    rule: 'Du siehst ein Land mit seiner Flagge. Tippe auf die richtige Hauptstadt.', note: '10 Länder aus der ganzen Welt. Schnelle richtige Antworten geben mehr Punkte, falsche geben keine.', unit: 'Antwortzeit' },
  { id: 'tiere', mode: 'quiz', name: 'Tier-Quiz', icon: 'paw', color: '#0b8a48', short: 'Erkenne das Tier',
    rule: 'Sieh dir das Foto an und tippe auf den Namen des Tieres.', note: '10 Tiere, von bekannt bis exotisch. Je höher die Stufe, desto seltener die Tiere.', unit: 'Antwortzeit' },
  { id: 'vereine', mode: 'quiz', name: 'Vereine erraten', icon: 'crest', color: '#c2185b', short: 'Erkenne das Vereinslogo',
    rule: 'Sieh dir das Vereinslogo an und tippe auf den richtigen Verein.', note: '10 Logos aus der ganzen Welt, ohne Namen und Kürzel. Mittel: bekannte Vereine. Schwer: auch zweite Ligen. Extrem: Experten.', unit: 'Antwortzeit' },
  { id: 'fussball', mode: 'quiz', name: 'Fußball-Quiz', icon: 'ball', color: '#00796b', short: 'Zeig dein Fußballwissen',
    rule: 'Lies die Frage und tippe auf die richtige von vier Antworten.', note: '10 Fragen zu Vereinen, Nationalteams, Spielern, Transfers und Titeln, von leicht bis Experte. Schnelle richtige Antworten geben mehr Punkte.', unit: 'Antwortzeit' },
  { id: 'vergleich', mode: 'quiz', name: 'Mehr oder Weniger', icon: 'scales', color: '#a65a00', short: 'Vergleiche zwei Länder',
    rule: 'Zwei Länder, eine Frage: Tippe auf das richtige.', note: '10 Vergleiche zu Einwohnern, Fläche und Menschen pro km². Je höher die Stufe, desto knapper die Unterschiede.', unit: 'Antwortzeit' },
  { id: 'memory', mode: 'memory', name: 'Gedächtnis', icon: 'brain', color: '#8a35e0', short: 'Merke die Folge',
    rule: 'Merke dir, welche Farben aufleuchten. Tippe sie in derselben Reihenfolge an.', note: '4 Runden mit immer längeren Folgen. Schnelles Nachtippen gibt Extrapunkte.', unit: 'Zeit pro Feld' },
].map(texts);
export const GAMES = ALL_GAMES.filter(g => !HIDDEN.includes(g.id));
export const gameById = id => GAMES.find(g => g.id === id);
// Zufall ist kein eigenes Spiel: Erst beim Start wird eines der anderen gezogen.
export const RANDOM = texts({ id: 'zufall', name: 'Zufall', icon: 'dice', color: '#1b1642',
  rule: 'Lass dich überraschen! Erst beim Start erfährst du, welches Minispiel kommt.', note: 'Jedes Mal ist ein anderes Spiel dran, nie zweimal hintereinander dasselbe.' });
export const CHOICES = [...GAMES, RANDOM];
export const choiceById = id => CHOICES.find(g => g.id === id);

export const DIFFS = [
  { id: 'medium', name: 'Mittel', bot: 'Volta', text: 'Bekanntes und Kniffliges gemischt, solider Gegner', xp: 1.3 },
  { id: 'hard', name: 'Schwer', bot: 'Omega', text: 'Blitzschnell, knifflige Aufgaben', xp: 1.6 },
  { id: 'extreme', name: 'Extrem', bot: 'Inferno', text: 'Fast unschlagbar, vor allem seltene Aufgaben', xp: 2 },
].map(texts);
export const diffById = id => DIFFS.find(d => d.id === id);
// Die frühere Stufe „Einfach“ steht noch in alten Bestenlisten
export const diffName = id => diffById(id)?.name ?? tr('Einfach');
// Bedenkzeit pro Quizfrage in Sekunden, vor dem Duell wählbar
export const SECONDS = { min: 10, max: 20, start: 10 };
