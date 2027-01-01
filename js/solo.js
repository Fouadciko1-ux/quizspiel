// Solo-Herausforderung: allein, ohne Uhr. Ein Fehler beendet den Versuch, erst alle Aufgaben am Stück schließen ihn ab.
import { tr, num } from './i18n.js';
import { Clock } from './core/clock.js';
import { soloPoints, medalOf } from './core/progress.js';
import { createSolo } from './games/tasks.js';
import { choiceById, medalSteps } from './games/catalog.js';
import { QUIZ, METRIC, LEVELS, LETTERS, PAD_COLORS, PAD_NAMES, factOf, preloadQuiz } from './games/views.js';
import { area, centers, hitsAt, paint, preloadSpots, touchPanes } from './games/spot.js';
import { act, avatar, icon, setMood, symbol } from './ui/art.js';
import { floatText, onTap } from './ui/fx.js';
import { burstAt } from './ui/world.js';
import { play, buzz } from './core/audio.js';

export const LIVES = 3; // so viele Fehltipps beenden ein Suchbild
const load = t => (t.game === 'memory' ? Promise.resolve(true) : t.game === 'unterschied' ? preloadSpots([t])[0] : preloadQuiz(t.game, [t])[0]);

export class Solo {
  #clock = new Clock(); #gone = false; #images = new Map();
  /** run: { game, seed, avoid, at } – at Aufgaben sind schon geschafft (fortgesetzter Versuch) */
  constructor({ root, run, best, player, onProgress, onFinish, onRestart, onQuit }) {
    Object.assign(this, { root, best, player, onProgress, onFinish, onRestart, onQuit, id: run.game, at: run.at });
    this.game = choiceById(run.game); this.tasks = createSolo(run.game, run.seed, run.avoid); this.count = this.tasks.length;
    this.onHide = () => { if (document.hidden && this.tasks[this.at]?.game === 'memory') this.pause(); };
    document.addEventListener('visibilitychange', this.onHide); this.#image(this.at);
  }
  /** Lädt das Bild einer Aufgabe und schon die nächsten beiden */
  #image(i) { for (let k = i; k < Math.min(this.count, i + 3); k++) if (!this.#images.has(k)) this.#images.set(k, load(this.tasks[k])); this.#images.delete(i - 1); return this.#images.get(i); }
  async run() {
    const { root, player, count } = this, steps = medalSteps(this.id);
    root.innerHTML = `<div class="duel solo" style="--g:${this.game.color}"><header class="hud"><div class="side me ${player.cardClass}" style="${player.cardStyle}">${avatar(player.avatar)}<div><span class="who">${tr('Punkte')}</span><b class="pts" id="pts-me">0</b></div></div>
      <button class="mid" id="btn-pause" aria-label="${tr('Pause')}"><b id="mid-text"></b>${icon('pause')}</button>
      <div class="side rec">${symbol('trophy')}<div><span class="who">${tr('Rekord')}</span><b class="pts" id="solo-best"></b></div></div></header>
      <div class="tug run" role="progressbar" aria-label="${tr('Fortschritt')}" aria-valuemin="0" aria-valuemax="${count}"><i></i><span class="goals">${steps.map((n, k) => `<u class="m${k + 1}" style="left:${100 * n / count}%"></u>`).join('')}</span></div><main class="stage"></main></div>`;
    this.el = root.firstElementChild; this.stage = this.el.querySelector('.stage'); this.fig = this.el.querySelector('.side.me .fig');
    this.el.querySelector('#btn-pause').onclick = () => this.pause();
    this.#show();
    while (this.at < count) {
      const task = this.tasks[this.at], right = await this.#ask(task, this.at); if (this.#gone) return;
      if (!right) { const streak = this.at; this.destroy(); return this.onFinish({ game: this.id, streak, missed: task }); }
    }
    this.destroy(); this.onFinish({ game: this.id, streak: count, missed: null });
  }
  #show() {
    const $ = s => this.el.querySelector(s), bump = (el, t) => { if (el.textContent === t) return; el.textContent = t; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };
    bump($('#pts-me'), num(soloPoints(this.at))); bump($('#solo-best'), num(Math.max(this.best, this.at))); $('#mid-text').textContent = `${Math.min(this.at + 1, this.count)}/${this.count}`;
    $('.tug').setAttribute('aria-valuenow', this.at); $('.tug i').style.transform = `scaleX(${this.at / this.count})`; this.el.querySelectorAll('.goals u').forEach((u, k) => u.classList.toggle('on', medalOf(this.id, this.at) > k));
  }
  /** Richtig gelöst: Serie wächst und wird sofort gespeichert */
  #win() {
    const gain = soloPoints(this.at + 1) - soloPoints(this.at); this.at++; this.onProgress(this.at, this.at === this.count); this.#show();
    play('good', 1 + Math.min(4, this.at % 5)); buzz(20); floatText(this.stage, '+' + gain); setMood(this.fig, 'happy'); act(this.fig, 'jump');
    const medal = medalSteps(this.id).indexOf(this.at), text = this.at === this.count ? '' : medal >= 0 ? [tr('Bronze geschafft!'), tr('Silber geschafft!')][medal] : this.best && this.at === this.best + 1 ? tr('Neuer Rekord!') : '';
    if (text) { this.el.insertAdjacentHTML('beforeend', `<p class="cheer" role="status">${symbol(medal >= 0 ? 'medal' : 'trophy')}<b>${text}</b></p>`); const c = this.el.lastElementChild; c.classList.add('m' + (medal + 1)); setTimeout(() => c.remove(), 1900); burstAt(c, 22, 90); play('win'); }
  }
  #lose() { play('bad'); buzz([60, 40, 60]); setMood(this.fig, 'sad'); act(this.fig, 'hit'); this.onProgress(this.at, true); } // ab jetzt ist der Versuch vorbei, auch wenn die App geschlossen wird
  /** Auflösung stehen lassen; Tippen oder Enter geht sofort weiter */
  #linger(ms) {
    return new Promise(done => {
      const end = () => { this.#clock.cancel(t); this.stage.removeEventListener('pointerdown', end); removeEventListener('keydown', key); done(); }, key = e => { if (e.key === 'Enter' && !this.#clock.paused) end(); };
      const t = this.#clock.after(ms, end); setTimeout(() => { if (this.#gone) return; this.stage.addEventListener('pointerdown', end); addEventListener('keydown', key); }, 350);
    });
  }
  async #ask(task, i) {
    const html = `<div class="quiz" data-game="${task.game}"><div class="prompt"><div class="pic"></div><p class="ask" role="status"><b>${tr('Bild wird geladen …')}</b></p></div><div class="answers"></div><p class="opp-state"></p></div>`; this.stage.innerHTML = html;
    setMood(this.fig, 'normal');
    for (;;) { // ohne Netz bleibt die Serie erhalten: einfach noch einmal versuchen
      const img = await this.#image(i); if (this.#gone) return;
      if (img) return task.game === 'memory' ? this.#memory(task) : task.game === 'unterschied' ? this.#spot(task, img) : this.#quiz(task, img);
      this.#images.clear(); this.stage.innerHTML = `<div class="empty"><h2>${tr('Bild fehlt')}</h2><p>${tr('Prüfe deine Internetverbindung. Deine Serie bleibt erhalten.')}</p><button class="btn yellow">${tr('Nochmal laden')}</button></div>`;
      await new Promise(r => { this.stage.querySelector('button').onclick = r; }); this.stage.innerHTML = html;
    }
  }
  async #quiz(task, img) {
    const kind = QUIZ[task.game], good = task.options.indexOf(task.answer), $ = s => this.stage.querySelector(s), pic = $('.pic'), ask = $('.ask'), list = $('.answers');
    const say = (big, small = '') => { ask.innerHTML = '<b></b><span></span>'; ask.firstChild.textContent = big; ask.lastChild.textContent = small; };
    if (kind.text) {
      pic.innerHTML = '<div class="q"><small></small><strong></strong></div>'; pic.querySelector('small').textContent = `${task.by ? METRIC[task.by].topic : tr(task.topic)} · ${LEVELS[task.level - 1]}`;
      const q = pic.querySelector('strong'); q.textContent = tr(task.title); q.classList.toggle('long', q.textContent.length > 62); say('', kind.ask);
    } else { img.alt = kind.alt; img.draggable = false; pic.append(img); say(task.title ? tr(task.title) : kind.ask, task.title ? kind.ask : ''); }
    $('.opp-state').textContent = this.at ? tr`${this.at} in Folge richtig` : tr('Lass dir Zeit, es gibt keine Uhr.');
    list.innerHTML = task.options.map((_, k) => `<button class="answer" data-k="${k}" data-ok="${+(k === good)}"><b>${LETTERS[k]}</b><span></span><i></i></button>`).join('');
    const buttons = [...list.children];
    const pick = await new Promise(done => {
      const key = e => { if (!list.isConnected) return removeEventListener('keydown', key); if (e.repeat || this.#clock.paused || e.ctrlKey || e.metaKey || e.altKey) return; const k = '1234'.includes(e.key) ? +e.key - 1 : LETTERS.indexOf(e.key.toUpperCase()); if (k >= 0 && k < buttons.length) choose(k); };
      const choose = k => { if (this.#clock.paused) return; removeEventListener('keydown', key); list.dataset.locked = ''; done(k); };
      addEventListener('keydown', key);
      buttons.forEach((b, k) => { b.children[1].textContent = tr(task.options[k]); onTap(b, () => { if (list.dataset.locked === undefined) choose(k); }); if (task.flags) { const f = img[k]; f.alt = ''; f.draggable = false; b.append(f); b.insertAdjacentHTML('beforeend', '<u class="fact"></u>'); } });
    });
    if (this.#gone) return;
    const ok = pick === good; buttons[pick].classList.add('mine'); delete list.dataset.locked; list.classList.add('solved');
    buttons[good].classList.add('right'); buttons[good].children[2].innerHTML = icon('check'); if (!ok) { buttons[pick].classList.add('wrong'); buttons[pick].children[2].innerHTML = icon('cross'); }
    if (task.values) buttons.forEach((b, k) => { b.querySelector('.fact').textContent = factOf(task, k); });
    say(ok ? tr('Richtig!') : tr('Leider falsch'), task.values ? METRIC[task.by].source : task.note ? tr(task.note) : task.model ? `${tr(task.answer)} ${task.model}` : task.club ? `${tr(task.answer)}, ${task.club}` : ok ? '' : `${task.title && !kind.text ? tr(task.title) + ': ' : ''}${tr(task.answer)}`);
    ask.dataset.r = ok ? 'ok' : 'bad'; if (ok) this.#win(); else this.#lose();
    $('.opp-state').textContent = ok ? tr`${this.at} in Folge richtig` : tr`Deine Serie endet bei ${this.at}.`;
    await this.#linger(!ok ? 3200 : task.note || task.values ? 2600 : task.model || task.club ? 1700 : 1100); return ok;
  }
  async #memory({ seq, pads: n, step }) {
    const clock = this.#clock;
    this.stage.innerHTML = `<div class="memory"><div class="prompt"><strong id="mem-text"></strong><i class="dots"></i><p class="opp-state"></p></div>
      <div class="pads" data-n="${n}">${Array.from({ length: n }, (_, k) => `<button class="pad" data-pad="${k}" style="--c:${PAD_COLORS[k]}" aria-label="${PAD_NAMES[k]}"></button>`).join('')}</div></div>`;
    const text = this.stage.querySelector('#mem-text'), board = this.stage.querySelector('.pads'), pads = [...board.children], dots = this.stage.querySelector('.dots');
    const fill = (k, bad) => { dots.innerHTML = seq.map((_, j) => `<i class="${j < k ? 'on' : bad && j === k ? 'bad' : ''}"></i>`).join(''); }, flash = (k, ms) => { pads[k].classList.add('lit'); play('pad', k); clock.after(ms, () => pads[k].classList.remove('lit')); };
    fill(0); text.textContent = tr('Merke dir die Folge'); board.dataset.mode = 'watch'; await clock.wait(this.at ? 750 : 1300);
    for (const k of seq) { flash(k, step * 0.65); await clock.wait(step); }
    text.textContent = tr('Jetzt du!'); board.dataset.mode = 'play'; let pos = 0;
    const ok = await new Promise(done => pads.forEach((p, k) => onTap(p, () => {
      if (pos < 0 || clock.paused) return; flash(k, 170);
      if (k !== seq[pos]) { p.classList.add('wrong'); fill(pos, true); pos = -1; done(false); } else { fill(++pos); if (pos === seq.length) { pos = -1; done(true); } }
    })));
    board.dataset.mode = 'watch'; text.textContent = ok ? tr('Perfekt!') : tr('Leider falsch'); if (ok) this.#win(); else this.#lose();
    await this.#linger(ok ? 1200 : 1900); return ok;
  }
  async #spot(task, img) {
    const n = task.spots.length, found = new Set(); let misses = 0, locked = 0;
    this.stage.innerHTML = `<div class="spot"><div class="spot-head"><div class="trail"><span>${tr('Gefunden')}</span><i class="dots"></i><span>${tr('Versuche')}</span><i class="dots lives"></i></div></div>
      <div class="panes">${[0, 1].map(k => `<div class="pane" data-pane="${k}"><div class="view"><canvas role="img" aria-label="${k ? tr('Rechtes Bild') : tr('Linkes Bild')}"></canvas><div class="marks"></div></div></div>`).join('')}</div>
      <div class="spot-foot"><p class="ask" role="status"></p><button class="lens" aria-pressed="false" aria-label="${tr('Bilder vergrößern')}">${icon('zoom')}</button></div></div>`;
    const $ = s => this.stage.querySelector(s), panes = [...this.stage.querySelectorAll('.pane')], ui = touchPanes(panes, $('.lens')), ask = $('.ask');
    const show = (big, small) => { ask.innerHTML = '<b></b><span></span>'; ask.firstChild.textContent = big; ask.lastChild.textContent = small; $('.dots').innerHTML = task.spots.map((_, k) => `<i class="${k < found.size ? 'on' : ''}"></i>`).join(''); $('.lives').innerHTML = Array.from({ length: LIVES }, (_, k) => `<i class="${k < LIVES - misses ? 'on' : 'bad'}"></i>`).join(''); };
    panes.forEach((p, k) => paint(p.querySelector('canvas'), task, k, img)); $('.panes').dataset.hits = centers(task);
    const todo = () => show(tr`Finde ${n} Unterschiede`, tr`${found.size} von ${n}`); todo();
    const ok = await new Promise(done => ui.onTap((x, y, s, side) => {
      if (this.#clock.paused) return; const hits = hitsAt(task, found, x, y, s);
      if (hits.length) { const { k, a } = hits[0]; if (found.has(k)) return; found.add(k); ui.mark(a, 'hit'); play('pad', Math.min(5, found.size)); buzz(20); todo(); if (found.size === n) done(true); }
      else if (this.#clock.now() > locked) { locked = this.#clock.now() + 450; misses++; ui.mark({ x, y, w: 0, h: 0 }, 'miss', side); todo(); if (misses === LIVES) done(false); else { play('bad'); buzz([50, 30, 50]); } }
    }));
    ui.onTap(); if (ok) this.#win(); else { this.#lose(); ui.reset(false); task.spots.forEach((d, k) => { if (!found.has(k)) ui.mark(area(task, d), 'open'); }); }
    show(ok ? tr('Alle gefunden!') : tr`${LIVES} Fehltipps`, ok ? tr`${this.at} in Folge richtig` : tr`${found.size} von ${n} gefunden`);
    await this.#linger(ok ? 1500 : 4200); return ok;
  }
  pause() {
    if (this.#gone || !this.el || this.#clock.paused) return;
    this.#clock.pause(); this.el.classList.add('paused');
    this.el.insertAdjacentHTML('beforeend', `<div class="cover pause-menu" role="dialog" aria-label="${tr('Pause')}"><strong>${tr('Pause')}</strong><p>${this.at ? tr`${this.at} von ${this.count} geschafft. Dein Versuch ist gespeichert.` : tr('Lass dir Zeit, es gibt keine Uhr.')}</p>
      <button class="btn yellow" data-p="go">${icon('play')}${tr('Weiterspielen')}</button><button class="btn" data-p="quit">${this.at ? tr('Später weitermachen') : tr('Solo verlassen')}</button>${this.at ? `<button class="btn" data-p="new">${tr('Von vorn beginnen')}</button>` : ''}</div>`);
    const menu = this.el.lastElementChild;
    menu.onclick = e => {
      const p = e.target.closest('[data-p]')?.dataset.p; if (!p) return; play('tap');
      if (p === 'go') { menu.remove(); this.el.classList.remove('paused'); this.#clock.resume(); } else { this.destroy(); p === 'new' ? this.onRestart() : this.onQuit(); }
    };
    menu.querySelector('button').focus();
  }
  destroy() { this.#gone = true; this.#clock.destroy(); document.removeEventListener('visibilitychange', this.onHide); }
}
