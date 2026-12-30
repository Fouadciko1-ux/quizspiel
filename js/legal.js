// Setzt die Angaben des Betreibers (js/config.js) in Impressum, Datenschutz und Nutzungsregeln ein.
import { OPERATOR as o } from './config.js';
const en = document.documentElement.lang === 'en';
const lines = o.name ? [o.name, o.street, o.city, en ? 'Germany' : o.country] : [en ? 'Name and address will follow.' : 'Name und Anschrift folgen.'];
for (const p of document.querySelectorAll('[data-operator]')) p.replaceChildren(...lines.filter(Boolean).flatMap(t => [document.createTextNode(t), document.createElement('br')]));
for (const p of document.querySelectorAll('[data-mail]')) if (o.mail) { const a = document.createElement('a'); a.href = 'mailto:' + o.mail; a.textContent = o.mail; p.replaceChildren(en ? 'Email: ' : 'E-Mail: ', a); }
