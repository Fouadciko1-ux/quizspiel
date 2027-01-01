// Mitspieler am anderen Gerät. Gleiche Schnittstelle wie AiOpponent, dazu
// ready (beide haben alle Bilder), sync (beide sind in derselben Runde) und progress.
const GONE = 12000, STALLED = 40000;
const int = (x, lo, hi) => (Number.isInteger(x) && x >= lo && x <= hi ? x : null);

/** Prüft ein Ereignis des anderen Geräts. Ob es richtig war, rechnet jedes Gerät selbst nach. */
export function cleanEvent(raw, i, task, mode) {
  if (!raw || raw.i !== i || !Number.isFinite(raw.ms)) return null;
  if (mode === 'memory') {
    const len = task.seq.length, taps = int(raw.taps, 0, len); if (taps === null) return null;
    return { i, taps, done: taps === len, ms: Math.min(2500 + 1200 * len, Math.max(0, Math.round(raw.ms))) };
  }
  if (mode === 'spot') {
    const n = task.spots.length, found = int(raw.found, 0, n), misses = int(raw.misses, 0, 99); if (found === null || misses === null) return null;
    return { i, found, misses, done: found === n, ms: found === n ? Math.min(task.limit, Math.max(0, Math.round(raw.ms))) : task.limit };
  }
  const pick = raw.pick === null ? null : int(raw.pick, 0, task.options.length - 1); if (pick === null && raw.pick !== null) return null;
  return { i, ms: Math.min(task.limit, Math.max(0, Math.round(raw.ms))), pick, ok: pick !== null && task.options[pick] === task.answer };
}

export class FriendOpponent {
  online = true; #play; #round = -1; #got = true; #prog = 0; #wait = null; #until = Infinity; #seen; #last; #off = []; #over = false; #skip = 0;
  /** onLost(grund): 'left' aufgegeben · 'gone' nicht mehr erreichbar · 'me' eigene Verbindung weg */
  constructor({ lobby, match, onLost }) { Object.assign(this, { lobby, match, onLost }); }
  start({ tasks, mode, onEvent }) {
    Object.assign(this, { tasks, mode, emit: onEvent });
    this.#seen = this.#last = Date.now();
    this.#play = { id: this.match.id, ready: null, at: -1, log: [], prog: null, left: false }; this.#push();
    this.#off.push(this.lobby.onPeers(() => this.#check()));
    const t = setInterval(() => this.#check(), 1000); this.#off.push(() => clearInterval(t));
  }
  /** bad: Nummern der Fragen, deren Bild hier fehlt. Ergebnis: alle, die auf einem der Geräte fehlen. */
  async ready(bad) {
    this.#play.ready = bad; this.#push();
    await this.#waitFor(p => Array.isArray(p.ready));
    const all = new Set([...bad, ...this.#foe().ready.filter(i => int(i, 0, this.tasks.length - 1) !== null)]);
    this.#skip = all.size; return all;
  }
  async sync(i) { this.#play.at = i; this.#push(); await this.#waitFor(p => p.at >= i); }
  begin(i) { this.#round = i; this.#got = false; this.#prog = 0; this.#until = Date.now() + Math.max(STALLED, this.tasks[i].limit + 15000); this.#check(); }
  send(ev) { this.#play.log = [...this.#play.log, ev]; this.#play.prog = null; this.#push(); }
  progress(i, k) { this.#play.prog = [i, k]; this.#push(); }
  hurry() {}
  stop() {
    if (this.#over || !this.#play) return;
    this.#end(); if (this.#play.log.length + this.#skip < this.tasks.length) { this.#play.left = true; this.#push(); }
    this.lobby.cancel();
  }
  #push() { this.lobby.push({ play: { ...this.#play } }); }
  #foe() { const p = this.lobby.peer(this.match.foe.peer)?.presence.play; return p?.id === this.match.id ? p : null; }
  #waitFor(test) { return new Promise(resolve => { this.#wait = { test, resolve }; this.#until = Date.now() + STALLED; this.#check(); }); }
  #end() { this.#over = true; this.#off.forEach(f => f()); }
  #lost(why) { this.stop(); this.onLost(why); }
  #check() {
    if (this.#over) return;
    const now = Date.now(), gap = now - this.#last; this.#last = now;
    if (gap > 5000) { this.#seen += gap; this.#until += gap; } // dieses Gerät hat geschlafen
    const p = this.#foe();
    if (p) this.#seen = now;
    if (p && this.#wait?.test(p)) { const { resolve } = this.#wait; this.#wait = null; this.#until = Infinity; resolve(); }
    if (p && !this.#got) {
      const ev = Array.isArray(p.log) && cleanEvent(p.log.find(e => e?.i === this.#round), this.#round, this.tasks[this.#round], this.mode);
      if (ev) { this.#got = true; this.#until = Infinity; this.emit(ev); }
      else if (p.prog?.[0] === this.#round) {
        const t = this.tasks[this.#round], k = this.mode !== 'quiz' && int(p.prog[1], 1, (t.seq ?? t.spots).length);
        if (k && k !== this.#prog) { this.#prog = k; this.emit({ i: this.#round, progress: k }); }
      }
    }
    if (this.#over || (this.#got && !this.#wait)) { this.#seen = now; return; } // gerade wird auf niemanden gewartet
    if (p?.left) this.#lost('left');
    else if (now - this.#seen > GONE || now > this.#until) this.#lost(this.lobby.connected ? 'gone' : 'me');
  }
}
