// Do arms, hands and the ball go through anybody's own head or chest?   node assets-src/clear.test.mjs [p07 p14] [WHY=1: every part and moment]
// All fourteen, everything they do, every tick: standing, moving, every throw at every power, signature, catching, celebrating.
// And the camera side of every throw, as the player sees it, over either shoulder: ball and hand stay on the throwing side of the head, do
// not cover it, and do not jump.   BALL=0.057: with a ball of this radius   SEED=8: other dice   ONLY="throw|lob": only what has this in its name
// And is the arm one sees the arm the pose asked for? Something may move it, off the head or onto the hip, but not to another place: how far
// elbow and hand are from the pose, whether the hand is on the other side of the shoulder, and how the shoulder is turned.
process.env.REAL = '1';
const { person, doings, standing, play } = await import('../tools/anim/clear.mjs');
const { Arms } = await import('../tools/anim/arms.mjs');
const { Eye } = await import('../tools/anim/eye.mjs');
const args = process.argv.slice(2),
  ids = args.length ? args : Array.from({ length: 14 }, (_, i) => 'p' + String(i + 1).padStart(2, '0')),
  HEAD = 1, // cm
  CATCH = 1.5, // reaching for a ball that comes down on or behind the head, or scratching it
  SIDE = 4, // cm: hand and ball at least so far from the middle of the head, on their own side
  COVER = 3, // cm: they lie over its edge by at most this
  STEP = 25, // cm: the hand goes at most so far in a tick, but for the last two before the ball leaves
  SHOW = 40, // the same for a throw with a show to it: signatures, and round from behind the back, where the whole body turns with it
  only = process.env.ONLY,
  // cm on their own body: elbow and hand from where the pose has them. Resting: on the hip, in a pocket, where the pose only comes near
  OFF = 30,
  RESTS = 40,
  WHIRL = 90, // in throws with a show to them and right after a catch the arm is carried round by the ball and the whole body
  // degrees. The skin of the shoulder in one tick, upper arm against collarbone in one tick, and turned about itself all in all. Throws and
  // catches go faster and further round than anything else
  ARM = { skin: 80, step: 135, in: 200, out: 90 },
  BUSY = { skin: 140, step: 185, in: 265, out: 175 },
  // a ball at the back of one's own head. Here it gets there straight through them, so the arm may come round in one go
  BEHIND = { ...BUSY, skin: 181 };
let bad = 0;
// held far behind the head with both hands, because that is the idea of it. Letting go counts all the same
const HELD_BEHIND = { giant: 1 };
function* everything(P) {
  yield* doings(P);
  yield* standing(P);
}
console.log(
  'worst depth in cm (at most ' +
    HEAD +
    ' for the head, ' +
    CATCH +
    ' while catching or scratching). chest: forearm, hand and ball',
);
for (const id of ids) {
  const P = await person(id),
    worst = {},
    kinds = {};
  let over = false,
    off = 0, // hands from the edge, cm
    sides = []; // every kind of throw, from the camera
  const arms = {}; // for every limit: the worst, and what is over it
  for (const d of everything(P)) {
    if (only && !new RegExp(only).test(d[0])) continue;
    const shown = new Arms(P, d[1]),
      most = d[6]?.[2] < 0 ? BEHIND : /throw|lob|sig|back|catch/.test(d[0]) ? BUSY : ARM,
      whirls = /sig|catch|the back|back after/.test(d[0]);
    let n = 0;
    const eyes =
        /throw|lob|sig|back$|all not/.test(d[0]) && d[0] !== 'back' ? [1, -1].map((k) => new Eye(P, d[1], k)) : [],
      show = /sig|back/.test(d[0]),
      meant = d[0] === 'behind the back',
      bow = d[0] === 'signature' && HELD_BEHIND[P.who.sig];
    let seen = sides.find((q) => q.name === d[0]);
    if (eyes.length && !seen) sides.push((seen = { name: d[0], side: 99, cover: 0, step: 0, meant }));
    play(d, P.look, (o, s, t, name) => {
      shown.tick().forEach((q, k) => {
        if (n++ < 6) return;
        const see = (what, v, limit) => {
          const w = (arms[what] ||= { v: -9, over: {} }),
            at = `${name} ${'LR'[k]} ${t.toFixed(2)}`;
          if (v > w.v) Object.assign(w, { v, at });
          if (v > limit && !(w.over[name]?.v > v)) (w.over[name] = { v, at }), (over = true);
        };
        if (!q.led) {
          const far = Math.max(q.hand, q.elbow);
          q.rest ? see('resting', far, RESTS) : see('off', far, whirls ? WHIRL : OFF);
          if (!q.rest && !whirls) see('other side', -q.back, 0);
        }
        see('skin', q.skin, most.skin);
        see('step', q.step, most.step);
        see('in', -q.twist, most.in);
        see('out', q.twist, most.out);
      });
      for (const eye of eyes) {
        const e = eye.tick();
        if (!e || (bow && e.kind === 'wind')) continue;
        if (e.side < seen.side) Object.assign(seen, { side: e.side, ts: e.t });
        if (e.cover > seen.cover) Object.assign(seen, { cover: e.cover, tc: e.t });
        if (e.kind === 'throw' && (e.t < -0.02 || e.t > 0.005) && e.step > seen.step)
          Object.assign(seen, { step: e.step, tf: e.t });
        if (!meant && (e.side < SIDE || e.cover > COVER)) over = true;
        if (seen.step > (show ? SHOW : STEP)) over = true;
      }
      if (name === 'hang' && t > 0.5) {
        // and both hands are on the edge all the while, to a centimetre
        if (s.an.now !== 'hang') throw new Error(id + ' does not hang');
        for (const g of s.an.rig.arms) off = Math.max(off, g.err * P.size * 100);
      }
      for (const k in o) {
        const [at, part] = k.split(' '),
          zone = at === 'chest' && part.startsWith('uparm') ? 'sleeve' : at, // cloth on cloth beside the ribs: told apart
          w = o[k];
        if (!(worst[zone]?.w > w)) worst[zone] = { w, part, name, t, key: s.an.key };
        if (zone === 'head' && w > (s.an.reachW > 0 || s.an.got || s.an.habit ? CATCH : HEAD)) over = true;
        const q = ((kinds[name] ||= {})[zone] ||= { w: 0 });
        if (w > q.w) Object.assign(q, { w, part, t, key: s.an.key });
      }
    });
  }
  const say = (z) =>
    worst[z]
      ? `${worst[z].w.toFixed(1).padStart(4)} ${(worst[z].part + ', ' + worst[z].name).padEnd(30)}`
      : ' 0.0' + ' '.repeat(31);
  if (off > 1) over = true;
  if (over) bad++;
  console.log(
    `${over ? 'FAIL' : 'ok  '} ${id}  head ${say('head')} chest ${say('chest')} sleeve on ribs ${(worst.sleeve?.w || 0).toFixed(1).padEnd(5)} hands off the edge ${off.toFixed(1)}`,
  );
  console.log(
    '          arms: ' +
      Object.entries(arms)
        .map(([k, w]) => `${k} ${w.v.toFixed(k === 'other side' ? 1 : 0)} (${w.at})`)
        .join(', '),
  );
  for (const k in arms)
    for (const n in arms[k].over)
      console.log(`       over: ${k} ${arms[k].over[n].v.toFixed(k === 'other side' ? 1 : 0)}, ${arms[k].over[n].at}`);
  if (sides.length) {
    const l = sides.filter((q) => !q.meant),
      least = (k, s) => l.reduce((a, q) => (s * q[k] < s * a[k] ? q : a), l[0] || sides[0]),
      [a, b, c] = [least('side', 1), least('cover', -1), least('step', -1)];
    console.log(
      `          camera side: ${a.side.toFixed(0)} cm from the middle of the head (${a.name}), over its edge ${b.cover.toFixed(1)} cm (${b.name}), ` +
        `biggest step ${c.step.toFixed(0)} cm (${c.name})`,
    );
    if (process.env.WHY)
      for (const q of sides)
        console.log(
          `       ${q.name.padEnd(20)} side ${q.side.toFixed(0).padStart(4)} at ${(q.ts ?? 0).toFixed(3)}  cover ${q.cover.toFixed(1).padStart(5)} at ${(q.tc ?? 0).toFixed(3)}  step ${q.step.toFixed(0).padStart(3)} at ${(q.tf ?? 0).toFixed(3)}${q.meant ? '  (on purpose)' : ''}`,
        );
  }
  if (process.env.WHY)
    for (const n in kinds)
      console.log(
        `       ${n.padEnd(16)}` +
          ['head', 'chest']
            .map((z) => {
              const q = kinds[n][z];
              return q
                ? `${z} ${q.w.toFixed(1).padStart(4)} ${q.part.padEnd(9)} t=${q.t.toFixed(2)} ${q.key.padEnd(18)}`
                : '';
            })
            .join('  '),
      );
}
console.log(bad ? `${bad} WRONG` : 'ALL OK');
process.exit(bad ? 1 : 0);
