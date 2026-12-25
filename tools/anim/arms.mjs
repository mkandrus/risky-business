// Is the arm that is shown the arm that was asked for? For every tick and both arms: how far elbow and hand are from where the pose has
// them, and how the upper arm turns against the collarbone. The skin of the shoulder takes half of that turn: past half a circle the half
// goes round the other way, and the cloth stands out like a flap. The test is assets-src/clear.test.mjs
import { BONES } from '../../game/js/anim/skeleton.js';
import { HELPERS, share } from '../../game/js/body/rig.js';
const { hypot, acos, min, abs, PI } = Math,
  DEG = 180 / PI,
  SHOULDER = ['shL', 'shR'].map((n) => HELPERS.find((h) => h.name === n)),
  ARM = ['L', 'R'].map((s) =>
    BONES.map((b, i) =>
      new RegExp(`^(clav|uparm|forearm|hand|thumb.|index.|fing.)${s}$`).test(b.name) ? i : -1,
    ).filter((i) => i >= 0),
  );
export class Arms {
  constructor(P, stage) {
    Object.assign(this, {
      s: stage,
      size: P.size,
      was: [null, null],
      half: [null, null],
      turn: [{ by: 0 }, { by: 0 }],
    });
  }
  /** cm and degrees, left arm and right arm */
  tick() {
    const an = this.s.an,
      r = an.rig;
    return r.arms.map((g, k) => {
      const W = (i) => r.wp[i],
        from = (i) => [0, 1, 2].map((j) => W(i)[j] - W(g.a)[j]),
        el = from(g.b),
        ha = from(g.c),
        q = [...r.lq[g.a]],
        keep = ARM[k].map((i) => [r.wq, r.wp, r.lq].map((a) => [...a[i]])),
        [h, d, w2] = [[...g.h], [...g.d], g.w2];
      g.w2 = 0;
      r.armPose(g, an.pose);
      const el0 = from(g.b),
        ha0 = from(g.c),
        q0 = [...r.lq[g.a]];
      // and everything back as it was
      ARM[k].forEach((i, n) => [r.wq, r.wp, r.lq].forEach((a, m) => keep[n][m].forEach((v, j) => (a[i][j] = v))));
      h.forEach((v, j) => (g.h[j] = v));
      d.forEach((v, j) => (g.d[j] = v));
      g.w2 = w2;
      const far = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * this.size * 100,
        angle = (a, b = [0, 0, 0, 1]) =>
          2 * acos(min(1, abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]))) * DEG,
        dot = ha[0] * ha0[0] + ha[1] * ha0[1] + ha[2] * ha0[2],
        was = this.was[k],
        half = share([], q, SHOULDER[k], this.turn[k]),
        skin = this.half[k] ? angle(half, this.half[k]) : 0;
      this.half[k] = half;
      this.was[k] = q;
      return {
        want: ha0,
        is: ha,
        elbow: far(el, el0),
        hand: far(ha, ha0),
        back: dot / (hypot(...ha) * hypot(...ha0) || 1), // less than 0: the hand is on the other side of the shoulder
        turn: angle(q),
        asked: angle(q0),
        step: was ? angle(q, was) : 0,
        twist: this.turn[k].by * DEG, // about itself, minus is inwards
        skin, // the half-way bone in the shoulder: what the cloth does
        rest: g.w > 0.02, // lying on the hip, in a pocket: moved there from where the pose has it
        // is a hand led by something that has to be exactly there: a ball, an edge, the floor, the other hand?
        led:
          g.w > 0.02 &&
          !(
            an.now === 'stand' &&
            !an.got &&
            !(an.reachW > 0) &&
            !/^(throw|wind)$/.test(an.act?.kind || '') &&
            !an.clapW
          ),
      };
    });
  }
}
