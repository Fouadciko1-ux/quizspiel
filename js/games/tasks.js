// Aufgabengeneratoren. Nur Daten, keine Oberfläche – so können zwei Geräte
// mit demselben Startwert dieselben Aufgaben erzeugen.
import { createRng } from '../core/rng.js';
import { GAMES, SECONDS, SOLO } from './catalog.js';
import { COUNTRIES, SAME_FLAG, LOOKALIKE } from '../data/countries.js';
import { ANIMALS, CONFUSABLE } from '../data/animals.js';
import { CLUBS, SIMILAR } from '../data/clubs.js';
import { FOOTBALL, TOPICS } from '../data/football.js';
import { STATS } from '../data/stats.js';
import { CARS, MAKES, SISTERS } from '../data/cars.js';
import { PRODUCTS, RIVALS, TWINS } from '../data/brands.js';
import { PLAYERS } from '../data/players.js';
import { SCENES } from '../data/spots.js';

export const QUESTIONS = 10;

/* ---------- Gedächtnis ---------- */
function memory(rng, diff) {
  const lengths = { medium: [3, 4, 5, 6], hard: [4, 5, 6, 7], extreme: [5, 6, 7, 8] }[diff];
  const pads = diff === 'medium' ? 4 : 6;
  const step = { medium: 500, hard: 400, extreme: 340 }[diff];
  return lengths.map((len, r) => {
    const seq = [];
    while (seq.length < len) {
      const n = rng.int(0, pads - 1);
      if (seq.at(-1) !== n) seq.push(n);
    }
    return { seq, pads, step: step - r * 25 };
  });
}

/* ---------- Quizspiele ---------- */
// Anteil bekannter / mittlerer / seltener Motive. Auf jeder Stufe kann alles vorkommen.
const MIX = { medium: [0.35, 0.4, 0.25], hard: [0.15, 0.4, 0.45], extreme: [0.05, 0.25, 0.7] };
// Vereine haben vier Bekanntheitsstufen: Weltklubs, bekannte, weniger bekannte, Experten
const CLUB_MIX = { medium: [0.4, 0.4, 0.2, 0], hard: [0.1, 0.35, 0.4, 0.15], extreme: [0, 0.1, 0.4, 0.5] };
const pairs = groups => (a, b) => groups.some(g => g.includes(a) && g.includes(b));
const sameFlag = pairs(SAME_FLAG), confusable = pairs(CONFUSABLE), similar = pairs(SIMILAR);

/** Zieht Motive ohne Doppelte. Zuletzt gesehene (avoid, älteste zuerst) kommen nur, wenn sonst nichts übrig ist. */
function draw(rng, pool, avoid, mix) {
  const used = new Set(), seen = new Map(avoid.map((id, i) => [id, i])), out = [];
  while (out.length < QUESTIONS) {
    let x = rng.next(), tier = 1;
    for (const share of mix) { if (x < share || tier === mix.length) break; x -= share; tier++; }
    let open = pool.filter(p => p.tier === tier && !used.has(p.id)); if (!open.length) open = pool.filter(p => !used.has(p.id)); // Stufe aufgebraucht
    const fresh = open.filter(p => !seen.has(p.id));
    const item = fresh.length ? rng.pick(fresh) : open.sort((p, q) => seen.get(p.id) - seen.get(q.id))[0];
    used.add(item.id); out.push(item);
  }
  return out;
}
/** Nimmt der Reihe nach Vorschläge an, bis drei verschiedene falsche Antworten zusammen sind. */
function wrongAnswers(answer, candidates) {
  const out = [];
  for (const c of candidates) { if (c !== answer && !out.includes(c)) out.push(c); if (out.length === 3) break; }
  return out;
}
const question = (rng, item, answer, wrong) => ({ id: item.id, tier: item.tier, answer, options: rng.shuffle([answer, ...wrong]) });
const near = (item, list, key) => list.filter(x => x[key] === item[key]);
const upTo = (tier, list) => list.filter(x => x.tier <= tier);

function laender(rng, diff, avoid) {
  return draw(rng, COUNTRIES, avoid, MIX[diff]).map(c => {
    const others = COUNTRIES.filter(x => x.id !== c.id && !sameFlag(x.id, c.id));
    const twins = LOOKALIKE.filter(g => g.includes(c.id)).flat(), alike = rng.shuffle(others.filter(x => twins.includes(x.id)));
    const region = rng.shuffle(near(c, others, 'region')), any = rng.shuffle(upTo(Math.max(2, c.tier), others));
    const list = { medium: [...alike.slice(0, 1), ...region.slice(0, 1), ...any], hard: [...alike.slice(0, 2), ...region, ...any] }[diff === 'medium' ? diff : 'hard'];
    return question(rng, c, c.name, wrongAnswers(c.name, list.map(x => x.name)));
  });
}
function staedte(rng, diff, avoid) {
  return draw(rng, COUNTRIES, avoid, MIX[diff]).map(c => {
    // Städte, die teilweise richtig wären (Regierungssitz, frühere Hauptstadt), sind gesperrt
    const free = list => rng.shuffle(list).filter(city => !c.blocked.includes(city));
    const others = COUNTRIES.filter(x => x.id !== c.id);
    const own = rng.chance({ medium: 0.6, hard: 0.85, extreme: 1 }[diff]) ? free(c.cities).slice(0, 1) : [];
    const region = free(near(c, others, 'region').map(x => x.capital));
    const any = free(upTo(Math.max(2, c.tier), others).flatMap(x => (x.tier === 1 && x.cities.length ? [x.capital, x.cities[0]] : [x.capital])));
    const list = { medium: [...own, ...region.slice(0, 1), ...any], hard: [...own, ...region, ...any] }[diff === 'medium' ? diff : 'hard'];
    return { ...question(rng, c, c.capital, wrongAnswers(c.capital, list)), title: c.name, note: c.note };
  });
}
function tiere(rng, diff, avoid) {
  // Innerhalb eines Duells werden die Tiere immer seltener
  return draw(rng, ANIMALS, avoid, MIX[diff]).sort((a, b) => a.tier - b.tier).map(t => {
    const others = ANIMALS.filter(x => x.id !== t.id && !confusable(x.id, t.id));
    const group = rng.shuffle(near(t, others, 'group')), any = rng.shuffle(upTo(Math.max(2, t.tier), others));
    const list = { medium: [...group.slice(0, 2), ...any], hard: [...group, ...any] }[diff === 'medium' ? diff : 'hard'];
    return question(rng, t, t.name, wrongAnswers(t.name, list.map(x => x.name)));
  });
}

function vereine(rng, diff, avoid) {
  return draw(rng, CLUBS, avoid, CLUB_MIX[diff]).sort((a, b) => a.tier - b.tier).map(c => {
    const others = CLUBS.filter(x => x.id !== c.id && !similar(x.id, c.id)), known = upTo(Math.max(2, c.tier), others);
    // Falsche Antworten kommen aus demselben Land, dann aus derselben Weltgegend
    const home = rng.shuffle(near(c, known, 'country')), region = rng.shuffle(near(c, known, 'region')), any = rng.shuffle(known);
    const list = diff === 'medium' ? [...home.slice(0, 2), ...any] : [...home, ...region, ...any];
    // Für den Computergegner zählt die seltenste Stufe wie „selten“
    return { ...question(rng, c, c.name, wrongAnswers(c.name, list.map(x => x.name))), tier: Math.min(3, c.tier) };
  });
}

/* ---------- Fußball-Quiz ---------- */
// level: leicht, mittel, schwer, Experte. Anteile wie bei den Vereinen.
const pickLevel = (rng, mix) => { let x = rng.next(), level = 1; for (const share of mix) { if (x < share || level === mix.length) break; x -= share; level++; } return level; };
function fussball(rng, diff, avoid) {
  const seen = new Map(avoid.map((id, i) => [id, i])), groups = new Set(), topics = Object.keys(TOPICS), out = [];
  // Jedes Thema kommt zweimal vor; zum selben Spieler, Endspiel oder Verein gibt es nur eine Frage
  for (const topic of rng.shuffle([...topics, ...topics])) {
    const level = pickLevel(rng, CLUB_MIX[diff]), open = FOOTBALL.filter(q => q.tier === level && !groups.has(q.group)), fresh = open.filter(q => !seen.has(q.id));
    const mine = fresh.filter(q => q.topic === topic);
    const q = mine.length ? rng.pick(mine) : fresh.length ? rng.pick(fresh) : open.sort((a, b) => seen.get(a.id) - seen.get(b.id))[0];
    groups.add(q.group); out.push(q);
  }
  return out.sort((a, b) => a.tier - b.tier).map(q => {
    const answer = rng.pick(q.answers);
    return { ...question(rng, q, answer, rng.shuffle(q.wrong).slice(0, 3)), tier: Math.min(3, q.tier), level: q.tier, topic: TOPICS[q.topic], title: q.title };
  });
}

/* ---------- Mehr oder Weniger ---------- */
// Größe ÷ Größe je Level: 1 deutlich verschieden … 4 fast gleich
const GAPS = [[2.5, 9], [1.5, 2.5], [1.2, 1.5], [1.05, 1.2]];
const COMPARE = {
  pop: ['Welches Land hat mehr Einwohner?', 'Welches Land hat weniger Einwohner?'],
  area: ['Welches Land hat die größere Fläche?', 'Welches Land hat die kleinere Fläche?'],
  density: ['Wo leben mehr Menschen pro km²?', 'Wo leben weniger Menschen pro km²?'],
};
/** Nur Paare, bei denen auch eine zweite Quelle zum selben Ergebnis kommt */
export const clear = (a, b, by) => Math.max(a[by], b[by]) / Math.min(a[by], b[by]) >= Math.max(1.05, (1 + a.off[by]) * (1 + b.off[by]) * 1.02);
function vergleich(rng, diff, avoid) {
  const seen = new Set(avoid), used = new Set(), out = [];
  const lately = new Set(avoid.slice(-20).flatMap(id => id.split('-').slice(1)));
  const known = STATS.filter(c => diff !== 'medium' || c.tier <= 2);
  for (const by of rng.shuffle(['pop', 'pop', 'pop', 'pop', 'pop', 'area', 'area', 'area', 'density', 'density'])) {
    const level = pickLevel(rng, CLUB_MIX[diff]), [low, high] = GAPS[level - 1];
    for (let strict = 2; ; strict--) { // strict 2: auch keine Länder aus den letzten zwei Duellen, 1: kein Paar doppelt, 0: egal
      const free = c => !used.has(c.id) && (strict < 2 || !lately.has(c.id)), open = known.filter(free);
      let pair;
      for (const a of rng.shuffle(open)) {
        const rivals = open.filter(b => { const r = Math.max(a[by], b[by]) / Math.min(a[by], b[by]); return b !== a && r >= low && r < high && clear(a, b, by) && (strict < 1 || !seen.has(pairId(by, a, b))); });
        if (rivals.length) { pair = [a, rng.pick(rivals)]; break; }
      }
      if (!pair) continue;
      const less = rng.int(0, 1), two = rng.shuffle(pair), [x, y] = two, right = (x[by] > y[by]) !== !!less ? x : y;
      for (const c of two) used.add(c.id);
      out.push({ id: pairId(by, x, y), tier: Math.min(3, level), level, answer: right.name, options: two.map(c => c.name), flags: two.map(c => c.id), by, values: two.map(c => c[by]), title: COMPARE[by][less] });
      break;
    }
  }
  return out.sort((a, b) => a.level - b.level);
}
const pairId = (by, a, b) => [by, ...[a.id, b.id].sort()].join('-');

/* ---------- Automarken ---------- */
const sister = pairs(SISTERS);
function autos(rng, diff, avoid) {
  const seen = new Map(avoid.map((id, i) => [id, i])), brands = new Set(), out = [];
  // Ansichten gemischt: von vorn, von hinten, von der Seite. Jede Marke kommt höchstens einmal vor.
  for (const view of rng.shuffle([...'vvvvvhhhss'])) {
    const level = pickLevel(rng, CLUB_MIX[diff]), open = CARS.filter(c => c.tier === level && !brands.has(c.brand)), fresh = open.filter(c => !seen.has(c.id)), mine = fresh.filter(c => c.view === view);
    // Erst die Marke, dann das Foto: so kommen Marken mit wenigen Fotos genauso oft dran
    const from = mine.length ? mine : fresh.length ? fresh : open.sort((a, b) => seen.get(a.id) - seen.get(b.id)).slice(0, 1), brand = rng.pick([...new Set(from.map(c => c.brand))]);
    const car = rng.pick(from.filter(c => c.brand === brand)); brands.add(brand); out.push(car);
  }
  return out.sort((a, b) => a.tier - b.tier).map(c => {
    const others = MAKES.filter(m => m.name !== c.brand && !sister(m.name, c.brand)), known = upTo(Math.max(2, c.tier), others);
    const region = rng.shuffle(near(c, known, 'region')), any = rng.shuffle(known), rare = rng.shuffle(known.filter(m => m.tier >= c.tier - 1));
    const list = (diff === 'medium' ? [...region.slice(0, 1), ...any] : [...region.slice(0, 2), ...(c.tier > 2 ? rare : []), ...any]).map(m => m.name);
    return { ...question(rng, c, c.brand, wrongAnswers(c.brand, list)), tier: Math.min(3, c.tier), model: c.model };
  });
}

/* ---------- Marken erkennen ---------- */
const twin = pairs(TWINS);
function marken(rng, diff, avoid) {
  const seen = new Map(avoid.map((id, i) => [id, i])), brands = new Set(), kinds = [], out = [];
  while (out.length < QUESTIONS) {
    const level = pickLevel(rng, CLUB_MIX[diff]), open = PRODUCTS.filter(p => p.tier === level && !brands.has(p.brand)), fresh = open.filter(p => !seen.has(p.id));
    // Erst die Produktart (höchstens zweimal dieselbe), dann die Marke, dann das Foto: so bleibt es bunt gemischt
    let from = fresh.length ? fresh : open.sort((a, b) => seen.get(a.id) - seen.get(b.id)).slice(0, 1); if (!from.length) continue;
    const often = k => kinds.filter(x => x === k).length, calm = from.filter(p => often(p.kind) < 2); if (calm.length) from = calm;
    const kind = rng.pick([...new Set(from.map(p => p.kind))]); from = from.filter(p => p.kind === kind);
    const brand = rng.pick([...new Set(from.map(p => p.brand))]), item = rng.pick(from.filter(p => p.brand === brand)); brands.add(brand); kinds.push(kind); out.push(item);
  }
  // Falsche Antworten machen immer dieselbe Art Produkt, sonst wäre die Lösung geschenkt
  return out.sort((a, b) => a.tier - b.tier).map(p => ({ ...question(rng, p, p.brand, wrongAnswers(p.brand, rng.shuffle(RIVALS[p.kind].filter(b => !twin(b, p.brand))))), tier: Math.min(3, p.tier), level: p.tier }));
}

/* ---------- Fußballspieler erkennen ---------- */
function spieler(rng, diff, avoid) {
  return draw(rng, PLAYERS, avoid, CLUB_MIX[diff]).sort((a, b) => a.tier - b.tier).map(p => {
    const others = PLAYERS.filter(x => x.id !== p.id), age = x => Math.abs(x.born - p.born);
    // Ähnlich heißt: gleiche Zeit, dazu gleiche Liga, gleiches Land oder gleiche Position
    const like = x => (x.ligen.some(l => p.ligen.includes(l)) ? 2 : 0) + (x.land.some(l => p.land.includes(l)) ? 2 : 0) + (x.pos === p.pos ? 1 : 0) + (age(x) <= 4 ? 2 : age(x) <= 9 ? 1 : -2) + (Math.abs(x.tier - p.tier) > 1 ? -1 : 0);
    const list = others.map(x => ({ x, n: like(x) + rng.next() * (diff === 'medium' ? 4 : 2) })).sort((a, b) => b.n - a.n).map(o => o.x.name);
    return { ...question(rng, p, p.name, wrongAnswers(p.name, list)), tier: Math.min(3, p.tier), level: p.tier, club: p.club, land: p.land };
  });
}

/* ---------- Finde den Unterschied ---------- */
export const SPOT_ROUNDS = { medium: [[3, 30], [5, 45], [5, 45]], hard: [[7, 60], [7, 60]], extreme: [[10, 90], [10, 90]] }; // Unterschiede, Sekunden
export const MISS_MS = 3000; // Zeitabzug je Fehltipp
// Wie gern eine Stufe große (1), mittlere (2) und kleine (3) Unterschiede nimmt
const SPOT_TIERS = { 3: [1, 0.25, 0], 5: [0.7, 1, 0.35], 7: [0.15, 1, 0.9], 10: [0.03, 0.55, 1] };
const unterschied = (rng, diff, avoid) => spotRounds(rng, SPOT_ROUNDS[diff], avoid);
function spotRounds(rng, rounds, avoid) {
  const seen = new Map(avoid.map((id, i) => [id, i])), scenes = rng.shuffle(SCENES).sort((a, b) => (seen.get(a.id) ?? -1) - (seen.get(b.id) ?? -1));
  return rounds.map(([count, seconds], i) => {
    const scene = scenes[i], like = SPOT_TIERS[count] ?? SPOT_TIERS[count + 1];
    // Gewichtet mischen und der Reihe nach nehmen, was sich nicht gegenseitig überdeckt. Reicht es einmal nicht, neu mischen
    const hides = (a, b) => scene.clash.some(([x, y]) => (x === a.n && y === b.n) || (x === b.n && y === a.n)); let take = [];
    for (let k = 0; k < 40 && take.length < count; k++) {
      take = []; for (const { s } of scene.spots.map(s => ({ s, key: rng.next() ** (1 / Math.max(0.001, like[s.tier - 1])) })).sort((a, b) => b.key - a.key)) if (take.length < count && !take.some(t => hides(s, t))) take.push(s);
    }
    return { id: scene.id, flip: rng.chance(0.5), spots: take.map(s => ({ ...s, side: rng.int(0, 1) })), limit: seconds * 1000 };
  });
}

const MAKERS = { memory, laender, staedte, tiere, vereine, fussball, vergleich, autos, marken, spieler, unterschied };
/** avoid: Motive, die der Spieler zuletzt gesehen hat. Gehört zum Setup, damit ein zweites Gerät dieselben Aufgaben erhält. */
export const createTasks = (gameId, diff, seed, avoid = [], seconds = SECONDS.start) => MAKERS[gameId](createRng(seed), diff, avoid).map(t => ({ limit: seconds * 1000, ...t }));

/* ---------- Solo-Herausforderung ---------- */
const SOLO_SPOTS = [3, 3, 4, 5, 5, 6, 7, 7, 9, 10], SOLO_MEMORY = [3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8];
const isQuiz = id => !['memory', 'unterschied'].includes(id);
/** n Quizaufgaben in Blöcken zu 10. Was schon dran war, gilt für den nächsten Block als gesehen. */
function soloQuiz(rng, game, n, avoid, blocks) {
  const out = [], seen = [...avoid];
  for (const diff of blocks) {
    const ids = new Set(out.map(t => t.id)), part = MAKERS[game](rng, diff, seen).filter(t => !ids.has(t.id)); out.push(...part);
    for (const t of part) { const k = seen.indexOf(t.id); if (k >= 0) seen.splice(k, 1); seen.push(t.id); }
    if (out.length >= n) break;
  }
  return out.slice(0, n).map(t => ({ game, ...t }));
}
/** Alle Aufgaben einer Solo-Herausforderung, von bekannt bis selten. Gleicher Startwert, gleiche Aufgaben: so lässt sich ein Versuch fortsetzen. */
export function createSolo(game, seed, avoid = []) {
  const rng = createRng(seed), n = SOLO[game].count, memo = len => { const pads = len < 5 ? 4 : 6, seq = []; while (seq.length < len) { const k = rng.int(0, pads - 1); if (seq.at(-1) !== k) seq.push(k); } return { game: 'memory', id: seq.join(''), seq, pads, step: len < 5 ? 560 : 480 }; };
  const spots = (rounds, avoid) => spotRounds(rng, rounds.map(c => [c, 0]), avoid).map(t => ({ game: 'unterschied', ...t }));
  if (game === 'memory') return SOLO_MEMORY.map(memo);
  if (game === 'unterschied') return spots(SOLO_SPOTS, avoid);
  if (game === 'zufall') { // alle Quizspiele reihum, dazu zwei Farbfolgen und zwei Suchbilder
    const games = rng.shuffle(GAMES.map(g => g.id).filter(isQuiz)), each = Math.ceil((n - 4) / games.length);
    const quiz = games.map(g => soloQuiz(rng, g, each, avoid, ['medium', 'medium'])), rows = Array.from({ length: each }, (_, k) => rng.shuffle(quiz.map(q => q[k]))).flat().slice(0, n - 4);
    const [a, b] = spots([3, 5], []); [[5, memo(4)], [12, a], [19, memo(5)], [26, b]].forEach(([at, t]) => rows.splice(at, 0, t)); return rows;
  }
  return soloQuiz(rng, game, n, avoid, ['medium', 'medium', 'medium', 'hard', 'hard', 'medium', 'hard', 'medium', 'hard', 'extreme', 'hard', 'extreme', 'extreme', 'extreme']).sort((a, b) => (a.level ?? a.tier) - (b.level ?? b.tier));
}
