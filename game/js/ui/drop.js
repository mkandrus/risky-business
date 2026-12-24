// The drop: a stand-in wardrobe of Japanese streetwear with a drawing for every piece, following docs/overhaul/CHARACTERS.md.
// body/wardrobe.js replaces the list; the drawings go on working for any piece with the same id, or else for its category.
//
//   SAMPLE              { slot: [{ id, name, colors, ways, options }] }.  ways (optional): the colourways it was "released" in
//   draw(slot, item, look)   an SVG string of one piece, in the colours and with the print it has on
//   sampleLook()        what `you` wears
// Drawn the way the painter does it: few flat shapes, one shadow that changes hue, a wedge fold where cloth bends, one loud graphic.
const SH = '#c391dc'; // multiplied over the paint, so white goes lilac and orange goes red
const sh = (d) => `<path d="${d}" fill="${SH}" style="mix-blend-mode:multiply"/>`,
  p = (d, c, x = '') => `<path d="${d}" fill="${c}" ${x}/>`,
  line = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`,
  word = (x, y, s, c, t, f = 'Dela Gothic One') =>
    `<text x="${x}" y="${y}" font-family="${f}" font-size="${s}" font-weight="400" text-anchor="middle" fill="${c}">${t}</text>`;
// ---- our own graphics ----
const PRINT = {
  ball: (a, b) =>
    `<circle cx="48" cy="49" r="13.5" fill="${a}"/>${line('M35.5 45Q42 39 48 45T60.5 44M35 53Q42 47 48 53T61 52', b, 3.4)}${word(48, 32, 7, '#1e1b45', 'RISKY', 'Risky')}${word(48, 73, 7, '#1e1b45', 'BUSINESS', 'Risky')}`,
  jump: (a, b) => `<circle cx="48" cy="50" r="18" fill="${a}"/>${word(48, 61, 29, b, '跳')}`,
  bound: (a) => word(48, 40, 9.5, a, 'ばうんど') + p('M31 44H65V46H31Z', a),
  cat: (a, b) =>
    p('M32 64L34 34 41 42H55L62 34 64 64Z', a) +
    `<circle cx="42.5" cy="51" r="4" fill="${b}"/><circle cx="53.5" cy="51" r="4" fill="${b}"/>${p('M42 49H43.5V53H42ZM53 49H54.5V53H53Z', '#1e1b45')}`,
  8: (a, b) =>
    word(48, 38, 8, a, 'KEVIN', 'Risky') +
    `<text x="48" y="70" font-family="Risky" font-weight="400" font-size="36" text-anchor="middle" fill="${a}" stroke="${b}" stroke-width="4" paint-order="stroke">8</text>`,
  capsule: (a, b) =>
    word(48, 38, 9, a, 'カプセル') +
    p('M36 54A12 12 0 0 1 60 51Z', a) +
    p('M36.5 57.5L60 54.5A12 12 0 0 1 36.5 57.5Z', b),
  none: () => '',
};
const under = (c) =>
  p('M7 45 18 50 21 82 11 84Z', c) +
  p('M89 45 78 50 76 82 86 84Z', c) +
  sh('M89 45 78 50 76 82 81 83Z') +
  p('M11 80 21 78 21 84 11 86ZM75 78 86 80 86 86 75 84Z', '#1e1b45', 'opacity=".18"');
const TEE = 'M34 13C40 19 56 19 62 13L77 20 93 44 78 51 72 43 73 82 24 84 25 43 18 51 3 44 20 20Z',
  TEESH = 'M62 13 77 20 93 44 78 51 72 43 73 82 57 83 63 44 58 17Z';
const top = (c, print, u, more = '') =>
  (u && u !== 'none' ? under(u === 'long sleeve' ? '#a9a5c4' : u) : '') +
  p(TEE, c[0]) +
  (PRINT[print] || PRINT.none)(c[1], c[2] || '#fff1d6') +
  more +
  sh(TEESH) +
  sh('M25.5 60 39 67 25.5 65ZM25.5 74 34 77 25.5 78Z') +
  p(
    'M34 13C40 21.5 56 21.5 62 13L58.5 11.5C54 16.5 42 16.5 37.5 11.5Z',
    more ? c[1] : c[0],
    more ? '' : 'stroke="#1e1b45" stroke-opacity=".25"',
  );
const JKT = 'M35 13H61L77 20 90 72 77 77 72 48 74 85H22L24 48 19 77 6 72 19 20Z',
  JKTSH = 'M61 13 77 20 90 72 77 77 72 48 74 85H57L62 40Z';
const LEGS = 'M27 8H69L79 58 82 88 52 90 48 38 44 90 14 88 17 58Z',
  LEGSH = 'M58 8H69L79 58 82 88 66 89 65 50Z';
const stack = sh('M17 70 31 75 16 76ZM43.5 77 31 81 43 84ZM80 72 66 77 80 79ZM52.5 80 64 84 53 86Z');
const SHOE = (c, sole = 9) =>
  p('M12 38 34 35 47 50 80 58C87 60 89 66 88 72H9Z', c[0]) +
  p(`M8 70H89V${70 + sole}C80 ${73 + sole} 16 ${73 + sole} 8 ${70 + sole}Z`, c[2] || '#fff1d6') +
  sh(`M50 53 80 58C87 60 89 66 88 72V${70 + sole}L60 ${72 + sole} 62 62Z`);
const MARK = (x, y, a, b) =>
  p(`M${x - 11} ${y - 1.5}A11 11 0 0 1 ${x + 11} ${y - 3.5}Z`, a) +
  p(`M${x - 11} ${y + 1.5}L${x + 11} ${y - 0.5}A11 11 0 0 1 ${x - 11} ${y + 1.5}Z`, b);
export const DRAW = {
  // ---- tops ----
  risky: (c, i) => top(c, i.print || 'ball', i.under),
  bounce: (c, i) => top(c, i.print || 'jump', i.under),
  cat: (c, i) => top(c, i.print || 'cat', i.under),
  football: (c, i) =>
    top(c, i.print || '8', i.under, p('M3 44 6 39 21 46 18 51ZM93 44 90 39 75 46 78 51ZM24 78 73 76 73 82 24 84Z', c[2] || '#1e1b45') + p('M37 12 48 25 59 12 62 13 48 31 34 13Z', c[2] || '#1e1b45')),
  hoodie: (c) =>
    p(JKT, c[0]) + p('M31 60H65L70 77H26Z', c[1], 'opacity=".55"') + sh(JKTSH) + p('M29 16C28 2 68 2 67 16C66 28 56 32 48 32S30 28 29 16Z', c[0]) + p('M36 17C36 8 60 8 60 17C59 25 53 28 48 28S37 25 36 17Z', c[1]) + sh('M60 8C68 14 66 26 52 31.5 60 25 62 16 60 8Z') + line('M43 30V47M54 30V44', c[2] || '#fff1d6', 2.6) + sh('M23 80H73V85H23Z'),
  vest: (c) =>
    p('M31 12 43 30H53L65 12 74 17 70 42 75 84H21L26 42 22 17Z', c[0]) + p('M45 28H51V84H45Z', c[1]) + p('M27 38H42V54H27ZM54 38H69V54H54ZM25 60H42V78H25ZM54 60H71V78H54Z', c[1], 'opacity=".5"') + p('M27 38H42V42H27ZM54 38H69V42H54ZM25 60H42V64H25ZM54 60H71V64H54Z', c[2] || '#ffd56b') + sh('M65 12 74 17 70 42 75 84H60L63 44Z'),
  coach: (c) =>
    p(JKT, c[0]) + p('M35 13 48 22 61 13 66 24 52 30 48 24 44 30 30 24Z', c[1]) + line('M48 30V85', c[1], 1.8) + [38, 50, 62, 74].map((y) => `<circle cx="48" cy="${y}" r="2.6" fill="${c[2]}"/>`).join('') + word(62, 45, 7.5, c[2], '跳ね') + sh(JKTSH) + sh('M25 56 35 62 24.5 60Z'),
  track: (c) =>
    p(JKT, c[0]) + p('M19 20 48 44 77 20 80 32 48 60 16 32Z', c[1]) + p('M16 32 48 60 80 32 81.5 38 48 67 14.5 38Z', c[2]) + p('M36 6H60V17L48 21 36 17Z', c[0]) + line('M48 8V85', '#1e1b45', 1.8) + p('M46 24H50V32H46Z', c[2]) + sh(JKTSH),
  // ---- bottoms ----
  parachute: (c) =>
    p('M28 8H68L83 50 80 74 84 88 54 90 52 74 48 38 44 74 42 90 12 88 16 74 13 50Z', c[0]) + p('M27 8H69L70 15H26Z', c[1]) + sh('M58 8H68L83 50 80 74 84 88 68 89 67 52Z') + line('M17 46Q28 52 40 47M56 47Q68 52 79 46', c[1], 2.2) + stack + line('M36 15V28M60 15V25', c[1], 2),
  denim: (c) =>
    p(LEGS, c[0]) + p('M27 8H69L70 14H26Z', c[1]) + p('M13 80 45 82 44 91 13 89Z', c[2] || '#cfe6f5') + p('M58 40 74 38 76 50 60 52Z', c[1], 'opacity=".55"') + line('M28 16 32 27 25 30M68 16 63 27 71 30', c[2] || '#ffd56b', 1.8) + sh(LEGSH) + stack,
  cargo: (c) => p(LEGS, c[0]) + p('M27 8H69L70 14H26Z', c[1]) + p('M14 46 31 44 31 64 14 66ZM65 44 81 46 82 66 66 64Z', c[1]) + p('M14 46 31 44 31 50 13.5 52ZM65 44 81 46 82 52 65 50Z', c[0]) + sh(LEGSH) + stack,
  mesh: (c) => p('M25 14H71L82 74 52 77 48 42 44 77 14 74Z', c[0]) + p('M71 14 82 74 73 75 64 14ZM25 14 14 74 23 75 32 14Z', c[1]) + p('M24 12H72V20H24Z', c[2]) + `<g fill="#1e1b45" opacity=".16">${[30, 40, 50, 60].map((y) => [32, 38, 58, 64].map((x) => `<circle cx="${x + (y % 20 ? 2 : 0)}" cy="${y}" r="1.3"/>`).join('')).join('')}</g>` + word(33, 68, 13, c[2], '8', 'Risky') + sh('M60 20H71L82 74 66 76Z'),
  snap: (c) => p(LEGS, c[0]) + p('M27 8 17 58 14 88 21 88.5 24 58 33 8ZM69 8 79 58 82 88 75 88.5 72 58 63 8Z', c[1]) + [20, 34, 48, 62, 76].map((y) => `<circle cx="${25 - y * 0.12}" cy="${y}" r="1.9" fill="${c[2]}"/><circle cx="${71 + y * 0.12}" cy="${y}" r="1.9" fill="${c[2]}"/>`).join('') + p('M27 8H69L70 14H26Z', c[2]) + sh(LEGSH),
  cutoff: (c) => p('M27 10H69L88 66 56 74 48 38 40 74 8 66Z', c[0]) + p('M27 10H69L70 16H26Z', c[1]) + sh('M58 10H69L88 66 70 71 65 46Z') + sh('M12 56 28 62 10 61ZM42 62 30 66 41 68Z') + p('M20 72 36 75 34 88 22 88ZM60 75 76 72 74 88 62 88Z', '#fff1d6') + line('M21 79 35 80M61 80 75 79', c[2], 2.6),
  // ---- on your head ----
  none: () => line('M30 66 66 30', '#1e1b45', 5) + `<circle cx="48" cy="48" r="25" fill="none" stroke="#1e1b45" stroke-width="5"/>`,
  beanie: (c) => p('M20 58C17 24 32 16 48 16S79 24 76 58Z', c[0]) + line('M32 54Q30 30 40 18M44 54Q42 32 46 17M56 54Q57 32 52 17M66 54Q68 30 58 18', '#1e1b45', 1.4).replace('/>', ' opacity=".28"/>') + p('M15 52H81V74H15Z', c[0]) + p('M15 52H81V56H15Z', c[1]) + p('M40 60H56V69H40Z', '#1e1b45') + word(48, 67.5, 7, '#fff1d6', 'RB', 'Risky') + sh('M60 17C76 24 78 40 76 52H81V74H62C68 56 68 34 60 17Z'),
  bucket: (c) => p('M23 46 28 19C38 13 58 13 68 19L73 46Z', c[0]) + p('M23 42H73L87 66C70 77 26 77 9 66Z', c[0]) + line('M21 52Q48 60 75 52M16 59Q48 69 80 59', c[1], 1.8) + p('M24 40H72L73 46H23Z', c[1]) + p('M57 32H67V41H57Z', c[2] || '#f2552c') + sh('M62 16 68 19 73 42 87 66C80 71 72 73 64 74 70 58 68 34 62 16Z'),
  five: (c) => p('M24 54C22 28 34 20 50 20S78 32 76 54Z', c[0]) + p('M38 54C38 34 44 22 50 20 58 22 63 34 63 54Z', c[1]) + p('M24 52H64L6 66C4 58 12 53 24 52Z', c[2]) + p('M43 36H58V47H43Z', '#fff1d6') + word(50.5, 45, 9, '#1e1b45', '弾') + sh('M62 23C74 30 77 42 76 54H64C66 42 66 32 62 23Z'),
  earflap: (c) => p('M22 48C22 26 34 18 48 18S74 26 74 48Z', c[0]) + p('M20 44 34 44 32 80 18 72Z', c[1]) + p('M62 44 76 44 78 72 64 80Z', c[1]) + p('M20 40H76L72 54H24Z', c[1]) + p('M42 40H54V51H42Z', c[2]) + sh('M60 21C70 26 74 34 74.5 40H76L78 72 68 78 66 56 67 40Z') + line('M24 77V90M72 77V90', c[2], 2.6),
  phones: (c) => `<path d="M22 54V44C22 12 74 12 74 44V54" fill="none" stroke="${c[0]}" stroke-width="8"/>` + p('M12 48 30 46 32 76 14 78ZM66 46 84 48 82 78 64 76Z', c[1]) + p('M26 47 34 48 35 75 28 76ZM62 48 70 47 68 76 61 75Z', c[2]) + sh('M76 47 84 48 82 78 72 77Z'),
  bandana: (c) => p('M16 48C22 20 74 20 80 48L70 58C56 52 40 52 26 58Z', c[0]) + p('M76 48 92 58 84 62 90 74 74 58Z', c[0]) + [[34, 38], [48, 33], [62, 38], [42, 47], [55, 47]].map(([x, y]) => p(`M${x} ${y - 4}L${x + 4} ${y} ${x} ${y + 4} ${x - 4} ${y}Z`, c[1])).join('') + sh('M62 28C74 33 78 40 80 48L70 58 60 54Z') + line('M18 48Q48 38 78 48', c[1], 1.6),
  // ---- shoes ----
  skate: (c) => SHOE(c, 11) + p('M11 38 34 34 38 43 13 47Z', c[1]) + MARK(28, 59, c[1], c[2]) + line('M36 41 46 37M41 47 51 43M47 53 57 48', '#fff1d6', 3.4),
  runner: (c) => SHOE(c, 9) + p('M12 38 34 35 39 41 20 70H9Z', c[1]) + p('M39 41 47 50 34 70H20Z', c[2]) + p('M9 74 89 74 86 81 62 79 40 83 10 81Z', c[1]) + line('M38 42 48 38M43 48 53 44', '#1e1b45', 2.6),
  high: (c) => p('M14 12 40 10 42 40 14 44Z', c[0]) + SHOE([c[0], c[1], c[2]], 9) + p('M66 56 80 58C87 60 89 66 88 71H64Z', c[2]) + p('M14 16 40 14 40.5 21 14 23Z', c[1]) + MARK(28, 40, c[1], c[2]) + line('M37 26 45 24M38 33 46 31M41 41 51 37', '#fff1d6', 3) + sh('M34 11 40 10 42 40 36 38Z'),
  clogs: (c) => p('M22 10 46 9 48 44 24 48Z', c[1]) + line('M23 18 46 17M23 25 47 24', c[2], 3) + p('M10 60C20 40 74 40 88 64V74H10Z', c[0]) + `<g fill="#1e1b45" opacity=".35"><circle cx="60" cy="56" r="2.6"/><circle cx="70" cy="59" r="2.6"/><circle cx="65" cy="64" r="2.6"/></g>` + p('M8 72H89V80C70 84 24 84 8 80Z', c[0]) + line('M8 73H89', '#1e1b45', 1.4) + p('M12 54 40 48 42 54 13 61Z', c[2]) + sh('M64 47C78 51 85 57 88 64L89 80 66 82Z'),
  slides: (c) => p('M8 64H90V76C70 82 26 82 8 76Z', c[0]) + p('M34 62C38 38 70 38 78 62L72 70H36Z', c[1]) + word(56, 62, 12, c[2], '跳') + sh('M66 45C73 49 76 55 78 62L90 64V76L66 79 70 66Z'),
  // ---- extras ----
  cross: (c) => line('M20 60C20 0 76 0 78 56', c[1], 4.5) + p('M16 46H72L75 80H13Z', c[0]) + p('M16 46H72L73 58H15Z', c[2] || '#fff1d6', 'opacity=".5"') + p('M38 54H50V63H38Z', '#1e1b45') + sh('M60 46H72L75 80H58Z') + line('M70 70 82 78', '#1e1b45', 2) + `<circle cx="84" cy="82" r="6" fill="#e8447a"/>`,
  sling: (c) => line('M14 16 84 74', c[1], 5) + p('M26 34C40 20 76 44 78 66 70 80 32 66 26 34Z', c[0]) + line('M34 38C48 36 66 50 72 64', c[2] || '#ffd56b', 3) + sh('M66 48C74 55 78 62 78 66 72 77 52 72 40 60 58 66 66 60 66 48Z'),
  waist: (c) => line('M4 38Q48 56 92 38', c[1], 7) + p('M22 40H74L70 70C56 78 40 78 26 70Z', c[0]) + line('M28 50H68', c[2] || '#ffd56b', 3) + p('M64 50H70V58H64Z', c[2] || '#ffd56b') + sh('M62 40H74L70 70C66 73 62 74 58 75Z'),
  charms: (c) => `<circle cx="48" cy="18" r="10" fill="none" stroke="#7d7894" stroke-width="4"/>` + line('M44 27 28 50M48 28V58M52 27 70 46', '#7d7894', 2.4) + `<circle cx="25" cy="60" r="12" fill="${c[0]}"/>` + line('M15 57Q20 53 25 57T35 56M14.5 64Q20 60 25 64T36 63', c[2] || '#ffd56b', 2.8) + p('M38 84 39 62 44 67H53L58 62 59 84Z', c[1]) + p('M61 52A12 12 0 0 1 85 50Z', '#e8447a') + p('M61 55 85 53A12 12 0 0 1 61 55Z', '#fff1d6'),
  specs: (c) => `<circle cx="27" cy="50" r="17" fill="${c[1]}" stroke="${c[0]}" stroke-width="5"/><circle cx="69" cy="50" r="17" fill="${c[1]}" stroke="${c[0]}" stroke-width="5"/>` + line('M43 46Q48 41 53 46', c[0], 5) + p('M17 46 28 37 31 40 19 51ZM59 46 70 37 73 40 61 51Z', '#fff', 'opacity=".7"'),
  bands: (c) => p('M14 32 44 28 46 62 16 66Z', c[0]) + p('M50 38 80 34 82 68 52 72Z', c[1]) + p('M15 42 45 38 45.5 46 15.5 50Z', c[1]) + word(66, 59, 15, c[0], '8', 'Risky') + sh('M36 29 44 28 46 62 38 63ZM72 35 80 34 82 68 74 69Z'),
  // ---- hair: one big mass, two values, a flat streak of shine ----
  fringe: (c) => p('M14 60C8 22 28 10 48 10S88 20 84 56L78 74 74 50 66 52 62 40 54 50 46 38 38 51 30 41 25 54 22 72Z', c[0]) + p('M62 14C82 20 88 38 84 56L78 74 74 50 66 52C70 36 68 24 62 14Z', c[1]) + p('M26 26 42 17 44 21 28 31Z', '#fff', 'opacity=".45"'),
  curtain: (c) => p('M16 88C8 40 20 10 48 10S88 38 80 88L68 84 71 42 48 24 26 42 29 86Z', c[0]) + p('M60 12C84 22 88 56 80 88L68 84 71 42 56 30Z', c[1]) + p('M20 50 24 32 28 33 25 52Z', '#fff', 'opacity=".45"'),
  bowl: (c) => p('M12 74C2 26 26 12 48 12S94 26 84 74L74 70 72 50C58 45 38 45 24 50L22 70Z', c[0]) + p('M64 15C88 25 92 46 84 74L74 70 72 50 68 49C73 36 71 24 64 15Z', c[1]) + p('M24 30 40 20 43 24 27 35Z', '#fff', 'opacity=".4"'),
  halfbun: (c) => `<circle cx="50" cy="15" r="11" fill="${c[0]}"/>` + p('M18 82C10 46 22 24 48 24S86 44 78 82L69 74 70 50 58 42 34 44 27 52 28 76Z', c[0]) + p('M60 26C82 34 84 58 78 82L69 74 70 50 58 42Z', c[1]) + p('M44 24 58 22 57 27 44 29Z', '#e8447a'),
  buzz: (c) => p('M20 50C18 26 32 16 48 16S78 26 76 50L70 44C58 38 38 38 26 44Z', c[0]) + p('M60 18C74 24 78 38 76 50L70 44 64 41C67 32 65 24 60 18Z', c[1]) + p('M60 24 66 40 63 41 57 25Z', '#fff1d6'),
}; // prettier-ignore
/** one simple shape for the category list, and for pieces nobody has drawn yet */
const ICON = {
  hair: (c) => DRAW.fringe(c),
  hat: (c) => DRAW.bucket(c),
  top: (c) => top([c[0], c[1], c[2]], 'none', 'long sleeve'),
  bottom: (c) => DRAW.parachute(c),
  shoes: (c) => DRAW.skate(c),
  extra: (c) => DRAW.cross(c),
  face: (c) => p('M22 18C38 10 62 12 74 22L77 46C78 62 64 80 52 84 38 84 24 70 21 50Z', '#f7b592') + p('M62 15 74 22 77 46C78 62 64 80 52 84 64 64 68 38 62 15Z', '#ee6f7c') + p('M27 55 50 51 73 53 72 62 50 60 27 63Z', '#f0517d', 'opacity=".6"') + '<ellipse cx="37" cy="45" rx="4.2" ry="8" fill="#2a1522"/><ellipse cx="60" cy="45" rx="4.2" ry="8" fill="#2a1522"/>' + p('M28 39 41 34 43 38 32 42ZM53 38 56 34 70 38 65 42Z', '#2a1522') + p('M29 27 42 24 42 29 30 31ZM54 23 67 27 66 31 54 28Z', '#2a1522') + p('M46 52 53 54 47 58Z', '#d9485f') + p('M38 65 62 63C60 73 52 77 46 75Z', '#7d1f3c') + p('M40 65.5 60 64 58 69 43 70Z', '#fff1d6'),
  // a mitten block with pointed fingers
  skin: (c) => p('M30 90 28 60 14 42 20 36 32 46 30 14 37 11 43 40 47 8 54 8 54 41 62 14 69 17 64 48 72 36 78 40 68 66 62 90Z', c[0]) + p('M69 17 64 48 72 36 78 40 68 66 62 90H50L56 60 62 14Z', '#ef5a7e', 'opacity=".75"'),
  // narrow shoulders, short body, trousers that stack
  body: (c) => p('M39 13C39 5 57 5 57 13L59 17H37Z', '#ffd56b') + p('M40 17H56L54 27 48 31 42 27Z', '#f3b48e') + p('M39 31H57L64 37 69 55 63 57 59 46 59 57H37L37 46 32 56 27 53 33 37Z', c[2] || '#fff1d6') + p('M37 56H59L66 84H51L48 66 45 84H30Z', c[0]) + p('M28 83H45V90H27ZM51 83H68L70 90H51Z', c[1]) + sh('M54 31 64 37 69 55 63 57 59 46 59 56 66 84 70 90H58Z'),
}; // prettier-ignore
export function draw(slot, item, look = {}, colors) {
  const on = slot === 'extra' ? null : look[slot]?.id === item?.id ? look[slot] : null,
    H = look.hair || {},
    c = colors || (slot === 'hair' ? [H.color || '#4a2747', H.tip || '#e8447a'] : on?.colors || item?.colors || []),
    f = (item && DRAW[item.id]) || ICON[slot] || ICON.extra,
    opts = { print: on?.print || item?.options?.print?.[0], under: on?.under || item?.options?.under?.[0] };
  const C = [c[0] || '#f2552c', c[1] || '#1e1b45', c[2]];
  return `<svg viewBox="0 0 96 96" aria-hidden="true" style="isolation:isolate">${f(C, opts)}</svg>`;
}
const UNDER = ['none', 'long sleeve'],
  FIT = [0.4, 0, 1, 'Cropped to long'],
  WIDE = [0.7, 0, 1, 'Slim to huge'],
  it = (id, name, ways, options) => ({ id, name, colors: ways[0], ways, ...(options ? { options } : {}) });
const W = '#fff1d6', K = '#1e1b45', O = '#f2552c', Y = '#ffd56b', G = '#6b6428', B = '#3f4bd1', P = '#e8447a', L = '#b9a5e8', M = '#8fe3cf', S = '#8fd0ee', D = '#3f7fc4', V = '#4a2747', F = '#1f3330', N = '#7d7894'; // prettier-ignore
export const SAMPLE = {
  top: [
    it('risky', 'Risky ball tee', [['#ffffff', O, Y], [K, P, W], [M, B, W]], { print: ['ball', 'cat', 'bound', 'none'], under: ['long sleeve', 'none'], fit: FIT }),
    it('bounce', 'Bounce Club tee', [[K, P, K], ['#ffffff', B, W], [O, W, O]], { print: ['jump', 'bound', 'ball', 'none'], under: UNDER, fit: FIT }),
    it('football', 'Kevin 8 shirt', [[O, W, K], [B, Y, W], [W, O, F]], { print: ['8', 'capsule', 'none'], under: ['long sleeve', 'none'], fit: [0.8, 0, 1, 'Cropped to long'] }),
    it('cat', 'Night cat tee', [[L, K, Y], [Y, V, W], ['#ffffff', K, Y]], { print: ['cat', 'jump', 'none'], under: UNDER, fit: FIT }),
    it('hoodie', 'Heavy hoodie', [[G, F, W], [N, K, O], [P, V, W]], { fit: FIT }),
    it('vest', 'Work vest', [['#c9a07a', '#8a4a34', O], [F, K, Y], [S, D, W]], { under: ['long sleeve', 'none'] }),
    it('coach', 'Coach jacket', [[K, B, Y], [F, K, O], [O, V, W]], { fit: FIT }),
    it('track', 'Nylon track top', [[B, S, W], [V, P, Y], [F, M, O]], { fit: FIT }),
  ],
  bottom: [
    it('parachute', 'Parachute trousers', [[G, F, Y], [N, K, O], [W, N, P]], { width: WIDE }),
    it('denim', 'Carpenter denim', [[D, K, S], [K, N, W], [S, D, W]], { width: WIDE }),
    it('cargo', 'Wide cargos', [['#c9a07a', '#8a4a34', W], [G, F, W], [K, N, W]], { width: WIDE }),
    it('cutoff', 'Cut-off wides', [[W, N, B], [K, N, O], [L, V, P]], { width: WIDE }),
    it('mesh', 'Long mesh shorts', [[O, K, W], [B, Y, W], [K, P, W]]),
    it('snap', 'Side-snap trousers', [[K, O, W], [F, M, W], [V, L, Y]], { width: WIDE }),
  ],
  shoes: [
    it('skate', 'Fat skate shoes', [['#ffffff', N, W], [K, O, W], [G, Y, W]]),
    it('high', 'High-tops', [[B, Y, W], [O, K, W], [K, P, W]]),
    it('runner', 'Runners', [['#ffffff', P, L], [M, B, W], [Y, O, W]]),
    it('clogs', 'Clogs with socks', [[M, W, O], [K, Y, P], ['#c9a07a', W, B]]),
    it('slides', 'Pool slides', [[K, P, W], [W, B, W], [O, K, Y]]),
  ],
  hat: [
    { id: 'none', name: 'Nothing', colors: [] },
    it('beanie', 'Fisherman beanie', [[Y, '#f7a63f'], [O, '#d13048'], [F, '#4f7a4a']]),
    it('bucket', 'Bucket hat', [['#ffffff', O, P], [K, S, Y], [L, V, O]]),
    it('five', 'Five-panel', [[O, W, K], [F, M, K], [B, S, Y]]),
    it('earflap', 'Earflap cap', [[V, W, O], [K, L, Y], [G, W, O]]),
    it('phones', 'Headphones', [[K, O, W], [W, L, K], [N, M, K]]),
    it('bandana', 'Bandana', [[P, W], [K, Y], [B, W]]),
  ],
  hair: [
    { id: 'fringe', name: 'Black fringe' },
    { id: 'curtain', name: 'Curtain' },
    { id: 'bowl', name: 'Bowl cut' },
    { id: 'halfbun', name: 'Half bun' },
    { id: 'buzz', name: 'Buzz and line' },
  ],
  extra: [
    it('cross', 'Crossbody', [[O, F, Y], [M, W, K], [K, P, Y]]),
    it('sling', 'Low sling', [[K, G, O], [L, K, Y], [S, B, W]]),
    it('waist', 'Waist bag', [[F, K, Y], [P, V, W], [Y, K, O]]),
    it('charms', 'Keychains', [[O, K, Y], [P, B, W], [M, V, W]]),
    it('specs', 'Tinted glasses', [[Y, '#f7a63f'], [K, P], [W, S]]),
    it('bands', 'Wrist bands', [[B, W], [O, Y], [K, P]]),
  ],
}; // prettier-ignore
export const sampleLook = () => ({
  seed: 1,
  height: 1,
  build: 0.5,
  skin: '#f3b48e',
  face: {},
  hair: { style: 'fringe', color: '#1e1b45', tip: '#4a2747' },
  hat: { id: 'beanie', colors: [Y, '#f7a63f'] },
  top: { id: 'risky', colors: ['#ffffff', O, Y], print: 'ball', under: 'long sleeve', fit: 0.4 },
  bottom: { id: 'parachute', colors: [G, F, Y], width: 0.7 },
  shoes: { id: 'skate', colors: ['#ffffff', N, W] },
  extra: [{ id: 'cross', colors: [O, F, Y] }],
});
