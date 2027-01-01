// Baut aus der Webseite den Inhalt der Apps (www/): alles liegt in der App, nichts wird nachgeladen.
// node build.mjs           zum Entwickeln
// node build.mjs --store   prüft zusätzlich, ob alles für eine Store-Fassung ausgefüllt ist
// VEREINE=1                nimmt „Vereine erraten“ mit auf. Nur mit Erlaubnis der Rechteinhaber der Logos!
import { cp, rm, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const web = p => fileURLToPath(new URL('../' + p, import.meta.url)), www = p => fileURLToPath(new URL('www/' + p, import.meta.url));
const clubs = process.env.VEREINE === '1', store = process.argv.includes('--store');
async function edit(path, ...pairs) {
  let s = await readFile(www(path), 'utf8');
  for (const [from, to] of pairs) { if (s.split(from).length !== 2) throw new Error(`${path}: „${from}“ nicht genau einmal gefunden`); s = s.replace(from, () => to); }
  await writeFile(www(path), s);
}
await rm(www(''), { recursive: true, force: true }); await mkdir(www(''), { recursive: true });
for (const p of ['index.html', 'impressum.html', 'datenschutz.html', 'nutzung.html', 'imprint.html', 'privacy.html', 'terms.html', 'css', 'js', 'fonts', 'flags', 'animals', 'cars', 'marken', 'spieler', 'suche', 'art', ...(clubs ? ['clubs'] : [])]) await cp(web(p), www(p), { recursive: true });
if (!clubs) {
  await edit('js/config.js', ['export const HIDDEN = [];', "export const HIDDEN = ['vereine'];"]);
  await writeFile(www('js/data/clubs.js'), 'export const CLUBS = [], SIMILAR = [];\n');
}
await build({ entryPoints: [fileURLToPath(new URL('src/native.js', import.meta.url))], outfile: www('js/native.js'), bundle: true, minify: true, format: 'iife', target: ['safari16', 'chrome100'], logLevel: 'warning' });
await edit('index.html', ['<script type="module" src="js/main.js"', '<script src="js/native.js"></script>\n<script type="module" src="js/main.js"']);
if (!clubs) await edit('index.html', [' Fußballvereine am Logo erraten,', '']);

if (store) {
  const { OPERATOR: o } = await import('../js/config.js'), missing = ['name', 'street', 'city', 'mail'].filter(k => !o[k]);
  if (missing.length) { console.error(`In js/config.js fehlen Angaben unter OPERATOR: ${missing.join(', ')}. Ohne Impressum und Kontakt keine Store-Fassung.`); process.exit(1); }
}
console.log(`www/ fertig, „Vereine erraten“ ${clubs ? 'dabei' : 'nicht dabei'}`);
