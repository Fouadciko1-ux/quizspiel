// Verbindung über Supabase Realtime: Alle Geräte mit demselben Code sind in einem Raum.
// Bietet dieselben Aufrufe wie der Treffpunkt von claude.ai (presence, peers, onPeers …).
// Jedes Gerät sendet immer seinen ganzen Stand: bei Änderungen sofort, sonst alle 3 Sekunden.
import { ONLINE } from '../config.js';

const BEAT = 3000, SILENT = 9000, GAP = 110, MAX = 6000;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // ohne 0/O und 1/I
export const CODE_LENGTH = 5;
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(CODE_LENGTH)), b => ALPHABET[b % ALPHABET.length]).join('');
export const cleanCode = x => { const c = String(x ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === CODE_LENGTH && [...c].every(ch => ALPHABET.includes(ch)) ? c : null; };
export const configured = () => !!(ONLINE.url && ONLINE.key);

// Jeder Raum hat seine eigene Verbindung: So stört ein alter Raum, der sich noch verabschiedet, den neuen nicht
async function getClient() {
  const { RealtimeClient } = await import('../vendor/realtime.js');
  return new RealtimeClient(ONLINE.url.replace(/^http/, 'ws').replace(/\/+$/, '') + '/realtime/v1', { params: { apikey: ONLINE.key } });
}

export async function openRoom(code) {
  const rt = await getClient(), me = crypto.randomUUID().slice(0, 13).replace('-', '');
  const others = new Map(), onPeers = new Set(), onConn = new Set();
  let mine = {}, snap = [], up = false, closed = false, timer = 0, lastSent = 0;
  const base = { kind: 'viewer', by: null, isMe: false, sameTab: false, guest: false };
  const build = () => { snap = [{ ...base, peer: me, isMe: true, sameTab: true, presence: mine }, ...[...others].map(([peer, o]) => ({ ...base, peer, presence: o.state }))]; onPeers.forEach(f => f({ peers: snap })); };
  const ch = rt.channel(`duell-${code}`, { config: { broadcast: { self: false, ack: false } } });
  const send = data => { if (up) Promise.resolve(ch.send({ type: 'broadcast', event: 's', payload: { from: me, ...data } })).catch(() => {}); };
  const flush = () => { clearTimeout(timer); timer = 0; lastSent = Date.now(); send({ state: mine }); };
  const later = () => { timer ||= setTimeout(flush, Math.max(0, GAP - (Date.now() - lastSent))); };
  ch.on('broadcast', { event: 's' }, ({ payload: p }) => {
    if (closed || typeof p?.from !== 'string' || p.from === me || p.from.length > 20) return;
    if (p.bye) { if (others.delete(p.from)) build(); return; }
    if (!p.state || typeof p.state !== 'object' || JSON.stringify(p.state).length > MAX) return;
    const known = others.has(p.from); if (!known && others.size >= 8) return;
    others.set(p.from, { state: p.state, at: Date.now() }); if (!known) later(); // Neue erfahren sofort, wer da ist
    build();
  });
  ch.subscribe(status => {
    const now = status === 'SUBSCRIBED'; if (closed) return;
    if (now !== up) { up = now; onConn.forEach(f => f(up)); }
    if (up) flush();
  });
  let lastBeat = Date.now();
  const beat = setInterval(() => {
    const now = Date.now(), slept = now - lastBeat > BEAT * 2; lastBeat = now;
    if (now - lastSent >= BEAT - 200) flush();
    let gone = false;
    for (const [id, o] of others) if (slept) o.at = now; else if (now - o.at > SILENT) { others.delete(id); gone = true; }
    if (gone) build();
  }, BEAT);
  const bye = () => send({ bye: true });
  addEventListener('pagehide', bye);
  queueMicrotask(build);
  return {
    code,
    presence: async patch => { mine = { ...mine, ...patch }; for (const k of Object.keys(mine)) if (mine[k] === null) delete mine[k]; queueMicrotask(build); later(); },
    peers: () => snap, connected: () => up,
    onPeers: f => { onPeers.add(f); return () => onPeers.delete(f); },
    onConnection: f => { onConn.add(f); queueMicrotask(() => f(up)); return () => onConn.delete(f); },
    /** Letzten Stand noch zustellen, dann verabschieden */
    leave() {
      if (closed) return; closed = true; onPeers.clear(); onConn.clear(); clearInterval(beat); removeEventListener('pagehide', bye); flush();
      setTimeout(() => { bye(); setTimeout(() => { rt.removeChannel(ch); rt.disconnect(); }, 300); }, 1500);
    },
  };
}
