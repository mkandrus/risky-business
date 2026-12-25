// Turns a pose (pose.js) into bones. Works in body space: the person stands at the origin facing +z, left is +x, metres.
//
// The order matters and is always the same: hips, trunk, head, legs (by where the feet must be), arms (as posed, then bent to where
// the hands must be). Knees and elbows are real hinges: a limb is built from the direction of the bone and the direction of its hinge,
// so there is no position in which a joint can flip over.
import { BONES, INDEX, EYES } from './skeleton.js';
import { C, NC } from './pose.js';
import {
  RAD,
  v3,
  q4,
  set,
  cpy,
  cpq,
  add,
  sub,
  dot,
  len,
  dist,
  norm,
  cross,
  square,
  clamp,
  lerp,
  qmul,
  qinv,
  qrot,
  qaxis,
  qtrunk,
  qslerp,
  qframe,
} from './math.js';
const NB = BONES.length,
  PAR = BONES.map((b) => (b.parent ? INDEX[b.parent] : -1)),
  I = INDEX;
/**
 * What the motions need to know about a body, read from where its bones are at rest (in the order of BONES). Nearly everybody has the
 * shared lengths and is only bigger or smaller (fit.js). Somebody built differently, a baby, brings places of their own.
 * shoulder, eyes, hip: heights. leg, arm, head, hand, foot: how much longer than the body the poses were drawn on.
 * step: how long the legs are against the shared ones: what the poses say about hips and feet goes by that
 */
export function measure(at) {
  const rest = at.map((p) => v3(...p)),
    off = rest.map((p, i) => (PAR[i] < 0 ? v3(...p) : sub(v3(), p, rest[PAR[i]]))),
    gap = (a, b) => len(sub(v3(), rest[I[a]], rest[I[b]])),
    long = gap('thighL', 'shinL') + gap('shinL', 'footL'),
    big = rest[I.hairF][1] - rest[I.head][1],
    of = SHARED || { long, big, head: rest[I.head][1] },
    foot = (rest[I.toeL][2] - rest[I.footL][2]) / 0.122,
    hand = gap('handL', 'fing1L') / 0.0776,
    small = clamp((1.1 - hand) / 0.25);
  return {
    rest,
    off,
    long,
    big,
    shoulder: rest[I.uparmL][1],
    hip: rest[I.thighL][1],
    width: rest[I.thighL][0],
    broad: Math.max(0, rest[I.uparmL][0] - 0.104), // how much wider at the shoulders than the shared body
    leg: long / 0.8126,
    step: long / of.long,
    head: big / 0.183,
    eyes: rest[I.head][1] + ((EYES - of.head) * big) / of.big,
    hand,
    foot,
    heel: 0.185 * foot, // from the ball of the foot back to the heel
    ahead: rest[I.toeL][2] - 0.04, // poses give feet from under the hips; what is placed is the ball, ahead of the ankle
    // from the ball of the foot, on the floor, to the ankle
    ankle: v3(rest[I.footL][0] - rest[I.toeL][0], rest[I.footL][1], rest[I.footL][2] - rest[I.toeL][2]),
    // the ball sits here: along the fingers, out of the palm, towards the thumb, in metres
    grip: [0.088 * hand, lerp(0.01, 0.018, small), 0.006],
    // skin on the palm side of the bones: a finger's first and second half, the thumb. A baby's are round
    skin: [lerp(0.008, 0.0175, small) * hand, lerp(0.0075, 0.015, small) * hand, lerp(0.0075, 0.0165, small) * hand],
  };
}
let SHARED = null;
/** the body everybody shares */
export const BODY = measure(BONES.map((b) => b.at));
SHARED = { long: BODY.long, big: BODY.big, head: BODY.rest[I.head][1] };
export { NB, PAR };
const X = v3(1, 0, 0),
  Z = v3(0, 0, 1),
  DOWN = v3(0, -1, 0);
/** what never changes about one arm or leg */
const limb = (OFF, a, b, c, hinge) => {
  const d1 = norm(v3(), OFF[I[b]]),
    d2 = norm(v3(), OFF[I[c]]),
    h1 = square(v3(), hinge, d1),
    h2 = square(v3(), hinge, d2);
  return {
    a: I[a],
    b: I[b],
    c: I[c],
    l1: len(OFF[I[b]]),
    l2: len(OFF[I[c]]),
    i1: qinv(q4(), qframe(q4(), d1, h1)), // undoes the way each bone lies at rest
    i2: qinv(q4(), qframe(q4(), d2, h2)),
    d1,
    d2,
    hr: h1, // the hinge at rest
    h: v3(), // the hinge now
    d: v3(),
  };
};
const armOf = (OFF, s, n) => {
  const o = limb(OFF, 'uparm' + n, 'forearm' + n, 'hand' + n, v3(-Math.SQRT1_2, -Math.SQRT1_2 * s, 0)),
    f = norm(v3(), v3(s * Math.SQRT1_2, -Math.SQRT1_2, 0)),
    palm = v3(-s * Math.SQRT1_2, -Math.SQRT1_2, 0);
  return Object.assign(o, {
    s,
    n,
    P: C[n],
    clav: I['clav' + n],
    f,
    palm,
    flex: cross(v3(), f, palm),
    side: cross(v3(), f, Z),
    thumbAx: cross(v3(), Z, palm),
    grip: v3(),
    fingers: ['index1', 'index2', 'fing1', 'fing2', 'thumb1', 'thumb2'].map((k) => I[k + n]),
    // where the hand must be. w: how much. mode 'grip': the ball in it, 'palm': the middle of the palm, 'wrist'
    goal: v3(),
    w: 0,
    how: 'grip',
    turn: q4(), // and optionally how the hand must be turned, w2: how much
    w2: 0,
    err: 0,
    wrap: 0, // how much the fingers close on the ball that sits at the grip, whatever the pose says
    close: null, // the angles for that
  });
};
const legOf = (OFF, s, n) => {
  const o = limb(OFF, 'thigh' + n, 'shin' + n, 'foot' + n, X);
  return Object.assign(o, {
    s,
    n,
    P: C['foot' + n],
    toe: I['toe' + n],
    // where the ankle must be and how the sole lies
    goal: v3(),
    turn: q4(),
    bend: 0, // toes bent up against the sole, radians
    out: 0, // knee outwards, radians
    err: 0,
  });
};
/** the least turn that brings direction p to direction q */
const onto = (o, p, q) => {
  const w = Math.max(1 + dot(p, q), 1e-4);
  cross(o, p, q);
  o[3] = w;
  const l = Math.hypot(o[0], o[1], o[2], w);
  for (let i = 0; i < 4; i++) o[i] /= l;
  return o;
};
const a = v3(),
  b = v3(),
  c = v3(),
  d = v3(),
  h = v3(),
  p1 = v3(),
  q1 = q4(),
  q2 = q4(),
  q3 = q4(),
  q4_ = q4(),
  hd = v3();
export class Rig {
  /** body: what measure() says about them */
  constructor(body = BODY) {
    this.body = body;
    this.nod = 9; // how far the head may nod and tip against the chest, radians
    const { rest, off } = body;
    this.wq = BONES.map(() => q4()); // turns and places in body space
    this.wp = BONES.map((_, i) => v3(...rest[i]));
    this.lq = BONES.map(() => q4()); // turns in the parent's space: what is written to the bones
    this.lp = BONES.map((_, i) => cpy(v3(), off[i]));
    this.arms = [armOf(off, 1, 'L'), armOf(off, -1, 'R')];
    this.legs = [legOf(off, 1, 'L'), legOf(off, -1, 'R')];
    this.grip = v3(...body.grip);
    this.ballR = 0.033;
    this.poke = 0; // chin forward, radians
    this.headTurn = q4();
  }
  /** bone i from its own turn in its parent's space */
  place(i) {
    const p = PAR[i];
    if (p < 0) {
      cpq(this.wq[i], this.lq[i]);
      cpy(this.wp[i], this.lp[i]);
      return;
    }
    qmul(this.wq[i], this.wq[p], this.lq[i]);
    add(this.wp[i], this.wp[p], qrot(a, this.wq[p], this.lp[i]));
  }
  /** bone i from its turn in body space */
  turnTo(i, q) {
    qmul(this.lq[i], qinv(q3, this.wq[PAR[i]]), q);
    cpq(this.wq[i], q);
    add(this.wp[i], this.wp[PAR[i]], qrot(a, this.wq[PAR[i]], this.lp[i]));
  }
  /** hips, spine, chest, neck, head */
  trunk(p) {
    const { hips: H, chest: B, head: K } = C;
    this.place(0);
    const L = this.lp[I.hips],
      R = this.body.off[I.hips];
    set(L, R[0] + p[H.left] / 100, R[1] + p[H.up] / 100, R[2] + p[H.fwd] / 100);
    qtrunk(this.lq[I.hips], p[H.tilt] * RAD, p[H.turn] * RAD, p[H.lean] * RAD);
    this.place(I.hips);
    // the small of the back bends less than it leans, and hardly twists: the ribs do that
    qtrunk(this.lq[I.spine], p[B.bend] * RAD * 0.5, p[B.turn] * RAD * 0.35, p[B.lean] * RAD * 0.5);
    this.place(I.spine);
    qtrunk(this.lq[I.chest], p[B.bend] * RAD * 0.5, p[B.turn] * RAD * 0.65, p[B.lean] * RAD * 0.5);
    this.place(I.chest);
    // the head is held where it wants to look; neck and head share the way there, as far as they can
    qaxis(q1, 0, 1, 0, p[K.turn] * RAD);
    qmul(q1, q1, qaxis(q2, 1, 0, 0, p[K.down] * RAD));
    qmul(q1, q1, qaxis(q2, 0, 0, 1, -p[K.tilt] * RAD));
    qmul(q1, qinv(q2, this.wq[I.chest]), q1);
    if (this.nod < 1.4) {
      // a head this big rests on the shoulders: it turns as it likes, but nods and tips only so far
      const n = Math.hypot(q1[1], q1[3]) || 1e-6;
      set(q2, 0, q1[1] / n, 0)[3] = q1[3] / n;
      qmul(q3, q1, qinv(q4_, q2));
      if (q3[3] < 0) for (let i = 0; i < 4; i++) q3[i] *= -1;
      const by = 2 * Math.acos(Math.min(1, q3[3]));
      if (by > this.nod) {
        set(q4_, 0, 0, 0)[3] = 1;
        qslerp(q3, q4_, q3, (this.nod * (2 - this.nod / by)) / by); // the last bit gives way softly
        qmul(q1, q3, q2);
      }
    }
    const an = 2 * Math.acos(Math.min(1, Math.abs(q1[3]))),
      most = 1.45,
      k = an > most ? most / an : 1;
    set(q2, 0, 0, 0)[3] = 1;
    qslerp(this.lq[I.neck], q2, q1, 0.42 * k);
    qslerp(this.lq[I.head], q2, q1, 0.58 * k);
    // chin forward: the neck goes, the face stays
    qmul(this.lq[I.neck], this.lq[I.neck], qaxis(q3, 1, 0, 0, this.poke));
    qmul(this.lq[I.head], qaxis(q3, 1, 0, 0, -this.poke), this.lq[I.head]);
    this.place(I.neck);
    this.place(I.head);
  }
  /** how far the hips must come down for both feet to be where they are asked to be, given legs `stretch` long */
  tooHigh(stretch = 0.985, which = 3) {
    let need = 0;
    const L = this.body.long * stretch;
    for (let n = 0; n < 2; n++) {
      if (!(which & (1 << n))) continue;
      const g = this.legs[n],
        H = this.wp[g.a];
      // use the hip joint as it is now
      const x = g.goal[0] - H[0],
        z = g.goal[2] - H[2],
        up = Math.sqrt(Math.max(L * L - x * x - z * z, 0.02 * this.body.step ** 2));
      need = Math.max(need, H[1] - g.goal[1] - up);
    }
    return need;
  }
  hipJoints() {
    for (const g of this.legs) this.place(g.a);
  }
  /** two bones from a joint to a point, bending about hinge h0 */
  reach(g, goal, h0, most, least) {
    const S = this.wp[g.a];
    sub(d, goal, S);
    const want = len(d);
    if (want < 1e-6) set(d, 0, -1, 0);
    norm(d);
    // close to straight a limb gives way softly instead of snapping
    const full = (g.l1 + g.l2) * most,
      soft = g.soft || 0.012;
    let l = want;
    if (l > full - soft) l = full - soft * Math.exp(-(l - (full - soft)) / soft);
    l = Math.max(l, least);
    square(h, h0, d, Z);
    const k = clamp((g.l1 * g.l1 + l * l - g.l2 * g.l2) / (2 * g.l1 * l), -1, 1),
      s = Math.sqrt(1 - k * k);
    cross(c, d, h); // the way the knee or elbow points
    add(p1, set(b, d[0] * k, d[1] * k, d[2] * k), c, s); // direction of the first bone
    norm(p1);
    cpy(g.h, h);
    cpy(g.d, p1);
    qframe(q1, p1, h);
    qmul(q1, q1, g.i1);
    this.turnTo(g.a, q1);
    // second bone from the joint to the (reachable) end
    add(b, S, d, l);
    this.place(g.b);
    sub(b, b, this.wp[g.b]);
    norm(b);
    qframe(q1, b, square(c, h, b));
    qmul(q1, q1, g.i2);
    return q1;
  }
  leg(g) {
    this.place(g.a);
    // the hinge is the line through both hips, turned with the knee and half with the foot
    set(a, 1, 0, 0);
    const Q = this.wq[I.hips];
    qrot(h, Q, a);
    qrot(b, g.turn, a);
    add(h, h, b, 0.7);
    h[1] *= 0.5;
    norm(h);
    qaxis(q2, 0, 1, 0, g.s * g.out);
    qrot(hd, q2, h);
    const q = this.reach(g, g.goal, hd, 0.9985, 0.2 * Math.min(1, this.body.step));
    this.turnTo(g.b, q);
    this.turnTo(g.c, g.turn);
    qaxis(this.lq[g.toe], 1, 0, 0, -g.bend);
    this.place(g.toe);
    g.err = dist(this.wp[g.c], g.goal);
  }
  /** the arm as posed */
  armPose(g, p) {
    const P = g.P,
      s = g.s,
      raise = clamp((Math.max(Math.abs(p[P.fwd]) * 0.8, p[P.out]) - 45) / 110);
    const sh = p[P.shrug] * RAD + raise * 0.42,
      pu = p[P.push] * RAD + clamp(p[P.fwd] / 90, -0.6, 1) * 0.16 * (1 - raise * 0.5);
    qaxis(q1, 0, 0, 1, s * sh);
    qmul(this.lq[g.clav], q1, qaxis(q2, 0, 1, 0, -s * pu));
    this.place(g.clav);
    // direction and hinge of the upper arm, in the chest's space
    const Q = this.wq[I.chest];
    qaxis(q1, 1, 0, 0, -p[P.fwd] * RAD);
    qmul(q1, q1, qaxis(q2, 0, 0, 1, s * p[P.out] * RAD));
    qmul(q1, q1, qaxis(q2, 0, 1, 0, -s * p[P.twist] * RAD));
    qmul(q1, Q, q1);
    qrot(d, q1, DOWN);
    qrot(h, q1, set(a, -1, 0, 0));
    cpy(g.d, d);
    cpy(g.h, h);
    qframe(q1, d, h);
    qmul(q1, q1, g.i1);
    this.turnTo(g.a, q1);
    const e = clamp(p[P.elbow], 2, 150) * RAD;
    cross(c, h, d);
    set(b, 0, 0, 0);
    add(b, b, d, Math.cos(e));
    add(b, b, c, Math.sin(e));
    this.fore(g, qmul(q1, qframe(q1, b, h), g.i2), p);
  }
  /** forearm (untwisted turn q) and hand, sharing the twist of the palm */
  fore(g, q, p) {
    const P = g.P,
      t = g.s * p[P.palm] * RAD;
    qmul(q, q, qaxis(q2, g.d2[0], g.d2[1], g.d2[2], t * 0.45));
    this.turnTo(g.b, q);
    qaxis(q1, g.f[0], g.f[1], g.f[2], t * 0.55);
    qmul(q1, q1, qaxis(q2, g.side[0], g.side[1], g.side[2], p[P.side] * RAD));
    qmul(q1, q1, qaxis(q2, g.flex[0], g.flex[1], g.flex[2], p[P.wrist] * RAD));
    cpq(this.lq[g.c], q1);
    this.place(g.c);
    if (g.w2 > 0) {
      qslerp(q1, this.wq[g.c], g.turn, g.w2);
      this.turnTo(g.c, q1);
      // a wrist only bends so far
      const l = this.lq[g.c],
        an = 2 * Math.acos(Math.min(1, Math.abs(l[3])));
      if (an > 1.5) {
        set(q2, 0, 0, 0)[3] = 1;
        qslerp(l, q2, l, 1.5 / an);
        this.place(g.c);
      }
    }
  }
  /** the point of the hand that is meant to be at the goal, in the hand's own space */
  handle(o, g, how = g.how, r = this.ballR) {
    if (how === 'wrist') return set(o, 0, 0, 0);
    const G = this.grip,
      n = how === 'palm' ? 0.012 : G[1] + r;
    set(o, 0, 0, 0);
    add(o, o, g.f, how === 'palm' ? 0.075 * this.body.hand : G[0]);
    add(o, o, g.palm, n);
    return add(o, o, Z, G[2]);
  }
  /** the ball, or the palm, in body space */
  handAt(o, g, how, r) {
    qrot(o, this.wq[g.c], this.handle(o, g, how, r));
    return add(o, o, this.wp[g.c]);
  }
  /** the arm of the pose, turned and bent until the wrist is at `to` */
  bendTo(g, to, least, p) {
    sub(b, to, this.wp[g.a]);
    norm(b);
    // least turn that brings the old line of the arm to the new one
    cross(a, g.e0, b);
    const w = 1 + dot(g.e0, b);
    if (w > 0.02) {
      cpy(q2, a);
      q2[3] = w;
      const l = Math.sqrt(dot(a, a) + w * w);
      for (let i = 0; i < 4; i++) q2[i] /= l;
      qrot(hd, q2, g.h0);
    } else cpy(hd, g.h0);
    if (g.calm > 0 && g.h1) this.steady(g);
    this.fore(g, this.reach(g, to, hd, 0.997, least), p);
  }
  /**
   * Where the pose has the arm one way and the hand has to be the other way, the least turn between the two is a different one every
   * tick, and the arm would spin in the shoulder. So the elbow remembers where it was (h1, with the hand in direction e1), and swings
   * from there by at most g.calm radians. In: b, where the wrist goes, and hd, the hinge the pose would like. Out: hd
   */
  steady(g) {
    // at a ball the pose may have the arm nearly the opposite way: it knows nothing about this elbow. Then the arm goes there from rest the short way,
    // turned inwards about itself by 60 degrees: the middle of what a shoulder can do
    const lost = g.how === 'grip' ? clamp((0.2 - dot(g.e0, b)) / 0.6) : 0;
    if (lost > 0) {
      const Q = this.wq[g.clav];
      onto(q2, qrot(c, Q, g.d1), b);
      qrot(h, q2, qrot(h, Q, g.hr));
      qrot(h, qaxis(q2, b[0], b[1], b[2], -g.s * (Math.PI / 3)), h);
      square(h, h, b);
      square(c, hd, b);
      const by = Math.atan2(dot(b, cross(a, c, h)), dot(c, h)) * lost;
      qrot(hd, qaxis(q2, b[0], b[1], b[2], by), c);
    }
    if (dot(g.e1, b) < -0.98) return;
    square(c, qrot(h, onto(q2, g.e1, b), g.h1), b);
    square(h, hd, b);
    const an = Math.atan2(dot(b, cross(a, c, h)), dot(c, h));
    if (Math.abs(an) > g.calm) qrot(hd, qaxis(q2, b[0], b[1], b[2], Math.sign(an) * g.calm), c);
  }
  arm(g, p) {
    this.armPose(g, p);
    g.err = 0;
    if (g.w <= 1e-4) g.near = 0;
    else {
      // where the hand would be, moved towards the goal by w
      this.handAt(g.grip, g);
      const G = g.grip;
      G[0] += (g.goal[0] - G[0]) * g.w;
      G[1] += (g.goal[1] - G[1]) * g.w;
      G[2] += (g.goal[2] - G[2]) * g.w;
      // carry the elbow along with the arm, rather than asking which way it should point
      sub(g.e0 || (g.e0 = v3()), this.wp[g.c], this.wp[g.a]);
      norm(g.e0);
      cpy(g.h0 || (g.h0 = v3()), g.h);
      const least = Math.sqrt(g.l1 * g.l1 + g.l2 * g.l2 - 1.7 * g.l1 * g.l2); // bent as far as an elbow goes
      let k = 1, // how much of what is missing to add. Less when it swings past from side to side
        e0 = 1e9;
      // the search starts from where the last tick's ended. Near the shoulder there is more than one way to bend, and from the pose it
      // would find another one every tick
      const was = (g.was ||= v3()),
        good = (g.good ||= v3()); // the best so far: where it does not settle, that one counts, not the last
      let least_ = 1e9;
      for (let n = 0; n < 24; n++) {
        if (n === 0 && g.near) add(p1, this.wp[g.c], was);
        else this.handAt(p1, g);
        const gx = G[0] - p1[0],
          gy = G[1] - p1[1],
          gz = G[2] - p1[2];
        const e = gx * gx + gy * gy + gz * gz;
        if (e < least_ && (n || !g.near)) (least_ = e), cpy(good, this.wp[g.c]);
        if (e < 1e-8) break;
        if (n > 1 && e > e0 * 0.5) k = Math.max(0.35, k * 0.65);
        e0 = e;
        const W = this.wp[g.c],
          to = set(g.to || (g.to = v3()), W[0] + gx * k, W[1] + gy * k, W[2] + gz * k);
        this.bendTo(g, to, least, p);
      }
      g.err = dist(this.handAt(p1, g), G);
      if (g.err > 0.003 && g.err * g.err > least_ * 1.1) {
        this.bendTo(g, good, least, p);
        g.err = dist(this.handAt(p1, g), G);
      }
      sub(was, p1, this.wp[g.c]); // from the wrist to the ball
      g.near = 1;
    }
    norm(sub((g.e1 ||= v3()), this.wp[g.c], this.wp[g.a]));
    cpy((g.h1 ||= v3()), g.h);
    // fingers
    const P = g.P,
      F = g.flex,
      cu = p[P.curl],
      pt = p[P.point],
      th = p[P.thumb],
      [i1, i2, f1, f2, t1, t2] = g.fingers,
      A = g.thumbAx;
    qaxis(this.lq[f1], F[0], F[1], F[2], cu * 1.45);
    qaxis(this.lq[f2], F[0], F[1], F[2], cu * 1.7);
    qaxis(this.lq[i1], F[0], F[1], F[2], pt * 1.45);
    qaxis(this.lq[i2], F[0], F[1], F[2], pt * 1.7);
    qaxis(this.lq[t1], A[0], A[1], A[2], th * 0.9);
    qaxis(this.lq[t2], F[0], F[1], F[2], th * 0.7);
    if (g.wrap > 0) {
      const c = this.closed(g);
      for (let i = 0; i < 6; i++) qslerp(this.lq[g.fingers[i]], this.lq[g.fingers[i]], c[i], g.wrap);
    }
    for (const i of g.fingers) this.place(i);
  }
  /** fingers round the ball: each half of a finger bends until its skin touches, and no further. Worked out once for a ball */
  closed(g) {
    if (g.close && g.closeR === this.ballR) return g.close;
    g.closeR = this.ballR;
    const [s1, s2, st] = this.body.skin,
      ball = this.handle(v3(), g, 'grip', this.ballR),
      [i1, i2, f1, f2, t1, t2] = g.fingers,
      turn = (ax, by) => qaxis(q4(), ax[0], ax[1], ax[2], by),
      // from the ball's surface to the skin of a piece of finger
      room = (from, q, along, long, t) => {
        const end = qrot(v3(), q, along);
        let least = 9;
        for (let i = 1; i <= 6; i++) least = Math.min(least, dist(add(v3(), from, end, (long * i) / 6), ball));
        return least - this.ballR - t;
      },
      // the first angle at which it touches; as far as a joint goes if it never does
      bend = (f, from, to) => {
        for (let k = from; k < to; k += 0.02) if (f(k) <= 0) return k;
        return to;
      },
      finger = (a_, b_) => {
        const at = this.lp[a_],
          on = this.lp[b_],
          k1 = bend((k) => room(at, turn(g.flex, k), on, 1, s1), -0.25, 1.5),
          mid = add(v3(), at, qrot(v3(), turn(g.flex, k1), on)),
          k2 = bend((k) => room(mid, turn(g.flex, k1 + k), on, 1.35, s2), 0, 1.7);
        return [turn(g.flex, k1), turn(g.flex, k2)];
      },
      at = this.lp[t1],
      on = this.lp[t2],
      thumb = (k) => {
        const q = turn(g.thumbAx, k * 0.9);
        const mid = add(v3(), at, qrot(v3(), q, on));
        return room(mid, qmul(q4(), q, turn(g.flex, k * 0.7)), on, 1, st);
      },
      k = bend(thumb, 0, 1.4);
    return (g.close = [...finger(i1, i2), ...finger(f1, f2), turn(g.thumbAx, k * 0.9), turn(g.flex, k * 0.7)]);
  }
  /** everything that hangs off something else */
  loose(list) {
    for (const i of list) this.place(i);
  }
  write(bones) {
    for (let i = 0; i < NB; i++) {
      const q = this.lq[i],
        p = this.lp[i],
        B = bones[i];
      B.quaternion.set(q[0], q[1], q[2], q[3]);
      B.position.set(p[0], p[1], p[2]);
    }
  }
}
export { I as BONE, NC };
