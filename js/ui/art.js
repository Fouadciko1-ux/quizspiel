// Alle Zeichnungen als SVG: Figuren und Symbole.
const INK = '#1b1642';
let uid = 0;

const BODY = {
  blob: 'M50 16C78 16 90 36 90 58C90 82 74 92 50 92C26 92 10 82 10 58C10 36 22 16 50 16Z',
  box: 'M28 20H72Q88 20 88 36V76Q88 92 72 92H28Q12 92 12 76V36Q12 20 28 20Z',
  ghost: 'M50 14C76 14 86 32 86 54V92L73 83L61 92L50 83L39 92L27 83L14 92V54C14 32 24 14 50 14Z',
  drop: 'M50 6C58 22 88 38 88 64C88 82 72 92 50 92C28 92 12 82 12 64C12 38 42 22 50 6Z',
  wide: 'M50 28C80 28 94 42 94 62C94 82 76 92 50 92C24 92 6 82 6 62C6 42 20 28 50 28Z',
  star: 'M50 6L61 24L82 18L80 40L97 52L80 64L84 86L62 82L50 96L38 82L16 86L20 64L3 52L20 40L18 18L39 24Z',
};
const S = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const pair = d => `${d}<g transform="translate(100 0) scale(-1 1)">${d}</g>`;
const TOP = {
  cat: c => pair(`<path d="M14 44L16 8L42 22Z" fill="${c.a}" ${S}/><path d="M21 30L22 18L32 23Z" fill="${c.c}"/>`),
  bear: c => pair(`<circle cx="21" cy="24" r="13" fill="${c.c}" ${S}/>`),
  bunny: c => pair(`<path d="M36 28C20 14 22 -4 30 -4C40 -4 46 12 44 26Z" fill="${c.a}" ${S}/>`),
  frog: c => pair(`<circle cx="28" cy="28" r="15" fill="${c.a}" ${S}/>`),
  antenna: c => `<path d="M50 20V4" ${S}/><circle cx="50" cy="3" r="6" fill="${c.c}" ${S}/>`,
  twin: c => pair(`<path d="M34 22L24 4" ${S}/><circle cx="23" cy="3" r="5.5" fill="${c.c}" ${S}/>`),
  leaf: c => `<path d="M50 18C50 2 34 -4 24 0C26 12 38 18 50 18C52 6 66 2 76 6C72 16 62 19 50 18Z" fill="${c.c}" ${S}/>`,
  flame: c => `<path d="M26 28C22 10 36 12 36 -2C48 2 46 10 52 12C56 6 56 2 64 2C64 14 78 14 74 28Z" fill="${c.c}" ${S}/>`,
  fin: c => `<path d="M38 22C42 4 56 -4 70 -4C62 8 64 16 68 24Z" fill="${c.a}" ${S}/>`,
  horns: c => pair(`<path d="M20 32C6 26 6 10 12 4C16 14 26 16 34 22Z" fill="${c.c}" ${S}/>`),
  crown: () => `<path d="M24 26L18 0L36 12L50 -6L64 12L82 0L76 26Z" fill="#ffd12e" ${S}/>`,
  slots: () => `<path d="M28 20V10H44V20M56 20V10H72V20" fill="#d98b3a" ${S}/>`,
  bolts: c => pair(`<rect x="0" y="46" width="13" height="20" rx="4" fill="${c.c}" ${S}/>`),
  none: () => '',
};
const mouths = {
  normal: '<path d="M38 70Q50 80 62 70" fill="none" @/>',
  happy: `<path d="M34 66H66Q64 85 50 85Q36 85 34 66Z" fill="#7a1230" @/><path d="M42 79Q50 73 58 79Q55 84 50 84Q45 84 42 79Z" fill="#ff7f9d"/>`,
  sad: '<path d="M38 78Q50 66 62 78" fill="none" @/>',
};
const EYES = {
  dot: () => pair('<circle cx="35" cy="52" r="7" fill="#1b1642"/><circle cx="37.500" cy="49.500" r="2.400" fill="#fff"/>'),
  big: () => pair(`<circle cx="34" cy="50" r="12" fill="#fff" ${S}/>`) + '<circle cx="37" cy="51" r="5.500" fill="#1b1642"/><circle cx="63" cy="51" r="5.500" fill="#1b1642"/>',
  high: () => pair(`<circle cx="28" cy="28" r="8.500" fill="#fff"/><circle cx="29.500" cy="29" r="4.800" fill="#1b1642"/>`),
  one: () => `<circle cx="50" cy="47" r="17" fill="#fff" ${S}/><circle cx="50" cy="48" r="8" fill="#1b1642"/><circle cx="53" cy="45" r="2.600" fill="#fff"/>`,
  visor: c => `<rect x="20" y="38" width="60" height="22" rx="11" fill="${INK}"/><rect x="29" y="44" width="12" height="9" rx="4" fill="${c.e}"/><rect x="59" y="44" width="12" height="9" rx="4" fill="${c.e}"/>`,
  mask: () => `<path d="M8 40H92V62Q50 70 8 62Z" fill="#fbd3a6"/>` + pair('<circle cx="35" cy="52" r="6" fill="#1b1642"/><path d="M25 42L43 47" stroke="#1b1642" stroke-width="5" stroke-linecap="round"/>'),
  angry: () => pair(`<circle cx="34" cy="53" r="10" fill="#fff" ${S}/><circle cx="37" cy="54" r="4.800" fill="#1b1642"/><path d="M20 38L45 46" stroke="#1b1642" stroke-width="6" stroke-linecap="round"/>`),
  panda: c => pair(`<ellipse cx="33" cy="51" rx="13" ry="14" fill="${c.c}" transform="rotate(20 33 51)"/><circle cx="36" cy="51" r="5" fill="#fff"/><circle cx="37" cy="51" r="3" fill="#1b1642"/>`),
  helm: () => `<rect x="18" y="32" width="64" height="52" rx="24" fill="#8fdcff" ${S}/>` + pair('<circle cx="37" cy="55" r="6" fill="#1b1642"/>') + '<path d="M27 48Q30 40 40 38" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>',
};
//        [Körper, Aufsatz, Augen, Farbe, Schatten, Zweitfarbe, Extra]
const CAST = {
  funke: ['star', 'none', 'big', '#ffd12e', '#f0a800', '#ff3b4e'], mieze: ['blob', 'cat', 'dot', '#ff9b3d', '#e2741a', '#ffd9b0', 'whisk'],
  bruno: ['blob', 'bear', 'dot', '#a7673b', '#84492a', '#d99a68', 'snout'], quak: ['wide', 'frog', 'high', '#53c94f', '#2f9e3b', '#d6f59a', 'cheek'],
  buh: ['ghost', 'none', 'dot', '#f3efff', '#cfc6f2', '#ff9ec4', 'cheek'], hoppel: ['blob', 'bunny', 'dot', '#ffd0e4', '#f39fc4', '#fff', 'teeth'],
  beep: ['box', 'antenna', 'visor', '#49c7d9', '#2495ad', '#ff3b4e'], glubsch: ['blob', 'twin', 'one', '#a6e22e', '#78b310', '#ff6fb5'],
  fuchsi: ['blob', 'cat', 'big', '#f0562b', '#c23a14', '#fff', 'whisk'], tropfi: ['drop', 'none', 'big', '#4aa8ff', '#2477d6', '#fff', 'cheek'],
  haiko: ['blob', 'fin', 'angry', '#7f9bb8', '#5b7797', '#fff', 'fangs'], panda: ['blob', 'bear', 'panda', '#ffffff', '#d9dbe6', '#2b2740'],
  spross: ['drop', 'leaf', 'dot', '#c79bff', '#9a68e0', '#37b24d', 'cheek'], lava: ['blob', 'flame', 'angry', '#e5232e', '#ad0f24', '#ffb01f'],
  ninja: ['blob', 'none', 'mask', '#2b2740', '#17142b', '#e5232e', 'band'], drago: ['blob', 'horns', 'big', '#12a37f', '#0a7a5e', '#ffd12e', 'fangs'],
  astro: ['blob', 'antenna', 'helm', '#f7f7fb', '#c9ccdb', '#ff3b4e'], koenig: ['blob', 'crown', 'big', '#7a34d6', '#54209a', '#ffd12e', 'cheek'],
  easy: ['box', 'slots', 'big', '#dfe4ee', '#aab3c7', '#ff3b4e', 'cheek', '#fff'], medium: ['box', 'twin', 'visor', '#ffb01f', '#d98300', '#2747ff', '', '#7dffb0'],
  hard: ['box', 'horns', 'visor', '#3a3560', '#1f1b3d', '#ff3b4e', 'fangs', '#ff3b4e'],
  extreme: ['box', 'flame', 'angry', '#7a34d6', '#4b1c91', '#ffb01f', 'fangs'],
};
const EXTRA = {
  whisk: c => `<ellipse cx="50" cy="72" rx="20" ry="13" fill="${c.c}"/><path d="M46 62H54L50 67Z" fill="${INK}"/>`,
  snout: c => `<ellipse cx="50" cy="71" rx="19" ry="14" fill="${c.c}"/><ellipse cx="50" cy="62" rx="6" ry="4" fill="${INK}"/>`,
  cheek: () => '<circle cx="22" cy="66" r="6" fill="#ff6f8e" opacity=".55"/><circle cx="78" cy="66" r="6" fill="#ff6f8e" opacity=".55"/>',
  band: c => `<path d="M10 40Q50 28 90 40V32Q50 20 13 32Z" fill="${c.c}"/>`,
};
const LATE = {
  teeth: `<path d="M44 74H56V83H44ZM50 74V83" fill="#fff" stroke="${INK}" stroke-width="2.500"/>`,
  fangs: `<path d="M39 71L43 80L47 74ZM61 71L57 80L53 74Z" fill="#fff" stroke="${INK}" stroke-width="2"/>`,
};
export function avatar(id, mood = 'normal') {
  const [body, top, eyes, a, b, c, extra, e = '#7dffb0'] = CAST[id] ?? CAST.funke, col = { a, b, c, e }, k = 'av' + ++uid;
  const mouth = ['mask', 'helm'].includes(eyes) && mood === 'normal' ? '<path d="M43 73Q50 78 57 73" fill="none" @/>' : mouths[mood];
  return `<svg class="avatar" viewBox="-4 -10 108 112" aria-hidden="true"><clipPath id="${k}"><path d="${BODY[body]}"/></clipPath>
${TOP[top](col)}<path d="${BODY[body]}" fill="${a}"/><g clip-path="url(#${k})"><path d="M100 0V100H0V84C50 92 82 66 80 0Z" fill="${b}"/><ellipse cx="30" cy="27" rx="13" ry="6" fill="#fff" opacity=".45" transform="rotate(-28 30 27)"/>${EXTRA[extra]?.(col) ?? ''}${eyes === 'mask' ? EYES.mask(col) : ''}</g>
<path d="${BODY[body]}" fill="none" ${S}/>${eyes === 'mask' ? '' : EYES[eyes](col)}${mouth.replaceAll('@', S)}${mood === 'normal' ? LATE[extra] ?? '' : ''}</svg>`;
}

const I = {
  play: '<path d="M7 4.500v15l13-7.500z" fill="currentColor"/>', bolt: '<path d="M13.500 2L4 13.500h6L9 22l10-12h-6.500z" fill="currentColor"/>',
  grid: '<rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor"/><rect x="13" y="3" width="8" height="8" rx="4" fill="currentColor"/><rect x="3" y="13" width="8" height="8" rx="4" fill="currentColor"/><rect x="13" y="13" width="8" height="8" rx="2" fill="currentColor"/>',
  user: '<circle cx="12" cy="8" r="5" fill="currentColor"/><path d="M2.500 22c0-5 4-8 9.500-8s9.500 3 9.500 8z" fill="currentColor"/>',
  trophy: '<path d="M6 3h12v7a6 6 0 0 1-12 0zM10.500 15h3v3h-3zM7 18h10v3H7z" fill="currentColor"/><path d="M6 5H2.500c0 4 1.500 6 4 6M18 5h3.500c0 4-1.500 6-4 6" fill="none" stroke="currentColor" stroke-width="2"/>',
  gear: '<path fill="currentColor" fill-rule="evenodd" d="M10 2h4l.6 2.800 2 .9L19 4l2.800 2.800-1.600 2.500.8 2L24 12v0l-2.900 1.700-.9 2 1.600 2.500L19 21l-2.400-1.600-2 .8L14 23h-4l-.6-2.800-2-.8L5 21l-2.800-2.800 1.600-2.500-.8-2L0 12l3-.7.8-2L2.200 6.800 5 4l2.400 1.700 2-.9zM12 8.500a3.700 3.700 0 1 0 0 7.400 3.700 3.700 0 0 0 0-7.400z"/>',
  brain: '<path d="M11 3a4 4 0 0 0-6 3 4 4 0 0 0-2 6 4.500 4.500 0 0 0 3 6.500A3.500 3.500 0 0 0 11 20zM13 3a4 4 0 0 1 6 3 4 4 0 0 1 2 6 4.500 4.500 0 0 1-3 6.500A3.500 3.500 0 0 1 13 20z" fill="currentColor"/>',
  city: '<path d="M12 2l9.500 5.500V10h-19V7.500zM4 11.500h3V18H4zM10.500 11.500h3V18h-3zM17 11.500h3V18h-3zM2.500 19.500h19V22h-19z" fill="currentColor"/>',
  paw: '<ellipse cx="4.600" cy="11.500" rx="2.400" ry="3.100" transform="rotate(-18 4.600 11.500)" fill="currentColor"/><ellipse cx="9.200" cy="6" rx="2.500" ry="3.500" transform="rotate(-6 9.200 6)" fill="currentColor"/><ellipse cx="14.800" cy="6" rx="2.500" ry="3.500" transform="rotate(6 14.800 6)" fill="currentColor"/><ellipse cx="19.400" cy="11.500" rx="2.400" ry="3.100" transform="rotate(18 19.400 11.500)" fill="currentColor"/><path d="M12 11c3.200 0 6 3.600 6 7 0 2.300-1.500 3.500-3.200 3.500-1.200 0-1.800-.5-2.800-.5s-1.600.5-2.800.5C7.500 21.500 6 20.300 6 18c0-3.400 2.800-7 6-7z" fill="currentColor"/>',
  cross: '<path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  back: '<path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>',
  pause: '<rect x="5" y="4" width="5" height="16" rx="2" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="2" fill="currentColor"/>',
  lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.800"/><rect x="4" y="10.500" width="16" height="11" rx="3" fill="currentColor"/>',
  check: '<path d="M4 13l5.500 5.500L20 6.500" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  star: '<path d="M12 2l3 6.500 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21.100l1.400-7L2 9.300l7-.8z" fill="currentColor"/>',
  crest: '<path d="M12 1.500l9.500 3v8c0 5-4 8.300-9.500 10.500C6.500 20.800 2.500 17.500 2.500 12.500v-8z" fill="currentColor"/><path d="M12 6.500l4.300 3.100-1.600 5h-5.400l-1.600-5z" fill="none" stroke="var(--crest,#fff)" stroke-width="2" stroke-linejoin="round"/>',
  dice: '<path fill="currentColor" fill-rule="evenodd" d="M6 2h12a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4zm1.500 4a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zM12 10.200a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zm4.500 4.200a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600z"/>',
  ball: '<circle cx="12" cy="12" r="10.500" fill="currentColor"/><path d="M12 7.200l4.600 3.300-1.800 5.400H9.200l-1.800-5.400z" fill="var(--crest,#fff)"/><path d="M12 7.200V2M16.600 10.500l5-1.600M14.800 15.900l3 4.200M9.200 15.900l-3 4.200M7.400 10.500l-5-1.600" stroke="var(--crest,#fff)" stroke-width="1.800" stroke-linecap="round"/>',
  scales: '<path d="M12 2.500v17M4 6.500l16-2" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/><path d="M6.500 20h11" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/><path d="M5 7.500L1 15h8zM19 5.500L15 13h8z" fill="currentColor"/><path d="M1 15a4 4 0 0 0 8 0zM15 13a4 4 0 0 0 8 0z" fill="currentColor"/>',
  flag: '<path d="M5 2v20" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M7 3h13l-3 5 3 5H7z" fill="currentColor"/>',
};
export const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${I[name]}</svg>`;
