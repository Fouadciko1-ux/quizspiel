// Speichert zuerst auf dem Gerät, zusätzlich privat im Konto (falls verfügbar).
import { mergeStates, reviveState } from './progress.js';
const KEY = 'quick-duel-v1';
let ref = null, ready = false, busy = false, dirty = null;

export function loadLocal() { try { return reviveState(JSON.parse(localStorage.getItem(KEY))); } catch { return reviveState(null); } }
export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* privater Modus */ }
  dirty = state; push();
}
async function push() {
  if (!ref || !ready || busy || !dirty) return;
  busy = true; const s = dirty; dirty = null;
  try { await ref.set(JSON.parse(JSON.stringify(s))); } catch { /* nächster Speichervorgang versucht es wieder */ }
  busy = false; if (dirty) push();
}
/** Holt den Kontostand und führt ihn mit dem Gerät zusammen. */
export async function connectCloud(getState, setState) {
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    const id = db && user && await user.id();
    if (!id) return;
    ref = db.doc(`data/users/${id}/save`);
    const snap = await ref.get();
    if (!snap.exists && snap.metadata?.fromCache) return;
    const before = getState(), remote = snap.exists ? reviveState(snap.data()) : null;
    const merged = mergeStates(before, remote);
    ready = true;
    if (remote) { setState(merged); save(merged); } else if (before.games) save(before);
  } catch { /* Spiel läuft auch nur mit Gerätespeicher */ }
}
