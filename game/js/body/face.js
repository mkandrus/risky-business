// The drawn face. Eyes, brows, mouth and blush are flat coloured shapes laid on the head, redrawn as geometry each time they
// change: razor sharp at any distance, no texture to upload, and they take the same light as the skin around them.
//
// The drawing: a tall solid dark eye with at most a sliver of white, a heavy lid with a flick, a short fat brow that does the acting,
// one hot band of blush across nose and cheeks, and a mouth that is one clear shape. No irises, no sparkles.
//
// Every shape is a strip: a row of columns, each with a few points from top to bottom. The number of points never changes, so an
// expression only moves them. The strips are listed back to front and painted in that order.
import { INDEX, settle } from '../anim/skeleton.js';
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
  mix = (a, b, t) => a + (b - a) * t,
  smooth = (a, b, v) => ((v = clamp((v - a) / (b - a))), v * v * (3 - 2 * v));
// What a face can do.
// open: upper lid, 1 = a relaxed eye. low: lower lid pushed up by the cheek. arc: how a shut eye curves (+ happy).
// tilt: slant of the upper lid (+ worried, - fierce). by, ba, bc: brow height, slant (+ worried, - fierce), bend. one: the brow and
// lid on their left lift, the other side drops. mw: half width of the mouth against normal. mc: corners up. mo: how far it opens.
// mr: round instead of a wedge. teeth: 0 none, 1 a white block that fills the wedge, 2 clenched. tg: tongue.
// skew: one-sided. mx: the mouth slides to one side. red: blush
const REST = {
  open: 0.86,
  low: 0.04,
  arc: 0.3,
  tilt: 0.04,
  by: 0.32,
  ba: 0.12,
  bc: 0.2,
  one: 0.3,
  mw: 1.4,
  mc: 0.62,
  mo: 0,
  mr: 0,
  teeth: 0,
  tg: 0,
  skew: 0.3,
  mx: 0,
  my: 0,
  red: 0.8,
  puff: 0,
};
export const MOODS = {
  neutral: {},
  happy: {
    open: 0.92,
    low: 0.16,
    tilt: 0.12,
    by: 0.45,
    ba: 0.2,
    bc: 0.3,
    one: 0.2,
    mw: 1.8,
    mc: 0.95,
    mo: 0.62,
    teeth: 1,
    skew: 0.35,
    mx: 0,
    red: 1,
  },
  grin: {
    open: 0,
    low: 0,
    arc: 1,
    tilt: 0,
    by: 0.7,
    ba: 0.1,
    bc: 0.5,
    one: 0.1,
    mw: 2.02,
    mc: 1.05,
    mo: 1.12,
    teeth: 0.62,
    tg: 0.75,
    skew: 0.2,
    mx: 0.05,
    red: 1.15,
  },
  focus: {
    open: 0.6,
    low: 0.2,
    tilt: -0.75,
    by: -0.75,
    ba: -0.95,
    bc: -0.1,
    one: 0.25,
    mw: 1.15,
    mc: -0.35,
    mo: 0,
    skew: 0.5,
    mx: 0.15,
    red: 0.6,
  },
  wow: {
    open: 1.22,
    low: -0.1,
    tilt: 0,
    by: 1.3,
    ba: 0.25,
    bc: 0.55,
    one: 0,
    mw: 1.12,
    mc: 0.1,
    mo: 1.35,
    mr: 1,
    teeth: 0.24,
    tg: 0.5,
    skew: 0,
    mx: 0,
    red: 0.9,
  },
  sad: {
    open: 0.74,
    low: 0.1,
    tilt: 0.75,
    by: 0.25,
    ba: 1.25,
    bc: -0.1,
    one: 0,
    mw: 1.25,
    mc: -0.95,
    mo: 0,
    skew: 0.15,
    mx: 0,
    red: 0.9,
  },
  smug: {
    open: 0.52,
    low: 0.14,
    tilt: -0.12,
    by: 0.25,
    ba: -0.25,
    bc: 0.45,
    one: 1.1,
    mw: 1.7,
    mc: 0.75,
    mo: 0.2,
    teeth: 1,
    skew: 1.15,
    mx: 0.15,
    red: 0.8,
  },
  wince: {
    open: 0,
    low: 0,
    arc: -0.7,
    tilt: 0.2,
    by: -0.7,
    ba: 0.75,
    bc: -0.4,
    one: 0.35,
    mw: 1.75,
    mc: -0.1,
    mo: 0.5,
    teeth: 2,
    skew: 0.3,
    mx: 0,
    red: 1,
  },
  sleepy: {
    open: 0.3,
    low: 0.02,
    tilt: 0.45,
    by: 0.35,
    ba: 0.55,
    bc: 0.1,
    one: 0.35,
    mw: 0.95,
    mc: 0.05,
    mo: 0.32,
    mr: 0.8,
    skew: 0,
    mx: 0,
    red: 0.8,
  },
};
const KEYS = Object.keys(REST);
/** what a face does when nothing is happening: look.face.rest. Every other expression starts from here */
export const RESTS = {
  smirk: {},
  smile: {
    open: 0.68,
    low: 0.34,
    tilt: 0.05,
    by: 0.4,
    ba: 0.08,
    bc: 0.35,
    one: 0.12,
    mw: 1.95,
    mc: 0.95,
    mo: 0.62,
    teeth: 1,
    skew: 0.2,
    mx: 0.05,
    red: 0.95,
  },
  grin: {
    open: 0.62,
    low: 0.4,
    tilt: 0.05,
    by: 0.45,
    ba: 0.1,
    bc: 0.4,
    one: 0.08,
    mw: 2.15,
    mc: 1,
    mo: 0.86,
    teeth: 0.86,
    skew: 0.1,
    mx: 0,
    red: 1,
  },
  level: {
    open: 0.82,
    low: 0.14,
    tilt: 0,
    by: 0,
    ba: 0,
    bc: 0.1,
    one: 0.04,
    mw: 1.75,
    mc: 0.42,
    skew: 0.08,
    mx: 0,
    red: 0.7,
  },
  // friendly and calm: open eyes, high flat brows, a small closed smile
  kind: {
    open: 1,
    low: 0.02,
    tilt: 0.04,
    by: 0.6,
    ba: 0.3,
    bc: 0.3,
    one: 0,
    mw: 1.35,
    mc: 0.55,
    skew: 0.04,
    mx: 0,
    red: 0.45,
  },
  // the same, a little more of it
  warm: {
    open: 0.98,
    low: 0.08,
    tilt: 0.04,
    by: 0.65,
    ba: 0.3,
    bc: 0.4,
    one: 0,
    mw: 1.6,
    mc: 0.8,
    skew: 0.04,
    mx: 0,
    red: 0.6,
  },
  // at ease, no smile
  easy: {
    open: 0.74,
    low: 0.06,
    tilt: -0.04,
    by: 0.02,
    ba: 0,
    bc: 0.05,
    one: 0.05,
    mw: 1.5,
    mc: 0.02,
    skew: 0.12,
    mx: 0.05,
    red: 0.6,
  },
  // a baby taking everything in
  coo: {
    open: 0.98,
    low: 0.04,
    tilt: 0.04,
    by: 0.55,
    ba: 0.12,
    bc: 0.5,
    one: 0,
    mw: 1.05,
    mc: 0.4,
    skew: 0.1,
    mx: 0,
    red: 1,
  },
  deadpan: {
    open: 0.7,
    low: 0.02,
    tilt: 0,
    by: 0.1,
    ba: 0,
    bc: 0.25,
    one: 0,
    mw: 1.2,
    mc: 0,
    skew: 0,
    mx: 0,
    red: 0.7,
  },
};
/** the ball at the end of each nose, seen from the front: [half width, half height, height on the face] */
const TIPS = {
  button: [0.0128, 0.0094, 1.4335],
  baby: [0.0092, 0.0068, 1.4358],
  child: [0.0116, 0.0086, 1.4345],
  soft: [0.0128, 0.0088, 1.432],
  long: [0.0102, 0.0082, 1.4295],
  straight: [0.0116, 0.0088, 1.4315],
  broad: [0.0134, 0.0092, 1.43],
  hook: [0.0104, 0.0096, 1.4285],
};
/** face options: what each number in look.face means. The wardrobe lists the choices */
export const EYES = {
  // w, h: size of the dark oval. sq: how square its ends are. white: how much shows. slant: outer corner up. lid, wing: line and flick
  tall: { w: 1, h: 1, sq: 2, white: 0.75, slant: 0.1, lid: 1, wing: 1 },
  almond: { w: 1.12, h: 0.86, sq: 2.0, white: 1.1, slant: 0.26, lid: 1.05, wing: 1.5 },
  bean: { w: 0.95, h: 0.84, sq: 2.5, white: 0.5, slant: -0.12, lid: 1, wing: 0.5 },
  small: { w: 0.8, h: 0.74, sq: 2.2, white: 0, slant: 0, lid: 0.8, wing: 0.2 },
  // drawn from life: lower and wider, the lid resting on the dark
  natural: { w: 1.02, h: 0.7, sq: 2.1, white: 1.15, slant: 0.1, lid: 0.85, wing: 0.5 },
  gentle: { w: 1.06, h: 0.66, sq: 2.05, white: 1.0, slant: 0.2, lid: 1.05, wing: 1 },
  // set back under the brow, small and level
  deep: { w: 0.92, h: 0.64, sq: 2.2, white: 1.15, slant: 0.02, lid: 1.15, wing: 0.15 },
  // long, the lower lid pushed up into an arch when they smile
  crescent: { w: 1.24, h: 0.84, sq: 2, white: 0.85, slant: 0.12, lid: 1.05, wing: 1, up: 0.2 },
  // wide awake
  round: { w: 1.22, h: 0.9, sq: 2, white: 1, slant: 0.04, lid: 0.8, wing: 0.7 },
  // a fold of the upper lid lies over the eye
  hooded: { w: 1.14, h: 0.7, sq: 2.1, white: 0.95, slant: -0.1, lid: 1.05, wing: 0.1, hood: 1 },
  // From here on the upper lid is a bow with a highest point of its own, not a nearly straight edge across the dark: that bow is what
  // tells one pair of eyes from another. peak: where it is highest, -1 inner corner, 1 outer. bow: how far it falls from there to
  // the corners. turn: both lids tipped, outer corner up (+) or down (-). arch: in a smile the lower lid becomes a bow as well, this
  // high. fan: short lashes at the outer corner
  upswept: { w: 1.1, h: 0.8, sq: 2, white: 0.9, lid: 1.2, wing: 1.4, up: 0.12, peak: 0.25, bow: 0.6, turn: 0.17 },
  snug: { w: 0.92, h: 0.68, sq: 2.1, white: 1, lid: 0.9, wing: 0.1, up: 0.1, peak: -0.15, bow: 0.55, turn: -0.03 },
  drooping: { w: 1, h: 0.8, sq: 2, white: 1, lid: 0.85, wing: 0.2, arch: 0.24, peak: -0.25, bow: 0.75, turn: -0.22 },
  slim: { w: 1.2, h: 0.74, sq: 2, white: 0.85, lid: 0.95, wing: 0.3, arch: 0.18, peak: -0.1, bow: 0.55, turn: -0.06 },
  rainbow: { w: 1.12, h: 0.92, sq: 2, white: 0.7, lid: 0.9, wing: 0.2, arch: 0.38, peak: 0, bow: 0.9, turn: -0.04 },
  domed: { w: 1.04, h: 0.84, sq: 2, white: 0.9, lid: 1.15, wing: 0.9, up: 0.1, peak: 0.1, bow: 0.75, turn: 0.06 },
  level: { w: 1.04, h: 0.64, sq: 2.1, white: 1, lid: 1, wing: 0.1, up: 0.12, peak: 0.2, bow: 0.45, turn: 0 },
  open: {
    w: 1.18,
    h: 0.88,
    sq: 2,
    white: 1.1,
    lid: 0.95,
    wing: 0.8,
    up: 0.04,
    peak: 0,
    bow: 0.75,
    turn: 0.08,
    fan: 0.95,
  },
  inset: { w: 1.06, h: 0.72, sq: 2.1, white: 1, lid: 1.05, wing: 0.3, up: 0.1, peak: -0.3, bow: 0.6, turn: 0.08 },
  swept: {
    w: 1.2,
    h: 0.78,
    sq: 2,
    white: 0.8,
    lid: 1.15,
    wing: 1.1,
    up: 0.1,
    peak: 0.2,
    bow: 0.65,
    turn: 0.07,
    fan: 0.75,
  },
  bead: { w: 0.88, h: 0.72, sq: 2, white: 0.8, lid: 0.75, wing: 0, up: 0.16, peak: 0, bow: 0.75, turn: -0.1 },
  // p01 to p08
  upright: { w: 1, h: 1, sq: 2, white: 0.75, lid: 1, wing: 1, up: 0.06, peak: -0.1, bow: 0.5, turn: 0.04 },
  still: { w: 1.2, h: 0.9, sq: 2, white: 1, lid: 0.8, wing: 0.7, up: 0.05, peak: 0.1, bow: 0.4, turn: 0.05 },
  leaf: { w: 1.12, h: 0.86, sq: 2, white: 1.05, lid: 1.05, wing: 1.5, up: 0.1, peak: 0.2, bow: 0.65, turn: 0.13 },
  pip: { w: 0.8, h: 0.76, sq: 2.1, white: 0, lid: 0.8, wing: 0.2, up: 0.12, peak: 0, bow: 0.6, turn: -0.04 },
  // p09 to p16
  // the outer half of the lid hangs a little, where a fold lay over it
  folded: { w: 1.14, h: 0.72, sq: 2.1, white: 0.95, lid: 1.05, wing: 0.1, up: 0.1, peak: -0.35, bow: 0.5, turn: -0.1 },
  // long and calm
  mellow: { w: 1.12, h: 0.73, sq: 2, white: 0.95, lid: 0.95, wing: 0.6, peak: -0.05, bow: 0.6, turn: -0.05, up: 0.14 },
  // round, for behind glasses
  moon: { w: 1.22, h: 0.9, sq: 2, white: 1, lid: 0.85, wing: 0.7, up: 0.05, peak: 0.05, bow: 0.7, turn: 0.02 },
  // tall ovals, the lid only just bowed
  oblong: { w: 1, h: 1, sq: 2, white: 0.75, lid: 1, wing: 1, up: 0.08, peak: -0.2, bow: 0.4, turn: -0.04 },
  // the flick leads, and the lid climbs towards it
  winged: { w: 1.12, h: 0.86, sq: 2, white: 1.05, lid: 1.05, wing: 1.5, up: 0.12, peak: 0.3, bow: 0.6, turn: 0.14 },
  // long and dark, level
  warm: { w: 1.12, h: 0.84, sq: 2, white: 1.05, lid: 1.05, wing: 1, up: 0.12, peak: 0.12, bow: 0.6, turn: 0.02 },
  // the lower lid laughs first
  merry: { w: 1.04, h: 0.735, sq: 2.05, white: 1.1, lid: 1, wing: 1, arch: 0.22, peak: 0.05, bow: 0.7, turn: -0.02 },
};
export const BROWS = {
  soft: { w: 1, t: 1, bend: 0.35, tilt: 0.05, taper: 0.4 },
  thick: { w: 1.08, t: 1.3, bend: 0.2, tilt: 0.02, taper: 0.5 },
  straight: { w: 1.05, t: 1.05, bend: 0, tilt: -0.02, taper: 0.55 },
  bar: { w: 1.16, t: 1.35, bend: 0.12, tilt: 0.02, taper: 1.3 },
  arch: { w: 1.1, t: 0.85, bend: 0.75, tilt: 0.02, taper: 0.7 },
  thin: { w: 1, t: 0.62, bend: 0.7, tilt: 0.1, taper: 0.35 },
  // with a highest point of their own (peak: -1 inner end, 1 outer end), where the ones above are an even bow
  wing: { w: 1.16, t: 0.85, bend: 0.75, tilt: 0.06, taper: 0.5, peak: 0.4 },
  corner: { w: 1.14, t: 0.95, bend: 0.9, tilt: 0.04, taper: 0.45, peak: 0.3 },
  roof: { w: 1.1, t: 1.05, bend: 0.4, tilt: 0.03, taper: 0.7, peak: 0.35 },
  slope: { w: 1.08, t: 0.95, bend: 0.5, tilt: -0.03, taper: 0.6, peak: -0.25 },
  long: { w: 1.26, t: 1, bend: 0.25, tilt: 0.02, taper: 0.7, peak: 0.3 },
  bold: { w: 1.14, t: 1.35, bend: 0.45, tilt: 0.06, taper: 0.8, peak: 0.4 },
};
export const MOUTHS = {
  plain: { w: 1, lip: 0.6 },
  wide: { w: 1.14, lip: 0.5 },
  small: { w: 0.82, lip: 0.8 },
  full: { w: 0.95, lip: 1.4 },
};
const EX = 0.0405, // the middle of an eye
  EY = 1.4685,
  RX = 0.0136, // the dark oval
  RY = 0.0232,
  MY = 1.3925;

function read(t, x, y) {
  const a = clamp((x - t.x0) / t.step, 0, t.nx - 1.001),
    b = clamp((y - t.y0) / t.step, 0, t.ny - 1.001),
    i = a | 0,
    j = b | 0,
    u = a - i,
    v = b - j,
    Z = t.data,
    k = j * t.nx + i;
  return ((Z[k] * (1 - u) + Z[k + 1] * u) * (1 - v) + (Z[k + t.nx] * (1 - u) + Z[k + t.nx + 1] * u) * v) * 1e-5;
}
/** the head's surface seen from the front: a small table of depths. d: { x0, y0, step, nx, ny, z: Int16Array (0.01 mm) } */
export class Relief {
  constructor(d) {
    Object.assign(this, d);
  }
  z(x, y) {
    const n = this.nose;
    if (n && x > n.x0 && y > n.y0 && x < n.x0 + n.step * (n.nx - 1) && y < n.y0 + n.step * (n.ny - 1))
      return read(n, x, y);
    return read(this, x, y);
  }
  /** the same face with that nose */
  wearing(id) {
    const r = Object.create(this);
    r.nose = this.noses?.[id] || this.noses?.button;
    return r;
  }
  /** the direction the light sees there: the whole front of the face is one plane, barely bent. Same as headLight in tools/body */
  normal(x) {
    const l = Math.sqrt(1 + 4.84 * x * x);
    return [(2.2 * x) / l, 0, 1 / l];
  }
}
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** a colour between two, k 0..1, as '#rrggbb' */
export const blendHex = (a, b, k) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
/** 0 at the highest point p, 1 at both ends (-1 and 1): a bow that need not be highest in the middle */
const fall = (v, p) => ((v - p) / (v < p ? 1 + p : 1 - p)) ** 2;
/** look.face.mild: that much of a scowl or a smirk is left out, for somebody whose lids and brows would make a glare of it */
const milder = (o, k) => {
  const less = (v) => (v < 0 ? v * (1 - k) : v);
  return { ...o, tilt: less(o.tilt), ba: less(o.ba), by: less(o.by), one: o.one * (1 - 0.6 * k) };
};
export const rgb = (h) => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));

export class Face {
  /**
   * relief: Relief. light(x, y, z) -> normal: how the skin there is shaded. warp(p): the same change of shape the head got.
   * The arrays P, N, C, F belong to one mesh; `changed` says that P must be uploaded again
   */
  constructor(relief, normalAt, look, skin, warp) {
    this.relief = relief;
    this.normalAt = normalAt;
    this.warp = warp;
    this.rest = { ...REST, ...RESTS[look.rest] };
    this.now = { ...this.rest };
    this.gx = this.gy = this.shut = this.say = 0;
    this.strips = [];
    this.restyle(look, skin);
  }
  restyle(look = {}, skin = {}) {
    this.f = look;
    this.rest = { ...REST, ...RESTS[look.rest] };
    this.skin = skin;
    this.e = EYES[look.eyes] || EYES.tall;
    this.b = BROWS[look.brows] || BROWS.soft;
    this.m = MOUTHS[look.mouth] || MOUTHS.plain;
    this.layout();
    this.redraw();
  }
  set(name, amount = 1) {
    const m = MOODS[name] || MOODS.neutral,
      r = this.rest,
      own = !name || name === 'neutral' || !MOODS[name];
    for (const k of KEYS) this.now[k] = own ? r[k] : mix(r[k], m[k] ?? REST[k], amount);
    this.redraw();
  }
  /** a mix of several at once: { happy: .6, wow: .4 } */
  blend(o) {
    for (const k of KEYS) {
      const r = this.rest[k];
      let v = r;
      for (const n in o) if (n !== 'neutral') v += ((MOODS[n]?.[k] ?? REST[k]) - r) * o[n];
      this.now[k] = v;
    }
    this.redraw();
  }
  look(x, y) {
    if (Math.abs(x - this.gx) + Math.abs(y - this.gy) < 0.004) return;
    this.gx = clamp(x, -1, 1);
    this.gy = clamp(y, -1, 1);
    this.redraw();
  }
  blink(k) {
    k = clamp(k);
    if (k === this.shut) return;
    this.shut = k;
    this.redraw();
  }
  talk(k) {
    k = clamp(k);
    if (Math.abs(k - this.say) < 0.004) return;
    this.say = k;
    this.redraw();
  }
  redraw() {
    this.dirty = true;
  }
  layout() {
    // [id, columns, rows, colour, how far off the skin]
    const f = this.f,
      s = this.skin,
      ink = f.lash || '#2a1420',
      L = [];
    const add = (id, n, m, color, off = 0.0005) => L.push({ id, n, m, color: rgb(color), off });
    add('blush', 81, 9, s.flushed || s.blush, 0.0012);
    add('nose', 12, 5, s.nose || s.tip || s.blush, 0.0014);
    add('noselit', 7, 2, s.nail, 0.0018);
    if (f.ring) add('ring', 12, 2, f.ring, 0.0022);
    if (f.freckles) for (const q of ['l', 'r']) for (let i = 0; i < 6; i++) add('freck' + i + q, 5, 3, s.line, 0.0006);
    for (const q of ['l', 'r']) {
      if (f.shadow) add('lid' + q, 16, 3, f.shadow);
      add('white' + q, 28, 3, '#fff6ee', 0.0006);
      add('eye' + q, 30, 3, f.eye || ink, 0.0008);
      if (f.pupil) add('pupil' + q, 18, 3, ink, 0.0009);
      add('lash' + q, 32, 2, ink, 0.001);
      if (this.e.fan) for (const i of [0, 1]) add('fan' + i + q, 6, 2, ink, 0.0011);
      add('crease' + q, 10, 2, s.line, 0.0006);
      add('brow' + q, 14, 3, f.brow || ink, 0.0014);
    }
    const soft = f.lipColor || blendHex(s.base || '#fbbf97', s.lip, 0.55);
    if (f.lips) add('lipup', 22, 3, soft, 0.0005);
    add('lip', 20, 3, f.lips ? soft : s.lip, 0.0005);
    if (f.creases)
      for (const q of ['l', 'r']) {
        add('fold' + q, 12, 2, s.line, 0.0007);
        add('crow' + q, 7, 2, s.line, 0.0007);
        add('crowb' + q, 7, 2, s.line, 0.0007);
      }
    add('hole', 24, 4, s.mouth || '#6b1530', 0.0006);
    add('tongue', 16, 3, '#f2566a', 0.0007);
    add('teeth', 22, 3, '#fffaf0', 0.0008);
    add('gap', 12, 2, '#e2a9b6', 0.0009);
    add('line', 26, 2, s.edge || '#7a1f34', 0.001);
    add('dimple', 8, 2, s.edge || s.line, 0.001);
    add('under', 8, 2, s.line, 0.0006);
    (f.moles || []).forEach((_, i) => add('mole' + i, 6, 3, '#6a2f2a', 0.0008));
    if (f.plaster) {
      add('plasterdark', 14, 3, s.line, 0.0008);
      add('plaster', 14, 5, '#ffe2b4', 0.0013);
      add('pad', 5, 5, '#f7a878', 0.0016);
      add('holes', 2, 2, '#e08f6c', 0.0017);
    }
    let v = 0,
      t = 0;
    for (const q of L) {
      q.at = v;
      v += q.n * q.m;
      t += (q.n - 1) * (q.m - 1) * 6;
    }
    this.steep = f.nose === 'baby' || f.nose === 'child';
    this.strips = L;
    this.by = Object.fromEntries(L.map((q) => [q.id, q]));
    this.count = v;
    this.P = new Float32Array(v * 3);
    this.N = new Float32Array(v * 3);
    this.C = new Float32Array(v * 3);
    this.F = new Uint16Array(t);
    let i = 0;
    for (const q of L) {
      for (let k = 0; k < q.n * q.m; k++) this.C.set(q.color, (q.at + k) * 3);
      if (q.id === 'blush' && s.base) {
        // round a small nose the rim melts away: seen from the side a hard one breaks the band into pieces
        const b = rgb(s.base),
          rim = this.steep ? 1.9 : 0.9,
          end = this.steep ? 18 : 12;
        for (let k = 0; k < q.n * q.m; k++) {
          const e = Math.min(
            (k % q.m) / rim,
            (q.m - 1 - (k % q.m)) / rim,
            ((k / q.m) | 0) / end,
            (q.n - 1 - ((k / q.m) | 0)) / end,
            1,
          );
          for (let c = 0; c < 3; c++) this.C[(q.at + k) * 3 + c] = b[c] + (q.color[c] - b[c]) * e;
        }
      }
      for (let a = 0; a < q.n - 1; a++)
        for (let b = 0; b < q.m - 1; b++) {
          const o = q.at + a * q.m + b;
          this.F.set([o, o + 1, o + q.m, o + q.m, o + 1, o + q.m + 1], i);
          i += 6;
        }
    }
    this.fresh = true;
  }
  /** put one point of a strip on the skin */
  put(q, c, r, x, y, lift = 0) {
    const i = (q.at + c * q.m + r) * 3,
      p = this.pt || (this.pt = [0, 0, 0]);
    p[0] = x;
    p[1] = y;
    p[2] = this.relief.z(x, y);
    const n = this.normalAt(p[0], p[1], p[2]);
    this.warp?.(p);
    settle(p, 0, 1);
    const o = q.off + lift;
    let m = n;
    if (this.steep) {
      // off the skin along its own slope: lifted only forwards, a band would sink into the sides of a small round nose
      const e = 0.0012,
        a = (this.relief.z(x - e, y) - this.relief.z(x + e, y)) / (2 * e),
        b = (this.relief.z(x, y - e) - this.relief.z(x, y + e)) / (2 * e),
        l = Math.sqrt(a * a + b * b + 1);
      m = [a / l, b / l, 1 / l];
    }
    this.P[i] = p[0] + m[0] * o;
    this.P[i + 1] = p[1] + m[1] * o;
    this.P[i + 2] = p[2] + m[2] * o;
    this.N[i] = n[0];
    this.N[i + 1] = n[1];
    this.N[i + 2] = n[2];
  }
  /** fill a strip from x(u), top(u), bottom(u), u 0..1 */
  area(id, fx, top, bot, lift) {
    const q = this.by[id];
    if (!q) return;
    for (let c = 0; c < q.n; c++) {
      const u = c / (q.n - 1),
        x = fx(u),
        a = top(u, x),
        b = Math.min(a, bot(u, x));
      for (let r = 0; r < q.m; r++) this.put(q, c, r, x, mix(a, b, r / (q.m - 1)), lift ? lift(u, r / (q.m - 1)) : 0);
    }
  }
  /** a brush stroke through (x(u), y(u)) with width w(u), cut square to its direction */
  stroke(id, fx, fy, fw, lift) {
    const q = this.by[id];
    if (!q) return;
    for (let c = 0; c < q.n; c++) {
      const u = c / (q.n - 1),
        e = 0.02,
        a = clamp(u - e),
        b = clamp(u + e),
        dx = fx(b) - fx(a),
        dy = fy(b) - fy(a),
        l = Math.sqrt(dx * dx + dy * dy) || 1,
        s = Math.sign(dx) || 1,
        w = fw(u) / 2;
      for (let r = 0; r < q.m; r++) {
        const k = (1 - (2 * r) / (q.m - 1)) * w * s;
        this.put(q, c, r, fx(u) - (dy / l) * k, fy(u) + (dx / l) * k, lift ? lift(u, r / (q.m - 1)) : 0);
      }
    }
  }
  blob(id, cx, cy, rx, ry, turn = 0) {
    const q = this.by[id];
    if (!q) return;
    const co = Math.cos(turn),
      si = Math.sin(turn);
    for (let c = 0; c < q.n; c++) {
      const a = -Math.cos((c / (q.n - 1)) * Math.PI),
        h = Math.sqrt(Math.max(0, 1 - a * a));
      for (let r = 0; r < q.m; r++) {
        const X = a * rx,
          Y = (1 - (2 * r) / (q.m - 1)) * h * ry;
        this.put(q, c, r, cx + X * co - Y * si, cy + X * si + Y * co);
      }
    }
  }
  /** work the shapes out again if anything changed. Returns true if P must be uploaded */
  update() {
    if (!this.dirty) return false;
    this.dirty = false;
    const f = this.f,
      o = f.mild ? milder(this.now, f.mild) : this.now,
      X = (u) => mix(-1, 1, u);
    // ---- blush: one soft band over the nose and both cheeks, highest on the nose. Its rim fades into the skin (see layout)
    const red = clamp(o.red * (f.blush ?? 1), 0, 1.3),
      reach = 0.087,
      mid = (v) => 1.4395 - 0.0085 * smooth(0.05, 0.75, Math.abs(v)) + 0.004 * o.low,
      fat = (v) =>
        red * (0.0095 + 0.0075 * smooth(0.12, 0.6, Math.abs(v))) * Math.sqrt(Math.max(0, 1 - Math.abs(v) ** 3.2));
    this.area(
      'blush',
      (u) => (0.5 * X(u) + 0.5 * X(u) ** 3) * reach,
      (u, x) => mid(x / reach) + fat(x / reach),
      (u, x) => mid(x / reach) - fat(x / reach),
    );
    // the ball of the nose: a small pink dot with a touch of light, nothing more
    const [nw, nh, ny] = TIPS[f.nose] || TIPS.button;
    this.blob('nose', 0, ny, nw, nh);
    this.stroke(
      'noselit',
      (u) => mix(0.05, 0.66, u) * nw,
      (u) => ny + nh * 0.6 - 0.0016 * u * u,
      (u) => 0.0024 * Math.sin(Math.PI * u),
    );
    // a ring through the middle of the nose, hanging just under the tip
    if (f.ring)
      this.stroke(
        'ring',
        (u) => -Math.cos(Math.PI * u) * 0.0046,
        (u) => ny - nh * 0.78 - Math.sin(Math.PI * u) * 0.0058,
        () => 0.0021,
      );
    for (const [q, s] of [
      ['l', 1],
      ['r', -1],
    ]) {
      const e = this.e,
        size = f.eyeSize ?? 1,
        rx = RX * e.w * size,
        ry = RY * e.h * size,
        cx = EX * (f.gap ?? 1),
        k = clamp(o.open * (f.lid ?? 1) * (1 + (s > 0 ? 0.13 : -0.16) * o.one) * (1 - this.shut), 0, 1.3),
        z = smooth(0.02, 0.26, k),
        cheek = clamp(o.low * (1 + (s > 0 ? -0.3 : 0.4) * o.one), -0.2, 0.8),
        // the whole eye: a little wider than the dark, more on the outside and below
        wx = rx * (1.12 + 0.3 * e.white),
        ox = 0.06 * rx,
        oval = (v, n) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), n)), 1 / n),
        slant = (v) => ((e.slant || 0) - o.tilt * 0.62 * (v > 0 ? 1 : 0.95)) * v * rx,
        // both lids tipped together, and the bow of the upper one
        tip = (v) => (e.turn || 0) * v * rx,
        bow = (v) => (e.bow ? e.bow * ry * fall(v, e.peak) : 0.0035 * v * v),
        lidY = (v) => EY + ry * (2 * k - 1) - bow(v) + slant(v) + tip(v),
        smile = smooth(0.15, 0.4, o.mc),
        under = (v) =>
          EY - ry * mix(1, e.up ? 0.6 : 0.1, cheek) * oval(v, e.sq) + (e.up || 0) * ry * (1 - v * v) * smile + tip(v),
        base = (v) =>
          e.arch
            ? mix(under(v), EY + ry * (e.arch * (1 - v * v) - 0.5 * oval(v, 5)) + tip(v), smile * smooth(0.35, 0.75, k))
            : under(v),
        shutY = (v) => EY - ry * 0.24 + (o.arc * (1 - v * v) - 0.45 * o.arc) * ry * 0.72 + slant(v) * 0.4 + tip(v),
        lo = (v) => mix(shutY(v), base(v), z),
        up = (v) => Math.max(lo(v), mix(shutY(v), Math.min(lidY(v), EY + ry * oval(v, e.sq) + tip(v)), z));
      // a bowed lid meets the lower one before the end of the oval: that is where its line starts, and where the flick leaves it
      let v0 = -1,
        v1 = 0.9;
      if (e.bow && z > 0) {
        const open = (v) => lidY(v) > base(v) + 0.0004;
        while (v0 < e.peak - 0.1 && !open(v0)) v0 += 0.03;
        while (v1 > e.peak + 0.1 && !open(v1)) v1 -= 0.03;
        v0 = mix(-1, v0, z);
        v1 = mix(0.9, v1, z);
      }
      if (f.freckles)
        for (let i = 0; i < 6; i++) {
          const [a, b] = [
            [0.03, 1.437],
            [0.04, 1.431],
            [0.05, 1.438],
            [0.035, 1.425],
            [0.046, 1.424],
            [0.057, 1.43],
          ][i];
          this.blob('freck' + i + q, s * a, b, 0.0013, 0.0012);
        }
      if (f.shadow)
        this.stroke(
          'lid' + q,
          (u) => s * (cx + X(u) * wx * 1.05),
          (u) => up(X(u) * 0.9) + 0.0035,
          (u) => 0.009 * Math.sin(Math.PI * mix(0.05, 0.95, u)) * (0.4 + 0.6 * z),
        );
      this.area(
        'white' + q,
        (u) => s * (cx + ox + X(u) * wx),
        (u) => up(X(u)) - 0.0004,
        (u) => mix(shutY(X(u)), EY + (base(X(u)) - EY) * 0.93, z),
      );
      // the dark: slides inside the white when they look aside
      const gx = this.gx * s * rx * 0.34 - rx * 0.1,
        gy = this.gy * ry * 0.12;
      this.area(
        'eye' + q,
        (u) => s * (cx + clamp(gx + X(u) * rx, ox - wx, ox + wx)),
        (u) => {
          const v = X(u),
            w = clamp((gx + v * rx - ox) / wx, -1, 1);
          return Math.min(up(w), Math.max(lo(w), EY + gy + ry * 1.02 * oval(v, e.sq)));
        },
        (u) => {
          const v = X(u),
            w = clamp((gx + v * rx - ox) / wx, -1, 1);
          return Math.min(
            up(w),
            Math.max(lo(w) - 0.0006, EY + gy - ry * mix(1.02, e.up || e.arch ? 0.6 : 0.1, cheek) * oval(v, e.sq)),
          );
        },
      );
      // light eyes: the dark in the middle hangs from the lid and leaves the colour below and beside it
      if (f.pupil)
        this.area(
          'pupil' + q,
          (u) => s * (cx + clamp(gx + X(u) * rx * f.pupil, ox - wx, ox + wx)),
          (u) => up(clamp((gx + X(u) * rx * f.pupil - ox) / wx, -1, 1)),
          (u) => {
            const w = clamp((gx + X(u) * rx * f.pupil - ox) / wx, -1, 1);
            return Math.min(up(w), Math.max(lo(w), EY + gy + ry * (0.3 - f.pupil * oval(X(u), 2))));
          },
        );
      // the lid: heavy, thickest past the middle, ending in a flick
      const tk = 0.0098 * e.lid * (f.lashes ?? 1),
        out = 1.02 + 0.42 * e.wing * (f.wing ?? 1),
        lx = (u) => mix(v0 - 0.04, out, u),
        ly = (v) => (v <= v1 ? up(clamp(v, v0, v1)) : up(v1) + (v - v1) * rx * mix(0.25, 0.62, z)),
        // over the top of a fully open oval the line follows the oval's shoulder
        crown = (v) => ly(v) + tk * 0.3;
      this.stroke(
        'lash' + q,
        (u) => s * (cx + ox + lx(u) * wx),
        (u) => crown(lx(u)),
        (u) => tk * smooth(0, 0.3, u) * (0.55 + 0.45 * smooth(0.2, 0.62, u)) * (1 - smooth(0.74, 1, u) * 0.97),
        (u, r) => (1 - r) * 0.0008,
      );
      // two short lashes above the flick
      if (e.fan)
        for (const i of [0, 1]) {
          const v = v1 - [0.02, 0.36][i],
            len = tk * [0.95, 0.75][i] * e.fan,
            fx = s * (cx + ox + v * wx),
            fy = crown(v);
          this.stroke(
            'fan' + i + q,
            (u) => fx + s * len * [1.25, 0.85][i] * u,
            (u) => fy + len * (0.55 * u + 0.35 * u * u) * mix(0.3, 1, z),
            (u) => tk * 0.62 * (1 - u * 0.96),
          );
        }
      // one short fold above the lid, only when it hangs
      this.stroke(
        'crease' + q,
        (u) => s * (cx + ox + mix(-0.55, 1.0, u) * wx),
        (u) => up(mix(-0.5, 0.8, u)) + 0.0075 + 0.001 * Math.sin(Math.PI * u),
        (u) =>
          Math.sin(Math.PI * u) *
          (e.bow ? 0 : e.hood ? 0.0021 * z : 0.0013 * smooth(0.72, 0.5, k) * smooth(0.08, 0.3, k)),
      );
      // brows
      const b = this.b,
        ang = b.tilt - o.ba * 0.52 + (s > 0 ? 0.16 : -0.05) * o.one,
        lift = o.by * 0.0078 + (s > 0 ? 0.0066 : -0.003) * o.one - this.shut * 0.001,
        bw = 0.0195 * b.w,
        bend = (b.bend + o.bc) * 0.0055,
        byy = EY + RY + 0.0155 + lift + (f.browY ?? 0) * 0.006;
      this.stroke(
        'brow' + q,
        (u) => s * (cx + 0.0025 + X(u) * bw),
        (u) =>
          byy + ang * X(u) * bw + bend * (1 - (b.peak ? fall(X(u), b.peak) : X(u) ** 2)) - 0.002 * smooth(0.55, 1, u),
        (u) =>
          0.0092 *
          b.t *
          (f.browSize ?? 1) *
          mix(1, b.taper * 0.4, smooth(0.3, 1, u)) *
          (0.62 + 0.38 * smooth(0, 0.16, u)),
      );
    }
    this.mouth(o);
    (f.moles || []).forEach(([x, y, r = 0.0016], i) => this.blob('mole' + i, x, y, r, r));
    if (f.plaster) {
      // stuck on their right cheekbone, a bit crooked
      const px = -0.0625,
        py = 1.4215,
        co = Math.cos(-0.32),
        si = Math.sin(-0.32),
        rect = (id, w, h, r, dx = 0, dy = 0) => {
          const q = this.by[id];
          for (let c = 0; c < q.n; c++) {
            const a = X(c / (q.n - 1)),
              e = Math.max(0, Math.abs(a) * w - (w - r)) / r,
              hh = h - r + r * Math.sqrt(Math.max(0, 1 - e * e));
            for (let i = 0; i < q.m; i++) {
              const x = a * w + dx,
                y = (1 - (2 * i) / (q.m - 1)) * hh + dy;
              this.put(q, c, i, px + x * co - y * si, py + x * si + y * co);
            }
          }
        };
      rect('plasterdark', 0.0193, 0.0077, 0.0055, 0.0004, -0.0011);
      rect('plaster', 0.0188, 0.0075, 0.0055);
      rect('pad', 0.0062, 0.0073, 0.0004);
      rect('holes', 0.0001, 0.0001, 0.0001);
    }
    return true;
  }
  mouth(o) {
    const m = this.m,
      f = this.f,
      say = this.say,
      w = 0.0205 * m.w * (f.mouthW ?? 1) * o.mw * (1 - 0.32 * o.mr) * (1 - 0.14 * say),
      open = o.mo + say * 0.6 * (1 - 0.5 * o.mo),
      X = (u) => mix(-1, 1, u),
      side = (v) => 1 + o.skew * 0.8 * v, // + : the corner on their left climbs
      cx = o.mx * 0.011,
      x = (u) => cx + X(u) * w,
      vis = smooth(0.02, 0.12, open),
      // the smile line: flat in the middle, corners hooked up
      corner = (v) => o.mc * 0.0088 * Math.pow(Math.abs(v), 1.8) * side(v) - o.mc * 0.0035,
      round = clamp(o.mr),
      // a wedge: deepest a little off centre, straight sides running to sharp corners
      wedge = (v) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 1.9)), 0.8),
      ball = (v) => Math.sqrt(Math.max(0, 1 - v * v)),
      box = (v) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 7)), 0.5),
      ease = (v) => (o.teeth > 1.5 ? box(v) : mix(wedge(v), ball(v), round)),
      y0 = MY + (f.mouthY || 0) * 0.005 + o.my * 0.004 + 0.0045 * vis,
      upper = (v) => y0 + corner(v) + open * ease(v) * (0.0085 * round + 0.002),
      lower = (v) => y0 + corner(v) - open * ease(v) * (o.teeth > 1.5 ? 0.02 : mix(0.0225, 0.0165, round)),
      V = (u, a) => X(mix(a, 1 - a, u));
    const full = f.lips || 0,
      cupid = (v) => 1 - 0.3 * Math.exp((-v * v) / 0.012) + 0.12 * Math.exp(-((Math.abs(v) - 0.24) ** 2) / 0.02);
    this.area(
      'lipup',
      (u) => cx + V(u, 0.03) * w,
      (u) => {
        const v = V(u, 0.03);
        return upper(v) + 0.0046 * full * cupid(v) * Math.pow(Math.max(0, 1 - Math.abs(v) ** 1.6), 0.8);
      },
      (u) => upper(V(u, 0.03)) - 0.0004,
    );
    // the red under edge of an open mouth, or a soft lower lip when shut
    this.area(
      'lip',
      (u) => cx + V(u, 0.04) * w,
      (u) => lower(V(u, 0.04)) + 0.001 * vis,
      (u) =>
        lower(V(u, 0.04)) -
        Math.max(vis, full ? 0.94 : 0) *
          (0.0042 * m.lip + 0.0008 + 0.0036 * full) *
          Math.pow(Math.sin(Math.PI * mix(0.04, 0.96, u)), 0.7) *
          (1 - 0.5 * (o.teeth > 1.5)),
    );
    this.area(
      'hole',
      x,
      (u) => upper(X(u)),
      (u) => (vis ? lower(X(u)) : upper(X(u))),
    );
    this.area(
      'tongue',
      (u) => cx + V(u, 0.17) * w,
      (u) => {
        const v = V(u, 0.17);
        return o.tg ? mix(lower(v), upper(v), 0.42 * Math.sin(Math.PI * u) ** 0.6 * o.tg) : lower(v);
      },
      (u) => lower(V(u, 0.17)) + 0.0002,
    );
    const th = clamp(o.teeth + say * 0.3 * (o.teeth < 0.5));
    this.area(
      'teeth',
      (u) => cx + V(u, 0.045) * w,
      (u) => upper(V(u, 0.045)) - 0.0004 * vis,
      (u) => mix(upper(V(u, 0.045)), lower(V(u, 0.045)), th * vis * 0.97),
    );
    this.stroke(
      'gap',
      (u) => cx + V(u, 0.1) * w,
      (u) => mix(upper(V(u, 0.1)), lower(V(u, 0.1)), 0.52),
      () => (o.teeth > 1.5 ? 0.0014 * vis : 0),
    );
    // the line of the mouth, running a little past the corners
    this.stroke(
      'line',
      (u) => cx + X(mix(-0.04, 1.04, u)) * w,
      (u) => upper(X(mix(-0.04, 1.04, u))) + 0.0003,
      (u) => mix(0.0054, 0.0028, vis) * (0.3 + 0.7 * Math.pow(Math.sin(Math.PI * mix(0.04, 0.96, u)), 0.7)),
    );
    // smile lines from the nose past the corners of the mouth, and two short ones by each eye
    if (f.creases)
      for (const [q, s] of [
        ['l', 1],
        ['r', -1],
      ]) {
        const k = f.creases * mix(0.55, 1, smooth(0.3, 0.9, o.mc)),
          x1 = Math.max(0.035, w + 0.0055),
          y1 = y0 + o.mc * 0.006 - 0.004;
        this.stroke(
          'fold' + q,
          (u) => s * (mix(0.0185, x1, smooth(0, 0.85, u)) + 0.002 * Math.sin(Math.PI * u)),
          (u) => mix(1.4245, y1, u),
          (u) => 0.0026 * k * Math.sin(Math.PI * mix(0.12, 0.97, u)),
        );
        for (const [id, dy, a] of [
          ['crow', 0.002, 0.35],
          ['crowb', -0.0075, -0.25],
        ])
          this.stroke(
            id + q,
            (u) => s * ((f.gap ?? 1) * EX + 0.0255 + 0.0085 * u),
            (u) => EY - 0.002 + dy + a * 0.0085 * u,
            (u) => 0.0018 * k * clamp(o.low * 3) * Math.sin(Math.PI * mix(0.15, 0.97, u)),
          );
      }
    // a short hook where the smile folds the cheek
    const deep = smooth(0.35, 0.7, o.mc) * clamp(0.4 + 0.5 * o.skew) * (1 - vis);
    this.stroke(
      'dimple',
      (u) => cx + w * 1.05 + 0.0028 * Math.sin(Math.PI * u),
      (u) => upper(1) + mix(0.0062, -0.0042, u),
      (u) => 0.0024 * Math.sin(Math.PI * u) * deep,
    );
    this.stroke(
      'under',
      (u) => cx + mix(-0.0075, 0.0075, u),
      (u) => lower(0) - 0.0105 - 0.0008 * Math.sin(Math.PI * u) + 0.002 * vis,
      (u) => 0.0021 * Math.sin(Math.PI * u) * (1 - 0.8 * vis),
    );
  }
}
/** every point of a face follows the head bone */
export const HEAD = INDEX.head;
