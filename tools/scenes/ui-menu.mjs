// The opening menu with three saves: the ball you love most on Play, the three capsules, erasing in two steps, another save, settings.
//   node tools/look.mjs tools/scenes/ui-menu.mjs --out previews/look/menu
export default async ({ page, shot, wait, log }) => {
  let bad = 0;
  const up = () => page.until('!!window.game && document.querySelector("#load")?.classList.contains("gone") && !!document.querySelector("#go")', 120000); // prettier-ignore
  const ok = async (name, code) => {
    let v = false;
    for (let i = 0; i < 40 && !(v = await page.eval(code).catch(() => false)); i++) await wait(150);
    if (!v) bad++;
    log(`${v ? 'ok  ' : 'BAD '} ${name}`);
  };
  const click = (q) => page.eval(`document.querySelector(${JSON.stringify(q)}).click()`);
  await up();
  await ok('nobody played yet: Play alone', `!document.querySelector('.yours')`);
  await ok('the boombox behind Play is out of the picture', `game.loose?.find((t) => t.name === 'boombox').shown === true`); // prettier-ignore
  await shot('menu-new');
  // the save from before slots, and another beside it later
  await page.eval(`(async () => {
    const { rollBall } = await import('/js/ball.js');
    const ball = (seed, name, bond) => { const b = { ...rollBall(seed, 'Chile'), id: 'b' + seed, name, bond }; b.thumb = game.thumb(b); return b; };
    const s = (o) => ({ v: 1, coins: 3, cur: null, dares: {}, stats: { landed: 9, bails: 2, wins: 1 }, tut: 9, ...o });
    game.unsave();
    localStorage.clear();
    localStorage.setItem('risky-business', JSON.stringify(s({ who: 'p01', balls: [ball(7, 'Pickle', 40), ball(21, 'Moss', 3)] })));
    sessionStorage.more = JSON.stringify(s({ who: 'p08', balls: [ball(33, '<b>Zip</b>', 12)] }));
  })()`);
  await page.eval(`location.reload()`);
  await wait(1500);
  await up();
  await ok('the old save is in slot 1, its best ball on Play', `game.save.who === 'p01' && document.querySelector('.yours .nm').textContent === 'Pickle' && !!JSON.parse(localStorage['risky-business-slots'])['slot-1'] && !!localStorage['risky-business']`); // prettier-ignore
  await wait(1500);
  await shot('menu');
  await page.eval(`{ const o = JSON.parse(localStorage['risky-business-slots']); o['slot-2'] = JSON.parse(sessionStorage.more); localStorage['risky-business-slots'] = JSON.stringify(o); location.reload(); }`); // prettier-ignore
  await wait(1500);
  await up();
  await click('[data-saves]');
  await ok('three capsules, a name as text', `document.querySelectorAll('.slot').length === 3 && document.querySelectorAll('.slot .nm')[1].textContent === '<b>Zip</b>' && !document.querySelector('.slot b b')`); // prettier-ignore
  await wait(500);
  await shot('saves');
  await ok('nobody stands behind the capsules', `game.kids.every((k) => !k.a.root.visible && !k.ball.visible)`);
  await click('[data-erase="1"]');
  await ok('once is not enough, and Keep has the focus', `document.activeElement.dataset.keep === '1' && !!JSON.parse(localStorage['risky-business-slots'])['slot-2']`); // prettier-ignore
  await wait(300);
  await shot('saves-sure');
  await click('[data-keep]');
  await ok('kept', `!document.querySelector('.sure') && document.querySelectorAll('.slot.new').length === 1`);
  await click('[data-play="1"]');
  await up();
  await ok('another save, another person, another ball', `game.save.who === 'p08' && game.you.who.id === 'p08' && document.querySelector('.yours .nm').textContent === '<b>Zip</b>'`); // prettier-ignore
  await click('[data-saves]');
  await click('[data-erase="1"]');
  await click('[data-gone]');
  await ok('erased the one we were in', `JSON.parse(localStorage['risky-business-slots'])['slot-2'] === null && document.querySelectorAll('.slot.new').length === 2 && !game.save.who`); // prettier-ignore
  await wait(1500);
  await ok('and it stays away', `JSON.parse(localStorage['risky-business-slots'])['slot-2'] === null && !!JSON.parse(localStorage['risky-business-slots'])['slot-1']`); // prettier-ignore
  await click('[data-a=close]');
  await ok('they are back on the title', `game.kids.every((k) => k.a.root.visible)`);
  await ok('a new save has no ball on Play', `!!document.querySelector('#go') && !document.querySelector('.yours')`);
  await click('[data-sets]');
  await ok('settings', `!!document.querySelector('[data-size]') && document.querySelector('[data-tab=settings]').getAttribute('aria-selected') === 'true'`); // prettier-ignore
  await wait(500);
  await shot('settings');
  await page.eval(
    `document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }))`,
  );
  await ok('Escape goes back', `!!document.querySelector('#go')`);
  await click('[data-saves]');
  await click('[data-play="0"]');
  await up();
  await ok('back to the first', `game.save.who === 'p01'`);
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await wait(1200);
  await shot('menu-phone');
  await click('[data-saves]');
  await wait(500);
  await shot('saves-phone');
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 720,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await click('[data-a=close]');
  await click('#go');
  await ok('Play plays', `game.mode === 'play' && !game.ui.open`);
  // three full slots, and one more from before
  await page.eval(`{ game.unsave(); const o = JSON.parse(localStorage['risky-business-slots']), s = o['slot-1'], old = JSON.parse(sessionStorage.more);
    old.balls[0].id = 'old'; old.balls[0].name = 'Olive'; o['slot-2'] = o['slot-3'] = s; localStorage['risky-business-slots'] = JSON.stringify(o); localStorage['risky-business'] = JSON.stringify(old); location.reload(); }`); // prettier-ignore
  await wait(1500);
  await up();
  await click('[data-saves]');
  await ok('it says that an old save waits', `/waiting/.test(document.querySelector('.wait')?.textContent)`);
  await wait(500);
  await shot('saves-wait');
  await click('[data-erase="2"]');
  await click('[data-gone]');
  await ok('and it takes the free place', `!document.querySelector('.wait') && document.querySelectorAll('.slot .nm')[2].textContent === 'Olive'`); // prettier-ignore
  log(bad ? `${bad} BAD` : 'every check passed');
};
