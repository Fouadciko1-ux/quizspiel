// Pausierbare Spieluhr. Jede Zeitmessung im Duell läuft über sie.
export class Clock {
  #offset = 0; #pausedAt = null; #timers = new Map(); #id = 0; #dead = false;
  now(stamp = performance.now()) { return (this.#pausedAt ?? stamp) - this.#offset; }
  get paused() { return this.#pausedAt !== null; }
  after(ms, fn) {
    if (this.#dead) return 0;
    const id = ++this.#id;
    this.#timers.set(id, { due: this.now() + ms, fn, handle: null });
    if (!this.paused) this.#arm(id);
    return id;
  }
  cancel(id) { const t = this.#timers.get(id); if (t) { clearTimeout(t.handle); this.#timers.delete(id); } }
  wait(ms) { return new Promise(r => this.after(ms, r)); }
  pause() {
    if (this.paused || this.#dead) return;
    this.#pausedAt = performance.now();
    for (const t of this.#timers.values()) clearTimeout(t.handle);
  }
  resume() {
    if (!this.paused || this.#dead) return;
    this.#offset += performance.now() - this.#pausedAt;
    this.#pausedAt = null;
    for (const id of this.#timers.keys()) this.#arm(id);
  }
  destroy() { this.#dead = true; for (const t of this.#timers.values()) clearTimeout(t.handle); this.#timers.clear(); }
  #arm(id) {
    const t = this.#timers.get(id);
    t.handle = setTimeout(() => { this.#timers.delete(id); t.fn(); }, Math.max(0, t.due - this.now()));
  }
}
