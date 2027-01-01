// Spielt alle Minispiele im echten Browser. Aufruf: node tests/e2e.cjs [Zielordner]
// Einzelne Teile (parallel startbar): PART=iphone:laender,memory  oder  PART=sonder  oder  PART=menue
const { chromium, devices } = require('playwright');
const out = process.argv[2], LOCALE = process.env.LOCALE || 'de-DE', URL = process.env.URL || 'http://localhost:8080/';
const GAMES = process.env.GAMES?.split(',') ?? ['laender', 'staedte', 'tiere', 'vereine', 'fussball', 'vergleich', 'autos', 'marken', 'spieler', 'unterschied', 'memory'], errors = [];
const ok = (c, m) => { if (!c) { errors.push(m); console.log('FEHLER', m); } };

// Bot in der Seite: tippt echte Zeigerereignisse
const bot = (slip) => {
  window.__n = 0; window.__hits = null;
  const tap = el => el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 }));
  let seq = [], lastLit = null, mode = '', key = '';
  const loop = () => {
    window.__bot = requestAnimationFrame(loop);
    if (document.querySelector('.cover')) return;
    const pads = document.querySelector('#app .pads');
    if (pads) {
      if (pads.dataset.mode === 'watch') { if (!/Merke|Watch/.test(document.querySelector('#mem-text').textContent)) return; if (mode === 'play') seq = []; mode = 'watch'; const l = pads.querySelector('.lit')?.dataset.pad ?? null; if (l !== lastLit && l !== null) seq.push(l); lastLit = l; }
      else if (mode === 'watch') { mode = 'play'; const s = seq; lastLit = null; s.forEach((k, i) => setTimeout(() => tap(pads.querySelector(`[data-pad="${k}"]`)), 250 + i * 260)); }
      return;
    }
    const spot = document.querySelector('.spot');
    if (spot) {
      const box = spot.querySelector('.panes'), hits = box.dataset.hits; if (spot.dataset.wait !== undefined || !hits || window.__hits === hits) return; window.__hits = hits; const round = window.__n = (window.__n || 0) + 1, [a, b] = spot.querySelectorAll('.pane');
      const r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); if (r.width < 90 || Math.abs(r.width / r.height - .6) > .01 || q.left < r.right || q.right > innerWidth || r.bottom > innerHeight || Math.abs(r.top - q.top) > 1) window.__bad = 'Suchbilder passen nicht: ' + [r.width, r.height, r.bottom];
      const click = (x, y, el) => { const e = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, button: 0, pointerId: 7, pointerType: 'touch', clientX: e.left + x * e.width, clientY: e.top + y * e.height }; for (const t of ['pointerdown', 'pointerup']) el.dispatchEvent(new PointerEvent(t, o)); };
      const list = JSON.parse(hits); let at = 900;
      if (slip) { let free; for (let y = .05; y < 1 && !free; y += .1) for (let x = .1; x < 1; x += .2) if (list.every(h => Math.hypot(h[0] - x, (h[1] - y) * 1.67) > .36)) { free = [x, y]; break; } if (free) setTimeout(() => { click(...free, a); window.__miss = spot.querySelectorAll('.miss').length; }, 500); }
      list.forEach(([x, y], k) => { if (slip && round === 2 && !k) return; setTimeout(() => click(x, y, k % 2 ? a : b), at += 700); });
      if (slip && round === 2) setTimeout(() => { window.__marks = spot.querySelectorAll('.marks .hit').length; }, at + 300);
      return;
    }
    const list = document.querySelector('.answers:not([data-locked]):not(.solved)'), right = list?.querySelector('[data-ok="1"]');
    if (right && !list.querySelector('[data-t]')) {
      right.dataset.t = 1; window.__n = (window.__n || 0) + 1;
      const q = document.querySelector('.q strong'), flags = list.querySelectorAll('img'), imgs = flags.length ? [...flags] : [document.querySelector('.pic img')], img = imgs[0];
      if (q) { const a = q.getBoundingClientRect(), b = document.querySelector('.pic').getBoundingClientRect(); if (!q.textContent || a.top < b.top || a.bottom > b.bottom + 1) window.__bad = 'Frage passt nicht: ' + q.textContent; }
      if (flags.length && (flags.length !== 2 || imgs.some(i => !i.naturalWidth || i.getBoundingClientRect().height < 40))) window.__bad = 'Flaggen fehlen oder zu klein: ' + imgs.map(i => i.getBoundingClientRect().height);
      if (!q && !flags.length) if (!img || !img.naturalWidth || img.getBoundingClientRect().height < 70) window.__bad = 'Bild fehlt oder ist zu klein: ' + img?.getBoundingClientRect().height;
      const all = [...list.children]; if (all.some(b => b.getBoundingClientRect().bottom > innerHeight || b.getBoundingClientRect().height < 43 || b.scrollWidth > b.clientWidth + 1)) window.__bad = 'Antwortfeld zu klein oder abgeschnitten: ' + right.textContent;
      const el = slip && window.__n % 5 === 0 ? list.querySelector('[data-ok="0"]') : right;
      setTimeout(() => el.isConnected && tap(el), 900);
    }
  };
  loop();
};
async function page(b, dev, extra = {}) {
  const c = await b.newContext({ ...dev, locale: LOCALE, ...extra }), p = await c.newPage();
  p.on('pageerror', e => errors.push('JS: ' + e.message)); p.on('console', m => m.type() === 'error' && !/fonts\.g|ERR_/.test(m.text()) && errors.push('Konsole: ' + m.text()));
  await p.goto(URL); await p.waitForSelector('.home'); return p;
}
// Auf Englisch darf kein deutscher Text übrig sein
const german = p => LOCALE === 'de-DE' ? null : p.evaluate(async () => { const { EN } = await import('/js/data/en.js'), hits = []; const w = document.createTreeWalker(document.body, 4); while (w.nextNode()) { const s = w.currentNode.data.trim(), k = w.currentNode.parentElement; if (k.closest('script,.who,[data-lang]')) continue; if (/[„ß]|\b(der|die|das|und|ist|nicht|noch|von|mit|dein|Punkte)\b/.test(s) || (EN[s] && EN[s] !== s && !Object.values(EN).includes(s))) hits.push(s); } for (const e of document.querySelectorAll('[aria-label],[title],[alt],[placeholder]')) for (const a of ['aria-label', 'title', 'alt', 'placeholder']) { const s = e.getAttribute(a); if (s && EN[s] && EN[s] !== s) hits.push(s); } return hits.length ? hits.slice(0, 5).join(' / ') : null; });
const noScroll = async (p, n) => { await p.waitForTimeout(650); const g = await german(p); ok(!g, n + ': deutsch: ' + g); const look = () => p.evaluate(() => { const hit = [...document.querySelectorAll('#app :is(button,p,h1:not(.logo),.logo span,h2,b,small,td,th,input,output,.pane,.prompt,.row,.status,.pic img,.sheet)')].filter(e => !e.closest('.choose')).find(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1) || /^(BUTTON|B|P|TD)$/.test(e.tagName) && !e.matches('.pane,.answer,.btn.big,.pick,.bot,.who,.item,.game,.round,.lvl b,.menu b,.mode') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline'; }); return document.documentElement.scrollWidth > innerWidth ? 'Seite' : hit ? hit.className + ' ' + hit.textContent.slice(0, 40) : ''; }); let wide = await look(); if (wide) { await p.waitForTimeout(1500); wide = await look(); } /* beim ersten Mal lief vielleicht noch ein Bildwechsel */ return ok(!wide, n + ': zu breit: ' + wide); };
const tiles = async (p, n) => ok(await p.evaluate(() => [...document.querySelectorAll('.pick')].every(b => { const r = b.getBoundingClientRect(), e = b.lastElementChild, q = e.getBoundingClientRect(); return q.left >= r.left && q.right <= r.right && q.bottom <= r.bottom && e.scrollWidth <= e.clientWidth && r.height >= 70; })), n + ': Kachel zu klein');
const shot = (p, n) => out && p.screenshot({ path: `${out}/${n}.png` });

async function match(p, game, diff, tag, slip) {
  await p.evaluate(() => { location.hash = ''; }); await p.waitForSelector('.home');
  await p.click('[data-go=minispiele]'); await p.click(`[data-play=${game}]`); await p.click('.mode[data-go=spielen]'); await p.click(`[data-diff=${diff}]`); await p.waitForTimeout(250);
  await noScroll(p, tag + ' Einrichten'); await tiles(p, tag); await shot(p, `${tag}-${game}-setup`);
  await p.click('[data-act=start]'); await p.waitForTimeout(1000); 
  await p.evaluate(bot, slip); const t0 = Date.now() + 1000 + 1950 + 420;
  await p.waitForSelector('.cover', { state: 'detached' }); await p.waitForTimeout(700);
  await noScroll(p, tag + ' ' + game); await shot(p, `${tag}-${game}`);
  if (game === 'unterschied') { await p.waitForTimeout(1200); await shot(p, `${tag}-${game}-treffer`); await p.waitForSelector('.marks .open', { timeout: 120000 }); await p.waitForTimeout(400); await shot(p, `${tag}-${game}-offen`); ok(await p.evaluate(() => window.__miss === 1 && window.__marks > 0), 'Fehltipp und Treffer markiert'); }
  if (!['memory', 'unterschied'].includes(game)) for (const [n, c] of [['richtig', 'ok'], ['falsch', 'bad']]) { if (n === 'falsch' && !slip) break; await p.waitForSelector(`.ask[data-r=${c}]`, { timeout: 40000 }); await p.waitForTimeout(350); ok(await p.evaluate(() => { const q = document.querySelector('.q strong'), a = document.querySelector('.ask'); return !q || q.getBoundingClientRect().bottom <= a.getBoundingClientRect().top + 3; }), `${tag} ${game}: Frage und Auflösung überlappen`); await shot(p, `${tag}-${game}-${n}`); }
  await p.waitForSelector('.result', { timeout: 120000 }); const secs = (Date.now() - t0) / 1000;
  await p.evaluate(() => cancelAnimationFrame(window.__bot)); ok(!await p.evaluate(() => window.__bad), await p.evaluate(() => window.__bad)); await p.waitForTimeout(1900);
  const r = await p.evaluate(() => [...document.querySelectorAll('h1,.duelist strong,.record,.compare')].map(e => e.innerText.replace(/\s+/g, ' ')).join(' | '));
  console.log(tag, game, diff, secs.toFixed(0) + 's', r); ok(secs >= 14 && secs <= (game === 'unterschied' ? 130 : 75), `${game} Dauer ${secs}`);
  await noScroll(p, tag + ' Ergebnis ' + game); await shot(p, `${tag}-${game}-ergebnis`);
}
(async () => {
  const b = await chromium.launch();
  const phones = [['pc', { viewport: { width: 1280, height: 800 } }, 'medium'], ['iphone', devices['iPhone 13'], 'medium'], ['android', devices['Galaxy S9+'], 'extreme'], ['quer', devices['iPhone 13 landscape'], 'medium']];
  const [part, only] = (process.env.PART || '').split(':'), list = only ? only.split(',') : GAMES;
  await Promise.all(phones.filter(x => !part || x[0] === part).map(async ([tag, dev, diff]) => {
    const { defaultBrowserType, ...d } = dev, p = await page(b, d);
    await shot(p, tag + '-home'); await noScroll(p, tag + ' home');
    for (const g of list) await match(p, g, diff, tag, true);
    for (const s of ['', 'modus', 'minispiele', 'profil', 'rangliste', 'einstellungen']) { await p.evaluate(h => { location.hash = h; }, s); await p.waitForTimeout(450); await noScroll(p, tag + s); await shot(p, `${tag}-z-${s || 'home'}`); }
    await p.evaluate(() => { location.hash = 'profil'; }); await p.waitForTimeout(300);
    for (const t of ['pfad', 'erfolge', 'zahlen']) { await p.click(`[data-tab=${t}]`); await noScroll(p, tag + t); await shot(p, `${tag}-z-${t}`); }
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('quick-duel-v1')).games); ok(saved === list.length, tag + ' gespeichert: ' + saved);
    await p.reload(); await p.evaluate(() => { location.hash = ''; }); await p.waitForSelector('.home'); ok(await p.locator('.status dd').nth(1).innerText() !== '0', 'Punkte nach Neuladen');
  }));
  // Kleines Gerät: entfernte Spiele, Pause, Zeitlimit, Tastatur, Untätigkeit
  if (!part || part === 'sonder') {
  const p = await page(b, { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });
  await noScroll(p, 'klein'); await shot(p, 'klein-home');
  for (const t of ['Blitzreaktion', 'Farben-Duell', 'Formen-Duell', 'Kopfrechnen']) for (const s of ['', 'minispiele', 'spielen', 'profil']) { await p.evaluate(h => { location.hash = h; }, s); await p.waitForTimeout(60); ok(!(await p.innerText('#app')).includes(t), t + ' noch sichtbar in ' + s); }
  await p.evaluate(() => { location.hash = 'spielen'; }); await p.waitForTimeout(300); await shot(p, 'klein-setup'); await p.tap('[data-pick=staedte]'); await p.tap('[data-diff=hard]'); await p.tap('[data-act=start]'); await p.waitForSelector('.cover', { state: 'detached' });
  await p.waitForSelector('.answer'); await p.waitForTimeout(400); await noScroll(p, 'klein Quiz'); await shot(p, 'klein-staedte');
  await p.tap('#btn-pause'); await p.keyboard.press('1'); const a = await p.innerText('.stage'); await p.waitForTimeout(11000); ok(a === await p.innerText('.stage'), 'Pause hält an'); await shot(p, 'klein-pause');
  await p.tap('[data-p=go]'); await p.waitForSelector('.ask[data-r=bad]', { timeout: 15000 }); ok(/Zeit abgelaufen|Time’s up/.test(await p.innerText('.ask')), 'Zeitlimit greift'); await p.waitForTimeout(300); await shot(p, 'klein-zeit');
  await p.waitForFunction(() => document.querySelector('#mid-text').textContent === '2/10'); await p.waitForSelector('.answer'); await p.keyboard.press('b'); ok(await p.locator('.answer').nth(1).evaluate(b => b.classList.contains('mine')), 'Taste B wählt Antwort B');
  await p.waitForSelector('.result', { timeout: 140000 }); ok(/Verloren|You lose/.test(await p.innerText('h1')), 'untätig = verloren'); await p.waitForTimeout(1900); await shot(p, 'klein-ergebnis');
  }
  // Jede Fußballfrage und jede Antwort muss ins Feld passen, auch auf dem kleinsten Gerät
  if (!part || part === 'texte') for (const [tag, viewport] of [['hoch', { width: 320, height: 568 }], ['quer', { width: 667, height: 375 }]]) {
    const p = await page(b, { viewport, hasTouch: true, isMobile: true }); await p.evaluate(() => { location.hash = 'spielen'; }); await p.tap('[data-pick=fussball]'); await noScroll(p, 'klein Einrichten ' + tag); await tiles(p, 'klein ' + tag); await shot(p, `klein-${tag}-setup`);
    await p.tap('[data-act=start]'); await p.waitForSelector('.answer', { timeout: 15000 }); await p.tap('#btn-pause');
    const bad = await p.evaluate(async () => {
      const { FOOTBALL } = await import('/js/data/football.js'), { tr } = await import('/js/i18n.js'), q = document.querySelector('.q strong'), pic = document.querySelector('.pic'), box = document.querySelector('.answer'), label = box.children[1], hits = [], top = document.querySelector('.q small');
      for (const f of FOOTBALL) { q.textContent = tr(f.title); q.classList.toggle('long', q.textContent.length > 62); if (q.offsetHeight + top.offsetHeight + 4 > pic.clientHeight || q.scrollWidth > pic.clientWidth) hits.push(q.textContent); }
      for (const a of new Set(FOOTBALL.flatMap(f => [...f.answers, ...f.wrong]))) { label.textContent = tr(a); if (label.scrollHeight > box.clientHeight || label.scrollWidth > label.clientWidth + 1) hits.push(label.textContent); }
      q.textContent = tr(FOOTBALL.reduce((a, f) => (tr(f.title).length > a.length ? tr(f.title) : a), '')); document.querySelector('.cover')?.remove(); return hits;
    });
    ok(!bad.length, `Text passt nicht (${tag}): ${bad.length} ${bad.slice(0, 6).join(' / ')}`); await shot(p, `klein-${tag}-laengste-frage`); await p.context().close();
  }
  // Bedenkzeit wählen, alte Spielstände mit der Stufe „Einfach“
  if (!part || part === 'zeit') {
  const c = await b.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true, locale: LOCALE }), p = await c.newPage(); p.on('pageerror', e => errors.push('JS: ' + e.message));
  await p.addInitScript(() => { if (!localStorage.getItem('quick-duel-v1')) localStorage.setItem('quick-duel-v1', JSON.stringify({ v: 1, xp: 300, games: 3, points: 900, last: { game: 'staedte', diff: 'easy' }, best: { 'staedte:easy': { score: 900 } }, top: [{ game: 'staedte', diff: 'easy', score: 900, opp: 1, out: 'win', at: 1 }] })); });
  await p.goto(URL); await p.waitForSelector('.home');
  await p.tap('[data-go=rangliste]'); await p.tap('[data-board=best]'); ok(/Einfach|Easy/.test(await p.innerText('.ranks')), 'alter Eintrag lesbar');
  await p.evaluate(() => { location.hash = 'spielen'; }); await p.waitForSelector('.setup'); ok(await p.locator('.bot').count() === 3, 'drei Stufen'); ok(await p.locator('[data-diff=medium][aria-pressed=true]').count() === 1, 'Mittel gewählt');
  await p.fill('#set-seconds', '20'); ok(await p.innerText('.secs output') === '20 s', 'Anzeige 20 s'); await noScroll(p, 'Zeitwahl'); await p.locator('.secs').scrollIntoViewIfNeeded(); await shot(p, 'klein-zeitwahl');
  await p.tap('[data-pick=memory]'); ok(await p.locator('.secs').count() === 0, 'Gedächtnis ohne Zeitwahl'); await p.tap('[data-pick=staedte]'); ok(await p.inputValue('#set-seconds') === '20', 'Wahl gemerkt');
  await p.tap('[data-act=start]'); await p.waitForSelector('.answer', { timeout: 15000 }); const t = Date.now(); await p.waitForSelector('.ask[data-r]', { timeout: 25000 }); const s = (Date.now() - t) / 1000; ok(s > 19 && s < 21, 'Limit 20 s, gemessen ' + s);
  await c.close();
  }
  // Revanche abbrechen, Zufall, Tagesaufgaben, Bildnachweise, Zurücksetzen
  if (!part || part === 'sprache') {
  const p = await page(b, { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true }), other = LOCALE === 'de-DE' ? ['en', 'PLAY', 'Settings', 'Player', 'imprint'] : ['de', 'SPIELEN', 'Einstellungen', 'Spieler', 'impressum'];
  await p.tap('[data-go=einstellungen]'); await noScroll(p, 'Sprachwahl'); await shot(p, 'klein-sprache'); await p.tap(`[data-lang=${other[0]}]`); await p.waitForFunction(l => document.documentElement.lang === l, other[0]); await p.waitForSelector('.settings');
  ok(await p.innerText('h1') === other[2], 'Einstellungen umgestellt'); await p.evaluate(() => { location.hash = ''; }); await p.waitForSelector('.home'); ok((await p.innerText('.btn.red.big')).trim() === other[1], 'Menü umgestellt'); ok((await p.innerText('.lvl')).includes(other[3]), 'Standardname folgt der Sprache');
  await p.reload(); await p.waitForSelector('.home'); ok((await p.innerText('.btn.red.big')).trim() === other[1], 'Sprache bleibt nach Neuladen'); await p.tap('.legal a'); await p.waitForURL('**/' + other[4] + '.html'); ok(await p.locator('[data-operator]').innerText().then(t => t.includes('Bielefeld')), 'Impressum gefüllt');
  }
  if (!part || part === 'menue') {
  const p = await page(b, { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });
  await p.tap('[data-go=modus]'); await p.tap('.mode[data-go=spielen]'); await p.tap('[data-act=start]'); await p.waitForTimeout(400); await p.tap('#btn-pause', { force: true }).catch(() => {}); await p.evaluate(() => { location.hash = ''; }); await p.waitForSelector('.home'); await p.waitForTimeout(4500); ok(await p.locator('.home').count() === 1, 'Duell sauber beendet');
  await p.tap('[data-go=modus]'); await p.tap('.mode[data-go=spielen]'); await p.tap('[data-pick=zufall]'); await shot(p, 'klein-zufall'); let last = ''; for (let k = 0; k < 6; k++) { await p.tap('[data-act=start]'); const g = await p.innerText('.splash-rule b'); ok(g && g !== last, 'Zufall wechselt: ' + g); last = g; await p.evaluate(() => { location.hash = ''; }); await p.waitForSelector('.home'); await p.tap('[data-go=modus]'); await p.tap('.mode[data-go=spielen]'); await p.waitForSelector('.setup'); ok(await p.locator('[data-pick=zufall][aria-pressed=true]').count() === 1, 'Zufall bleibt gewählt'); }
  await p.evaluate(() => { location.hash = ''; }); await p.waitForSelector('.home'); await p.tap('[data-act=daily]'); await p.waitForTimeout(350); await shot(p, 'klein-daily'); await p.tap('[data-act=close]');
  await p.tap('[data-go=einstellungen]'); await p.tap('[data-act=credits]'); await p.click('summary >> nth=1'); await p.waitForSelector('.credits li:visible'); await shot(p, 'klein-nachweise'); await p.tap('[data-act=close]'); await p.tap('[data-act=reset]'); await p.tap('[data-act=reset2]'); await p.waitForTimeout(400); ok(await p.locator('.status dd').nth(1).innerText() === '0', 'Zurücksetzen');
  }
  // Solo-Modus: PART=solo (alle Geräte) oder PART=solo:laender,memory
  if (part === 'solo') await Promise.all(phones.map(async ([tag, dev], n) => {
    const { defaultBrowserType, ...d } = dev, p = await page(b, d), at = () => p.evaluate(() => +document.querySelector('.tug').getAttribute('aria-valuenow')), T = 'solo-' + tag;
    const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('quick-duel-v1')) ?? {}), open = async g => { await p.evaluate(() => { location.hash = ''; }); await p.waitForSelector('.home'); await p.click('[data-go=minispiele]'); await p.click(`[data-play=${g}]`); await p.waitForTimeout(300); await noScroll(p, T + ' Modus'); if (g === 'laender') await shot(p, T + '-modus'); await p.click('.mode[data-go=solo]'); await p.waitForTimeout(300); await noScroll(p, T + ' Einrichten ' + g); await tiles(p, T); };
    const play = async until => { await p.evaluate(bot, false); await p.waitForFunction(u => +document.querySelector('.tug')?.getAttribute('aria-valuenow') >= u || document.querySelector('.solo-result'), until, { timeout: 200000 }); await p.evaluate(() => cancelAnimationFrame(window.__bot)); ok(!await p.evaluate(() => window.__bad), `${T}: ${await p.evaluate(() => window.__bad)}`); };
    // schnell richtig antworten und weitertippen, bis zum Gewinnbildschirm
    const finish = () => p.evaluate(() => new Promise(done => { const tap = e => e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 })); const t = setInterval(() => { if (document.querySelector('.solo-result')) { clearInterval(t); return done(); } const r = document.querySelector('.answers:not([data-locked]):not(.solved) [data-ok="1"]'); if (r) tap(r); else if (document.querySelector('.answers.solved')) tap(document.querySelector('.stage')); }, 60); }));
    for (const g of (only ? list : [...GAMES, 'zufall'].filter((_, i) => i % phones.length === n || _ === 'laender'))) {
      const before = (await state()).games ?? 0, goal = 2; await open(g); await p.click('[data-act=soloNew]'); await p.waitForSelector('.duel.solo'); if (g === 'memory') await p.evaluate(bot, false); else await p.waitForTimeout(1500); await noScroll(p, `${T} ${g}`); await shot(p, `${T}-${g}`);
      ok(await p.locator('.side.opp').count() === 0, T + ': kein Gegner'); if (g === 'memory') await p.waitForFunction(u => +document.querySelector('.tug')?.getAttribute('aria-valuenow') >= u, goal, { timeout: 60000 }); else await play(goal); const n0 = await at(); ok(n0 >= goal, `${T} ${g}: Serie ${n0}`);
      await p.evaluate(() => cancelAnimationFrame(window.__bot));
      // Neu laden: der Versuch geht an derselben Stelle weiter
      await p.reload(); await p.waitForSelector('#app > *'); ok((await state()).solo.runs[g].at === n0, `${T} ${g} gespeichert`); await open(g); await shot(p, `${T}-${g}-weiter`); await p.click('[data-act=soloResume]'); await p.waitForSelector('.duel.solo'); ok(await at() === n0, `${T} ${g} setzt fort`);
      if (await p.waitForSelector('.answer', { timeout: 6000 }).catch(() => null)) { // ein Fehler: Serie weg, Rekord bleibt
        await p.waitForSelector('.answers:not([data-locked]) [data-ok="0"]'); await p.dispatchEvent('.answers [data-ok="0"]', 'pointerdown', { button: 0 }); await p.waitForSelector('.solo-result', { timeout: 15000 }); await p.waitForTimeout(1500); await noScroll(p, `${T} Ergebnis ${g}`); await shot(p, `${T}-${g}-ende`);
        const s = await state(); ok(!s.solo.runs[g] && s.solo.games[g].best === n0 && s.solo.games[g].correct === n0, `${T} ${g}: Rekord ${JSON.stringify(s.solo.games[g])}`); await p.click('[data-act=soloNew]'); await p.waitForSelector('.duel.solo'); await p.waitForTimeout(700); ok(await at() === 0, `${T} ${g}: beginnt wieder bei 1`);
        if (g !== 'zufall') { await finish(); await p.waitForTimeout(700); await shot(p, `${T}-${g}-gewonnen`); await p.waitForTimeout(1600); await noScroll(p, `${T} Sieg ${g}`); const w = await state(), all = await p.evaluate(async g => (await import('/js/games/catalog.js')).SOLO[g].count, g); ok(w.solo.games[g].done === 1 && w.solo.games[g].best === all && w.games === before, `${T} ${g}: geschafft ${JSON.stringify(w.solo.games[g])}`); ok((await p.innerText('.solo-hero')).includes(`/${all}`), T + ' Gewinnbildschirm'); }
      }
      console.log(T, g, 'ok');
    }
    await p.evaluate(() => { location.hash = 'profil'; }); await p.waitForTimeout(300); await p.click('[data-tab=zahlen]'); await noScroll(p, T + ' Zahlen'); await shot(p, T + '-zahlen'); await p.context().close();
  }));
  await b.close(); console.log(errors.length ? errors : 'ALLES OK'); process.exit(errors.length ? 1 : 0);
})();
