// Prüft mobile/src/native.js mit der echten Capacitor-Brücke und einem nachgestellten Android.
// Vorher: (cd mobile && npm ci && npm run www && cd www && python3 -m http.server 8090)
const { chromium, devices } = require('playwright'), assert = require('node:assert/strict'), fs = require('node:fs');
const bridge = fs.readFileSync(__dirname + '/../mobile/node_modules/@capacitor/android/capacitor/src/main/assets/native-bridge.js', 'utf8');
const fake = saved => {
  const calls = window.__calls = [], ids = {}, prefs = JSON.parse(sessionStorage.prefs ?? 'null') ?? saved, m = (...n) => n.map(name => ({ name, rtype: 'promise' }));
  const listen = [{ name: 'addListener', rtype: 'callback' }, { name: 'removeListener', rtype: 'callback' }];
  window.androidBridge = { postMessage(raw) {
    const c = JSON.parse(raw); calls.push([c.pluginId, c.methodName, c.options]); if (c.methodName === 'addListener') return void (ids[c.options.eventName] = c.callbackId);
    let data = {}; if (c.pluginId === 'Preferences') { if (c.methodName === 'set') { prefs[c.options.key] = c.options.value; sessionStorage.prefs = JSON.stringify(prefs); } else data = { value: prefs[c.options.key] ?? null }; }
    setTimeout(() => window.Capacitor.fromNative({ callbackId: c.callbackId, pluginId: c.pluginId, methodName: c.methodName, success: true, save: false, data }), 5);
  } };
  window.Capacitor = { PluginHeaders: [{ name: 'App', methods: [...m('minimizeApp', 'exitApp'), ...listen] }, { name: 'Haptics', methods: m('impact', 'notification') }, { name: 'Share', methods: m('share') }, { name: 'SplashScreen', methods: m('hide', 'show') }, { name: 'Preferences', methods: m('get', 'set') }] };
  window.__back = () => window.Capacitor.fromNative({ callbackId: ids.backButton, pluginId: 'App', methodName: 'addListener', success: true, save: true, data: { canGoBack: false } });
};
(async () => {
  const b = await chromium.launch(), { defaultBrowserType, ...d } = devices['Galaxy S9+'];
  const open = async saved => { const p = await (await b.newContext({ ...d, locale: 'de-DE' })).newPage(); p.on('pageerror', e => { throw e; }); await p.addInitScript(`(${fake})(${JSON.stringify(saved)});`); await p.addInitScript(bridge); await p.goto('http://localhost:8090/'); await p.waitForSelector('.home'); await p.waitForTimeout(600); return p; };
  const did = (p, plugin, method) => p.evaluate(([a, b]) => window.__calls.filter(c => c[0] === a && c[1] === b).length, [plugin, method]), back = async p => { await p.evaluate(() => window.__back()); await p.waitForTimeout(250); };
  let p = await open({});
  assert.ok(await did(p, 'SplashScreen', 'hide'), 'Startbild weg');
  await p.tap('[data-act=daily]'); await back(p); assert.equal(await p.locator('.veil').count(), 0, 'Zurück schließt Fenster');
  await p.tap('[data-go=einstellungen]'); await p.waitForSelector('#set-vibrate'); await back(p); assert.equal(await p.locator('.home').count(), 1, 'Zurück zum Menü'); assert.equal(await did(p, 'App', 'minimizeApp'), 0);
  await p.tap('[data-go=modus]'); await p.tap('.mode[data-go=spielen]'); await p.tap('[data-act=start]'); await p.waitForSelector('.answer', { timeout: 15000 });
  await back(p); assert.equal(await p.locator('.pause-menu').count(), 1, 'Zurück pausiert'); await back(p); assert.equal(await p.locator('.pause-menu').count(), 0, 'Zurück spielt weiter');
  await p.tap('.answer[data-ok="1"]'); await p.waitForSelector('.ask[data-r=ok]', { timeout: 15000 }); assert.ok(await did(p, 'Haptics', 'impact') >= 4, 'Vibration');
  await back(p); await p.tap('[data-p=quit]'); await p.waitForSelector('.duel', { state: 'detached' }); await back(p); await p.waitForSelector('.modes'); await back(p); await p.waitForSelector('.home'); await back(p); assert.equal(await did(p, 'App', 'minimizeApp'), 1, 'im Hauptmenü in den Hintergrund');
  await p.evaluate(() => navigator.share({ title: 't', text: 'x', url: 'https://example.com' })); assert.equal(await did(p, 'Share', 'share'), 1); assert.ok(await did(p, 'Preferences', 'set') > 0, 'Spielstand gesichert');
  // Browser-Speicher vom System geleert: Der Stand kommt aus dem App-Speicher zurück
  p = await open({ 'quick-duel-v1': JSON.stringify({ v: 1, name: 'Mia', games: 7, wins: 5, points: 4321, xp: 900 }) });
  await p.waitForFunction(() => /4\.321/.test(document.querySelector('.status')?.innerText), null, { timeout: 5000 });
  await b.close(); console.log('ALLES OK native');
})().catch(e => { console.error(e); process.exit(1); });
