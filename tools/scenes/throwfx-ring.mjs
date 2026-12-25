// The ring at its rarer moments: cream half-way, orange with its sign, behind the back, the ball in front of it (it must fade and come
// back whole), an upright phone, the picture tilting after Anchor's ball, and a railing you walk along: does it blink?
//   ONLY=cream,orange,back,ball,anchor,railing,phone
import { setup } from './throwfx-lib.mjs';
import { install } from './throwfx-gauge.mjs';
import { WAYS } from '../../game/js/anim/poses.js';
const more = () => {
  const G = game,
    fx = G.tfx,
    drawn = G.R.render;
  window.off = () => (G.cancel(), G.unpress({ code: 'Act' }), go(0.3));
  window.quick = (f) => {
    G.R.render = () => {};
    try {
      return f();
    } finally {
      G.R.render = drawn;
    }
  };
  const one = () => {
    window.still = false;
    G.frame(1 / 60);
    window.still = true;
  };
  window.state = () => ({
    power: +G.pw.toFixed(2),
    mint: !!fx.gauge.was,
    dead: fx.gauge.dead,
    back: !!G.back,
    'ball faded': +fx.gauge.thin.toFixed(2),
  });
  /** an aim and a place where the ring looks like this */
  window.search = (want, spots, power) =>
    quick(() => {
      for (const [x, z, y = 0] of spots)
        for (let i = 0; i < 14; i++)
          for (const pitch of [0.05, 0.3]) {
            stand(x, z, y);
            G.yaw = Math.PI + i * 0.45;
            G.pitch = pitch;
            wind(power);
            const s = state();
            if (want === 'orange' ? s.dead : !s.mint && !s.dead) return { x, z, i, pitch, ...s };
            off();
          }
      return null;
    });
  /** sweep the aim until the ball is as faded as it gets, and stop there. Counts how often the fading turns round */
  window.cross = (side) => {
    G.save.shoulder = side;
    stand(0, 1);
    G.yaw = Math.PI;
    G.pitch = 0;
    G.rig?.snap();
    go(0.3);
    G.press({ code: 'Act' });
    let last = 0,
      way = 0,
      turns = 0,
      most = 0,
      after = 0,
      stop = 0;
    for (let i = 0; i < 240 && !stop; i++) {
      G.pitch = 0.2 - 0.5 * Math.cos(i / 26);
      one();
      const w = fx.gauge.thin,
        d = Math.sign(Math.round((w - last) * 500));
      if (d && d !== way) (turns += way ? 1 : 0), (way = d);
      last = w;
      most = Math.max(most, w);
      // a little further than where it stops fading: really in front of the ring
      if (w > 0.665) after++;
      if (after > 14) stop = i;
    }
    G.R.render(0, G.focusBall);
    return { side, most: +most.toFixed(2), 'turned round': turns, 'at frame': stop, ...state() };
  };
  /** after the throw the ball must be whole at once */
  window.whole = () => {
    letgo();
    let n = 0;
    while (G.you.st !== 'fly' && n++ < 40) one();
    let twins = 0;
    G.you.ball.traverse((o) => (twins += o.userData.veil ? 1 : 0));
    const r = { 'left the hand': G.you.st, faded: fx.gauge.thin, 'copies left': twins };
    go(2.5);
    return r;
  };
  /** along the long side of a railing, three ways to look. How often does it go, and come back? */
  window.along = (t, look, dry, stop) => {
    const D = t.dots,
      lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    for (let j = 0; j < D.length; j += 4)
      for (let i = 0; i < 3; i++) (lo[i] = Math.min(lo[i], D[j + i])), (hi[i] = Math.max(hi[i], D[j + i]));
    const X = hi[0] - lo[0] > hi[2] - lo[2],
      long = X ? hi[0] - lo[0] : hi[2] - lo[2],
      side = look.side,
      at = X ? [lo[0] + 0.5, t.z + side * 0.6] : [t.x + side * 0.6, lo[2] + 0.5],
      away = X ? (side > 0 ? 0 : Math.PI) : side > 0 ? Math.PI / 2 : -Math.PI / 2, // your back to it
      down = X ? Math.PI / 2 : 0; // along it
    const d = Math.atan2(Math.sin(down - away), Math.cos(down - away)),
      yaw = away + d * look.turn;
    let floor = 1e9;
    for (let j = 0; j < D.length; j += 4)
      if (Math.hypot(D[j] - at[0], D[j + 2] - at[1]) < 1.1) floor = Math.min(floor, D[j + 1]);
    stand(...at, floor + 0.1);
    G.yaw = yaw;
    G.pitch = -0.05;
    G.rig?.snap();
    let flips = 0,
      was = t.out,
      w = 0,
      gone = 0,
      n = 0,
      best = 0;
    const from = { ...G.you.a.pos },
      secs = stop || Math.min(5, (long - 1) / 2.5);
    const walk = () =>
      go(secs, () => {
        G.yaw = yaw;
        // straight along the railing, whichever way you look
        const rel = down - yaw;
        G.keys = {};
        if (Math.cos(rel) > 0.4) G.keys.KeyW = 1;
        if (Math.sin(rel) > 0.4) G.keys.KeyA = 1;
        if (Math.sin(rel) < -0.4) G.keys.KeyD = 1;
        if (!!t.out !== !!was) flips++;
        was = t.out;
        if (t.w > w + 0.01) (w = t.w), (best = n / 60);
        gone += t.w > 0.5 ? 1 : 0;
        n++;
      });
    dry ? quick(walk) : walk();
    G.keys = {};
    const p = G.you.a.pos;
    return { long: +long.toFixed(1), walked: +Math.hypot(p.x - from.x, p.z - from.z).toFixed(1), rise: +(p.y - floor).toFixed(1), flips, 'most gone': +w.toFixed(2), 'part of the time': +(gone / n).toFixed(2), best }; // prettier-ignore
  };
  window.rails = () =>
    G.loose
      .map((t, i) => [i, t])
      .filter(([, t]) => /railing/.test(t.name) && t.R > 1.8 && t.R < 9)
      .sort((a, b) => Math.hypot(a[1].x, a[1].z) - Math.hypot(b[1].x, b[1].z))
      .slice(0, 8)
      .map(([i]) => i);
};
export default async ({ page, shot, log, size }) => {
  const only = process.env.ONLY?.split(','),
    part = async (n, f) => {
      if (only && !only.includes(n)) return;
      const t = Date.now();
      try {
        await f();
      } catch (e) {
        log(`${n} FAILED ${e.message.slice(0, 400)}`);
      }
      log(`-- ${n} ${((Date.now() - t) / 1000).toFixed(0)} s`);
    },
    say = async (n, code) => log(n, JSON.stringify(await page.eval(code)));
  await setup(page);
  await page.eval(`(${install})()`);
  await page.eval(`(${more})()`);
  await page.eval(`game.juno.a.pos.set(-4, 0, -2.5); game.teo.a.pos.set(4.5, 0, -2.5)`);
  const paint = 'game.R.render(0, game.focusBall)';
  await part('cream', async () => {
    await say('cream', `search('cream', [[0, 1], [0, 4]], .5)`);
    await page.eval(paint);
    await shot('cream');
    await page.eval('off()');
  });
  await part('orange', async () => {
    await say('orange', `search('orange', [[0, 1], ...(game.cf?.spots || []).slice(0, 8).map((q) => [q[0], q[2] ?? q[1], q.length > 2 ? q[1] : 0])], .6)`); // prettier-ignore
    await page.eval(paint);
    await shot('orange');
    await page.eval('off()');
  });
  await part('back', async () => {
    await page.eval(
      `stand(0, 1), game.yaw = Math.PI - .2, game.pitch = .03, go(1), wind(.3), game.press({ code: 'KeyF' }), go(.25)`,
    );
    await say('back', 'state()');
    await shot('back');
    await page.eval(`off(), game.unpress({ code: 'KeyF' })`);
  });
  await part('ball', async () => {
    for (const [id, side] of [
      ['p02', 'left'],
      ['p11', 'right'],
    ]) {
      await page.eval((a) => become(...a), [id, WAYS[id]]);
      await say(id, `cross('${side}')`);
      await shot(`ball-${id}`);
      await say(`${id} thrown`, 'whole()');
    }
  });
  await part('anchor', async () => {
    await page.eval(`(async () => {
      const { setPlayer } = await import('/js/sim/signature.js'), { BTN } = await import('/js/sim/input.js'), k = game.you;
      setPlayer(game.sim, k.slot, { sig: 'anchor' }); k.who = { sig: 'anchor', colour: '#35b6e6' };
      window.mark = () => { game.pulse |= BTN.ABILITY; go(1 / 60); go(1 / 60); };
      window.button = () => { game.press({ code: 'KeyR' }); game.unpress({ code: 'KeyR' }); go(1 / 60); go(1 / 60); };
      stand(0, 0); k.p.meter = 1; k.b.sig = k.b.sigR = 0; aimAt(-1.6, 3, -9); button(); button(); button(); wind(.6, [-1.6, 3, -9], { hold: .1 }); letgo();
      let n = 0; while (k.st !== 'fly' && n++ < 40) go(1 / 60); go(.3); mark(); let top = 0; for (let i = 0; i < 40 && (game.rig.tip.x >= top || i < 8); i++) { top = Math.max(top, game.rig.tip.x); go(1 / 60); }
    })()`);
    await say('anchor', `({ st: game.you.st, sig: game.you.b.sig, tip: game.rig?.tip, ball: game.tfx.spot(game.you.ball.position) })`); // prettier-ignore
    await shot('anchor');
    await page.eval('go(3)');
  });
  await part('railing', async () => {
    const l = await page.eval('rails()'),
      looks = [
        { n: 'back to it', turn: 0 },
        { n: 'half', turn: 0.5 },
        { n: 'along', turn: 1 },
      ];
    let best = null;
    for (const i of l.slice(0, 5))
      for (const q of looks)
        for (const side of [1, -1]) {
          const r = await page.eval(`along(game.loose[${i}], ${JSON.stringify({ ...q, side })}, true)`);
          log(`railing ${i} ${q.n} ${side}`, JSON.stringify(r));
          if (r.walked > 1.5 && r['most gone'] > 0.5 && (!best || r['part of the time'] > best.part)) best = { i, q, side, part: r['part of the time'], at: r.best }; // prettier-ignore
        }
    if (best) {
      await page.eval(
        `along(game.loose[${best.i}], ${JSON.stringify({ ...best.q, side: best.side })}, false, ${best.at + 0.05})`,
      );
      await page.eval(paint);
      await shot('railing');
    }
  });
  await part('phone', async () => {
    await page.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await page.eval(`dispatchEvent(new Event('resize')); go(.2)`);
    await page.eval(`stand(0, 1), game.yaw = Math.PI - .2, game.pitch = .03, go(1), wind(.45, [-1.5, 2.2, -8], { hold: .2 })`); // prettier-ignore
    await say('phone', `({ r: game.tfx.gauge.r * game.tfx.s, ...state() })`);
    await shot('phone');
    // the soft dots are what the ball left on the walls: without those marks they are gone
    await page.eval(`window.kept = game.world.mk.count, game.world.mk.count = 0, game.R.render(0, game.focusBall)`);
    await say('marks on the walls', 'kept');
    await shot('phone-clean');
    await page.eval('game.world.mk.count = kept');
    await page.send('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: false }); // prettier-ignore
  });
};
