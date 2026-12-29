// What a friend in an adventure room looks like from here: their body and their ball, a few times a second, in 60 to 250 bytes. Nothing is
// calculated together: everybody's own computer says where they are, and the others draw it a moment later. No drawing in here: tests run it.
//
//   putGhost({ place, t, st, by, p, b })   -> bytes.  p, b: the fields of sim/state.js. Only what is not at rest travels. st: what the ball does (ST)
//   getGhost(bytes)                        -> the same, or throws Bad for anything that cannot be meant
//   const t = new Trail()                  one for each friend.   t.add(ghost, now)   t.at(now) -> the ghost to draw, or null   t.jumped
import { Bad } from './wire.js';
import { PF, BF, MAXP } from '../sim/state.js';
/** what somebody's ball is doing. REST: it lies there and they are looking for it. CARRY: a friend has picked it up, `by` */
export const ST = { NONE: 0, HAND: 1, FLY: 2, LOOSE: 3, REST: 4, MOUTH: 5, CARRY: 6 };
const P = 'x y z vx vy vz yaw look pitch mode modeT gy gnx gny gnz wx wz ax ay az bx by bz cx cy cz dur air fall wind windT power lob back arm thr aimx aimy aimz gait low skid slope gv mvx mvz hold holdU holdT tall room roomA'.split(' '), // prettier-ignore
  B = 'mode x y z vx vy vz wx wy wz r grav tt pow'.split(' '),
  MOST = 2000; // no number in the game is larger
/** these change at once, not little by little. x of a hold and the points of a vault are where they are */
const STEP = new Set(
    'mode wx wz ax ay az bx by bz cx cy cz dur lob back thr hold tall room roomA r grav jumps'.split(' '),
  ),
  ROUND = new Set(['yaw', 'look']);
export const placeId = (s) => {
  let n = 2166136261;
  for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619);
  return n >>> 0;
};
const bytesOf = (l) => Math.ceil(l.length / 8);
const HEAD = 8,
  ALLB = HEAD + bytesOf(P) + bytesOf(B) + 4 * (P.length + B.length);
const room = new Uint8Array(ALLB),
  view = new DataView(room.buffer);
export function putGhost(g) {
  view.setUint32(0, placeId(g.place));
  view.setUint16(4, g.t & 65535);
  view.setUint8(6, g.st);
  view.setUint8(7, g.by ?? 255);
  let n = HEAD;
  for (const [list, rest, o] of [
    [P, PF, g.p],
    [B, BF, g.b],
  ]) {
    // prettier-ignore
    const m = n;
    n += bytesOf(list);
    room.fill(0, m, n);
    list.forEach((k, i) => {
      const v = Math.fround(+o[k] || 0);
      if (v === Math.fround(rest[k])) return;
      room[m + (i >> 3)] |= 1 << (i & 7);
      view.setFloat32(n, v);
      n += 4;
    });
  }
  return room.slice(0, n);
}
export function getGhost(a) {
  if (a.length < HEAD || a.length > ALLB) throw new Bad('ghost');
  const v = new DataView(a.buffer, a.byteOffset, a.byteLength),
    g = { place: v.getUint32(0), t: v.getUint16(4), st: a[6], by: a[7], p: {}, b: {} };
  if (g.st > ST.CARRY || (g.by !== 255 && g.by >= MAXP)) throw new Bad('ghost');
  let n = HEAD;
  for (const [list, rest, o] of [
    [P, PF, g.p],
    [B, BF, g.b],
  ]) {
    // prettier-ignore
    const m = n;
    n += bytesOf(list);
    if (n > a.length) throw new Bad('ghost');
    list.forEach((k, i) => {
      if (!(a[m + (i >> 3)] & (1 << (i & 7)))) return void (o[k] = rest[k]);
      if (n + 4 > a.length) throw new Bad('ghost');
      const q = v.getFloat32(n);
      if (!(Math.abs(q) < MOST)) throw new Bad('ghost');
      o[k] = q;
      n += 4;
    });
  }
  if (
    n !== a.length ||
    g.p.mode > 15 ||
    g.p.mode < 0 ||
    !(g.b.r > 0.005 && g.b.r < 1) ||
    !(g.p.tall > 0.5 && g.p.tall < 2.6)
  )
    throw new Bad('ghost');
  return g;
}
/** sixteen bits of a clock go round once a minute: how much later than `last` */
const later = (t, last) => ((((t - last) & 65535) + 32768) & 65535) - 32768;
const TURN = Math.PI * 2,
  KEEP = 12,
  LEAP = 6, // metres between two packets: they were put somewhere else
  BACK = [60, 420]; // ms we draw behind, at least and at most
export class Trail {
  constructor() {
    this.clear();
    this.heard = -1e9;
    this.gap = 60;
    this.out = { p: {}, b: {} };
  }
  clear() {
    this.l = [];
    this.off = null; // our clock less theirs, for the quickest packet of late
    this.jumped = true;
  }
  add(g, now) {
    const last = this.l.at(-1);
    if (last) {
      const d = later(g.t, last.t & 65535);
      if (d <= 0 && now - this.heard < 5000) return;
      if (
        now - this.heard > 5000 ||
        g.place !== last.place ||
        Math.hypot(g.p.x - last.p.x, g.p.y - last.p.y, g.p.z - last.p.z) > LEAP
      )
        this.clear(); // prettier-ignore
      else {
        this.gap += (Math.min(500, d) - this.gap) * 0.2;
        g.t = last.t + d;
      }
    }
    this.heard = now;
    this.place = g.place;
    this.off = this.off === null ? now - g.t : Math.min(this.off + 0.5, now - g.t);
    this.l.push(g);
    if (this.l.length > KEEP) this.l.shift();
  }
  /** a little in the past, so that there is always one before and one after it */
  at(now) {
    const { l, out: o } = this;
    if (!l.length) return null;
    const want = Math.max(BACK[0], Math.min(BACK[1], this.gap * 1.9));
    this.back = this.back === undefined ? want : this.back + (want - this.back) * 0.05;
    const t = now - this.off - this.back;
    while (l.length > 2 && l[1].t <= t) l.shift();
    const a = l[0],
      b = l[1] || a,
      k = b === a ? 0 : Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))),
      n = k >= 1 ? b : a;
    Object.assign(o, { place: n.place, st: n.st, by: n.by });
    for (const [q, list, same] of [['p', P, a.p.mode === b.p.mode], ['b', B, a.st === b.st]]) // prettier-ignore
      for (const f of list) {
        const x = a[q][f],
          y = b[q][f];
        if (STEP.has(f) && !(q === 'b' && /^w/.test(f))) o[q][f] = n[q][f];
        else if (ROUND.has(f)) o[q][f] = x + (((((y - x) % TURN) + TURN * 1.5) % TURN) - Math.PI) * k;
        else if (f === 'gait')
          o[q][f] = (x + ((((y - x) % 1) + 1.5) % 1 - 0.5) * k + 1) % 1; // prettier-ignore
        else if (same || /^[xyz]$|^v|^gy/.test(f)) o[q][f] = x + (y - x) * k;
        else o[q][f] = n[q][f];
      }
    // a ball that leaves a hand, or comes into one, does not slide there
    if (a.st !== b.st) for (const f of ['x', 'y', 'z']) o.b[f] = n.b[f];
    return o;
  }
}
