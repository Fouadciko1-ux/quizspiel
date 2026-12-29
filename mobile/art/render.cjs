// Zeichnet Icon, Startbild und Store-Grafik aus den Figuren des Spiels und legt sie in die App-Projekte.
// Aufruf (Playwright nötig, Webserver im Hauptordner läuft): node art/render.cjs
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const M = path.join(__dirname, '..'), RES = M + '/android/app/src/main/res/', IOS = M + '/ios/App/App/Assets.xcassets/', STORE = M + '/store/';
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.goto(process.env.URL || 'http://localhost:8080/'); await p.waitForSelector('.home');
  const [funke, volta, bolt] = await p.evaluate(async () => { const a = await import('/js/ui/art.js'); return [a.avatar('funke', 'happy'), a.avatar('medium', 'happy'), a.icon('bolt')]; });
  const rays = `<div style="position:absolute;inset:0;background:repeating-conic-gradient(from 0deg at 50% 50%,#2747ff 0 12deg,#3d5bff 12deg 24deg)"></div><div style="position:absolute;inset:0;clip-path:polygon(64% 0,100% 0,100% 100%,36% 100%);background:repeating-conic-gradient(from 0deg at 50% 50%,#ff3b4e 0 12deg,#ff5a68 12deg 24deg)"></div><svg style="position:absolute;inset:0;width:100%;height:100%" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M64 -1L36 101" stroke="#1b1642" stroke-width="3"/></svg>`;
  const mid = (svg, w) => `<div style="position:absolute;left:50%;top:50%;width:${w}%;transform:translate(-50%,-50%)">${svg}</div>`;
  const title = size => `<div style="font:400 ${size}px/1 'Lilita One';color:#fff;-webkit-text-stroke:${size / 7}px #1b1642;paint-order:stroke fill;text-shadow:0 ${size / 14}px 0 #1b1642;white-space:nowrap">Quick Duel</div>`;
  const shot = async (html, w, h, files, { clear = false, bg = '#ffd12e' } = {}) => {
    await p.setViewportSize({ width: w, height: h });
    await p.evaluate(([html, bg]) => { document.documentElement.style.background = document.body.style.background = bg; document.body.innerHTML = `<style>svg.avatar{width:100%;height:auto;display:block}.icon{width:100%!important;height:auto!important}</style><div style="position:fixed;inset:0;overflow:hidden">${html}</div>`; }, [html, clear ? 'transparent' : bg]);
    await p.evaluate(() => document.fonts.ready);
    const png = await p.screenshot({ omitBackground: clear });
    for (const f of [].concat(files)) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, png); }
  };
  const icon = rays + mid(funke, 78);
  await shot(icon, 1024, 1024, IOS + 'AppIcon.appiconset/AppIcon-512@2x.png');
  await shot(icon, 512, 512, STORE + 'play-icon-512.png');
  for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
    await shot(`<div style="position:absolute;inset:4%;border-radius:22%;overflow:hidden">${icon}</div>`, 48 * k, 48 * k, `${RES}mipmap-${d}/ic_launcher.png`, { clear: true });
    await shot(`<div style="position:absolute;inset:3%;border-radius:50%;overflow:hidden">${rays}${mid(funke, 70)}</div>`, 48 * k, 48 * k, `${RES}mipmap-${d}/ic_launcher_round.png`, { clear: true });
    await shot(mid(funke, 50), 108 * k, 108 * k, `${RES}mipmap-${d}/ic_launcher_foreground.png`, { clear: true }); // sichtbar sind die mittleren zwei Drittel
    await shot(rays, 108 * k, 108 * k, `${RES}mipmap-${d}/ic_launcher_background.png`);
  }
  const splash = size => `<div style="position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:${size * .06}px"><div style="width:${size * .55}px">${funke}</div>${title(size * .2)}</div>`;
  await shot(splash(900), 2732, 2732, ['', '-1', '-2'].map(x => `${IOS}Splash.imageset/splash-2732x2732${x}.png`));
  for (const [d, w, h] of [['mdpi', 320, 480], ['hdpi', 480, 800], ['xhdpi', 720, 1280], ['xxhdpi', 960, 1600], ['xxxhdpi', 1280, 1920]]) {
    await shot(splash(w * .75), w, h, `${RES}drawable-port-${d}/splash.png`); await shot(splash(w * .75), h, w, `${RES}drawable-land-${d}/splash.png`);
  }
  await shot(splash(360), 480, 320, RES + 'drawable/splash.png');
  await shot(`${rays.replaceAll('64%', '58%').replaceAll('36%', '42%').replace('M64', 'M58').replace('L36', 'L42')}<div style="position:absolute;left:5%;bottom:6%;width:23%">${funke}</div><div style="position:absolute;right:5%;bottom:6%;width:23%">${volta}</div><div style="position:absolute;inset:0;display:grid;place-content:center;justify-items:center;padding-bottom:40px">${title(118)}</div><div style="position:absolute;left:50%;bottom:26px;transform:translateX(-50%);white-space:nowrap;font:900 32px/1 Nunito;background:#ffd12e;color:#1b1642;border:4px solid #1b1642;border-radius:18px;padding:12px 20px">Quiz-Duelle für zwei</div>`, 1024, 500, STORE + 'play-grafik-1024x500.png');
  await b.close();
})();
