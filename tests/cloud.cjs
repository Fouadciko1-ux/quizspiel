// Prüft das Speichern im Konto mit einem nachgebauten Konto-Speicher.
const { chromium } = require('playwright'), assert = require('assert');
(async () => {
  const b = await chromium.launch();
  const open = async (stored, cached = false) => {
    const p = await (await b.newContext({ viewport: { width: 320, height: 568 } })).newPage();
    await p.addInitScript(([stored, cached]) => {
      window.__sets = [];
      window.claude = { use: async n => n === 'user' ? { id: async () => 'u1' } : n === 'db' ? { doc: path => ({ path,
        get: async () => ({ exists: !!stored, data: () => Object.freeze(stored), metadata: { fromCache: cached } }), set: async d => { window.__sets.push([path, d]); } }) } : null };
    }, [stored, cached]);
    await p.goto('http://localhost:8080/'); await p.waitForSelector('.home'); await p.waitForTimeout(400); return p;
  };
  let p = await open({ v: 1, epoch: 0, updatedAt: 5, xp: 500, wins: 9, points: 12345, games: 12, name: '<b>Ü&"' });
  assert.equal(await p.locator('.status dd').nth(1).innerText(), '12.345');
  assert.equal(await p.locator('.lvl b').innerText(), '<b>Ü&"');
  await p.click('[data-go=profil]'); await p.fill('#name', 'Lena'); await p.waitForTimeout(200);
  const [path, doc] = (await p.evaluate(() => window.__sets)).at(-1);
  assert.equal(path, 'data/users/u1/save'); assert.equal(path.split('/').length % 2, 0); assert.equal(doc.name, 'Lena'); assert.equal(doc.points, 12345);
  p = await open(null, true); await p.click('[data-go=profil]'); await p.fill('#name', 'Neu'); await p.waitForTimeout(200);
  assert.equal((await p.evaluate(() => window.__sets)).length, 0, 'unsicherer Lesestand darf nichts überschreiben');
  await p.evaluate(() => { location.hash = 'spielen'; }); await p.waitForTimeout(400); await p.screenshot({ path: process.argv[2] });
  await p.setViewportSize({ width: 1280, height: 800 }); await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(400); await p.screenshot({ path: process.argv[2].replace('.png', '-pc.png') });
  // Ton: Musik läuft nach der ersten Berührung im Menü, im Duell nicht
  const a = () => p.evaluate(async () => (await import('/js/core/audio.js')).audioState());
  await p.click('[data-go=spielen]'); await p.waitForTimeout(300); assert.deepEqual(await a(), { state: 'running', playing: true });
  await p.click('[data-act=start]'); await p.waitForTimeout(300); assert.equal((await a()).playing, false);
  await b.close(); console.log('Konto & Ton OK');
})().catch(e => { console.error(e); process.exit(1); });
