// Does a friend in a room have their own body, way of moving and throwing hand? Two games in one browser (as in net.mjs).
// The friend is p11, who throws with the left, and becomes p09 in the middle of it.
//   node tools/look.mjs tools/scenes/motion-net.mjs --size 1600x600 --out previews/motion/net
export default async ({ page, shot, log, wait }) => {
  let bad = 0;
  const ok = (what, good, more = '') => (good || bad++, log(`${good ? 'ok   ' : 'WRONG'} ${what} ${more}`));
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
    for (const [w, name, who, n] of [[A, 'Ada', 'p01', 3], [B, 'Bruno', 'p11', 12]]) {
      const m = await w.eval("import('/js/ball.js')"), b = Object.assign(m.rollBall(n, 'Chile'), { name: 'Pickle', id: 'x' + n, state: 'pocket', bond: 40 });
      w.game.save.balls = [b]; w.game.save.tut = 1; w.game.tut = 0; w.game.persist = () => {}; w.game.you.equip(b);
      w.game.save.netName = name; w.game.save.who = who; w.errs = [];
      w.addEventListener('error', (e) => w.errs.push(e.message)); w.addEventListener('unhandledrejection', (e) => w.errs.push(String(e.reason?.stack || e.reason)));
      const L = await w.eval("import('/js/net/lobby.js')"); w.lob = L.lobby(); w.game.save.netKind = "free"; w.lob.name = name; await w.lob.open();
      w.lob.act.pick?.(who);
    }
  })()`);
  await page.eval(`A.lob.act.host()`);
  await page.until('!!A.lob.s.code');
  await page.eval(`B.lob.act.join(A.lob.s.code)`);
  await page.until('A.lob.room.people.length === 2 && B.lob.room.slot === 1');
  await page.eval(`A.lob.act.pick?.('p01'); B.lob.act.pick?.('p11'); B.lob.act.ready()`);
  await wait(1500);
  await page.eval(`A.lob.act.mode('catch'); A.lob.act.start()`);
  await page.until('B.lob.net?.session && A.lob.net?.session?.cur > 60', 60000);
  await wait(1500);
  await page.eval(`(() => {
    window.goTo = (w, x, z) => new Promise((ok) => { const g = w.game, t = setInterval(() => { const p = g.me.p, d = Math.hypot(x - p.x, z - p.z); if (d < 0.35) { g.keys.KeyW = 0; clearInterval(t); ok(); } else { g.yaw = Math.atan2(x - p.x, z - p.z); g.keys.KeyW = 1; } }, 16); });
    window.aimAt = (w, o) => { const g = w.game, p = g.me.p, q = o.game.me.p; g.yaw = Math.atan2(q.x - p.x, q.z - p.z); g.pitch = 0.05; };
    // the friend as Ada sees them. The gap between drawn hand and drawn ball only counts while they hold it
    window.friend = () => { const k = A.game.kids.find((q) => !q.human), a = k.a, b = k.lender.mesh.position; return { pick: k.pick, way: a.an?.who, left: !!a.an?.fit.left, size: +(a.body?.size || 0).toFixed(3), tall: k.p.tall, st: k.st, gap: k.st === 'hand' ? +Math.hypot(b.x - a.hand.x, b.y - a.hand.y, b.z - a.hand.z).toFixed(3) : null, desync: A.lob.net.session.stats.desync + B.lob.net.session.stats.desync, errs: [...A.errs, ...B.errs] }; };
  })()`);
  await page.eval(
    `Promise.race([Promise.all([goTo(A, -1.8, 0.5), goTo(B, 1.2, 0.5)]), new Promise((r) => setTimeout(r, 6000))])`,
  );
  const see = async (who, left) => {
    await page.eval(`aimAt(A, B); aimAt(B, A); 1`);
    await wait(700);
    await page.eval(`B.game.press({ code: 'Act' }); 1`);
    await wait(900);
    const q = await page.eval('friend()');
    ok(`${who}: own body and way of moving`, q.pick === who && !!q.way && q.size > 0, JSON.stringify(q));
    ok(`${who}: throwing hand`, q.left === left);
    ok(`${who}: ball in the hand`, q.gap !== null && q.gap < 0.02, q.gap);
    await shot(who + '-winds-up');
    await page.eval(`B.game.unpress({ code: 'Act' }); 1`);
    await wait(130);
    await shot(who + '-lets-go');
    await wait(3500);
    await page.eval(`B.game.press({ code: 'KeyR' }); 1`);
    await wait(1500);
  };
  await see('p11', true);
  await page.eval(`B.lob.act.pick('p09')`);
  await page.until(`friend().pick === 'p09'`, 15000);
  await wait(800);
  await see('p09', false);
  const e = await page.eval('friend()');
  ok(
    'same simulation in both windows, no errors',
    e.desync === 0 && !e.errs.length,
    JSON.stringify([e.desync, e.errs]),
  );
  log(bad ? `${bad} WRONG` : 'ALL OK');
};
