// node tools/anim/one.mjs p14 [part ...] [--out dir]     one person of the cast in their own body, doing everything they do their own way
import path from 'node:path';
process.env.REAL = '1';
const { Stage, filmReal, BTN, block } = await import('./stage.mjs');
const { cast, suitOf } = await import('./real.mjs');
const { WAYS } = await import('../../game/js/anim/poses.js');
const args = process.argv.slice(2),
  k = args.indexOf('--out'),
  out = k < 0 ? 'previews/motion' : args.splice(k, 2)[1],
  id = args.shift() || 'p14';
await cast([id]);
const who = (await import(`../../game/js/cast/${id}.js`)).default,
  body = suitOf(id),
  tall = who.look.body?.height || who.look.height,
  SIDE = Math.PI / 2,
  size = (tall * 1.45) / body.size,
  stage = (o = {}) =>
    new Stage({ who: id, moves: WAYS[id] || who.moves, ...body, tall, left: who.hand === 'left' ? 1 : 0, ...o }),
  film = (name, s, o) =>
    filmReal(path.join(out, `${id}-${name}.png`), s, { angs: [SIDE, 0.35], size, w: 170, h: 200, n: 12, ...o });
/** the wind-up and what comes after. held: seconds the button is down */
const thrown = (name, sig, held, every = 0.1) => {
  const s = stage();
  s.an.t = 3;
  if (sig) s.an.ready(sig);
  s.run(0.8, {});
  film(name, s, {
    n: 16,
    every,
    from: held - (sig ? 0.95 : 0.2),
    input: () => ({ b: s.t < 0.8 + held ? BTN.THROW : 0 }),
  });
};
const go = { mz: 1 },
  go2 = { mz: 1, b: BTN.SPRINT },
  PARTS = {
    stand: () => film('stand', stage({ ball: false }), { every: 0.7, from: 1 }),
    walk: () => film('walk', stage({ ball: false }), { every: 0.034, from: 1.5, input: { mz: 0.3 } }),
    toddle: () => film('toddle', stage({ ball: false }), { every: 0.034, from: 1.5, input: go }),
    carry: () => film('carry', stage(), { every: 0.034, from: 1.5, input: go }),
    sprint: () => film('sprint', stage({ ball: false }), { every: 0.034, from: 1.5, input: go2 }),
    stop: () => film('stop', stage({ ball: false }), { every: 0.12, from: 0.9, input: (t) => (t < 1 ? go : {}) }),
    jump: () =>
      film('jump', stage({ ball: false }), {
        every: 0.07,
        from: 1,
        input: (t) => (t > 1 && t < 1.1 ? { b: BTN.JUMP } : {}),
      }),
    slide: () =>
      film('slide', stage({ ball: false }), {
        every: 0.08,
        from: 1,
        input: (t) => ({ mz: 1, b: t > 1 && t < 1.7 ? BTN.SLIDE : 0 }),
      }),
    // under a beam 1.78 m up: walking, running, and winding up below it
    duck: () => {
      const at = (z) => stage({ ball: false, boxes: [block(-0.9, 1.78, 1.6, 0.9, 1.94, 2.5)], z });
      film('duck-walk', at(0.4), { every: 0.16, from: 0.2, input: { mz: 0.35 } });
      film('duck-run', at(-1.6), { every: 0.075, from: 0.2, input: { mz: 1 } });
      const s = stage({ boxes: [block(-0.9, 1.78, 1.6, 0.9, 1.94, 2.5)], z: 2 });
      film('duck-throw', s, { every: 0.13, from: 0.3, input: () => ({ b: s.t < 1.5 ? BTN.THROW : 0 }) });
    },
    throw: () => thrown('throw', null, 0.35),
    heave: () => thrown('heave', null, 1.2),
    sig: () => thrown('sig', who.sig, 1.2, 0.19),
    fall: () => {
      const s = stage({ ball: false });
      s.run(1, {});
      s.an.emote('bail', 3);
      film('fall', s, { every: 0.25 });
    },
  };
for (const n of args.length ? args : Object.keys(PARTS)) PARTS[n](), console.log(n);
