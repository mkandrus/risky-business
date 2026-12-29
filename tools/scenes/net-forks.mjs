// Friends who ended up in different worlds find each other in the list of open servers: the first is at the online server, the second could not
// reach it and opened a world at the public relays. The first looks at the list and goes over. Needs the internet.
//   NET=0 node tools/look.mjs tools/scenes/net-forks.mjs --size 1300x500 --out previews/look/net-forks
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
    }),
    ok = (n, v, x = '') => log((v ? 'ok    ' : 'FAIL  ') + n + ' ' + x);
  try {
    await page.goto('/css/style.css');
    await page.eval(`localStorage.setItem('risky-online', 'http://127.0.0.1:${port}'); document.head.innerHTML = '<style>body{margin:0;display:flex}iframe{border:0;width:50%;height:100vh}</style>';
      document.body.innerHTML = '<iframe id="A"></iframe><iframe id="B"></iframe>'; 1`);
    for (const w of ['A', 'B']) {
      await page.eval(
        `document.querySelector('#${w}').src = '/'; window.${w} = document.querySelector('#${w}').contentWindow; 1`,
      );
      await page.until(`!!${w}.game && ${w}.document.querySelector('#load')?.classList.contains('gone')`, 90000);
      await page.eval(`(async () => { const w = ${w}, real = w.fetch; w.game.save.who = 'p01'; w.game.persist = () => {};
        if ('${w}' === 'B') w.fetch = (u, ...a) => (/:${port}|github/.test(u) ? Promise.reject(new Error('off')) : real.call(w, u, ...a));
        const L = await w.eval("import('/js/net/lobby.js')"); w.lob = L.lobby(); w.game.save.netKind = "free"; w.lob.name = 'Test ${w}'; await w.lob.open(); w.lob.act.world(); })()`);
      await page.until(`${w}.lob.net?.session?.cur > 20`, 40000);
    }
    const see = (w) => page.eval(`${w}.lob.s.worlds?.map((q) => [q.name, q.way, q.n, q.place, q.same, q.here])`);
    ok(
      'they are apart',
      await page.eval('A.lob.room.hosting && B.lob.room.hosting'),
      await page.eval("A.lob.s.way + ' ' + B.lob.s.way"),
    );
    await page.eval(`A.lob.open(); 1`);
    await page.until(`!!A.document.querySelector('.lobby [data-k=list]')`, 5000);
    const t = Date.now();
    await page.eval(`A.document.querySelector('.lobby [data-k=list]').click(); 1`);
    await page.until('A.lob.s.worlds?.length === 2', 25000).catch((e) => log('' + e));
    const l = await see('A');
    ok(
      'the list shows both worlds',
      l?.length === 2 && l[0][5] && l[1][0] === 'Test B' && l[1][4],
      (Date.now() - t) / 1000 + ' s ' + JSON.stringify(l),
    );
    await wait(300);
    await shot('1-list');
    await page.eval(
      `sessionStorage.clear(); [...A.document.querySelectorAll('.lobby [data-k^=in]')].find((b) => b.textContent === 'Join').click(); 1`,
    );
    await page
      .until('A.lob.room?.slot === 1 && A.lob.net?.session?.ready && B.lob.room.people.length === 2', 40000)
      .catch((e) => log('' + e));
    ok(
      'one press and they are together',
      await page.eval('B.lob.room.people.length === 2 && A.lob.at === B.lob.at && !A.lob.net.session.stats.desync'),
      await page.eval('A.lob.s.error'),
    );
    await shot('2-together');
    await page.eval('A.lob.act.leave(); 1');
    await page.until("A.lob.s.way === 'away'", 8000).catch((e) => log('' + e));
    ok('afterwards the usual server again', (await page.eval('A.lob.s.way')) === 'away');
  } finally {
    srv.kill();
  }
};
