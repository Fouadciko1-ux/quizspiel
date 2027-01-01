// Computergegner. Er löst dieselben Aufgaben wie der Spieler: Aus der Schwere
// jeder Aufgabe, seinem Können und seiner Tagesform entstehen Zeit und Fehler.
// Er kennt weder den Punktestand noch die Eingaben des Spielers.
import { createRng } from '../core/rng.js';
import { MISS_MS } from '../games/tasks.js';

// know: Wie wahrscheinlich kennt er ein bekanntes / mittleres / seltenes Motiv? Sonst rät er (1 zu 4, bei zwei Antworten 1 zu 2).
// find: wie lange er im Mittel braucht, um einen großen / mittleren / kleinen Unterschied zu sehen; slip: Fehltipps je Fund
const SKILL = {
  medium: { find: [9000, 14500, 23000], slip: 0.16, spread: 0.14, tap: 520, forget: 0.05, know: [0.85, 0.63, 0.4], think: 3250 },
  hard: { find: [7000, 10500, 15500], slip: 0.1, spread: 0.11, tap: 400, forget: 0.026, know: [0.96, 0.8, 0.58], think: 2350 },
  extreme: { find: [5000, 7500, 11500], slip: 0.06, spread: 0.09, tap: 340, forget: 0.016, know: [0.98, 0.9, 0.76], think: 1850 },
};

// Textfragen muss man erst lesen, also braucht auch der Computer dort länger
const READING = { fussball: 1.45, vergleich: 1.15 };

/** adapt: −1 (Gegner sanfter) … +1 (Gegner stärker), aus den letzten Duellen des Spielers */
export function planAi(gameId, diff, tasks, seed, adapt = 0) {
  const skill = SKILL[diff], rng = createRng(seed ^ 0x5eed);
  const form = (1 + rng.gauss() * 0.06) * (1 - 0.16 * adapt);
  const human = base => base * form * Math.exp(rng.gauss() * skill.spread);

  if (gameId === 'memory') return tasks.map((task, i) => {
    const len = task.seq.length;
    const fails = rng.chance(Math.min(0.85, skill.forget * (len - 2) ** 1.5 * (1 - 0.3 * adapt)));
    const taps = fails ? rng.int(1, len - 1) : len;
    const times = [];
    let t = 250;
    for (let k = 0; k < taps + (fails ? 1 : 0); k++) times.push(Math.round(t += human(skill.tap)));
    return { i, taps, done: !fails, ms: times.at(-1), times };
  });

  if (gameId === 'unterschied') return tasks.map((task, i) => {
    // Jeder Unterschied springt irgendwann ins Auge: meist bald, manchmal erst spät
    const see = task.spots.map(s => 900 + -Math.log(1 - rng.next() * 0.985) * skill.find[s.tier - 1] * form).sort((a, b) => a - b);
    let misses = 0, late = 0, last = 0; const times = [];
    for (const at of see) {
      if (rng.chance(skill.slip)) { misses++; late += MISS_MS; }
      last = Math.round(Math.max(at, last + 750)); if (last + late >= task.limit) break;
      times.push(last);
    }
    const found = times.length, done = found === task.spots.length, left = task.limit - late;
    return { i, found, misses, done, ms: done ? times.at(-1) + late : task.limit, times: done ? times : [...times, Math.max(left, (times.at(-1) ?? 0) + 1)] };
  });

  return tasks.map((task, i) => {
    const knows = rng.chance(Math.min(0.99, skill.know[task.tier - 1] + 0.08 * adapt));
    const pick = knows ? task.options.indexOf(task.answer) : rng.int(0, task.options.length - 1);
    // Wer raten muss, überlegt länger
    const ms = Math.max(900, Math.round(human(skill.think * (READING[gameId] ?? 1) * (knows ? 1 : 1.35))));
    if (ms >= task.limit) return { i, ms: task.limit, ok: false, pick: null };
    return { i, ms, ok: task.options[pick] === task.answer, pick };
  });
}

/**
 * Gegner-Schnittstelle. Ein späterer Online-Gegner bietet dieselben Methoden
 * und ruft onEvent mit denselben Ereignissen auf (siehe README).
 */
export class AiOpponent {
  #plan; #timers = []; #clock; #emit;
  constructor({ adapt = 0 } = {}) { this.adapt = adapt; }
  start({ setup, tasks, clock, onEvent }) {
    this.#clock = clock; this.#emit = onEvent;
    this.#plan = planAi(setup.gameId, setup.difficulty, tasks, setup.seed, this.adapt);
  }
  /** Beginn einer Runde bzw. Frage */
  begin(round = 0) {
    const { times, ...ev } = this.#plan[round];
    if (times) times.forEach((at, k) => this.#schedule(at, k === times.length - 1 ? ev : { i: round, progress: k + 1 }));
    else this.#schedule(ev.ms, ev);
  }
  /** Eigenes Ereignis an den Gegner melden. Der Computer nutzt es absichtlich nicht. */
  send() {}
  /** Der Spieler ist fertig: Rest des Plans im Zeitraffer abspielen (Werte bleiben gleich). */
  hurry() {
    const now = this.#clock.now(), rest = this.#timers.filter(t => !t.fired);
    this.#timers = [];
    for (const t of rest) { this.#clock.cancel(t.id); this.#schedule((t.due - now) / 4, t.ev); }
  }
  stop() { for (const t of this.#timers) this.#clock.cancel(t.id); this.#timers = []; }
  #schedule(ms, ev) {
    const t = { due: this.#clock.now() + ms, ev, fired: false };
    t.id = this.#clock.after(ms, () => { t.fired = true; this.#emit(ev); });
    this.#timers.push(t);
  }
}
