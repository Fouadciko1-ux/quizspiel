// Ablauf eines Duells: Vorstellung → Countdown → Spiel → Ergebnis.
import { tr, num } from './i18n.js';
import { Clock } from './core/clock.js';
import { scoreMatch, decide } from './core/scoring.js';
import { createTasks } from './games/tasks.js';
import { gameById, diffById } from './games/catalog.js';
import { VIEWS, preloadQuiz } from './games/views.js';
import { preloadSpots } from './games/spot.js';
import { act, avatar, gameArt, icon, preloadFigures, setMood, symbol } from './ui/art.js';
import { play, buzz } from './core/audio.js';

/**
 * setup:    { gameId, difficulty, seed, avoid, seconds } – mehr braucht ein zweites Gerät nicht für dieselben Aufgaben
 * rival:    { name, avatar } – fehlt er, spielt die Computerfigur der Stufe
 * opponent: Objekt mit start / begin / send / hurry / stop (siehe opponents/ai.js)
 */
export class Duel {
  #logs = { me: [], opp: [] }; #clock = new Clock(); #gone = false;
  constructor({ root, setup, opponent, rival, player, settings, foe, onFinish, onRestart, onQuit }) {
    Object.assign(this, { root, setup, opponent, player, settings, foe: foe ?? '', onFinish, onRestart, onQuit });
    this.game = gameById(setup.gameId); this.diff = diffById(setup.difficulty);
    this.rival = rival ?? { name: this.diff.bot, avatar: this.diff.id };
    this.tasks = createTasks(setup.gameId, setup.difficulty, setup.seed, setup.avoid, setup.seconds);
    this.images = this.game.mode === 'quiz' ? preloadQuiz(setup.gameId, this.tasks) : this.game.mode === 'spot' ? preloadSpots(this.tasks) : null;
    this.onHide = () => { if (document.hidden && !this.opponent.online) this.pause(); };
    document.addEventListener('visibilitychange', this.onHide);
  }
  async run() {
    const { root, game, rival, player } = this, clock = this.#clock;
    root.innerHTML = `<div class="duel" style="--g:${game.color}">
      <header class="hud"><div class="side me ${player.cardClass}" style="${player.cardStyle}">${avatar(player.avatar)}<div><span class="who"></span><b class="pts" id="pts-me">0</b></div></div>
        <button class="mid" id="btn-pause" aria-label="${tr('Pause')}"><b id="mid-text"></b>${icon('pause')}</button>
        <div class="side opp" data-foe="${this.foe}">${avatar(rival.avatar)}<div><span class="who">${rival.name}</span><b class="pts" id="pts-opp">0</b></div></div></header>
      <div class="tug" aria-hidden="true"><i></i><span class="pips"></span></div>
      <main class="stage"></main>
      <div class="cover splash"><div class="splash-half a ${player.cardClass}" style="${player.cardStyle}">${avatar(player.avatar, 'happy')}<strong class="who"></strong></div>
        <div class="splash-half b" data-foe="${this.foe}">${avatar(rival.avatar)}<strong>${rival.name}</strong></div><span class="splash-bolt">${symbol('bolt')}</span>
        <p class="splash-rule">${gameArt(game.id)}<span><b>${game.name}</b>${game.rule}</span></p></div></div>`;
    preloadFigures(player.avatar, rival.avatar);
    root.querySelectorAll('.who').forEach(e => { if (!e.textContent) e.textContent = player.name; });
    this.el = root.firstElementChild;
    const $ = s => this.el.querySelector(s);
    this.mid = $('#mid-text'); this.stage = $('.stage');
    $('#btn-pause').onclick = () => this.pause();
    const cover = $('.cover');
    this.opponent.start({ setup: this.setup, tasks: this.tasks, mode: game.mode, clock, onEvent: ev => this.#remote(ev) });

    // Online: erst starten, wenn beide Geräte alle Bilder haben. Fehlt eines, entfällt die Frage für beide.
    const prepared = this.opponent.ready && Promise.all(this.images ?? []).then(list => this.#gone ? null : this.opponent.ready(list.flatMap((img, i) => (img ? [] : [i]))));
    await clock.wait(2100);
    if (prepared) {
      $('.splash-rule').insertAdjacentHTML('beforeend', `<small>${tr`Warte auf ${rival.name} …`}</small>`);
      const bad = await prepared; if (this.#gone) return;
      this.images = this.images?.map((img, i) => (bad.has(i) ? Promise.resolve(null) : img));
    }
    for (const n of ['3', '2', '1']) {
      cover.className = 'cover count'; cover.style.cssText = ''; cover.innerHTML = `<strong>${n}</strong>`; play('tick'); buzz(10);
      await clock.wait(650);
    }
    cover.innerHTML = `<strong class="go">${tr('Los!')}</strong>`; play('go'); await clock.wait(420); cover.remove();

    await VIEWS[game.mode](this.#context());
    if (this.#gone) return;
    const score = scoreMatch(game.mode, this.tasks, this.#logs), outcome = decide(score);
    this.destroy();
    const missed = this.#logs.me.filter(ev => ev.ok === false).map(ev => this.tasks[ev.i]);
    this.onFinish({ gameId: this.setup.gameId, difficulty: this.setup.difficulty, seed: this.setup.seed, outcome, me: score.me, opp: score.opp, missed });
  }
  #score() { return scoreMatch(this.game.mode, this.tasks, this.#logs); }
  #remote(ev) {
    if (!ev.progress) this.#logs.opp.push(ev);
    this.ctx?.onOpp?.(ev);
  }
  #context() {
    const self = this; let lastPoints = 0, gain = 0;
    const pts = { me: this.el.querySelector('#pts-me'), opp: this.el.querySelector('#pts-opp') }, bar = this.el.querySelector('.tug i'), pips = this.el.querySelector('.pips');
    const bump = (el, v) => { const t = num(v); if (el.textContent === t) return; el.textContent = t; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };
    return this.ctx = {
      stage: this.stage, tasks: this.tasks, clock: this.#clock, opponent: this.opponent, gameId: this.game.id, oppName: this.rival.name, oppId: this.rival.avatar, images: this.images, onOpp: null,
      log(ev) { self.#logs.me.push(ev); self.opponent.send(ev); },
      // Im Quiz erst nach der Auflösung aufrufen, sonst verrät die Anzeige den Gegner
      refresh() {
        const s = self.#score(); gain = s.me.points - lastPoints || gain; lastPoints = s.me.points;
        bump(pts.me, s.me.points); bump(pts.opp, s.opp.points);
        const sum = s.me.points + s.opp.points; bar.style.transform = `scaleX(${sum ? 0.1 + 0.8 * s.me.points / sum : 0.5})`;
      },
      lastGain: () => gain,
      // Figuren oben freuen oder ärgern sich; ohne Angabe wieder ruhig
      react: (me, opp) => [['me', me], ['opp', opp]].forEach(([side, ok]) => { const f = this.el.querySelector(`.side.${side} .fig`); setMood(f, ok === undefined ? 'normal' : ok ? 'happy' : 'sad'); if (ok !== undefined) act(f, ok ? 'jump' : 'hit'); }),
      setRound: (i, n) => { self.mid.textContent = `${i + 1}/${n}`; if (self.game.mode === 'quiz' && !pips.children.length) pips.innerHTML = '<i></i>'.repeat(n); },
      pip: (i, w) => { if (pips.children[i]) pips.children[i].className = w ?? 'none'; },
    };
  }
  pause() {
    if (this.#gone || !this.el || this.#clock.paused) return;
    const online = this.opponent.online;
    if (online) { if (this.el.querySelector('.pause-menu')) return; } else { this.#clock.pause(); this.el.classList.add('paused'); }
    this.el.insertAdjacentHTML('beforeend', `<div class="cover pause-menu" role="dialog" aria-label="${tr('Pause')}"><strong>${online ? tr('Aufgeben?') : tr('Pause')}</strong>${online ? `<p>${tr('Online gibt es keine Pause. Das Duell läuft weiter.')}</p>` : ''}
      <button class="btn yellow" data-p="go">${icon('play')}${tr('Weiterspielen')}</button>${online ? '' : `<button class="btn" data-p="new">${tr('Neu starten')}</button>`}<button class="btn" data-p="quit">${tr('Duell verlassen')}</button></div>`);
    const menu = this.el.lastElementChild;
    menu.onclick = e => {
      const p = e.target.closest('[data-p]')?.dataset.p; if (!p) return; play('tap');
      if (p === 'go') { menu.remove(); this.el.classList.remove('paused'); this.#clock.resume(); }
      else { this.destroy(); p === 'new' ? this.onRestart() : this.onQuit(); }
    };
    menu.querySelector('button').focus();
  }
  destroy() {
    this.#gone = true; this.#clock.destroy(); this.opponent.stop();
    document.removeEventListener('visibilitychange', this.onHide);
  }
}
