import { loadLocal, save, connectCloud } from './core/storage.js';
import * as P from './core/progress.js';
import { GAMES, CHOICES, DIFFS, SECONDS, diffName, gameById, choiceById, diffById } from './games/catalog.js';
import { randomSeed } from './core/rng.js';
import { AiOpponent } from './opponents/ai.js';
import { Duel } from './duel.js';
import { Lobby } from './online/lobby.js';
import { cleanCode } from './online/net.js';
import { ONLINE } from './config.js';
import { FriendOpponent } from './online/friend.js';
import { fmtMs, quizImage } from './games/views.js';
import { avatar, icon } from './ui/art.js';
import { confetti, countUp } from './ui/fx.js';
import { play, music, setAudio } from './core/audio.js';

const app = document.getElementById('app');
let S = loadLocal(), duel = null, lastPlayed = '', screen = '', tab = 'aussehen', board = 'liga', pick = null, lastMatch = null;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = n => n.toLocaleString('de-DE');
const level = () => P.levelInfo(S.xp);
const commit = () => { S.updatedAt = Date.now(); save(S); };
const nameOf = (kind, id) => P.KINDS[kind].list.find(x => x[0] === id)[1];
function card(design = S.design, pattern = S.pattern) {
  const d = P.DESIGNS.find(x => x[0] === design);
  return { cls: `skin pt-${pattern}`, style: `--a:${d[2]};--b:${d[3]};--on:${d[4]}` };
}
const xpBar = l => `<span class="bar"><i style="width:${100 * l.into / l.need}%"></i></span>`;
const top = title => `<header class="top"><button class="round" data-go="" aria-label="Zurück zum Hauptmenü">${icon('back')}</button><h1>${title}</h1></header>`;
function rewardArt(r) {
  if (r.kind === 'avatar') return avatar(r.id);
  if (r.kind === 'design') { const c = card(r.id, 'glatt'); return `<span class="swatch ${c.cls}" style="${c.style}"></span>`; }
  if (r.kind === 'pattern') { const c = card(S.design, r.id); return `<span class="swatch ${c.cls}" style="${c.style}"></span>`; }
  return `<span class="medal">${icon(r.kind === 'star' ? 'star' : 'flag')}</span>`;
}
const chooser = id => `<div class="choose">${CHOICES.map(x => `<button class="pick" style="--g:${x.color}" data-pick="${x.id}" aria-pressed="${x.id === id}">${icon(x.icon)}<span>${x.name}</span></button>`).join('')}</div>`;
const secsRow = g => g.mode === 'memory' ? '' : `<label class="row secs" for="set-seconds"><span><b>Zeit pro Frage</b></span><input type="range" id="set-seconds" data-set="seconds" min="${SECONDS.min}" max="${SECONDS.max}" step="1" value="${S.settings.seconds}"><output for="set-seconds">${S.settings.seconds} s</output></label>`;
const kindLabel = r => r.kind === 'star' ? 'Auszeichnung' : P.KINDS[r.kind].label;

/* ================= Bildschirme ================= */
const SCREENS = {
  home() {
    const l = level(), c = card(), daily = P.dailyStatus(S), done = daily.filter(t => t.done).length, next = P.nextReward(l.level);
    return `<div class="screen home">
      <section class="hero"><div class="half left ${c.cls}" style="${c.style}"></div><div class="half right"></div>
        <h1>Quick Duel</h1><div class="fighter a">${avatar(S.avatar, 'happy')}</div><div class="fighter b">${avatar(S.last.diff)}</div><span class="hero-bolt">${icon('bolt')}</span></section>
      <div class="home-side">
        <section class="status" aria-label="Dein Fortschritt">
          <div class="lvl"><span class="lvl-badge"><small>Level</small>${l.level}</span><div><b>${esc(S.name)}</b>${xpBar(l)}<small>${num(l.need - l.into)} XP bis Level ${l.level + 1}</small></div>
            <div class="next" title="Nächste Belohnung">${rewardArt(next)}<small>Level ${next.level}</small></div></div>
          <dl><div><dt>Siege</dt><dd>${num(S.wins)}</dd></div><div><dt>Punkte</dt><dd>${num(S.points)}</dd></div><div><dt>Belohnungen</dt><dd>${P.unlockedCount(l.level)}</dd></div></dl>
        </section>
        <button class="btn red big" data-go="spielen">${icon('play')}SPIELEN</button>
        <button class="btn yellow friend" data-go="online">${icon('user')}<span>MIT FREUND SPIELEN<small id="friend-note">${friendNote()}</small></span></button>
        <nav class="menu"><button class="btn" data-go="minispiele">${icon('grid')}MINISPIELE</button><button class="btn" data-go="profil">${icon('user')}MEIN PROFIL</button>
          <button class="btn" data-go="rangliste">${icon('trophy')}RANGLISTE</button><button class="btn" data-go="einstellungen">${icon('gear')}EINSTELLUNGEN</button></nav>
        <button class="daily-link" data-act="daily"><span>Tagesaufgaben</span><span class="ticks">${daily.map(t => `<i class="${t.done ? 'on' : ''}">${t.done ? icon('check') : ''}</i>`).join('')}</span><b>${done}/3</b></button>
        <p class="legal"><a href="impressum.html">Impressum</a><a href="datenschutz.html">Datenschutz</a><a href="datenschutz.html#cookies">Cookies</a></p>
      </div></div>`;
  },
  spielen() {
    pick ??= { ...S.last };
    const g = choiceById(pick.game), b = S.best[`${g.id}:${pick.diff}`], rec = b?.score && num(b.score) + ' Punkte';
    return `<div class="screen setup">${top('Dein Duell')}<div class="body">
      <div class="col"><h2>Minispiel</h2>${chooser(g.id)}${secsRow(g)}
        <div class="rule" style="--g:${g.color}"><p><b>${g.rule}</b></p><p>${g.note}</p></div></div>
      <div class="col"><h2>Gegner</h2><div class="bots">${DIFFS.map(d => `<button class="bot" data-diff="${d.id}" aria-pressed="${d.id === pick.diff}">${avatar(d.id, d.id === pick.diff ? 'happy' : 'normal')}<b>${d.name}</b><small>${d.bot}</small></button>`).join('')}</div>
        <p class="bot-text">${diffById(pick.diff).text}. ${rec ? `Dein Rekord: <b>${rec}</b>` : g.id === 'zufall' ? '' : 'Noch kein Rekord.'}</p></div></div>
      <footer class="actions"><button class="btn red big" data-act="start">${icon('bolt')}DUELL STARTEN</button></footer></div>`;
  },
  online() {
    pick ??= { ...S.last };
    const g = choiceById(pick.game), { open, join } = lobby.mine, back = top('Mit Freund spielen');
    if (lobby.status === 'off' && !window.claude?.use) return `<div class="screen online">${back}<div class="body"><div class="empty">${avatar(S.avatar, 'sad')}<h2>Online wird noch eingerichtet</h2><p>Bis dahin kannst du gegen den Computer spielen.</p></div></div>
      <footer class="actions"><button class="btn red big" data-go="spielen">Gegen den Computer</button></footer></div>`;
    if (lobby.status === 'off') return `<div class="screen online">${back}<div class="body"><div class="empty">${avatar(S.avatar, 'sad')}<h2>Online geht hier gerade nicht</h2>
      <p>Öffne das Spiel über den Link auf claude.ai und melde dich dort an. Deinen Freund musst du vorher über „Teilen“ mit seiner E-Mail-Adresse einladen.</p></div></div>
      <footer class="actions"><button class="btn red big" data-go="spielen">Gegen den Computer</button></footer></div>`;
    if (lobby.codes && (open || join || lobby.seeking)) return `<div class="screen online">${back}<div class="body"><div class="empty wait"><div class="versus">${avatar(S.avatar, 'happy')}${icon('bolt')}<span class="ask-mark">?</span></div>
      <h2 role="status">${open && lobby.status === 'on' ? 'Warte auf deinen Freund …' : 'Verbinde …'}</h2>${open ? `<p>${gameById(open.setup.gameId).name}, ${diffById(open.setup.difficulty).name}</p><div class="codebox"><small>Dein Code</small><strong>${lobby.code}</strong></div>
      <button class="btn yellow" data-act="invite">Link schicken</button><p class="hint">Dein Freund öffnet den Link oder gibt den Code unter „Mit Freund spielen“ ein. Lass diese Seite so lange offen.</p>` : ''}</div></div>
      <footer class="actions"><button class="btn big" data-act="unhost">Abbrechen</button></footer></div>`;
    if (open || join) return `<div class="screen online">${back}<div class="body"><div class="empty wait"><div class="versus">${avatar(S.avatar, 'happy')}${icon('bolt')}<span class="ask-mark">?</span></div>
      <h2 role="status">${join ? 'Verbinde …' : 'Warte auf deinen Freund …'}</h2>${open ? `<p><b>${gameById(open.setup.gameId).name}, ${diffById(open.setup.difficulty).name}</b></p><p>Dein Freund öffnet das Spiel, tippt auf „Mit Freund spielen“ und dann bei deinem Namen auf „Beitreten“. Lass diese Seite so lange offen.</p>` : ''}</div></div>
      <footer class="actions"><button class="btn big" data-act="unhost">Abbrechen</button></footer></div>`;
    return `<div class="screen setup online">${back}<div class="body">
      <div class="col"><label class="row namerow" for="name"><b>Dein Name</b><input id="name" maxlength="14" autocomplete="off" value="${esc(S.name)}"></label>
        ${lobby.codes ? `<h2>Code vom Freund</h2><form class="codeform" id="codeform"><input id="code" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="z. B. K7PQ4" aria-label="Code vom Freund"><button class="btn red small">Beitreten</button></form><div id="offers">${offerList()}</div>`
        : `<h2>Offene Duelle</h2><div id="offers">${offerList()}</div><claude-share hidden class="row share"><b>Freund einladen</b></claude-share>`}</div>
      <div class="col"><h2>Neues Duell</h2>${chooser(g.id)}${secsRow(g)}
        <div class="tabs levels" role="group" aria-label="Stufe">${DIFFS.map(d => `<button data-diff="${d.id}" aria-pressed="${d.id === pick.diff}">${d.name}</button>`).join('')}</div></div></div>
      <footer class="actions"><button class="btn red big" data-act="host" ${lobby.status === 'on' || lobby.codes ? '' : 'disabled'}>${icon('bolt')}${lobby.status === 'on' || lobby.codes ? 'DUELL ERSTELLEN' : 'Verbinde …'}</button></footer></div>`;
  },
  minispiele() {
    return `<div class="screen">${top('Minispiele')}<div class="body games">${CHOICES.map(g => {
      const w = S.perGame[g.id] ?? { games: 0, wins: 0 }, v = Math.max(0, ...DIFFS.map(d => S.best[`${g.id}:${d.id}`]?.score ?? 0));
      const stat = g.id === 'zufall' ? `Eines der ${['', '', 'zwei', 'drei', 'vier', 'fünf', 'sechs'][GAMES.length] ?? GAMES.length} Spiele` : w.games ? `${num(w.wins)} von ${num(w.games)} gewonnen${v ? `, Rekord ${num(v)}` : ''}` : 'Noch nicht gespielt';
      return `<button class="game" style="--g:${g.color}" data-play="${g.id}"><span class="game-art">${icon(g.icon)}</span><span class="game-text"><b>${g.name}</b><span>${g.rule}</span><small>${stat}</small></span></button>`; }).join('')}</div></div>`;
  },
  profil() {
    const l = level(), c = card(), stars = P.starsAt(l.level);
    const tabs = [['aussehen', 'Aussehen'], ['pfad', 'Belohnungen'], ['erfolge', 'Erfolge'], ['zahlen', 'Statistik']];
    return `<div class="screen">${top('Mein Profil')}<div class="body profile">
      <section class="pcard ${c.cls}" style="${c.style}">${avatar(S.avatar, 'happy')}<div><label for="name">Name</label><input id="name" maxlength="14" autocomplete="off" value="${esc(S.name)}">
        <span class="ptitle">${nameOf('title', S.title)}${stars ? `<span class="stars">${icon('star')}${stars}</span>` : ''}</span><b>Level ${l.level}</b>${xpBar(l)}</div></section>
      <div class="tabs" role="tablist">${tabs.map(([id, n]) => `<button role="tab" data-tab="${id}" aria-selected="${id === tab}">${n}</button>`).join('')}</div>
      <div class="tabbody">${TABS[tab](l)}</div></div></div>`;
  },
  rangliste() {
    const me = { name: S.name, points: S.points, me: true }, rows = [...P.LEAGUE, me].sort((a, b) => b.points - a.points || (a.me ? -1 : 1));
    const rank = rows.indexOf(me), ahead = rows[rank - 1];
    const liga = `<p class="hint">${ahead ? `Du bist auf Platz ${rank + 1}. Noch ${num(ahead.points - S.points + 1)} Punkte bis Platz ${rank}.` : 'Platz 1! Du hast alle überholt.'} Die anderen Plätze belegen Computerfiguren mit festen Punkten.</p>
      <ol class="ranks">${rows.map((r, i) => `<li class="${r.me ? 'you' : ''}"><b class="place">${i + 1}</b><span class="rname">${esc(r.name)}${r.me ? ' (du)' : ''}</span><b>${num(r.points)}</b></li>`).join('')}</ol>`;
    const mine = S.top.length ? `<ol class="ranks">${S.top.map((r, i) => `<li><b class="place">${i + 1}</b><span class="rname">${gameById(r.game).name}<small>${diffName(r.diff)}, ${{ win: 'gewonnen', loss: 'verloren', draw: 'unentschieden' }[r.out]}, ${new Date(r.at).toLocaleDateString('de-DE')}</small></span><b>${num(r.score)}</b></li>`).join('')}</ol>`
      : '<div class="empty"><p>Hier stehen bald deine 20 besten Duelle.</p><button class="btn red" data-go="spielen">Erstes Duell spielen</button></div>';
    return `<div class="screen">${top('Rangliste')}<div class="body"><div class="tabs" role="tablist"><button role="tab" data-board="liga" aria-selected="${board === 'liga'}">Punkteliga</button><button role="tab" data-board="best" aria-selected="${board === 'best'}">Meine besten Duelle</button></div>${board === 'liga' ? liga : mine}</div></div>`;
  },
  einstellungen() {
    const s = S.settings, sw = (id, n, t) => `<label class="row" for="set-${id}"><span><b>${n}</b><small>${t}</small></span><input type="checkbox" role="switch" id="set-${id}" data-set="${id}" ${s[id] ? 'checked' : ''}></label>`;
    const sl = (id, n) => `<label class="row" for="set-${id}"><b>${n}</b><input type="range" id="set-${id}" data-set="${id}" min="0" max="1" step="0.05" value="${s[id]}"></label>`;
    return `<div class="screen">${top('Einstellungen')}<div class="body settings">${sl('music', 'Musik')}${sl('sound', 'Soundeffekte')}
      ${'vibrate' in navigator ? sw('vibrate', 'Vibration', 'Kurzes Brummen bei Treffern und Fehlern') : ''}
      ${sw('adaptive', 'Gegner passt sich an', 'Nach Siegen wird er etwas stärker, nach Niederlagen etwas schwächer')}
      <claude-share hidden class="row share"><b>Spiel teilen</b></claude-share>
      <button class="btn danger" data-act="reset">Spielstand löschen</button><button class="btn" data-act="credits">Bildnachweise</button><a class="btn" href="impressum.html">Impressum</a><a class="btn" href="datenschutz.html">Datenschutz und Cookies</a><a class="btn" href="nutzung.html">Nutzungsregeln</a><p class="hint">Quick Duel 2.0. Länder und Hauptstädte: Stand Dezember 2026, 193 UN-Mitglieder sowie Vatikanstadt und Palästina.</p></div></div>`;
  },
};
const TABS = {
  aussehen: l => Object.entries(P.KINDS).map(([kind, k]) => `<h2>${{ avatar: 'Avatare', design: 'Farben', pattern: 'Muster', title: 'Titel' }[kind]}</h2><div class="items ${kind}">${k.list.map(([id, name]) => {
    const need = P.unlockLevel(kind, id), open = l.level >= need;
    return `<button class="item" data-kind="${kind}" data-id="${id}" aria-pressed="${S[kind] === id}" ${open ? '' : 'disabled'}>${kind === 'title' ? '' : rewardArt({ kind, id })}<span>${name}</span>${open ? '' : `<small>${icon('lock')}Level ${need}</small>`}</button>`; }).join('')}</div>`).join(''),
  pfad: l => `<ol class="path">${P.TRACK.map(r => `<li class="${r.level <= l.level ? 'got' : ''}"><b class="place">${r.level}</b><span class="path-art">${rewardArt(r)}</span><span class="rname">${r.name}<small>${kindLabel(r)}</small></span>${icon(r.level <= l.level ? 'check' : 'lock')}</li>`).join('')}</ol>
    <p class="hint">Danach geht es endlos weiter: alle ${P.STAR_EVERY} Level gibt es einen Meisterstern für dein Profil.</p>`,
  erfolge: () => `<ul class="ach">${P.ACHIEVEMENTS.map(a => { const v = Math.min(a.goal, a.of(S)), got = !!S.ach[a.id];
    return `<li class="${got ? 'got' : ''}"><span class="medal">${icon(got ? 'star' : 'lock')}</span><div><b>${a.name}</b><span>${a.text}</span>${got || a.goal === 1 ? '' : `<span class="bar"><i style="width:${100 * v / a.goal}%"></i></span><small>${num(v)} von ${num(a.goal)}</small>`}</div><b class="xp">${a.xp} XP</b></li>`; }).join('')}</ul>`,
  zahlen: () => {
    const rate = S.games ? Math.round(100 * S.wins / S.games) + ' %' : '–';
    const facts = [['Duelle', num(S.games)], ['Siege', num(S.wins)], ['Siegquote', rate], ['Beste Serie', num(S.bestStreak)], ['Gelöste Aufgaben', num(S.correct)], ['Fehlerfreie Siege', num(S.flawless)], ['Tagesaufgaben', num(S.dailyDone)], ['Tage in Folge', num(S.dayStreak)]];
    return `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><h2>Rekorde</h2><table><thead><tr><th>Spiel</th>${DIFFS.map(d => `<th>${d.name}</th>`).join('')}</tr></thead><tbody>${GAMES.map(g => `<tr><td>${g.name}</td>${DIFFS.map(d => {
      const b = S.best[`${g.id}:${d.id}`]; return `<td>${b?.score ? num(b.score) : '–'}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
  },
};

/* ================= Ergebnis ================= */
function showResult(r) {
  const p = P.applyMatch(S, r), g = gameById(r.gameId), d = diffById(r.difficulty), quiz = g.mode === 'quiz', from = P.levelInfo(S.xp);
  const rival = r.rival ?? { name: d.bot, avatar: d.id };
  S = p.state; save(S); screen = 'result';
  const won = r.outcome === 'win', lost = r.outcome === 'loss', c = card(), l = level(), xp = p.gains.reduce((n, x) => n + x.xp, 0);
  const best = S.best[`${g.id}:${d.id}`], rec = num(best.score) + ' Punkte';
  const tag = w => r.outcome === 'draw' ? 'Unentschieden' : w ? 'Gewinner' : 'Verlierer';
  const side = (cls, id, name, s, w) => `<div class="duelist ${cls} ${w ? 'winner' : ''}" ${cls.startsWith('me') ? `style="${c.style}"` : ''}><span class="tag">${tag(w)}</span>${avatar(id, w ? 'happy' : r.outcome === 'draw' ? 'normal' : 'sad')}<b>${esc(name)}</b><strong data-count="${s.points}">0</strong><small>Punkte</small></div>`;
  const row = (n, a, b) => `<tr><td>${a}</td><th scope="row">${n}</th><td>${b}</td></tr>`;
  app.innerHTML = `<div class="screen result ${r.outcome}"><div class="body">
    <div class="col"><h1>${won ? 'Gewonnen!' : lost ? 'Verloren' : 'Unentschieden'}</h1>
      <div class="podium">${side('me ' + c.cls, S.avatar, S.name, r.me, won)}${side('opp', rival.avatar, rival.name, r.opp, lost)}</div>
      <table class="compare"><tbody>${row('Ø ' + g.unit, fmtMs(r.me.avgMs), fmtMs(r.opp.avgMs))}${row(quiz ? 'Schnellste Antwort' : 'Schnellstes Feld', fmtMs(r.me.bestMs), fmtMs(r.opp.bestMs))}${row(quiz ? 'Richtig' : 'Richtige Folgen', r.me.correct, r.opp.correct)}${row(quiz ? 'Falsch' : 'Fehler', r.me.wrong, r.opp.wrong)}</tbody></table>
      <p class="record ${p.record ? 'new' : ''}">${icon('trophy')}<span>${p.record ? (p.oldBest == null ? 'Erster Rekord' : 'Neuer Rekord!') : 'Dein Rekord'}<small>${g.name}, ${d.name}</small></span><b>${rec}</b></p></div>
    <div class="col">
      <section class="gain"><div class="gain-head"><b>Level <span id="lv">${from.level}</span></b><b>+${num(xp)} XP</b></div><span class="bar"><i id="xpbar" style="width:${100 * from.into / from.need}%"></i></span>
        <ul>${p.gains.map(x => `<li><span>${x.label}</span><b>+${x.xp}</b></li>`).join('')}</ul></section>
      ${p.after > p.before ? `<section class="levelup"><h2>Level ${p.after} erreicht!</h2>${p.unlocked.map(u => `<div class="unlock"><span class="path-art">${rewardArt(u)}</span><span class="rname">${u.name}<small>${kindLabel(u)} freigeschaltet</small></span>${u.kind === 'star' ? '' : `<button class="btn small" data-wear="${u.kind}:${u.id}">Anlegen</button>`}</div>`).join('')}</section>` : ''}
      ${quiz && r.missed.length ? `<section class="gain missed"><h2>Zum Merken</h2><ul>${r.missed.map(t => `<li><img src="${quizImage(g.id, t.id)}" alt=""><span>${t.title ? `${t.title}: ` : ''}<b>${t.answer}</b></span></li>`).join('')}</ul></section>` : ''}
    </div></div>
    <footer class="actions"><button class="btn red big" data-act="${r.online ? 'rematch' : 'again'}">${icon('bolt')}${!r.online && S.last.game === 'zufall' ? 'NÄCHSTER ZUFALL' : 'REVANCHE'}</button><div class="pairbtn"><button class="btn" data-go="${r.online ? 'online' : 'spielen'}">Anderes Duell</button><button class="btn" data-go="">Hauptmenü</button></div></footer></div>`;
  app.querySelectorAll('[data-count]').forEach(e => countUp(e, +e.dataset.count));
  play(won ? 'win' : lost ? 'lose' : 'draw'); if (won) confetti(app);
  setTimeout(() => {
    const bar = document.getElementById('xpbar'); if (!bar) return;
    if (p.after > p.before) { bar.style.width = '100%'; setTimeout(() => { if (!bar.isConnected) return; play('level'); document.getElementById('lv').textContent = p.after; bar.style.transition = 'none'; bar.style.width = 0; void bar.offsetWidth; bar.style.transition = ''; bar.style.width = `${100 * l.into / l.need}%`; }, 750); }
    else bar.style.width = `${100 * l.into / l.need}%`;
  }, 700);
}

/* ================= Navigation & Eingaben ================= */
/** Einladungslink …#duell-K7PQ4: direkt beitreten */
function invited() {
  const code = cleanCode(/^#duell-(\w+)$/.exec(location.hash)?.[1]); if (!code) return false;
  history.replaceState(null, '', '#online'); render(); lobby.seek(code); return true;
}
const route = () => { const h = location.hash.slice(1); return h in SCREENS && h !== 'home' ? h : 'home'; };
function render(keep = false) {
  const name = route(), old = app.querySelector('.body')?.scrollTop ?? 0;
  if (duel) { duel.destroy(); duel = null; }
  if (name !== 'online') lobby.leave(); // wer weggeht, wartet nicht mehr
  if (!keep) closeModal();
  app.innerHTML = SCREENS[name]();
  if (keep && screen === name) { app.firstElementChild.classList.add('still'); const b = app.querySelector('.body'); if (b) b.scrollTop = old; }
  screen = name; music(true);
}
function go(name) { if (location.hash.slice(1) === name) render(); else location.hash = name; }
addEventListener('hashchange', () => { if (!lobby.codes || !invited()) render(); });

function startDuel() {
  const game = chooseGame(pick.game);
  lastPlayed = game; S.last = { game: pick.game, diff: pick.diff }; pick = { ...S.last }; commit(); music(false); duel?.destroy(); screen = 'duel';
  const c = card();
  duel = new Duel({
    root: app, setup: newSetup(game, pick.diff, S.settings.seconds),
    opponent: new AiOpponent({ adapt: P.adaptOf(S, game, pick.diff) }),
    player: { name: S.name, avatar: S.avatar, cardClass: c.cls, cardStyle: c.style },
    onFinish: r => { duel = null; showResult(r); }, onRestart: () => { duel = null; startDuel(); }, onQuit: () => { duel = null; go('spielen'); },
  });
  if (duel.game.mode === 'quiz') { P.remember(S, game, duel.tasks.map(t => t.id)); commit(); }
  duel.run();
}
/* ================= Online ================= */
const friendNote = () => { const o = lobby.offers()[0]; return o ? `${esc(o.name)} wartet auf dich!` : 'Online, jeder am eigenen Gerät'; };
function offerList() {
  const list = lobby.offers(), here = lobby.others().length;
  if (list.length) return list.map(o => `<div class="offer">${avatar(o.avatar, 'happy')}<span class="rname">${esc(o.name)}<small>${gameById(o.setup.gameId).name}, ${diffById(o.setup.difficulty).name}</small></span><button class="btn red small" data-join="${o.id}">Beitreten</button></div>`).join('');
  if (lobby.codes) return '';
  return `<p class="hint">${lobby.status !== 'on' ? 'Verbinde …' : here ? `${here === 1 ? '1 Mitspieler ist' : `${here} Mitspieler sind`} gerade online. Noch hat niemand ein Duell erstellt.` : 'Gerade ist niemand online. Erstelle ein Duell und sag deinem Freund Bescheid.'}</p>`;
}
let shown = '';
const lobby = new Lobby({
  // Nur bei echten Änderungen neu zeichnen, sonst stört es beim Tippen und Schieben
  onChange() {
    if (screen === 'home') { const e = document.getElementById('friend-note'); if (e) e.innerHTML = friendNote(); }
    if (screen === 'result' && lastMatch) { const b = app.querySelector('[data-act=rematch]'); if (b && rematchOffer()) b.lastChild.textContent = 'REVANCHE ANNEHMEN'; }
    if (screen !== 'online') return;
    const now = [lobby.status, lobby.mine.open?.id, lobby.mine.join?.id, lobby.seeking].join();
    if (now !== shown) { shown = now; return render(true); }
    const box = document.getElementById('offers'), html = box && offerList(); if (box && box.dataset.h !== html) { box.innerHTML = html; box.dataset.h = html; }
  },
  onMatch: startFriendDuel,
  onNote(text) { modal(`<h2>${text}</h2><button class="btn yellow" data-act="close">Alles klar</button>`); },
});
const rematchOffer = () => lobby.offers().find(o => o.peer === lastMatch.foe.peer && o.re === lastMatch.id);
const chooseGame = id => { const options = GAMES.filter(g => g.id !== lastPlayed); return id === 'zufall' ? options[Math.floor(Math.random() * options.length)].id : id; };
const newSetup = (gameId, difficulty, seconds) => ({ gameId, difficulty, seconds, seed: randomSeed(), avoid: [...(S.recent[gameId] ?? [])] });
function startFriendDuel(match) {
  lastMatch = match; lastPlayed = match.setup.gameId; closeModal(); music(false); duel?.destroy(); screen = 'duel';
  const c = card(), foe = match.foe;
  duel = new Duel({
    root: app, setup: match.setup, rival: foe,
    opponent: new FriendOpponent({ lobby, match, onLost(why) {
      duel?.destroy(); duel = null; go('online');
      modal(`<h2>${why === 'left' ? `${esc(foe.name)} hat aufgegeben` : why === 'gone' ? `${esc(foe.name)} ist nicht mehr erreichbar` : 'Deine Verbindung ist weg'}</h2><p>Das Duell wird nicht gewertet.</p><button class="btn yellow" data-act="close">Alles klar</button>`);
    } }),
    player: { name: S.name, avatar: S.avatar, cardClass: c.cls, cardStyle: c.style },
    onFinish: r => { duel = null; showResult({ ...r, online: true, rival: foe }); lobby.onChange(); }, onQuit: () => { duel = null; go('online'); },
  });
  if (duel.game.mode === 'quiz') { P.remember(S, match.setup.gameId, duel.tasks.map(t => t.id)); commit(); }
  duel.run();
}
function modal(html) {
  const m = document.getElementById('modal'); m.innerHTML = `<div class="veil"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`;
  m.querySelector('button')?.focus({ preventScroll: true });
}
const closeModal = () => { document.getElementById('modal').innerHTML = ''; };
const ACTS = {
  start: startDuel, again: () => { pick = { ...S.last }; startDuel(); }, close: closeModal,
  daily() {
    modal(`<h2>Tagesaufgaben</h2><ul class="daily">${P.dailyStatus(S).map(t => `<li class="${t.done ? 'got' : ''}"><div><b>${t.text}</b><span class="bar"><i style="width:${100 * t.value / t.goal}%"></i></span><small>${num(t.value)} von ${num(t.goal)}</small></div><b class="xp">${t.done ? icon('check') : `${t.xp} XP`}</b></li>`).join('')}</ul><p class="hint">Morgen gibt es drei neue Aufgaben.</p><button class="btn yellow" data-act="close">Alles klar</button>`);
  },
  host() { S.last = { game: pick.game, diff: pick.diff }; commit(); lobby.host(newSetup(chooseGame(pick.game), pick.diff, S.settings.seconds)); },
  unhost: () => { lobby.leave(); lobby.onChange(); },
  async invite() {
    const url = `${ONLINE.site || location.origin + location.pathname}#duell-${lobby.code}`, text = `Spiel gegen mich in Quick Duel! Code: ${lobby.code}`;
    if (navigator.share) { try { await navigator.share({ title: 'Quick Duel', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(`${text} ${url}`); modal('<h2>Link kopiert</h2><p>Schick ihn deinem Freund, zum Beispiel per WhatsApp.</p><button class="btn yellow" data-act="close">Alles klar</button>'); }
    catch { modal(`<h2>Schick deinem Freund diesen Link</h2><p class="copyme">${esc(url)}</p><button class="btn yellow" data-act="close">Alles klar</button>`); }
  },
  // Wer zuerst tippt, eröffnet die Revanche; der andere tritt ihr bei
  rematch() {
    const o = rematchOffer(), { gameId, difficulty, seconds } = lastMatch.setup;
    if (o) lobby.join(o); else lobby.host(newSetup(S.last.game === 'zufall' ? chooseGame('zufall') : gameId, difficulty, seconds), lastMatch.id);
    if (!duel) go('online');
  },
  async credits() {
    const { CREDITS } = await import('./data/credits.js'), { ANIMALS } = await import('./data/animals.js');
    modal(`<h2>Bildnachweise</h2><p>Die Tierfotos stammen von Flickr (über Open Images) und iNaturalist. Alle wurden verkleinert, viele zugeschnitten. Lizenzen: <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noopener">CC BY 2.0</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">CC0</a>. Die Flaggen sind gemeinfrei (Wikimedia Commons).</p>${gameById('vereine') ? `<p>Vereinslogos: Sammlung <a href="https://github.com/JoseArroyave/football-logos" target="_blank" rel="noopener">football-logos</a>. Namen, Kürzel und Jahreszahlen wurden für das Quiz entfernt. Alle Logos sind Marken der jeweiligen Vereine. Quick Duel gehört zu keinem Verein und wird von keinem unterstützt.</p>` : ''}<p>Schriften: Lilita One und Nunito (SIL Open Font License).</p>
      <button class="btn yellow" data-act="close">Schließen</button><ul class="credits">${ANIMALS.map(a => { const [who, lic, url] = CREDITS[a.id]; return `<li><a href="${esc(url)}" target="_blank" rel="noopener">${a.name}</a>: ${esc(who)}, ${lic}</li>`; }).join('')}</ul>`);
  },
  reset() { modal('<h2>Alles löschen?</h2><p>Level, Rekorde und Belohnungen sind dann endgültig weg.</p><button class="btn yellow" data-act="close">Behalten</button><button class="btn danger" data-act="reset2">Endgültig löschen</button>'); },
  reset2() { const settings = S.settings; S = { ...P.newState(Date.now()), settings }; pick = null; commit(); closeModal(); go(''); },
};
document.addEventListener('click', e => {
  if (e.target.classList.contains('veil')) return closeModal();
  const b = e.target.closest('button'); if (!b || b.closest('.duel')) return;
  const d = b.dataset;
  if (d.go !== undefined) { play(d.go ? 'tap' : 'back'); if (d.go === 'spielen') pick = null; go(d.go); }
  else if (d.act) { play('tap'); ACTS[d.act](); }
  else if (d.join) { play('tap'); const o = lobby.offers().find(x => x.id === d.join); if (o) lobby.join(o); }
  else if (d.pick) { play('tap'); pick.game = d.pick; render(true); }
  else if (d.diff) { play('tap'); pick.diff = d.diff; render(true); }
  else if (d.play) { play('tap'); go('spielen'); pick = { ...S.last, game: d.play }; if (screen === 'spielen') render(); }
  else if (d.tab) { play('tap'); tab = d.tab; render(true); }
  else if (d.board) { play('tap'); board = d.board; render(true); }
  else if (d.kind) { play('tap'); S[d.kind] = d.id; commit(); lobby.profile(S); render(true); }
  else if (d.wear) { play('good', 3); const [k, id] = d.wear.split(':'); S[k] = id; commit(); b.textContent = 'Angelegt'; b.disabled = true; }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'name') { S.name = t.value.trim().slice(0, 14) || 'Spieler'; commit(); lobby.profile(S); }
  if (t.dataset.set) { S.settings[t.dataset.set] = t.type === 'checkbox' ? t.checked : +t.value; if (t.dataset.set === 'seconds') t.nextElementSibling.textContent = `${t.value} s`; setAudio(S.settings); commit(); }
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'codeform') { play('tap'); document.activeElement?.blur(); lobby.seek(document.getElementById('code').value); } });
document.addEventListener('change', e => { if (e.target.dataset.set === 'sound') play('good', 2); if (e.target.id === 'name') e.target.value = S.name; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (duel) duel.pause(); else closeModal(); } if (e.key === 'Enter' && e.target.id === 'name') e.target.blur(); });
document.addEventListener('contextmenu', e => { if (!e.target.closest('input, .copyme, .codebox')) e.preventDefault(); });
document.addEventListener('touchstart', () => {}, { passive: true }); // aktiviert :active auf iOS

setAudio(S.settings);
render();
try { sessionStorage.removeItem('boot'); } catch { /* egal */ }
lobby.connect(S).then(() => lobby.codes && invited());
connectCloud(() => S, next => { S = next; setAudio(S.settings); lobby.profile(S); if (['home', 'minispiele', 'rangliste'].includes(screen)) render(true); });
