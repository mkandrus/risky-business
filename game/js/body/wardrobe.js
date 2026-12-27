// Everything a person can wear or be, and the four people of the game. Plain data: the customizer is drawn from this.
// colors: the areas you can recolour, with their first colours. piece: which sculpted form it uses.
import { BROWS, EYES, MOUTHS, RESTS } from './face.js';
import { build, PARTS, SHAPES } from './rig.js';
import { BONES, HEIGHT, INDEX } from '../anim/skeleton.js';
import { TOWN } from './town.js';
export const SKINS = {
  // base: lit skin. blush: ears, elbows, knuckles. flushed: the band across nose and cheeks. line: soft drawn lines.
  // edge: the line of the mouth. mouth: inside it. lash: eyes and lids
  porcelain: {
    name: 'Porcelain',
    base: '#fdd2b4',
    blush: '#ff8d80',
    nose: '#feb59e',
    flushed: '#ff8a94',
    tip: '#f97c86',
    nail: '#ffe6d6',
    line: '#d8606a',
    edge: '#8c2a3e',
    lip: '#f0626a',
    mouth: '#6e1833',
    lash: '#2c1722',
  },
  peach: {
    name: 'Peach',
    base: '#fbbf97',
    blush: '#fb7568',
    nose: '#fba083',
    flushed: '#fd7780',
    tip: '#f4696f',
    nail: '#ffdcc4',
    line: '#c94f57',
    edge: '#7c2136',
    lip: '#ea4f58',
    mouth: '#64142e',
    lash: '#28131d',
  },
  honey: {
    name: 'Honey',
    base: '#e9a26c',
    blush: '#e65f4c',
    nose: '#e8865f',
    flushed: '#e76654',
    tip: '#d75546',
    nail: '#f8caa4',
    line: '#aa3f45',
    edge: '#6a1b2d',
    lip: '#d8464a',
    mouth: '#561028',
    lash: '#241018',
  },
  amber: {
    name: 'Amber',
    base: '#cc7c4a',
    blush: '#cf4a3c',
    nose: '#cd6744',
    flushed: '#d14e40',
    tip: '#bd4238',
    nail: '#eab084',
    line: '#8a2f38',
    edge: '#541526',
    lip: '#bb3a40',
    mouth: '#460c22',
    lash: '#1e0c14',
  },
  umber: {
    name: 'Umber',
    base: '#9c5536',
    blush: '#b23c38',
    nose: '#a54b37',
    flushed: '#b4403c',
    tip: '#a03734',
    nail: '#cd8f6a',
    line: '#642330',
    edge: '#3f0e1f',
    lip: '#9c3039',
    mouth: '#38081c',
    lash: '#180810',
  },
  cacao: {
    name: 'Cacao',
    base: '#6f3a2c',
    blush: '#93313a',
    nose: '#7e3632',
    flushed: '#95343c',
    tip: '#822a34',
    nail: '#aa6e56',
    line: '#451824',
    edge: '#2c0917',
    lip: '#7c2833',
    mouth: '#280514',
    lash: '#12060c',
  },
};
const num = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
  hex = (a) =>
    '#' +
    a
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join(''),
  bright = (h) => num(h).reduce((s, v, i) => s + v * [0.3, 0.55, 0.15][i], 0),
  mixed = new Map();
/** every tone a skin needs, from its name, or from just one colour ('#e9b48f'): the rest is worked out from the two nearest skins */
export function skinOf(s) {
  if (typeof s === 'object' && s) return { ...skinOf(s.base || 'peach'), ...s };
  if (SKINS[s]) return SKINS[s];
  if (!/^#[0-9a-f]{6}$/i.test(s || '')) return SKINS.peach;
  if (mixed.has(s)) return mixed.get(s);
  const L = Object.values(SKINS),
    b = bright(s);
  let i = 0;
  while (i < L.length - 2 && b < bright(L[i + 1].base)) i++;
  const [A, B] = [L[i], L[i + 1]],
    k = Math.max(0, Math.min(1, (bright(A.base) - b) / (bright(A.base) - bright(B.base)))),
    o = { name: s, base: s },
    own = num(s);
  for (const n in A) {
    if (n === 'name' || n === 'base') continue;
    const near = num(A[n]).map((v, q) => v + (num(B[n])[q] - v) * k),
      ref = num(A.base).map((v, q) => v + (num(B.base)[q] - v) * k);
    // keep a little of what makes this skin its own
    o[n] = hex(near.map((v, q) => v + (own[q] - ref[q]) * 0.5));
  }
  mixed.set(s, o);
  return o;
}
const item = (id, name, colors, o = {}) => ({ id, name, piece: id, colors, ...o });
const PRINT = { print: ['risky', 'none'] };
export const WARDROBE = {
  hair: [
    { id: 'chop', name: 'Chopped fringe', piece: 'chop' },
    { id: 'waves', name: 'Short waves', piece: 'waves' },
    { id: 'curtain', name: 'Long, curtain fringe', piece: 'curtain' },
    { id: 'sleek', name: 'Long and straight', piece: 'sleek' },
    { id: 'loose', name: 'Long loose waves', piece: 'loose' },
    { id: 'drape', name: 'Long, parted, falling wide', piece: 'drape' },
    { id: 'shag', name: 'Long shag, heavy fringe', piece: 'shag' },
    { id: 'bob', name: 'Bob, full fringe', piece: 'bob' },
    { id: 'tot', name: 'Soft, curling ends', piece: 'tot' },
    { id: 'gust', name: 'Short, windswept', piece: 'gust' },
    { id: 'mop', name: 'Short and curly', piece: 'mop' },
    { id: 'comb', name: 'Combed back', piece: 'comb' },
    { id: 'lob', name: 'To the collarbone, blow-dried', piece: 'lob' },
    { id: 'flow', name: 'Long and full, a loose wave', piece: 'flow' },
    { id: 'fuzz', name: 'Baby fuzz', piece: 'fuzz' },
    { id: 'ebb', name: 'Combed back, thin on top', piece: 'ebb' },
    { id: 'fringe', name: 'Long loose fringe', piece: 'fringe' },
    { id: 'honey', name: 'Long, with darker roots', piece: 'honey' },
    { id: 'pixie', name: 'Short pixie, side-swept', piece: 'pixie' },
    { id: 'shortcrop', name: 'Short neat crop', piece: 'shortcrop' },
    { id: 'backflow', name: 'Wavy back flow', piece: 'backflow' },
    { id: 'none', name: 'Shaved' },
  ],
  // print: which drawing. inks: its colours. number, word: what it says
  top: [
    item(
      'tee',
      'Boxy print tee, long sleeve under',
      { main: '#fff4e0', trim: '#fff4e0', under: '#8b96ad', stripe: null },
      { print: 'risky', inks: ['#2a1a2c', '#f2552c', '#ffc23d'], options: PRINT },
    ),
    item(
      'hoodie',
      'Zip hoodie, open over a tee',
      {
        main: '#4a4757',
        pocket: '#535061',
        rib: '#3c3948',
        zip: '#d9d3e6',
        tee: '#fff6ea',
        collar: '#f3e6d8',
        string: '#fff6ea',
      },
      { print: 'none', inks: ['#8d86ad', '#4a4757', '#c9c2e6'], options: PRINT },
    ),
    item(
      'short',
      'Tee',
      { main: '#e8332f', trim: '#cf2430' },
      { print: 'crane', inks: ['#ff8a3c', '#ffd56b', '#fff6ea'], options: PRINT },
    ),
    item(
      'chore',
      'Chore jacket over a checked shirt',
      {
        main: '#2450d8',
        pocket: '#3a66ea',
        cuff: '#a9c1ff',
        lining: '#a9c1ff',
        tee: '#f7f3ea',
        collar: '#fffaf0',
        lapel: '#3a66ea',
        button: '#fff4e0',
      },
      {
        print: 'check',
        inks: ['#fffaf0', '#8fb0ee', '#2c57c4'],
        options: { print: ['check', 'none'] },
        more: ['chore-in', 'chore-co', 'chore-bits'],
      },
    ),
    item(
      'shell',
      'Rain shell over a hoodie',
      {
        main: '#22305e',
        lapel: '#2f4078',
        zip: '#ff7a3c',
        tee: '#e6d9c2',
        rib: '#d3c4a9',
        string: '#fff8ea',
        lining: '#3b4f92',
      },
      { more: ['shell-in', 'shell-co', 'shell-bits'] },
    ),
    item(
      'wind',
      'Windbreaker over a polo',
      {
        main: '#1f9e8c',
        band: '#fff4dc',
        rib: '#17786d',
        zip: '#fff4dc',
        lapel: '#2bb5a1',
        tee: '#f8dc7a',
        collar: '#fff0b0',
        button: '#fffaf0',
        lining: '#17786d',
      },
      { more: ['wind-in', 'wind-co', 'wind-bits'] },
    ),
    item(
      'block',
      'Windbreaker in blocks over a tee',
      {
        main: '#c8202e',
        band: '#1f2350',
        low: '#efe6d3',
        rib: '#e2d7c1',
        zip: '#a3182a',
        lapel: '#1f2350',
        lining: '#1f2350',
        tee: '#dcdae0',
        collar: '#2a2c4c',
      },
      {
        print: 'pair',
        inks: ['#4d3a8c', '#d63a72', '#fff6ea', '#dcdae0'],
        options: { print: ['pair', 'none'] },
        more: ['block-in', 'block-co'],
      },
    ),
    item(
      'bomber',
      'Satin bomber over a printed shirt',
      {
        main: '#a3203f',
        sheen: '#de5a6e',
        rib: '#7c1733',
        lining: '#f0b48c',
        line: '#f6e3cf',
        zip: '#f0c987',
        tee: '#fffaf2',
        collar: '#fffaf2',
      },
      {
        print: 'posy',
        inks: ['#2a2f5c', '#c23a55', '#fffaf2'],
        options: { print: ['posy', 'none'] },
        more: ['bomber-in', 'bomber-co'],
      },
    ),
    item('dye', 'Tie-dye tee', {
      main: '#c22a5c',
      dark: '#6d1f56',
      light: '#ff6a7d',
      heart: '#ffb63d',
      trim: '#a81f50',
    }),
    item(
      'bowl',
      'Bowling shirt, open over a tee',
      {
        main: '#7a4fc0',
        panel: '#cdb8f2',
        cuff: '#cdb8f2',
        lapel: '#6a42ad',
        tee: '#fff6ea',
        collar: '#f3e6d8',
      },
      { print: 'roller', inks: ['#f4ecff', '#f2632c', '#ffd56b'], options: PRINT },
    ),
    item(
      'stadium',
      'Team jacket in satin, open over a tee',
      {
        main: '#fb4f14',
        yoke: '#0a2343',
        line: '#fff6ea',
        rib: '#0a2343',
        band: '#fb4f14',
        sheen: '#ff8a4e',
        gleam: '#2b4d80',
        lining: '#0a2343',
        snap: '#fff6ea',
        tee: '#fffaf2',
        collar: '#f3e9dc',
      },
      {
        print: 'horse',
        inks: ['#fff6ea', '#0a2343', '#ffc23d', '#0a2343'],
        options: { print: ['horse', 'none'] },
        more: ['stadium-in', 'stadium-co', 'stadium-bits'],
      },
    ),
    item(
      'jersey',
      'Football jersey',
      { main: '#0f8f5c', cuff: '#fff1d6', trim: '#fff1d6' },
      {
        print: 'striker',
        inks: ['#21ad75', '#f2b13c', '#fff1d6', '#fff8ea', '#0f8f5c'],
        options: { print: ['striker', 'none'] },
      },
    ),
    item(
      'racer',
      'Cropped track jacket over a tee',
      {
        main: '#8a4fe0',
        stripe: '#fff1d6',
        rib: '#6a37b8',
        zip: '#fff1d6',
        line: '#fff1d6',
        lining: '#6a37b8',
        tee: '#f2a922',
        collar: '#dd9314',
      },
      {
        print: 'pocketball',
        inks: ['#8a4fe0', '#fff1d6', '#f2a922'],
        options: { print: ['pocketball', 'none'] },
        more: ['racer-in', 'racer-co'],
      },
    ),
    item(
      'romper',
      'Romper with anchors',
      { main: '#e23b50', trim: '#cf2c43', cuff: '#cf2c43', pocket: '#e94c5f', button: '#3a2430' },
      {
        print: 'anchors',
        inks: ['#1f2a5c'],
        options: { print: ['anchors', 'none'] },
        more: ['romper-bits'],
      },
    ),
    item('jumper', 'Striped jumper', { main: '#2fb7b0', stripe: '#221f2e', rib: '#221f2e', trim: '#221f2e' }),
    item('rugby', 'Rugby shirt', {
      main: '#1f7a55',
      stripe: '#fff1d6',
      cuff: '#fff1d6',
      trim: '#fff8ea',
      placket: '#fff8ea',
      button: '#1f7a55',
    }),
    item(
      'polo',
      'Polo',
      { main: '#1d1f2b', collar: '#2a2e42', placket: '#262a3c', cuff: '#262a3c', button: '#5b5a68', sheen: '#30364e' },
      { more: ['polo-co', 'polo-bits'] },
    ),
    item('close', 'Close top, long sleeves', { main: '#2a2936', trim: '#35344a', sheen: '#43425c', band: '#56546e' }),
    item(
      'sweat',
      'Cat sweatshirt',
      { main: '#5a4c55', band: '#d8292f', rib: '#514450', trim: '#514450' },
      { print: 'cat', inks: ['#e0262c', '#2a1a22', '#f4ecc0'], options: { print: ['cat', 'none'] } },
    ),
    item(
      'oxford',
      'Striped shirt, sleeves rolled',
      {
        main: '#c3d4f4',
        stripe: '#8eabe2',
        collar: '#d6e2f9',
        placket: '#d0ddf7',
        cuff: '#aec4ee',
        tee: '#fffaf2',
        button: '#fbfaf6',
      },
      { more: ['oxford-co', 'oxford-bits'] },
    ),
    item(
      'pullover',
      'Big pullover hoodie, printed',
      { main: '#262430', pocket: '#32303d', belly: '#32303d', rib: '#1a1920', collar: '#3d3a4a', string: '#e9e2d6' },
      { print: 'private', options: { print: ['private', 'none'] } },
    ),
    item('knit', 'Fuzzy jumper in wide stripes', {
      main: '#ff8a2a',
      stripe: '#ffd83d',
      soft: '#ffb12f',
      rib: '#ff8a2a',
      trim: '#ff9d2e',
    }),
    item(
      'airy',
      'Blouse',
      { main: '#f3f1ee', collar: '#fffdf9', trim: '#fffdf9', cuff: '#fffdf9', seam: '#cfc8dc' },
      { more: ['airy-co'] },
    ),
    item('tank', 'Sleeveless tank top', { main: '#7b7c6e', trim: '#6d6e61' }),
  ],
  bottom: [
    item('stack', 'Stacked wides', {
      main: '#6b9648',
      pocket: '#78a353',
      flap: '#82ac5c',
      button: '#ffc23d',
      seam: '#3b6d4d',
    }),
    item('cargo', 'Big pocket cargos', {
      main: '#2f9e78',
      pocket: '#3aac86',
      flap: '#44b892',
      button: '#fff1d6',
      seam: '#1f6d5c',
    }),
    item('jeans', 'Wide jeans', { main: '#3d4f9e', pocket: '#475bab', seam: '#e8a254' }),
    item('pleated', 'Pleated trousers', { main: '#f3e6cb', pocket: '#eadbbb', seam: '#cdb78e' }),
    item('sail', 'Very wide trousers', { main: '#5a3427', pocket: '#663d2f', seam: '#7d5140' }),
    // a romper has its own legs
    item('none', 'None', {}, { piece: null }),
    item('taper', 'Tapered trousers, drawn in', { main: '#b7ab97', seam: '#978a76' }),
    item('track', 'Track trousers', { main: '#262f63', stripe: '#fff4dc', seam: '#3a4582' }),
    item('flare', 'Flares', { main: '#3f3d49', pocket: '#494755', seam: '#5b5868' }),
    item('plain', 'Soft trousers', { main: '#3a62c4', seam: '#2d4ea6' }),
    item('crop', 'Cropped skate trousers', { main: '#2b2732', pocket: '#35303e', seam: '#f3efe6' }),
    item('barrel', 'Barrel jeans', { main: '#34303c', pocket: '#3e3947', seam: '#a89cc4' }),
    item('slim', 'Slim jeans', { main: '#7c8494', pocket: '#878fa0', seam: '#d9dee8' }),
    item('turnup', 'Straight jeans, turned up', {
      main: '#5b86cf',
      cuff: '#b9d2ee',
      pocket: '#6892d8',
      seam: '#f0b45e',
    }),
    item('chute', 'Parachute trousers', {
      main: '#8d86ad',
      cuff: '#726b92',
      toggle: '#2f2b3a',
      seam: '#6c658c',
      zip: '#2f2b3a',
    }),
    item('belted', 'Straight jeans and a belt', {
      main: '#6f747c',
      fade: '#828891',
      pocket: '#777d86',
      seam: '#484c58',
      belt: '#2a232b',
      buckle: '#7d808c',
    }),
    item('charms', 'Very wide jeans with charms', {
      main: '#6f86b8',
      fade: '#93a8d2',
      pocket: '#7a90c0',
      seam: '#4a5d8e',
      heart: '#f2b8d2',
      lace: '#f6f1ea',
      bead: '#ee7fb0',
      pearl: '#f3e9f4',
      mint: '#7fd8bd',
      sun: '#f6cf52',
    }),
    item('quilt', 'Balloon trousers in four cloths', {
      main: '#8a2a2c',
      left: '#3f7096',
      side: '#46444f',
      flap: '#25222c',
      seam: '#3a2530',
      cord: '#efe8dc',
    }),
    item('canvas', 'Old canvas trousers', { main: '#2f3044', fade: '#454761', pocket: '#363850', seam: '#1f2030' }),
    item('worker', 'Work trousers', { main: '#2f3468', patch: '#363c76', seam: '#20244c', cord: '#d9d2c4' }),
    item('panel', 'Narrow trousers, glossy sides', { main: '#24222e', side: '#4e4d68', seam: '#3f3d54' }),
    item('narrow', 'Narrow trousers', { main: '#24232e', seam: '#34324a', crease: '#3d3b52' }),
    item('shorts', 'Knee shorts', { main: '#1f1e26', seam: '#32303c' }),
    item('kneeskirt', 'Knee-length skirt', { main: '#1e1d24', seam: '#2e2c36' }),
  ],
  shoes: [
    item('fat', 'Fat skate shoes', {
      main: '#fff4e4',
      toe: '#ffe9cc',
      side: '#f2552c',
      heel: '#f2552c',
      tongue: '#ffc23d',
      sole: '#fffaf0',
      line: '#2a1a2c',
      lace: '#f2552c',
      sock: '#fff4e4',
    }),
    item('moc', 'Moccasins', {
      main: '#c98f52',
      saddle: '#b67c41',
      apron: '#d9a468',
      sole: '#f6e6c8',
      sock: '#2450d8',
    }),
    item('bootie', 'Soft booties', { main: '#24305f', sole: '#3a4a8a', cuff: '#1a2349' }),
    item('boot', 'Lace-up boots', {
      main: '#2a2530',
      toe: '#352f3d',
      sole: '#1d1922',
      line: '#e8c24a',
      tab: '#e8c24a',
      lace: '#4a4356',
    }),
    item('runner', 'Fat runners', {
      main: '#f2a83c',
      toe: '#dd8a2a',
      heel: '#dd8a2a',
      side: '#fff4e0',
      tongue: '#ffd27a',
      sole: '#fff6e8',
      gum: '#c9713a',
      lace: '#fff4e0',
      sock: '#fff4e4',
    }),
    item('sandal', 'Sandals', { main: '#7a4d34', strap: '#6b402a', sole: '#d9c5a8' }),
  ],
  glasses: [
    item('round', 'Round frames', { main: '#e6d9cf', glint: '#fffdf6' }, { piece: 'glasses-round' }),
    item('square', 'Square frames', { main: '#1f1a24', glint: '#5b5468' }, { piece: 'glasses-square' }),
    item('sunnies', 'Sunglasses', { main: '#1d1c24', lens: '#1f6ae0', glint: '#8fd2ff' }, { piece: 'glasses-sunnies' }),
  ],
  hat: [
    item('cap', 'Cap', {
      main: '#2b4fd8',
      brim: '#2446c4',
      logo: '#fff6e6',
      wave: '#2b4fd8',
      button: '#2446c4',
      seam: '#1d3aa6',
    }),
    item('capback', 'Cap, backwards', {
      main: '#2b4fd8',
      brim: '#2446c4',
      logo: '#fff6e6',
      button: '#2446c4',
      seam: '#1d3aa6',
    }),
    item('fisher', 'Fisherman beanie', { main: '#f0c42c', cuff: '#f8d244', rib: '#c8962a', tag: '#2a1a2c' }),
  ],
  extra: [
    item('pendant', 'Garnet pendant', { main: '#e8b04c', stone: '#c01c44' }, { pieces: ['pendant'] }),
    item(
      'sling',
      'Low sling',
      { strap: '#2f7a4b', main: '#f2552c', lid: '#ff7142', clip: '#ffd56b', charm: '#ff6f9c' },
      { pieces: ['strap', 'pouch'] },
    ),
    item(
      'hipbag',
      'Shoulder bag',
      { main: '#262530', pocket: '#34344a', strap: '#1f1e28', zip: '#8b8a9c' },
      { pieces: ['bagstrap', 'hipbag'] },
    ),
    item('locket', 'Round pendant', { main: '#4a4350', stone: '#1b1a26' }, { pieces: ['locket'] }),
    item(
      'shades',
      'Sunglasses, pushed up',
      { main: '#1b1a24', lens: '#2c2b3c', glint: '#8f8cab' },
      { pieces: ['shades'] },
    ),
    item(
      'tie',
      'Necktie',
      { main: '#1e1d26', knot: '#1e1d26', flower: '#e85b74', petal: '#fff4ea' },
      { pieces: ['tie'] },
    ),
    item('badge', 'Name badge', { main: '#1c1b22', text: '#f4f1ea' }, { pieces: ['badge'] }),
  ],
  // the face is drawn, so its choices are numbers and names in look.face
  face: {
    shape: Object.keys(SHAPES),
    eyes: Object.keys(EYES),
    brows: Object.keys(BROWS),
    nose: ['button', 'baby', 'child', 'soft', 'long', 'straight', 'broad', 'hook'],
    mouth: Object.keys(MOUTHS),
    rest: Object.keys(RESTS),
    beard: ['stubble', 'shadow', 'short', 'full', 'goatee', 'sideburns'],
    // numbers added to what the shape says, -1..1
    numbers: PARTS,
    toggles: ['freckles', 'plaster'],
    shadow: [null, '#e8447a', '#3f4bd1', '#8a5ac0', '#f2a03c'],
  },
  skin: Object.keys(SKINS),
  colors: [
    '#fff1d6',
    '#fff6ea',
    '#ffd56b',
    '#f2b632',
    '#ff7a59',
    '#f2552c',
    '#e8447a',
    '#ff9db0',
    '#b9a5e8',
    '#5b4a8f',
    '#3f4bd1',
    '#8fd0ee',
    '#8fe3cf',
    '#2f6b5e',
    '#8a8a4a',
    '#1f3330',
    '#33305e',
    '#1e1b45',
    '#4a2747',
    '#2a1a26',
  ],
  hairColors: [
    '#432a36',
    '#2b2440',
    '#5a3a2c',
    '#8a4a2a',
    '#c9713a',
    '#d9b27a',
    '#f0d9b8',
    '#a03a34',
    '#e8447a',
    '#5a7fd0',
    '#4f9c8c',
    '#8d8796',
  ],
};
/** what each haircut is like, for whoever draws it another way */
export const HAIR = {
  none: { ear: 'out', texture: 'straight', length: 0 },
  chop: { ear: 'out', texture: 'straight', length: 0.4 },
  waves: { ear: 'out', texture: 'wavy', length: 0.3 },
  // under: the hair falls over the ears
  curtain: { ear: 'under', texture: 'straight', length: 1 },
  sleek: { ear: 'under', texture: 'straight', length: 1 },
  loose: { ear: 'under', texture: 'wavy', length: 0.8 },
  drape: { ear: 'under', texture: 'straight', length: 0.8 },
  shag: { ear: 'under', texture: 'wavy', length: 0.6 },
  bob: { ear: 'under', texture: 'straight', length: 0.4 },
  tot: { ear: 'under', texture: 'wavy', length: 0.4 },
  gust: { ear: 'out', texture: 'wavy', length: 0.3 },
  mop: { ear: 'out', texture: 'wavy', length: 0.3 },
  comb: { ear: 'out', texture: 'straight', length: 0.3 },
  lob: { ear: 'under', texture: 'straight', length: 0.5 },
  flow: { ear: 'under', texture: 'wavy', length: 1 },
  fuzz: { ear: 'out', texture: 'straight', length: 0.05 },
  ebb: { ear: 'out', texture: 'straight', length: 0.3 },
  fringe: { ear: 'out', texture: 'straight', length: 0.4 },
  honey: { ear: 'under', texture: 'straight', length: 1 },
  pixie: { ear: 'out', texture: 'straight', length: 0.3 },
  shortcrop: { ear: 'out', texture: 'straight', length: 0.25 },
  backflow: { ear: 'out', texture: 'wavy', length: 0.55 },
};
const has = (list, id) => list?.find((i) => i.id === id);
export const find = (slot, id) => has(WARDROBE[slot], id) || has(TOWN[slot], id) || WARDROBE[slot][0] || {};
const YOU = {
  seed: 1,
  skin: 'peach',
  face: { eyes: 'tall', brows: 'thick', nose: 'button', mouth: 'plain', plaster: 1 },
  hair: { style: 'chop', color: '#2a1a2c' },
  top: { id: 'tee' },
  bottom: { id: 'stack' },
  shoes: { id: 'fat' },
  hat: { id: 'fisher' },
  extra: [{ id: 'sling' }],
};
export const LOOKS = {
  // the one you become: mustard beanie, black fringe, a plaster, the shop's own tee over a grey long sleeve, trousers that stack
  you: YOU,
  // stand-ins until their own pieces are made: the same clothes in other colours, so the game always has three people and a guard
  juno: {
    ...YOU,
    seed: 2,
    skin: 'porcelain',
    face: { eyes: 'almond', brows: 'thin', nose: 'soft', mouth: 'small', jaw: -0.6 },
    hair: { style: 'chop', color: '#a58ad6' },
    top: { id: 'tee', colors: { main: '#2a1a2c', trim: '#2a1a2c', under: '#2a1a2c' }, print: 'none' },
    bottom: { id: 'stack', colors: { main: '#5f86c9', pocket: '#6a90d0', flap: '#7599d6', seam: '#3d5d9a' } },
    hat: { id: 'fisher', colors: { main: '#fff4e0', cuff: '#fffaf0', rib: '#ead9bd', tag: '#e8323c' } },
  },
  teo: {
    ...YOU,
    seed: 3,
    skin: 'honey',
    height: 1.74,
    face: { eyes: 'bean', brows: 'thick', nose: 'broad', mouth: 'wide' },
    top: { id: 'tee', colors: { main: '#f2662c', trim: '#232c5c', under: '#232c5c' }, print: 'none' },
    bottom: { id: 'stack', colors: { main: '#fff4e0', pocket: '#f8ead2', flap: '#fffaf0', seam: '#d9c5a4' } },
    hat: null,
    extra: [],
  },
  guard: {
    ...YOU,
    seed: 4,
    skin: 'amber',
    height: 1.71,
    weight: 1,
    shoulders: 0.6,
    face: { eyes: 'small', brows: 'thick', nose: 'long', mouth: 'plain', jaw: 1 },
    top: { id: 'tee', colors: { main: '#3a3f8a', trim: '#3a3f8a', under: '#2b2f6b' }, print: 'none' },
    bottom: { id: 'stack', colors: { main: '#2b2f6b', pocket: '#30356f', flap: '#353a78', seam: '#1a1d48' } },
    hat: { id: 'fisher', colors: { main: '#2b2f6b', cuff: '#22265a', rib: '#1a1d48', tag: '#ffd56b' } },
    extra: [],
  },
};
/**
 * A complete look from a partial one. A person's file groups it as { face, hair, body: { skin, height, weight, shoulders, age, nails },
 * wear: { top, bottom, shoes, hat, extra } }; the flat form is what everything else reads
 */
export function fill(l = {}) {
  if (l.body || l.wear) {
    const { body = {}, wear = {}, ...o } = l;
    l = { extra: [], hat: null, ...o, ...body, ...wear };
  }
  // { id: 'juno' } means the look with that name, plus whatever else is said
  if (LOOKS[l.id]) l = { ...LOOKS[l.id], ...l };
  const base = LOOKS.you,
    slot = (k) => (typeof l[k] === 'string' ? { id: l[k] } : { ...(l[k] || base[k]) }),
    age = l.age ?? 25,
    small = Math.max(0, Math.min(1, (16 - age) / 12));
  return {
    seed: l.seed ?? 1,
    // metres from the ground to the top of the head
    height: l.height ?? 1.74,
    weight: l.weight ?? 0,
    shoulders: l.shoulders ?? 0,
    neck: l.neck ?? 0,
    age,
    // children have larger heads for their size, on almost no neck. sink: how far the head sits down, on a grown person's scale
    head: l.head ?? 1 + 0.72 * small,
    sink: l.sink ?? 0.05 * small,
    // shorter arms and legs than everybody else's, see build() in rig.js
    limbs: l.limbs ?? null,
    nails: l.nails ?? null,
    skin: l.skin ?? base.skin,
    // a head, a body and hands of fewer triangles, for people who are only ever seen across a street
    light: l.light ? 1 : 0,
    face: { ...(l.face || base.face) },
    hair: { ...base.hair, ...l.hair },
    top: slot('top'),
    bottom: slot('bottom'),
    shoes: slot('shoes'),
    hat: l.hat ? slot('hat') : null,
    extra: (l.extra || []).map((e) => (typeof e === 'string' ? { id: e } : { ...e })),
  };
}
/** how much to scale a complete look so that it ends up `height` metres tall, large head included */
export const sizeOf = (l) =>
  l.height / (HEIGHT - (build(l)?.drop || 0) + (l.head - 1) * (HEIGHT - BONES[INDEX.head].at[1]));
/** what other parts of the game may want to know about somebody's looks, with every colour resolved */
export const lookOf = (l) => {
  const f = fill(l);
  return {
    ...f,
    skin: skinOf(f.skin),
    hair: { ear: 'out', texture: 'straight', length: 0.4, ...HAIR[f.hair.style], ...f.hair },
  };
};
