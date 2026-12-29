// Somebody made in the maker, from beginning to end, in two windows, with real saving: made by hand, still there after loading the page
// again, on the select screen, throwing in the street, through a room code into the waiting room, and thrown with online as the other sees it.
//   node tools/look.mjs tools/scenes/ui-own.mjs --size 1924x600 --out previews/look/own
export default async ({ page, shot, log, wait }) => {
  let bad = 0;
  const ok = async (what, code, ms = 9000) => {
    const t = Date.now();
    await page.until(code, ms).then(
      () => log(`ok   ${what} (${Date.now() - t} ms)`),
      async () => (bad++, log(`FAIL ${what}`), await shot('bad-' + what.replace(/\W+/g, '-').slice(0, 40))),
    );
  };
  await page.goto('/css/style.css');
  await page.eval(`document.head.innerHTML = '<style>body{margin:0;background:#000;display:flex;gap:4px}iframe{border:0;height:100vh;width:960px;flex:none}</style>';
    document.body.innerHTML = '<iframe id="a" src="/"></iframe><iframe id="b"></iframe>';
    window.A = document.querySelector('#a').contentWindow; window.B = document.querySelector('#b').contentWindow; 1`);
  const up = async (w) => {
    await page.until(`!!${w}.game && ${w}.document.querySelector('#load')?.classList.contains('gone')`, 90000);
    await page.eval(`(() => { const w = ${w}; w.errs = []; w.addEventListener('error', (e) => w.errs.push(e.message)); w.addEventListener('unhandledrejection', (e) => w.errs.push(String(e.reason?.stack || e.reason)));
      w.$ = (q) => w.document.querySelector(q); w.hit = (t) => [...w.document.querySelectorAll('#sheet button')].find((b) => !b.hidden && b.textContent.trim().startsWith(t)).click();
      w.type = (q, v) => { const i = w.$(q); i.focus(); i.value = v; i.dispatchEvent(new w.Event('input', { bubbles: true })); };
      // hold the button and let go, as a hand would
      w.fling = async (pitch = .12) => { const g = w.game; g.pitch = pitch; g.press({ code: 'Act' }); await new Promise((r) => setTimeout(r, 420)); g.unpress({ code: 'Act' }); }; })()`);
  };
  const start = (w, n, name) => page.eval(`(async () => { const w = ${w}, m = await w.eval("import('/js/ball.js')"), b = Object.assign(m.rollBall(${n}, 'Chile'), { name: '${name}', id: 'x${n}', state: 'pocket', bond: 40 });
      w.game.save.balls = [b]; w.game.save.tut = 1; w.game.tut = 0; w.game.you.equip(b); w.game.persist(); })()`); // prettier-ignore
  await up('A');
  await start('A', 3, 'Pickle');
  // the other one: somebody from the cast. Both windows are one browser with one saved game, so this one keeps nothing
  await page.eval(`document.querySelector('#b').src = '/'; 1`);
  await up('B');
  await page.eval(
    `(() => { const g = B.game; g.persist = () => {}; delete g.save.me; g.save.who = 'p09'; g.youAre(); })()`,
  );
  await start('B', 12, 'Kevin');
  // ---- made ----
  await page.eval(
    `(async () => { const S = await A.eval("import('/js/ui/stage.js')"); S.openSelect(A.game); A.$('.names .new').click(); })()`,
  );
  await ok('the maker is open', `!!A.$('.maker .peg')`);
  await page.eval(`(() => { const c = (q) => A.$(q).click(); c('.peg[data-v=heart]'); c('.dots [data-c="#8a4b32"]') })()`).catch(async () => page.eval(`A.document.querySelectorAll('.dots button')[5].click()`)); // prettier-ignore
  await page.eval(`(() => { const c = (q) => A.$(q).click(); c('[data-tab=hair]'); A.document.querySelectorAll('.peg')[4].click(); A.document.querySelectorAll('.dots button')[6].click();
    c('[data-tab=top]'); c('.peg[data-v=bowl]'); A.document.querySelectorAll('.dots button')[3].click(); c('[data-tab=bottom]'); c('.peg[data-v=cargo]'); A.document.querySelectorAll('.dots button')[5].click(); A.type('.who', 'Kiko'); })()`);
  await page.until(
    `A.document.querySelectorAll('.peg').length === A.document.querySelectorAll('.peg canvas').length`,
    20000,
  );
  await shot('1-made');
  await page.eval(`A.hit('Done'); 1`);
  await ok(
    'Done: you are them',
    `A.game.save.who === 'me' && A.game.you.who.id === 'me' && A.$('#sheet').hidden && !A.game.stage`,
  );
  const me = await page.eval('JSON.stringify(A.game.save.me)');
  // ---- saved ----
  await wait(500);
  await page.eval(`A.old = 1; A.location.reload(); 1`);
  await page.until('!A.old');
  await up('A');
  await ok(
    'after loading the page again: the same person, and you are them',
    `JSON.stringify(A.game.save.me) === ${JSON.stringify(me)} && A.game.save.who === 'me' && A.game.you.who.id === 'me' && A.game.you.who.name === 'Kiko'`,
  );
  await page.eval(`(async () => { const S = await A.eval("import('/js/ui/stage.js')"); S.openSelect(A.game); })()`);
  await ok('on the select screen, chosen', `A.$('.names [aria-current=true]')?.dataset.who === 'me' && A.$('.names [data-who=me] .nm').textContent === 'Kiko' && !!A.$('.names [data-who=me] canvas')`, 30000); // prettier-ignore
  await wait(600);
  await shot('2-select');
  await page.eval(`A.hit('Back'); 1`);
  // ---- a throw in the street ----
  await page.eval(
    `(() => { const g = A.game; A.$('#go')?.click(); g.ui.sheet(''); g.mode = 'play'; g.tut = 0; g.you.a.pos.set(0, 0, 1); g.yaw = Math.PI - .15; })()`,
  );
  await wait(700);
  await page.eval(`A.fling()`);
  await ok('the ball flies', `A.game.you.st === 'fly'`, 3000);
  await wait(120);
  await shot('3-throw');
  await page.until(`A.game.you.st !== 'fly'`, 15000).catch(() => {});
  // ---- a room ----
  await page.eval(
    `(async () => { for (const [w, n] of [[A, 'Ada'], [B, 'Bruno']]) { const L = await w.eval("import('/js/net/lobby.js')"); w.lob = L.lobby(); w.game.save.netKind = "free"; w.lob.name = n; await w.lob.open(); } })()`,
  );
  await ok('the page to play online', `[A, B].every((w) => w.$('.lobby.door [name=code]'))`);
  await page.until('A.lob.s.server === true', 10000);
  await page.eval(`A.hit('Host'); 1`);
  await page.until('!!A.lob.s.code');
  await page.eval(
    `B.type('.lobby.door [name=code]', A.lob.s.code), [...B.document.querySelectorAll('#sheet button')].find((b) => b.textContent.trim() === 'Join')?.click(); 1`,
  );
  await ok('the code lets the other one in', `A.lob.state().seats.length === 2 && !!B.game.stage`, 30000);
  await ok(
    'the host stands there as Kiko',
    `A.$('.names [aria-current=true]')?.dataset.who === 'me' && B.lob.state().seats[0].pick.startsWith('me:')`,
  );
  await page.eval(`A.hit('Pick'), B.hit('Pick'); 1`);
  await ok('both have picked', `A.lob.state().seats.every((s) => s.ready)`);
  await wait(2500);
  await page.eval(`A.hit('Room'), B.hit('Room'); 1`);
  await ok('both in the waiting room, the two faces drawn', `[A, B].every((w) => w.$('.lobby.room .slots') && w.document.querySelectorAll('.slots .face.drawn').length === 2)`, 40000); // prettier-ignore
  await ok('the other reads who the host is', `/Kiko/.test(B.$('.slots').textContent)`);
  await wait(900);
  await shot('4-room');
  await page.eval(`A.hit('Start'); 1`);
  await ok('the game starts for both', `[A, B].every((w) => w.game.net?.session?.ready !== false && w.game.net?.session && w.game.mode === 'play' && w.$('#sheet').hidden)`, 40000); // prettier-ignore
  await ok('the same person on both computers, wearing what was chosen', `(() => { const [a, b] = [A, B].map((w) => w.game.kids.find((k) => k.slot === 0)), L = (k) => JSON.stringify(k.a.body.look), want = JSON.parse(${JSON.stringify(me)}); window.worn = [L(a), L(b)];
    return a.pick === b.pick && b.pick.startsWith('me:') && L(a) === L(b) && L(b).includes(want.hairCol) && L(b).includes(want.topA) && L(b).includes(want.botA) && L(b).includes(want.skin); })()`); // prettier-ignore
  log('     worn, as the other has it: ' + (await page.eval('worn[1]')).slice(0, 400));
  await ok(
    'their numbers in the simulation of both',
    `(() => { const [a, b] = [A, B].map((w) => w.game.net.session.sim.players[0]); return a.sig === b.sig && a.tall === b.tall && JSON.stringify(a.stats) === JSON.stringify(b.stats); })()`,
  );
  // the guest steps back and looks at the host, who throws at the painted wall
  await page.eval(`(() => { const g = B.game; g.keys.KeyS = 1; setTimeout(() => (g.keys.KeyS = 0), 450);
    window.watch = setInterval(() => { const p = g.net.session.view(0), q = g.net.session.view(1); g.yaw = Math.atan2(p.x - q.x, p.z - q.z) + .3; g.pitch = 0; }, 30); A.game.yaw = 0.6; })()`);
  await wait(3600);
  await shot('5-together');
  await page.eval(`A.fling(.2)`);
  await ok(
    'the throw, seen by the other',
    `B.game.net.session.view(0).ball?.mode === 2 || B.game.kids.find((k) => k.slot === 0).st === 'fly'`,
    4000,
  );
  await wait(100);
  await shot('6-online-throw');
  await wait(1500);
  await ok(
    'nobody disagrees',
    `[A, B].every((w) => !w.game.net.session.stats.desync && !w.game.net.session.stats.bad)`,
  );
  await page.eval(`clearInterval(watch); A.lob.act.stop(); 1`);
  await ok('back to the room', `[A, B].every((w) => w.game.stage)`, 20000);
  await page.eval(`B.lob.act.leave(), A.lob.act.leave(), A.lob.act.close(), B.lob.act.close(); 1`);
  await ok('afterwards the save still has them', `JSON.stringify(A.game.save.me) === ${JSON.stringify(me)} && A.game.save.who === 'me' && B.game.save.who === 'p09' && !B.game.save.me`); // prettier-ignore
  log('errors ' + JSON.stringify(await page.eval('[A.errs, B.errs]')));
  log(bad ? `${bad} FAILED` : 'ALL OK');
};
