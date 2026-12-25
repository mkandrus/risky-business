// The baggage hall: one slightly unreal room between all cities, in grey boxes, made in code. There is no way out of it for a ball: every side is shut.
// x is across (the window is on the left, the office on the right), z is along (the carousel at -z), floor at 0. Nothing in here loads a file.
import { boxes, solid } from './box.js';
export const HALL = { x: 5.5, z: 6.5, top: 5 };
const { x: X, z: Z, top: H } = HALL,
  C = {
    floor: '#a9a79f',
    line: '#e8b83a',
    wall: '#c6cbc9',
    back: '#aab4b6',
    ceil: '#dcdcd4',
    glass: '#8fb4c4',
    sun: '#efc02f',
    metal: '#7d8489',
    dark: '#3c4147',
    shut: '#b9654a',
    wood: '#a8805a',
    bell: '#e2b23c',
    blue: '#3f6fa8',
  };

// ---------- the belt ----------
const BELT = {
    z: -5,
    y: 0.45,
    a: 1.9 /* half of the straight */,
    r: 0.72 /* the bend, and how far the belt is from the middle */,
    v: 0.6,
  },
  LAP = 4 * BELT.a + 2 * Math.PI * BELT.r;
/** half sizes along, up and across, and a colour. The gap where a sixth one would go is where your ball was */
const CASES = [
  [0.36, 0.25, 0.15, '#4f7f6b'],
  [0.28, 0.33, 0.14, '#c4553f'],
  [0.38, 0.17, 0.17, '#46505f'],
  [0.24, 0.24, 0.17, '#d99a3a'],
  [0.34, 0.29, 0.13, '#7a5c93'],
];
/** where something on the belt is: it only depends on t, so that a shot can be worked out ahead */
export function onBelt(t, i, h) {
  const { a, r, v, z, y } = BELT,
    bend = Math.PI * r;
  let u = (((t * v + (i * LAP) / 6) % LAP) + LAP) % LAP,
    s = 1;
  if (u >= LAP / 2) ((u -= LAP / 2), (s = -1));
  const q = u < 2 * a ? 0 : (u - 2 * a) / r /* how far round the bend */,
    yaw = q + (s < 0 ? Math.PI : 0);
  return {
    x: s * (u < 2 * a ? u - a : a + r * Math.sin(((u - 2 * a) / bend) * Math.PI)),
    y: y + h,
    z: z + s * r * Math.cos(q),
    yaw,
    vx: Math.cos(yaw) * v,
    vy: 0,
    vz: -Math.sin(yaw) * v,
  };
}
/** the belt under them: four flat pieces that stay where they are and pull along whatever lies on them */
const RUBBER = [
  [0, 0.72, 3.1, 0.43, 1, 0],
  [0, -0.72, 3.1, 0.43, -1, 0],
  [2.62, 0, 0.46, 0.28, 0, -1],
  [-2.62, 0, 0.46, 0.28, 0, 1],
];

// ---------- the room ----------
const wall = (s, c, h, col) => ({
    s,
    c,
    h,
    col,
    m: 'far:matte',
  }) /* 'far:' casts no shadow, so the light falls into a room with a lid on */,
  trolley = (z) => [
    { s: 'trolley', c: [4.5, 0.13, z], h: [0.36, 0.13, 0.5], col: C.metal },
    { s: 'trolley', c: [4.5, 0.62, z + 0.44], h: [0.36, 0.36, 0.03], col: C.metal },
    { s: 'trolley', c: [4.5, 1.0, z + 0.48], h: [0.42, 0.05, 0.05], col: C.shut },
  ];
const CUP = { t: 'cup', s: 'bucket', c: [4.35, 0.45, -4.3], r: 0.42, h: 0.45, wall: 0.02 };
const list = () => [
  { s: 'ground', c: [0, -0.25, 0], h: [X + 0.5, 0.25, Z + 0.5], col: C.floor },
  { c: [0, 0.004, -3.62], h: [3.3, 0.004, 0.05], col: C.line, solid: false },
  { c: [3.35, 0.004, -5], h: [0.05, 0.004, 1.43], col: C.line, solid: false },
  { c: [-3.35, 0.004, -5], h: [0.05, 0.004, 1.43], col: C.line, solid: false },
  wall('ceiling', [0, H + 0.25, 0], [X + 0.5, 0.25, Z + 0.5], C.ceil),
  wall('back', [0, H / 2, -Z - 0.25], [X + 0.5, H / 2, 0.25], C.back),
  wall('yellow', [0, H / 2, Z + 0.25], [X + 0.5, H / 2, 0.25], C.sun),
  /* left: a low wall, and glass up to the ceiling. Outside is only light */
  wall('wall', [-X - 0.25, 0.7, 0], [0.25, 0.7, Z], C.wall),
  wall('window', [-X - 0.25, 3.2, 0], [0.25, 1.8, Z], C.glass),
  ...[-4.3, -1.4, 1.5, 4.4].map((z) => ({ c: [-X + 0.005, 3.2, z], h: [0.01, 1.8, 0.05], col: C.dark, solid: false })),
  /* right: the office with its shutter down, level with the wall so that no ball can rest on it */
  wall('shutter', [X + 0.25, 1.4, -0.6], [0.25, 1.4, 1.8], C.shut),
  wall('wall', [X + 0.25, 1.4, -4.45], [0.25, 1.4, 2.05], C.wall),
  wall('wall', [X + 0.25, 1.4, 3.85], [0.25, 1.4, 2.65], C.wall),
  wall('wall', [X + 0.25, 3.9, 0], [0.25, 1.1, Z], C.wall),
  ...Array.from({ length: 11 }, (_, i) => ({
    c: [X - 0.004, 0.2 + i * 0.25, -0.6],
    h: [0.006, 0.02, 1.76],
    col: '#8f4a35',
    solid: false,
  })),
  /* the carousel: a low island with a hump down the middle that hides where the bags come from */
  { s: 'carousel', c: [0, 0.2, BELT.z], h: [3.12, 0.2, 1.17], col: C.metal },
  { s: 'carousel', c: [0, 0.6, BELT.z], h: [2.1, 0.24, 0.27], col: '#93999c' },
  /* up to the ceiling: a ball that came to rest on top would be hard to ask back */
  { s: 'board', c: [0, 4.05, -Z + 0.09], h: [2.2, 0.95, 0.09], col: C.dark },
  { s: 'pillar', cyl: 1, c: [-3.75, H / 2, -2.5], r: 0.34, h: H / 2, col: '#d8d2c4' },
  { s: 'counter', c: [-4.95, 0.54, 2.3], h: [0.55, 0.54, 1.3], col: C.wood },
  { c: [-4.92, 1.085, 2.3], h: [0.58, 0.012, 1.33], col: '#dccfb4', solid: false },
  { s: 'deskbell', cyl: 1, c: [-4.75, 1.18, 1.75], r: 0.15, h: 0.1, col: C.bell },
  ...trolley(3.3),
  ...trolley(4.0),
  ...trolley(4.7),
];
const surf = {
  ground: { label: 'the floor', mat: 'stone', call: true, risk: 0 },
  wall: { label: 'the wall', mat: 'plaster', call: true, risk: 1 },
  back: { label: 'the back wall', mat: 'plaster', call: true, risk: 1 },
  yellow: { label: 'the big yellow wall', mat: 'plaster', call: true, risk: 1 },
  ceiling: { label: 'the ceiling', mat: 'plaster', call: true, risk: 2 },
  window: { label: 'the long window', mat: 'glass', call: true, risk: 1.5 },
  shutter: { label: 'the shutter of the unclaimed baggage office', mat: 'slats', call: true, risk: 1.5 },
  carousel: { label: 'the baggage carousel', mat: 'metal', call: true, risk: 1.5 },
  suitcase: { label: 'a suitcase going round', mat: 'plastic', call: true, risk: 3 },
  board: { label: 'the departures board', mat: 'tin', call: true, risk: 2 },
  pillar: { label: 'the pillar', mat: 'marble', call: true, risk: 2.5 },
  counter: { label: 'the baggage counter', mat: 'wood', call: true, risk: 1.5 },
  deskbell: { label: 'the bell on the counter', mat: 'bell', call: true, risk: 4 },
  trolley: { label: 'the baggage trolleys', mat: 'metal', call: true, risk: 2 },
  bucket: { label: 'the bucket under the leak', mat: 'plastic', call: true, risk: 2 },
};

// ---------- what moves ----------
const FLIGHTS = [
  ['VALPARAÍSO', 'valparaiso'],
  ['BANGKOK', 'bangkok'],
  ['PERUGIA', 'perugia'],
  ['SOMEWHERE ELSE', ''],
];
/** the board: a list of flights, and big underneath how long the match has left. clock: '' or '2:10' */
function paint(c, clock, jolt = 0) {
  const mine = globalThis.game?.save.stranger?.to; /* yours is the one that is boarding */
  const g = c.getContext('2d');
  g.fillStyle = '#23272c';
  g.fillRect(0, 0, c.width, c.height);
  g.textBaseline = 'middle';
  const row = (t, x, y, px, col) => {
    g.font = `${px}px "Dela Gothic One", sans-serif`;
    g.fillStyle = col;
    [...t].forEach((ch, i) =>
      g.fillText(ch, x + i * px * 0.82, y + (jolt ? Math.sin(i * 7.7 + y + jolt * 40) * 14 * jolt : 0)),
    );
  };
  FLIGHTS.forEach(([t, id], i) => {
    row(t, 40, 50 + i * 62, 34, '#f3ead2');
    row(!id ? 'WHENEVER' : id === mine ? 'BOARDING' : 'ON TIME', 640, 50 + i * 62, 34, id && id === mine ? '#ffd23f' : '#8fc7a2');
  });
  if (clock) row(/\d/.test(clock) ? `LAST CALL IN ${clock}` : clock, 40, 340, 56, '#ff8a4c');
}
/** things to see that are not boxes standing still: called by World. w: the world, T: three.js */
function dress(w, T) {
  const g = w.g,
    M = (col, o) => new T.MeshStandardMaterial({ color: col, roughness: 0.7, ...o }),
    add = (geo, mat, p, to = g) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(...p);
      m.castShadow = m.receiveShadow = true;
      to.add(m);
      return m;
    };
  RUBBER.forEach(([x, z, hx, hz, dx, dz], i) => {
    const p = { x, y: BELT.y - 0.025, z: BELT.z + z, yaw: 0, vx: dx * BELT.v, vy: 0, vz: dz * BELT.v };
    w.phys.addMover({
      id: 'belt' + i,
      pose: () => p,
      col: [solid({ s: 'carousel', c: [0, 0, 0], h: [hx, 0.025, hz] })],
    });
    add(new T.BoxGeometry(hx * 2, 0.05, hz * 2), M(C.dark), [x, BELT.y - 0.025 - (i > 1 ? 0.002 : 0), BELT.z + z]);
  });
  CASES.forEach(([a, h, b, col], i) => {
    const o = new T.Group(),
      pose = (t) => onBelt(t, i, h);
    add(new T.BoxGeometry(a * 2, h * 2, b * 2), M(col), [0, 0, 0], o);
    add(new T.BoxGeometry(a * 0.7, 0.03, 0.03), M(C.dark), [0, h + 0.03, 0], o);
    add(new T.BoxGeometry(0.05, h * 2 + 0.01, b * 2 + 0.01), M('#e9e2cf'), [a * 0.5, 0, 0], o);
    o.pose = pose;
    g.add(o);
    w.riders.push(o);
    w.phys.addMover({
      id: 'suitcase' + i,
      pose,
      col: [
        solid({ s: 'suitcase', c: [0, 0, 0], h: [a, h, b] }),
        solid({ s: 'suitcase', c: [0, h + 0.03, 0], h: [a * 0.35, 0.015, 0.015] }),
      ],
    });
    /* what to aim at when somebody calls "a suitcase": this one */
    if (!i) w.poses.suitcase = Object.assign((t) => onBelt(t, 0, 0), { h, box: [a, h, a] });
  });
  /* the bucket, and the leak it stands under. Nobody has found the leak */
  const [x, y, z] = CUP.c;
  add(new T.CylinderGeometry(CUP.r, CUP.r, CUP.h * 2, 28, 1, true), M(C.blue, { side: T.DoubleSide }), [x, y, z]);
  add(new T.CylinderGeometry(CUP.r, CUP.r, 0.03, 28), M('#2c4f7a'), [x, 0.03, z]);
  /* the board shows the time that is left, and shakes when it is hit */
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 400;
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  const b = add(new T.PlaneGeometry(4.2, 1.64), new T.MeshBasicMaterial({ map: tex }), [0, 3.98, -Z + 0.186]);
  b.castShadow = false;
  let said = null,
    shake = 0,
    was = 0;
  w.board = {
    hit: (v) => (shake = Math.min(1, 0.3 + v * 0.08)),
    clock: '',
  };
  b.pose = (t) => {
    const dt = Math.min(0.05, Math.max(0, t - was));
    was = t;
    const on = shake > 0;
    shake = Math.max(0, shake - dt * 1.6);
    if (on || said !== w.board.clock) {
      paint(c, (said = w.board.clock), shake);
      tex.needsUpdate = true;
    }
    return { x: Math.sin(t * 90) * 0.02 * shake, y: 3.98 + Math.sin(t * 71) * 0.012 * shake, z: -Z + 0.186, yaw: 0 };
  };
  w.riders.push(b);
  /* over the shutter */
  const s = document.createElement('canvas');
  s.width = 512;
  s.height = 96;
  const q = s.getContext('2d');
  q.fillStyle = '#efe6cf';
  q.fillRect(0, 0, 512, 96);
  q.fillStyle = '#23272c';
  q.font = '40px "Dela Gothic One", sans-serif';
  q.textAlign = 'center';
  q.textBaseline = 'middle';
  q.fillText('UNCLAIMED BAGGAGE', 256, 50, 490);
  const st = new T.CanvasTexture(s);
  st.colorSpace = T.SRGBColorSpace;
  const sign = add(new T.PlaneGeometry(2.9, 0.54), new T.MeshBasicMaterial({ map: st }), [X - 0.012, 3.2, -0.6]);
  sign.castShadow = false;
  sign.rotation.y = -Math.PI / 2;
}
export function hall() {
  const p = boxes({ name: 'airport', surf: structuredClone(surf), list: list(), sun: [-0.42, 0.8, 0.36] });
  p.col.push({ ...CUP, c: [...CUP.c] });
  p.dress = dress;
  /** a ball touched something */
  p.hit = (e, w) => e.s === 'board' && e.v > 1 && w.board.hit(e.v);
  return p;
}

const inside = (p) => {
  p.x = Math.min(X - 0.3, Math.max(0.3 - X, p.x));
  p.z = Math.min(Z - 0.3, Math.max(0.3 - Z, p.z));
};
/** everything a town has in PLACES. through: not a town. Nobody is ever "at" the airport, so it isn't saved and isn't in any menu */
export const AIRPORT = {
  title: 'The airport',
  through: 1,
  make: hall,
  skins: {},
  patches: {},
  from: 'the airport',
  trip: 'To the baggage hall',
  loading: 'Waiting for the belt to start',
  blurb: 'The same baggage hall, whatever city you are coming from. Nobody has ever seen the outside of it.',
  expo: 1.7,
  seaY: -40,
  top: H - 0.2 /* a ball that is handed back must not start above the lid */,
  play: [-X, X, -Z, Z, -0.3],
  safe: [-3, 3, -3, 5],
  deepY: -1,
  bounds: [X + 1.5, Z + 1.5],
  walk: inside,
  respawn: [0, 0, 2],
  start: [
    [0, 2.6, Math.PI],
    [1.3, -0.4, 0],
    [-1.3, -0.4, 0],
  ],
  homes: [
    [3.2, 1.6],
    [3.2, 1.6],
  ],
  /* where whoever isn't playing waits: out of the way of the yellow wall and the carousel */
  bench: [
    [3.4, 2.2],
    [3.4, 2.2],
  ],
  spots: [
    [0, 0.6],
    [-1.8, 1.6],
    [1.8, -0.4],
    [-1.6, -1],
    [0.4, 2.8],
    [1.6, 3.6],
  ],
  posts: [],
  tunes: [0, 0, 99],
  look: Math.PI,
  title_: [
    [1.3, 1.2, 4.6],
    [-0.4, 1.9, -5],
  ],
  sunBox: [-3, 3, -4, 4],
  help: ['Somebody at the belt', 'Yours? Here.'],
  ride: {},
  moving: ['suitcase'],
  sea: 'the floor',
  lost: ['is gone', ''],
  grab: [0, -99],
  reach: () => false,
  drift: () => {},
  danger: () => false,
  dares: [],
};
