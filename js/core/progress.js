// Fortschritt: XP, Level, Belohnungen, Tagesaufgaben, Erfolge. Ohne Oberfläche.
import { tr } from '../i18n.js';
import { createRng, hashString } from './rng.js';
import { CHOICES, GAMES, SECONDS, SOLO, diffById, gameById, choiceById, medalSteps } from '../games/catalog.js';

export const AVATARS = [
  ['funke', 'Funke'], ['mieze', 'Mieze'], ['bruno', 'Bruno'], ['quak', 'Quak'], ['buh', 'Buh'], ['hoppel', 'Hoppel'],
  ['beep', 'Beep'], ['glubsch', 'Glubsch'], ['fuchsi', 'Fuchsi'], ['tropfi', 'Tropfi'], ['haiko', 'Haiko'], ['panda', 'Pandu'],
  ['spross', 'Spross'], ['lava', 'Lava'], ['ninja', 'Schatten'], ['drago', 'Drago'], ['astro', 'Astro'], ['koenig', 'König Blitz'],
].map(([id, name, ...rest]) => [id, tr(name), ...rest]);
export const DESIGNS = [
  ['blau', 'Azur', '#2747ff', '#1a2fb8', '#fff'], ['gruen', 'Dschungel', '#0c8f4a', '#076534', '#fff'],
  ['pink', 'Kaugummi', '#ff6fb5', '#d63d88', '#1b1642'], ['tuerkis', 'Lagune', '#1fcfc4', '#0b978f', '#1b1642'],
  ['orange', 'Mandarine', '#ff8a1f', '#cf6200', '#1b1642'], ['lila', 'Traube', '#7a34d6', '#54209a', '#fff'],
  ['mint', 'Minze', '#9af0c4', '#52bd8b', '#1b1642'], ['kakao', 'Kakao', '#7b4a2c', '#53301b', '#fff'],
  ['himmel', 'Himmel', '#7cc9ff', '#3f94d6', '#1b1642'], ['beere', 'Beere', '#a3124f', '#6e0833', '#fff'],
  ['nacht', 'Mitternacht', '#1b1642', '#0c0926', '#fff'], ['gold', 'Gold', '#f2b705', '#b38300', '#1b1642'],
].map(([id, name, ...rest]) => [id, tr(name), ...rest]);
export const PATTERNS = [
  ['glatt', 'Glatt'], ['punkte', 'Punkte§Muster'], ['streifen', 'Streifen'], ['karo', 'Karo'],
  ['strahlen', 'Strahlen'], ['ringe', 'Ringe'], ['zacken', 'Zacken'], ['netz', 'Netz'],
].map(([id, name, ...rest]) => [id, tr(name), ...rest]);
export const TITLES = [
  ['neuling', 'Neuling'], ['tippfuchs', 'Tippfuchs'], ['schnellfinger', 'Schnellfinger'], ['kopfmensch', 'Quizkopf'],
  ['farbprofi', 'Flaggenprofi'], ['duellant', 'Duellant'], ['formjaeger', 'Tierkenner'], ['turbo', 'Turbo'],
  ['stratege', 'Stratege'], ['champion', 'Champion'], ['blitzmeister', 'Blitzmeister'], ['legende', 'Legende'], ['unschlagbar', 'Unschlagbar'],
].map(([id, name, ...rest]) => [id, tr(name), ...rest]);
export const KINDS = {
  avatar: { list: AVATARS, start: 3, label: tr('Avatar') }, design: { list: DESIGNS, start: 2, label: tr('Farbe') },
  pattern: { list: PATTERNS, start: 1, label: tr('Muster') }, title: { list: TITLES, start: 1, label: tr('Titel') },
};
// Belohnungspfad: ab Level 2 pro Level genau eine Freischaltung, bunt gemischt
export const TRACK = (() => {
  const queues = Object.entries(KINDS).map(([kind, k]) => ({ total: k.list.length - k.start, items: k.list.slice(k.start).map(([id, name]) => ({ kind, id, name })) }));
  const out = [];
  while (queues.some(q => q.items.length)) {
    queues.sort((a, b) => b.items.length / b.total - a.items.length / a.total || b.total - a.total);
    out.push(queues[0].items.shift());
  }
  return out.map((item, i) => ({ ...item, level: i + 2 }));
})();
export const LAST_TRACK_LEVEL = TRACK.at(-1).level;
export const STAR_EVERY = 3;
export const starsAt = level => Math.max(0, Math.floor((level - LAST_TRACK_LEVEL) / STAR_EVERY));
export const TOTAL_ITEMS = Object.values(KINDS).reduce((n, k) => n + k.list.length, 0);

/* ---------- Belohnungen aus dem Solo-Modus. Sie stehen nicht im Belohnungspfad, der bleibt, wie er war ---------- */
// Titel: je geschaffter Herausforderung. Farben: für 1, 4 und alle geschafften Herausforderungen
const SOLO_TITLES = Object.entries({ laender: 'Flaggenmeister', staedte: 'Hauptstadtmeister', tiere: 'Tiermeister', vereine: 'Vereinsmeister', fussball: 'Fußballmeister', vergleich: 'Weltmeister im Schätzen', autos: 'Automeister',
  marken: 'Markenmeister', spieler: 'Scout des Jahres', unterschied: 'Meisterdetektiv', memory: 'Elefantengedächtnis', zufall: 'Alleswisser' }).filter(([g]) => choiceById(g)).map(([game, name]) => ({ kind: 'title', id: 'solo-' + game, name: tr(name), game }));
const SOLO_DESIGNS = [['polar', 'Polarlicht', '#16d9b4', '#5b2bd9', '#fff', 1], ['rubin', 'Rubin', '#ff2d6f', '#7a0650', '#fff', 4], ['diamant', 'Diamant', '#c9f6ff', '#5aa9ff', '#1b1642', CHOICES.length]];
TITLES.push(...SOLO_TITLES.map(t => [t.id, t.name])); DESIGNS.push(...SOLO_DESIGNS.map(([id, name, a, b, on]) => [id, tr(name), a, b, on]));
export const SOLO_REWARDS = [...SOLO_TITLES, ...SOLO_DESIGNS.map(([id, name, , , , need]) => ({ kind: 'design', id, name: tr(name), need }))];
export const soloReward = (kind, id) => SOLO_REWARDS.find(r => r.kind === kind && r.id === id);
export const soloOf = (s, game) => s.solo.games[game] ?? { best: 0, points: 0, done: 0, correct: 0, tries: 0 };
export const soloDone = s => CHOICES.filter(g => soloOf(s, g.id).done).length;
const soloGot = (s, r) => (r.game ? soloOf(s, r.game).done > 0 : soloDone(s) >= r.need);
export const isOpen = (s, kind, id) => { const r = soloReward(kind, id); return r ? soloGot(s, r) : levelInfo(s.xp).level >= unlockLevel(kind, id); };
export const soloRewardCount = s => SOLO_REWARDS.filter(r => soloGot(s, r)).length;
/** Medaillen nach bester Serie: 0 keine, 1 Bronze, 2 Silber, 3 Gold */
export const medalOf = (game, best) => medalSteps(game).filter(n => best >= n).length;
/** Jede richtige Antwort zählt mehr, je länger die Serie schon ist */
export const soloPoints = streak => 100 * streak + 5 * streak * (streak - 1);

/** Verbucht einen beendeten Solo-Versuch. Duell-Siege, Punkte, Rekorde und Tagesaufgaben bleiben unberührt. */
export function applySolo(prev, { game, streak }, now = new Date()) {
  const s = structuredClone(prev), old = soloOf(prev, game), won = streak >= SOLO[game].count, before = levelInfo(prev.xp).level, had = SOLO_REWARDS.filter(r => soloGot(prev, r));
  const best = Math.max(old.best, streak), m0 = medalOf(game, old.best), m1 = medalOf(game, best);
  s.solo.games[game] = { best, points: Math.max(old.points, soloPoints(streak)), done: old.done + won, correct: old.correct + streak, tries: old.tries + 1 }; delete s.solo.runs[game];
  const gains = []; if (streak) gains.push({ label: tr('Richtige Antworten'), xp: streak * 2 });
  [[tr('Bronze'), 40], [tr('Silber'), 100], [tr('Gold§Medaille'), 300]].forEach(([label, xp], k) => { if (k >= m0 && k < m1) gains.push({ label: tr`Medaille: ${label}`, xp }); });
  if (won && old.done) gains.push({ label: tr('Herausforderung geschafft'), xp: 150 });
  s.xp += gains.reduce((n, g) => n + g.xp, 0); const after = levelInfo(s.xp).level, unlocked = TRACK.filter(t => t.level > before && t.level <= after);
  for (let k = starsAt(before) + 1; k <= starsAt(after); k++) unlocked.push({ kind: 'star', name: tr`${k}. Meisterstern`, level: LAST_TRACK_LEVEL + k * STAR_EVERY });
  s.updatedAt = now.getTime();
  return { state: s, gains, before, after, unlocked, rewards: SOLO_REWARDS.filter(r => soloGot(s, r) && !had.includes(r)), won, record: streak > old.best, oldBest: old.best, medal: m1 > m0 ? m1 : 0 };
}

export function unlockLevel(kind, id) { return TRACK.find(r => r.kind === kind && r.id === id)?.level ?? 1; }
export const unlockedCount = level => TOTAL_ITEMS - TRACK.filter(r => r.level > level).length + starsAt(level);
export function nextReward(level) {
  const r = TRACK.find(x => x.level > level);
  if (r) return r;
  const n = starsAt(level) + 1;
  return { kind: 'star', name: tr`${n}. Meisterstern`, level: LAST_TRACK_LEVEL + n * STAR_EVERY };
}

export const xpNeeded = level => Math.min(1000, 60 + (level - 1) * 20);
export function levelInfo(xp) {
  let level = 1, rest = xp;
  while (rest >= xpNeeded(level)) rest -= xpNeeded(level++);
  return { level, into: rest, need: xpNeeded(level) };
}

export const newState = (epoch = 0) => ({
  v: 1, epoch, updatedAt: 0, name: tr('Spieler'), avatar: 'funke', design: 'blau', pattern: 'glatt', title: 'neuling',
  xp: 0, points: 0, games: 0, wins: 0, losses: 0, draws: 0, streak: 0, bestStreak: 0, correct: 0, flawless: 0, hardWins: 0, extremeWins: 0, friendGames: 0, friendWins: 0,
  perGame: {}, best: {}, ach: {}, top: [], adapt: {}, recent: {}, dailyDone: 0, dayStreak: 0, lastDay: '', daily: null,
  solo: { games: {}, runs: {} }, soloRecent: {},
  last: { game: 'laender', diff: 'medium' },
  settings: { music: 0.6, sound: 0.8, vibrate: true, adaptive: true, seconds: SECONDS.start },
});

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const yesterday = d => { const y = new Date(d); y.setDate(y.getDate() - 1); return dayKey(y); };

const isQuiz = id => gameById(id)?.mode === 'quiz';

/* ---------- Tagesaufgaben ---------- */
function dailyList(key) {
  const rng = createRng(hashString('quick-duel ' + key)), game = rng.pick(GAMES), n = rng.int(2, 3);
  const pool = [
    { id: 'win', goal: n, text: tr`Gewinne ${n} Duelle`, of: r => +(r.outcome === 'win') },
    { id: 'play-' + game.id, goal: 2, text: tr`Spiele 2-mal „${game.name}“`, of: r => +(r.gameId === game.id) },
    { id: 'play', goal: 5, text: tr('Spiele 5 Duelle'), of: () => 1 },
    { id: 'fast', goal: 1, text: tr('Beantworte eine Quizfrage in unter 1,8 Sekunden'), of: r => +(isQuiz(r.gameId) && r.me.bestMs != null && r.me.bestMs < 1800) },
    { id: 'correct', goal: 25, text: tr('Löse 25 Aufgaben richtig'), of: r => r.me.correct },
    { id: 'points', goal: 8000, text: tr('Sammle 8.000 Punkte'), of: r => r.me.points },
    { id: 'brave', goal: 1, text: tr('Gewinne auf Schwer oder Extrem'), of: r => +(r.outcome === 'win' && r.difficulty !== 'medium') },
    { id: 'clean', goal: 1, text: tr('Beende ein Duell ohne Fehler'), of: r => +isFlawless(r) },
    { id: 'mix', goal: 1, text: tr('Schaffe 5 richtige Antworten in Folge'), of: r => +((r.me.bestStreak ?? 0) >= 5) },
  ];
  return rng.shuffle(pool).slice(0, 3).map(t => ({ ...t, xp: 40 }));
}
export function dailyStatus(state, now = new Date()) {
  const key = dayKey(now), prog = state.daily?.date === key ? state.daily.prog : {};
  return dailyList(key).map(t => { const value = Math.min(t.goal, prog[t.id] ?? 0); return { ...t, value, done: value >= t.goal }; });
}

/* ---------- Erfolge ---------- */
const gameWins = (s, id) => s.perGame[id]?.wins ?? 0;
const solved = (s, id) => s.perGame[id]?.correct ?? 0;
const quickest = s => Math.min(...GAMES.filter(g => g.mode === 'quiz').flatMap(g => ['easy', 'medium', 'hard', 'extreme'].map(d => s.best[`${g.id}:${d}`]?.ms ?? 99999)));
export const ACHIEVEMENTS = [
  ['first', 'Erster Sieg', 'Gewinne ein Duell', 1, s => s.wins, 30],
  ['win10', 'Aufsteiger', 'Gewinne 10 Duelle', 10, s => s.wins, 60],
  ['win50', 'Duellprofi', 'Gewinne 50 Duelle', 50, s => s.wins, 150],
  ['win200', 'Arena-Held', 'Gewinne 200 Duelle', 200, s => s.wins, 400],
  ['win1000', 'Unsterblich', 'Gewinne 1.000 Duelle', 1000, s => s.wins, 1500],
  ['streak3', 'Lauf', '3 Siege in Folge', 3, s => s.bestStreak, 50],
  ['streak10', 'Nicht zu stoppen', '10 Siege in Folge', 10, s => s.bestStreak, 250],
  ['all5', 'Alleskönner', 'Gewinne jedes Minispiel einmal', GAMES.length, s => GAMES.filter(g => gameWins(s, g.id)).length, 100],
  ['ms300', 'Flinke Finger', 'Beantworte eine Quizfrage in unter 1,5 Sekunden', 1, s => +(quickest(s) < 1500), 60],
  ['ms230', 'Schneller als der Blitz', 'Beantworte eine Quizfrage in unter 1 Sekunde', 1, s => +(quickest(s) < 1000), 200],
  ['land100', 'Weltreise', 'Erkenne 100 Flaggen', 100, s => solved(s, 'laender'), 150],
  ['stadt100', 'Stadtführer', 'Nenne 100 Hauptstädte', 100, s => solved(s, 'staedte'), 150],
  ['tier100', 'Tierfreund', 'Erkenne 100 Tiere', 100, s => solved(s, 'tiere'), 150],
  ['verein100', 'Fußballkenner', 'Erkenne 100 Vereine', 100, s => solved(s, 'vereine'), 150],
  ['fuss100', 'Fußballprofessor', 'Beantworte 100 Fußballfragen richtig', 100, s => solved(s, 'fussball'), 150],
  ['mehr100', 'Weltvermesser', 'Vergleiche 100 Länderpaare richtig', 100, s => solved(s, 'vergleich'), 150],
  ['auto100', 'Autokenner', 'Erkenne 100 Automarken', 100, s => solved(s, 'autos'), 150],
  ['marke100', 'Trendsetter', 'Erkenne 100 Marken', 100, s => solved(s, 'marken'), 150],
  ['spieler100', 'Talentspäher', 'Erkenne 100 Fußballspieler', 100, s => solved(s, 'spieler'), 150],
  ['diff100', 'Adlerauge', 'Finde 100 Unterschiede', 100, s => solved(s, 'unterschied'), 150],
  ['quiz10', 'Volle Punktzahl', 'Beantworte 10 von 10 Quizfragen richtig', 10, s => Math.max(0, ...GAMES.filter(g => g.mode === 'quiz').map(g => s.perGame[g.id]?.most ?? 0)), 200],
  ['clean1', 'Fehlerfrei', 'Gewinne ohne einen Fehler', 1, s => s.flawless, 50],
  ['clean25', 'Perfektionist', 'Gewinne 25-mal ohne Fehler', 25, s => s.flawless, 300],
  ['hard1', 'Mutprobe', 'Besiege Omega (Schwer)', 1, s => s.hardWins, 100],
  ['hard50', 'Omegas Albtraum', 'Besiege Omega 50-mal', 50, s => s.hardWins, 500],
  ['extreme1', 'Feuerprobe', 'Besiege Inferno (Extrem)', 1, s => s.extremeWins, 250],
  ['extreme25', 'Feuerlöscher', 'Besiege Inferno 25-mal', 25, s => s.extremeWins, 800],
  ['ok500', 'Kluger Kopf', 'Löse 500 Aufgaben', 500, s => s.correct, 120],
  ['ok5000', 'Superhirn', 'Löse 5.000 Aufgaben', 5000, s => s.correct, 600],
  ['pts100', 'Sechsstellig', 'Sammle 100.000 Punkte', 100000, s => s.points, 200],
  ['pts1m', 'Punkte-Millionär', 'Sammle 1.000.000 Punkte', 1000000, s => s.points, 1000],
  ['friend1', 'Zu zweit', 'Spiele online gegen einen Freund', 1, s => s.friendGames, 100],
  ['friend10', 'Platzhirsch', 'Gewinne 10 Duelle gegen Freunde', 10, s => s.friendWins, 300],
  ['daily10', 'Fleißig', 'Schaffe 10 Tagesaufgaben', 10, s => s.dailyDone, 100],
  ['daily100', 'Jeden Tag dabei', 'Schaffe 100 Tagesaufgaben', 100, s => s.dailyDone, 600],
  ['days7', 'Eine Woche Feuer', 'Spiele 7 Tage in Folge', 7, s => s.dayStreak, 200],
].filter(([id]) => id !== 'verein100' || gameById('vereine')).map(([id, name, text, goal, of, xp]) => ({ id, name: tr(name), text: tr(text), goal, of, xp }));

export const isFlawless = r => r.outcome === 'win' && r.me.wrong === 0 && !r.me.open;
export const adaptOf = (state, gameId, diff) => (state.settings.adaptive ? state.adapt[`${gameId}:${diff}`] ?? 0 : 0);

/** Verbucht ein beendetes Duell. Verändert state nicht, sondern liefert einen neuen. */
export function applyMatch(prev, r, now = new Date()) {
  const s = structuredClone(prev), key = `${r.gameId}:${r.difficulty}`, before = levelInfo(prev.xp).level, today = dayKey(now);
  const won = r.outcome === 'win';
  if (r.online) s.friendGames++;
  s.games++; s.points += r.me.points; s.correct += r.me.correct;
  if (won) { s.wins++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); if (r.online) s.friendWins++; else if (r.difficulty === 'hard') s.hardWins++; else if (r.difficulty === 'extreme') s.extremeWins++; }
  else if (r.outcome === 'loss') { s.losses++; s.streak = 0; } else s.draws++;
  if (isFlawless(r)) s.flawless++;
  const pg = s.perGame[r.gameId] ??= { games: 0, wins: 0 };
  pg.games++; if (won) pg.wins++;
  pg.correct = (pg.correct ?? 0) + r.me.correct; pg.most = Math.max(pg.most ?? 0, r.me.correct);

  // Rekord: die meisten Punkte je Spiel und Stufe
  const old = s.best[key] ?? {}, record = r.me.points > (old.score ?? 0);
  s.best[key] = { score: Math.max(old.score ?? 0, r.me.points), ms: Math.min(old.ms ?? 99999, r.me.bestMs ?? 99999) };
  if (s.best[key].ms === 99999) delete s.best[key].ms;
  s.top = [...s.top, { game: r.gameId, diff: r.difficulty, score: r.me.points, opp: r.opp.points, out: r.outcome, at: now.getTime() }]
    .sort((a, b) => b.score - a.score || b.at - a.at).slice(0, 20);

  // Gegnerstärke wandert langsam mit den Ergebnissen mit
  if (!r.online) s.adapt[key] = Math.max(-1, Math.min(1, (s.adapt[key] ?? 0) + (won ? 0.2 : r.outcome === 'loss' ? -0.25 : 0)));

  if (s.lastDay !== today) { s.dayStreak = s.lastDay === yesterday(now) ? s.dayStreak + 1 : 1; s.lastDay = today; }

  const gains = [
    { label: tr('Duell gespielt'), xp: 20 },
    ...(won ? [{ label: tr('Sieg'), xp: 30 }] : r.outcome === 'draw' ? [{ label: tr('Unentschieden'), xp: 15 }] : []),
    { label: tr('Leistung'), xp: Math.min(20, Math.round(r.me.points / 200)) },
  ];
  const bonus = Math.round(gains.reduce((n, g) => n + g.xp, 0) * (diffById(r.difficulty).xp - 1));
  if (bonus) gains.push({ label: tr`${diffById(r.difficulty).name}-Bonus`, xp: bonus });

  const wasDone = new Set(dailyStatus(s, now).filter(t => t.done).map(t => t.id));
  if (s.daily?.date !== today) s.daily = { date: today, prog: {} };
  for (const t of dailyList(today)) s.daily.prog[t.id] = Math.min(t.goal, (s.daily.prog[t.id] ?? 0) + t.of(r));
  const dailyNew = dailyStatus(s, now).filter(t => t.done && !wasDone.has(t.id));
  for (const t of dailyNew) { s.dailyDone++; gains.push({ label: tr`Tagesaufgabe: ${t.text}`, xp: t.xp }); }

  const achNew = ACHIEVEMENTS.filter(a => !s.ach[a.id] && a.of(s) >= a.goal);
  for (const a of achNew) { s.ach[a.id] = now.getTime(); gains.push({ label: tr`Erfolg: ${a.name}`, xp: a.xp }); }

  s.xp += gains.reduce((n, g) => n + g.xp, 0);
  const after = levelInfo(s.xp).level;
  const unlocked = TRACK.filter(t => t.level > before && t.level <= after);
  for (let k = starsAt(before) + 1; k <= starsAt(after); k++) unlocked.push({ kind: 'star', name: tr`${k}. Meisterstern`, level: LAST_TRACK_LEVEL + k * STAR_EVERY });
  s.updatedAt = now.getTime();
  return { state: s, gains, before, after, unlocked, achNew, dailyNew, record, oldBest: old.score ?? null };
}

/** Merkt sich die zuletzt gezeigten Motive (älteste zuerst), damit sie sich nicht ständig wiederholen. */
// Im Fußball-Quiz gibt es viel mehr Fragen als Flaggen oder Tiere, also merkt es sich auch mehr
export const recentMax = id => ({ fussball: 400, vergleich: 200, autos: 300, marken: 200, spieler: 90, unterschied: 7 }[id] ?? 80);
export function remember(state, gameId, ids) {
  const old = (state.recent[gameId] ?? []).filter(id => !ids.includes(id));
  state.recent[gameId] = [...old, ...ids].slice(-recentMax(gameId));
}

/* ---------- Liga gegen Computerfiguren ---------- */
export const LEAGUE = [
  ['Omega', 1500000], ['Titan', 900000], ['Kobalt', 600000], ['Volta', 400000], ['Pixel', 250000], ['Schraubi', 160000],
  ['Zack', 100000], ['Mikro', 60000], ['Toasti', 35000], ['Knopf', 18000], ['Bolzen', 8000], ['Fussel', 2500],
].map(([name, points]) => ({ name: tr(name), points }));

/* ---------- Zwei Spielstände zusammenführen (Gerät + Konto) ---------- */
export function mergeStates(a, b) {
  if (!a || !b) return a ?? b;
  if (a.epoch !== b.epoch) return a.epoch > b.epoch ? a : b;
  const newer = a.updatedAt >= b.updatedAt ? a : b, older = newer === a ? b : a;
  const max = (x, y, name) => {
    if (typeof x === 'number' && typeof y === 'number') return name === 'ms' ? Math.min(x, y) : Math.max(x, y);
    if (x && y && typeof x === 'object' && !Array.isArray(x)) {
      const out = { ...y, ...x };
      for (const k of Object.keys(x)) if (k in y) out[k] = max(x[k], y[k], k);
      return out;
    }
    return x ?? y;
  };
  const m = structuredClone(newer);
  for (const k of ['xp', 'points', 'games', 'wins', 'losses', 'draws', 'bestStreak', 'correct', 'flawless', 'hardWins', 'extremeWins', 'friendGames', 'friendWins', 'dailyDone', 'perGame', 'best', 'ach']) m[k] = max(newer[k], older[k], k);
  if (newer.daily && older.daily?.date === newer.daily.date) m.daily = max(newer.daily, older.daily);
  m.solo = { games: max(newer.solo.games, older.solo.games), runs: newer.solo.runs };
  const seen = new Set();
  m.top = [...newer.top, ...older.top].filter(t => !seen.has(t.at) && seen.add(t.at)).sort((x, y) => y.score - x.score).slice(0, 20);
  return m;
}
/** Liest gespeicherte Daten tolerant ein (auch aus älteren Versionen). */
export function reviveState(raw) {
  const base = newState();
  if (!raw || typeof raw !== 'object') return base;
  const s = { ...base, ...raw, settings: { ...base.settings, ...raw.settings }, last: { ...base.last, ...raw.last } };
  for (const k of Object.keys(base)) if (typeof base[k] === 'number' && !Number.isFinite(s[k])) s[k] = base[k];
  for (const k of ['perGame', 'best', 'ach', 'adapt', 'recent']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
  if (!s.soloRecent || typeof s.soloRecent !== 'object') s.soloRecent = {};
  const solo = s.solo && typeof s.solo === 'object' ? s.solo : {}; s.solo = { games: {}, runs: {} }; // fehlt in älteren Spielständen
  for (const [id, g] of Object.entries(solo.games ?? {})) if (g && typeof g === 'object') s.solo.games[id] = Object.fromEntries(['best', 'points', 'done', 'correct', 'tries'].map(k => [k, Number.isFinite(g[k]) ? g[k] : 0]));
  for (const [id, r] of Object.entries(solo.runs ?? {})) if (choiceById(id) && Number.isInteger(r?.at) && r.at > 0 && r.at < SOLO[id].count && Array.isArray(r.avoid)) s.solo.runs[id] = r;
  if (!Array.isArray(s.top)) s.top = [];
  s.top = s.top.filter(t => gameById(t?.game));
  for (const k of Object.keys(s.recent)) if (!Array.isArray(s.recent[k])) delete s.recent[k];
  delete s.settings.colorHelp; // gehörte zum entfernten Farben-Duell
  if (!choiceById(s.last.game)) s.last.game = base.last.game;
  if (!diffById(s.last.diff)) s.last.diff = base.last.diff; // „Einfach“ gibt es nicht mehr
  s.settings.seconds = Math.min(SECONDS.max, Math.max(SECONDS.min, Math.round(s.settings.seconds) || SECONDS.start));
  for (const [kind, { list }] of Object.entries(KINDS)) if (!list.some(([id]) => id === s[kind])) s[kind] = base[kind];
  s.name = String(s.name).slice(0, 14) || base.name;
  if ([tr('Spieler'), 'Player'].includes(s.name)) s.name = base.name; // nie geändert: folgt der Sprache
  return s;
}
