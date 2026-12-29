// What a friend's hard throw looks like from the slower side: two real windows, 200 ms apart. One throws at the mural, the other
// watches from the side. Makes one picture with the frames the watcher really saw, in order. White ring: where the ball is drawn.
// Red cross: where the simulation thinks it is at this very moment. Numbers: ms since the thrower let go, ticks drawn behind.
// Both windows run on a clock turned by hand, 60 pictures a second, however slow this computer is. The connection is real WebRTC with
// 100 ms added each way.
//   node tools/look.mjs tools/scenes/net-throw.mjs --size 1600x1000 --out previews/look/net-throw
// With SWAP=1 the thrower changes places with the ball in the air: the pictures are those around the jump, as the other side sees it.
const SWAP = !!process.env.SWAP;
export default async ({ page, shot, log, wait }) => {
  await page.goto('/css/style.css');
  await page.eval(`document.head.innerHTML = '<style>body{margin:0;background:#000;display:flex;gap:4px;height:100vh}iframe{border:0;width:30%;height:40vh}#b{width:69%;height:80vh}canvas{position:fixed;inset:0;width:100vw;height:100vh;display:none}</style>';
    document.body.innerHTML = '<iframe id="a" src="/"></iframe><iframe id="b"></iframe><canvas id="s" width="1600" height="1000"></canvas>';
    window.A = document.querySelector('#a').contentWindow; window.B = document.querySelector('#b').contentWindow; 1`);
  const up = (w) =>
    page.until(`!!${w}.game && ${w}.document.querySelector('#load')?.classList.contains('gone')`, 90000);
  await up('A');
  await page.eval(`document.querySelector('#b').src = '/'; 1`);
  await up('B');
  await page.eval(`(async () => {
    for (const [w, name, n] of [[A, 'Ada', 3], [B, 'Bruno', 12]]) {
      const m = await w.eval("import('/js/ball.js')"), b = Object.assign(m.rollBall(n, 'Chile'), { name: 'Pickle', id: 'x' + n, state: 'pocket', bond: 40 });
      w.game.save.balls = [b]; w.game.save.tut = 1; w.game.tut = 0; w.game.persist = () => {}; w.game.you.equip(b); w.game.save.netName = name;
      w.errs = [];
      w.addEventListener('error', (e) => w.errs.push(e.message)); w.addEventListener('unhandledrejection', (e) => w.errs.push(String(e.reason?.stack || e.reason)));
      w.tune = (await w.eval("import('/js/tuning.js')")).T;
      const C = await w.eval("import('/js/net/cast.js')");
      C.use([{ id: 'p1', stats: {}, sig: 'swap', look: { body: { height: 1.74 } } }]);
      const L = await w.eval("import('/js/net/lobby.js')"); Object.assign(w.tune.badnet, { ping: 200, jitter: 20 }); w.lob = L.lobby(); w.game.save.netKind = "free"; w.lob.name = name; await w.lob.open();
    }
  })()`);
  await page.eval(`A.lob.act.host()`);
  await page.until('!!A.lob.s.code');
  await page.eval(`B.lob.act.join(A.lob.s.code)`);
  await page.until('A.lob.room.people.length === 2 && B.lob.room.slot === 1');
  await page.eval(`B.lob.act.ready()`);
  await wait(1500);
  await page.eval(`A.lob.act.mode('free'); A.lob.act.start()`);
  await page.until('B.lob.net?.session && A.lob.net?.session?.cur > 120', 60000);
  await page.eval(`(async () => {
    const V = B.game.R.cam.position.constructor;
    window.goTo = (w, x, z) => new Promise((ok) => { const g = w.game, t0 = Date.now(), t = setInterval(() => { const p = g.me.p, d = Math.hypot(x - p.x, z - p.z); if (d < 0.4 || Date.now() - t0 > 7000) { g.keys.KeyW = 0; clearInterval(t); ok(); } else { g.yaw = Math.atan2(x - p.x, z - p.z); g.keys.KeyW = 1; } }, 16); });
    await Promise.all([goTo(A, -2.5, 0.5), goTo(B, 2.6, 2.4)]);
    const p = B.game.me.p; B.game.yaw = Math.atan2(-2 - p.x, -3 - p.z); B.game.pitch = 0.05;
    window.frames = []; window.let_ = 0;
    A.game.R.render = () => {}; // nobody looks at this one
    const R = B.game.R, draw = R.render;
    R.render = function (...a) {
      if (!window.on) return;
      const r = draw.apply(this, a);
      if (window.on && frames.length < 150) {
        const cv = R.r.domElement, c = document.createElement('canvas'), k = 900 / cv.width;
        c.width = 900; c.height = Math.round(cv.height * k);
        const x = c.getContext('2d'); x.drawImage(cv, 0, 0, c.width, c.height);
        const s = B.lob.net.session, b = s.sim.balls[0], v = s.view(0), m = B.game.kids[0].mesh;
        const on = (q) => { const u = new V(q.x, q.y, q.z).project(R.cam); return [(u.x + 1) / 2 * c.width, (1 - u.y) / 2 * c.height]; };
        frames.push({ c, ms: let_ ? Math.round(clock - let_) : -1, body: B.game.kids[0].a.pos.toArray().map((n) => +n.toFixed(2)), mode: v.mode, real: b.mode, lag: s.lag[0], drawn: on(m.position), truth: on(b), at: v.at, pos: [m.position.x, m.position.y, m.position.z].map((n) => +n.toFixed(2)) });
      }
      return r;
    };
  })()`);
  await page.eval(`(() => {
    // from here on time only passes when we say so
    window.clock = Math.max(A.performance.now(), B.performance.now());
    window.late = [];
    for (const w of [A, B]) {
      const off = w.performance.now() - clock, real = w.setTimeout.bind(w);
      w.q = [];
      w.performance.now = () => clock + off;
      w.requestAnimationFrame = (f) => w.q.push(f);
      w.setTimeout = (f, ms = 0, ...a) => (ms <= 400 ? late.push({ at: clock + ms, f: () => f(...a) }) : real(f, ms, ...a));
    }
    const sleep = (n) => new Promise((r) => setTimeout(r, n));
    window.turn = async () => {
      clock += 1000 / 60;
      const due = late.filter((t) => t.at <= clock).sort((x, y) => x.at - y.at);
      late = late.filter((t) => t.at > clock);
      for (const t of due) t.f();
      for (const w of [A, B]) for (const f of w.q.splice(0)) f(w.performance.now());
      await sleep(25); // time for the packets to cross
    };
    const g = A.game;
    g.aimPoint = () => ({ p: { x: 0.5, y: 2.6, z: -7 }, s: null, l: 8 });
    g.yaw = Math.PI - 0.35;
  })()`);
  await wait(1000); // the last pictures on the old clock
  for (let i = 0; i < 12; i++) await page.eval(`(async () => { for (let i = 0; i < 40; i++) await turn(); })()`);
  if (SWAP)
    // a full meter, on both sides at the same moment, then the button
    await page.eval(`(async () => {
      const { pAt, PI_ } = await A.eval("import('/js/net/snap.js')");
      window.SIG = (await A.eval("import('/js/sim/input.js')")).BTN.SIG;
      for (const w of [A, B]) {
        const s = w.lob.net.session;
        s.sim.players[0].meter = 1;
        for (const o of s.states) o[pAt(0) + PI_.meter] = 1;
      }
      for (let i = 0; i < 60; i++) await turn();
      A.game.pulse |= SIG;
      for (let i = 0; i < 30; i++) await turn();
    })()`);
  await page.eval(`(async () => {
    const g = A.game;
    g.press({ code: 'Act' });
    for (let i = 0; i < 200 && g.pw < 0.9; i++) await turn();
    g.unpress({ code: 'Act' }); window.let_ = clock; window.on = 1;
  })()`);
  for (let i = 0; i < 6; i++) {
    if (SWAP && i === 2) await page.eval('A.game.pulse |= SIG; 1');
    await page.eval(`(async () => { for (let i = 0; i < 12; i++) await turn(); })()`);
  }
  const info = await page.eval(`(() => {
    const cv = document.querySelector('#s'), x = cv.getContext('2d');
    // from just before the ball leaves the hand
    const hop = frames.findIndex((f, i) => i && Math.hypot(...f.body.map((v, k) => v - frames[i - 1].body[k])) > 1);
    const first = Math.max(0, ${SWAP} ? hop - 6 : frames.findIndex((f) => f.mode > 1) - 8), l = frames.slice(first).filter((f, i) => ${SWAP} || i % 2 === 0).slice(0, 16);
    x.fillStyle = '#000'; x.fillRect(0, 0, cv.width, cv.height);
    const W = cv.width / 4, H = cv.height / 4;
    l.forEach((f, i) => {
      const X = (i % 4) * W, Y = Math.floor(i / 4) * H, k = 1.45 * Math.max(W / f.c.width, H / f.c.height), sw = W / k, sh = H / k, sx = 0, sy = (f.c.height - sh) / 2;
      x.save(); x.beginPath(); x.rect(X + 1, Y + 1, W - 2, H - 2); x.clip();
      x.drawImage(f.c, sx, sy, sw, sh, X, Y, W, H);
      const at = (p) => [X + (p[0] - sx) * k, Y + (p[1] - sy) * k];
      x.lineWidth = 2;
      if (f.mode > 1) { x.strokeStyle = '#fff'; x.beginPath(); x.arc(...at(f.drawn), 12, 0, 7); x.stroke(); }
      if (f.real > 1) { const [a, b] = at(f.truth); x.strokeStyle = '#f22'; x.beginPath(); x.moveTo(a - 7, b); x.lineTo(a + 7, b); x.moveTo(a, b - 7); x.lineTo(a, b + 7); x.stroke(); }
      x.fillStyle = '#000b'; x.fillRect(X, Y, 190, 22); x.fillStyle = '#fff'; x.font = '15px sans-serif'; x.fillText(f.ms + ' ms, ' + f.lag.toFixed(1) + ' ticks behind', X + 6, Y + 16);
      x.restore();
    });
    cv.style.display = 'block';
    return { delay: B.lob.net.session.delay, ping: B.lob.net.session.quality(0), all: frames.length, hop, desync: [A, B].map((w) => w.lob.net.session.stats.desync), errs: [A, B].map((w) => w.errs),  frames: frames.slice(first, first + 45).map((f) => [f.ms, f.mode, f.real, +f.lag.toFixed(1), +f.at.toFixed(1), ...f.pos, 'body', ...f.body]) };
  })()`);
  log(JSON.stringify(info));
  await wait(200);
  await shot('strip');
};
