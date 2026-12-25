// The signature moves the way they are played: a full meter, the button, a throw, the button again. Every event comes from the simulation.
// Says for each move what arrived and what it did, and takes pictures. Moves the simulation does not have yet are named and left out.
//   ONLY=swap,freeze some of them   PICS=name one picture each   THREE=1 three names at once
//   STRIP=1 a picture every tenth of a second instead, from the hand to the end
//   PEOPLE=1 thrown by the people of game/js/cast, in their own colour. Needs a build with body and motion in it   CSS=file the lettering's css, for as long as ui's is not on this branch
import fs from 'node:fs';
import { setup } from './throwfx-lib.mjs';
const only = process.env.ONLY?.split(','),
  css = process.env.CSS ? fs.readFileSync(process.env.CSS, 'utf8') : '',
  few = process.env.PICS === 'name';
// colour, where from, what at, how hard, when the button is pressed again: seconds after it left the hand, or 'near' (it comes back to you)
const MOVES = {
  steer: ['#5fe0b8', [0, 0], [-1.6, 3, -9], 0.7, 0.3],
  swap: ['#ffd34d', [0, 0], [-1.6, 3, -9], 0.7, 0.4],
  freeze: ['#8fd8ff', [0, 0], [-1.6, 3, -9], 0.7, 0.35],
  giant: ['#ff6b4a', [0, 0], [-1.6, 3, -9], 0.7],
  zip: ['#59a8ff', [0, 0], [-1.6, 3, -9], 0.7, 0.35],
  rewind: ['#c79bff', [0, 0], [-1.6, 3, -9], 0.7, 0.9],
  volley: ['#ff5f9e', [0, 0], [0, 2.6, -9], 0.75, 'near'],
  ghost: ['#d9ccf5', [0, 0], [-1.6, 2, -9], 0.8],
  roller: ['#a8d94f', [0, 0], [-1.6, 2, -9], 0.8],
  pinball: ['#ff4f8b', [0, 0], [-1.6, 3, -9], 0.8],
  bubble: ['#7fe3f0', [0, 0], [-1.6, 3, -9], 0.6, 0.3],
  wall: ['#ff9b3d', [0, 0], [-1.6, 3, -9], 0.7, 0.3],
  // where you point by then, or when you press once more
  portal: ['#8a4fe0', [0, 0], [-1.6, 3, -9], 0.7, 0.3, { to: [2.2, 2.6, -11] }],
  anchor: ['#35b6e6', [0, 0], [-1.6, 3, -9], 0.6, 0.3, { again: 0.9 }],
};
export default async ({ page, shot, log }) => {
  await setup(page);
  const have = await page.eval(`(async () => {
    const s = document.createElement('style'); s.textContent = ${JSON.stringify(css + ':root{--show:Risky,Impact}')}; document.head.append(s);
    const { setPlayer, SIGS } = await import('/js/sim/signature.js'), { BTN } = await import('/js/sim/input.js'), G = game, F = G.tfx, begin = F.begin;
    window.got = []; window.now = 0;
    F.begin = function (e, sure) { if (/^sig/.test(e.type) || (e.slot === G.you.slot && /^(throw|catch)$/.test(e.type))) got.push([e.type, e.why, +window.now.toFixed(2)]); return begin.call(this, e, sure); };
    window.button = (b) => { if (b) G.pulse |= b; else { G.press({ code: 'KeyR' }); G.unpress({ code: 'KeyR' }); } go(1 / 60); go(1 / 60); };
    window.mark = () => button(BTN.ABILITY);
    window.seat = (id, colour) => { const k = G.you, q = (window.cast || []).find((q) => q.sig === id); setPlayer(G.sim, k.slot, { sig: id, height: q?.look.body.height }); k.who = q || { sig: id, colour }; if (q) dress(k, q); };
    if (${!!process.env.PEOPLE}) {
      const { Actor } = await import('/js/anim/actor.js'), { bodyReady } = await import('/js/body/body.js'); await bodyReady;
      window.cast = (await Promise.allSettled(Array.from({ length: 14 }, async (_, i) => (await import('/js/cast/p' + String(i + 1).padStart(2, '0') + '.js')).default))).map((q) => q.value).filter(Boolean);
      window.dress = (k, q) => { if (k.worn === q.id) return; const o = k.a, a = new Actor({ look: q.look, id: q.id, moves: q.moves, hand: q.hand }); a.phys = G.phys; a.pos.copy(o.pos); a.yaw = o.yaw; a.gy = o.gy; a.hold = 1;
        G.R.scene.add(a.root); o.root.removeFromParent(); k.a = a; k.worn = q.id; };
      // the two who stand by are none of the one who throws
      window.others = (id) => { const l = window.cast.filter((q) => q.sig !== id && /p0[1-4]/.test(q.id)); G.kids.filter((k) => k !== G.you).forEach((k, i) => dress(k, l[i])); };
    }
    // what is on the screen, every frame. side: how far the head sticks out from under the name, px. low: frames the name was lower than the head. onBall: is the name over the ball, is there a cut-in, how long is the name there
    window.seen = null;
    window.watch = () => { window.now += 1 / 60; const S = window.seen; if (!S) return; const k = G.you, n = F.sig.names.all.find((q) => q.k === k);
      if (F.cut.e.on) S.cutin++; S.marks = Math.max(S.marks, F.world.pool.filter((m) => m.on).length);
      if (!n) return; S.name += 1 / 60; const h = F.spot(k.a.pos.clone().setY(k.a.pos.y + k.p.tall)); S.side = Math.max(S.side, Math.round(Math.abs(n.x - h.x * innerWidth) - n.w / 2)); if (n.y > h.y * innerHeight + 4) S.low++;
      if (k.st !== 'fly') return; const q = F.spot(k.ball.position), x = q.x * innerWidth, y = q.y * innerHeight; if (q.z > 0 && Math.abs(x - n.x) < n.w / 2 && y < n.y && y > n.y - n.h) S.onBall++; };
    return SIGS.map((q) => q.id);
  })()`);
  const missing = Object.keys(MOVES).filter((q) => !have.includes(q));
  if (missing.length) log('not in the simulation here: ' + missing.join(', '));
  // the meter, filled by a real catch
  if (!only)
    log(
      'sigready ' +
        (await page.eval(`(() => { const k = game.you; seat('swap', '#ffd34d'); stand(0, 0); k.p.meter = .97; aimAt(0, 2.6, -9); got.length = 0; wind(.6, [0, 2.6, -9]); letgo();
        go(3.5, () => { const f = game.tfx.flight; if (k.st === 'fly' && f.plan.in >= 0 && f.plan.in <= .03) { game.press({ code: 'Act' }); game.unpress({ code: 'Act' }); } }); return JSON.stringify(got) + ' meter ' + k.p.meter.toFixed(2); })()`)),
    );
  for (const [id, [colour, from, at, power, when, then = {}]] of Object.entries(MOVES)) {
    if (!have.includes(id) || (only && !only.includes(id))) continue;
    await page.eval(`(() => { const k = game.you; seat('${id}', '${colour}'); window.others?.('${id}'); stand(${from}); k.p.meter = 1; k.b.sig = k.b.sigR = 0; aimAt(${at}); got.length = 0; window.now = 0;
      button(); button(); button(); ${id === 'pinball' ? `for (const p of [[-3.2, 4.2, -9], [2, 3, -9], [-1, 2, -9]]) { aimAt(...p); mark(); } aimAt(${at});` : ''}
      window.seen = { name: 0, onBall: 0, side: -999, low: 0, cutin: 0, marks: 0 }; wind(${power}, [${at}], { hold: .1 }); })()`);
    if (process.env.STRIP) {
      await page.eval(
        `(() => { const k = game.you; letgo(); let n = 0; while (k.st !== 'fly' && n++ < 40) go(1 / 60, watch); window.now = 0; })()`,
      );
      const t0 = typeof when === 'number' ? when : 9;
      for (let i = 0; i < 16; i++) {
        const t = i / 10;
        if (Math.abs(t - t0) < 0.01) await page.eval(`(() => { ${then.to ? `for (let i = 0; i < 6; i++) { const c = game.R.cam.position, [x, y, z] = [${then.to}].map((q, j) => q - [c.x, c.y, c.z][j]); game.yaw = Math.atan2(x, z); game.pitch = Math.atan2(y, Math.hypot(x, z)); go(1 / 60, watch); }` : ''} button(); })()`); // prettier-ignore
        if (then.again && Math.abs(t - t0 - then.again) < 0.01) await page.eval(`button()`);
        await shot(`strip-${id}-${String(i).padStart(2, '0')}`);
        await page.eval(`go(.1, watch)`);
      }
      log(id, await page.eval(`JSON.stringify(got) + ' ' + JSON.stringify(window.seen)`));
      continue;
    }
    if (!few) await shot(id + '-0-ready');
    await page.eval(
      `(() => { const k = game.you; letgo(); let n = 0; window.now = 0; while (k.st !== 'fly' && n++ < 40) go(1 / 60, watch); window.now = 0; go(.4, watch); })()`,
    );
    await shot(id + '-1-name');
    if (when)
      await page.eval(`(() => { const k = game.you, f = game.tfx.flight; let n = 0;
        while (n++ < 200 && k.st === 'fly' && ${when === 'near' ? '!(k.b.n && Math.hypot(k.b.x - k.p.x, k.b.z - k.p.z) < 1.5)' : `window.now < ${when}`}) go(1 / 60, watch); ${then.to ? `for (let i = 0; i < 6; i++) { const c = game.R.cam.position, [x, y, z] = [${then.to}].map((q, j) => q - [c.x, c.y, c.z][j]); game.yaw = Math.atan2(x, z); game.pitch = Math.atan2(y, Math.hypot(x, z)); go(1 / 60, watch); }` : ''} button(); go(.1, watch); })()`);
    else if (id === 'giant')
      await page.eval(`(() => { const s = game.tfx.sig.now[game.you.slot], q = s.land; let n = 0; while (n++ < 200 && s.land === q) go(1 / 60, watch); go(.07, watch); })()`); // prettier-ignore
    else await page.eval(`go(.3, watch)`);
    if (process.env.WHAT)
      log(
        'in the way: ' +
          (await page.eval(
            `(async () => { const T = await import('three'), r = new T.Raycaster(); r.layers.enableAll(); r.setFromCamera(new T.Vector2(${process.env.WHAT}), game.R.cam); const l = r.intersectObjects(game.R.scene.children, true).slice(0, 4); return JSON.stringify([game.R.cam.position.toArray().map((q) => +q.toFixed(2)), l.map((h) => [h.distance.toFixed(2), h.object.name, h.object.parent?.name, h.object.userData, h.point.toArray().map((q) => +q.toFixed(2))])]); })()`,
          )),
      );
    if (!few) await shot(id + '-2-on');
    if (id === 'giant')
      await page.eval(`(() => { const s = game.tfx.sig.now[game.you.slot], q = s.land; let n = 0; while (n++ < 200 && s.land === q) go(1 / 60, watch); go(.12, watch); })()`); // prettier-ignore
    else await page.eval(`go(.3, watch)`);
    if (!few) await shot(id + '-3-later');
    if (then.again) {
      await page.eval(
        `(() => { while (window.now < ${when + then.again} && game.you.b.sig) go(1 / 60, watch); button(); go(.05, watch); })()`,
      );
      await shot(id + '-3-snap');
    }
    await page.eval(`(() => { let n = 0; while (n++ < 240 && game.you.b.sig) go(1 / 60, watch); go(.08, watch); })()`);
    if (!few) await shot(id + '-4-end');
    log(id, await page.eval(`(() => { const s = window.seen; go(1.3, watch); window.seen = null; s.name = +s.name.toFixed(2); return JSON.stringify(got) + ' ' + JSON.stringify(s) + ' ' + game.you.st + ' names left ' + game.tfx.sig.names.all.filter((n) => n.k).length; })()`)); // prettier-ignore
  }
  // three people at the same time
  if (process.env.THREE) {
    await page.eval(`(() => { stand(0, 2); aimAt(-1.6, 2, -9); const K = game.kids, w = [['swap', '#ffd34d'], ['ghost', '#d9ccf5'], ['volley', '#ff5f9e']];
      K[1].a.pos.set(-1.6, 0, -1.5); K[2].a.pos.set(1.6, 0, -1.5); K.slice(0, 3).forEach((k, i) => game.tfx.signature(k, { sig: w[i][0], colour: w[i][1] })); go(.55); })()`);
    await shot('three-at-once');
  }
};
