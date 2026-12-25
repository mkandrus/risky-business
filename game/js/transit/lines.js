// The real lines, as places to play in: one vehicle and platform for each city, made in code from plan.js. Here is what a ball touches; clay.js draws
// it, piece for piece in the same place, and art.js has the lettering. Who rides and what happens
// is in onboard.js. A line is a place you pass through (`through`): never where you live, never in a menu.
import { CITIES } from './cities.js';
import { size, furniture } from './plan.js';
import { assemble } from '../map/core.js';
import { STYLE } from './clay.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** a town you can leave by bus or train: where you get on, where you change, and what comes after. built: the stations that are places of their own */
export const LINES = {
  valparaiso: {
    from: 'Plaza Sotomayor',
    to: 'Avenida Argentina',
    then: 'the coach to Santiago, and the airport',
    board: 'Take the 802',
    built: {
      'Plaza Sotomayor': ['#d9b25c', 'By the port. The trolleybus never quite stops.'],
      'Avenida Argentina': ['#c96f5a', 'Coaches to Santiago leave from round the corner.'],
    },
    paint: { wall: '#e9dfc6', low: '#3f7f6a', floor: '#6f6a62', seat: '#8a4a34', out: ['#d98a5a', '#5f8fa8', '#e2c05a', '#b8584a'] },
  },
  bangkok: {
    from: 'Phloen Chit',
    to: 'Phaya Thai',
    then: 'the Airport Rail Link to Suvarnabhumi',
    board: 'Take the skytrain',
    built: {
      'Phloen Chit': ['#6fa8a0', 'Up two flights of stairs, over the traffic.'],
      Siam: ['#4f8f5f', 'Change here for the other green line.'],
      'Phaya Thai': ['#a86a7a', 'Change here for the airport.'],
    },
    paint: { wall: '#eef0ee', low: '#c9cfd2', floor: '#8b9296', seat: '#e0b43c', out: ['#7f8a96', '#9aa6ae', '#6a7682', '#b3a894'] },
  },
  perugia: {
    from: 'Pincetto',
    to: 'Fontivegge',
    then: 'the train to Rome, and the airport',
    board: 'Take the MiniMetrò',
    built: {
      Pincetto: ['#b98a5a', 'The escalators to the old town start here.'],
      Fontivegge: ['#8a8f7a', 'The railway station is across the square.'],
    },
    paint: { wall: '#d9d6cf', low: '#b23a32', floor: '#77736c', seat: '#9aa0a4', out: ['#6f7f4a', '#8f9a5c', '#c9a878', '#5f6f45'] },
  },
};
export const lineId = (city) => 'line_' + city;
export const cityOf = (id) => (id?.startsWith('line_') ? id.slice(5) : null);
export const DOOR_H = 2.35,
  DEEP = 6.2, /* the platform, from its edge to the wall */
  GAP = 0.13; /* between train and platform. A ball fits */
const T = 0.09; /* walls */
/** where the doors are along the car, and half their width */
export function doorsOf(C) {
  const L = size(C)[1];
  if (C.fixed === 'rows') return { z: [-L / 2 + 1.35, L * 0.26], w: 0.68 };
  if (C.fixed === 'benches') return { z: [-1.5, -0.5, 0.5, 1.5].map((k) => (k * L) / 4), w: 0.66 };
  return { z: [0], w: 0.8 };
}
export const reachOf = (C) => Math.min(9.5, size(C)[1] / 2 + 1.6); /* half the length of the platform */
/** the window that will not close, in the 802: middle z, half width, sill, top */
export const openWindow = (C) => (C.fixed === 'rows' ? { z: 0.62, w: 0.42, y0: 1.15, y1: 1.85 } : null);

/** everything that stands still */
function build(city) {
  const C = CITIES[city],
    P = LINES[city].paint,
    [W, L, H] = size(C),
    D = doorsOf(C),
    R = reachOf(C),
    X = W / 2,
    list = [],
    box = (s, x0, x1, y0, y1, z0, z1, col, o = {}) =>
      list.push({ s, c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h: [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2], col, ...o });
  // ---- the car ----
  box('ground', -X, X, -0.12, 0, -L / 2, L / 2, P.floor);
  box('ceiling', -X - T, X + T, H, H + 0.12, -L / 2 - T, L / 2 + T, P.wall);
  const wall = (s, x0, x1, z0, z1) => {
    /* panel, window, panel: the glass is solid and not drawn, so you can see out */
    box(s, x0, x1, 0, 1.0, z0, z1, P.low);
    box('window', x0, x1, 1.0, 2.05, z0, z1, P.wall, { seen: false });
    box(s, x0, x1, 2.05, H, z0, z1, P.wall);
  };
  const post = (s, x0, x1, z) => box(s, x0, x1, 1.0, 2.05, z - 0.05, z + 0.05, P.wall);
  const hole = openWindow(C);
  if (hole) {
    const { z, w, y0, y1 } = hole;
    wall('left', -X - T, -X, -L / 2, z - w);
    wall('left', -X - T, -X, z + w, L / 2);
    box('left', -X - T, -X, 0, y0, z - w, z + w, P.low);
    box('left', -X - T, -X, y1, H, z - w, z + w, P.wall);
    post('left', -X - T, -X, z - w), post('left', -X - T, -X, z + w);
  } else wall('left', -X - T, -X, -L / 2, L / 2);
  for (let z = -L / 2 + 0.05; z < L / 2; z += 1.9) if (!hole || Math.abs(z - hole.z) > 0.6) post('left', -X - T, -X, z);
  let z0 = -L / 2;
  for (const z of [...D.z, null]) {
    const z1 = z === null ? L / 2 : z - D.w;
    if (z1 - z0 > 0.05) wall('right', X, X + T, z0, z1), post('right', X, X + T, z0 + 0.05), post('right', X, X + T, z1 - 0.05);
    if (z !== null) box('right', X, X + T, DOOR_H, H, z - D.w, z + D.w, P.wall), (z0 = z + D.w);
  }
  for (const s of [-1, 1]) {
    const n = s < 0 ? 'front' : 'rear', a = (s * L) / 2, b = a + s * T;
    box(n, -X - T, X + T, 0, 1.0, a, b, P.low);
    box('window', -X - T, X + T, 1.0, 2.05, a, b, P.wall, { seen: false });
    box(n, -X - T, X + T, 2.05, H, a, b, P.wall);
    post(n, -X, -X + 0.1, a), post(n, X - 0.1, X, a);
  }
  const tint = { seat: P.seat, back: P.seat, pole: '#c8ccd0', glass: '#a9c4c8', bicycle: '#4a6fa5' };
  for (const b of furniture(C)) list.push(b.s === 'pole' ? { ...b, cyl: 1, r: 0.028, h: H / 2, col: tint.pole } : { ...b, col: tint[b.s] });
  // ---- what each city's custom needs ----
  const Q = custom(city);
  if (Q) list.push({ s: Q.s, c: Q.c, h: Q.h, col: Q.col });
  // ---- the platform. Drawn apart ('paint'), because it isn't there between stations ----
  const e = X + T + GAP, m = { m: 'paint' }, far = e + DEEP;
  box('platform', e, far + 0.2, -0.3, 0, -R, R, '#8f8a80', m);
  box('platform', e, e + 0.28, 0, 0.004, -R, R, '#ffd23f', { ...m, solid: false });
  box('stationwall', far, far + 0.2, 0, 4.2, -R, R, '#d8d2c4', m);
  for (const s of [-1, 1]) box('stationwall', e, far, 0, 4.2, s * R, s * (R + 0.2), '#cfc8b8', m);
  box('stationroof', X + 1.4, far + 0.2, 4.2, 4.35, -R, R, '#b8b2a4', m);
  /* lost property: a counter with a bell on it */
  box('counter', far - 0.75, far - 0.1, 0, 1.02, -R + 0.9, -R + 2.7, '#7a5a3c', m);
  box('counter', far - 0.12, far, 1.02, 2.1, -R + 0.9, -R + 2.7, '#4a4038', m);
  list.push({ s: 'deskbell', cyl: 1, c: [far - 0.5, 1.07, -R + 1.3], r: 0.07, h: 0.05, col: '#d9a93a', ...m });
  /* a bench, a bin and the way out */
  box('bench', far - 0.55, far - 0.1, 0.38, 0.46, 0.4, 2.2, '#5a6a72', m);
  for (const z of [0.5, 2.1]) box('bench', far - 0.5, far - 0.15, 0, 0.38, z - 0.04, z + 0.04, '#5a6a72', m);
  box('exit', far - 1.7, far - 0.3, 2.4, 2.8, R - 0.12, R, '#2f7f5a', m);
  box('exit', far - 1.6, far - 0.4, 0, 2.3, R - 0.03, R, '#26343a', { ...m, solid: false });
  for (const x of [far - 1.65, far - 0.35]) box('exit', x - 0.05, x + 0.05, 0, 2.4, R - 0.08, R, '#2f7f5a', { ...m, solid: false });
  return {
    list,
    surf: {
      ground: { label: 'the floor', mat: 'plastic', call: false, risk: 0 },
      ceiling: { label: 'the ceiling', mat: 'tin', call: true, risk: 1 },
      left: { label: 'the wall under the windows', mat: 'metal', call: true, risk: 1 },
      right: { label: 'the wall by the doors', mat: 'metal', call: true, risk: 1 },
      front: { label: 'the front of the ' + C.ride, mat: 'metal', call: true, risk: 1 },
      rear: { label: 'the back of the ' + C.ride, mat: 'metal', call: true, risk: 1 },
      window: { label: 'a window', mat: 'glass', call: true, risk: 1.5 },
      seat: { label: 'a seat', mat: 'cloth', call: true, risk: 1 },
      back: { label: 'the back of a seat', mat: 'plastic', call: true, risk: 1.5 },
      pole: { label: 'a pole', mat: 'metal', call: true, risk: 3 },
      glass: { label: 'the glass by the doors', mat: 'glass', call: true, risk: 1.5 },
      bicycle: { label: 'the bicycle nobody owns', mat: 'metal', call: true, risk: 2 },
      door: { label: 'the doors', mat: 'metal', call: true, risk: 1.5 },
      ...(Q ? { [Q.s]: { label: Q.label, mat: Q.mat, call: true, risk: 4, size: 0.3 } } : {}),
      platform: { label: 'the platform', mat: 'stone', call: true, risk: 1 },
      stationwall: { label: 'the station wall', mat: 'plaster', call: true, risk: 1 },
      stationroof: { label: 'the station roof', mat: 'plaster', call: true, risk: 1.5 },
      counter: { label: 'the lost property counter', mat: 'wood', call: true, risk: 1 },
      deskbell: { label: 'the bell on the counter', mat: 'bell', call: true, risk: 4, size: 0.25 },
      bench: { label: 'the bench', mat: 'wood', call: true, risk: 1.5 },
      exit: { label: 'the way out sign', mat: 'tin', call: true, risk: 2.5 },
    },
  };
}
/** what it looks like, for stage.js: the vehicle, the station (which isn't there between stops), and what goes by outside */
function drawn(city) {
  const S = STYLE[city],
    C = CITIES[city],
    [, L] = size(C),
    hole = openWindow(C),
    shade = [[-5, -1, -L / 2 - 2], [size(C)[0] / 2 + DEEP + 1.5, 6, L / 2 + 2]],
    it = (kind, o) => ({ kind, id: kind, city, cell: 'all', ...o });
  return {
    sky: S.sky,
    light: S.light,
    docs: [
      { items: [it('t_car', { hole, toy: custom(city) }), it('t_panes', { hole })], shade },
      { items: [it('t_station')], shade },
      { items: [it('t_out')], shade: [[0, 0, 0], [1, 1, 1]] },
    ],
  };
}
/** what a ball touches, in the form every place has it */
const feel = (city) => {
  const { list, surf } = build(city);
  return assemble({ id: lineId(city), light: { sun: STYLE[city].light.sun }, surf, items: [{ kind: 't_bones', list }, ...drawn(city).docs.flatMap((d) => d.items).filter((q) => q.kind !== 't_out')] }).place;
};

/** the small thing on board that a custom of the city is about. id: which custom in cities.js, n: how many hits */
export function custom(city) {
  const C = CITIES[city], [W, L, H] = size(C), D = doorsOf(C), X = W / 2;
  return {
    valparaiso: { i: 0, n: 3, s: 'stopbell', label: 'the button nobody has ever pressed', mat: 'bell', col: '#e03a2f', c: [X - 0.03, 1.62, D.z[1] - D.w - 0.22], h: [0.03, 0.09, 0.09] },
    bangkok: { i: 2, n: 4, s: 'vent', label: 'the little flap on the vent', mat: 'tin', col: '#5fc7d8', c: [0.35, H - 0.06, 0], h: [0.2, 0.05, 0.3] },
    perugia: { i: 0, n: 2, s: 'latch', label: 'the latch of the little window', mat: 'metal', col: '#d9a93a', c: [-X + 0.03, 1.92, -0.7], h: [0.03, 0.08, 0.12] },
  }[city];
}

/** the same words a town has, see places.js */
function place(city) {
  const C = CITIES[city], N = LINES[city], [W, L] = size(C), D = doorsOf(C), R = reachOf(C), X = W / 2, e = X + T + GAP, far = e + DEEP;
  return {
    through: 1,
    city,
    title: C.vehicle,
    from: `a station in ${C.title}`,
    trip: `Down to the station`,
    loading: 'Waiting on the yellow line',
    arrive: '',
    blurb: '',
    make: () => feel(city),
    drawn: () => drawn(city),
    skins: {},
    patches: {},
    expo: 1.85,
    seaY: -40,
    deepY: -0.6,
    maxClimb: 1.2,
    bounds: [far + 1, Math.max(L / 2, R) + 1],
    play: [-X, far, -Math.max(L / 2, R), Math.max(L / 2, R), -0.3],
    safe: [e + 0.6, far - 1.2, -R + 1, R - 1],
    walk: (p) => {
      /* the car, the platform, and the doorways between them */
      const inDoor = D.z.some((z) => Math.abs(p.z - z) < D.w - 0.18);
      if (p.x < X - 0.24 || (p.x < X + 0.2 && !inDoor)) {
        p.x = clamp(p.x, -X + 0.26, X - 0.24);
        p.z = clamp(p.z, -L / 2 + 0.26, L / 2 - 0.26);
      } else if (p.x < e + 0.1 && inDoor) return;
      else {
        p.x = clamp(p.x, e + 0.1, far - 0.3);
        p.z = clamp(p.z, -R + 0.3, R - 0.3);
      }
      if (p.y < -3) (p.x = e + 1.5), (p.y = 0.1);
    },
    respawn: [e + 1.6, 0, D.z[0]],
    start: [
      [e + 2.4, clamp(D.z[D.z.length > 2 ? 1 : 0] + 0.6, -R + 1, R - 1), -Math.PI / 2],
      [0, 0, 0],
      [0, 0, 0],
    ],
    homes: [[e + 2, 0], [e + 2, 1]],
    bench: [[e + 2, 0], [e + 2, 1]],
    spots: [[0, 0], [0, -1], [e + 2, 0]],
    posts: [[0.2, 0, 0], [e + 2.4, 0, 0]],
    disp: [far - 0.45, 0, -R + 3.6, -Math.PI / 2],
    tunes: [far - 0.4, 0, R - 0.6],
    look: -Math.PI / 2,
    title_: [[e + 3, 1, 3], [0, 1.4, 0]],
    sunBox: [-4, 4, -8, 8],
    where: 'The machine is on the platform, by the lost property counter.',
    help: ['Somebody on the platform', 'Is this anybody’s?'],
    alone: 1, /* Juno and Teo go ahead */
    moving: [],
    dares: [],
    sea: '',
    reach: () => false,
    danger: () => false,
    path: (p, to) => to,
    lost: ['is gone', 'It went between two stations.'],
    ride: {
      /* onboard.js decides when: see `fell` */
      gap: [{
        valparaiso: 'went under the 802',
        bangkok: 'went down the gap',
        perugia: 'went round with the cable',
      }[city], {
        valparaiso: 'Between the step and the kerb, and then the trolleybus left, as it always does. A dog looked at the place for a while.',
        bangkok: 'A very small sound, much later. There is a street down there, and noodles, and somebody looking up.',
        perugia: 'Between the cabin and the platform, down to the cable. It is on its way round under the hill now, with all the cabins, and it will never have to get off.',
      }[city], 'y', 1e9, () => false],
      window: ['left by the window', 'Out over the port, at the speed of a bus. It bounced once on the roof of a bakery. That is the last anybody saw.', 'y', 1e9, () => false],
    },
  };
}
export const LINE_PLACES = Object.fromEntries(Object.keys(LINES).map((c) => [lineId(c), place(c)]));
