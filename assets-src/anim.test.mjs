// Measures how bodies move, on a bare stage in node:   node assets-src/anim.test.mjs     WHY=1 says where, QUICK=1 leaves out the chaos
// feet that slide, joints that bend the wrong way, knees and elbows that pop, a hand that is not where the ball leaves, and NaN.
import { Stage, block, BTN, BALL, TICK, MOVE } from '../tools/anim/stage.mjs';
import { T } from '../game/js/tuning.js';
import { BONE, BODY, measure } from '../game/js/anim/rig.js';
const { off: OFF } = BODY;
import { PLANT } from '../game/js/anim/feet.js';
import { NC } from '../game/js/anim/pose.js';
import { EMOTES, WAYS } from '../game/js/anim/poses.js';
import { SIGNATURES } from '../game/js/anim/signatures.js';
import { sigIndex } from '../game/js/sim/signature.js';
import { PEOPLE, suitFor } from '../tools/anim/people.mjs';
// the arm swing that ships: 6 ticks, 7 behind the back
T.throw.arm = Math.max(T.throw.arm, 0.1);
T.throw.armBack = Math.max(T.throw.armBack, 0.117);
let bad = 0;
const ok = (what, v, most, unit) => {
  const good = v <= most;
  if (!good) bad++;
  console.log(`${good ? 'ok  ' : 'FAIL'} ${what}: ${v.toFixed(2)} ${unit} (at most ${most})`);
};
const DEG = 180 / Math.PI,
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  len = (a) => Math.hypot(...a),
  bend = (a, b, c) => {
    const u = sub(b, a),
      v = sub(c, b);
    return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (len(u) * len(v))))) * DEG;
  };
const qrot = (q, v) => {
  const [x, y, z, w] = q,
    tx = 2 * (y * v[2] - z * v[1]),
    ty = 2 * (z * v[0] - x * v[2]),
    tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};
class Probe {
  constructor() {
    this.slide = 0;
    this.steps = 0;
    this.sum = 0;
    this.sink = 0;
    this.at = [null, null];
    this.h = {};
    this.acc = { knee: 0, elbow: 0 };
    this.jump = { knee: 0, elbow: 0 };
    this.max = { knee: 0, elbow: 0 };
    this.nan = 0;
    this.frame = 0;
  }
  look(s, dt = TICK) {
    const an = s.an,
      r = an.rig,
      { ankle: BALL_TO_ANKLE, heel: HEEL } = r.body,
      W = (v) => {
        const sn = Math.sin(an.face),
          c = Math.cos(an.face);
        return [an.x + v[0] * c + v[2] * sn, an.y + v[1], an.z - v[0] * sn + v[2] * c];
      };
    this.frame++;
    for (const b of r.wp) if (!(Math.abs(b[0]) + Math.abs(b[1]) + Math.abs(b[2]) < 9)) this.nan++;
    for (const q of r.wq) if (!(Math.abs(Math.hypot(...q) - 1) < 1e-3)) this.nan++;
    if (!(Math.abs(an.ball[0]) < 1e6)) this.nan++;
    for (let i = 0; i < NC; i++) if (!Number.isFinite(an.pose[i])) this.nan++;
    an.feet.both.forEach((f, i) => {
      const n = i ? 'R' : 'L',
        foot = BONE['foot' + n],
        q = r.wq[foot],
        // from the ankle back to the two places a foot stands on
        o = qrot(q, [-BALL_TO_ANKLE[0], -BALL_TO_ANKLE[1], -BALL_TO_ANKLE[2]]),
        ball = W([r.wp[foot][0] + o[0], r.wp[foot][1] + o[1], r.wp[foot][2] + o[2]]),
        h = qrot(q, [0, 0, -HEEL]),
        heel = W([r.wp[foot][0] + o[0] + h[0], r.wp[foot][1] + o[1] + h[1], r.wp[foot][2] + o[2] + h[2]]);
      if (f.st !== PLANT || !s.view || s.view.p.mode) return void (this.at[i] = null);
      const p = f.pitch < -0.5 ? heel : ball;
      // on the heel, then on the ball: each stays where it is while it carries the weight
      const kind = f.pitch < -0.5 ? 1 : 0;
      if (!this.at[i] || this.at[i].kind !== kind) {
        this.at[i] = { kind, p };
        this.steps++;
      }
      const d = Math.hypot(p[0] - this.at[i].p[0], p[2] - this.at[i].p[2]) * 100;
      if (d > this.slide)
        (this.slide = d),
          (this.slideAt = `${n} t=${s.t.toFixed(3)} kind ${kind} pitch ${f.pitch.toFixed(1)} err ${(r.legs[i].err * 100).toFixed(1)} ${an.key}`);
      const h_ = Math.abs(p[1] - an.m.ground(p[0], p[1] + 0.5, p[2])) * 100;
      if (h_ > this.sink)
        (this.sink = h_),
          (this.sinkAt = `${n} t=${s.t.toFixed(3)} kind ${kind} pitch ${f.pitch.toFixed(1)} err ${(r.legs[i].err * 100).toFixed(1)}`);
    });
    for (const [k, a, b, c] of [
      ['kneeL', 'thighL', 'shinL', 'footL'],
      ['kneeR', 'thighR', 'shinR', 'footR'],
      ['elbowL', 'uparmL', 'forearmL', 'handL'],
      ['elbowR', 'uparmR', 'forearmR', 'handR'],
    ]) {
      const x = bend(r.wp[BONE[a]], r.wp[BONE[b]], r.wp[BONE[c]]),
        kind = k.slice(0, -1),
        q = (this.h[k] ||= []);
      q.push(x);
      this.max[kind] = Math.max(this.max[kind], x);
      if (q.length > 3) {
        q.shift();
        const ac = Math.abs(q[2] - 2 * q[1] + q[0]);
        if (ac / dt / dt > this.acc[kind])
          (this.acc[kind] = ac / dt / dt), (this.where = `${k} t=${s.t.toFixed(3)} ${an.key}`);
        this.jump[kind] = Math.max(this.jump[kind], ac);
      }
    }
  }
}
const say = (n, p) =>
  console.log(
    `     ${n.padEnd(22)} slide ${p.slide.toFixed(2)} cm  sink ${p.sink.toFixed(2)} cm  knee ${p.max.knee.toFixed(0)}° ${(p.acc.knee / 1000).toFixed(0)}k°/s²  elbow ${p.max.elbow.toFixed(0)}° ${(p.acc.elbow / 1000).toFixed(0)}k°/s²  [${p.where || ''}]${process.env.WHY ? `\n        slide ${p.slideAt}\n        sink ${p.sinkAt}` : ''}`,
  );
const all = [];
const play = (name, stage, secs, input, dt = TICK) => {
  const p = new Probe();
  stage.run(secs, input, dt, (s) => p.look(s, dt));
  say(name, p);
  all.push([name, p]);
  return p;
};
Math.random = (
  (s) => () =>
    ((s = (s * 16807) % 2147483647) - 1) / 2147483646
)(4242);
console.log('--- walking and running on the flat');
for (const v of [0.8, 1.4, 2.2, 3.1, 4.5, 6.2, 9.5]) {
  T.move.run = v;
  play(`${v} m/s`, new Stage({ ball: false }), 4, (t) => ({ mz: t > 0.4 && t < 3 ? 1 : 0 }));
}
T.move.run = 6.2;
play('144 frames a second', new Stage({ ball: false }), 4, (t) => ({ mz: t > 0.4 && t < 3 ? 1 : 0 }), 1 / 144);
play('30 frames a second', new Stage({ ball: false }), 4, (t) => ({ mz: t > 0.4 && t < 3 ? 1 : 0 }), 1 / 30);
play('circles', new Stage({ ball: false }), 5, (t) => ({ mz: 1, yaw: t * 1.8 }));
play('there and back', new Stage({ ball: false }), 5, (t) => ({ mz: Math.floor(t / 0.8) % 2 ? -1 : 1 }));
play('strafing', new Stage(), 5, (t) => ({ b: BTN.FACE, mx: Math.sin(t * 1.3), mz: Math.cos(t * 1.7) }));
play('turning on the spot', new Stage(), 5, (t) => ({ b: BTN.FACE, yaw: Math.sin(t * 1.4) * 2.4 }));
play(
  'uphill, downhill',
  new Stage({
    ball: false,
    boxes: [block(-3, -1.2, 3, 3, 0.8, 11, [-0.25, 0, 0]), block(-3, -1.2, 10, 3, 0.8, 18, [0.25, 0, 0])],
  }),
  4,
  { mz: 1 },
);
play(
  'stairs',
  new Stage({
    ball: false,
    boxes: Array.from({ length: 14 }, (_, k) =>
      block(-2, -1, 1 + k * 0.3, 2, (k + 1) * 0.16, 1.3 + k * 0.3 + (k === 13 ? 9 : 0)),
    ),
  }),
  4,
  () => ((T.move.run = 1.6), { mz: 1 }),
);
T.move.run = 6.2;
play('jumps', new Stage({ ball: false }), 6, (t) => ({ mz: t % 4 < 2 ? 1 : 0, b: t % 1 < 0.05 ? BTN.JUMP : 0 }));
console.log('--- throwing');
let err = 0,
  still = 0;
for (const [n, b, move] of [
  ['overhand', 0, {}],
  ['overhand, running', 0, { mx: 0.6, mz: 0.8 }],
  ['lob', BTN.LOB, {}],
  ['lob, running', BTN.LOB, { mz: 1 }],
  ['behind the back', BTN.BACK, {}],
  ['behind, running', BTN.BACK, { mz: -1 }],
  ['jumping', 0, { mz: 1, jump: 1 }],
])
  for (const hold of [0.12, 0.45, 1.1]) {
    const s = new Stage(),
      p = new Probe(),
      N = 8;
    let last = null,
      e = null;
    // fine steps around the release: the hand moves several millimetres in a thousandth of a second
    let part = 0;
    while (s.t < 2.6 && e === null) {
      const t = s.t;
      const fine = s.p.thr > 0 && s.p.thr < 2 ? 128 : N;
      s.step(TICK / fine, {
        ...move,
        yaw: 0.4 + (move.mx || move.mz ? Math.sin(t) * 0.5 : 0),
        b:
          b |
          (t > 0.7 && t < 0.7 + hold ? BTN.THROW : 0) |
          (move.jump && t > 0.68 + hold - 0.2 && t < 0.72 + hold - 0.2 ? BTN.JUMP : 0),
      });
      if ((part += 1 / fine) >= 1 - 1e-9) (part = 0), p.look(s);
      const a = s.an;
      if (s.b.mode === BALL.FLY && last) {
        // where the simulation let it go: the ball, put back by the one step it has already flown
        const B = s.b,
          x = B.x - B.vx * TICK,
          y = B.y - B.vy * TICK,
          z = B.z - B.vz * TICK;
        e = Math.hypot(last[0] - x, last[1] - y, last[2] - z) * 1000;
      }
      last = [...a.ball];
    }
    err = Math.max(err, e ?? 1e9);
    if (!move.mx && !move.mz) still = Math.max(still, e ?? 1e9);
    console.log(
      `     ${n.padEnd(20)} held ${hold}s: hand ${e?.toFixed(1)} mm from the release point; elbow ${(p.acc.elbow / 1000).toFixed(0)}k°/s² knee ${(p.acc.knee / 1000).toFixed(0)}k°/s²${process.env.WHY ? `\n        slide ${p.slide.toFixed(2)} ${p.slideAt}\n        sink ${p.sink.toFixed(2)} ${p.sinkAt}\n        ${p.where}` : ''}`,
    );
    all.push([n, p]);
  }
console.log('--- the signature throws, each on the body it is for');
const sigs = { hand: 0, slide: 0, sink: 0, knee: 0, nan: 0, same: 0, unasked: 0 };
for (const [who, id, tall, , left] of PEOPLE) {
  const suit = await suitFor(who),
    size = suit.size,
    // twice: the usual throw and the signature throw must send the ball the same way at the same tick
    ends = [0, 1].map((on) => {
      const s = new Stage({ ...suit, tall, left: left ? 1 : 0, moves: WAYS[who] }),
        p = new Probe();
      let last = null,
        e = null,
        at = null,
        part = 0;
      while (s.t < 4) {
        if (on && s.t < 0.5) {
          // a move the simulation does not have yet is only told to the animator
          if (sigIndex(id)) (s.p.sig = sigIndex(id)), (s.p.sigOn = 1);
          else s.an.ready(id);
        }
        const fine = s.p.thr > 0 && s.p.thr < 2 ? 64 : 1;
        s.step(TICK / fine, { yaw: 0.4, b: s.t > 0.7 && s.t < 1.8 ? BTN.THROW : 0 });
        if ((part += 1 / fine) >= 1 - 1e-9) (part = 0), p.look(s);
        if (s.t > 1 && s.t < 1.5 && (s.an.act?.sig === SIGNATURES[id]) !== !!on) sigs.unasked++;
        const S = size,
          m = left ? -1 : 1;
        if (!at && s.b.mode === BALL.FLY) {
          const B = s.b,
            x = B.x - B.vx * TICK,
            y = B.y - B.vy * TICK,
            z = B.z - B.vz * TICK;
          at = [s.sim.t, x, y, z, B.vx, B.vy, B.vz];
          e = Math.hypot(last[0] * S * m - x, last[1] * S - y, last[2] * S - z) * 1000;
        }
        last = [...s.an.ball];
      }
      return { p, e: e ?? 1e9, at };
    }),
    { p, e } = ends[1],
    knee = (p.acc.knee / 1000) * size;
  sigs.same = Math.max(sigs.same, ...ends[0].at.map((v, i) => Math.abs(v - ends[1].at[i])));
  sigs.hand = Math.max(sigs.hand, e);
  sigs.slide = Math.max(sigs.slide, p.slide * size);
  sigs.sink = Math.max(sigs.sink, p.sink * size);
  sigs.knee = Math.max(sigs.knee, knee);
  sigs.nan += p.nan;
  console.log(
    `     ${id.padEnd(8)} hand ${e.toFixed(1)} mm from the release point; slide ${(p.slide * size).toFixed(2)} cm  sink ${(p.sink * size).toFixed(2)} cm  knee ${p.max.knee.toFixed(0)}° ${knee.toFixed(0)}k°/s² for its length  [${p.where}]`,
  );
}
console.log('--- other bodies: heights in metres, L throws with the left hand');
// a leg k times as long swings round in sqrt(k) of the time (it is a pendulum), so its knee may turn 1 / k times as suddenly
const others = [];
for (const [tall, left, id] of [
  [1.05, 0],
  [1.05, 1],
  [1.3, 0],
  [1.9, 0],
  [1.68, 1],
  [1.9, 1],
  [1.05, 0, 'p07'],
  [0.85, 0, 'p14'],
]) {
  const suit = id ? await suitFor(id) : { size: tall / 1.68 },
    size = suit.size,
    legOf = suit.rest ? measure(suit.rest).step : 1, // a baby's legs are short even for its size
    who = id || `${tall} m${left ? ' L' : ''}`,
    o = {
      ...suit,
      tall,
      left,
      moves: id ? WAYS[id] : ['springy', 'careful', 'heavy', 'showoff', 'lazy', 'eager'][others.length],
    },
    P = { who, size, slide: 0, sink: 0, knee: 0, nan: 0, hand: 0, own: 0, max: 0 };
  for (const [v, sec] of [
    [1.4, 3],
    [6.2, 3],
    [9.5, 3],
  ]) {
    T.move.run = v;
    const p = new Probe();
    new Stage({ ball: false, ...o }).run(
      sec,
      (t) => ({ mz: t > 0.4 && t < 2.2 ? 1 : 0 }),
      TICK,
      (s) => p.look(s),
    );
    if (process.env.WHY)
      console.log(
        `     ${who} ${v} m/s: knee ${(p.acc.knee / 1000).toFixed(0)} ${p.where}; slide ${p.slide.toFixed(2)} ${p.slideAt}`,
      );
    P.slide = Math.max(P.slide, p.slide * size);
    P.sink = Math.max(P.sink, p.sink * size);
    P.knee = Math.max(P.knee, (p.acc.knee / 1000) * size * legOf);
    P.max = Math.max(P.max, p.max.knee);
    P.nan += p.nan;
  }
  T.move.run = 6.2;
  for (const [b, move] of [
    [0, {}],
    [BTN.LOB, {}],
    [BTN.BACK, {}],
    [0, { mx: 0.6, mz: 0.8 }],
  ]) {
    const s = new Stage(o),
      at = {};
    let last = null,
      e = null;
    while (s.t < 2.6 && e === null) {
      const t = s.t;
      s.step(TICK / (s.p.thr > 0 && s.p.thr < 2 ? 128 : 4), {
        ...move,
        yaw: 0.4,
        b: b | (t > 0.7 && t < 1.4 ? BTN.THROW : 0),
      });
      if (s.b.mode === BALL.FLY && last) {
        const B = s.b;
        e = Math.hypot(last[0] - B.x + B.vx * TICK, last[1] - B.y + B.vy * TICK, last[2] - B.z + B.vz * TICK) * 1000;
      }
      s.an.place(at);
      last = [at.bx, at.by, at.bz];
    }
    P.hand = Math.max(P.hand, e ?? 1e9);
  }
  others.push(P);
  console.log(
    `     ${who.padEnd(8)} slide ${P.slide.toFixed(2)} cm  sink ${P.sink.toFixed(2)} cm  knee ${P.max.toFixed(0)}° ${P.knee.toFixed(0)}k°/s² for its length  hand ${P.hand.toFixed(1)} mm from the release point`,
  );
}
console.log('--- anything at all');
const chaos = new Probe();
for (let run = 0; run < (process.env.QUICK ? 0 : 40); run++) {
  const s = new Stage({
    who: ['you', 'juno', 'teo', 'guard'][run % 4],
    boxes: [
      block(5, 0, -20, 5.3, 4, 20),
      block(-6, 0, 3, 3, 0.9, 3.3),
      block(-6, -1, -9, 4, 0.7, -3, [0.3, 0, 0.1]),
      block(-9, 0, -20, -6, 1.8, 20),
    ],
  });
  let inp = {};
  for (let i = 0; i < 900; i++) {
    const R = Math.random;
    if (R() < 0.08) inp = { b: Math.floor(R() * 4096), mx: R() * 2 - 1, mz: R() * 2 - 1, yaw: R() * 40 - 20 };
    if (R() < 0.01) s.an.emote(Object.keys(EMOTES)[Math.floor(R() * 10)], R() * 2);
    if (R() < 0.01) s.an.fumbled();
    if (R() < 0.01)
      s.an.caught(R() * 40 - 20, R() * 40 - 20, R() * 40 - 20, s.p.x + R() - 0.5, s.p.y + R() * 2, s.p.z + R() - 0.5);
    if (R() < 0.005) s.an.throwNow(R() * 0.1, R(), R() < 0.3, R() < 0.3);
    if (R() < 0.01) s.ctx.crouch = R() * 0.42;
    if (R() < 0.01) s.ctx.sad = R();
    if (R() < 0.004) (s.p.x += R() * 50 - 25), s.ses.cut(0);
    if (R() < 0.02 && !s.path) {
      // modes in any order, with any numbers in them
      const f = {
        mode: Math.floor(R() * 9),
        modeT: 0,
        dur: R() < 0.2 ? 0 : R(),
        wx: R() - 0.5,
        wz: R() - 0.5,
        vx: R() * 16 - 8,
        vz: R() * 16 - 8,
        vy: R() * 30 - 20,
        fall: R() * 30,
        yaw: R() * 9,
      };
      for (const k of 'abc') for (const j of 'xyz') f[k + j] = s.p[j] + R() * 2 - 1;
      s.path = (t, p) => (
        (f.modeT += 1 / 60),
        { ...f, x: (p.x || 0) + f.vx / 60, y: (p.y || 0) + R() * 0.1 - 0.05, z: (p.z || 0) + f.vz / 60 }
      );
    } else if (R() < 0.05) s.path = null;
    s.step(R() < 0.02 ? 1e-5 : R() < 0.02 ? 0.4 : TICK * (0.3 + R() * 2), inp);
    chaos.look(s, 1);
    if (chaos.nan && !chaos.told) {
      chaos.told = 1;
      const a = s.an,
        find = (o, n, d = 0) => {
          for (const k in o) {
            const v = o[k];
            if (typeof v === 'number' && !(Math.abs(v) < 1e7)) console.log(`     ${n}.${k} = ${v}`);
            else if (v && typeof v === 'object' && d < 3 && k !== 'bones') find(v, `${n}.${k}`, d + 1);
          }
        };
      console.log(`     first trouble: run ${run} frame ${i} ${a.key}`);
      find(a, 'an');
    }
  }
}
console.log('---');
const flat = all.filter(([n]) => !/uphill|stairs/.test(n)),
  top = (list, f) => Math.max(...list.map(([, p]) => f(p)));
const named = (re) => all.filter(([n]) => re.test(n));
ok(
  'a planted foot moves, walking and running',
  top(named(/m\/s|second|circles/), (p) => p.slide),
  0.3,
  'cm',
);
ok(
  'a planted foot moves, throwing about in every direction',
  top(flat, (p) => p.slide),
  1.2,
  'cm',
);
ok(
  'a planted foot moves, slopes and stairs',
  top(all, (p) => p.slide),
  1.5,
  'cm',
);
ok(
  'a planted foot is off the ground',
  top(flat, (p) => p.sink),
  1,
  'cm',
);
ok(
  'knee bends',
  Math.max(
    chaos.max.knee,
    top(all, (p) => p.max.knee),
  ),
  160,
  '°',
);
ok(
  'elbow bends',
  Math.max(
    chaos.max.elbow,
    top(all, (p) => p.max.elbow),
  ),
  160,
  '°',
);
ok('knee, worst change of speed, walk to run', top(all.slice(0, 6), (p) => p.acc.knee) / 1000, 90, 'thousand °/s²');
ok(
  'knee, worst change of speed, anywhere on the flat at 60 frames a second',
  top(
    flat.filter(([n]) => !/144/.test(n)),
    (p) => p.acc.knee,
  ) / 1000,
  170,
  'thousand °/s²',
);
console.log(
  `     not held to a limit: at 144 frames a second the knee peaks at ${(
    top(
      flat.filter(([n]) => /144/.test(n)),
      (p) => p.acc.knee,
    ) / 1000
  ).toFixed(0)} thousand °/s², on the first step`,
);
ok('hand at the release point, standing', still, 2, 'mm');
ok('hand at the release point, running, jumping and turning', err, 8, 'mm');
ok('not a number, or bones flying off', chaos.nan + top(all, (p) => p.nan), 0, `in ${chaos.frame} frames of chaos`);
const worst = (f) => Math.max(...others.map(f));
ok(
  'other bodies: a planted foot moves',
  worst((p) => p.slide),
  0.5,
  'cm',
);
ok(
  'other bodies: a planted foot is off the ground',
  worst((p) => p.sink),
  1,
  'cm',
);
ok(
  'other bodies: knee, worst change of speed, times the length of the leg',
  worst((p) => p.knee),
  170,
  'thousand °/s²',
);
ok(
  'other bodies: hand at the release point',
  worst((p) => p.hand),
  8,
  'mm',
);
ok(
  'other bodies: not a number',
  worst((p) => p.nan),
  0,
  '',
);
{
  // catches, up to the edge of what the rules allow: how far is the hand from the ball as it closes, and does the ball stay in it?
  let far = 0,
    jump = 0,
    n = 0;
  for (const [name, px, py, pz, v] of [
    ['chest', 0, 1.25, 0.45, [0, 0, -9]],
    ['fast', 0, 1.2, 0.5, [0, 0, -15]],
    ['right, full stretch', -0.6, 1.3, 0.3, [-1, 0, -9]],
    ['left, low', 0.52, 0.8, 0.3, [1, -2, -8]],
    ['high, full stretch', -0.12, 1.88, 0.3, [0, -2, -7]],
    ['far in front', -0.05, 1.0, 0.8, [0, -3, -4]],
    ['low', 0.05, 0.5, 0.45, [0, -4, -6]],
  ]) {
    const s = new Stage(),
      tt = 0.55,
      g = 9.81;
    s.run(1, {});
    Object.assign(s.b, { mode: BALL.FLY, n: 1, tt: 1, held: 0, vx: v[0], vy: v[1] + g * tt, vz: v[2] });
    Object.assign(s.b, { x: px - v[0] * tt, y: py - v[1] * tt - 0.5 * g * tt * tt, z: pz - v[2] * tt });
    s.ses.cut(0);
    const t0 = s.t;
    let last,
      had = false,
      d0 = 0,
      dj = 0;
    s.run(
      1.6,
      (t) => ({ b: BTN.FACE | (t - t0 > tt - 0.03 && t - t0 < tt + 0.05 ? BTN.CATCH : 0) }),
      TICK,
      () => {
        const c = s.events.find((e) => e.type === 'catch');
        if (!c) return;
        const now = [...s.an.ball];
        if (!had) {
          // the real palm, not where the ball is drawn: whichever hand is nearer
          d0 = 9;
          for (const g of s.an.rig.arms) {
            const h = [0, 0, 0],
              w = [0, 0, 0];
            s.an.rig.handAt(h, g, 'grip', s.an.rig.ballR);
            s.an.toWorld(w, h);
            d0 = Math.min(d0, len(sub(w, [c.x, c.y, c.z])));
          }
        } else dj = Math.max(dj, len(sub(now, last)));
        had = true;
        last = now;
      },
    );
    if (had) n++;
    console.log(
      `     catch, ${name}: ${had ? `palm ${(d0 * 100).toFixed(1)} cm from the ball, which then moves at most ${(dj * 100).toFixed(1)} cm a frame` : 'missed'}`,
    );
    // a ball covers this much in one frame: closer than that nobody can see
    far = Math.max(far, d0 / (Math.hypot(...v) / 60 + 0.02));
    jump = Math.max(jump, dj);
  }
  ok('catches missed that the rules allow', 7 - n, 0, '');
  ok('palm to ball as it closes, against one frame of the ball flying', far, 1, 'x');
  ok('the caught ball moves on, in one frame', jump * 100, 16, 'cm');
}
{
  // loose cloth: run, stop dead, stand. Does it move, does it settle, and is it the same at every frame rate?
  const go = (fps) => {
    const s = new Stage({ ball: false }),
      out = { far: {}, low: 9, end: 0, at: [] };
    let last;
    s.run(
      5,
      (t) => ({ mz: t > 0.4 && t < 2.5 ? 1 : 0 }),
      1 / fps,
      () => {
        const g = s.an.rig,
          now = [];
        for (const n of ['hemF', 'hemB', 'sleeveL', 'cuffL', 'cuffR']) {
          const i = BONE[n],
            d = sub(g.lp[i], OFF[i]);
          out.far[n] = Math.max(out.far[n] || 0, len(d) * 100);
          now.push(...d);
          if (n.startsWith('cuff')) out.low = Math.min(out.low, d[1] * 100);
        }
        if (s.t > 4.5 && last) out.end = Math.max(out.end, len(now.map((v, i) => v - last[i])) * 100 * fps);
        last = now;
      },
    );
    return out;
  };
  const [a, b, c] = [30, 60, 144].map(go),
    apart = Math.max(
      ...Object.keys(b.far).map((n) => Math.max(Math.abs(a.far[n] - b.far[n]), Math.abs(c.far[n] - b.far[n]))),
    );
  console.log(
    '     cloth swings, cm:',
    Object.entries(b.far)
      .map(([n, v]) => n + ' ' + v.toFixed(1))
      .join(', '),
  );
  ok('loose cloth, furthest swing at 30 and 144 against 60 frames a second', apart, 1.5, 'cm apart');
  ok('loose cloth, a cuff drops onto the shoe', -Math.min(a.low, b.low, c.low), 1.6, 'cm');
  ok('loose cloth, still moving two seconds after stopping', Math.max(a.end, b.end, c.end), 3, 'cm/s');
}
ok('signature throws: hand at the release point', sigs.hand, 8, 'mm');
ok('signature throws: the ball leaves as in a usual throw, difference', sigs.same, 0, '');
ok('signature throws shown when they should not be, or not shown', sigs.unasked, 0, 'frames');
ok('signature throws: a planted foot moves', sigs.slide, 1.2, 'cm');
ok('signature throws: a planted foot is off the ground', sigs.sink, 1, 'cm');
ok('signature throws: not a number', sigs.nan, 0, '');
console.log(
  `     not held to a limit: the knee in a signature throw, at most ${sigs.knee.toFixed(0)} thousand °/s² for its length`,
);
{
  // over a railing: smallest, usual and tallest body, running and sprinting, both turns of the vault
  let over = 9,
    path = 9,
    n = 0;
  for (const [h, th] of [
    [1.05, 0.08],
    [0.7, 0.3],
  ])
    for (const size of [0.625, 1, 1.13])
      for (const sprint of [0, 1])
        for (const nth of [0, 1]) {
          const s = new Stage({ ball: false, size, boxes: [block(-2, 0, 6, 2, h, 6 + th)] });
          s.an.vaults = nth;
          for (let seen = 0; s.t < 4; ) {
            s.step(1 / 60, { mz: sprint ? 1 : 0.75, b: BTN.SPRINT }); // only somebody sprinting vaults without a jump
            if (s.p.mode !== MOVE.VAULT) {
              if (seen) break;
              continue;
            }
            if (!seen++) n++;
            for (const [bone, sole] of [
              ['footL', 0.075],
              ['footR', 0.075],
              ['toeL', 0.02],
              ['toeR', 0.02],
            ]) {
              const q = [0, 0, 0];
              s.an.toWorld(q, s.an.rig.wp[BONE[bone]]);
              const [, y, z] = q.map((v) => v * size);
              if (z > 5.96 && z < 6.04 + th) over = Math.min(over, y - sole * size - h);
              if (z > 6 && z < 6 + th) path = Math.min(path, y - s.p.y);
            }
          }
        }
  ok('vaults that never happened', 24 - n, 0, '');
  ok('vault, a sole under 8 cm over the railing, by', Math.max(0, 0.08 - over) * 100, 0, 'cm');
  ok('vault, a foot under 35 cm over the path, by', Math.max(0, 0.35 - path) * 100, 0, 'cm');
  console.log(
    `     vault: soles ${(over * 100).toFixed(0)} cm over the top, feet ${(path * 100).toFixed(0)} cm over the path at least`,
  );
}
// ---- tall people under something low: the simulation lets them through (it takes everybody for 1.74 m), so they have to duck
{
  let over = -9,
    n = 0,
    after = 0;
  for (const id of ['p06', 'p09'])
    for (const lip of [1.78, 1.86])
      for (const go of [{ mz: 0.35 }, { mz: 1 }, { mz: 1, b: BTN.SPRINT }]) {
        const suit = await suitFor(id),
          tall = PEOPLE.find((p) => p[0] === id)[2],
          s = new Stage({ ball: false, ...suit, tall, boxes: [block(-2, lip, 5, 2, lip + 0.2, 6)] }),
          q = [0, 0, 0],
          head = () => (s.an.toWorld(q, s.an.rig.wp[BONE.head]), q.map((v) => v * suit.size));
        s.run(0.6, {});
        const crown = tall - head()[1];
        for (let i = 0; i < 700 && s.p.z < 9; i++) {
          s.step(1 / 60, go);
          const [, y, z] = head();
          if (z > 4.95 && z < 6.05) n++, (over = Math.max(over, y + crown - lip));
        }
        s.run(1.5, {});
        after = Math.max(after, tall - head()[1] - crown);
      }
  ok('tall people under a beam, pictures of it that are missing', n > 100 ? 0 : 1, 0, '');
  ok('tall people under a beam, the head goes into it by', Math.max(0, over) * 100, 0, 'cm');
  ok('tall people past the beam, still not upright by', after * 100, 3, 'cm');
}
{
  const s = new Stage();
  s.run(1, { mz: 1 });
  const t = performance.now();
  s.run(20, { mz: 1 });
  console.log(
    `     ${(((performance.now() - t) / 1200) * 1000).toFixed(0)} µs a frame for one body, simulation included`,
  );
}
process.exit(bad ? 1 : 0);
