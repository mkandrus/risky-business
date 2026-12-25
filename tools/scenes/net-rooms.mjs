// The link to a room, and playing through the server when nothing direct works: the second window cannot make a WebRTC connection at all.
//   node tools/look.mjs tools/scenes/net-rooms.mjs --size 1280x400 --out previews/look/net-rooms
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
      const L = await w.eval("import('/js/net/lobby.js')"); w.lob = L.lobby(); w.lob.name = name; await w.lob.open();
    }
  })()`);
  const ok = (n, v, x = '') => log((v ? 'ok    ' : 'FAIL  ') + n + ' ' + x);
  await page.eval(`A.lob.act.host()`);
  await page.until('!!A.lob.state().link');
  const { code, link } = await page.eval('(({ code, link }) => ({ code, link }))(A.lob.state())');
  ok(
    'a code and a link',
    /^[A-Z]{4}$/.test(code) && link.url.endsWith('/?room=' + code) && link.reach === 'here',
    JSON.stringify(link),
  );
  // sharing turned on, as share.mjs would write it. Only pretended: nothing is opened
  const away = await page.eval(
    `(async () => { const f = A.fetch; A.fetch = (u, ...a) => u === '/invite' ? Promise.resolve(new A.Response('{"url":"https://friends.example","key":"abc_DEF-1"}')) : f(u, ...a); const l = await A.lob.linkTo('CATS'); A.fetch = f; return l; })()`,
  );
  ok(
    'with sharing on it leads here, with the key',
    away.url === 'https://friends.example/?room=CATS&key=abc_DEF-1' && away.reach === 'away',
  );
  // the second opens the link, key and all. Its WebRTC gets no answer
  await page.eval(`B.old = 1; document.querySelector('#b').src = '/?room=XXXX&key=abc'; 1`);
  await page.until('!B.old'); // the page before it looks just as ready
  await up('B');
  await wait(500);
  ok(
    'the key does not stay in the address',
    (await page.eval('B.location.search')) === '?room=XXXX',
    await page.eval('B.location.search'),
  );
  await page.eval(`(async () => {
    const m = await B.eval("import('/js/ball.js')"), b = Object.assign(m.rollBall(12, 'Chile'), { name: 'Kevin', id: 'x12', state: 'pocket', bond: 40 });
    B.game.save.balls = [b]; B.game.save.tut = 1; B.game.tut = 0; B.game.persist = () => {}; B.game.you.equip(b); B.errs = [];
    B.addEventListener('error', (e) => B.errs.push(e.message)); B.addEventListener('unhandledrejection', (e) => B.errs.push(String(e.reason?.stack || e.reason)));
    const T = await B.eval("import('/js/net/transport.js')"); T.RtcLink.prototype.hear = async () => {};
    const L = await B.eval("import('/js/net/lobby.js')"); B.lob = L.lobby(); B.lob.name = 'Bruno'; await B.lob.open();
  })()`);
  // two people at the first computer
  await page.eval(`A.lob.act.add(); A.lob.act.person(1, { name: 'Mia' }); 1`);
  const here = await page.eval('A.lob.state().here');
  ok(
    'somebody else sits down here',
    here.length === 2 && here[1].name === 'Mia' && here[1].pick !== here[0].pick && here[1].ballName === 'Pickle',
    JSON.stringify(here),
  );
  const t0 = Date.now();
  await page.eval(`B.lob.act.join(${JSON.stringify(code)}); 1`);
  await page.until('A.lob.room.people.length === 2 && B.lob.room?.slot === 1', 40000);
  ok(
    'they get in through the server',
    await page.eval('!!A.lob.relay && B.lob.far === true'),
    Math.round((Date.now() - t0) / 100) / 10 + ' s',
  );
  await shot('1-table');
  await page.eval(`B.lob.act.lock(true); A.lob.act.mode('catch'); A.lob.act.start()`);
  await page.until('A.lob.net?.session?.cur > 60 && B.lob.net?.session?.ready', 60000);
  await page.eval(
    `(() => { window.moved = [B.lob.net.session.sim.players[1].x, B.lob.net.session.sim.players[1].z]; B.game.keys.KeyW = 1; })()`,
  );
  await wait(3000);
  await page.eval('B.game.keys.KeyW = 0; 1');
  await wait(1000);
  const s = await page.eval(
    `[A, B].map((w) => { const s = w.lob.net.session, p = s.sim.players[1]; return { cur: s.cur, sure: s.sure, x: p.x, z: p.z, desync: s.stats.desync, bad: s.stats.bad, ping: s.quality(w === A ? 1 : 0).ping, errs: w.errs }; })`,
  );
  const was = await page.eval('moved');
  ok(
    'and play',
    s.every((q) => q.cur > 200 && q.cur - q.sure < 20 && !q.desync && !q.bad && !q.errs.length) &&
      Math.hypot(s[0].x - was[0], s[0].z - was[1]) > 2,
    JSON.stringify(s),
  );
  // your own ball in the sea: the picture must go on. Only for a moment, or the two computers would differ
  ok(
    'your ball in the sea does not stop the picture',
    await page.eval(
      `(() => { const g = A.game, b = g.me.b, m = b.mode; b.mode = 4; try { g.feedback(0.016); return true; } catch (e) { return false; } finally { b.mode = m; } })()`,
    ),
  );
  // the server connection breaks: they come back to the same seat
  await page.eval(
    `window.kept = B.lob.net.session; [...A.lob.relay.links.values()]; B.lob.room.up.relay ? B.lob.room.up.relay.ws.close() : 0; 1`,
  );
  await wait(1000);
  await page
    .until(
      'A.lob.room.people.length === 2 && A.lob.room.people.every((p) => p.here !== false) && B.lob.net?.session?.ready && B.lob.net.session.cur - B.lob.net.session.sure < 20',
      30000,
    )
    .catch((e) => log('not back ' + e));
  const c0 = await page.eval('B.lob.net.session.cur');
  await wait(1500);
  ok(
    'who falls out comes back',
    await page.eval(
      `B.lob.room.slot === 1 && B.lob.net.session.cur > ${c0} + 30 && B.lob.net.session.stats.desync === 0`,
    ),
  );
  await shot('2-play');
  // letters: Ada, Bruno, then Mia with her own character. Everybody calls what they will not hit
  await page.eval(`(() => {
    window.said = [];
    B.lob.net.session.on((e, sure) => sure && e.type === 'rule' && said.push([e.what, e.slot, e.person ?? '', e.phase || e.why || '']));
    A.lob.act.mode('horse');
    window.fling = setInterval(async () => {
      for (const w of [A, B]) {
        const s = w.lob.net?.session, r = s?.rules.s, g = w.game, p = g.me?.p;
        if (!p || r.turn !== s.slot || r.phase !== 'set' || r.wait || r.person || s.cur < r.since + 30 || g.me.b.mode !== 1 || w.busy) continue;
        if (!r.call) { s.ask({ type: 'call', call: { hits: ['ascensor'] } }); continue; }
        w.busy = true;
        g.aimPoint = () => ({ p: { x: p.x + 1.5, y: p.y, z: p.z + 2 }, s: null, l: 4 });
        g.press({ code: 'Act' });
        await new Promise((k) => setTimeout(k, 500));
        g.unpress({ code: 'Act' });
        setTimeout(() => (w.busy = false), 1500);
      }
    }, 300);
  })()`);
  await page
    .until(`(({ s }) => s.turn === 0 && s.person === 1)(B.lob.net.session.rules)`, 120000)
    .catch((e) => log('not her turn ' + e));
  await wait(900);
  await page.eval('clearInterval(fling)');
  await shot('3-mia');
  const m = await page.eval(
    `[A, B].map((w) => { const n = w.lob.net, s = n.session, k = n.kids[0], p = s.sim.players[0]; return { name: k.name, pick: k.pick, sig: p.sig, ball: k.data.name, seat: w.lob.state().seats[0].name, desync: s.stats.desync, score: w.document.querySelector('#score').innerText.replace(/\\s+/g, ' ') }; })`,
  );
  ok(
    'and it becomes her turn, on both screens',
    m.every((q) => q.name === 'Mia' && q.pick === here[1].pick && q.seat === 'Mia' && !q.desync && /Mia/.test(q.score)),
    JSON.stringify(m),
  );
  log('said ' + JSON.stringify(await page.eval('said')));
  const errs = await page.eval('[A.errs, B.errs]');
  ok('no errors', !errs.flat().length, JSON.stringify(errs).slice(0, 600));
};
