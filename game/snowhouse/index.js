import { dogs, dogDares } from './dogs-config.js';
import * as exact from '../js/sim/dmath.js'; // the same to the last bit in every browser
// The snow house. How it was made: docs/levels/from-photos.md. See ../js/local.js. Nothing here may be imported from the game (it loads this file first)
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  H = Math.PI / 2;
/* The numbers here and in the builder are as first measured. Tapes say life size is 1.08 times that. Then everything is 1.25 times life size: the drawn kids are 1.79 m
   to the top of the hat, so beside things that much larger they stand like kids of 1.43 m, which is how big this place was to the ones who grew up here */
export const SIZE = 1.08 * 1.25;
const LOW = -1.6944, /* the sledding hill: 1.83 m at life size, and 10.6 m long. */
  PAD = -1.05;
/* where feet can be: [x0, x1, z0, z1]. Outside all of them you slide along the nearest edge */
const WALK = [
  [-28.6, 2.9, -40.6, -13.9], [-15.9, 3.9, -13.9, -7], [-15.9, 2.9, -7, -5.3], [-13, -11.98, -5.6, 0], [-15.9, -11.98, -4.9, 16.5], [-12, 3.35, 4.45, 16.5], [2.6, 12.6, 7.3, 16.5],
  [3.4, 12.8, 4.6, 16.5], [11.98, 30.94, -4.8, 16.24], [2.6, 15.6, -7.6, -4.85], [12, 20.2, -7.5, -4], [14, 22.4, -5, 4], [2.5, 5, -7.3, -6.2],
];
/* firs, hedges and bushes: people walk round them. [x, z, radius]. The branches are pictures, so the solid part alone lets you stand inside */
const ROUND = [
  [-3.3, -12.75, 0.45], [4.95, -8.55, 0.7], [-5.25, -8.2, 0.75], [-5.3, -13.72, 0.8],
  ...[2, 3, 4, 5, 6].map((i) => [4.6 + i * 1.35, -7.35, 0.52]),
  [30.5, 13.1, 0.55], [27.2, 16.0, 0.5], [30.75, 14.1, 0.45], [25.6, 16.0, 0.5], [16.4, 15.95, 0.6], [18.6, 16.0, 0.65], [20.6, 15.95, 0.6], [22.4, 16.0, 0.65], [24.0, 15.95, 0.6],
  ...[7.0, 7.8, 8.6, 9.4, 10.2, 11.0, 11.8].map((z) => [30.68, z, 0.55]),
  [14.2, 1.7, 0.55], [14.4, -2.3, 0.55], [13.4, 2.6, 0.45], [13.2, -3.4, 0.45], [14.3, -3.6, 0.45], [15.6, 2.6, 0.5], [6.02, 12.75, 0.55], [22.5, -0.75, 0.35], [26.2, 1.55, 0.35], [11.25, -5.12, 0.55], [-1.9, -9.72, 0.55],
];
/** keeps feet where feet can be. round: what people walk round, [[x, z, radius], ...] */
const stay = (round) => (p) => {
  if (p.y < LOW - 1.2) [p.x, p.y, p.z] = [-1, LOW + 0.05, 9.6];
  let best = 1e9,
    bx = p.x,
    bz = p.z;
  for (const [a, b, c, d] of WALK) {
    const x = clamp(p.x, a, b),
      z = clamp(p.z, c, d),
      l = exact.sq(x - p.x) + exact.sq(z - p.z);
    if (l < best) [best, bx, bz] = [l, x, z];
  }
  /* up on a roof you may stand anywhere on it */
  if (best > 0 && !(p.y > 2.4 && p.x > -12.6 && p.x < 12.6 && p.z > -9.2 && p.z < 10.2)) [p.x, p.z] = [bx, bz];
  /* the long wall of the back yard, and the one by the gate */
  const wall = (ax, az, nx, nz) => {
    const d = (p.x - ax) * nx + (p.z - az) * nz - 0.36;
    if (d < 0) (p.x -= nx * d), (p.z -= nz * d);
  };
  if (p.x > 19.6) wall(19.6, -3.7, -0.506, 0.863);
  else if (p.x > 15.7 && p.z < -3) wall(15.5, -7.9, -0.716, 0.699);
  if (p.y < 4)
    for (const [x, z, q] of round) {
      const l = exact.hypot(p.x - x, p.z - z);
      if (l < q) (p.x = x + ((l > 0.01 ? p.x - x : 0) / (l || 1)) * q), (p.z = z + ((l > 0.01 ? p.z - z : 1) / (l > 0.01 ? l : 1)) * q);
    }
};
/** the same in the size of the game */
const large = (walk) => (p) => {
  p.x /= SIZE, p.y /= SIZE, p.z /= SIZE;
  walk(p);
  p.x *= SIZE, p.y *= SIZE, p.z *= SIZE;
};
/** for the same place in summer (../wedding/) */
export const walker = (round = []) => large(stay(round));
const slow = (s) => exact.hypot(s.vx, s.vy, s.vz) < 1.7;
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);

const snow = {
  id: 'snowhouse',
  title: 'The snow house',
  season: 'Snow', // the other one is Tandrus Day: ../wedding/index.js
  scout: 'juno',
  from: 'the snow house',
  trip: 'Driving to the snow house',
  loading: 'Shovelling the driveway',
  arrive: 'Packed snow is like ice. Balls bounce on the concrete.',
  blurb: 'Everybody is here and it snowed all night. A driveway, a hoop, a back yard with a swing set, a rock to jump off, and snowbanks you have to dig in.',
  /* developed like the photos: a deep sky, warm walls in the shade, blue shadows on the snow. See R.look in ../js/render.js */
  expo: 1.2,
  sat: 1.22,
  white: 1.07,
  punch: 0.3,
  ambient: [2, 1.75, 1.35],
  snowlight: [1.35, 1.42, 1.72],
  seaY: -40,
  maxClimb: 9.6,
  bounds: [44, 45],
  skins: { road: 'ice' },
  /* bare concrete bounces, trodden snow is ice, and where nobody has walked a ball stops dead */
  patches: {
    ground: [
      [-12.4, -14.6, -6.6, -7.6, 'stone'], [-10.6, -29.4, -.6, -23.2, 'asphalt'], [5, 4.3, 12.62, 10.3, 'stone'], [-11.7, 4, -4.5, 7.3, 'stone'],
      [-2.6, 4.1, 1.6, 8.2, 'pave'], [2.4, 10.7, 5, 13.4, 'powder'], [1.6, -14, 5.2, -11.6, 'powder'], [12.6, -4.2, 15, 3.3, 'powder'],
    ],
  },
  play: [-28.6, 31.1, -40.6, 16.5, -2.4],
  safe: [-12, -7, -13, -8],
  deepY: -2.9,
  rooms: {
    drive: { at: [-16.2, -6.3, -14, -5.1, -0.6, 9.6], safe: [-11.8, -7, -13, -7.4] },
    garden: { at: [-6.3, -1.6, -14, -5.1, -0.6, 9.6], safe: [-2.2, -1.2, -11.1, -10.5] },
    porch: { at: [-1.6, 1.5, -14, -5.1, -0.6, 9.6], safe: [-1, 1.2, -11.4, -9.8] },
    gate: { at: [1.5, 3.2, -14, -5.1, -0.6, 9.6], safe: [2.3, 2.8, -8.2, -7.1] },
    street: { at: [-29, 3.4, -41, -14, -0.6, 9.6], safe: [-20, -1, -35, -17] },
    side: { at: [-16.3, -11.7, -5.1, 4.2, -1.4, 9.6], safe: [-14.4, -12.6, -3.8, 3.4] },
    stairs: { at: [0, 2.4, 9.3, 10.8, -2.2, 9.6], safe: [2.6, 4.4, 9.8, 10.3] },
    landing: { at: [1.6, 5, 4.2, 9.2, -0.4, 9.6], safe: [3.2, 4.6, 7.1, 7.4] },
    patio: { at: [5, 8.7, 4.3, 10.9, -0.4, 9.6], safe: [5.6, 7.3, 9.1, 9.6] },
    terrace: { at: [8.7, 12.7, 4.3, 14.45, -0.4, 9.6], safe: [8.9, 11.4, 9.4, 10] },
    rocks: { at: [1.6, 8.7, 9.2, 14.45, -0.4, 9.6], safe: [2.6, 4.4, 9.8, 10.3] },
    ramp: { at: [2.2, 12.7, 13, 16.8, -2.2, 9.6], safe: [3, 5.6, 14.6, 15.4] },
    pad: { at: [-16.3, -4.6, 4.2, 8.7, -2.2, 9.6], safe: [-11, -6, 5.8, 6.8] },
    lower: { at: [-16.3, 3.64, 4.2, 16.8, -2.2, 9.6], safe: [-6, 2.4, 9.2, 11.8] },
    north: { at: [3.2, 17.2, -8.4, -4.6, -0.4, 9.6], safe: [4.6, 11.6, -6.6, -5.8] },
    lawn: { at: [12.7, 31.6, -8.4, 16.8, -0.4, 9.6], safe: [16.6, 24.5, -0.6, 6.4] },
  },
  doors: [
    ['street', [-9.4, -15], 'drive', [-9.4, -12.9]],
    ['drive', [-7, -12.1], 'garden', [-5.4, -12]],
    ['garden', [-2, -11.15], 'porch', [-1, -10.9]],
    ['porch', [0.6, -11], 'gate', [2.4, -10.9]],
    ['drive', [-12.5, -6.2], 'side', [-12.5, -4.2]],
    ['side', [-13.6, 3.4], 'pad', [-13.4, 5]],
    ['pad', [-9.4, 8.6], 'lower', [-8.4, 10]],
    ['lower', [-0.6, 9.7], 'stairs', [0.6, 9.95]],
    ['stairs', [2.1, 10], 'rocks', [2.9, 10]],
    ['rocks', [4.6, 9.95], 'patio', [5.6, 9.6]],
    ['landing', [4.4, 7.4], 'patio', [5.7, 7.5]],
    ['lower', [1.4, 15], 'ramp', [3, 15]],
    ['ramp', [11.8, 15.2], 'lawn', [13.3, 15]],
    ['patio', [7.5, 9.7], 'terrace', [9.2, 9.7]],
    ['terrace', [11.6, 9.65], 'lawn', [14, 9.7]],
    ['gate', [2.45, -6.9], 'north', [4.1, -6.9]],
    ['north', [16.6, -5.7], 'lawn', [17.7, -4.7]],
  ],
  walk: stay(ROUND),
  respawn: [-9.4, 0, -11.6],
  start: [
    [-9.3, -15.2, 0.1],
    [-7.7, -13.6, -0.25],
    [-11.3, -13.8, 0.3],
  ],
  homes: [
    [-7.4, -12.2],
    [-11.2, -12.4],
  ],
  bench: [
    [-6.7, -10],
    [-12, -13.2],
  ],
  spots: [
    [-9.4, -11.4], [-11.4, -9.4], [-8, -9], [-10.4, -13], [-9, -18], [-6, -22], [-13, -24], [-5.6, -27], [17.6, 3], [20, 6.6], [26.6, 10.4], [19, 0.4], [22.4, 3.6],
  ],
  posts: [
    [-2, 10.4, LOW], [-6, 11.6, LOW], [-9.5, 11.5, LOW], [6.9, 9.4, 0], [17, 8, 0], [21, -1, 0], [-14, -1, 0], [-8, 5.8, PAD], [2.4, -10.9, 0.2],
  ],
  disp: [-6.05, 0, -7.2, -H],
  tunes: [-11.4, 0.4, -7],
  look: 0.16, /* first thing you see: the house */
  title_: [
    [-7.4, 0.9, -15.4],
    [-9.6, 2.1, -5],
  ],
  sunBox: [-14, 22, -26, 10],
  where: 'The machine is in the driveway, by the porch.',
  help: ['Somebody with a shovel', 'Heads up! Here it comes.'],
  /* deep snow hides a ball until you dig it out: see ../js/dig.js. Only the window well keeps one, and the basement often throws it back */
  digs: ['bank', 'truckbed'],
  ride: {
    well: [
      'is down the window well',
      'It dropped down by the basement window. There is a leaf down there, and an old sock, and the bottom is too far for your arm.',
      'y', -99, slow,
    ],
  },
  said: {
    back: {
      well: ['A voice in the basement', 'Is this anybody’s?', 'Up out of the window well, with one very old sock.'],
    },
  },
  lost: ['is gone', 'Everything out here is white, and nobody saw where it went.'],
  dares: [
    ['s1', 'Off the garage door', { hits: ['gdoor'] }, 1],
    ['s2', 'Into the hoop', { hits: [], into: 'hoop' }, 2],
    ['s3', 'Off the backboard, into the hoop', { hits: ['board'], into: 'hoop' }, 3],
    ['s4', 'Off a bin lid', { hits: ['bin.lid'] }, 2],
    ['s5', 'Off the wreath', { hits: ['wreath'] }, 3],
    ['s6', "Knock on a gnome's hat", { hits: ['gnome.hat'] }, 3],
    ['s7', 'Off the snowman', { hits: ['snowman'] }, 1],
    ['s8', 'Into the wheelbarrow', { hits: [], into: 'barrow' }, 2],
    ['s9', 'Off the half of the ping-pong table that stands up', { hits: ['pong.up'] }, 1],
    ['s10', 'Down the slide', { hits: ['slide'] }, 2],
    ['s11', 'Into the big blue pot', { hits: [], into: 'bluepot' }, 2],
    ['s12', 'Off the lattice', { hits: ['lattice'] }, 1],
    ['s14', 'Stand on the jumping rock: off the wall behind it', { hits: ['boards'], from: 'jump' }, 2],
    ['s13', 'Off the roof of the pergola', { hits: ['pergola.roof'] }, 4],
  ],
};

// ---------- who is outside ----------
const coat = (col, col2, pat = 'plain') => ({ col, col2, pat, sleeve: 'long', puff: 0.03, collar: col2 });
snow.locals = [
  {
    id: 'gus',
    name: 'Gus',
    at: [-12.9, 0, -14.9],
    yaw: 0.6,
    size: 1.04,
    
    does: [
      ['hand', 2.3],
      ['hand', 2.3],
      ['listen', 4],
      ['', 0, { to: [-6.8, -15.1], face: 2.6 }],
      ['hand', 2.3],
      ['hand', 2.3],
      ['f_shake', 2.6],
      ['', 0, { to: [-12.9, -14.9], face: 0.6 }],
    ],
    face: { iris: '#4a6a7a', brow: '#8a6a4a', bw: 13, old: 0.7 },
    look: {
      head: 'you',
      skin: '#e3b697',
      belly: 0.5,
      wide: 1.12,
      hair: { kind: 'short', col: '#8a6a4a', col2: '#a88a66' },
      beard: '#9a7a58',
      hat: { kind: 'beanie', col: '#e4572e', col2: '#f4e9d0' },
      top: coat('#355c7d', '#26405a'),
      legs: { kind: 'trousers', col: '#3a3f4a', flare: 1.15 },
      scarf: { col: '#f2b134', pat: 'knit', col2: '#c98a1e' },
      shoes: '#5a4632',
      holds: [
        { hand: 'R', at: [0.0, -0.32, 0.03], box: [0.028, 1.3, 0.028], col: '#b08a5a' },
        { hand: 'R', at: [0.0, -1.02, 0.06], box: [0.36, 0.4, 0.03], col: '#c8262c' },
      ],
      grip: { R: 0.9 },
    },
    says: {
      hit: ['I shovelled that spot. You dented it.', 'Right in the coat. Good job I am mostly coat.', 'Was that a ball or did the sky fall again?'],
      near: ['Mind the shovel!', 'That one had ice on it.'],
      clap: ['Now THAT warms a person up.', 'I put the shovel down for that one. Look. Down.'],
      miss: ['It is the ice. It is always the ice.', 'Throw it on the bare bits, kid.'],
      hello: ['Bare concrete bounces. White stuff slides. That is all I know.', 'Lost it in the bank? Dig, kid. Hold on tight and dig.'],
      keep: ['Into the coat it goes. This coat has eleven pockets.'],
      back: ['Here. It was melting my sandwich.'],
    },
  },
  {
    id: 'marge',
    wear: 'jeanette', // ../js/cast/locals.js
    mood: 'happy',
    name: 'Jeanette',
    at: [11.4, 0, 8.5],
    yaw: -2.39,
    size: 0.96,
    lit: 0.2,
    does: [
      ['hand', 2.3],
      ['talk', 8, { mood: 'happy' }],
      ['hand', 2.3],
      ['listen', 6],
    ],
    face: { iris: '#5a4326', lip: '#b0606a', brow: '#8a7466', bw: 10, old: 1 },
    look: {
      head: 'juno',
      fem: 1,
      wide: 1.1,
      skin: '#d9a07c',
      hair: { kind: 'curls', col: '#a08a7c', col2: '#d2c8be', back: -0.2 },
      hat: { kind: 'beanie', col: '#2a9d8f', col2: '#f4e9d0' },
      top: coat('#b8405a', '#8a2c42'),
      legs: { kind: 'trousers', col: '#4a4038' },
      apron: { col: '#f7f1e4', col2: '#e4572e', pat: 'pin' },
      scarf: { col: '#f4e9d0', pat: 'knit', col2: '#d8c9a8' },
      shoes: '#3a2f2a',
    },
    says: {
      hit: ['That was nearly on the mosaic.', 'I have a blanket and I am not afraid of balls.'],
      near: ['Not over the fire table!', 'It whistled. I heard it.'],
      clap: ['Extra blanket for that one!', 'Everybody look! No, not at the fire, at THEM.'],
      miss: ['Come and sit, you throw like you are cold.'],
      hello: ['I only came over from next door to return a dish. Then I saw the fire table.', 'Two minutes by the fire. It has been two minutes for an hour.'],
      keep: ['It goes under the blanket. It can warm up.'],
      back: ['Here. Lightly toasted.'],
    },
  },
  {
    id: 'pip',
    name: 'Pip',
    at: [20.0, 0, 3.3],
    yaw: 2.6,
    size: 0.78,
    does: [
      ['hand', 2.3],
      ['listen', 4],
      ['', 0, { to: [21.6, 3.2], face: -2.4 }],
      ['hand', 2.3],
      ['f_shake', 2.6],
      ['', 0, { to: [20.0, 3.3], face: 2.6 }],
    ],
    face: { iris: '#3f6a4a', brow: '#5a3a22', bw: 9 },
    look: {
      head: 'you',
      skin: '#c98f66',
      hair: { kind: 'short', col: '#2a1a14', col2: '#4a3024' },
      hat: { kind: 'beanie', col: '#f2b134', col2: '#e4572e' },
      top: coat('#4f9a5a', '#2f6a3a'),
      legs: { kind: 'trousers', col: '#2f4858', flare: 1.2 },
      scarf: { col: '#e4572e', pat: 'knit', col2: '#b83c1c' },
      shoes: '#e8dcc0',
    },
    says: {
      hit: ['Snowball fight? SNOWBALL FIGHT!', 'I felt nothing. I have five sweaters on.'],
      near: ['Do not hit Gerald. Gerald is the snowman.', 'Whoa! It went swoosh!'],
      clap: ['AGAIN! AGAIN!', 'Gerald saw that. He is speechless.'],
      miss: ['Gerald says it is okay.', 'I miss all the time and I am great.'],
      hello: ['This is Gerald. He has been here since breakfast.', 'I am going to live outside now.'],
      keep: ['Gerald needs a nose. Just for a second.'],
      back: ['Gerald says thank you.'],
    },
  },
  {
    id: 'otis',
    wear: 'gooch',
    name: 'Gooch',
    at: [-5.6, LOW, 11.9],
    yaw: 0.2,
    size: 1.0,
    does: [
      ['phone', 9],
      ['listen', 5],
      ['', 0, { to: [-6.6, 10.4], face: 1.2 }],
      ['talk', 6],
      ['', 0, { to: [-5.6, 11.9], face: 0.4 }],
    ],
    face: { iris: '#5b6a70', brow: '#cfc9c0', bw: 12, old: 1.1 },
    look: {
      head: 'you',
      skin: '#e0b08c',
      hair: { kind: 'short', col: '#d8d4cc', col2: '#b9b3aa' },
      hat: { kind: 'flat', col: '#5a4a3a', col2: '#3a2f26' },
      top: coat('#7a6a4a', '#5a4c34', 'check'),
      legs: { kind: 'trousers', col: '#46506a' },
      scarf: { col: '#8c2f28', pat: 'knit', col2: '#5f1d18' },
      shoes: '#3a2f2a',
      holds: [{ hand: 'R', at: [0.012, 0.0, 0.03], box: [0.012, 0.07, 0.035], col: '#15161c' }],
      grip: { R: 0.8 },
    },
    says: {
      hit: ['In my day we walked uphill in this. Both ways.', 'I will allow it.'],
      near: ['That nearly had my hat.', 'Close! I used to be a goalkeeper, you know.'],
      clap: ['I got that on video. I think. No. I got my thumb.', 'Marvellous!'],
      miss: ['The swing always wins.'],
      hello: ['Ping-pong? The table is half asleep, but it still plays.', 'I came out to check the snow. It is snow.'],
      keep: ['Finders keepers. For three seconds.'],
      back: ['Go on then. Off you go.'],
    },
  },
];
snow.animals = {
  cats: [
    { at: [11.92, 1.56, 2.85], yaw: H, col: ['#c9772f', '#f1dcc0'] },
    { at: [3.35, 1.08, 5.7], yaw: 0.3, col: ['#2a2a30', '#e8e4da'], pose: 'loaf' },
  ],
  gulls: [],
  flocks: [{ n: 9, at: [-20, 22, 60], r: 16 }],
};

// ---------- tracks, wet concrete and footprints: drawn on the snow by the game ----------
snow.dress = (w, THREE, { Tracks, glitter }) => {
  glitter(w.g);
  const { g, R } = w,
    r = rnd(41);
  R.scene.fog = new THREE.FogExp2(new THREE.Color(0.6, 0.68, 0.8), 0.0011);
  const sheet = (x0, x1, z0, z1, y, px, draw, rough = 0.75) => {
    const c = document.createElement('canvas');
    c.width = Math.round((x1 - x0) * px);
    c.height = Math.round((z1 - z0) * px);
    const x = c.getContext('2d');
    x.scale(px, px);
    x.translate(-x0, -z0);
    draw(x);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(x1 - x0, z1 - z0),
      new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: rough, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    );
    /* low sun on flat wet ground turns it all into one pale mirror. The photos show dark ground with some shine left */
    m.material.onBeforeCompile = (q) => {
      q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight-=.78*totalSpecular;\n#include <opaque_fragment>');
    };
    m.rotation.x = -H;
    m.scale.setScalar(SIZE);
    m.position.set(((x0 + x1) / 2) * SIZE, y * SIZE + 0.004, ((z0 + z1) / 2) * SIZE);
    m.receiveShadow = true;
    m.renderOrder = 1;
    g.add(m);
  };
  /* an uneven bare patch: many soft blots along a shape, then snow crumbs left in it */
  // the street and the driveway
  const f = new Tracks([-31, 3.2, -43, -5.05], 74, [0.16, 0.148, 0.124], 41, SIZE);
  for (let i = 0; i < 90; i++) {
    /* long scratches of the plough and of slush, along the way cars go */
    const a = r() * 6.283,
      q = 4 + r() * 8.6,
      far = r() < 0.4,
      x = far ? -31 + r() * 14 : -10.5 + exact.cos(a) * q,
      z = far ? -28.4 + (r() - 0.5) * 9 : -28 + exact.sin(a) * q,
      t = far ? 0.04 : a + 1.57,
      l = 0.4 + r() * 1.8;
    f.ridge([[x - exact.cos(t) * l, z - exact.sin(t) * l], [x + exact.cos(t) * l, z + exact.sin(t) * l]], 0.05 + r() * 0.12, r() < 0.5 ? 0.5 : -0.5);
  }
  f.bare(-5.6, -26.3, 4.8, 2.6, 0.75, 1.45, 3);
  f.bare(-9.6, -25.4, 2.8, 1.6, 0.9, 1.4);
  f.bare(-9.6, -11.2, 3.2, 4.4, 0.42, 0.06, 3.2);
  f.bare(-8.3, -10.4, 1.1, 3.6, 1.05, -0.05, 2.2);
  f.bare(-9.6, -17.2, 2.2, 4.4, 0.45, 0.02, 3);
  f.bare(-8.2, -5.7, 3.0, 0.75, 1.0);
  for (const k of [0, 0.6, -0.5]) f.tyre([[-31, -26.6 + k], [-22, -26.2 + k * 0.6], [-13, -23.4 + k], [-9.8 + k * 0.5, -18], [-9.6 + k * 0.4, -13.6], [-9.7 + k * 0.4, -6]], 0.9);
  f.tyre([[-31, -30.4], [-21, -31.4], [-13, -36.6], [-4.4, -35.6], [-0.9, -28.6], [-4, -21.4], [-12, -21.6], [-22, -26.8], [-31, -27.6]], 0.9);
  f.tyre([[-31, -29.6], [-20, -29.6], [-12.6, -33.8], [-5.6, -33], [-3, -28], [-6, -22.8], [-13, -23], [-21, -27.6], [-31, -28.6]], 0.8);
  f.tyre([[-31, -30], [-20, -32.6], [-14, -38], [-13.4, -42]], 0.7);
  f.tyre([[-14, -23], [-5, -20.6], [0, -20.2], [3.2, -19.6]], 0.7);
  f.tyre([[-10.4, -20], [-9.2, -14], [-8.3, -9.5], [-8.2, -6]], 0.9);
  f.tyre([[-16, -24], [-12.4, -19.5], [-10.9, -14.5], [-10.6, -6]], 0.8);
  /* the way to the porch, trodden down: from the bare driveway to the first stone */
  f.strip([[-9.2, -12.2], [-7.6, -12.25], [-6.2, -12.15], [-4.6, -11.9], [-3.4, -11.6], [-2.5, -11.3]], 0.92);
  for (const [a, b, c, d, w] of [[-6.6, -12.45, -6.1, -12.4, 0.26], [-5.3, -11.85, -4.8, -11.75, 0.24], [-3.9, -11.95, -3.55, -11.8, 0.28]]) f.strip([[a, b], [c, d]], w, 0);
  f.feet([-12, -13.8], [-8.4, -6.2], 0.1);
  f.feet([-7.4, -6], [-6.8, -12.6], 0.12);
  f.feet([2.2, -10.4], [4.7, -7.2], 0.12);
  f.feet([-12.4, -8.4], [-12.5, -5.2], 0.08);
  f.feet([-12.9, -5.4], [-11.4, -13], 0.12);
  f.feet([-9, -14], [-15.2, -20], 0.12);
  f.feet([-15, -20.4], [-16.4, -29], 0.12);
  f.feet([-5, -13.6], [-1.2, -13.2], 0.14);
  f.trample(-12.8, -14.9, 1.6, 26);
  f.trample(-15, -21, 1.8, 24);
  f.trample(-9.6, -8, 2.6, 26, 0.8);
  f.trample(-6.8, -7.4, 0.9, 12);
  f.done(0);
  // behind the house: paths between the things people go to, the swept terrace, the way down
  const y = new Tracks([-16.2, 35, -5.05, 16.8], 72, [0.28, 0.255, 0.21], 77, SIZE);
  y.bare(-8.2, 5.5, 4.0, 1.9, 1.7, 0, 1.4);
  y.bare(-5.2, 6.4, 1.2, 1.4, 1.5);
  y.bare(-7.6, 9.9, 3.2, 0.7, 0.5);
  for (const [a, b] of [[[12.6, 7], [17, -1]], [[13, 8], [21, 2.6]], [[17, -1], [21.4, -2.6]], [[21, 2.6], [17.2, 10]], [[14, 11.4], [17, 11]], [[13.4, 5.6], [13.6, 7.8]], [[16.6, 9.6], [24, 6.4]], [[21.6, 5.4], [28.8, 13.6]], [[28.4, 12.6], [20, 6.4]], [[22, 4.4], [30.6, 5.0]], [[29.8, 5.4], [28.4, 13]], [[13.2, 9.4], [20, 7.4]], [[24, 6.4], [30.4, 5.2]], [[13, 7.4], [26, 3.0]]]) {
    y.feet(a, b, 0.16, 0.95);
    if (r() < 0.7) y.feet([b[0] + 0.4, b[1] + 0.2], [a[0] + 0.5, a[1] - 0.2], 0.2, 0.8);
  }
  /* everybody climbs the rock, and lands in front of it */
  y.trample(28.2, 13.8, 1.3, 34, 0.9);
  y.trample(20.4, 3, 1.5, 26);
  y.trample(16.4, 12, 1.6, 20);
  y.trample(13.4, 7.6, 1.3, 22);
  /* sledges went down the hill, between the kerb and the birches, and people walked back up along the fence */
  for (const [L, k] of [[[[11.8, 15.4], [9, 15.05], [7, 14.95], [5, 14.75], [3, 14.6], [0.4, 14.3], [-3.6, 13.9]], 1], [[[12, 14.9], [9, 14.75], [7, 15.1], [5, 15.05], [2.6, 15.1], [-0.6, 15.2], [-5, 15.1]], 0.8]]) {
    for (const o of [-0.2, 0.2]) y.ridge(L.map(([a, b]) => [a, b + o]), 0.075, -1.6 * k);
    y.ridge(L, 0.32, -0.5 * k);
  }
  y.feet([0.8, 16.1], [5.2, 16.35], 0.16, 1);
  y.feet([5.2, 16.35], [11.8, 16.2], 0.16, 1);
  y.trample(13, 15.2, 1.2, 30, 0.9);
  y.feet([2.7, 10], [5, 9.8], 0.2, 0.9);
  y.feet([6.9, 12.4], [13, 12.3], 0.2, 0.9);
  for (const [a, b] of [[[-8, 9.6], [-3, 11.4]], [[-3, 11.4], [-0.6, 9.8]], [[-2.6, 12.8], [-0.4, 11.2]], [[0.9, 12.2], [0.9, 15]], [[-12, 9.7], [-9, 14]], [[-9, 14], [-4, 13.6]], [[-12.7, -4.9], [-13.4, 0]], [[-14.6, 0], [-14.4, -3]], [[-13.4, 0.2], [-13.2, 6.4]], [[-13, 6.6], [-9, 9.8]]]) y.feet(a, b, 0.16, 0.95);
  y.trample(-3.8, 11.6, 1.8, 30);
  y.trample(-1.3, 9.5, 1, 18);
  y.trample(-9, 12.6, 1.6, 18);
  y.done(1);
  sheet(-2.6, 1.56, 4.1, 8.2, LOW + 0.007, 60, (x) => {
    x.fillStyle = '#f2f6fc';
    for (let i = 0; i < 90; i++) {
      x.globalAlpha = 0.35 + r() * 0.55;
      x.beginPath();
      const z = 4.1 + (1 - r() * r()) * 4.1;
      x.ellipse(-2.6 + r() * 4.16, z, 0.05 + r() * 0.3, 0.04 + r() * 0.14, r() * 3, 0, 7);
      x.fill();
    }
  });
};
snow.dogs = dogs;
// only the first: dogs carry balls now. The second needs tug, which is not built (docs/overhaul/notes/dogs.md), so nobody could finish it
snow.dares.push(dogDares[0]);
// ---------- everything to its real size ----------
{
  const S = SIZE,
    all = (q) => (Array.isArray(q) ? q.map(all) : typeof q === 'number' ? q * S : q),
    two = (q) => q.map(([x, z, ...o]) => [x * S, z * S, ...o]);
  for (const k of ['seaY', 'maxClimb', 'bounds', 'play', 'safe', 'deepY', 'respawn', 'doors', 'homes', 'bench', 'spots', 'posts', 'tunes', 'title_', 'sunBox']) snow[k] = all(snow[k]);
  snow.patches = { ground: all(snow.patches.ground) };
  for (const q of Object.values(snow.rooms)) for (const k in q) q[k] = all(q[k]);
  snow.start = two(snow.start);
  snow.disp = [...all(snow.disp.slice(0, 3)), snow.disp[3]];
  snow.walk = large(snow.walk);
  for (const l of snow.locals) {
    l.at = all(l.at);
    for (const d of l.does) if (d[2]?.to) d[2].to = all(d[2].to);
  }
  for (const c of snow.animals.cats) c.at = all(c.at);
  for (const c of snow.animals.flocks) c.at = all(c.at);
  /* dogs-config.js keeps its own numbers, in the old measure; only a copy is enlarged */
  const d = (snow.dogs = { ...snow.dogs });
  for (const k of ['yard', 'seed', 'barks', 'perches', 'hides']) d[k] = all(d[k]);
  d.list = d.list.map((q) => ({ ...q, at: all(q.at) }));
}
// the two doors into the house (js/gates.js, js/rip/bounce/house.js), and the van beside the driveway. Already in the size of the game
snow.gates = {
  front: { at: [0.5, 1.46, -7.85], yaw: Math.PI, r: 1.2, to: 'house', gate: 'front', say: 'Go inside' },
  back: { at: [5.37, 1.47, 7.15], yaw: 0, r: 1.15, to: 'house', gate: 'back', say: 'Go inside' },
  car: { at: [-17.1, 0, -16], yaw: Math.PI / 2, r: 1.7, to: 'orem', gate: 'doors', say: 'Drive to the mall' },
};
export default [snow];
