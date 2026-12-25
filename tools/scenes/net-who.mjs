// Is whoever you pick really who plays? Drives the real select screen and the real list of players on one computer, and compares the
// simulation with the person's own file.   node tools/look.mjs tools/scenes/net-who.mjs --out previews/look/net-who
export default async ({ page, shot, log, wait }) => {
  let bad = 0;
  const ok = (what, good, more = '') => (good || bad++, log(`${good ? 'ok   ' : 'WRONG'} ${what} ${more}`));
  await page.play();
  await page.eval(`(async () => {
    const [{ CAST }, { SIGS }, { heightOf }] = await Promise.all(['/js/cast/index.js', '/js/sim/signature.js', '/js/net/cast.js'].map((u) => import(u)));
    window.file = (id) => { const c = CAST.find((p) => p.id === id); return [c.stats.arm, c.stats.aim, c.stats.hands, c.stats.speed, c.stats.jump, c.stats.spin, heightOf(c), c.sig].join() };
    window.plays = (s = 0) => { const p = game.sim.players[s]; return [p.sArm, p.sAim, p.sHands, p.sSpeed, p.sJump, p.sSpin, p.tall, SIGS[p.sig].id].join() };
    window.nameOf = (id) => CAST.find((p) => p.id === id).name;
    window.street = () => game.kids.map((k) => k.who.id).join(' ');
    window.evs = []; const on = () => game.session.on((e) => /^sig/.test(e.type) && evs.push([e.type, e.id, e.px !== undefined, game.session.view(0).leaps]));
    window.hear = on; on(); window.stats0 = CAST.length;
  })()`);
  const same = async (what, id, slot = 0) => {
    const [a, b] = await page.eval(`[plays(${slot}), file('${id}')]`);
    ok(what, a === b, a + (a === b ? '' : ' but the file says ' + b));
  };
  for (const s of [0, 1, 2]) await same(`from the start, place ${s}`, await page.eval(`game.kids[${s}].who.id`), s);
  // the select screen, pressed like a player does
  const pickOn = async (id) => {
    await page.eval(
      `(async () => { const { DOORS } = await import('/js/ui/bag.js'); DOORS.find((d) => d.label === 'Character').go(game) })()`,
    );
    await page.until(`!!document.querySelector('.names [data-who="${id}"]')`);
    // the arrow keys, because a window in the background gives no focus
    await page.eval(
      `(() => { const at = () => document.querySelector('.names [aria-current="true"]').dataset.who; for (let n = 0; n < 60 && at() !== '${id}'; n++) document.querySelector('.pick').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })); document.querySelector('.pickme').click() })()`,
    );
    await page.until(`!game.stage && game.save.who === '${id}'`, 20000);
  };
  await pickOn('p02');
  await same('picked p02', 'p02');
  // and the move is hers: ready it, throw, press again in the air
  const move = await page.eval(`(() => {
    game.mode = 'play'; game.ui.sheet(''); game.you.a.pos.set(0, 0, 1); game.yaw = 2.6; game.pitch = 0.35; run(.4);
    game.you.p.meter = 1; evs.length = 0;
    game.keys = { KeyR: 1 }; run(.05); game.keys = {}; run(.1);
    game.press({ code: 'Act' }); run(.5); game.unpress({ code: 'Act' }); run(.35);
    const from = game.you.a.pos.toArray().map((v) => +v.toFixed(1)), leaps = game.session.view(0).leaps;
    game.keys = { KeyR: 1 }; run(.05); game.keys = {}; run(.1);
    return { from, to: game.you.a.pos.toArray().map((v) => +v.toFixed(1)), jumped: game.session.view(0).leaps - leaps, evs };
  })()`);
  ok(
    'her move is swap, in play',
    move.jumped === 1 && move.evs.some((e) => e[0] === 'sig' && e[1] === 'swap'),
    JSON.stringify(move),
  );
  await shot('p02-swapped');
  // two on the same computer
  await page.eval(`game.keys = {}; run(3); game.save.people = undefined; game.lineUp()`);
  const press = (i, id) =>
    page.eval(
      `(() => { for (let n = 0; n < 60; n++) { const b = document.querySelector('.lineup li[data-i="${i}"] [data-who]'); if (b.textContent.endsWith(nameOf('${id}'))) return n; b.click(); } return -1 })()`,
    );
  const first = await page.eval(
    `document.querySelector('.lineup li[data-i="0"] [data-who]').textContent.endsWith(nameOf('p02'))`,
  );
  ok('the first player is whoever was picked', first);
  ok('the second can be anybody', (await press(1, 'p07')) >= 0);
  await wait(300);
  await shot('players');
  await page.eval(`document.querySelector('.lineup [data-go]').click(); run(3.2)`);
  const turn = () =>
    page.eval(
      `({ who: game.you.who.id, name: game.match?.pl.name, meter: +game.you.p.meter.toFixed(2), street: street() })`,
    );
  let t = await turn();
  await same(`turn of ${t.name}`, 'p02');
  await page.eval(`game.you.p.meter = 0.6; game.beginSet(1); run(.5)`);
  t = await turn();
  await same(`turn of ${t.name}`, 'p07');
  ok('their meter is their own', t.meter === 0, JSON.stringify(t));
  await shot('second');
  await page.eval(`game.you.p.meter = 0.3; game.beginSet(0); run(.5)`);
  t = await turn();
  await same(`again ${t.name}`, 'p02');
  ok('and the first has theirs back', t.meter === 0.6, JSON.stringify(t));
  await page.eval(`game.beginSet(1); run(.5)`);
  t = await turn();
  ok('so has the second', t.who === 'p07' && t.meter === 0.3, JSON.stringify(t));
  await page.eval(`game.dropMatch(); run(.2)`);
  await same('after the match it is you again', 'p02');
  // whoever stood in the street and is played now went home
  const st = await page.eval(
    `(() => { const j = game.juno.who.id; game.save.people[1].who = j; game.lineUp(['juno']); document.querySelector('.lineup [data-go]').click(); const r = [j, street(), game.match.players.map((p) => p.name).join(), game.juno.name]; game.dropMatch(); return r })()`,
  );
  ok(
    'nobody is there twice',
    st[1]
      .split(' ')
      .slice(1)
      .every((id) => id !== st[0]),
    st.join(' | '),
  );
  // another town, and picks made in the lobby
  await page.eval(`(async () => { await game.travel('perugia') })()`);
  await same('in another town', 'p02');
  await page.eval(
    `(async () => { const { lobby } = await import('/js/net/lobby.js'); const l = lobby(); await l.open(); l.act.pick('p09'); l.act.close(); })()`,
  );
  await same('picked p09 in the lobby, then played alone', 'p09');
  log(bad ? `${bad} WRONG` : 'WHO OK');
};
