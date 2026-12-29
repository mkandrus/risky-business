// The shared world, at an online server on this computer (online.mjs --local): three windows. The third has no straight way to anybody and
// plays through the server. Then the host leaves, the others play on, and the one who left walks in again.
//   node tools/look.mjs tools/scenes/net-world.mjs --size 1500x400 --out previews/look/net-world
import { spawn } from 'node:child_process';
import net from 'node:net';
export default async ({ page, shot, log, wait }) => {
  const port = await new Promise((r) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => r(p));
    });
  });
  const srv = spawn(process.execPath, ['online.mjs', '--local'], {
    env: { ...process.env, PORT: port },
    stdio: 'ignore',
  });
  let bad = 0;
  const ok = (n, v, x = '') => (v || bad++, log((v ? 'ok    ' : 'FAIL  ') + n + ' ' + x));
  try {
    await page.goto('/css/style.css');
    await page.eval(`localStorage.setItem('risky-online', 'http://127.0.0.1:${port}');
      document.head.innerHTML = '<style>body{margin:0;background:#000;display:flex;gap:4px}iframe{border:0;width:33%;height:100vh}</style>';
      document.body.innerHTML = '<iframe id="A"></iframe><iframe id="B"></iframe><iframe id="C"></iframe>'; 1`);
    for (const w of ['A', 'B', 'C']) {
      await page.eval(
        `document.querySelector('#${w}').src = '/'; window.${w} = document.querySelector('#${w}').contentWindow; 1`,
      );
      await page.until(`!!${w}.game && ${w}.document.querySelector('#load')?.classList.contains('gone')`, 90000);
      await page.eval(`(async () => {
        const w = ${w}, m = await w.eval("import('/js/ball.js')"), b = Object.assign(m.rollBall(5, 'Chile'), { name: 'Ball ${w}', id: 'x${w}', state: 'pocket', bond: 40 });
        w.game.save.balls = [b]; w.game.save.tut = 1; w.game.tut = 0; w.game.save.who = 'p0' + (1 + 'ABC'.indexOf('${w}')); w.game.persist = () => {}; w.game.you.equip(b);
        w.errs = []; w.addEventListener('error', (e) => w.errs.push(e.message)); w.addEventListener('unhandledrejection', (e) => w.errs.push(String(e.reason?.stack || e.reason)));
        if ('${w}' === 'C') { const T = await w.eval("import('/js/net/transport.js')"); T.RtcLink.prototype.hear = async () => {}; }
        const L = await w.eval("import('/js/net/lobby.js')"); w.lob = L.lobby(); w.game.save.netKind = "free"; w.lob.name = 'Player ${w}'; await w.lob.open();
      })()`);
    }
    await shot('0-door');
    const S = (w) =>
      page.eval(
        `(({ code, way, shared, error, link, seats, phase }) => ({ code, way, shared, error, link, phase, seats: seats.map((p) => [p.name, p.far, p.here]) }))(${w}.lob.state())`,
      );
    ok('it finds the online server', (await S('A')).way === 'away', JSON.stringify(await S('A')));
    // the windows share a session: whoever comes back must not be taken for another one
    const go = async (w, call, until, ms = 40000) => {
      const t = Date.now();
      await page.eval(`sessionStorage.clear(); ${w}.lob.act.${call}; 1`);
      await page.until(until, ms).catch(async (e) => log('waited in vain: ' + e + JSON.stringify(await S(w))));
      return (Date.now() - t) / 1000 + ' s';
    };
    let t = await go('A', 'world()', 'A.lob.net?.session?.cur > 30');
    ok(
      'the first opens the world and is in it',
      (await S('A')).shared && !(await S('A')).code && (await S('A')).phase === 'play',
      t,
    );
    t = await go('B', 'world()', 'B.lob.net?.session?.ready && B.lob.net.session.cur > 30');
    ok('the second walks in', (await page.eval('A.lob.room.people.length')) === 2 && !(await S('B')).seats[0][1], t);
    t = await go('C', 'world()', 'C.lob.net?.session?.ready && C.lob.net.session.cur > 30');
    ok(
      'the third comes through the server',
      (await S('A')).seats[2]?.[1] === true && (await S('C')).seats.length === 3,
      t,
    );
    await wait(4000);
    await shot('1-world');
    const code = await page.eval('A.lob.wires.mail.code');
    ok('the next in line has the key', (await page.eval('B.lob.room.kept?.code')) === code, code);
    ok('and a way to the third', await page.eval('[...B.lob.room.spares.values()].some((l) => l.open)'));
    await page.eval('A.lob.act.leave(); 1');
    await page
      .until(
        'B.lob.room?.hosting && C.lob.room?.boss === B.lob.room.slot && C.lob.net?.session && !C.lob.net.session.paused',
        15000,
      )
      .catch((e) => log('' + e));
    const c0 = await page.eval('C.lob.net?.session?.cur');
    await wait(2500);
    ok(
      'the host leaves, the others play on',
      (await page.eval('C.lob.net?.session?.cur')) > c0 + 60 && (await page.eval('B.lob.wires.mail?.code')) === code,
      JSON.stringify(await S('C')),
    );
    t = await go('A', 'world()', 'A.lob.net?.session?.ready && B.lob.room.people.length === 3');
    ok(
      'and who left walks in again',
      (await page.eval('A.lob.room?.hosting')) === false && (await page.eval('A.lob.at')) === code,
      t,
    );
    await wait(1500);
    const s = await page.eval(
      `[A, B, C].map((w) => { const s = w.lob.net?.session; return s && { cur: s.cur, sure: s.sure, desync: s.stats.desync, bad: s.stats.bad }; })`,
    );
    ok(
      'everybody has the same game',
      s.every((q) => q && !q.desync && !q.bad && q.cur - q.sure < 20),
      JSON.stringify(s),
    );
    await shot('2-again');
    // a room of one's own, with a code
    await page.eval('A.lob.act.leave(); C.lob.act.leave(); 1');
    await wait(1200);
    t = await go('A', 'host()', '!!A.lob.state().link');
    const own = await S('A');
    ok(
      'a room of your own has five letters, for friends with the game',
      /^[A-Z]{5}$/.test(own.code) && own.link.reach === 'code' && !own.shared,
      JSON.stringify(own.link),
    );
    t = await go('C', `join('${own.code}')`, 'A.lob.room.people.length === 2 && C.lob.room?.slot === 1');
    ok('and they get in with it', (await S('C')).seats.length === 2, t);
    await page.eval('B.lob.room ? B.lob.act.leave() : 0; 1');
    t = await go('B', "join('BBBBB')", '!!B.lob.s.error');
    ok('a wrong code says so', /no room/i.test((await S('B')).error), (await S('B')).error);
    const errs = await page.eval('[A.errs, B.errs, C.errs]');
    ok('no errors', !errs.flat().length, JSON.stringify(errs).slice(0, 600));
    log(bad ? bad + ' WRONG' : 'WORLD OK');
  } finally {
    srv.kill();
  }
};
