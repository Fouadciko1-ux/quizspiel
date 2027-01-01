// Zwei Geräte gegeneinander. Der Treffpunkt der Seite ist über BroadcastChannel nachgebaut (nur Anwesenheit, 90 ms Verzögerung).
// Teil wählen: PART=duell|memory|bilder|neu|revanche|abbruch|sonder|versionen|sprachen (beide nur mit NET=1)   Aufruf: node tests/online.cjs bilderordner
const fs = require('node:fs');
const { chromium, devices } = require('playwright'), assert = require('assert');
const DIR = process.argv[2] ?? '.', PART = process.env.PART ?? 'duell';
function fakeRoom() {
  const me = 'p' + Math.random().toString(36).slice(2, 10), ch = new BroadcastChannel('room'), all = new Map(), subs = new Set(), conn = new Set();
  let mine = {}, dead = false, snap = [];
  const same = { by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false };
  const build = () => { snap = [{ ...same, peer: me, isMe: true, sameTab: true, presence: mine }, ...[...all].map(([peer, v]) => ({ ...same, peer, guest: true, presence: v.p }))]; subs.forEach(f => f({ peers: snap })); };
  const send = () => { const m = JSON.stringify(mine); if (m.length > 4096) window.__tooBig = m.length; window.__max = Math.max(window.__max ?? 0, m.length); setTimeout(() => dead || ch.postMessage({ peer: me, p: JSON.parse(m) }), 90); };
  ch.onmessage = e => { if (dead) return; if (e.data.bye) all.delete(e.data.peer); else { const fresh = !all.has(e.data.peer); all.set(e.data.peer, { p: Object.freeze(e.data.p) }); if (fresh) send(); } build(); };
  window.__die = () => { dead = true; ch.postMessage({ peer: me, bye: true }); all.clear(); conn.forEach(f => f(false)); build(); };
  window.__raw = p => { mine = { ...mine, ...p }; send(); };
  window.claude = { use: async n => n !== 'room' ? null : {
    presence: async p => { mine = { ...mine, ...p }; for (const k in mine) if (mine[k] === null) delete mine[k]; queueMicrotask(build); send(); },
    peers: () => snap, connected: () => !dead, onPeers: f => { subs.add(f); queueMicrotask(build); return () => subs.delete(f); },
    onConnection: f => { conn.add(f); queueMicrotask(() => f(!dead)); return () => conn.delete(f); } } };
  build();
}
// NET=1: statt des claude.ai-Treffpunkts die Webseiten-Fassung mit Code, gegen einen nachgebauten Supabase-Realtime-Server.
// LIVE=1: wie NET, aber gegen den echten Online-Dienst aus js/config.js.
const LIVE = !!process.env.LIVE, NET = LIVE || !!process.env.NET, joined = new Map(), dead = new Set(), sizes = [];
function realtime(ws, page) {
  if (dead.has(page)) return ws.close({ code: 3000 });
  (page.__ws ??= []).push(ws); ws.onClose(() => joined.delete(ws)); joined.set(ws, new Set());
  ws.onMessage(raw => {
    if (dead.has(page)) return;
    let ref, join, topic, event, payload;
    if (typeof raw === 'string') [join, ref, topic, event, payload] = JSON.parse(raw);
    else { const [kind, j, r, t, e, m] = raw, at = [j, r, t, e, m].reduce((l, n) => [...l, l.at(-1) + n], [7]); assert.equal(kind, 3); const cut = i => raw.subarray(at[i], at[i + 1]).toString(); topic = cut(2); event = 'broadcast'; sizes.push(raw.length); payload = { type: 'broadcast', event: cut(3), payload: JSON.parse(raw.subarray(at[5]).toString()) }; }
    const reply = () => ws.send(JSON.stringify([join, ref, topic, 'phx_reply', { status: 'ok', response: {} }]));
    if (event === 'phx_join') { assert.match(topic, /^realtime:duell-[A-Z2-9]{5}$/); joined.get(ws).add(topic); reply(); }
    else if (event === 'phx_leave') { joined.get(ws)?.delete(topic); reply(); }
    else if (event === 'heartbeat') reply();
    else if (event === 'broadcast') setTimeout(() => { for (const [o, topics] of joined) if (o !== ws && topics.has(topic)) o.send(JSON.stringify([null, null, topic, 'broadcast', payload])); }, 90);
  });
}
(async () => {
  const b = await chromium.launch(LIVE && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost' } } : {}), ctx = await b.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined, deviceScaleFactor: 1, locale: 'de-DE' });
  const errors = [];
  const config = (online, hidden = '') => fs.readFileSync(__dirname + '/../js/config.js', 'utf8').replace(/ONLINE = \{.*\};/, () => `ONLINE = ${online};`).replace('HIDDEN = []', `HIDDEN = [${hidden}]`);
  const open = async (name, room = true, hidden = '', where = ctx) => {
    const p = await where.newPage(); p.on('pageerror', e => errors.push(name + ': ' + e)); p.on('console', m => m.type() === 'error' && errors.push(name + ': ' + m.text()));
    if (!room) await p.route('**/js/config.js', r => r.fulfill({ contentType: 'text/javascript', body: config("{ url: '', key: '', site: '' }") }));
    if (room && LIVE) p.on('websocket', ws => ws.on('socketerror', e => console.log(name, 'socket:', e)));
    else if (room && NET) { await p.route('**/js/config.js', r => r.fulfill({ contentType: 'text/javascript', body: config("{ url: 'https://test.supabase.co', key: 'k', site: '' }", hidden) })); await p.routeWebSocket(/test\.supabase\.co/, ws => realtime(ws, p)); }
    else if (room) await p.addInitScript(fakeRoom);
    await p.goto('http://localhost:8080/#online'); await p.waitForSelector('.online'); if (room) await p.fill('#name', name); return p;
  };
  const shot = (p, n) => p.screenshot({ path: `${DIR}/online-${NET ? 'net-' : ''}${n}.png` });
  const text = (p, s) => p.locator(s).innerText();
  const host = async (p, game, diff = 'medium') => { await p.tap(`[data-pick=${game}]`); await p.tap(`[data-diff=${diff}]`); await p.tap('[data-act=host]'); await p.waitForSelector('.wait'); };
  const code = async p => { await p.waitForSelector('.codebox'); return (await text(p, '.codebox strong')).trim(); };
  const enter = async (p, c) => { await p.fill('#code', c.toLowerCase()); await p.tap('#codeform button'); };
  const cut = p => { if (!NET) return p.evaluate(() => window.__die()); dead.add(p); p.__ws.forEach(w => w.close({ code: 3000 })); };
  const pair = async (A, B, game, diff) => { await host(A, game, diff); if (NET) await enter(B, await code(A)); else { await B.waitForSelector('[data-join]'); await B.tap('[data-join]'); } await Promise.all([A, B].map(p => p.waitForSelector('.duel'))); };
  // Beantwortet Quizfragen: right(i) entscheidet, ob richtig
  const answers = async (p, right, ms, n = 10) => { const seen = []; for (let i = 0; i < n; i++) {
    await p.waitForFunction(i => document.querySelector('#mid-text')?.textContent.startsWith(i + 1 + '/') && document.querySelectorAll('.answers:not(.solved) .answer').length >= 2, i, { timeout: 40000 });
    seen.push((await p.locator('.answer span').allInnerTexts()).join('|')); await p.waitForTimeout(ms); await p.locator(`.answer[data-ok="${+right(i)}"]`).first().tap(); } return seen; };
  const memory = (p, failAt) => p.evaluate(failAt => new Promise(done => { let seq = [], last = null, mode = '', round = 0; const tap = e => { for (const t of ['pointerdown', 'pointerup', 'click']) e.dispatchEvent(new PointerEvent(t, { bubbles: true, isPrimary: true, button: 0 })); };
    const t = setInterval(() => { const pads = document.querySelector('#app .pads'); if (!pads) { if (round) { clearInterval(t); done(); } return; }
      if (pads.dataset.mode === 'watch') { if (!/Merke/.test(document.querySelector('#mem-text').textContent)) return; if (mode === 'play') seq = []; mode = 'watch'; const l = pads.querySelector('.lit')?.dataset.pad ?? null; if (l !== last && l !== null) seq.push(l); last = l; }
      else if (mode === 'watch') { mode = 'play'; const s = round++ === failAt ? [seq[0], (+seq[1] + 1) % 4 === +seq[1] ? 0 : (+seq[1] + 1) % 4] : seq; last = null; s.forEach((k, i) => setTimeout(() => tap(pads.querySelector(`[data-pad="${k}"]`)), 250 + i * 260)); } }, 15); }), failAt);
  const result = p => p.waitForSelector('.result', { timeout: 40000 }).then(() => p.waitForTimeout(1600)).then(() => p.evaluate(() => ({ head: document.querySelector('h1').textContent, pts: [...document.querySelectorAll('.duelist strong')].map(e => e.textContent.replace(/[.,]/g, '')), names: [...document.querySelectorAll('.duelist b')].map(e => e.textContent) })));
  const mirrored = (a, b) => { assert.deepEqual(a.pts, [...b.pts].reverse(), 'gleiche Punkte auf beiden Geräten'); assert.deepEqual(a.names, [...b.names].reverse()); };

  // Deutsch gegen Englisch (nur NET=1): gleiche Fragen, jeder in seiner Sprache
  if (PART === 'sprachen') {
    const en = await b.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined, deviceScaleFactor: 1, locale: 'en-US' });
    const { translate } = await import('../js/i18n.js');
    for (const game of process.env.GAMES?.split(',') ?? ['staedte', 'tiere', 'fussball', 'vergleich']) {
      const A = await open('Mia'), B = await open('Tom', true, '', en); await pair(A, B, game);
      const [x, y] = await Promise.all([answers(A, i => i % 2 === 0, 700), answers(B, i => i % 3 !== 0, 1100)]);
      assert.deepEqual(x.map(s => s.split('|').map(o => translate('en', o)).join('|')), y); assert.notDeepEqual(x, y);
      const [r, s] = await Promise.all([result(A), result(B)]); mirrored(r, s); assert.equal(r.head, 'Verloren'); assert.equal(s.head, 'You win!'); await shot(B, 'englisch-' + game); console.log(game, y[0], r); await A.close(); await B.close();
    }
  } else if (PART === 'versionen') { // Webseite gegen App: In der App fehlt ein Minispiel, oder die Inhalte sind verschieden alt
    const A = await open('Mia'), B = await open('Tom', true, "'vereine'");
    assert.equal(await B.locator('[data-pick=vereine]').count(), 0); assert.equal(await A.locator('[data-pick=vereine]').count(), 1);
    await host(A, 'vereine'); await enter(B, await code(A)); await B.waitForSelector('.sheet'); assert.match(await text(B, '.sheet'), /Vereine erraten“ gibt es in der App nicht/); await B.tap('.sheet button'); await A.tap('[data-act=unhost]');
    await pair(A, B, 'tiere'); console.log('App gegen Webseite läuft'); for (const p of [A, B]) await p.close();
    await ctx.route('**/js/data/countries.js', async r => { const f = await r.fetch(); r.fulfill({ response: f, body: (await f.text()).replaceAll('Deutschland', 'Germany') }); });
    const N = await open('Neu'); await ctx.unroute('**/js/data/countries.js'); const O = await open('Alt');
    // Der Startwert steht fest, damit Deutschland sicher vorkommt
    await N.evaluate(async () => { const t = await import('/js/games/tasks.js'); let k = 0; while (!JSON.stringify(t.createTasks('laender', 'medium', k)).includes('Germany')) k++; Math.random = () => (k + .5) / 4294967296; });
    await host(N, 'laender'); await enter(O, await code(N)); await O.waitForSelector('.sheet'); assert.match(await text(O, '.sheet'), /verschiedene Versionen/); assert.equal(await O.locator('.duel').count(), 0); await shot(O, 'version');
  } else if (PART === 'sonder' && NET) {
    const off = await open('X', false); assert.match(await text(off, '.empty h2'), /eingerichtet/); await off.close();
    const A = await open('Mia'), B = await open('Tom'); await shot(A, 'code-eingabe');
    await enter(B, 'x1'); await B.waitForSelector('.sheet'); assert.match(await text(B, '.sheet h2'), /5 Zeichen/); await B.tap('.sheet button');
    await enter(B, 'ZZZZZ'); await B.waitForSelector('.sheet', { timeout: 15000 }); assert.match(await text(B, '.sheet h2'), /kein offenes Duell/); await B.tap('.sheet button'); await B.waitForSelector('#code');
    // Einladungslink, sowohl frisch geöffnet als auch bei schon offener Seite; Gast darf vor dem Gastgeber da sein
    await host(A, 'staedte'); const c = await code(A); await A.waitForFunction(() => /Warte/.test(document.querySelector('.wait h2').textContent)); await shot(A, 'code');
    for (const [n, w, h] of [['klein', 320, 568], ['quer', 750, 342], ['pc', 1280, 800]]) { await A.setViewportSize({ width: w, height: h }); await A.waitForTimeout(150); await shot(A, 'code-' + n); const over = await A.evaluate(() => { const b = document.querySelector('.body'); return b.scrollHeight - b.clientHeight; }); console.log(n, 'Überstand', over); } await A.setViewportSize({ width: 390, height: 664 });
    await B.evaluate(c => { location.hash = 'duell-' + c; }, c); await Promise.all([A, B].map(p => p.waitForSelector('.duel'))); await B.tap('#btn-pause'); await B.tap('[data-p=quit]'); await A.waitForSelector('.sheet'); await A.tap('.sheet button');
    // Nach dem Weggehen ist der Code ungültig
    await host(A, 'laender'); const d = await code(A); await A.tap('[data-act=unhost]'); await A.waitForSelector('#code'); await A.waitForTimeout(2200);
    const C = await ctx.newPage(); C.on('pageerror', e => errors.push('C: ' + e)); await C.route('**/js/config.js', r => r.fulfill({ contentType: 'text/javascript', body: config("{ url: 'https://test.supabase.co', key: 'k', site: '' }") })); await C.routeWebSocket(/test\.supabase\.co/, ws => realtime(ws, C));
    await C.goto('http://localhost:8080/#duell-' + d); await C.waitForSelector('.sheet', { timeout: 20000 }); await C.tap('.sheet button');
    // Frisch geöffneter Link
    await host(A, 'laender'); await C.goto('about:blank'); await C.goto('http://localhost:8080/#duell-' + await code(A)); await Promise.all([A, C].map(p => p.waitForSelector('.duel')));
  } else if (PART === 'sonder') {
    const off = await open('X', false); await off.waitForFunction(() => /eingerichtet/.test(document.querySelector('.empty h2')?.textContent)); await shot(off, 'aus'); await off.close();
    const A = await open('Mia'), B = await open('Böse');
    await shot(B, 'liste-leer');
    // Manipulierte Daten: HTML im Namen, kaputte Angebote
    await B.evaluate(() => window.__raw({ n: '<img src=x onerror=alert(1)>', a: 'x"><b>', open: { id: 'abcdef123', setup: { gameId: 'nix' } } })); await A.waitForTimeout(400);
    assert.equal(await A.locator('[data-join]').count(), 0);
    await B.evaluate(() => window.__raw({ open: { id: 'abcdef123', setup: { gameId: 'tiere', difficulty: 'hard', seed: 5, seconds: 9999, avoid: [{}, 'x'] } } })); await A.waitForSelector('[data-join]');
    assert.equal(await A.locator('.offer .rname img').count(), 0);
    // Beitritt ohne Antwort endet mit Hinweis
    await A.tap('[data-join]'); await A.waitForSelector('.wait'); await A.waitForSelector('.sheet', { timeout: 15000 }); assert.match(await text(A, '.sheet h2'), /Keine Antwort/); await A.tap('.sheet button');
    await B.reload(); await B.waitForSelector('#name');
    // Abbrechen und Weggehen ziehen das Angebot zurück
    await host(A, 'laender'); await B.waitForSelector('[data-join]'); await shot(A, 'warten'); await shot(B, 'liste');
    await B.evaluate(() => { location.hash = ''; }); await B.waitForFunction(() => /Mia wartet/.test(document.querySelector('#friend-note')?.textContent)); await shot(B, 'start');
    await A.tap('[data-act=unhost]'); await B.waitForFunction(() => /Online/.test(document.querySelector('#friend-note').textContent));
    await host(A, 'laender'); await A.tap('.top [data-go]'); await B.waitForTimeout(400); assert.match(await text(B, '#friend-note'), /Online/);
    // Drittes Gerät: Nur einer kann beitreten
    await A.evaluate(() => { location.hash = 'online'; }); await B.evaluate(() => { location.hash = 'online'; }); await A.waitForSelector('#name'); const C = await open('Cem'); await host(A, 'laender');
    await Promise.all([B, C].map(p => p.waitForSelector('[data-join]'))); await Promise.all([B, C].map(p => p.tap('[data-join]')));
    await A.waitForSelector('.duel'); await A.waitForTimeout(800); const n = await B.locator('.duel').count() + await C.locator('.duel').count(); assert.equal(n, 1, 'genau einer spielt mit');
  } else if (PART === 'memory') {
    const A = await open('Mia'), B = await open('Tom'); await pair(A, B, 'memory');
    await Promise.all([memory(A, -1), memory(B, 1)]); const [a, c] = await Promise.all([result(A), result(B)]); mirrored(a, c); assert.equal(a.head, 'Gewonnen!'); assert.equal(c.head, 'Verloren'); console.log(a);
  } else if (PART === 'neu') { // Suchbilder und Automarken: gleiche Aufgaben, gleiche Punkte auf beiden Geräten
    const spots = async (p, skip, ms) => { const seen = []; for (let i = 0; i < 3; i++) {
      await p.waitForFunction(i => document.querySelector('#mid-text')?.textContent.startsWith(i + 1 + '/') && document.querySelector('.panes')?.dataset.hits && document.querySelector('.spot:not([data-wait])'), i, { timeout: 60000 });
      const hits = await p.evaluate(() => document.querySelector('.panes').dataset.hits); if (seen.includes(hits)) { i--; await p.waitForTimeout(200); continue; } seen.push(hits);
      for (const [k, [x, y]] of JSON.parse(hits).entries()) { if (i === 1 && k < skip) continue; await p.waitForTimeout(ms); const r = await p.locator('.pane').nth(k % 2).boundingBox(); await p.touchscreen.tap(r.x + x * r.width, r.y + y * r.height); } } return seen; };
    const A = await open('Mia'), B = await open('Tom'); await pair(A, B, 'unterschied'); const [x, y] = await Promise.all([spots(A, 0, 300), spots(B, 1, 500)]); assert.deepEqual(x, y, 'gleiche Unterschiede'); await shot(A, 'suchbild');
    const [a, c] = await Promise.all([A, B].map(p => p.waitForSelector('.result', { timeout: 90000 }).then(() => result(p)))); mirrored(a, c); assert.equal(a.head, 'Gewonnen!'); assert.ok(+c.pts[0] > 1000); console.log(a);
    for (const p of [A, B]) { await p.evaluate(() => { location.hash = ''; }); await p.waitForSelector('.home'); } for (const p of [A, B]) { await p.evaluate(() => { location.hash = 'online'; }); await p.waitForSelector('#name'); }
    await pair(A, B, 'autos', 'extreme'); const [u, v] = await Promise.all([answers(A, i => i !== 3, 300), answers(B, i => i % 2 === 0, 600)]); assert.deepEqual(u, v); const [d, e] = await Promise.all([result(A), result(B)]); mirrored(d, e); console.log(d);
  } else if (PART === 'bilder') { // Marken und Spieler
    const A = await open('Mia'), B = await open('Tom');
    for (const g of ['marken', 'spieler']) {
      await pair(A, B, g, 'hard'); const [u, v] = await Promise.all([answers(A, i => i !== 3, 300), answers(B, i => i % 2 === 0, 600)]); assert.deepEqual(u, v); const [d, e] = await Promise.all([result(A), result(B)]); mirrored(d, e); console.log(g, d);
      for (const p of [A, B]) { await p.evaluate(() => { location.hash = ''; }); await p.waitForSelector('.home'); } for (const p of [A, B]) { await p.evaluate(() => { location.hash = 'online'; }); await p.waitForSelector('#name'); }
    }
  } else if (PART === 'abbruch') {
    const A = await open('Mia'), B = await open('Tom');
    await pair(A, B, 'laender'); await Promise.all([answers(A, () => 1, 200, 1), answers(B, () => 1, 300, 1)]);
    await A.tap('#btn-pause'); await A.waitForSelector('.pause-menu'); await shot(A, 'aufgeben'); assert.equal(await A.locator('[data-p=new]').count(), 0);
    await A.tap('[data-p=quit]'); await B.waitForSelector('.sheet'); assert.match(await text(B, '.sheet h2'), /Mia hat aufgegeben/); await shot(B, 'aufgegeben'); await B.tap('.sheet button');
    assert.equal(await B.evaluate(() => JSON.parse(localStorage['quick-duel-v1']).games ?? 0), 0, 'nicht gewertet');
    // Verbindung reißt ab: beide Seiten bekommen eine passende Meldung
    await pair(A, B, 'tiere'); await A.waitForSelector('.answer', { timeout: 20000 }); await cut(A);
    await Promise.all([A, B].map(p => p.waitForSelector('.sheet', { timeout: 30000 }))); assert.match(await text(B, '.sheet h2'), /nicht mehr erreichbar/); assert.match(await text(A, '.sheet h2'), /Verbindung/);
  } else {
    const A = await open('Mia'), B = await open('Tom');
    if (PART === 'duell') {
      // Bei Tom fehlt ein Bild: Die Frage entfällt für beide
      let blocked = 0, bad = null; await B.route('**/flags/*.webp*', r => { const u = r.request().url().split('?')[0]; bad ??= u; return u === bad ? (blocked++, r.abort()) : r.continue(); });
      await pair(A, B, 'laender', 'hard'); await Promise.all([A, B].map(p => p.waitForSelector('.count', { timeout: 20000 })));
      const play = async (p, ok, ms) => { const seen = []; for (;;) { const s = await Promise.race([p.waitForSelector('.result', { timeout: 60000 }).then(() => 0), p.waitForSelector('.answers:not(.solved):not([data-locked]) .answer', { timeout: 60000 }).then(() => 1)]); if (!s) return seen;
        const i = seen.length; seen.push((await p.locator('.answer span').allInnerTexts()).join('|')); await p.waitForTimeout(ms); await p.locator(`.answer[data-ok="${+ok(i)}"]`).first().tap(); if (i === 0 && p === A) { await p.waitForTimeout(150); await shot(p, 'quiz'); } await p.waitForSelector('.answers.solved', { timeout: 30000 }); await p.waitForFunction(() => !document.querySelector('.answers.solved') || !document.querySelector('.answer'), null, { timeout: 30000 }); } };
      const [x, y] = await Promise.all([play(A, i => i !== 2, 300), play(B, i => i % 3 > 0, 900)]); assert.deepEqual(x, y, 'gleiche Fragen'); assert.equal(x.length, 9, 'fehlendes Bild entfällt für beide, gespielt: ' + x.length);
    } else { await pair(A, B, 'staedte'); await Promise.all([answers(A, () => 1, 100), answers(B, () => 0, 150)]); }
    const [a, c] = await Promise.all([result(A), result(B)]); mirrored(a, c); assert.equal(a.head, 'Gewonnen!'); assert.equal(c.head, 'Verloren'); await shot(A, 'ergebnis'); console.log(a);
    if (PART === 'revanche') {
      // Beide tippen gleichzeitig, danach einmal nacheinander
      await Promise.all([A.tap('[data-act=rematch]'), B.tap('[data-act=rematch]')]); await Promise.all([A, B].map(p => p.waitForSelector('.duel')));
      await Promise.all([answers(A, () => 1, 50), answers(B, () => 1, 700)]); mirrored(...await Promise.all([result(A), result(B)]));
      await A.tap('[data-act=rematch]'); await B.waitForFunction(() => /ANNEHMEN/.test(document.querySelector('[data-act=rematch]').textContent)); await B.tap('[data-act=rematch]'); await Promise.all([A, B].map(p => p.waitForSelector('.duel')));
    }
    assert.equal(await A.evaluate(() => window.__tooBig ?? 0), 0); console.log('größtes Paket', NET ? Math.max(...sizes) : await A.evaluate(() => window.__max), 'Pakete', sizes.length);
  }
  const bad = errors.filter(e => !/ERR_FAILED|WebSocket/.test(e)); assert.deepEqual(bad, []); await b.close(); console.log('ALLES OK', PART);
})().catch(e => { console.error(PART, e); process.exit(1); });
