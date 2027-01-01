import { tr, num, lang, locale, page, setLang } from './i18n.js';
import { loadLocal, save, connectCloud } from './core/storage.js';
import * as P from './core/progress.js';
import { GAMES, CHOICES, DIFFS, SECONDS, SOLO, diffName, gameById, choiceById, diffById, medalSteps } from './games/catalog.js';
import { randomSeed } from './core/rng.js';
import { AiOpponent } from './opponents/ai.js';
import { Duel } from './duel.js';
import { Solo } from './solo.js';
import { Lobby } from './online/lobby.js';
import { cleanCode } from './online/net.js';
import { ONLINE } from './config.js';
import { FriendOpponent } from './online/friend.js';
import { fmtMs, recap } from './games/views.js';
import { act, startFigures, preloadFigures, setMood, avatar, gameArt, icon, symbol, portrait } from './ui/art.js';
import { calm, confetti, countUp } from './ui/fx.js';
import { burstAt, scene, swap, wipe } from './ui/world.js';
import { play, music, setAudio } from './core/audio.js';

const app = document.getElementById('app');
let S = loadLocal(), duel = null, lastPlayed = '', screen = '', tab = 'aussehen', board = 'liga', pick = null, lastMatch = null, lastSolo = 'laender';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const level = () => P.levelInfo(S.xp);
const commit = () => { S.updatedAt = Date.now(); save(S); };
const nameOf = (kind, id) => P.KINDS[kind].list.find(x => x[0] === id)[1];
function card(design = S.design, pattern = S.pattern) {
  const d = P.DESIGNS.find(x => x[0] === design);
  return { cls: `skin pt-${pattern}`, style: `--a:${d[2]};--b:${d[3]};--on:${d[4]}` };
}
const xpBar = l => `<span class="bar"><i style="width:${100 * l.into / l.need}%"></i></span>`;
const top = (title, back = '') => `<header class="top"><button class="round" data-go="${back}" data-back aria-label="${back ? tr('Zurück') : tr('Zurück zum Hauptmenü')}">${icon('back')}</button><h1>${title}</h1></header>`;
function rewardArt(r) {
  if (r.kind === 'avatar') return portrait(r.id);
  if (r.kind === 'design') { const c = card(r.id, 'glatt'); return `<span class="swatch ${c.cls}" style="${c.style}"></span>`; }
  if (r.kind === 'pattern') { const c = card(S.design, r.id); return `<span class="swatch ${c.cls}" style="${c.style}"></span>`; }
  return `<span class="prize">${symbol(r.kind === 'star' ? 'medal' : 'trophy')}</span>`;
}
const chooser = id => `<div class="choose">${CHOICES.map(x => `<button class="pick tile" style="--g:${x.color}" data-pick="${x.id}" aria-pressed="${x.id === id}">${gameArt(x.id)}<span>${x.name}</span></button>`).join('')}</div>`;
const secsRow = g => g.mode && g.mode !== 'quiz' ? '' : `<label class="row secs" for="set-seconds"><span><b>${tr('Zeit pro Frage')}</b></span><input type="range" id="set-seconds" data-set="seconds" min="${SECONDS.min}" max="${SECONDS.max}" step="1" value="${S.settings.seconds}"><output for="set-seconds">${S.settings.seconds} s</output></label>`;
const ruleText = g => `<p><b>${g.rule}</b></p><p>${g.note}</p>`;
const botText = g => { const b = S.best[`${g.id}:${pick.diff}`], rec = b?.score && tr`${num(b.score)} Punkte`; return `${diffById(pick.diff).text}. ${rec ? tr`Dein Rekord: ${`<b>${rec}</b>`}` : g.id === 'zufall' ? '' : tr('Noch kein Rekord.')}`; };
/* Solo: Medaillen, bester Lauf und Belohnung einer Herausforderung */
const MEDALS = [tr('Bronze'), tr('Silber'), tr('Gold§Medaille')];
const medal = (k, on = true) => `<span class="medal3 m${k} ${on ? 'on' : ''}">${symbol('medal')}</span>`;
function soloCard(g) {
  const s = P.soloOf(S, g.id), n = SOLO[g.id].count, run = S.solo.runs[g.id], best = Math.max(s.best, run?.at ?? 0), prize = P.SOLO_REWARDS.find(r => r.game === g.id);
  return `<section class="solo-card"><h3>${SOLO[g.id].goal}</h3><p>${tr('Ein Fehler, und du beginnst wieder bei 1.')}</p>
    <div class="solo-bar"><span class="bar"><i style="width:${100 * best / n}%"></i></span>${medalSteps(g.id).map((m, k) => `<span class="step" style="left:${100 * m / n}%">${medal(k + 1, best >= m)}<b>${m}</b></span>`).join('')}</div>
    <dl><div><dt>${tr('Beste Serie')}</dt><dd>${best}<small>/${n}</small></dd></div><div><dt>${tr('Geschafft')}</dt><dd>${s.done}×</dd></div><div><dt>${tr('Richtig gesamt')}</dt><dd>${num(s.correct + (run?.at ?? 0))}</dd></div></dl>
    <p class="solo-prize">${s.done ? icon('check') : icon('lock')}<span>${tr('Belohnung')}: <b>${tr`Titel „${prize.name}“`}</b></span></p></section>`;
}
const soloFoot = g => { const run = S.solo.runs[g.id]; return run ? `<button class="btn red big" data-act="soloResume">${icon('play')}${tr`WEITER BEI ${run.at + 1}/${SOLO[g.id].count}`}</button><button class="btn" data-act="soloNew">${tr('Von vorn beginnen')}</button>` : `<button class="btn red big" data-act="soloNew">${icon('play')}${tr('SOLO STARTEN')}</button>`; };
const kindLabel = r => r.kind === 'star' ? tr('Auszeichnung') : P.KINDS[r.kind].label;

/* ================= Bildschirme ================= */
const SCREENS = {
  home() {
    const l = level(), daily = P.dailyStatus(S), done = daily.filter(t => t.done).length, next = P.nextReward(l.level);
    return `<div class="screen home">
      <section class="hero"><h1 class="logo"><span>Quick</span> <span>Duel</span></h1>
        <div class="fighter a pad3d">${avatar(S.avatar, 'happy')}</div><div class="fighter b pad3d" data-foe="${S.last.diff}">${avatar(S.last.diff)}</div><span class="hero-bolt">${symbol('bolt')}</span></section>
      <div class="home-side">
        <section class="status rise" aria-label="${tr('Dein Fortschritt')}">
          <div class="lvl"><span class="lvl-badge"><small>Level</small>${l.level}</span><div><b>${esc(S.name)}</b>${xpBar(l)}<small>${tr`${num(l.need - l.into)} XP bis Level ${l.level + 1}`}</small></div>
            <div class="next" title="${tr('Nächste Belohnung')}">${rewardArt(next)}<small>Level ${next.level}</small></div></div>
          <dl><div><dt>${tr('Siege')}</dt><dd>${num(S.wins)}</dd></div><div><dt>${tr('Punkte')}</dt><dd>${num(S.points)}</dd></div><div><dt>${tr('Belohnungen')}</dt><dd>${P.unlockedCount(l.level) + P.soloRewardCount(S)}</dd></div></dl>
        </section>
        <button class="btn red big rise" style="--i:1" data-go="modus">${icon('play')}${tr('SPIELEN')}</button>
        <button class="btn yellow friend rise" style="--i:2" data-go="online">${symbol('friends')}<span>${tr('MIT FREUND SPIELEN')}<small id="friend-note">${friendNote()}</small></span></button>
        <nav class="menu rise" style="--i:3"><button class="btn" data-go="minispiele">${symbol('tiles')}${tr('MINISPIELE')}</button><button class="btn" data-go="profil">${symbol('user')}${tr('MEIN PROFIL')}</button>
          <button class="btn" data-go="rangliste">${symbol('trophy')}${tr('RANGLISTE')}</button><button class="btn" data-go="einstellungen">${symbol('gear')}${tr('EINSTELLUNGEN')}</button></nav>
        <button class="daily-link rise" style="--i:4" data-act="daily"><span>${tr('Tagesaufgaben')}</span><span class="ticks">${daily.map(t => `<i class="${t.done ? 'on' : ''}">${t.done ? icon('check') : ''}</i>`).join('')}</span><b>${done}/3</b></button>
        <p class="legal"><a href="${page('impressum')}">${tr('Impressum')}</a><a href="${page('datenschutz')}">${tr('Datenschutz')}</a><a href="${page('datenschutz')}#cookies">${tr('Cookies')}</a></p>
      </div></div>`;
  },
  modus() {
    const g = choiceById((pick ?? S.last).game), done = P.soloDone(S), runs = Object.keys(S.solo.runs).length;
    return `<div class="screen">${top(tr('Spielmodus'))}<div class="body modes">
      <button class="mode duo rise" data-go="spielen" style="--i:0"><span class="mode-art">${avatar(S.avatar, 'happy')}${symbol('bolt')}${avatar(S.last.diff)}</span><span class="mode-text"><b>${tr('DUELL-MODUS')}</b><span>${tr('Tritt gegen einen Roboter an, mit Zeitlimit und Punkten.')}</span><small>${S.games ? tr`${num(S.wins)} von ${num(S.games)} gewonnen` : tr('Drei Gegner warten auf dich')}</small></span></button>
      <button class="mode alone rise" data-go="solo" style="--i:1"><span class="mode-art">${avatar(S.avatar, 'happy')}${symbol('trophy')}</span><span class="mode-text"><b>${tr('SOLO-MODUS')}</b><span>${tr('Ganz in Ruhe, ohne Gegner und ohne Uhr. Wie viele schaffst du am Stück?')}</span><small>${runs ? tr`${runs} angefangen, ${done} von ${CHOICES.length} geschafft` : tr`${done} von ${CHOICES.length} Herausforderungen geschafft`}</small></span></button>
      ${pick ? `<p class="hint">${tr`Minispiel: ${g.name}`}</p>` : ''}</div></div>`;
  },
  solo() {
    pick ??= { ...S.last };
    const g = choiceById(pick.game);
    return `<div class="screen setup solo-setup">${top(tr('Solo'), 'modus')}<div class="body">
      <div class="col"><h2>${tr('Minispiel')}</h2>${chooser(g.id)}</div>
      <div class="col" id="solo-info">${soloCard(g)}</div></div>
      <footer class="actions" id="solo-foot">${soloFoot(g)}</footer></div>`;
  },
  spielen() {
    pick ??= { ...S.last };
    const g = choiceById(pick.game);
    return `<div class="screen setup">${top(tr('Dein Duell'), 'modus')}<div class="body">
      <div class="col"><h2>${tr('Minispiel')}</h2>${chooser(g.id)}${secsRow(g)}
        <div class="rule">${ruleText(g)}</div></div>
      <div class="col"><h2>${tr('Gegner')}</h2><div class="bots">${DIFFS.map(d => `<button class="bot" data-diff="${d.id}" aria-pressed="${d.id === pick.diff}">${avatar(d.id, d.id === pick.diff ? 'happy' : 'normal')}<b>${d.name}</b><small>${d.bot}</small></button>`).join('')}</div>
        <p class="bot-text">${botText(g)}</p></div></div>
      <footer class="actions"><button class="btn red big" data-act="start">${icon('bolt')}${tr('DUELL STARTEN')}</button></footer></div>`;
  },
  online() {
    pick ??= { ...S.last };
    const g = choiceById(pick.game), { open, join } = lobby.mine, back = top(tr('Mit Freund spielen'));
    if (lobby.status === 'off' && !window.claude?.use) return `<div class="screen online">${back}<div class="body"><div class="empty">${avatar(S.avatar, 'sad')}<h2>${tr('Online wird noch eingerichtet')}</h2><p>${tr('Bis dahin kannst du gegen den Computer spielen.')}</p></div></div>
      <footer class="actions"><button class="btn red big" data-go="spielen">${tr('Gegen den Computer')}</button></footer></div>`;
    if (lobby.status === 'off') return `<div class="screen online">${back}<div class="body"><div class="empty">${avatar(S.avatar, 'sad')}<h2>${tr('Online geht hier gerade nicht')}</h2>
      <p>${tr('Öffne das Spiel über den Link auf claude.ai und melde dich dort an. Deinen Freund musst du vorher über „Teilen“ mit seiner E-Mail-Adresse einladen.')}</p></div></div>
      <footer class="actions"><button class="btn red big" data-go="spielen">${tr('Gegen den Computer')}</button></footer></div>`;
    if (lobby.codes && (open || join || lobby.seeking)) return `<div class="screen online">${back}<div class="body"><div class="empty wait"><div class="versus">${avatar(S.avatar, 'happy')}${symbol('bolt')}<span class="ask-mark">?</span></div>
      <h2 role="status">${open && lobby.status === 'on' ? tr('Warte auf deinen Freund …') : tr('Verbinde …')}</h2>${open ? `<p>${gameById(open.setup.gameId).name}, ${diffById(open.setup.difficulty).name}</p><div class="codebox"><small>${tr('Dein Code')}</small><strong>${lobby.code}</strong></div>
      <button class="btn yellow" data-act="invite">${tr('Link schicken')}</button><p class="hint">${tr('Dein Freund öffnet den Link oder gibt den Code unter „Mit Freund spielen“ ein. Lass diese Seite so lange offen.')}</p>` : ''}</div></div>
      <footer class="actions"><button class="btn big" data-act="unhost">${tr('Abbrechen')}</button></footer></div>`;
    if (open || join) return `<div class="screen online">${back}<div class="body"><div class="empty wait"><div class="versus">${avatar(S.avatar, 'happy')}${symbol('bolt')}<span class="ask-mark">?</span></div>
      <h2 role="status">${join ? tr('Verbinde …') : tr('Warte auf deinen Freund …')}</h2>${open ? `<p><b>${gameById(open.setup.gameId).name}, ${diffById(open.setup.difficulty).name}</b></p><p>${tr('Dein Freund öffnet das Spiel, tippt auf „Mit Freund spielen“ und dann bei deinem Namen auf „Beitreten“. Lass diese Seite so lange offen.')}</p>` : ''}</div></div>
      <footer class="actions"><button class="btn big" data-act="unhost">${tr('Abbrechen')}</button></footer></div>`;
    return `<div class="screen setup online">${back}<div class="body">
      <div class="col"><label class="row namerow" for="name"><b>${tr('Dein Name')}</b><input id="name" maxlength="14" autocomplete="off" value="${esc(S.name)}"></label>
        ${lobby.codes ? `<h2>${tr('Code vom Freund')}</h2><form class="codeform" id="codeform"><input id="code" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="${tr('z. B. K7PQ4')}" aria-label="${tr('Code vom Freund')}"><button class="btn red small">${tr('Beitreten')}</button></form><div id="offers">${offerList()}</div>`
        : `<h2>${tr('Offene Duelle')}</h2><div id="offers">${offerList()}</div><claude-share hidden class="row share"><b>${tr('Freund einladen')}</b></claude-share>`}</div>
      <div class="col"><h2>${tr('Neues Duell')}</h2>${chooser(g.id)}${secsRow(g)}
        <div class="tabs levels" role="group" aria-label="${tr('Stufe')}">${DIFFS.map(d => `<button data-diff="${d.id}" aria-pressed="${d.id === pick.diff}">${d.name}</button>`).join('')}</div></div></div>
      <footer class="actions"><button class="btn red big" data-act="host" ${lobby.status === 'on' || lobby.codes ? '' : 'disabled'}>${icon('bolt')}${lobby.status === 'on' || lobby.codes ? tr('DUELL ERSTELLEN') : tr('Verbinde …')}</button></footer></div>`;
  },
  minispiele() {
    return `<div class="screen">${top(tr('Minispiele'))}<div class="body games">${CHOICES.map((g, i) => {
      const w = S.perGame[g.id] ?? { games: 0, wins: 0 }, v = Math.max(0, ...DIFFS.map(d => S.best[`${g.id}:${d.id}`]?.score ?? 0));
      const stat = g.id === 'zufall' ? tr`Eines der ${GAMES.length} Spiele` : w.games ? v ? tr`${num(w.wins)} von ${num(w.games)} gewonnen, Rekord ${num(v)}` : tr`${num(w.wins)} von ${num(w.games)} gewonnen` : tr('Noch nicht gespielt');
      return `<button class="game tile rise" style="--g:${g.color};--i:${i}" data-play="${g.id}"><span class="game-art">${gameArt(g.id)}</span><span class="game-text"><b>${g.name}</b><span>${g.short ?? tr('Lass dich überraschen')}</span><small>${stat}</small></span></button>`; }).join('')}</div></div>`;
  },
  profil() {
    const l = level(), c = card(), stars = P.starsAt(l.level);
    const tabs = [['aussehen', tr('Aussehen')], ['pfad', tr('Belohnungen')], ['erfolge', tr('Erfolge')], ['zahlen', tr('Statistik')]];
    return `<div class="screen">${top(tr('Mein Profil'))}<div class="body profile">
      <section class="pcard ${c.cls}" style="${c.style}">${avatar(S.avatar, 'happy')}<div><label for="name">${tr('Name')}</label><input id="name" maxlength="14" autocomplete="off" value="${esc(S.name)}">
        <span class="ptitle">${nameOf('title', S.title)}${stars ? `<span class="stars">${icon('star')}${stars}</span>` : ''}</span><b>Level ${l.level}</b>${xpBar(l)}</div></section>
      <div class="tabs" role="tablist">${tabs.map(([id, n]) => `<button role="tab" data-tab="${id}" aria-selected="${id === tab}">${n}</button>`).join('')}</div>
      <div class="tabbody">${TABS[tab](l)}</div></div></div>`;
  },
  rangliste() {
    const me = { name: S.name, points: S.points, me: true }, rows = [...P.LEAGUE, me].sort((a, b) => b.points - a.points || (a.me ? -1 : 1));
    const rank = rows.indexOf(me), ahead = rows[rank - 1];
    const liga = `<p class="hint">${ahead ? tr`Du bist auf Platz ${rank + 1}. Noch ${num(ahead.points - S.points + 1)} Punkte bis Platz ${rank}.` : tr('Platz 1! Du hast alle überholt.')} ${tr('Die anderen Plätze belegen Computerfiguren mit festen Punkten.')}</p>
      <ol class="ranks">${rows.map((r, i) => `<li class="${r.me ? 'you' : ''}"><b class="place">${i + 1}</b><span class="rname">${esc(r.name)}${r.me ? ' ' + tr('(du)') : ''}</span><b>${num(r.points)}</b></li>`).join('')}</ol>`;
    const mine = S.top.length ? `<ol class="ranks">${S.top.map((r, i) => `<li><b class="place">${i + 1}</b><span class="rname">${gameById(r.game).name}<small>${diffName(r.diff)}, ${{ win: tr('gewonnen'), loss: tr('verloren'), draw: tr('unentschieden') }[r.out]}, ${new Date(r.at).toLocaleDateString(locale)}</small></span><b>${num(r.score)}</b></li>`).join('')}</ol>`
      : `<div class="empty"><p>${tr('Hier stehen bald deine 20 besten Duelle.')}</p><button class="btn red" data-go="spielen">${tr('Erstes Duell spielen')}</button></div>`;
    return `<div class="screen">${top(tr('Rangliste'))}<div class="body"><div class="tabs" role="tablist"><button role="tab" data-board="liga" aria-selected="${board === 'liga'}">${tr('Punkteliga')}</button><button role="tab" data-board="best" aria-selected="${board === 'best'}">${tr('Meine besten Duelle')}</button></div>${board === 'liga' ? liga : mine}</div></div>`;
  },
  einstellungen() {
    const s = S.settings, sw = (id, n, t) => `<label class="row" for="set-${id}"><span><b>${n}</b><small>${t}</small></span><input type="checkbox" role="switch" id="set-${id}" data-set="${id}" ${s[id] ? 'checked' : ''}></label>`;
    const sl = (id, n) => `<label class="row" for="set-${id}"><b>${n}</b><input type="range" id="set-${id}" data-set="${id}" min="0" max="1" step="0.05" value="${s[id]}"></label>`;
    return `<div class="screen">${top(tr('Einstellungen'))}<div class="body settings"><div class="row langrow" role="group" aria-label="${tr('Sprache')}"><b>${tr('Sprache')}</b><div class="tabs">${[['de', 'Deutsch'], ['en', 'English']].map(([id, n]) => `<button data-lang="${id}" lang="${id}" aria-pressed="${id === lang}">${n}</button>`).join('')}</div></div>${sl('music', tr('Musik'))}${sl('sound', tr('Soundeffekte'))}
      ${'vibrate' in navigator ? sw('vibrate', tr('Vibration'), tr('Kurzes Brummen bei Treffern und Fehlern')) : ''}
      ${sw('adaptive', tr('Gegner passt sich an'), tr('Nach Siegen wird er etwas stärker, nach Niederlagen etwas schwächer'))}
      <claude-share hidden class="row share"><b>${tr('Spiel teilen')}</b></claude-share>
      <button class="btn danger" data-act="reset">${tr('Spielstand löschen')}</button><button class="btn" data-act="credits">${tr('Bildnachweise')}</button><a class="btn" href="${page('impressum')}">${tr('Impressum')}</a><a class="btn" href="${page('datenschutz')}">${tr('Datenschutz und Cookies')}</a><a class="btn" href="${page('nutzung')}">${tr('Nutzungsregeln')}</a><p class="hint">Quick Duel 2.8. ${tr('Länder und Hauptstädte: Stand Dezember 2026, 193 UN-Mitglieder sowie Vatikanstadt und Palästina.')}</p></div></div>`;
  },
};
const TABS = {
  aussehen: l => Object.entries(P.KINDS).map(([kind, k]) => `<h2>${{ avatar: tr('Avatare'), design: tr('Farben'), pattern: tr('Muster§Mehrzahl'), title: tr('Titel§Mehrzahl') }[kind]}</h2><div class="items ${kind}">${k.list.map(([id, name]) => {
    const need = P.unlockLevel(kind, id), open = P.isOpen(S, kind, id), solo = P.soloReward(kind, id);
    return `<button class="item" data-kind="${kind}" data-id="${id}" aria-pressed="${S[kind] === id}" ${open ? '' : 'disabled'}>${kind === 'title' ? '' : rewardArt({ kind, id })}<span>${name}</span>${open ? '' : `<small>${icon('lock')}${solo ? tr`Solo: ${solo.game ? choiceById(solo.game).name : solo.need === 1 ? tr('1 geschafft') : tr`${solo.need} geschafft`}` : `Level ${need}`}</small>`}</button>`; }).join('')}</div>`).join(''),
  pfad: l => `<ol class="path">${P.TRACK.map(r => `<li class="${r.level <= l.level ? 'got' : ''}"><b class="place">${r.level}</b><span class="path-art">${rewardArt(r)}</span><span class="rname">${r.name}<small>${kindLabel(r)}</small></span>${icon(r.level <= l.level ? 'check' : 'lock')}</li>`).join('')}</ol>
    <p class="hint">${tr`Danach geht es endlos weiter: alle ${P.STAR_EVERY} Level gibt es einen Meisterstern für dein Profil.`}</p>`,
  erfolge: () => `<ul class="ach">${P.ACHIEVEMENTS.map(a => { const v = Math.min(a.goal, a.of(S)), got = !!S.ach[a.id];
    return `<li class="${got ? 'got' : ''}"><span class="${got ? 'prize' : 'medal'}">${got ? symbol('medal') : icon('lock')}</span><div><b>${a.name}</b><span>${a.text}</span>${got || a.goal === 1 ? '' : `<span class="bar"><i style="width:${100 * v / a.goal}%"></i></span><small>${tr`${num(v)} von ${num(a.goal)}`}</small>`}</div><b class="xp">${a.xp} XP</b></li>`; }).join('')}</ul>`,
  zahlen: () => {
    const rate = S.games ? Math.round(100 * S.wins / S.games) + ' %' : '–';
    const facts = [[tr('Duelle'), num(S.games)], [tr('Siege'), num(S.wins)], [tr('Siegquote'), rate], [tr('Beste Serie'), num(S.bestStreak)], [tr('Gelöste Aufgaben'), num(S.correct)], [tr('Fehlerfreie Siege'), num(S.flawless)], [tr('Tagesaufgaben'), num(S.dailyDone)], [tr('Tage in Folge'), num(S.dayStreak)]];
    return `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><h2>${tr('Rekorde')}</h2><table><thead><tr><th>${tr('Spiel')}</th>${DIFFS.map(d => `<th>${d.name}</th>`).join('')}</tr></thead><tbody>${GAMES.map(g => `<tr><td>${g.name}</td>${DIFFS.map(d => {
      const b = S.best[`${g.id}:${d.id}`]; return `<td>${b?.score ? num(b.score) : '–'}</td>`; }).join('')}</tr>`).join('')}</tbody></table>${soloStats()}`;
  },
};

function soloStats() {
  const all = CHOICES.map(g => [g, P.soloOf(S, g.id), S.solo.runs[g.id]?.at ?? 0]), sum = k => all.reduce((n, [, s]) => n + s[k], 0), right = sum('correct') + all.reduce((n, a) => n + a[2], 0);
  return `<h2>${tr('Solo')}</h2><dl class="facts">${[[tr('Herausforderungen geschafft'), `${P.soloDone(S)}/${CHOICES.length}`], [tr('Längste Serie'), num(Math.max(...all.map(([, s, at]) => Math.max(s.best, at))))], [tr('Richtig beantwortet'), num(right)], [tr('Solo-Belohnungen'), `${P.soloRewardCount(S)}/${P.SOLO_REWARDS.length}`]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <table class="solo-table"><thead><tr><th>${tr('Spiel')}</th><th>${tr('Beste Serie')}</th><th>${tr('Geschafft')}</th><th>${tr('Medaille')}</th></tr></thead><tbody>${all.map(([g, s, at]) => { const b = Math.max(s.best, at), m = P.medalOf(g.id, b); return `<tr><td>${g.name}</td><td>${b ? `${b}/${SOLO[g.id].count}` : '–'}</td><td>${s.done || '–'}</td><td>${m ? `<span title="${MEDALS[m - 1]}">${medal(m)}</span>` : '–'}</td></tr>`; }).join('')}</tbody></table>`;
}

/* ================= Solo ================= */
function startSolo(resume) {
  const game = pick?.game ?? lastSolo, old = S.solo.runs[game]; pick = { ...S.last, game }; lastSolo = game;
  if (old && !resume) settleSolo(game, old.at); // ein abgebrochener Versuch zählt mit seiner Serie
  const run = (resume && S.solo.runs[game]) || { seed: randomSeed(), avoid: [...(S.soloRecent[game] ?? [])], at: 0 }, c = card(); let result = null;
  music(false); duel?.destroy(); screen = 'duel'; closeModal();
  duel = new Solo({
    root: app, run: { ...run, game }, best: P.soloOf(S, game).best, player: { avatar: S.avatar, cardClass: c.cls, cardStyle: c.style },
    onProgress(at, over) { // nach jeder Aufgabe speichern, damit nichts verloren geht
      const seen = duel.tasks[over && at < duel.count ? at : at - 1]; if (seen?.id && seen.game === game) S.soloRecent[game] = [...(S.soloRecent[game] ?? []).filter(id => id !== seen.id), seen.id].slice(-60);
      if (over) result = settleSolo(game, at); else { S.solo.runs[game] = { ...run, at }; commit(); }
    },
    onFinish: r => { duel = null; showSolo(r, result); }, onRestart: () => { duel = null; startSolo(false); }, onQuit: () => { duel = null; go('solo'); },
  });
  const solo = duel; scene('duel', choiceById(game).color); wipe(app, () => solo.run());
}
function settleSolo(game, streak) { const p = P.applySolo(S, { game, streak }); S = p.state; save(S); return p; }
function showSolo(r, p) {
  const g = choiceById(r.game), n = SOLO[g.id].count, from = P.levelInfo(S.xp - p.gains.reduce((a, x) => a + x.xp, 0)), xp = p.gains.reduce((a, x) => a + x.xp, 0), best = P.soloOf(S, g.id).best, miss = r.missed, l = level();
  const note = miss && (miss.game === 'memory' ? null : miss.game === 'unterschied' ? null : recap(miss.game, miss));
  const unlock = u => `<div class="unlock"><span class="path-art">${rewardArt(u)}</span><span class="rname">${u.name}<small>${tr`${kindLabel(u)} freigeschaltet`}</small></span>${u.kind === 'star' ? '' : `<button class="btn small" data-wear="${u.kind}:${u.id}">${tr('Anlegen')}</button>`}</div>`;
  screen = 'result'; scene(p.won ? 'win' : 'loss');
  swap(app, `<div class="screen result solo-result ${p.won ? 'win' : 'loss'}"><div class="body">
    <div class="col"><h1>${p.won ? tr('Geschafft!') : r.streak ? tr('Serie vorbei') : tr('Knapp daneben')}</h1>
      <div class="solo-hero">${p.won ? symbol('trophy') : ''}${avatar(S.avatar, p.won ? 'cheer' : 'lost')}<strong><span data-count="${r.streak}">0</span><small>/${n}</small></strong><p>${p.won ? tr`Glückwunsch, ${esc(S.name)}! Alle ${n} am Stück richtig.` : tr('Die Herausforderung beginnt wieder bei 1.')}</p></div>
      <p class="record ${p.record ? 'new' : ''}">${symbol('trophy')}<span>${p.record ? tr('Neuer Rekord!') : tr('Dein Rekord')}<small>${g.name}, ${tr('Solo')}</small></span><b>${best}/${n}</b></p>
      ${note ? `<section class="gain missed"><h2>${tr('Zum Merken')}</h2><ul><li>${note.img ? `<img src="${note.img}" alt="">` : gameArt(miss.game)}<span>${note.lines ? note.lines.map(([a, v, ok]) => (ok ? `<b>${a}: ${v}</b>` : `${a}: ${v}`)).join('<br>') : `${note.title ? `${note.title} ` : ''}<b>${note.answer}</b>`}</span></li></ul></section>` : ''}</div>
    <div class="col">
      ${p.medal || p.rewards.length ? `<section class="levelup">${p.medal ? `<h2>${tr`Medaille: ${MEDALS[p.medal - 1]}`}</h2><p class="medal-row">${[1, 2, 3].map(k => medal(k, P.medalOf(g.id, best) >= k)).join('')}</p>` : ''}${p.rewards.map(unlock).join('')}</section>` : ''}
      <section class="gain"><div class="gain-head"><b>Level ${l.level}</b><b>+${num(xp)} XP</b></div><span class="bar"><i id="xpbar" style="width:${p.after > p.before ? 0 : 100 * from.into / from.need}%"></i></span>
        <ul>${p.gains.map(x => `<li><span>${x.label}</span><b>+${x.xp}</b></li>`).join('')}</ul></section>
      ${p.after > p.before ? `<section class="levelup"><h2>${tr`Level ${p.after} erreicht!`}</h2>${p.unlocked.map(unlock).join('')}</section>` : ''}
    </div></div>
    <footer class="actions"><button class="btn red big" data-act="soloNew">${icon('play')}${p.won ? tr('NOCH EINMAL') : tr('NEUER VERSUCH')}</button><div class="pairbtn"><button class="btn" data-go="solo">${tr('Andere Aufgabe')}</button><button class="btn" data-go="">${tr('Hauptmenü')}</button></div></footer></div>`, 1);
  app.querySelectorAll('[data-count]').forEach(e => countUp(e, +e.dataset.count)); play(p.won ? 'win' : 'lose');
  if (p.won) { const here = app.firstElementChild; [0, 900, 2000, 3300].forEach((t, k) => setTimeout(() => { if (!here.isConnected) return; confetti(app, 170); burstAt(here.querySelector('.solo-hero .avatar'), 30, 130); if (k) play('level'); }, t)); }
  else if (p.record || p.medal) setTimeout(() => { const e = app.querySelector('.solo-result .record'); if (e) burstAt(e, 20, 90); }, 500);
  setTimeout(() => { const bar = document.getElementById('xpbar'); if (bar) bar.style.width = `${100 * l.into / l.need}%`; if (p.after > p.before) play('level'); }, 700);
}

/* ================= Ergebnis ================= */
function showResult(r) {
  const p = P.applyMatch(S, r), g = gameById(r.gameId), d = diffById(r.difficulty), quiz = g.mode === 'quiz', spot = g.mode === 'spot', from = P.levelInfo(S.xp);
  const rival = r.rival ?? { name: d.bot, avatar: d.id };
  S = p.state; save(S); screen = 'result';
  const won = r.outcome === 'win', lost = r.outcome === 'loss', c = card(), l = level(), xp = p.gains.reduce((n, x) => n + x.xp, 0);
  const best = S.best[`${g.id}:${d.id}`], rec = tr`${num(best.score)} Punkte`;
  const tag = w => r.outcome === 'draw' ? tr('Unentschieden') : w ? tr('Gewinner') : tr('Verlierer');
  const foe = cls => (cls === 'opp' && !r.rival ? ` data-foe="${d.id}"` : '');
  const side = (cls, id, name, s, w) => `<div class="duelist ${cls} ${w ? 'winner' : ''}"${foe(cls)} ${cls.startsWith('me') ? `style="${c.style}"` : ''}><span class="tag">${tag(w)}</span>${avatar(id, w ? 'cheer' : r.outcome === 'draw' ? 'normal' : 'lost')}<b>${esc(name)}</b><strong data-count="${s.points}">0</strong><small>${tr('Punkte')}</small></div>`;
  const row = (n, a, b) => `<tr><td>${a}</td><th scope="row">${n}</th><td>${b}</td></tr>`;
  scene(r.outcome); swap(app, `<div class="screen result ${r.outcome}"><div class="body">
    <div class="col"><h1>${won ? tr('Gewonnen!') : lost ? tr('Verloren') : tr('Unentschieden')}</h1>
      <div class="podium">${side('me ' + c.cls, S.avatar, S.name, r.me, won)}${side('opp', rival.avatar, rival.name, r.opp, lost)}</div>
      <table class="compare"><tbody>${row('Ø ' + g.unit, fmtMs(r.me.avgMs), fmtMs(r.opp.avgMs))}${row(quiz ? tr('Schnellste Antwort') : spot ? tr('Schnellstes Bild') : tr('Schnellstes Feld'), fmtMs(r.me.bestMs), fmtMs(r.opp.bestMs))}${row(quiz ? tr('Richtig') : spot ? tr('Gefunden') : tr('Richtige Folgen'), r.me.correct, r.opp.correct)}${row(quiz ? tr('Falsch') : spot ? tr('Fehltipps') : tr('Fehler'), r.me.wrong, r.opp.wrong)}</tbody></table>
      <p class="record ${p.record ? 'new' : ''}">${symbol('trophy')}<span>${p.record ? (p.oldBest == null ? tr('Erster Rekord') : tr('Neuer Rekord!')) : tr('Dein Rekord')}<small>${g.name}, ${d.name}</small></span><b>${rec}</b></p></div>
    <div class="col">
      <section class="gain"><div class="gain-head"><b>Level <span id="lv">${from.level}</span></b><b>+${num(xp)} XP</b></div><span class="bar"><i id="xpbar" style="width:${100 * from.into / from.need}%"></i></span>
        <ul>${p.gains.map(x => `<li><span>${x.label}</span><b>+${x.xp}</b></li>`).join('')}</ul></section>
      ${p.after > p.before ? `<section class="levelup"><h2>${tr`Level ${p.after} erreicht!`}</h2>${p.unlocked.map(u => `<div class="unlock"><span class="path-art">${rewardArt(u)}</span><span class="rname">${u.name}<small>${tr`${kindLabel(u)} freigeschaltet`}</small></span>${u.kind === 'star' ? '' : `<button class="btn small" data-wear="${u.kind}:${u.id}">${tr('Anlegen')}</button>`}</div>`).join('')}</section>` : ''}
      ${quiz && r.missed.length ? `<section class="gain missed"><h2>${tr('Zum Merken')}</h2><ul>${r.missed.map(t => recap(g.id, t)).map(m => `<li>${m.img ? `<img src="${m.img}" alt="">` : gameArt(g.id)}<span>${m.lines ? m.lines.map(([n, v, ok]) => (ok ? `<b>${n}: ${v}</b>` : `${n}: ${v}`)).join('<br>') : `${m.title ? `${m.title} ` : ''}<b>${m.answer}</b>`}</span></li>`).join('')}</ul></section>` : ''}
    </div></div>
    <footer class="actions"><button class="btn red big" data-act="${r.online ? 'rematch' : 'again'}">${icon('bolt')}${!r.online && S.last.game === 'zufall' ? tr('NÄCHSTER ZUFALL') : tr('REVANCHE')}</button><div class="pairbtn"><button class="btn" data-go="${r.online ? 'online' : 'spielen'}">${tr('Anderes Duell')}</button><button class="btn" data-go="">${tr('Hauptmenü')}</button></div></footer></div>`, 1);
  app.querySelectorAll('[data-count]').forEach(e => countUp(e, +e.dataset.count));
  play(won ? 'win' : lost ? 'lose' : 'draw'); if (won) { confetti(app); setTimeout(() => { const w = app.querySelector('.winner .avatar'); if (w) burstAt(w, 26, 120); }, 420); }
  setTimeout(() => {
    const bar = document.getElementById('xpbar'); if (!bar) return;
    if (p.after > p.before) { bar.style.width = '100%'; setTimeout(() => { if (!bar.isConnected) return; play('level'); document.getElementById('lv').textContent = p.after; bar.style.transition = 'none'; bar.style.width = 0; void bar.offsetWidth; bar.style.transition = ''; bar.style.width = `${100 * l.into / l.need}%`; }, 750); }
    else bar.style.width = `${100 * l.into / l.need}%`;
  }, 700);
}

/* ================= Navigation & Eingaben ================= */
/** Einladungslink …#duell-K7PQ4: direkt beitreten */
setTimeout(() => preloadFigures(...DIFFS.map(d => d.id)), 1200); // Gegner stehen in der Auswahl sofort bereit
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
  const same = screen === name, side = app.querySelector('.choose')?.scrollLeft ?? 0;
  swap(app, SCREENS[name](), same || !screen ? 0 : name === 'home' || (name === 'modus' && ['spielen', 'solo'].includes(screen)) ? -1 : screen === 'home' || ['spielen', 'solo', 'modus'].includes(name) ? 1 : -1);
  if (keep && same) { const b = app.querySelector('.body'), c = app.querySelector('.choose'); if (b) b.scrollTop = old; if (c) c.scrollLeft = side; }
  else showPicked();
  screen = name; tint(name); music(true);
}
// Im Auswahl-Bildschirm färbt das gewählte Spiel die ganze Welt
const tint = name => scene(name, ['spielen', 'online', 'solo'].includes(name) && pick ? choiceById(pick.game).color : null);
function showPicked(smooth) { const c = app.querySelector('.choose'), b = c?.querySelector('[aria-pressed=true]'); if (b) c.scrollTo({ left: b.offsetLeft - c.offsetLeft - (c.clientWidth - b.offsetWidth) / 2, behavior: smooth && !calm() ? 'smooth' : 'instant' }); }
/** Auswahl ändern, ohne neu zu zeichnen: so laufen die Animationen der Figuren und Kacheln weiter */
function choose(key, value, button) {
  const g0 = choiceById(pick.game); pick[key] = value; const g = choiceById(pick.game), fresh = (el, html) => { if (!el) return; el.innerHTML = html; el.classList.remove('fresh'); void el.offsetWidth; el.classList.add('fresh'); };
  const list = button.parentElement.children; for (const b of list) b.setAttribute('aria-pressed', b === button);
  if (key === 'game') {
    button.classList.remove('pop'); void button.offsetWidth; button.classList.add('pop'); setTimeout(() => button.classList.remove('pop'), 1450); showPicked(true); tint(screen); fresh(app.querySelector('.rule'), ruleText(g)); fresh(document.getElementById('solo-info'), soloCard(g)); const f = document.getElementById('solo-foot'); if (f) f.innerHTML = soloFoot(g);
    if (screen !== 'solo' && !secsRow(g) !== !secsRow(g0)) { app.querySelector('.secs')?.remove(); app.querySelector('.choose').insertAdjacentHTML('afterend', secsRow(g)); }
    act(app.querySelector('.bot[aria-pressed=true] .fig'), 'greet');
  } else for (const b of list) { const f = b.querySelector('.fig'); if (f) { setMood(f, b === button ? 'happy' : 'normal'); if (b === button) act(f, 'pick'); } }
  const t = app.querySelector('.bot-text'); if (t) fresh(t, botText(g)); burstAt(button, key === 'game' ? 14 : 20);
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
    player: { name: S.name, avatar: S.avatar, cardClass: c.cls, cardStyle: c.style }, foe: pick.diff,
    onFinish: r => { duel = null; showResult(r); }, onRestart: () => { duel = null; startDuel(); }, onQuit: () => { duel = null; go('spielen'); },
  });
  if (duel.game.mode !== 'memory') { P.remember(S, game, duel.tasks.map(t => t.id)); commit(); }
  scene('duel', duel.game.color); wipe(app, () => duel.run());
}
/* ================= Online ================= */
const friendNote = () => { const o = lobby.offers()[0]; return o ? tr`${esc(o.name)} wartet auf dich!` : tr('Online, jeder am eigenen Gerät'); };
function offerList() {
  const list = lobby.offers(), here = lobby.others().length;
  if (list.length) return list.map(o => `<div class="offer">${avatar(o.avatar, 'happy')}<span class="rname">${esc(o.name)}<small>${gameById(o.setup.gameId).name}, ${diffById(o.setup.difficulty).name}</small></span><button class="btn red small" data-join="${o.id}">${tr('Beitreten')}</button></div>`).join('');
  if (lobby.codes) return '';
  return `<p class="hint">${lobby.status !== 'on' ? tr('Verbinde …') : here ? (here === 1 ? tr('1 Mitspieler ist gerade online. Noch hat niemand ein Duell erstellt.') : tr`${here} Mitspieler sind gerade online. Noch hat niemand ein Duell erstellt.`) : tr('Gerade ist niemand online. Erstelle ein Duell und sag deinem Freund Bescheid.')}</p>`;
}
let shown = '';
const lobby = new Lobby({
  // Nur bei echten Änderungen neu zeichnen, sonst stört es beim Tippen und Schieben
  onChange() {
    if (screen === 'home') { const e = document.getElementById('friend-note'); if (e) e.innerHTML = friendNote(); }
    if (screen === 'result' && lastMatch) { const b = app.querySelector('[data-act=rematch]'); if (b && rematchOffer()) b.lastChild.textContent = tr('REVANCHE ANNEHMEN'); }
    if (screen !== 'online') return;
    const now = [lobby.status, lobby.mine.open?.id, lobby.mine.join?.id, lobby.seeking].join();
    if (now !== shown) { shown = now; return render(true); }
    const box = document.getElementById('offers'), html = box && offerList(); if (box && box.dataset.h !== html) { box.innerHTML = html; box.dataset.h = html; }
  },
  onMatch: startFriendDuel,
  onNote(text) { modal(`<h2>${text}</h2><button class="btn yellow" data-act="close">${tr('Alles klar')}</button>`); },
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
      modal(`<h2>${why === 'left' ? tr`${esc(foe.name)} hat aufgegeben` : why === 'gone' ? tr`${esc(foe.name)} ist nicht mehr erreichbar` : tr('Deine Verbindung ist weg')}</h2><p>${tr('Das Duell wird nicht gewertet.')}</p><button class="btn yellow" data-act="close">${tr('Alles klar')}</button>`);
    } }),
    player: { name: S.name, avatar: S.avatar, cardClass: c.cls, cardStyle: c.style },
    onFinish: r => { duel = null; showResult({ ...r, online: true, rival: foe }); lobby.onChange(); }, onQuit: () => { duel = null; go('online'); },
  });
  if (duel.game.mode !== 'memory') { P.remember(S, match.setup.gameId, duel.tasks.map(t => t.id)); commit(); }
  scene('duel', duel.game.color); wipe(app, () => duel.run());
}
function modal(html) {
  const m = document.getElementById('modal'); m.innerHTML = `<div class="veil"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`;
  m.querySelector('button')?.focus({ preventScroll: true });
}
const closeModal = () => { document.getElementById('modal').innerHTML = ''; };
// Aus „CC BY-SA 4.0“ wird der Link zum Lizenztext
const licenseUrl = lic => { const m = /^CC (BY(?:-SA)?) ([\d.]+)(?: (\w+))?$/.exec(lic); return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/${m[3] ? m[3] + '/' : ''}` : /^CC0/.test(lic) ? 'https://creativecommons.org/publicdomain/zero/1.0/' : ''; };
const ACTS = {
  start: startDuel, soloNew: () => startSolo(false), soloResume: () => startSolo(true), again: () => { pick = { ...S.last }; startDuel(); }, close: closeModal,
  daily() {
    modal(`<h2>${tr('Tagesaufgaben')}</h2><ul class="daily">${P.dailyStatus(S).map(t => `<li class="${t.done ? 'got' : ''}"><div><b>${t.text}</b><span class="bar"><i style="width:${100 * t.value / t.goal}%"></i></span><small>${tr`${num(t.value)} von ${num(t.goal)}`}</small></div><b class="xp">${t.done ? icon('check') : `${t.xp} XP`}</b></li>`).join('')}</ul><p class="hint">${tr('Morgen gibt es drei neue Aufgaben.')}</p><button class="btn yellow" data-act="close">${tr('Alles klar')}</button>`);
  },
  host() { S.last = { game: pick.game, diff: pick.diff }; commit(); lobby.host(newSetup(chooseGame(pick.game), pick.diff, S.settings.seconds)); },
  unhost: () => { lobby.leave(); lobby.onChange(); },
  async invite() {
    const url = `${ONLINE.site || location.origin + location.pathname}#duell-${lobby.code}`, text = tr`Spiel gegen mich in Quick Duel! Code: ${lobby.code}`;
    if (navigator.share) { try { await navigator.share({ title: 'Quick Duel', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(`${text} ${url}`); modal(`<h2>${tr('Link kopiert')}</h2><p>${tr('Schick ihn deinem Freund, zum Beispiel per WhatsApp.')}</p><button class="btn yellow" data-act="close">${tr('Alles klar')}</button>`); }
    catch { modal(`<h2>${tr('Schick deinem Freund diesen Link')}</h2><p class="copyme">${esc(url)}</p><button class="btn yellow" data-act="close">${tr('Alles klar')}</button>`); }
  },
  // Wer zuerst tippt, eröffnet die Revanche; der andere tritt ihr bei
  rematch() {
    const o = rematchOffer(), { gameId, difficulty, seconds } = lastMatch.setup;
    if (o) lobby.join(o); else lobby.host(newSetup(S.last.game === 'zufall' ? chooseGame('zufall') : gameId, difficulty, seconds), lastMatch.id);
    if (!duel) go('online');
  },
  async credits() {
    const [{ CREDITS }, { ANIMALS }, { CAR_CREDITS }, { CARS }, { BRAND_CREDITS }, { PRODUCTS }, { PLAYER_CREDITS }, { PLAYERS }] = await Promise.all(['credits', 'animals', 'credits-cars', 'cars', 'credits-brands', 'brands', 'credits-players', 'players'].map(n => import(`./data/${n}.js`)));
    modal(`<h2>${tr('Bildnachweise')}</h2><p>${tr('Die Tierfotos stammen von Flickr (über Open Images) und iNaturalist. Alle wurden verkleinert, viele zugeschnitten. Lizenzen:')} <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noopener">CC BY 2.0</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">CC0</a>. ${tr('Die Flaggen sind gemeinfrei (Wikimedia Commons).')}</p>${gameById('vereine') ? `<p>${tr('Vereinslogos: Sammlung')} <a href="https://github.com/JoseArroyave/football-logos" target="_blank" rel="noopener">football-logos</a>. ${tr('Namen, Kürzel und Jahreszahlen wurden für das Quiz entfernt. Alle Logos sind Marken der jeweiligen Vereine. Quick Duel gehört zu keinem Verein und wird von keinem unterstützt.')}</p>` : ''}<p>${tr('„Mehr oder Weniger“: Einwohnerzahlen 2025 von der Weltbank (World Development Indicators, CC BY 4.0), Flächen aus dem CIA World Factbook (gemeinfrei).')}</p><p>${tr('Fußball-Quiz: Stand Dezember 2026. Vereins- und Spielernamen dienen nur als Quizinhalt, Quick Duel gehört zu keinem Verein oder Verband.')}</p><p>${tr('Schrift: Urbanist (SIL Open Font License).')}</p>
      <button class="btn yellow" data-act="close">${tr('Schließen')}</button><details><summary>${tr('Tierfotos')}</summary><ul class="credits">${ANIMALS.map(a => { const [who, lic, url] = CREDITS[a.id]; return `<li><a href="${esc(url)}" target="_blank" rel="noopener">${tr(a.name)}</a>: ${esc(who)}, ${lic}</li>`; }).join('')}</ul></details><details><summary>${tr('Autofotos')}</summary><p>${tr('Alle Autofotos stammen von Flickr (über Open Images) und stehen unter CC BY 2.0. Sie wurden zugeschnitten und verkleinert, Kennzeichen und Gesichter teils unkenntlich gemacht. Marken- und Modellnamen dienen nur als Quizinhalt, Quick Duel gehört zu keinem Hersteller.')}</p><ul class="credits">${CARS.map(a => { const [who, url] = CAR_CREDITS[a.id]; return `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(a.brand)} ${esc(a.model)}</a>: ${esc(who)}</li>`; }).join('')}</ul></details><details><summary>${tr('Produktfotos')}</summary><p>${tr('Die Produktfotos stammen von Flickr (über Open Images) und Wikimedia Commons und stehen unter CC BY 2.0, wenn nichts anderes dabeisteht. Sie wurden zugeschnitten und verkleinert, Markennamen teils unkenntlich gemacht. Markennamen dienen nur als Quizinhalt, Quick Duel gehört zu keinem Hersteller.')}</p><ul class="credits">${PRODUCTS.filter(a => BRAND_CREDITS[a.id]).map(a => { const [who, url, lic] = BRAND_CREDITS[a.id]; return `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(a.brand)}</a>: ${esc(who)}${lic ? ', ' + esc(lic) : ''}</li>`; }).join('')}</ul></details><details><summary>${tr('Spielerfotos')}</summary><p>${tr('Die Spielerfotos stammen von Wikimedia Commons und Flickr (über Open Images und YFCC100M). Sie wurden auf das Gesicht zugeschnitten und verkleinert und stehen weiter unter der genannten Lizenz. Namen und Vereine: Wikidata, Stand Januar 2027. Quick Duel gehört zu keinem Spieler, Verein oder Verband.')}</p><ul class="credits">${PLAYERS.map(a => { const [who, url, lic] = PLAYER_CREDITS[a.id], to = licenseUrl(lic); return `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(a.name)}</a>: ${esc(who)}, ${to ? `<a href="${to}" target="_blank" rel="noopener">${esc(lic)}</a>` : tr(lic)}</li>`; }).join('')}</ul></details>`);
  },
  reset() { modal(`<h2>${tr('Alles löschen?')}</h2><p>${tr('Level, Rekorde und Belohnungen sind dann endgültig weg.')}</p><button class="btn yellow" data-act="close">${tr('Behalten')}</button><button class="btn danger" data-act="reset2">${tr('Endgültig löschen')}</button>`); },
  reset2() { const settings = S.settings; S = { ...P.newState(Date.now()), settings }; pick = null; commit(); closeModal(); go(''); },
};
document.addEventListener('click', e => {
  if (e.target.classList.contains('veil')) return closeModal();
  const b = e.target.closest('button'); if (!b || b.closest('.duel')) return;
  const d = b.dataset;
  if (d.go !== undefined) { play(d.back === undefined ? 'tap' : 'back'); if (!['modus', 'solo', 'online'].includes(screen) && ['modus', 'spielen', 'solo'].includes(d.go) && d.back === undefined && !(d.go === 'solo' && screen === 'result')) pick = null; go(d.go); }
  else if (d.act) { play('tap'); ACTS[d.act](); }
  else if (d.join) { play('tap'); const o = lobby.offers().find(x => x.id === d.join); if (o) lobby.join(o); }
  else if (d.pick) { play('good', 1); choose('game', d.pick, b); }
  else if (d.diff) { play('good', 2); choose('diff', d.diff, b); }
  else if (d.play) { play('tap'); pick = { ...S.last, game: d.play }; go('modus'); }
  else if (d.lang) { play('tap'); if (d.lang !== lang) setLang(d.lang); }
  else if (d.tab) { play('tap'); tab = d.tab; render(true); }
  else if (d.board) { play('tap'); board = d.board; render(true); }
  else if (d.kind) { play('tap'); S[d.kind] = d.id; commit(); lobby.profile(S); render(true); }
  else if (d.wear) { play('good', 3); const [k, id] = d.wear.split(':'); S[k] = id; commit(); b.textContent = tr('Angelegt'); b.disabled = true; }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'name') { S.name = t.value.trim().slice(0, 14) || tr('Spieler'); commit(); lobby.profile(S); }
  if (t.dataset.set) { S.settings[t.dataset.set] = t.type === 'checkbox' ? t.checked : +t.value; if (t.dataset.set === 'seconds') t.nextElementSibling.textContent = `${t.value} s`; setAudio(S.settings); commit(); }
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'codeform') { play('tap'); document.activeElement?.blur(); lobby.seek(document.getElementById('code').value); } });
document.addEventListener('change', e => { if (e.target.dataset.set === 'sound') play('good', 2); if (e.target.id === 'name') e.target.value = S.name; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (duel) duel.pause(); else closeModal(); } if (e.key === 'Enter' && e.target.id === 'name') e.target.blur(); });
document.addEventListener('contextmenu', e => { if (!e.target.closest('input, .copyme, .codebox')) e.preventDefault(); });
document.addEventListener('touchstart', () => {}, { passive: true }); // aktiviert :active auf iOS

setAudio(S.settings);
render();
startFigures(calm());
try { sessionStorage.removeItem('boot'); } catch { /* egal */ }
lobby.connect(S).then(() => lobby.codes && invited());
connectCloud(() => S, next => { S = next; setAudio(S.settings); lobby.profile(S); if (['home', 'minispiele', 'rangliste'].includes(screen)) render(true); });
