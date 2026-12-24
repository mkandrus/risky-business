// A sticker for every dare: what you have to hit, cut out and stuck in the book. Not done yet: only its place on the page.
//   sticker(dare, done)     dare: { hits: [...], into, back } as in places.js. Returns an SVG string
//   TARGET                  the drawings, 100 x 100, by the name of the thing. 'mural.eye' looks for itself, then for 'mural'
const p = (d, f) => `<path d="${d}" fill="${f}"/>`,
  o = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`,
  l = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const K = '#1e1b45', W = '#fff1d6', O = '#f2552c', O2 = '#d13048', Y = '#ffd56b', Y2 = '#f29334', P = '#ee5a8b', P2 = '#c4357f', M = '#8fe3cf', M2 = '#4fb3b1', B = '#3f4bd1', B2 = '#2f2c9c', S = '#8fd0ee', S2 = '#3f7fc4', L = '#b9a5e8', L2 = '#8a70cc', G = '#7d8b3a', G2 = '#4c5a2a', N = '#7d7894', V = '#4a2747'; // prettier-ignore
const bell = (a, b) => p('M50 12C30 14 30 40 26 58L16 70H84L74 58C70 40 70 14 50 12Z', a) + p('M54 12C70 16 70 40 74 58L84 70H60C66 48 64 28 54 12Z', b) + o(50, 78, 8, K) + p('M44 6H56V14H44Z', K),
  pot = (a, b, c = K) => p('M18 34H82L74 86H26Z', a) + p('M60 34H82L74 86H58Z', b) + p('M14 24H86V38H14Z', a) + p('M62 24H86V38H60Z', b) + p('M22 27H78L74 34H26Z', c),
  front = (a, b, c) => p('M16 16H64V88H16Z', a) + p('M64 16H86V88H64Z', b) + p('M12 10H90V20H12Z', V) + [26, 44].map((x) => p(`M${x} 28H${x + 11}V44H${x}ZM${x} 54H${x + 11}V70H${x}Z`, c)).join('') + p('M70 28H80V44H70ZM70 54H80V70H70Z', K); // prettier-ignore
export const TARGET = {
  mural: p('M10 12H90V90H10Z', O) + p('M56 12H90V52Z', Y) + p('M24 90 28 32 42 46H60L73 30 80 90Z', K) + o(41, 60, 7, Y) + o(62, 60, 7, Y) + o(42, 60, 3, P) + o(63, 60, 3, P) + p('M48 70H56L52 75Z', P),
  'mural.eye': o(50, 50, 42, K) + p('M12 50C28 20 72 20 88 50 72 80 28 80 12 50Z', Y) + p('M60 27C76 32 84 42 88 50 76 73 56 78 42 74 66 68 72 46 60 27Z', Y2) + o(50, 50, 17, P) + o(50, 50, 8, K) + o(44, 43, 4, W),
  ledge: p('M6 50 62 40 94 48V72L40 86 6 76Z', '#b7a8b8') + p('M6 50 62 40 94 48 40 60Z', W) + p('M40 60 94 48V72L40 86Z', N),
  trash: p('M24 32H76L70 90H30Z', M2) + p('M58 32H76L70 90H56Z', '#2f7f86') + p('M18 24H82V34H18Z', M) + p('M40 16H60V24H40Z', M2) + l('M38 44V78M50 44V78M61 44V78', K, 3),
  lamp: p('M46 34H54V94H46Z', K) + p('M36 88H64V95H36Z', K) + p('M30 10H70L62 38H38Z', Y) + p('M54 10H70L62 38H52Z', Y2) + p('M28 6H72V12H28Z', K),
  'lamp.bulb': o(50, 42, 28, Y) + p('M58 15A28 28 0 0 1 54 70C70 58 70 32 58 15Z', Y2) + p('M38 66H62V86H38Z', N) + l('M38 73H62M38 80H62', K, 3) + l('M42 48 47 38 53 48 58 38', O, 4),
  bus: p('M8 24H92V72H8Z', M2) + p('M8 24H92V48H8Z', W) + p('M14 30H34V46H14ZM38 30H58V46H38ZM62 30H82V46H62Z', S2) + p('M70 48H92V72H66Z', '#2f7f86') + o(28, 74, 10, K) + o(72, 74, 10, K) + o(28, 74, 4, W) + o(72, 74, 4, W) + l('M44 24 58 8', K, 3),
  bell: bell(Y, Y2),
  shipbell: bell(S, S2),
  chime: bell(P, P2),
  campana: bell(L, L2),
  organ: [14, 27, 40, 53, 66, 79].map((x, i) => p(`M${x} ${[34, 22, 12, 12, 22, 34][i]}H${x + 9}V82H${x}Z`, i > 3 ? Y2 : Y) + p(`M${x + 1} 66H${x + 8}L${x + 4.5} 60Z`, K)).join('') + p('M8 80H94V92H8Z', V),
  roof: p('M50 14 94 50H6Z', O) + p('M50 14 94 50H58Z', O2) + p('M16 50H84V88H16Z', W) + p('M60 50H84V88H60Z', '#d9c2df') + p('M24 58H50V74H24Z', K),
  slide: l('M20 92V20M36 92V20', N, 5) + l('M20 34H36M20 50H36M20 66H36', N, 4) + p('M34 18H46C56 50 66 74 92 78V88C60 88 46 60 34 30Z', Y) + p('M56 62C66 76 78 80 92 82V88C74 88 62 78 52 62Z', Y2),
  barrel: p('M24 14H76L84 50 76 90H24L16 50Z', '#c9804a') + p('M60 14H76L84 50 76 90H58Z', '#8a4a34') + p('M20 28H80L82 36H18ZM18 64H82L80 72H20Z', K) + p('M28 14H72L70 20H30Z', S2),
  basin: pot('#cbbccf', N, S2),
  bigjar: p('M34 12H66L62 24C90 34 88 78 66 92H34C12 78 10 34 38 24Z', B) + p('M58 12H66L62 24C90 34 88 78 66 92H54C74 70 70 38 56 24Z', B2) + l('M24 52Q36 40 48 52T74 50', Y, 5),
  shutter: p('M10 12H90V90H10Z', S2) + p('M66 12H90V90H66Z', B2) + l('M10 24H90M10 36H90M10 48H90M10 60H90M10 72H90', K, 2.5) + p('M44 26H58L55 60H47ZM46 66H56V76H46Z', Y),
  hotel: front(P, P2, Y),
  corso: front(Y, Y2, K),
  belvedere: front('#e8b08a', '#b5607a', K) + p('M10 72H92V80H10Z', K),
  awning: p('M12 26H88L96 60H4Z', O) + p('M31 26H44L42 60H23ZM57 26H69L77 60H60Z', W) + p('M4 60H96L92 70H8Z', O2) + p('M14 14H86V26H14Z', V),
  boat: p('M4 54C30 66 72 64 96 42L88 74H22Z', O) + p('M56 63C72 60 86 52 96 42L88 74H54Z', O2) + p('M30 34H66L70 56H28Z', Y) + p('M54 34H66L70 56H54Z', Y2) + l('M4 84Q18 76 32 84T60 84 92 82', S2, 5),
  sign: p('M12 18H88V66H12Z', K) + p('M17 23H83V61H17Z', P) + p('M64 23H83V61H60Z', P2) + l('M28 34 34 50 40 34M48 34V50M58 34H70M64 34V50', W, 5) + p('M44 66H56V94H44Z', K),
  noodle: p('M10 46H90C88 74 70 84 50 84S12 74 10 46Z', O) + p('M62 46H90C88 74 70 84 54 84 66 74 66 58 62 46Z', O2) + l('M24 46Q28 34 34 46T46 46 58 46', Y, 6) + l('M56 40 84 10M64 42 92 16', V, 4) + p('M34 84H66V90H34Z', V),
  elephant: p('M16 40C16 12 62 8 74 30L90 34 80 62 70 60 68 82H54V66C48 72 42 72 38 72V94H26V70C18 62 16 52 16 40Z', L) + p('M60 18C68 22 74 28 76 40L80 62 70 60 68 82H60C64 58 66 36 60 18Z', L2) + p('M28 26C46 22 52 40 44 56 32 58 26 44 28 26Z', P) + o(58, 36, 4, K),
  hoop: `<circle cx="50" cy="40" r="30" fill="none" stroke="${O}" stroke-width="10"/>` + l('M24 58 38 92M40 68 46 94M60 68 54 94M76 58 62 92M30 76H70', W, 4),
  catfish: p('M6 50C20 24 60 24 74 46L94 28V76L74 56C60 78 20 78 6 50Z', S2) + p('M40 32C56 32 66 38 74 46L94 28V76L74 56C64 70 50 74 38 72 54 62 54 44 40 32Z', B2) + o(26, 46, 7, Y) + o(26, 46, 3, K) + l('M8 54Q-2 62 4 74M14 62Q12 74 22 80', K, 3),
  arch: p('M10 92V44C10 6 90 6 90 44V92H70V50C70 30 30 30 30 50V92Z', '#e8b08a') + p('M62 18C80 22 90 32 90 44V92H70V50C70 40 66 36 60 34Z', '#b5607a') + p('M43 14H57L54 36H46Z', Y),
  column: p('M30 24H70L66 80H34Z', W) + p('M56 24H70L66 80H54Z', '#c9b0dc') + p('M22 12H78V24H22ZM24 80H76V92H24Z', '#e8b08a') + l('M40 28V78M48 28V78', '#d9c2df', 3),
  lantern: l('M50 4V20', K, 4) + p('M30 20H70L78 34H22Z', K) + p('M26 34H74L66 80H34Z', Y) + p('M58 34H74L66 80H56Z', Y2) + p('M32 80H68V88H32Z', K) + l('M42 34 44 80M58 34 56 80', K, 3),
  clock: o(50, 50, 42, K) + o(50, 50, 35, W) + p('M58 16A35 35 0 0 1 50 85C70 66 72 38 58 16Z', '#d9c2df') + l('M50 50V26M50 50 66 58', O, 6) + o(50, 50, 5, K),
  tapestry: p('M14 14H86V82L74 92 62 82 50 92 38 82 26 92 14 82Z', B) + p('M62 14H86V82L74 92 62 82Z', B2) + p('M50 26 66 46 50 66 34 46Z', Y) + p('M8 8H92V16H8Z', Y2),
  washing: l('M4 18Q50 30 96 18', K, 3) + p('M14 22 40 26 38 74 12 70Z', P) + p('M50 26H66L78 24 80 52H70V82H46V52Z', S) + p('M66 26 78 24 80 52H70V82H62Z', S2),
  hat: p('M22 54C22 20 36 14 54 14S80 26 80 54Z', B) + p('M62 16C74 22 80 34 80 54H64C70 40 70 26 62 16Z', B2) + p('M6 54H94L86 72C60 80 36 78 14 70Z', K) + p('M46 30H58V46H46Z', Y),
  back: p('M34 14C42 20 58 20 66 14L84 22 96 48 82 54 76 46 78 88H22L24 46 18 54 4 48 16 22Z', W) + p('M66 14 84 22 96 48 82 54 76 46 78 88H60L66 46Z', '#c9b0dc') + o(50, 52, 15, O) + l('M36 49Q43 42 50 49T64 48M36 57Q43 50 50 57T64 56', Y, 3.6),
}; // prettier-ignore
/** things with another name for the same picture */
const SAME = { 'kiosk.roof': 'roof', lean: 'roof', kiosk: 'roof', tub: 'basin', bowl: 'basin', well: 'basin', 'shutter.bang': 'shutter', 'sign.bowl': 'noodle', 'hsign.l': 'sign', flying: 'arch', loggia: 'column', sampan: 'boat', guard: 'hat' }; // prettier-ignore
const find = (n) => {
  const k = SAME[n] || n;
  if (TARGET[k]) return TARGET[k];
  const b = n.split('.')[0];
  return TARGET[SAME[b] || b] || TARGET.ledge;
};
let id = 0;
export function sticker(d, done) {
  const L = [d.back && 'back', ...(d.hits || []), d.into].filter(Boolean).slice(0, 2).map(find),
    k = 'st' + ++id,
    two = L.length > 1,
    art = L.map((q, i) => `<g transform="${two ? (i ? 'translate(50 40) scale(.62) rotate(7)' : 'translate(4 6) scale(.66) rotate(-7)') : 'translate(12 12) scale(.88) rotate(-3)'}">${q}</g>`).join(''); // prettier-ignore
  // the white rim of a die-cut sticker is the picture itself, grown
  return `<svg class="stk" viewBox="0 0 112 112" aria-hidden="true"><defs><filter id="${k}" x="-15%" y="-15%" width="130%" height="130%"><feMorphology in="SourceAlpha" operator="dilate" radius="5" result="r"/><feFlood flood-color="${done ? '#fffaf0' : '#1e1b45'}" flood-opacity="${done ? 1 : 0.13}"/><feComposite in2="r" operator="in" result="rim"/><feOffset in="r" dx="2.5" dy="4" result="s"/><feFlood flood-color="#4a2747" flood-opacity="${done ? 0.35 : 0}"/><feComposite in2="s" operator="in" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="rim"/>${done ? '<feMergeNode in="SourceGraphic"/>' : ''}</feMerge></filter></defs><g filter="url(#${k})">${art}</g>${done ? '' : `<g opacity=".68">${art}</g>`}</svg>`;
}
