// Two people in one room, on the select screen at the same time: a wide screen and a phone, connected by WebRTC through a room code.
// Each must see where the other is looking, both pick the same person, the host starts, both come back.
//   node tools/look.mjs tools/scenes/ui-table.mjs --size 1674x720 --out previews/look/table
export default async ({ page, shot, log, wait }) => {
  let bad = 0;
  const ok = async (what, code, ms = 9000) => {
    const t = Date.now();
    await page.until(code, ms).then(
      () => log(`ok   ${what} (${Date.now() - t} ms)`),
      () => (bad++, log(`FAIL ${what}`)),
    );
  };
  await page.goto('/css/style.css');
  await page.eval(`document.head.innerHTML = '<style>body{margin:0;background:#000;display:flex;gap:4px}iframe{border:0;height:100vh;width:1280px;flex:none}#b{width:390px}</style>';
    document.body.innerHTML = '<iframe id="a" src="/"></iframe><iframe id="b"></iframe>';
    window.A = document.querySelector('#a').contentWindow; window.B = document.querySelector('#b').contentWindow; 1`);
  const up = (w) =>
    page.until(`!!${w}.game && ${w}.document.querySelector('#load')?.classList.contains('gone')`, 90000);
  await up('A');
  await page.eval(`document.querySelector('#b').src = '/'; 1`);
  await up('B');
  await page.eval(`(async () => {
    for (const [w, name, who] of [[A, 'Ada', 'p01'], [B, '<b>Bruno</b>', 'p09']]) {
      w.game.persist = () => {}; w.game.save.netName = name; w.game.save.who = who; w.errs = [];
      w.addEventListener('error', (e) => w.errs.push(e.message)); w.addEventListener('unhandledrejection', (e) => w.errs.push(String(e.reason?.stack || e.reason)));
      const L = await w.eval("import('/js/net/lobby.js')"); w.lob = L.lobby(); w.game.save.netKind = "free"; w.lob.name = name; await w.lob.open();
      w.press = (key) => w.document.querySelector('.pick').dispatchEvent(new w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      w.tags = (id) => [...w.document.querySelectorAll('.names [data-who="' + id + '"] .seen b')].map((e) => e.textContent).join();
      w.shown = (t) => [...w.document.querySelectorAll('.go button')].some((b) => !b.hidden && b.textContent.startsWith(t));
      w.hit = (t) => [...w.document.querySelectorAll('#sheet button')].find((b) => !b.hidden && b.textContent.startsWith(t)).click();
      w.pickOf = (slot) => w.lob.state().seats.find((s) => s.slot === slot)?.pick;
    }
  })()`);
  await page.until('A.lob.s.server === true', 10000);
  await page.eval(`A.lob.act.host()`);
  await page.until('!!A.lob.s.code');
  await ok('the host picks while waiting', `!!A.document.querySelector('.pick .crowd') && !!A.game.stage`);
  await page.eval(`B.lob.act.join(A.lob.s.code)`);
  await ok('the guest gets the same screen', `!!B.document.querySelector('.pick .crowd') && !!B.game.stage`, 30000);
  await ok('the host sees where the guest looks', `A.tags('p09').includes('Bruno')`);
  await ok('the guest sees where the host looks', `B.tags('p01') === 'Ada'`);
  await ok('one screen each, one body on it', `[A, B].every((w) => w.document.querySelectorAll('.pick').length === 1 && w.game.R.scene.children.filter((o) => o.name === 'curtain').length === 1)`); // prettier-ignore
  // everybody at once
  await page.eval(`A.press('ArrowDown'), B.press('ArrowUp'), B.press('ArrowUp'); 1`);
  await ok('both moved, seen on both sides', `A.tags('p12').includes('Bruno') && B.tags('p07') === 'Ada'`);
  await page.eval(`(async () => {
    const R = B.lob.room, was = R.set; B.sent = 0; R.set = function (o) { B.sent++; return was.call(this, o); };
    for (let i = 0; i < 45; i++) { B.press('ArrowDown'); await new Promise((r) => setTimeout(r, 25)); }
  })()`);
  await ok('three times round the list', `!!B.lob.room && A.pickOf(1) === 'p12' && A.tags('p12').includes('Bruno')`);
  log('     messages for 45 steps: ' + (await page.eval('B.sent')));
  await page.until(`A.document.querySelectorAll('.face.drawn').length > 13 && B.document.querySelectorAll('.face.drawn').length > 13`, 60000).catch(() => {}); // prettier-ignore
  await wait(1500);
  await shot('1-together');
  // the same person, twice
  await page.eval(
    `(async () => { while (A.pickOf(0) !== 'p12') { A.press('ArrowDown'); await new Promise((r) => setTimeout(r, 150)); } })()`,
  );
  await ok('both on the same person', `A.tags('p12').includes('Bruno') && B.tags('p12') === 'Ada'`);
  await page.eval(`B.hit('Pick')`);
  await ok(
    'the host sees that the guest has picked',
    `A.tags('p12').startsWith('✓') || !!A.document.querySelector('.seen b.on')`,
  );
  await ok('the guest waits, and may change', `B.shown('Change') && !B.shown('Pick') && !B.shown('Start')`);
  await page.eval(`B.hit('Change')`);
  await ok('changed: not ready any more', `!A.document.querySelector('.seen b.on') && B.shown('Pick')`);
  await wait(1700);
  // the guest makes somebody of their own meanwhile
  await page.eval(`B.document.querySelector('.names .new').click()`);
  await ok('the maker, in a room', `!!B.document.querySelector('.maker .who') && !!B.lob.room`);
  await page.eval(
    `(() => { const i = B.document.querySelector('.maker .who'); i.value = '<i>Kiko'; i.dispatchEvent(new B.Event('input')); B.document.querySelector('.maker .hot').click(); })()`,
  );
  await ok(
    'the guest stands on the list as them',
    `B.document.querySelector('.names [aria-current=true]')?.dataset.who === 'me' && B.lob.save.who === 'me'`,
  );
  await page.eval(
    `(async () => { window.cA = await A.eval("import('/js/net/cast.js')"); window.mB = await B.eval("import('/js/cast/mine.js')"); })()`,
  );
  await ok(
    'the host gets the whole person',
    `(() => { const id = A.pickOf(1) || '', q = cA.find(id), m = mB.person(B.game.save.me); return id.startsWith('me:') && q.name === '<i>Kiko' && ['look', 'stats', 'sig'].every((k) => JSON.stringify(q[k]) === JSON.stringify(m[k])); })()`,
  );
  await ok(
    'their name as text',
    `/<i>Kiko/.test(A.document.querySelector('.crowd').textContent) && !A.document.querySelector('.crowd i')`,
  );
  await page.eval(`B.hit('Pick'), A.hit('Pick'); 1`);
  await ok('the host may start', `A.shown('Start') && !A.shown('Start,')`);
  await wait(2400);
  await shot('2-both-picked');
  await page.eval(`A.hit('Room')`);
  await ok('the settings of the room', `!!A.document.querySelector('.lobby.room .slots') && !A.game.stage`);
  await ok(
    'every place is there',
    `[...A.document.querySelectorAll('[aria-label=Place] button')].map((b) => b.dataset.k).join() === 'placevalparaiso,placesnowhouse,placebangkok,placeperugia'`,
  );
  await ok('a room takes eight', `A.lob.state().size === 8 && B.lob.state().size === 8`);
  // somebody sits down beside the host, picks a character, gets a name
  await page.eval(`A.hit('+ Player')`);
  await ok(
    'two people here, seen on the other side',
    `A.document.querySelectorAll('.mates li').length === 2 && B.lob.state().seats[0].people.length === 2`,
  );
  await page.eval(
    `(() => { const i = A.document.querySelector('[data-k=mate1]'); i.value = '<i>Mia'; i.onchange(); A.document.querySelector('[data-k=face1]').click(); })()`,
  );
  await ok(
    'her own select screen',
    `!!A.game.stage && !A.document.querySelector('.crowd') && A.shown('Pick') && A.shown('Back')`,
  );
  await page.eval(
    `A.document.querySelector('.names [data-who=p04]').dispatchEvent(new A.Event('focus')); A.hit('Pick')`,
  );
  await ok(
    'back in the waiting room, she is who she picked',
    `!A.game.stage && !!A.document.querySelector('.lobby.room') && A.lob.state().here[1].pick === 'p04' && B.lob.state().seats[0].people[1].pick === 'p04'`,
  );
  await ok(
    'the host is still who they were, and still ready',
    `A.lob.state().seats[0].pick === 'p12' && A.lob.state().ready`,
  );
  await ok(
    'names as text',
    `/<i>Mia/.test(A.document.querySelector('.slots').textContent) && !A.document.querySelector('.slots b i')`,
  );
  await page.eval(
    `(async () => { window.clip = ''; Object.defineProperty(A.navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.clip = t; } } }); A.document.querySelector('[data-k=copy]').click(); })()`,
  );
  await ok(
    'the link is copied',
    `clip === A.lob.state().link.url && /copied/.test(A.document.querySelector('.told').textContent)`,
  );
  await page
    .until(`A.document.querySelectorAll('.lobby .face.drawn').length === 4`, 60000)
    .catch(() => log('BAD  faces'));
  await shot('3-room');
  await page.eval(`A.document.querySelector('[data-k=drop1]').click()`);
  await ok(
    'and she leaves again',
    `A.document.querySelectorAll('.mates li').length === 1 && B.lob.state().seats[0].people.length === 1`,
  );
  await page.eval(`A.hit('Characters')`);
  await ok('and back, still picked', `!!A.game.stage && A.shown('Start') && A.pickOf(0) === 'p12'`);
  await page.eval(`A.hit('Start')`);
  await ok('the game starts for both', `[A, B].every((w) => w.game.net?.session && w.game.mode === 'play' && !w.game.stage && w.document.querySelector('#sheet').hidden)`, 40000); // prettier-ignore
  await ok('both are the person they picked', `[A, B].every((w) => w.game.kids.length === 2 && w.game.kids.some((k) => k.pick === 'p12') && w.game.kids.some((k) => k.pick.startsWith('me:'))) && A.game.save.who === 'p12' && B.game.save.who === 'me'`); // prettier-ignore
  await wait(1500);
  await shot('4-playing');
  await page.eval(`A.lob.act.stop()`);
  await ok('back to the room: both pick again', `[A, B].every((w) => w.game.stage && w.shown('Pick'))`, 20000);
  await wait(1200);
  await shot('5-again');
  await page.eval(`B.lob.act.leave()`);
  await ok(
    'one leaves: alone again',
    `A.lob.state().seats.length === 1 && !B.game.stage && !!B.document.querySelector('.lobby.door [name="code"]')`,
  );
  await page.eval(`A.lob.act.close()`);
  await ok('put away: the title is back', `!A.game.stage && !!A.document.querySelector('#go, #hud')`);
  log('errors ' + JSON.stringify(await page.eval('[A.errs, B.errs]')));
  log(bad ? `${bad} FAILED` : 'ALL OK');
};
