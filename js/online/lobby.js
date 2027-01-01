// Online-Treffpunkt. Alle, die das Spiel gerade offen haben, sehen gegenseitig ein kleines
// Zustandsobjekt („presence“). Darin steht immer der ganze Stand, nie eine einzelne Änderung:
// Geht unterwegs etwas verloren, bringt es das nächste Paket mit.
//   n, a   Name und Avatar
//   open   { id, setup, re, with }  angebotenes Duell; with = angenommener Mitspieler
//   join   { to, id }               Wunsch, einem Duell beizutreten
//   play   { id, ready, at, log, prog, left }  Stand im laufenden Duell (siehe friend.js)
// Auf der eigenen Webseite treffen sich Geräte über einen Code (net.js), auf claude.ai über die Seite selbst.
// Alles, was von anderen kommt, wird vor der Verwendung geprüft.
import { tr } from '../i18n.js';
import { ALL_GAMES, gameById, diffById, SECONDS } from '../games/catalog.js';
import { createTasks } from '../games/tasks.js';
import { hashString } from '../core/rng.js';
import { AVATARS } from '../core/progress.js';
import { openRoom, newCode, cleanCode, configured } from './net.js';

// Die vier alten Quizspiele bleiben bei 40, sonst erzeugen ältere Apps andere Aufgaben
const avoidMax = id => ({ fussball: 120, vergleich: 120, autos: 80, marken: 80, spieler: 60 }[id] ?? 40), JOIN_WAIT = 12000;
const isId = x => typeof x === 'string' && /^[a-z0-9]{6,24}$/.test(x);
export const cleanName = x => (typeof x === 'string' ? x : '').replace(/[^\p{L}\p{N} ._!?-]/gu, '').trim().slice(0, 14) || tr('Freund');
export const cleanAvatar = x => (AVATARS.some(([id]) => id === x) ? x : AVATARS[0][0]);
export function cleanSetup(s) {
  if (!s || !gameById(s.gameId) || !diffById(s.difficulty) || !Number.isInteger(s.seed) || s.seed < 0) return null;
  return { gameId: s.gameId, difficulty: s.difficulty, seed: s.seed, seconds: Math.min(SECONDS.max, Math.max(SECONDS.min, Math.round(s.seconds) || SECONDS.start)),
    avoid: Array.isArray(s.avoid) ? s.avoid.filter(x => typeof x === 'string' && x.length < 40).slice(-avoidMax(s.gameId)) : [] };
}
// App und Webseite können verschieden alt sein. Der Gastgeber schickt eine Prüfzahl seiner Aufgaben mit;
// kommt beim Gast etwas anderes heraus, startet das Duell gar nicht erst.
export const checkOf = s => hashString(JSON.stringify(createTasks(s.gameId, s.difficulty, s.seed, s.avoid, s.seconds)));
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');

export class Lobby {
  status = 'connecting'; mine = { open: null, join: null }; #room = null; #joinTimer = 0;
  /** onChange(): Anzeige auffrischen · onMatch(match): es geht los · onNote(text): Hinweis zeigen */
  codes = false; code = null; seeking = null; #who = {}; #seekTimer = 0; #turn = 0;
  constructor({ onChange, onMatch, onNote }) { Object.assign(this, { onChange, onMatch, onNote }); }
  async connect(profile) {
    try { this.#room = (await window.claude?.use?.('room')) ?? null; } catch { this.#room = null; }
    this.#who = { name: profile.name, avatar: profile.avatar };
    if (!this.#room) { this.codes = !window.claude?.use && configured(); this.status = this.codes ? 'on' : 'off'; return this.onChange(); }
    this.#attach();
  }
  #attach() {
    const dead = () => { this.status = 'off'; this.onChange(); };
    const room = this.#room;
    room.onConnection(on => { if (room === this.#room && this.status !== 'off') { this.status = on ? 'on' : 'connecting'; this.onChange(); } }, dead);
    room.onPeers(() => { if (room === this.#room) this.#tick(); }, dead);
    this.profile(this.#who);
  }
  /** Betritt den Raum mit diesem Code. false, wenn inzwischen etwas anderes gewünscht wurde. */
  async #enter(code) {
    this.leave(); const turn = ++this.#turn;
    this.code = code; this.status = 'connecting';
    try { const room = await openRoom(code); if (turn !== this.#turn) { room.leave(); return false; } this.#room = room; } catch { if (turn === this.#turn) { this.leave(); this.onNote(tr('Der Online-Dienst ist gerade nicht erreichbar.')); } return false; }
    this.#attach(); return true;
  }
  /** Raum verlassen. Auf claude.ai bleibt man im gemeinsamen Treffpunkt. */
  leave() {
    this.cancel(); if (!this.codes) return;
    this.#turn++; clearTimeout(this.#seekTimer); this.seeking = null;
    this.#room?.leave(); this.#room = null; this.code = null; this.status = 'on';
  }
  /** Mit einem Code beitreten */
  async seek(text) {
    const code = cleanCode(text); if (!code) return this.onNote(tr('Der Code hat 5 Zeichen. Schau noch einmal nach.'));
    const entering = code === this.code && this.connected ? true : this.#enter(code); this.seeking = code; this.onChange();
    this.#seekTimer = setTimeout(() => { const ok = this.connected; this.leave(); this.onChange(); this.onNote(ok ? tr`Zu ${code} gibt es gerade kein offenes Duell.` : tr('Keine Verbindung zum Online-Dienst.')); }, JOIN_WAIT);
    if (await entering) this.#tick();
  }
  get connected() { return !!this.#room?.connected(); }
  profile({ name, avatar }) { this.#who = { name, avatar }; this.push({ n: name, a: avatar }); }
  push(patch) { this.#room?.presence(patch).catch(() => {}); }
  onPeers(fn) { return this.#room?.onPeers(fn, () => {}) ?? (() => {}); }
  peers() { return (this.#room?.peers() ?? []).filter(p => p.kind === 'viewer'); }
  peer(id) { return this.peers().find(p => p.peer === id); }
  others() { return this.peers().filter(p => !p.sameTab); }
  get #me() { return this.peers().find(p => p.sameTab)?.peer; }
  info(p) { return { peer: p.peer, name: cleanName(p.presence.n), avatar: cleanAvatar(p.presence.a) }; }
  offers() {
    return this.others().flatMap(p => {
      const o = p.presence.open, setup = o && isId(o.id) && !o.with && cleanSetup(o.setup);
      return setup ? [{ ...this.info(p), id: o.id, re: isId(o.re) ? o.re : null, setup, check: o.check }] : [];
    });
  }
  #set(open, join) { clearTimeout(this.#joinTimer); this.mine = { open, join }; this.push({ open, join }); this.onChange(); }
  /** re: Kennung des vorigen Duells, wenn es eine Revanche ist */
  async host(setup, re = null) {
    // Ist der Freund noch im Raum, geht es dort weiter, sonst gibt es einen neuen Code
    if (this.codes && !(this.#room && this.others().length) && !(await this.#enter(newCode()))) return;
    setup = cleanSetup(setup);
    this.#set({ id: newId(), setup, check: checkOf(setup), re, with: null }, null); this.#tick(); }
  join(offer) {
    if (offer.check !== undefined && offer.check !== checkOf(offer.setup)) return this.#fail(tr('Ihr habt verschiedene Versionen von Quick Duel. Bitte aktualisiert beide das Spiel.'));
    this.#set(null, { to: offer.peer, id: offer.id, setup: offer.setup });
    this.#joinTimer = setTimeout(() => this.#fail(tr('Keine Antwort. Versuch es noch einmal.')), JOIN_WAIT);
    this.#tick();
  }
  cancel() { if (this.mine.open || this.mine.join) this.#set(null, null); }
  #fail(text) { this.leave(); this.onChange(); this.onNote(text); }
  #start(match) { clearTimeout(this.#joinTimer); this.active = match.id; this.onMatch(match); }
  #tick() {
    if (this.seeking) { const o = this.offers()[0]; if (o) { clearTimeout(this.#seekTimer); this.seeking = null; return this.join(o); }
      const missing = this.others().map(p => p.presence.open?.setup?.gameId).find(id => ALL_GAMES.some(g => g.id === id) && !gameById(id));
      if (missing) return this.#fail(tr`„${ALL_GAMES.find(g => g.id === missing).name}“ gibt es in der App nicht. Bitte deinen Freund, ein anderes Minispiel zu wählen.`); }
    const { open, join } = this.mine, me = this.#me;
    if (open && !open.with && me) {
      const guest = this.others().find(p => p.presence.join?.to === me && p.presence.join.id === open.id);
      if (guest) {
        this.#set({ ...open, with: guest.peer }, null);
        return this.#start({ id: open.id, setup: open.setup, foe: this.info(guest) });
      }
      // Beide haben gleichzeitig auf Revanche getippt: Einer tritt dem anderen bei
      const twin = open.re && this.offers().find(o => o.re === open.re && o.peer < me);
      if (twin) return this.join(twin);
    } else if (join && this.active !== join.id) {
      const host = this.peer(join.to), o = host?.presence.open;
      if (o?.id !== join.id) this.#fail(tr('Das Duell gibt es nicht mehr.'));
      else if (o.with && o.with !== me) this.#fail(tr('Da war schon jemand schneller.'));
      else if (o.with) return this.#start({ id: join.id, setup: join.setup, foe: this.info(host) });
    }
    this.onChange();
  }
}
