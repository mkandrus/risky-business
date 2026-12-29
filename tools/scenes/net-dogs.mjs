// Two players in one room at the snow house: the same dogs, the same ball in the same mouth, at the same moment. The left half is the host
//   LOOK_FIRST=1 node tools/look.mjs tools/scenes/net-dogs.mjs --size 1600x500 --out previews/run/dogs
export default async ({ page, shot, log, wait }) => {
  await page.goto('/css/style.css');
  await page.eval(`document.head.innerHTML = '<style>body{margin:0;background:#000;display:flex;gap:4px}iframe{border:0;width:50%;height:100vh}</style>';
    document.body.innerHTML = '<iframe id="a" src="/"></iframe><iframe id="b"></iframe>';
    window.A = document.querySelector('#a').contentWindow; window.B = document.querySelector('#b').contentWindow; 1`);
  const up = (w) =>
    page.until(`!!${w}.game && ${w}.document.querySelector('#load')?.classList.contains('gone')`, 90000);
  await up('A');
  await page.eval(`document.querySelector('#b').src = '/'; 1`);
  await up('B');
  await page.eval(`(async () => {
    for (const [w, name, n] of [[A, 'One', 3], [B, 'Two', 12]]) {
      const m = await w.eval("import('/js/ball.js')"), b = Object.assign(m.rollBall(n, 'Chile'), { name: 'Ball ' + n, id: 'x' + n, state: 'pocket', bond: 40 });
      w.game.save.balls = [b]; w.game.save.tut = 1; w.game.tut = 0; w.game.persist = () => {}; w.game.you.equip(b); w.game.save.netName = name; w.errs = [];
      w.addEventListener('error', (e) => w.errs.push(e.message)); w.addEventListener('unhandledrejection', (e) => w.errs.push(String(e.reason?.stack || e.reason)));
      await w.game.travel('snowhouse');
      // people begin in front of the house. Here they begin in the garden behind it, where the dogs are
      w.game.cf.start = [[25, 9, 1.2], [28.5, 11.5, -2.2]];
      const L = await w.eval("import('/js/net/lobby.js')"); w.lob = L.lobby(); w.game.save.netKind = "free"; w.lob.name = name; await w.lob.open();
    }
  })()`);
  await page.eval('A.lob.act.host()');
  await page.until('!!A.lob.s.code');
  await page.eval(`B.lob.act.join(A.lob.s.code)`);
  await page.until('A.lob.room.people.length === 2 && B.lob.room.slot === 1', 60000);
  await page.eval(`B.lob.act.ready()`);
  await wait(1500);
  await page.eval(`A.lob.act.mode('free'); A.lob.act.start()`);
  await page.until(
    'A.lob.net?.session && B.lob.net?.session && A.lob.net.session.cur > 90 && B.lob.net.session.cur > 90',
    90000,
  );
  // what both see: where the dogs are drawn, and where the ball is drawn from its dog's head
  await page.eval(`window.see = () => [A, B].map((w) => { const g = w.game, s = g.session; return { cur: s.cur, bad: s.stats.bad + s.stats.desync, errs: w.errs, hint: w.document.getElementById('hint')?.textContent, hand: g.dogs.hand,
      dogs: g.dogs.list.map((d) => { const q = g.sim.dogs[d.i], p = d.body.pos; return { at: [p.x, p.z].map((v) => +v.toFixed(2)), act: q.act, ball: q.ball, rest: q.rest, seen: d.body.root.visible }; }),
      balls: g.kids.map((k) => [k.name, k.st, k.ball.position.toArray().map((v) => +v.toFixed(2)).join(' ')]) }; });
    // the same confirmed tick on both sides: every number
    window.same = () => { const [a, b] = [A, B].map((w) => w.game.session), t = Math.min(a.sure, b.sure), x = a.states[t % 32], y = b.states[t % 32]; let n = 0; for (let i = 0; i < x.length; i++) if (!Object.is(x[i], y[i])) n++; return { tick: t, numbers: x.length, different: n }; };
    // turn towards something, as with the mouse
    window.look = (w, x, z, side = .2) => { const g = w.game, p = g.me.p; g.yaw = Math.atan2(x - p.x, z - p.z) + side; g.pitch = -.2; }; 1`);
  log('begin', JSON.stringify(await page.eval('see()')));
  await shot('o-1-begin');
  // the host throws a little way along the ground and lets it lie, up to four times: a dog does not feel like it every time
  let got = false;
  for (let n = 0; n < 4 && !got; n++) {
    await page.eval(
      `(async () => { const g = A.game, sleep = (n) => new Promise((r) => setTimeout(r, n)); g.yaw = ${[1.2, 0.6, 1.8, 2.4][n]}; g.pitch = -.35; await sleep(500); g.press({ code: 'Act' }); await sleep(260); g.unpress({ code: 'Act' }); })()`,
    );
    for (let i = 0; i < 28 && !got; i++) {
      await wait(500);
      const v = await page.eval(
        `(() => { const s = A.game.sim, b = s.balls[0], r = (v) => +v.toFixed(1); return { got: s.dogs.some((d) => d.ball === 1 && d.held > .7), mode: b.mode, tossed: b.tossed, ball: [b.x, b.y, b.z].map(r).join(' '), dogs: s.dogs.map((d) => [d.act, d.ball, r(d.x), r(d.z), r(d.bored), r(d.wind)].join(' ')) }; })()`,
      );
      got = v.got;
      if (process.env.SEE) log('throw', n, i / 2, JSON.stringify(v));
      if (i > 3 && v.mode === 1) break;
    }
  }
  await page.eval(
    `(() => { const d = A.game.sim.dogs.find((d) => d.ball) || A.game.sim.dogs[0]; look(A, d.x, d.z); look(B, d.x, d.z); })()`,
  );
  await wait(350);
  log('carrying', got, JSON.stringify(await page.eval('see()')), JSON.stringify(await page.eval('same()')));
  await shot('o-2-carry');
  // both stand still for one picture: the same dog from close by, in both windows
  await page.eval(`(() => { for (const w of [A, B]) { const g = w.game; g.frame = () => {}; const i = A.game.sim.dogs.findIndex((d) => d.ball), b = g.dogs.list[Math.max(0, i)].body, h = b.headPoint(0, 0, .05), a = b.yaw + 1.1, c = g.R.cam;
    c.position.set(h.x + Math.sin(a) * .95, h.y + .22, h.z + Math.cos(a) * .95); c.lookAt(h.x, h.y - .05, h.z); c.updateMatrixWorld(); g.R.render(0, g.focusBall); } })()`);
  await shot('o-2-close');
  await page.eval(`delete A.game.frame; delete B.game.frame; 1`);
  await wait(500);
  // asked for with the key
  await page.eval(`A.game.press({ code: 'KeyE' }); A.game.keys.KeyE = 1; 1`);
  await page.until(`A.game.sim.balls[0].mode === 1`, 15000).catch((e) => log(String(e)));
  await page.eval(`A.game.keys.KeyE = 0; A.game.unpress({ code: 'KeyE' }); 1`);
  await wait(600);
  log('given back', JSON.stringify(await page.eval('see()')), JSON.stringify(await page.eval('same()')));
  await page.eval(`A.lob.act.mode('horse')`);
  await wait(7000);
  log('HORSE', JSON.stringify(await page.eval('see()')), JSON.stringify(await page.eval('same()')));
  await shot('o-3-horse');
  // leaving: at home the dogs are there again
  await page.eval(`B.lob.leave()`);
  await wait(1500);
  log('left', JSON.stringify(await page.eval(`({ net: !!B.game.net, errs: B.errs, dogs: B.game.dogs.list.map((d) => [d.body.root.visible, B.game.sim.dogs[d.i].act, B.game.sim.dogs[d.i].rest]) })`))); // prettier-ignore
};
