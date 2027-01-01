import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readdirSync } from 'node:fs';
import { createTasks, QUESTIONS } from '../js/games/tasks.js';
import { GAMES, DIFFS, RANDOM, choiceById } from '../js/games/catalog.js';
import { planAi } from '../js/opponents/ai.js';
import { scoreMatch, decide, quizPoints } from '../js/core/scoring.js';
import { createRng } from '../js/core/rng.js';
import { COUNTRIES, countryById, SAME_FLAG, LOOKALIKE } from '../js/data/countries.js';
import { ANIMALS, CONFUSABLE } from '../js/data/animals.js';
import { CLUBS, SIMILAR } from '../js/data/clubs.js';
import { CREDITS } from '../js/data/credits.js';
import { FOOTBALL, TOPICS } from '../js/data/football.js';
import { STATS } from '../js/data/stats.js';
import { clear, MISS_MS, SPOT_ROUNDS } from '../js/games/tasks.js';
import { MAKES, CARS, SISTERS } from '../js/data/cars.js';
import { CAR_CREDITS } from '../js/data/credits-cars.js';
import { SCENES, SIZE } from '../js/data/spots.js';
import { PRODUCTS, RIVALS, TWINS, BRAND_COUNT } from '../js/data/brands.js';
import { BRAND_CREDITS } from '../js/data/credits-brands.js';
import { PLAYERS } from '../js/data/players.js';
import { PLAYER_CREDITS } from '../js/data/credits-players.js';
import { createSolo } from '../js/games/tasks.js';
import { CHOICES, SOLO, medalSteps } from '../js/games/catalog.js';
import * as P from '../js/core/progress.js';

const ALL_QUIZ = GAMES.filter(g => g.mode === 'quiz'), QUIZ = ALL_QUIZ.filter(g => !['fussball', 'vergleich', 'autos', 'marken', 'spieler'].includes(g.id)), file = p => new URL('../' + p, import.meta.url);
const each = (fn, list = GAMES, n = 200) => { for (const g of list) for (const d of DIFFS) for (let s = 1; s <= n; s++) fn(g, d.id, s * 7919); };

test('genau die gewünschten Minispiele sind da', () => {
  assert.deepEqual(GAMES.map(g => g.id), ['laender', 'staedte', 'tiere', 'vereine', 'fussball', 'vergleich', 'autos', 'marken', 'spieler', 'unterschied', 'memory']); assert.equal(RANDOM.name, 'Zufall');
  for (const old of ['blitz', 'colors', 'shapes', 'math']) assert.equal(choiceById(old), undefined);
});
test('Länderdaten: 195 Staaten, alles eindeutig, Flaggen vorhanden', () => {
  assert.equal(COUNTRIES.length, 195);
  for (const k of ['id', 'name', 'capital']) assert.equal(new Set(COUNTRIES.map(c => c[k])).size, 195, k);
  assert.equal(readdirSync(file('flags')).length, 195);
  for (const c of COUNTRIES) {
    assert.ok(statSync(file(`flags/${c.id}.webp`)).size > 30, c.id); assert.ok(c.name && c.capital && c.region && [1, 2, 3].includes(c.tier), c.id);
    assert.ok(!c.cities.includes(c.capital) && !c.cities.some(x => c.blocked.includes(x)) && !c.blocked.includes(c.capital), c.id);
  }
  for (const id of [...SAME_FLAG, ...LOOKALIKE].flat()) assert.ok(countryById[id], id);
});
test('Tierdaten: eindeutig, Foto und Bildnachweis vorhanden', () => {
  assert.equal(new Set(ANIMALS.map(a => a.name)).size, ANIMALS.length); assert.equal(readdirSync(file('animals')).length, ANIMALS.length);
  for (const a of ANIMALS) { assert.ok(existsSync(file(`animals/${a.id}.webp`)), a.id); assert.equal(CREDITS[a.id].length, 3); assert.ok(CREDITS[a.id].every(Boolean), a.id); }
  assert.equal(Object.keys(CREDITS).length, ANIMALS.length);
  for (const id of CONFUSABLE.flat()) assert.ok(ANIMALS.some(a => a.id === id), id);
});
test('Vereinsdaten: eindeutig, Logo vorhanden, alle Stufen gut gefüllt', () => {
  for (const k of ['id', 'name']) assert.equal(new Set(CLUBS.map(c => c[k])).size, CLUBS.length, k);
  assert.deepEqual(readdirSync(file('clubs')).sort(), CLUBS.map(c => c.id + '.webp').sort());
  for (const c of CLUBS) { assert.ok(statSync(file(`clubs/${c.id}.webp`)).size > 500, c.id); assert.ok(c.name && c.country && c.region && [1, 2, 3, 4].includes(c.tier), c.id); }
  for (const t of [1, 2, 3, 4]) assert.ok(CLUBS.filter(c => c.tier === t).length >= 50, 'Stufe ' + t);
  for (const id of SIMILAR.flat()) assert.ok(CLUBS.some(c => c.id === id), id);
});
test('Autodaten: Marke, Stufe, Ansicht, Foto und Bildnachweis', () => {
  assert.ok(CARS.length > 800); assert.equal(MAKES.length, 99); assert.equal(new Set(CARS.map(c => c.id)).size, CARS.length);
  assert.deepEqual(readdirSync(file('cars')).sort(), CARS.map(c => c.id + '.webp').sort()); assert.deepEqual(Object.keys(CAR_CREDITS).sort(), CARS.map(c => c.id).sort());
  for (const c of CARS) { assert.ok(MAKES.some(m => m.name === c.brand) && c.model && 'vhs'.includes(c.view) && [1, 2, 3, 4].includes(c.tier), c.id); assert.ok(CAR_CREDITS[c.id][0] && CAR_CREDITS[c.id][1].startsWith('https://'), c.id); }
  for (const n of ['Mercedes-Benz', 'BMW', 'Audi', 'Volkswagen', 'Porsche', 'Ferrari', 'Lamborghini', 'Bugatti', 'McLaren', 'Toyota', 'Honda', 'Nissan', 'Ford', 'Chevrolet', 'Tesla', 'Hyundai', 'Kia', 'Volvo', 'Opel', 'Renault', 'Peugeot']) assert.ok(CARS.some(c => c.brand === n), n);
  for (const n of SISTERS.flat()) assert.ok(MAKES.some(m => m.name === n), n);
});
test('Automarken: 10 verschiedene Marken, eindeutige Antworten, gemischte Ansichten, kaum Wiederholungen', () => each((g, d, s) => {
  const st = P.newState(), all = [];
  for (let k = 0; k < 4; k++) {
    const tasks = createTasks('autos', d, s + k, st.recent.autos), cars = tasks.map(t => CARS.find(c => c.id === t.id)); assert.equal(tasks.length, QUESTIONS); assert.equal(new Set(cars.map(c => c.brand)).size, QUESTIONS);
    assert.ok(new Set(cars.map(c => c.view)).size >= 2);
    tasks.forEach((t, i) => { assert.equal(t.answer, cars[i].brand); assert.equal(new Set(t.options).size, 4); assert.equal(t.options.filter(o => o === t.answer).length, 1); for (const p of SISTERS.filter(p => p.includes(t.answer))) assert.ok(!t.options.some(o => o !== t.answer && p.includes(o)), t.options.join()); });
    all.push(...tasks.map(t => t.id)); P.remember(st, 'autos', tasks.map(t => t.id));
  }
  assert.equal(new Set(all).size, 40);
}, [{ id: 'autos' }], 250));
test('Markendaten: viele Marken, Foto und Nachweis vorhanden, Antworten machen dieselbe Art Produkt', () => {
  const own = PRODUCTS.filter(p => !p.id.startsWith('cars/')); assert.ok(BRAND_COUNT >= 140, BRAND_COUNT); assert.equal(new Set(PRODUCTS.map(p => p.id)).size, PRODUCTS.length);
  assert.deepEqual(readdirSync(file('marken')).sort(), own.map(p => p.id + '.webp').sort()); assert.deepEqual(Object.keys(BRAND_CREDITS).sort(), own.map(p => p.id).sort());
  for (const p of PRODUCTS) { if (p.id.includes('/')) assert.ok(existsSync(file(p.id + '.webp')), p.id); assert.ok([1, 2, 3, 4].includes(p.tier), p.id); assert.ok(RIVALS[p.kind].includes(p.brand), p.id); }
  for (const c of Object.values(BRAND_CREDITS)) assert.ok(c[0] && c[1].startsWith('https://'), c.join());
  for (const n of ['Nike', 'Adidas', 'Puma', 'Reebok', 'New Balance', 'Gucci', 'Louis Vuitton', 'Prada', 'Dior', 'Rolex', 'Mercedes-Benz', 'BMW', 'Audi', 'Ferrari', 'Porsche', 'Lamborghini', 'Apple', 'Samsung', 'Sony', 'Microsoft', 'Nintendo', 'Coca-Cola', 'Pepsi', 'Red Bull', 'Nutella', "McDonald's"]) assert.ok(PRODUCTS.some(p => p.brand === n), n);
});
test('Spielerdaten: eindeutig, Foto, freie Lizenz und Nachweis vorhanden', () => {
  for (const k of ['id', 'name']) assert.equal(new Set(PLAYERS.map(p => p[k])).size, PLAYERS.length, k);
  assert.ok(PLAYERS.length >= 50, PLAYERS.length); assert.deepEqual(readdirSync(file('spieler')).sort(), PLAYERS.map(p => p.id + '.webp').sort()); assert.deepEqual(Object.keys(PLAYER_CREDITS).sort(), PLAYERS.map(p => p.id).sort());
  for (const p of PLAYERS) { assert.ok(p.name && p.born > 1930 && p.land.length && ['TW', 'AB', 'MF', 'ST'].includes(p.pos) && [1, 2, 3, 4].includes(p.tier), p.id); const [who, url, lic] = PLAYER_CREDITS[p.id]; assert.ok(who && url.startsWith('https://') && /^(CC BY(-SA)? [\d.]+( \w+)?|CC0.*|gemeinfrei)$/.test(lic), p.id + lic); }
});
test('Marken und Spieler: 10 verschiedene, Antworten eindeutig und zufällig verteilt', () => {
  const pos = [0, 0, 0, 0];
  each((g, d, s) => {
    const st = P.newState(), all = [];
    for (let k = 0; k < 3; k++) {
      const tasks = createTasks(g.id, d, s + k, st.recent[g.id]); assert.equal(tasks.length, QUESTIONS); assert.equal(new Set(tasks.map(t => t.answer)).size, QUESTIONS);
      for (const t of tasks) {
        const item = (g.id === 'marken' ? PRODUCTS : PLAYERS).find(x => x.id === t.id); assert.equal(t.answer, item.brand ?? item.name); assert.equal(new Set(t.options).size, 4); assert.equal(t.options.filter(o => o === t.answer).length, 1); pos[t.options.indexOf(t.answer)]++;
        if (g.id === 'marken') { assert.ok(t.options.every(o => RIVALS[item.kind].includes(o))); for (const p of TWINS) if (p.includes(t.answer)) assert.ok(!t.options.some(o => o !== t.answer && p.includes(o)), t.options.join()); } else assert.ok(t.options.every(o => PLAYERS.some(p => p.name === o)));
      }
      all.push(...tasks.map(t => t.id)); P.remember(st, g.id, tasks.map(t => t.id));
    }
    if (g.id === 'marken') assert.equal(new Set(all).size, 30); else assert.ok(new Set(all).size >= 20, all.length);
  }, [{ id: 'marken' }, { id: 'spieler' }], 200);
  assert.ok(Math.max(...pos) / Math.min(...pos) < 1.1, pos.join());
});
test('Solo: jedes Spiel hat seine Herausforderung, Aufgaben ohne Wiederholung und immer gleich bei gleichem Startwert', () => {
  for (const g of CHOICES) for (let s = 1; s <= 25; s++) {
    const tasks = createSolo(g.id, s * 7919, []); assert.equal(tasks.length, SOLO[g.id].count, g.id); assert.deepEqual(tasks, createSolo(g.id, s * 7919, []));
    if (g.id !== 'memory') { const ids = tasks.filter(t => t.id && t.game !== 'memory').map(t => t.game + t.id); assert.equal(new Set(ids).size, ids.length, g.id); }
    for (const t of tasks) { assert.ok(t.game && (g.id === 'zufall' || t.game === g.id)); if (t.options) { assert.equal(t.options.filter(o => o === t.answer).length, 1); assert.equal(new Set(t.options).size, t.options.length); } }
  }
  for (const g of CHOICES) { const [a, b, c] = medalSteps(g.id); assert.ok(0 < a && a < b && b < c && c === SOLO[g.id].count); }
});
test('Solo: Fehler setzt zurück, Rekord bleibt, Abschluss gibt die Belohnung, das Duell bleibt unberührt', () => {
  const s0 = P.newState(); let s = P.applyMatch(s0, { gameId: 'laender', difficulty: 'medium', outcome: 'win', me: { points: 2000, correct: 9, wrong: 1, avgMs: 1500, bestMs: 800, bestStreak: 9 }, opp: { points: 900 } }).state;
  const duel = x => JSON.stringify([x.wins, x.games, x.points, x.best, x.perGame, x.recent, x.adapt, x.streak, x.correct, x.top]), before = duel(s), copy = structuredClone(s);
  let r = P.applySolo(s, { game: 'laender', streak: 37 }); assert.deepEqual(s, copy); assert.deepEqual([r.record, r.won, P.soloOf(r.state, 'laender').best], [true, false, 37]); s = r.state;
  r = P.applySolo(s, { game: 'laender', streak: 4 }); assert.deepEqual([r.record, P.soloOf(r.state, 'laender').best, P.soloOf(r.state, 'laender').correct, P.soloOf(r.state, 'laender').done], [false, 37, 41, 0]); assert.equal(r.state.solo.runs.laender, undefined); s = r.state;
  assert.equal(P.isOpen(s, 'title', 'solo-laender'), false); r = P.applySolo(s, { game: 'laender', streak: 50 }); s = r.state; assert.ok(r.won && r.record && r.medal === 3 && r.rewards.length); assert.equal(P.isOpen(s, 'title', 'solo-laender'), true); assert.equal(P.soloDone(s), 1);
  assert.equal(duel(s), before);
  // Speichern, Laden und Zusammenführen mit einem alten Spielstand ohne Solo
  assert.deepEqual(P.reviveState(JSON.parse(JSON.stringify(s))).solo, s.solo); const old = P.newState(); delete old.solo; delete old.soloRecent; old.wins = 7; const m = P.mergeStates(P.reviveState(old), s); assert.equal(P.soloOf(m, 'laender').best, 50); assert.equal(m.wins, 7); assert.equal(P.soloDone(P.reviveState(old)), 0);
  assert.equal(P.soloOf(P.reviveState({ solo: { games: { laender: { best: 'x' } }, runs: 4 } }), 'laender').best, 0);
});
test('Suchbilder: Bilder vorhanden, Trefferflächen im Bild, Unterschiede eines Duells überdecken sich nie', () => {
  assert.equal(SCENES.length, 10);
  for (const c of SCENES) { assert.ok(c.spots.length >= 17, c.id); assert.ok(existsSync(file(`suche/${c.id}.webp`))); for (const { n, box, hit, tier } of c.spots) { assert.ok(statSync(file(`suche/${c.id}-${n}.webp`)).size > 100); assert.ok([1, 2, 3].includes(tier)); for (const [x, y, w, h] of [box, hit]) assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= SIZE[0] && y + h <= SIZE[1], c.id + n); } }
  for (const { id: d } of DIFFS) for (let s = 0; s < 3000; s++) {
    const tasks = createTasks('unterschied', d, s * 13 + 1); assert.deepEqual(tasks.map(t => [t.spots.length, t.limit / 1000]), SPOT_ROUNDS[d]); assert.equal(new Set(tasks.map(t => t.id)).size, tasks.length);
    for (const t of tasks) { const c = SCENES.find(x => x.id === t.id); for (const a of t.spots) for (const b of t.spots) if (a.n < b.n) { assert.ok(!c.clash.some(p => p.includes(a.n) && p.includes(b.n))); const [x, y, w, h] = a.hit, [u, v, p, q] = b.hit, over = Math.max(0, Math.min(x + w, u + p) - Math.max(x, u)) * Math.max(0, Math.min(y + h, v + q) - Math.max(y, v)); assert.ok(over < 0.5 * Math.min(w * h, p * q), `${t.id} ${a.n}/${b.n}`); } }
  }
});
test('gleiches Setup ergibt gleiche Aufgaben', () => each((g, d, s) => {
  const avoid = COUNTRIES.slice(0, 40).map(c => c.id); assert.deepEqual(createTasks(g.id, d, s, avoid), createTasks(g.id, d, s, avoid)); }, GAMES, 40));
test('Quizfragen: 4 verschiedene Antworten, genau eine richtig, kein Motiv doppelt', () => each((g, d, s) => {
  const tasks = createTasks(g.id, d, s); assert.equal(tasks.length, QUESTIONS); assert.equal(new Set(tasks.map(t => t.id)).size, QUESTIONS);
  for (const t of tasks) {
    assert.equal(new Set(t.options).size, 4); assert.equal(t.options.filter(o => o === t.answer).length, 1); assert.ok(t.options.every(Boolean));
    if (g.id === 'tiere') { assert.equal(ANIMALS.find(a => a.id === t.id).name, t.answer); for (const p of CONFUSABLE.filter(p => p.includes(t.id))) for (const o of p) if (o !== t.id) assert.ok(!t.options.includes(ANIMALS.find(a => a.id === o).name)); }
    if (g.id === 'vereine') { assert.equal(CLUBS.find(c => c.id === t.id).name, t.answer); assert.ok(t.options.every(o => CLUBS.some(c => c.name === o))); for (const p of SIMILAR.filter(p => p.includes(t.id))) for (const o of p) if (o !== t.id) assert.ok(!t.options.includes(CLUBS.find(c => c.id === o).name)); }
    const c = countryById[t.id];
    if (g.id === 'laender') { assert.equal(c.name, t.answer); for (const p of SAME_FLAG.filter(p => p.includes(t.id))) for (const o of p) if (o !== t.id) assert.ok(!t.options.includes(countryById[o].name)); }
    if (g.id === 'staedte') { assert.equal(c.capital, t.answer); assert.equal(c.name, t.title); assert.ok(!t.options.some(o => c.blocked.includes(o)), t.title); }
  }
}, QUIZ, 1500));
test('jedes Motiv kommt auf jeder Stufe vor, die richtige Antwort steht überall gleich oft', () => {
  for (const g of QUIZ) for (const { id: d } of DIFFS) {
    const seen = new Set(), pos = [0, 0, 0, 0]; let recent = [];
    for (let s = 0; s < 1200; s++) for (const t of createTasks(g.id, d, s * 97 + 3)) { seen.add(t.id); pos[t.options.indexOf(t.answer)]++; }
    // Bei den Vereinen gibt es auf Mittel keine Experten-Logos und auf Extrem keine Weltklubs
    const all = g.id === 'vereine' ? CLUBS.filter(c => c.tier !== { medium: 4, extreme: 1 }[d]).length : g.id === 'tiere' ? ANIMALS.length : 195;
    assert.equal(seen.size, all, `${g.id} ${d}`); assert.ok(Math.max(...pos) / Math.min(...pos) < 1.15);
  }
});
test('Wiederholungen: in vier Duellen hintereinander kein Motiv doppelt', () => each((g, d, s) => {
  const state = P.newState(), all = [];
  for (let k = 0; k < 4; k++) { const ids = createTasks(g.id, d, s + k, state.recent[g.id]).map(t => t.id); all.push(...ids); P.remember(state, g.id, ids); }
  assert.equal(new Set(all).size, 40); for (let k = 0; k < 30; k++) P.remember(state, g.id, createTasks(g.id, d, s + 100 + k, state.recent[g.id]).map(t => t.id));
  assert.ok(state.recent[g.id].length <= P.recentMax(g.id));
}, QUIZ, 25));
test('Fußballfragen: viele, eindeutig, Antwort steht nicht in der Frage', () => {
  assert.ok(FOOTBALL.length > 2000, FOOTBALL.length); assert.equal(new Set(FOOTBALL.map(q => q.id)).size, FOOTBALL.length);
  for (const t of [1, 2, 3, 4]) assert.ok(FOOTBALL.filter(q => q.tier === t).length >= 150, 'Stufe ' + t);
  const titles = new Map();
  for (const q of FOOTBALL) {
    assert.ok(!titles.has(q.title), q.title); titles.set(q.title, q);
    assert.ok(q.answers.length && new Set(q.wrong).size === q.wrong.length && q.wrong.length >= 3, q.title); assert.ok(!q.wrong.some(w => q.answers.includes(w)), q.title); assert.ok(TOPICS[q.topic]);
    for (const x of [...q.answers, ...q.wrong]) assert.ok(typeof x === 'string' && x && !/undefined|NaN/.test(x), q.title);
    if (q.answers.length === 1 && q.answers[0].length > 2) assert.ok(!q.title.toLowerCase().includes(q.answers[0].toLowerCase()), q.title);
  }
});
test('Fußball-Quiz: 10 Fragen aus allen Themen, Antworten gehören zur Frage, Plätze zufällig', () => {
  const byId = Object.fromEntries(FOOTBALL.map(q => [q.id, q])), pos = [0, 0, 0, 0];
  each((g, d, s) => {
    const tasks = createTasks(g.id, d, s); assert.equal(tasks.length, 10); assert.equal(new Set(tasks.map(t => byId[t.id].group)).size, 10); assert.ok(new Set(tasks.map(t => t.topic)).size >= 4);
    for (const t of tasks) { const q = byId[t.id]; assert.equal(t.title, q.title); assert.ok(q.answers.includes(t.answer)); assert.equal(new Set(t.options).size, 4); assert.ok(t.options.every(o => o === t.answer || q.wrong.includes(o))); pos[t.options.indexOf(t.answer)]++; }
  }, [{ id: 'fussball' }], 400);
  assert.ok(Math.max(...pos) / Math.min(...pos) < 1.15, pos.join());
});
test('Mehr oder Weniger: Lösung stimmt mit den Zahlen überein, kein Land doppelt, nichts Strittiges', () => {
  assert.equal(STATS.length, 194); const pos = [0, 0], kinds = {}, pairs = new Set();
  for (const c of STATS) assert.ok(c.pop > 5000 && c.area > 1 && existsSync(file(`flags/${c.id}.webp`)), c.id);
  each((g, d, s) => {
    const tasks = createTasks(g.id, d, s); assert.equal(tasks.length, 10); assert.equal(new Set(tasks.flatMap(t => t.flags)).size, 20);
    for (const t of tasks) {
      const two = t.flags.map(id => STATS.find(c => c.id === id)), less = /weniger|kleiner/.test(t.title); assert.deepEqual(t.options, two.map(c => c.name)); assert.deepEqual(t.values, two.map(c => c[t.by])); assert.ok(clear(...two, t.by));
      assert.equal(t.answer, two[(t.values[0] > t.values[1]) !== less ? 0 : 1].name, t.title); pos[t.options.indexOf(t.answer)]++; kinds[t.title] = (kinds[t.title] ?? 0) + 1; pairs.add(t.id);
    }
  }, [{ id: 'vergleich' }], 400);
  assert.ok(Math.max(...pos) / Math.min(...pos) < 1.1); assert.equal(Object.keys(kinds).length, 6); assert.ok(pairs.size > 5000, pairs.size);
  const get = id => STATS.find(c => c.id === id); assert.ok(get('in').pop > get('cn').pop && get('ru').area > get('ca').area && get('mc').density > get('sg').density);
});
test('neue Spiele: 20 Duelle hintereinander ohne doppelte Aufgabe', () => {
  for (const id of ['fussball', 'vergleich']) for (const { id: d } of DIFFS) {
    const state = P.newState(), all = []; for (let k = 0; k < 20; k++) { const ids = createTasks(id, d, 77 + k * 13, state.recent[id]).map(t => t.id); all.push(...ids); P.remember(state, id, ids); }
    console.log(id, d, 'verschiedene Aufgaben in 20 Duellen:', new Set(all).size); assert.ok(new Set(all).size >= 195);
  }
});
test('schwerer heißt seltener', () => { for (const g of ALL_QUIZ) {
  const mean = d => { let n = 0; for (let s = 0; s < 200; s++) n += createTasks(g.id, d, s).reduce((a, t) => a + t.tier, 0); return n / 2000; };
  assert.ok(mean('medium') < mean('hard') - 0.1 && mean('hard') < mean('extreme') - 0.1); } });
test('Gedächtnis: Folgen sind lösbar', () => { for (const d of DIFFS) for (const t of createTasks('memory', d.id, 5)) assert.ok(t.seq.length >= 3 && t.seq.every((n, i) => n < t.pads && n !== t.seq[i - 1])); });
test('Mittel, Schwer und Extrem, Bedenkzeit 10 bis 20 Sekunden', () => {
  assert.deepEqual(DIFFS.map(d => d.id), ['medium', 'hard', 'extreme']);
  for (const n of [10, 13, 20]) assert.ok(createTasks('laender', 'hard', 1, [], n).every(t => t.limit === n * 1000));
  assert.deepEqual([undefined, 3, 99, 14, 'x'].map(seconds => P.reviveState({ settings: { seconds } }).settings.seconds), [10, 10, 20, 14, 10]);
});
test('Wertung: falsch und Zeitablauf geben 0, schneller gibt mehr', () => {
  const t = {};
  assert.equal(quizPoints({ ok: false, ms: 10 }), 0); assert.equal(quizPoints({ ok: true, ms: 18000 }), 200); assert.equal(quizPoints({ ok: true, ms: 0 }), 300);
  const r = scoreMatch('quiz', [t, t, t], { me: [{ i: 0, ok: true, ms: 4000 }, { i: 1, ok: false, ms: 900 }, { i: 2, ok: true, ms: 2000 }], opp: [{ i: 0, ok: false, ms: 8000, pick: null }] });
  assert.deepEqual(r.me, { points: 540, correct: 2, wrong: 1, bestStreak: 1, avgMs: 3000, bestMs: 2000 }); assert.equal(r.opp.points, 0); assert.equal(decide(r), 'win');
});
test('Computer: Angaben passen zur gewählten Antwort und zum Zeitlimit', () => each((g, d, s) => {
  const tasks = createTasks(g.id, d, s), log = planAi(g.id, d, tasks, s); assert.equal(log.length, tasks.length);
  if (g.mode === 'quiz') log.forEach((e, i) => { assert.equal(e.i, i); assert.ok(e.ms <= tasks[i].limit); assert.equal(e.ok, e.pick !== null && tasks[i].options[e.pick] === tasks[i].answer); });
}));

// Modell eines Durchschnittsspielers mit eigenem Tempo und Wissen
function human(g, tasks, seed) {
  const rng = createRng(seed + 99), n = b => b * Math.exp(rng.gauss() * 0.18);
  if (g.id === 'memory') return tasks.map((t, i) => { const L = t.seq.length, bad = rng.chance(0.045 * (L - 2) ** 1.5); return { i, taps: bad ? 2 : L, done: !bad, ms: L * n(480) }; });
  if (g.id === 'unterschied') return tasks.map((t, i) => { // findet Großes schnell, Kleines spät, tippt manchmal daneben
    const pace = Math.exp(rng.gauss() * 0.2), at = t.spots.map(s => 1100 + -Math.log(1 - rng.next() * 0.985) * [8500, 13500, 21500][s.tier - 1] * pace).sort((a, b) => a - b); let late = 0, misses = 0, n = 0, last = 0;
    for (const x of at) { if (rng.chance(0.14)) { misses++; late += MISS_MS; } last = Math.max(x, last + 800); if (last + late >= t.limit) break; n++; }
    return { i, found: n, misses, done: n === t.spots.length, ms: n === t.spots.length ? last + late : t.limit };
  });
  return tasks.map((t, i) => { const know = [0.92, 0.68, 0.45][t.tier - 1], ok = rng.chance(t.options.length === 2 ? (1 + know) / 2 : know); return { i, ms: Math.min(t.limit, n(ok ? 2700 : 3600) * ({ fussball: 1.45, vergleich: 1.15 }[g.id] ?? 1)), ok }; });
}
test('Computer ist fair: mittlerer Gegner schlagbar, schwerer fordernd', () => {
  for (const g of GAMES) {
    const rate = {};
    for (const { id: d } of DIFFS) for (const adapt of [-1, 0, 1]) {
      let w = 0; const N = 500;
      for (let s = 0; s < N; s++) {
        const tasks = createTasks(g.id, d, s * 31 + 5);
        w += decide(scoreMatch(g.mode, tasks, { me: human(g, tasks, s * 31 + 5), opp: planAi(g.id, d, tasks, s * 31 + 5, adapt) })) === 'win';
      }
      rate[d + adapt] = Math.round(100 * w / N);
    }
    console.log(g.name.padEnd(20), 'Siegquote des Durchschnittsspielers in %:', JSON.stringify(rate));
    assert.ok(rate.medium0 > rate.hard0 && rate.hard0 > rate.extreme0);
    assert.ok(rate.medium0 >= 35 && rate.medium0 <= 75, 'mittel');
    assert.ok(rate.hard0 >= 4 && rate.hard0 <= 40, 'schwer'); assert.ok(rate['extreme-1'] >= 1, 'extrem bleibt möglich');
    assert.ok(rate['hard-1'] > rate.hard1, 'Anpassung wirkt');
  }
});

const result = (o = {}) => ({ gameId: 'laender', difficulty: 'medium', outcome: 'win', me: { points: 2000, correct: 14, wrong: 0, avgMs: 1500, bestMs: 800, bestStreak: 14 }, opp: { points: 900 }, ...o });

test('Fortschritt: XP, Rekord, Erfolge, Eingabe bleibt unverändert', () => {
  const s0 = P.newState(), copy = structuredClone(s0), r = P.applyMatch(s0, result(), new Date(2026, 5, 1));
  assert.deepEqual(s0, copy);
  assert.equal(r.state.wins, 1); assert.equal(r.record, true); assert.equal(r.oldBest, null);
  assert.ok(r.achNew.some(a => a.id === 'first'));
  assert.equal(r.state.xp, r.gains.reduce((n, g) => n + g.xp, 0));
  const r2 = P.applyMatch(r.state, result({ outcome: 'loss', me: { ...result().me, points: 100 } }), new Date(2026, 5, 2));
  assert.equal(r2.record, false); assert.equal(r2.state.streak, 0); assert.equal(r2.state.dayStreak, 2);
});
test('alte Spielstände laden weiter: Fortschritt bleibt, entfernte Spiele verschwinden', () => {
  const old = { v: 1, epoch: 0, updatedAt: 9, name: 'Lena', xp: 900, points: 50000, wins: 12, games: 20, title: 'farbprofi', perGame: { blitz: { games: 9, wins: 5 }, memory: { games: 4, wins: 3 } },
    best: { 'blitz:easy': { score: 1500, ms: 280 }, 'memory:easy': { score: 2100, ms: 300 } }, ach: { all5: 1, ms300: 2 }, adapt: { 'math:easy': 0.4 }, last: { game: 'colors', diff: 'easy' },
    top: [{ game: 'math', diff: 'easy', score: 1, at: 1 }, { game: 'memory', diff: 'easy', score: 2, at: 2 }], settings: { colorHelp: true, sound: 0.2 } };
  const s = P.reviveState(structuredClone(old));
  assert.deepEqual([s.name, s.xp, s.points, s.wins, s.title, s.settings.sound], ['Lena', 900, 50000, 12, 'farbprofi', 0.2]);
  assert.deepEqual(s.last, { game: 'laender', diff: 'medium' }); assert.deepEqual(s.top.map(t => t.game), ['memory']); assert.ok(!('colorHelp' in s.settings));
  const r = P.applyMatch(s, result()); assert.equal(r.state.wins, 13); assert.equal(r.state.perGame.laender.correct, 14); assert.equal(P.reviveState({ last: { game: 'zufall' } }).last.game, 'zufall');
  assert.ok(P.dailyStatus(s).length === 3 && P.ACHIEVEMENTS.every(a => Number.isFinite(a.of(s))));
});
test('Belohnungspfad: jede Freischaltung genau einmal, danach endlos Sterne', () => {
  const keys = P.TRACK.map(t => t.kind + t.id);
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(P.unlockedCount(P.LAST_TRACK_LEVEL), P.TOTAL_ITEMS);
  assert.equal(P.nextReward(500).kind, 'star'); assert.ok(P.nextReward(500).level > 500);
  let s = P.newState(), n = 0; while (P.levelInfo(s.xp).level < P.LAST_TRACK_LEVEL) { s = P.applyMatch(s, result({ outcome: n++ % 2 ? 'win' : 'loss' })).state; }
  console.log(`Alle ${P.TRACK.length} Pfad-Belohnungen nach ca. ${n} Duellen (Level ${P.LAST_TRACK_LEVEL})`);
});
test('Tagesaufgaben: 3 pro Tag, werden nur einmal belohnt', () => {
  const d = new Date(2026, 0, 5); let s = P.newState(), total = 0;
  for (let i = 0; i < 30; i++) for (const g of GAMES) { const r = P.applyMatch(s, result({ gameId: g.id, difficulty: 'hard', me: { ...result().me, bestMs: 250 } }), d); total += r.dailyNew.length; s = r.state; }
  assert.equal(total, 3); assert.ok(P.dailyStatus(s, d).every(t => t.done));
  assert.ok(P.dailyStatus(s, new Date(2026, 0, 6)).every(t => !t.done));
});
test('Zusammenführen: nichts geht verloren, Zurücksetzen gewinnt', () => {
  const a = { ...P.newState(), xp: 50, wins: 3, best: { 'memory:easy': { score: 1, ms: 300 } }, updatedAt: 2, name: 'Neu' };
  const b = { ...P.newState(), xp: 90, wins: 1, best: { 'memory:easy': { score: 5, ms: 400 } }, updatedAt: 1, name: 'Alt' };
  const m = P.mergeStates(a, b);
  assert.deepEqual([m.xp, m.wins, m.name, m.best['memory:easy']], [90, 3, 'Neu', { score: 5, ms: 300 }]);
  assert.equal(P.mergeStates(P.newState(9), b).xp, 0);
  assert.equal(P.reviveState({ xp: 'kaputt', top: 4, avatar: 'x' }).xp, 0);
});

test('Online: Angaben vom anderen Gerät werden geprüft', async () => {
  const { cleanName, cleanAvatar, cleanSetup } = await import('../js/online/lobby.js'), { cleanEvent } = await import('../js/online/friend.js');
  assert.equal(/[<>&"'`]/.test(cleanName('<img src="x">&`')), false); assert.equal(cleanName(null), 'Freund'); assert.equal(cleanName('Jörg Ä.'), 'Jörg Ä.');
  assert.equal(cleanAvatar('"><b>'), 'funke');
  assert.equal(cleanSetup({ gameId: 'x', difficulty: 'hard', seed: 1 }), null); assert.equal(cleanSetup({ gameId: 'tiere', difficulty: 'easy', seed: 1 }), null);
  assert.equal(cleanSetup({ gameId: 'tiere', difficulty: 'hard', seed: 1, seconds: 500 }).seconds, 20);
  const task = { options: ['a', 'b', 'c', 'd'], answer: 'c', limit: 10000 };
  assert.deepEqual(cleanEvent({ i: 0, ms: -5, ok: true, pick: 1 }, 0, task, 'quiz'), { i: 0, ms: 0, pick: 1, ok: false });
  assert.equal(cleanEvent({ i: 0, ms: 5, pick: 7 }, 0, task, 'quiz'), null); assert.equal(cleanEvent({ i: 1, ms: 5, pick: 1 }, 0, task, 'quiz'), null);
  const spots = { spots: [1, 2, 3], limit: 30000 };
  assert.deepEqual(cleanEvent({ i: 0, ms: 9000, found: 3, misses: 1, done: false }, 0, spots, 'spot'), { i: 0, found: 3, misses: 1, done: true, ms: 9000 });
  const odd = cleanEvent({ i: 0, ms: 1, found: 99, misses: -4, done: true }, 0, spots, 'spot'); assert.ok(odd === null || (odd.found <= 3 && odd.misses >= 0));
  assert.deepEqual(cleanEvent({ i: 0, ms: 99999, taps: 2, done: true }, 0, { seq: [1, 2, 3] }, 'memory'), { i: 0, taps: 2, done: false, ms: 6100 });
});
test('Online-Duell zählt für Freundes-Erfolge, nicht als Sieg gegen Omega', async () => {
  const P = await import('../js/core/progress.js'), side = { points: 1000, correct: 5, wrong: 1, avgMs: 2000, bestMs: 1900 };
  const s = P.applyMatch(P.newState(), { gameId: 'laender', difficulty: 'hard', outcome: 'win', me: side, opp: side, online: true }).state;
  assert.deepEqual([s.friendGames, s.friendWins, s.hardWins, s.wins, Object.keys(s.adapt).length], [1, 1, 0, 1, 0]);
});
test('Ausgeblendete Spiele: heute keine, Webseite zeigt alle elf', async () => {
  const { HIDDEN } = await import('../js/config.js'), { ALL_GAMES } = await import('../js/games/catalog.js');
  assert.deepEqual(HIDDEN, []); assert.equal(ALL_GAMES.length, 11);
});
test('Online-Angebot bleibt klein genug (höchstens 4 KB je Gerät)', async () => {
  const { cleanSetup } = await import('../js/online/lobby.js');
  for (const g of GAMES) { const s = P.newState(); for (let k = 0; k < 60; k++) P.remember(s, g.id, createTasks(g.id, 'hard', k, s.recent[g.id]).map(t => t.id ?? 'x')); const size = JSON.stringify(cleanSetup({ gameId: g.id, difficulty: 'hard', seed: 4e9, seconds: 20, avoid: s.recent[g.id] })).length; assert.ok(size < 2600, g.id + size); }
});
test('Prüfzahl: gleich bei gleichem Duell, anders bei anderem Startwert', async () => {
  const { checkOf, cleanSetup } = await import('../js/online/lobby.js');
  for (const g of GAMES) { const s = seed => cleanSetup({ gameId: g.id, difficulty: 'hard', seed, seconds: 12, avoid: [] }); assert.equal(checkOf(s(5)), checkOf(s(5))); assert.notEqual(checkOf(s(5)), checkOf(s(6))); }
});
test('Englisch: jeder Text übersetzt, Werte vollständig, Antworten eindeutig', async () => {
  const { EN } = await import('../js/data/en.js'), { translate } = await import('../js/i18n.js'), { readFileSync } = await import('node:fs'), need = new Set();
  // Texte im Quelltext: tr('…') und tr`…${…}…`
  for (const f of ['main.js', 'duel.js', 'solo.js', 'games/views.js', 'games/spot.js', 'games/catalog.js', 'core/progress.js', 'online/lobby.js']) {
    const src = readFileSync(file('js/' + f), 'utf8');
    for (const m of src.matchAll(/\btr\('([^']+)'\)/g)) need.add(m[1]);
    for (let at = src.indexOf('tr`'); at >= 0; at = src.indexOf('tr`', at + 3)) {
      let key = '', i = at + 3; for (; src[i] !== '`'; i++) { if (src[i] === '$' && src[i + 1] === '{') { let n = 0, q = false; for (i++; ; i++) { if (src[i] === '`') q = !q; if (src[i] === '{') n++; if (src[i] === '}' && !--n) break; } key += '{}'; } else key += src[i]; }
      need.add(key);
    }
  }
  const { ALL_GAMES } = await import('../js/games/catalog.js');
  for (const g of [...ALL_GAMES, RANDOM, ...DIFFS]) for (const k of ['name', 'short', 'rule', 'note', 'unit', 'text']) if (g[k]) need.add(g[k]);
  for (const k of [P.AVATARS, P.DESIGNS, P.TITLES, P.PATTERNS]) for (const [, n] of k) need.add(n);
  for (const g of Object.values(SOLO)) { need.add(g.goal); need.add(g.unit); } for (const r of P.SOLO_REWARDS) need.add(r.name);
  for (const a of P.ACHIEVEMENTS) { need.add(a.name); need.add(a.text); } for (const l of P.LEAGUE) need.add(l.name);
  for (const c of COUNTRIES) for (const x of [c.name, c.capital, ...c.cities, c.note]) if (x) need.add(x);
  for (const a of ANIMALS) need.add(a.name);
  assert.ok(need.size > 800, need.size); assert.deepEqual([...need].filter(k => !(k in EN)), []);
  const holes = s => (s.match(/\{\d?\}/g) ?? []).length; for (const [k, v] of Object.entries(EN)) assert.equal(holes(k), holes(v), k);
  for (const l of [COUNTRIES.map(c => c.name), COUNTRIES.map(c => c.capital), ANIMALS.map(a => a.name), CLUBS.map(c => c.name)]) assert.equal(new Set(l.map(x => translate('en', x))).size, l.length);
  each((g, d, s) => { for (const t of createTasks(g.id, d, s)) assert.equal(new Set(t.options.map(o => translate('en', o))).size, t.options.length, t.options.join()); }, ALL_QUIZ, 400);
  for (const q of FOOTBALL) for (const x of [q.title, ...q.answers, ...q.wrong]) assert.ok(x in EN, x);
  assert.equal(translate('en', ['Level ', ' erreicht!'], [7]), 'Level 7 reached!'); assert.equal(translate('de', 'Punkte§Muster'), 'Punkte'); assert.equal(translate('en', 'Punkte§Muster'), 'Dots');
});
