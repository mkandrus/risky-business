// Two games in one browser, connected by WebRTC through a room code: one opens a table, the other joins, they play a throw and a catch,
// then letters. Pictures show both, side by side.   node tools/look.mjs tools/scenes/net.mjs --size 1280x400 --out previews/look/net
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
    for (const [w, name, ball, n] of [[A, 'Ada', 'Pickle', 3], [B, 'Bruno', '<b>Kevin</b>', 12]]) {
      const m = await w.eval("import('/js/ball.js')"), b = Object.assign(m.rollBall(n, 'Chile'), { name: ball, id: 'x' + n, state: 'pocket', bond: 40 });
      w.game.save.balls = [b]; w.game.save.tut = 1; w.game.tut = 0; w.game.persist = () => {}; w.game.you.equip(b);
      w.game.save.netName = name; w.errs = [];
      w.addEventListener('error', (e) => w.errs.push(e.message)); w.addEventListener('unhandledrejection', (e) => w.errs.push(String(e.reason?.stack || e.reason)));
      // two made-up characters, until the real ones are there
      const C = await w.eval("import('/js/net/cast.js')");
      if (!C.all().length) C.use(['p1', 'p2'].map((id, i) => ({ id, stats: { arm: 5 + i, aim: 7 - i, hands: 6, speed: 6, jump: 6, spin: 6 }, sig: 'swap', look: { body: { height: 1.7 + i / 10 } } })));
      w.folk = C.all().map((c) => c.id);
      const L = await w.eval("import('/js/net/lobby.js')"); w.lob = L.lobby(); w.game.save.netKind = "free"; w.lob.name = name; await w.lob.open();
    }
  })()`);
  await page.eval(`A.lob.act.host()`);
  await page.until('!!A.lob.s.code');
  const code = await page.eval('A.lob.s.code');
  log('code ' + code);
  await page.eval(`B.lob.act.join(${JSON.stringify(code)})`);
  await page.until('A.lob.room.people.length === 2 && B.lob.room.slot === 1');
  await page.eval(`B.lob.act.ready()`);
  await wait(2500);
  await shot('2-table');
  await page.eval(`A.lob.act.mode('catch'); A.lob.act.start()`);
  await page
    .until('A.lob.net?.session?.players !== 0 && B.lob.net?.session && A.lob.net.session.cur > 60', 60000)
    .catch((e) => log(String(e)));
  await wait(1500);
  const stat = async (t) =>
    log(
      t +
        ' ' +
        JSON.stringify(
          await page.eval(
            `[A, B].map((w) => { const s = w.lob.net?.session; return s ? { slot: s.slot, cur: s.cur, sure: s.sure, delay: s.delay, q: s.quality(1), rolls: s.stats.rolls, bad: s.stats.bad, last: s.lastBad, desync: s.stats.desync, reports: s.reports, checks: s.checks.slice(-2).map((c) => [c.tick, c.hash]), balls: s.sim.balls.slice(0, 2).map((b) => [b.mode, b.own]), rule: w.lob.net.rule, kids: w.game.kids.map((k) => k.name + ' ' + k.st), errs: w.errs, fps: Math.round(w.game.R.fps) } : { err: w.lob.s.error, errs: w.errs } })`,
          ),
        ),
    );
  await stat('started');
  // stand facing each other, and Ada throws the only ball to Bruno
  await page.eval(`(() => {
    window.seen = [];
    window.lost = { A: 0, B: 0, far: 0, frames: 0, context: [], blank: [] };
    for (const [w, n] of [[A, 'A'], [B, 'B']]) {
      const cv = w.game.R.r.domElement, gl = w.game.R.r.getContext(), px = new Uint8Array(4 * 16);
      for (const k of ['webglcontextlost', 'webglcontextrestored']) cv.addEventListener(k, () => lost.context.push([n, k, Math.round(performance.now())]));
      const look = () => {
        const g = w.game;
        if (g.net) {
          const c = g.R.cam.position, p = g.me.p, d = Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z);
          lost.frames++;
          // runs right after the game has drawn: is there a picture?
          if (lost.frames % 5 === 0) {
            gl.readPixels(gl.drawingBufferWidth >> 1, gl.drawingBufferHeight >> 1, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, px);
            if (px.every((v, i) => v === px[i % 4]) && px[0] + px[1] + px[2] < 90) lost.blank.push([n, w.game.net.session.cur, [...px.slice(0, 4)].join(), gl.isContextLost()]);
          }
          lost.far = Math.max(lost.far, +d.toFixed(1));
          if (!(d < 14) || c.y < p.y - 0.3) lost[n]++;
        }
        w.requestAnimationFrame(look);
      };
      look();
    }
    for (const [w, n] of [[A, 'A'], [B, 'B']]) w.lob.net.session.on((e, sure) => ['throw', 'steal', 'catch', 'rule', 'undo'].includes(e.type) && seen.push([n, e.type + (e.what ? ':' + e.what : ''), e.slot, e.tick, sure ? 'sure' : 'guess', w.lob.net.session.cur]));
    // drive people by pressing their real keys: walk to a spot, then look at the other one
    window.aimAt = (w, o) => { const g = w.game, p = g.me.p, q = o.game.me.p; g.yaw = Math.atan2(q.x - p.x, q.z - p.z); };
    window.goTo = (w, x, z) => new Promise((ok) => { const g = w.game, t = setInterval(() => { const p = g.me.p, d = Math.hypot(x - p.x, z - p.z); if (d < 0.35) { g.keys.KeyW = 0; clearInterval(t); ok(); } else { g.yaw = Math.atan2(x - p.x, z - p.z); g.keys.KeyW = 1; } }, 16); });
  })()`);
  await page.eval(
    `Promise.race([Promise.all([goTo(A, -2.6, 0.5), goTo(B, 2.2, 0.5)]), new Promise((r) => setTimeout(r, 6000))])`,
  );
  await page.eval(`aimAt(A, B); aimAt(B, A); A.game.pitch = 0.16; B.game.pitch = 0.1; 1`);
  await wait(500);
  await shot('3-facing');
  const toss = (from, to) =>
    page.eval(`(async () => {
      const g = ${from}.game, h = ${to}.game, s = ${to}.lob.net.session, sleep = (n) => new Promise((r) => setTimeout(r, n));
      aimAt(${from}, ${to});
      const T = await ${from}.eval("import('/js/sim/throw.js')");
      // aim at their chest: put the exact point under the reticle, the way the game itself does
      const q = h.me.p; g.aimPoint = () => ({ p: { x: q.x, y: q.y + 1.2, z: q.z }, s: null, l: 4 }); 
      g.press({ code: 'Act' });
      for (let i = 0; i < 200 && g.pw < 0.3; i++) await sleep(8);
      window.half = 1; g.unpress({ code: 'Act' });
      // the other one presses the catch button when they see it coming, a few times, like a person in a hurry
      const mine = ${from}.lob.net.room.slot, his = ${to}.lob.net.room.slot, t = ${to}.lob.net.session.sim;
      let near = 9, last = 0;
      const said = [], t0 = performance.now();
      while (performance.now() - t0 < 6000 && t.balls[his].mode !== 1) {
        await sleep(4);
        const b = t.balls[mine];
        if (b.mode < 2) { if (near < 9) break; continue; }
        const d = T.catchDist(h.me.p, b);
        near = Math.min(near, d);
        if (d < 1.7 && performance.now() - last > 130) {
          last = performance.now();
          h.press({ code: 'Act' }); h.unpress({ code: 'Act' });
          said.push([+d.toFixed(2), h.pulse, h.net.mate(), h.me.p.share, ${to}.lob.net.session.cur]);
        }
      }
      near = +near.toFixed(2) + (t.balls[his].mode === 1 ? ' CAUGHT ' : ' missed ') + JSON.stringify(said);
      await sleep(400); delete g.aimPoint;
      return near;
    })()`);
  const flight = toss('A', 'B');
  await page.until('A.lob.net.session.sim.balls[0].mode === 2', 4000).catch(() => {});
  await shot('4-in-the-air');
  log('closest ' + (await flight));
  await shot('5-caught');
  await stat('after the throw');
  const back = toss('B', 'A');
  await page.until('B.game.me.st === "fly"', 4000).catch(() => {});
  await shot('6-return-in-the-air');
  log('back, closest ' + (await back));
  await shot('7-back');
  await stat('after the return');
  log('events ' + JSON.stringify(await page.eval('seen')));
  log('camera ' + JSON.stringify(await page.eval('lost')));
  // somebody takes another character in the middle of the game
  await page.eval(`B.lob.act.pick(B.folk[1])`);
  await wait(1500);
  log(
    'characters ' +
      JSON.stringify(
        await page.eval(
          `[A, B].map((w) => ({ seats: w.lob.state().seats.map((s) => s.pick), bodies: w.game.kids.map((k) => k.pick), sim: w.game.sim.players.slice(0, 2).map((p) => [p.sArm, p.tall, p.sig]), errs: w.errs }))`,
        ),
      ),
  );
  // R: the move while a ball flies with one, the ball back when it lies about. It used to call the ball back in the middle of a move
  log(
    'R in flight, lying about, in the hand: ' +
      (await page.eval(`(async () => {
        const { BTN } = await B.eval("import('/js/sim/input.js')"), press = (b) => {
          const o = { game: { me: { b }, pulse: 0 }, rule: {}, room: { slot: 1 } };
          B.lob.net.constructor.prototype.press.call(o, 'KeyR');
          return Object.keys(BTN).find((k) => BTN[k] === o.game.pulse);
        };
        return [press({ mode: 2, tt: 3, sig: 0, sigR: 2 }), press({ mode: 3, tt: 3, sig: 0, sigR: 0 }), press({ mode: 1, tt: 0, sig: 0, sigR: 0 })].join(', ');
      })()`)),
  );
  await page.eval(`A.lob.act.mode('horse')`);
  await wait(1500);
  await shot('8-letters');
  await page.eval(`B.lob.open()`);
  await wait(2000);
  await shot('9-menu');
  await stat('letters');
  await page.eval(`A.lob.leave()`);
  await wait(2500);
  await shot('10-host-left');
  await stat('host left');
};
