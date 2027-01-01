// Reine Wertung: aus Aufgaben + Ereignisprotokoll entsteht der Punktestand.
// Für Spieler, Computer und spätere Online-Gegner gilt exakt dieselbe Rechnung.
const avg = list => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null);
const minOf = list => (list.length ? Math.round(Math.min(...list)) : null);

/** Quiz: 200 Punkte für die richtige Antwort, dazu bis zu 100 für Tempo. Falsch oder zu spät: 0.
 * Der Tempo-Bonus läuft immer über 10 Sekunden, damit Rekorde nicht von der gewählten Bedenkzeit abhängen. */
export const quizPoints = ev => (ev?.ok ? 200 + Math.max(0, Math.round(100 * (1 - ev.ms / 10000))) : 0);
export function memoryPoints(task, ev) {
  if (!ev) return 0;
  const speed = ev.done ? Math.max(0, Math.round(250 * (1 - ev.ms / (task.seq.length * 700)))) : 0;
  return ev.taps * 50 + (ev.done ? 250 : 0) + speed;
}

/** Suchbild: 100 je gefundenem Unterschied, alle gefunden gibt 150 dazu und bis zu 250 für die übrige Zeit */
export const spotPoints = (task, ev) => (ev ? ev.found * 100 + (ev.done ? 150 + Math.max(0, Math.round(250 * (1 - ev.ms / task.limit))) : 0) : 0);

function sideQuiz(tasks, log) {
  let points = 0, wrong = 0, streak = 0, bestStreak = 0;
  const times = [];
  for (const ev of log) {
    points += quizPoints(ev);
    if (ev.ok) { times.push(ev.ms); bestStreak = Math.max(bestStreak, ++streak); } else { wrong++; streak = 0; }
  }
  return { points, correct: times.length, wrong, bestStreak, avgMs: avg(times), bestMs: minOf(times) };
}
function sideMemory(tasks, log) {
  let points = 0, correct = 0, wrong = 0;
  const times = [];
  for (const ev of log) {
    points += memoryPoints(tasks[ev.i], ev);
    if (ev.done) { correct++; times.push(ev.ms / tasks[ev.i].seq.length); } else wrong++;
  }
  return { points, correct, wrong, avgMs: avg(times), bestMs: minOf(times) };
}
function sideSpot(tasks, log) {
  let points = 0, correct = 0, wrong = 0, open = 0, rounds = 0;
  const times = [];
  for (const ev of log) {
    points += spotPoints(tasks[ev.i], ev); correct += ev.found; wrong += ev.misses; open += tasks[ev.i].spots.length - ev.found; rounds += ev.done;
    if (ev.found) times.push((ev.done ? ev.ms : tasks[ev.i].limit) / ev.found);
  }
  return { points, correct, wrong, open, rounds, avgMs: avg(times), bestMs: minOf(times) };
}
const SIDES = { quiz: sideQuiz, memory: sideMemory, spot: sideSpot };
export const scoreMatch = (mode, tasks, logs) => ({ me: SIDES[mode](tasks, logs.me), opp: SIDES[mode](tasks, logs.opp) });

/** Punkte entscheiden, bei Gleichstand die schnellere Durchschnittszeit. */
export function decide({ me, opp }) {
  if (me.points !== opp.points) return me.points > opp.points ? 'win' : 'loss';
  const a = me.avgMs ?? Infinity, b = opp.avgMs ?? Infinity;
  return a === b ? 'draw' : a < b ? 'win' : 'loss';
}
