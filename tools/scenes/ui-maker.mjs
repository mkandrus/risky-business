// Make your own person: from the select screen, every part, the points, the name as text, and then they walk about in the street.
//   node tools/look.mjs tools/scenes/ui-maker.mjs --size 1280x720 --out previews/look/maker
export default async ({ page, shot, wait, log }) => {
  let bad = 0;
  const ok = async (name, code) => {
    let v = false;
    for (let i = 0; i < 40 && !(v = await page.eval(code).catch(() => false)); i++) await wait(150);
    if (!v) bad++;
    log(`${v ? 'ok  ' : 'BAD '} ${name}`);
  };
  const click = (q) => page.eval(`document.querySelector(${JSON.stringify(q)}).click()`);
  await page.until('!!window.game && document.querySelector("#load")?.classList.contains("gone") && !!document.querySelector("#go")', 120000); // prettier-ignore
  await page.eval(`(async () => { await import('/autoplay.js'); game.persist = () => {}; game.save.who = 'p01'; game.youAre();
    game.save.seen = ['swap', 'freeze', 'zip', 'portal', 'nonsense']; Object.assign(game, { tut: 0 }); game.save.tut = 1; document.querySelector('#go').click(); await demoBall({ name: 'Pickle', bond: 32 });
    window.ST = await import('/js/ui/stage.js'); ST.openSelect(game); })()`);
  await ok('the select screen has a place for your own', `!!document.querySelector('.pick .new')`);
  await wait(2500);
  await shot('maker-door');
  await click('[data-make]');
  await ok('the maker opens', `!!document.querySelector('.maker .peg')`);
  await ok('only moves that were seen', `/^5 of 14/.test(document.querySelector('.maker .count').textContent)`);
  // somebody in particular, for the picture
  const tab = (t) => click(`[data-tab=${t}]`),
    peg = (v) => click(`.peg[data-v=${v}]`),
    dot = (c) => click(`.dots [data-c="${c}"]`);
  await peg('oval');
  await dot('#cf8a5b');
  await tab('hair');
  await peg('shag');
  await dot('#6e3d24');
  await tab('bottom');
  await peg('cargo');
  await dot('#2b2f6b');
  await tab('shoes');
  await peg('fat');
  await click('[data-way="7"]');
  await tab('top');
  await peg('bowl');
  await dot('#1f9e9c');
  await page.eval(`{ const i = document.querySelector('.who'); i.value = 'Kiko'; i.dispatchEvent(new Event('input')); const r = (k, v) => { const e = document.querySelector('.st[data-k=' + k + '] input'); e.value = v; e.dispatchEvent(new Event('input')); }; r('arm', 3); r('speed', 4); r('spin', 10); r('aim', 10); }`); // prettier-ignore
  await ok('no more points than there are', `[...document.querySelectorAll('.maker .st b')].reduce((n, b) => n + +b.textContent, 0) === 36 && /No points/.test(document.querySelector('.points').textContent)`); // prettier-ignore
  await ok(
    'bars to be seen',
    `[...document.querySelectorAll('.maker .ten')].every((e) => e.offsetWidth > 100 && e.offsetHeight > 8)`,
  );
  await ok('all pictures of the tops', `document.querySelectorAll('.peg canvas').length === 14`);
  await wait(3500);
  await shot('maker');
  for (const t of ['shape', 'hair', 'bottom', 'shoes']) {
    await tab(t);
    await ok(
      `pictures: ${t}`,
      `document.querySelectorAll('.peg').length === document.querySelectorAll('.peg canvas').length`,
    );
    await wait(300);
    await shot('maker-' + t);
  }
  // the same on a phone, upright: the whole screen, and what is left of it under the browser's own bars. And in a low window on a laptop
  for (const [width, height] of [
    [390, 844],
    [390, 664],
    [1280, 600],
  ]) {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: width < 1000 ? 2 : 1, mobile: false }); // prettier-ignore
    await wait(900);
    for (const t of ['shape', 'hair', 'top', 'bottom', 'shoes', ...(width < 1000 ? ['me'] : [])]) {
      await tab(t);
      await wait(400);
      // what scrolls counts where it can be reached: every piece is brought into sight and must be the thing under the finger
      await ok(`${height} high: ${t}: all of it can be seen and pressed`, `(() => {
        const all = [...document.querySelectorAll('.maker :is(.tabs button, .peg, .dot, .go button, .who, .st, .hand, .points, .mv canvas, .step, .count)')].filter((e) => e.offsetParent && (e.textContent || !e.matches('.count'))),
          box = document.querySelector('.maker .pegs'), out = [];
        for (const e of all) {
          if (box.contains(e)) e.scrollIntoView({ block: 'nearest' });
          const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, on = document.elementFromPoint(x, y);
          if (r.left < 0 || r.right > innerWidth + 1 || r.top < 0 || r.bottom > innerHeight + 1) out.push(['outside', e.textContent + e.className]);
          else if (e.matches('button, input, .st') && !(on && (e.contains(on) || on.contains(e) && on.matches('button')))) out.push(['covered', e.textContent + e.className, on?.className]);
          if (e.matches('button') && Math.min(r.width, r.height) < 30) out.push(['small', e.textContent + e.className, r.width, r.height]);
        }
        if (box.scrollHeight > box.clientHeight + 2) out.push(['scrolls', box.scrollHeight - box.clientHeight]);
        [...box.children].forEach((a, i, l) => l.slice(i + 1).forEach((b) => { const r = a.getBoundingClientRect(), s = b.getBoundingClientRect(); if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 1 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 1) out.push(['pegs over each other', i]); }));
        box.scrollTop = 0;
        const q = all.filter((e) => !box.contains(e)).map((e) => [e, e.getBoundingClientRect()]);
        if (box.offsetParent && box.children.length) q.push([box, box.getBoundingClientRect()]);
        q.forEach(([a, r], i) => q.slice(i + 1).forEach(([b, s]) => !a.contains(b) && !b.contains(a) && !(innerWidth > 1000 && a.matches('canvas')) && Math.min(r.right, s.right) - Math.max(r.left, s.left) > 3 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 3 && out.push(['over', a.textContent + a.className, b.textContent + b.className])));
        window.trouble = out; return !out.length; })()`); // prettier-ignore
      const t2 = await page.eval('JSON.stringify(trouble)');
      if (t2 !== '[]') log('     ' + t2);
      await shot(`maker-phone-${height}-${t}`);
    }
  }
  await page.send('Emulation.clearDeviceMetricsOverride');
  await wait(600);
  await tab('shape');
  // odd input stays text
  await page.eval(
    `{ const i = document.querySelector('.who'); i.value = '<i>Kiko'; i.dispatchEvent(new Event('input')); document.querySelector('.maker .hot').click(); }`,
  );
  await ok('Done: you are them', `game.you.who.id === 'me' && game.save.who === 'me' && game.save.me.name === '<i>Kiko' && game.mode === 'play' && !game.ui.open`); // prettier-ignore
  await ok('their numbers count in the simulation', `game.you.p.sig !== undefined && game.you.who.stats.aim > 6`);
  await page.eval(`game.you.a.pos.set(0, 0, 1); game.yaw = Math.PI + 2.6; run(1.2)`);
  await wait(600);
  await shot('maker-street');
  await page.eval(`ST.openSelect(game)`);
  await ok('back in the list, the last one, as text', `[...document.querySelectorAll('.names .nm')].at(-1).textContent === '<i>Kiko' && !document.querySelector('.names .nm i') && document.querySelector('.go button:nth-child(2)').textContent === 'Change'`); // prettier-ignore
  await wait(4000);
  await shot('maker-list');
  log(bad ? `${bad} BAD` : 'every check passed');
};
