// Aufgabengeneratoren. Nur Daten, keine Oberfläche – so können zwei Geräte
// mit demselben Startwert dieselben Aufgaben erzeugen.
import { createRng } from '../core/rng.js';
import { SECONDS } from './catalog.js';
import { COUNTRIES, SAME_FLAG, LOOKALIKE } from '../data/countries.js';
import { ANIMALS, CONFUSABLE } from '../data/animals.js';
import { CLUBS, SIMILAR } from '../data/clubs.js';
import { FOOTBALL, TOPICS } from '../data/football.js';
import { STATS } from '../data/stats.js';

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
    const open = pool.filter(p => p.tier === tier && !used.has(p.id)), fresh = open.filter(p => !seen.has(p.id));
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

const MAKERS = { memory, laender, staedte, tiere, vereine, fussball, vergleich };
/** avoid: Motive, die der Spieler zuletzt gesehen hat. Gehört zum Setup, damit ein zweites Gerät dieselben Aufgaben erhält. */
export const createTasks = (gameId, diff, seed, avoid = [], seconds = SECONDS.start) => MAKERS[gameId](createRng(seed), diff, avoid).map(t => ({ ...t, limit: seconds * 1000 }));
