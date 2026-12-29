// A match for letters in two windows: does it start, and does whoever copies get the move and the trick of the shot, for one turn?
//   node tools/look.mjs tools/scenes/net-lend.mjs --size 1280x400 --out previews/look/net-lend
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
  const ok = (n, v, x = '') => log((v ? 'ok    ' : 'FAIL  ') + n + ' ' + x);
  await page.eval(`A.lob.act.host()`);
  await page.until('!!A.lob.s.code');
  const code = await page.eval('A.lob.s.code');
  // the second one plays somebody they made themselves
  await page.eval(
    `B.game.save.me = { name: 'Zoe', sig: 'zip', skin: '#965338', topA: '#2f55d4', stats: { arm: 9, aim: 3, hands: 5, speed: 9, jump: 4, spin: 6 } }; B.lob.act.join(${JSON.stringify(code)}); 1`,
  );
  await page.until('A.lob.room.people.length === 2 && B.lob.room?.slot === 1');
  await page.eval(`A.lob.act.pick(A.folk[1]); B.lob.act.pick('me'); B.lob.act.lock(true); 1`);
  await page.until(`A.lob.room.seats[1].pick.startsWith('me:')`);
  await page.eval(`A.lob.act.mode('horse'); 1`);
  // how the start goes, second by second: this once took more than a minute and nobody knew why
  await page.eval(`(() => {
    window.steps = []; let was = ''; const t0 = performance.now();
    window.watch = setInterval(() => {
      const w = [A, B].map((w) => { const R = w.lob.room, s = w.lob.net?.session; return [R?.phase, w.lob.s.busy, s ? (s.ready ? 'ready' : 'session') : '', s?.rules.s.mode || '', s?.rules.s.turn ?? ''].join('/'); }).join('   ') + '   inside ' + A.lob.room?.people.map((p) => +!!p.inside).join('');
      if (w !== was) steps.push(Math.round(performance.now() - t0) + ' ms  ' + (was = w));
    }, 50);
    A.lob.act.start();
  })()`);
  const begun = await page
    .until(
      'A.lob.net?.session?.rules.s.turn >= 0 && B.lob.net?.session?.ready && B.lob.net.session.rules.s.turn >= 0',
      90000,
    )
    .then(
      () => true,
      () => false,
    );
  for (const l of await page.eval('steps')) log('  ' + l);
  ok(
    'a match for letters begins',
    begun,
    JSON.stringify(await page.eval('[A.lob.s.error, B.lob.s.error, A.errs, B.errs]')),
  );
  if (!begun) return;
  await page.eval(`(() => {
    clearInterval(watch);
    window.said = [];
    for (const [w, n] of [[A, 'A'], [B, 'B']])
      w.lob.net.session.on((e, sure) => sure && e.type === 'rule' && said.push([n, e.tick, e.slot, e.what, e.phase || e.why || '', e.loan || '']));
  })()`);
  const people = await page.eval(
    `[A, B].map((w) => { const p = w.lob.net.session.sim.players[1]; return [p.sArm, p.sSpeed, p.sig, w.lob.net.kids[1].pick.length]; })`,
  );
  ok(
    'the made person has the same numbers in both windows',
    people[0].join() === people[1].join() && people[0][0] === 9,
    JSON.stringify(people),
  );
  // whoever begins sets a shot: the ground, and it may stay lying there. With a trick ball
  await page.until('A.lob.net.session.rules.s.turn === 0 && A.lob.net.session.rules.s.phase === "set"', 60000);
  await page.eval(
    `A.lob.net.session.ask({ type: 'give', spec: { ...A.game.you.spec(), kind: 3, lvl: 0.5 } }); A.lob.net.session.ask({ type: 'call', call: { hits: ['ground'], sac: true } }); 1`,
  );
  await wait(500);
  const mine = await page.eval('JSON.stringify([B.game.me.p.sArm, B.game.me.p.sig, B.game.me.b.kind])');
  await page.eval(`(async () => {
    const g = A.game, sleep = (n) => new Promise((r) => setTimeout(r, n)), p = g.me.p;
    g.aimPoint = () => ({ p: { x: p.x + 1.5, y: p.y, z: p.z + 2 }, s: null, l: 4 });
    g.press({ code: 'Act' });
    for (let i = 0; i < 200 && g.pw < 0.3; i++) await sleep(8);
    g.unpress({ code: 'Act' });
  })()`);
  await page
    .until(`said.some((e) => e[0] === 'B' && e[3] === 'turn' && e[4] === 'copy')`, 30000)
    .catch((e) => log('no turn ' + e));
  await wait(900);
  await shot('1-copy');
  const now = await page.eval('[B.game.me.p.sArm, B.game.me.p.sig, B.game.me.b.kind]');
  ok(
    'the second has the trick of the shot, and their own arm and move',
    now[0] === 9 && now[2] === 3,
    `${mine} -> ${JSON.stringify(now)}`,
  );
  await page.eval(`A.lob.room.deal('horse')`);
  await wait(1500);
  const after = await page.eval('JSON.stringify([B.game.me.p.sArm, B.game.me.p.sig, B.game.me.b.kind])');
  ok('and gives it back', after === mine, after);
  log('said ' + JSON.stringify(await page.eval(`said.filter((e) => e[0] === 'B')`)));
  const end = await page.eval('[A.errs, B.errs, A.lob.net.session.stats.desync, B.lob.net.session.stats.desync]');
  ok('no errors, nothing different', !end[0].length && !end[1].length && !end[2] && !end[3], JSON.stringify(end));
};
