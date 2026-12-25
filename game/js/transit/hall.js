// The baggage hall: one slightly unreal room between all cities, made in code. Here is what a ball
// touches and what moves; hallclay.js draws the room round it, terminal.js is what you do in it. There is no way out of it for a ball: every side is shut.
// x is across (the window is on the left, the office on the right), z is along (the carousel at -z), floor at 0. Nothing in here loads a file.
import { solid } from './box.js';
import { assemble } from '../map/core.js';
import './hallclay.js';
export const HALL = { x: 5.5, z: 6.5, top: 5 };
const { x: X, z: Z, top: H } = HALL;

// ---------- the belt ----------
const BELT = {
    z: -5,
    y: 0.45,
    a: 1.9 /* half of the straight */,
    r: 0.72 /* the bend, and how far the belt is from the middle */,
    v: 0.6,
  },
  LAP = 4 * BELT.a + 2 * Math.PI * BELT.r,
  PLATES = 36;
/** half sizes along, up and across. There is room for a sixth, and that is where a ball may lie */
const CASES = [
  [0.36, 0.25, 0.15],
  [0.28, 0.33, 0.14],
  [0.38, 0.17, 0.17],
  [0.24, 0.24, 0.17],
  [0.34, 0.29, 0.13],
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
const wall = (s, c, h) => ({ s, c, h }),
  trolley = (z) => [
    { s: 'trolley', c: [4.5, 0.13, z], h: [0.36, 0.13, 0.5] },
    { s: 'trolley', c: [4.5, 0.62, z + 0.44], h: [0.36, 0.36, 0.03] },
    { s: 'trolley', c: [4.5, 1.0, z + 0.48], h: [0.42, 0.05, 0.05] },
  ];
const CUP = { t: 'cup', s: 'bucket', c: [4.35, 0.45, -4.3], r: 0.42, h: 0.45, wall: 0.02 };
const list = () => [
  { s: 'ground', c: [0, -0.25, 0], h: [X + 0.5, 0.25, Z + 0.5] },
  wall('ceiling', [0, H + 0.25, 0], [X + 0.5, 0.25, Z + 0.5]),
  wall('back', [0, H / 2, -Z - 0.25], [X + 0.5, H / 2, 0.25]),
  wall('yellow', [0, H / 2, Z + 0.25], [X + 0.5, H / 2, 0.25]),
  /* left: a low wall, and glass up to the ceiling. Outside is only light */
  wall('wall', [-X - 0.25, 0.7, 0], [0.25, 0.7, Z]),
  wall('window', [-X - 0.25, 3.2, 0], [0.25, 1.8, Z]),
  /* right: the office behind its glass, level with the wall so that no ball can rest on it */
  wall('shutter', [X + 0.25, 1.4, -0.6], [0.25, 1.4, 1.8]),
  wall('wall', [X + 0.25, 1.4, -4.45], [0.25, 1.4, 2.05]),
  wall('wall', [X + 0.25, 1.4, 3.85], [0.25, 1.4, 2.65]),
  wall('wall', [X + 0.25, 3.9, 0], [0.25, 1.1, Z]),
  /* the carousel: a low island with a hump down the middle that hides where the bags come from */
  { s: 'carousel', c: [0, 0.2, BELT.z], h: [3.12, 0.2, 1.17] },
  { s: 'carousel', c: [0, 0.6, BELT.z], h: [2.1, 0.24, 0.27] },
  /* up to the ceiling: a ball that came to rest on top would be hard to ask back */
  { s: 'board', c: [0, 4.05, -Z + 0.09], h: [2.2, 0.95, 0.09] },
  { s: 'pillar', cyl: 1, c: [-3.75, H / 2, -2.5], r: 0.34, h: H / 2 },
  { s: 'counter', c: [-4.95, 0.54, 2.3], h: [0.55, 0.54, 1.3] },
  { s: 'deskbell', cyl: 1, c: [-4.75, 1.18, 1.75], r: 0.15, h: 0.1 },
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
  shutter: { label: 'the window of the unclaimed baggage office', mat: 'glass', call: true, risk: 1.5 },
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
/** the board: rows of { time, to, who, status, kind } from flights() in baggage.js, and big underneath how long a match has left */
function paint(c, { rows, clock }, jolt = 0) {
  const g = c.getContext('2d'),
    { width: W, height: Q } = c,
    COL = { real: '#ffd56b', dream: '#fff1d6', true: '#8fe3cf', gone: '#8a84b4' };
  g.fillStyle = '#2b2547';
  g.fillRect(0, 0, W, Q);
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  const row = (t, x, y, px, col, w) => {
    g.font = `${px}px "Dela Gothic One", sans-serif`;
    g.fillStyle = col;
    g.save();
    g.translate(x + (jolt ? Math.sin(x + y * 3 + jolt * 40) * 22 * jolt : 0), y + (jolt ? Math.sin(x * 7.7 + y + jolt * 50) * 26 * jolt : 0));
    g.fillText(t, 0, 0, w);
    g.restore();
  };
  const n = clock ? 4 : 5,
    h = Q / (clock ? 5.6 : 5);
  for (let i = 0; i < n; i++) {
    const r = rows[i],
      y = h * (i + 0.5);
    g.fillStyle = i % 2 ? '#352f58' : '#3f3868';
    g.fillRect(14, y - h * 0.44, W - 28, h * 0.88);
    if (!r) continue;
    const k = COL[r.kind] || COL.dream,
      px = h * 0.5;
    row(r.time, 44, y, px, k, 150);
    row(r.to.toUpperCase(), 222, y, px, k, 640);
    row(r.who, 890, y, px, k, 230);
    row(r.status.toUpperCase(), 1140, y, px, r.kind === 'real' ? '#8fe3cf' : k, 360);
    g.fillStyle = '#2b2547';
    g.fillRect(14, y - 2, W - 28, 3); /* where the flaps fold */
  }
  if (clock) {
    g.fillStyle = '#f2552c';
    g.fillRect(14, h * 4 + 8, W - 28, Q - h * 4 - 22);
    row(/\d/.test(clock) ? `LAST CALL IN ${clock}` : clock, 60, h * 4 + (Q - h * 4) / 2, h * 0.86, '#fff1d6', W - 120);
  }
}
/** what moves, and what is written: called when the room is there. w: the world, place.model(item): one more piece as a group */
function dress(w, place, T) {
  const g = w.g,
    calm = (o) => o.traverse((q) => (q.castShadow = false));
  RUBBER.forEach(([x, z, hx, hz, dx, dz], i) => {
    const p = { x, y: BELT.y - 0.025, z: BELT.z + z, yaw: 0, vx: dx * BELT.v, vy: 0, vz: dz * BELT.v };
    w.phys.addMover({
      id: 'belt' + i,
      pose: () => p,
      col: [solid({ s: 'carousel', c: [0, 0, 0], h: [hx, 0.025, hz] })],
    });
  });
  /* the plates. Each lies on the next, so the belt can go round its corners */
  const kinds = [0, 1].map((n) => place.model({ kind: 't_slat', n }));
  for (let i = 0; i < PLATES; i++) {
    const o = i < 2 ? kinds[i] : kinds[i % 2].clone();
    calm(o);
    o.pose = (t) => onBelt(t, (i * 6) / PLATES, -0.006 + (i % 2) * 0.004);
    g.add(o);
    w.riders.push(o);
  }
  CASES.forEach(([a, h, b], i) => {
    const o = place.model({ kind: 't_case', n: i, box: [a, h, b] }),
      pose = (t) => onBelt(t, i, h);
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
  /* the leak the bucket stands under. Nobody has found where it comes from */
  const [x, , z] = CUP.c,
    drop = new T.Mesh(new T.SphereGeometry(0.028, 8, 6), new T.MeshBasicMaterial({ color: '#c9f0f4' }));
  drop.scale.y = 1.6;
  drop.pose = (t) => {
    const u = t % 2.6;
    return { x, y: u < 0.95 ? H - 0.05 - 4.9 * u * u : -1, z, yaw: 0 };
  };
  g.add(drop);
  w.riders.push(drop);
  /* the board shows the flights and the time that is left, and rattles when it is hit */
  const c = document.createElement('canvas');
  c.width = 1536;
  c.height = 600;
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  const b = new T.Mesh(new T.PlaneGeometry(4.2, 1.64), new T.MeshBasicMaterial({ map: tex }));
  g.add(b);
  let said = null,
    shake = 0,
    was = 0;
  w.board = { hit: (v) => (shake = Math.min(1, 0.3 + v * 0.08)), clock: '', rows: [] };
  b.pose = (t) => {
    const dt = Math.min(0.05, Math.max(0, t - was)),
      on = shake > 0,
      key = w.board.clock + w.board.rows.map((r) => r.to + r.status).join();
    was = t;
    shake = Math.max(0, shake - dt * 1.6);
    if (on || said !== key) {
      said = key;
      paint(c, w.board, shake);
      tex.needsUpdate = true;
    }
    return { x: Math.sin(t * 90) * 0.02 * shake, y: 4.02 + Math.sin(t * 71) * 0.012 * shake, z: -Z + 0.186, yaw: 0 };
  };
  w.riders.push(b);
}
/** what a ball touches */
export function hall() {
  const p = assemble({ id: 'airport', light: { sun: LIGHT.sun }, surf: structuredClone(surf), items: [{ kind: 't_bones', list: list() }] }).place;
  p.col.push({ ...CUP, c: [...CUP.c] });
  /** a ball touched something */
  p.hit = (e, w) => e.s === 'board' && e.v > 1 && w.board.hit(e.v);
  return p;
}
/** what you see: hallclay.js */
const LIGHT = { sun: [-68, 30] },
  drawn = () => {
    const S = globalThis.game?.save,
      it = (kind, o) => ({ kind, id: kind, cell: 'all', room: HALL, ...o }),
      shade = [[-X - 0.5, -0.5, -Z - 0.5], [X + 2.6, H, Z + 0.5]];
    return {
      sky: 'gold',
      light: LIGHT,
      docs: [{ items: [it('t_hall', { grey: S?.strangers || 0, to: S?.flight?.to || S?.stranger?.to || 'bangkok' }), it('t_lid'), it('t_glass'), it('t_apron')], shade }],
    };
  };

const inside = (p) => {
  p.x = Math.min(X - 0.3, Math.max(0.3 - X, p.x));
  p.z = Math.min(Z - 0.3, Math.max(0.3 - Z, p.z));
};
/** everything a town has in PLACES. through: not a town. Nobody is ever "at" the airport, so it isn't saved and isn't in any menu */
export const AIRPORT = {
  title: 'The airport',
  through: 1,
  make: hall,
  drawn,
  dress,
  skins: {},
  patches: {},
  from: 'the airport',
  trip: 'To the baggage hall',
  loading: 'Waiting for the belt to start',
  blurb: 'The same baggage hall, whatever city you are coming from. Nobody has ever seen the outside of it.',
  expo: 1.85,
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
