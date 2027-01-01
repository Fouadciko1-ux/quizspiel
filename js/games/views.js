// Spielansichten. Sie zeigen Aufgaben an, melden eigene Ereignisse über
// ctx.log(...) und erfahren Ereignisse des Gegners über ctx.onOpp.
import { tr, locale } from '../i18n.js';
import { play, buzz } from '../core/audio.js';
import { onTap, floatText } from '../ui/fx.js';
import { icon, portrait } from '../ui/art.js';
import { quizPoints } from '../core/scoring.js';
import { spot } from './spot.js';
import { loadImage } from './load.js';
import { STATS_YEAR } from '../data/stats.js';

export const fmtMs = ms => ms == null ? '–' : ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} s`;

/* ================= Gedächtnis ================= */
export const PAD_COLORS = ['#ff3b4e', '#2747ff', '#ffc800', '#13a34a', '#ff7fc4', '#1fcfc4'];
export const PAD_NAMES = [tr('Rot'), tr('Blau'), tr('Gelb'), tr('Grün'), tr('Pink'), tr('Türkis')];
export async function memory(ctx) {
  const { stage, tasks, clock, opponent, oppName } = ctx, count = tasks[0].pads;
  stage.innerHTML = `<div class="memory"><div class="prompt"><strong id="mem-text"></strong>
    <div class="trail"><span>${tr('Du')}</span><i class="dots" data-side="me"></i><span>${oppName}</span><i class="dots" data-side="opp"></i></div></div>
    <div class="pads" data-n="${count}">${Array.from({ length: count }, (_, k) => `<button class="pad" data-pad="${k}" style="--c:${PAD_COLORS[k]}" aria-label="${PAD_NAMES[k]}"></button>`).join('')}</div></div>`;
  const text = stage.querySelector('#mem-text'), pads = [...stage.querySelectorAll('.pad')], board = stage.querySelector('.pads');
  const dots = side => stage.querySelector(`.dots[data-side=${side}]`);
  const fill = (side, len, n, bad) => { dots(side).innerHTML = Array.from({ length: len }, (_, k) => `<i class="${k < n ? 'on' : bad && k === n ? 'bad' : ''}"></i>`).join(''); };
  const flash = (k, ms) => { const p = pads[k]; p.classList.add('lit'); play('pad', k); clock.after(ms, () => p.classList.remove('lit')); };
  let press = () => {};
  pads.forEach((p, k) => onTap(p, () => press(k)));

  for (let i = 0; i < tasks.length; i++) {
    const { seq, step } = tasks[i];
    ctx.setRound(i, tasks.length); ctx.react(); fill('me', seq.length, 0); fill('opp', seq.length, 0);
    await opponent.sync?.(i);
    text.textContent = tr('Merke dir die Folge'); board.dataset.mode = 'watch';
    await clock.wait(550);
    for (const k of seq) { flash(k, step * 0.65); await clock.wait(step); }
    text.textContent = tr('Jetzt du!'); board.dataset.mode = 'play';
    const start = clock.now();
    let pos = 0, me, opp, done;
    const over = new Promise(r => { done = r; });
    const finish = ok => {
      if (me) return;
      me = { i, taps: pos, done: ok, ms: Math.round(clock.now() - start) };
      fill('me', seq.length, pos, !ok); board.dataset.mode = 'watch'; ctx.log(me); ctx.refresh();
      if (ok) { text.textContent = tr('Perfekt!'); play('good', 4); floatText(stage, '+' + ctx.lastGain()); buzz(20); }
      else { text.textContent = tr('Leider falsch'); play('bad'); buzz([60, 40, 60]); }
      if (opp) done(); else opponent.hurry();
    };
    press = k => {
      if (me) return;
      flash(k, 170);
      if (k === seq[pos]) { pos++; fill('me', seq.length, pos); if (pos === seq.length) finish(true); else opponent.progress?.(i, pos); }
      else { pads[k].classList.add('wrong'); clock.after(400, () => pads[k].classList.remove('wrong')); finish(false); }
    };
    ctx.onOpp = ev => {
      if (ev.progress) return fill('opp', seq.length, ev.progress);
      opp = ev; fill('opp', seq.length, ev.taps, !ev.done); ctx.refresh(); if (me) done();
    };
    opponent.begin(i);
    const timeout = clock.after(2500 + 1200 * seq.length, () => { finish(false); text.textContent = tr('Zeit abgelaufen'); });
    await over;
    clock.cancel(timeout); press = () => {}; ctx.onOpp = null; ctx.react(me.done, opp.done);
    await clock.wait(1000);
  }
}

/* ================= Quiz: Länder, Hauptstädte, Tiere, Vereine, Autos, Fußball, Vergleich ================= */
export const QUIZ = {
  laender: { dir: 'flags', ask: tr('Welches Land ist das?'), alt: tr('Flagge des gesuchten Landes') },
  staedte: { dir: 'flags', ask: tr('Wie heißt die Hauptstadt?'), alt: tr('Flagge des Landes') },
  tiere: { dir: 'animals', ask: tr('Welches Tier ist das?'), alt: tr('Foto des gesuchten Tieres') },
  vereine: { dir: 'clubs', ask: tr('Welcher Verein ist das?'), alt: tr('Logo des gesuchten Vereins') },
  autos: { dir: 'cars', ask: tr('Welche Automarke ist das?'), alt: tr('Foto des gesuchten Autos') },
  marken: { dir: 'marken', ask: tr('Welche Marke ist das?'), alt: tr('Foto des gesuchten Produkts') },
  spieler: { dir: 'spieler', ask: tr('Welcher Fußballer ist das?'), alt: tr('Foto des gesuchten Spielers') },
  fussball: { text: true, ask: tr('Tippe auf die richtige Antwort') },
  vergleich: { text: true, ask: tr('Tippe auf das richtige Land') },
};
export const LEVELS = [tr('Leicht'), tr('Mittel'), tr('Schwer'), tr('Experte')];
const flag = id => `flags/${id}.webp`;
export const quizImage = (gameId, id) => `${id.includes('/') ? '' : QUIZ[gameId].dir + '/'}${id}.webp`;

/* ---------- Mehr oder Weniger: echte Werte anzeigen ---------- */
const round = (n, digits) => n.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const METRIC = {
  pop: { topic: tr('Einwohner'), source: tr`Einwohnerzahlen ${STATS_YEAR}, Weltbank`, text: n => tr`${n >= 1e6 ? tr`${round(n / 1e6, n < 1e7 ? 2 : 1)} Mio.` : round(Math.round(n / 100) * 100, 0)} Einwohner (${STATS_YEAR})` },
  area: { topic: tr('Fläche'), source: tr('Fläche mit Binnengewässern'), text: n => tr`${round(n, 0)} km²` },
  density: { topic: tr('Einwohner pro km²'), source: tr`Einwohner pro km², Stand ${STATS_YEAR}`, text: n => tr`${round(n, n < 20 ? 1 : 0)} pro km²` },
};
export const factOf = (task, k) => METRIC[task.by].text(task.values[k]);
/** Zeile für „Zum Merken“ im Ergebnis: Bild und Text */
export function recap(gameId, task) {
  if (task.values) return { img: flag(task.flags[task.options.indexOf(task.answer)]), lines: task.options.map((o, k) => [tr(o), factOf(task, k), o === task.answer]) };
  return { img: gameId === 'fussball' ? null : quizImage(gameId, task.id), title: task.title && tr(task.title) + (gameId === 'fussball' ? '' : ':'), answer: tr(task.answer) + (task.model ? ' ' + task.model : task.club ? ', ' + task.club : '') };
}
export const LETTERS = 'ABCD';

/** Startet das Laden aller Bilder eines Duells (schon während der Vorstellung). */
export const preloadQuiz = (gameId, tasks) => tasks.map(t =>
  gameId === 'fussball' ? Promise.resolve(true) // nur Text
  : t.flags ? Promise.all(t.flags.map(id => loadImage(flag(id)))).then(two => two.every(Boolean) && two)
  : loadImage(quizImage(gameId, t.id)));

export async function quiz(ctx) {
  const { stage, tasks, clock, opponent, oppName, oppId, gameId, images } = ctx, kind = QUIZ[gameId];
  stage.innerHTML = `<div class="quiz" data-game="${gameId}"><div class="prompt"><div class="pic"></div><p class="ask" role="status"></p><span class="fuse"></span></div>
    <div class="answers"></div><p class="opp-state"></p></div>`;
  const pic = stage.querySelector('.pic'), ask = stage.querySelector('.ask'), fuse = stage.querySelector('.fuse'), list = stage.querySelector('.answers'), state = stage.querySelector('.opp-state');
  const say = (big, small = '') => { ask.innerHTML = '<b></b><span></span>'; ask.firstChild.textContent = big; ask.lastChild.textContent = small; };
  let choose = () => {};
  const onKey = e => {
    if (!stage.isConnected) return removeEventListener('keydown', onKey);
    if (e.repeat || clock.paused || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = '1234'.includes(e.key) ? +e.key - 1 : LETTERS.indexOf(e.key.toUpperCase());
    if (k >= 0 && k < list.children.length) choose(k);
  };
  addEventListener('keydown', onKey);

  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i], good = task.options.indexOf(task.answer);
    ctx.setRound(i, tasks.length); ctx.react(); ctx.pip(i, 'now');
    pic.replaceChildren(); fuse.replaceChildren(); list.replaceChildren(); state.textContent = ''; say(tr('Bild wird geladen …'));
    const img = await images[i];
    await opponent.sync?.(i);
    if (!stage.isConnected) break;
    if (!img) { say(tr('Bild fehlt'), tr('Diese Frage zählt für niemanden.')); ctx.pip(i, 'none'); await clock.wait(1500); continue; }
    if (clock.paused) await clock.wait(0);
    if (kind.text) {
      pic.innerHTML = '<div class="q"><small></small><strong></strong></div>';
      pic.querySelector('small').textContent = `${task.by ? METRIC[task.by].topic : tr(task.topic)} · ${LEVELS[task.level - 1]}`;
      const q = pic.querySelector('strong'); q.textContent = tr(task.title); q.classList.toggle('long', q.textContent.length > 62);
      say('', kind.ask);
    } else {
      img.alt = kind.alt; img.draggable = false; pic.append(img);
      say(task.title ? tr(task.title) : kind.ask, task.title ? kind.ask : '');
    }
    list.innerHTML = task.options.map((_, k) => `<button class="answer" data-k="${k}" data-ok="${+(k === good)}"><b>${LETTERS[k]}</b><span></span><i></i></button>`).join('');
    const buttons = [...list.children];
    buttons.forEach((b, k) => { b.children[1].textContent = tr(task.options[k]); onTap(b, () => choose(k)); });
    if (task.flags) buttons.forEach((b, k) => { const f = img[k]; f.alt = ''; f.draggable = false; b.append(f); b.insertAdjacentHTML('beforeend', '<u class="fact"></u>'); });
    fuse.innerHTML = `<i style="animation-duration:${task.limit}ms"></i>`;
    state.textContent = tr`${oppName} überlegt …`;

    const start = clock.now();
    let me, opp, done;
    const over = new Promise(r => { done = r; });
    const answer = pick => {
      if (me) return;
      const ms = Math.min(task.limit, Math.round(clock.now() - start));
      me = { i, ms, ok: pick === good, pick }; ctx.log(me);
      list.dataset.locked = ''; if (pick !== null) { buttons[pick].classList.add('mine'); play('pad', pick); buzz(12); }
      if (opp) done(); else opponent.hurry();
    };
    choose = answer;
    ctx.onOpp = ev => { opp = ev; state.textContent = ev.pick === null ? tr`${oppName} war zu langsam` : tr`${oppName} hat geantwortet`; if (me) done(); };
    opponent.begin(i);
    const timeout = clock.after(task.limit, () => answer(null));
    await over;
    clock.cancel(timeout); choose = () => {}; ctx.onOpp = null; delete list.dataset.locked;

    // Auflösung: erst jetzt wird sichtbar, was der Gegner gewählt hat
    fuse.replaceChildren(); list.classList.add('solved'); ctx.refresh(); ctx.react(me.ok, opp.ok); ctx.pip(i, me.ok ? 'ok' : 'bad');
    buttons[good].classList.add('right'); buttons[good].children[2].innerHTML = icon('check');
    if (!me.ok && me.pick !== null) { buttons[me.pick].classList.add('wrong'); buttons[me.pick].children[2].innerHTML = icon('cross'); }
    if (task.values) buttons.forEach((b, k) => { b.querySelector('.fact').textContent = factOf(task, k); });
    if (opp.pick !== null) buttons[opp.pick].insertAdjacentHTML('beforeend', `<em title="${oppName}">${portrait(oppId)}</em>`);
    state.textContent = opp.ok ? tr`${oppName}: richtig in ${fmtMs(opp.ms)}` : opp.pick === null ? tr`${oppName}: Zeit abgelaufen` : tr`${oppName}: falsch`;
    say(me.ok ? tr('Richtig!') : me.pick === null ? tr('Zeit abgelaufen') : tr('Leider falsch'), task.values ? METRIC[task.by].source : task.note ? tr(task.note) : task.model ? `${tr(task.answer)} ${task.model}` : task.club ? `${tr(task.answer)}, ${task.club}` : me.ok ? '' : `${task.title && !kind.text ? tr(task.title) + ': ' : ''}${tr(task.answer)}`);
    ask.dataset.r = me.ok ? 'ok' : 'bad';
    if (me.ok) { play('good', 3); floatText(stage, '+' + quizPoints(me)); buzz(20); } else { play('bad'); buzz([60, 40, 60]); }
    await clock.wait(task.note || task.values ? 2900 : me.ok ? (task.model || task.club ? 1900 : 1500) : 2100);
    delete ask.dataset.r; list.classList.remove('solved');
  }
  removeEventListener('keydown', onKey);
}

export const VIEWS = { quiz, memory, spot };
