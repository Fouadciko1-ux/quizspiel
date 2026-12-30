// Macht die Store-Bilder aus der App-Fassung. Erst „npm run www“, dann www/ auf Port 8090 bereitstellen:
//   (cd www && python3 -m http.server 8090) &   node art/screenshots.cjs [Ordner] [en]
// Englische Bilder landen in store/en/<Ordner>.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const EN = process.argv[3] === 'en', OUT = path.join(__dirname, EN ? '../store/en/' : '../store/'), URL = 'http://localhost:8090/';
const SIZES = [['iphone-mittel', 402, 874, 3, .84], ['iphone-6.9', 430, 932, 3, .84], ['ipad-13', 1032, 1376, 2, .8], ['android', 360, 640, 3, .84]].filter(s => !process.argv[2] || s[0] === process.argv[2]);
const STATE = { v: 1, name: 'Mia', avatar: 'funke', xp: 5200, games: 64, wins: 41, points: 98400, correct: 420, last: { game: 'laender', diff: 'medium' } };
const quiz = (game, seed) => async p => {
  await p.evaluate(s => { Math.random = () => s; }, seed);
  await p.click('[data-go=spielen]'); await p.click(`[data-pick=${game}]`); await p.click('[data-act=start]');
  await p.waitForSelector('.cover', { state: 'detached', timeout: 20000 });
};
const SCENES = [
  ['1-start', EN ? 'Challenge anyone to a duel!' : 'Fordere jeden zum Duell!', '#ff3b4e', async () => {}],
  ['2-flaggen', EN ? 'Do you know this flag?' : 'Erkennst du die Flagge?', '#2747ff', async p => {
    const x = await p.evaluate(async () => { const { createTasks } = await import('./js/games/tasks.js'); for (let k = 1; ; k++) { const r = k / 4001 % 1; if (createTasks('laender', 'medium', Math.floor(r * 4294967296))[0].answer === 'Brasilien') return r; } });
    await quiz('laender', x)(p); await p.waitForSelector('.answer'); await p.waitForTimeout(500); await p.locator('.answer[data-ok="1"]').click(); await p.waitForSelector('.ask[data-r=ok]', { timeout: 20000 }); await p.waitForTimeout(700); }],
  ['3-tiere', EN ? 'Animals, familiar to exotic' : 'Tiere von bekannt bis exotisch', '#0b8a48', async p => { await quiz('tiere', .52)(p); await p.waitForSelector('.answer'); await p.waitForTimeout(700); }],
  ['4-gedaechtnis', EN ? 'Train your memory' : 'Trainiere dein Gedächtnis', '#8a35e0', async p => { await quiz('memory', .4)(p); await p.waitForSelector('.pads .lit', { timeout: 15000 }); await p.waitForTimeout(120); }],
  ['5-freunde', EN ? 'Play online with friends' : 'Spiele online mit Freunden', '#d64a00', async p => { await p.click('[data-go=online]'); await p.waitForTimeout(500); }],
  ['6-belohnungen', EN ? 'Collect avatars and achievements' : 'Sammle Avatare und Erfolge', '#1b1642', async p => { await p.click('[data-go=profil]'); await p.waitForTimeout(500); }],
];
(async () => {
  const b = await chromium.launch();
  await Promise.all(SIZES.map(async ([name, w, h, k, part]) => {
    // Das Spiel wird in der Größe aufgenommen, in der es später im Bild steht
    const iw = Math.round(w * part), ih = Math.round(h * part);
    for (const [file, text, color, act] of SCENES) {
      const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: k, locale: EN ? 'en-US' : 'de-DE' }), p = await c.newPage();
      await p.addInitScript(s => { localStorage.getItem('quick-duel-v1') ?? localStorage.setItem('quick-duel-v1', JSON.stringify(s)); }, STATE);
      await p.goto(URL); await p.waitForSelector('.home'); await p.waitForTimeout(500); await act(p);
      const img = (await p.screenshot()).toString('base64');
      const f = await c.newPage(); await f.goto(URL + 'datenschutz.html');
      await f.evaluate(([img, text, color, iw, ih]) => { document.body.innerHTML = `<div style="position:fixed;inset:0;background:${color};overflow:hidden;display:flex;flex-direction:column;align-items:center">
        <div style="flex:1;display:grid;place-items:center;font:400 ${innerWidth * .082}px/1.05 'Lilita One';color:#fff;text-align:center;padding:0 5%;text-wrap:balance">${text}</div>
        <img src="data:image/png;base64,${img}" style="flex:none;width:${iw}px;height:${ih}px;border:${innerWidth * .013}px solid #1b1642;border-bottom:0;border-radius:${innerWidth * .07}px ${innerWidth * .07}px 0 0;box-sizing:content-box;margin-bottom:-${ih * .015}px"></div>`; return document.fonts.ready.then(() => document.querySelector('img').decode()); }, [img, text, color, iw, ih]);
      fs.mkdirSync(OUT + name, { recursive: true }); await f.screenshot({ path: `${OUT}${name}/${file}.png` }); await c.close();
    }
  }));
  await b.close();
})();
