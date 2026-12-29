// The shared world with no server of ours at all: public relays introduce the two windows. Needs the internet, and nobody else in that world.
//   NET=0 node tools/look.mjs tools/scenes/net-relays.mjs --size 1200x400 --out previews/look/net-relays
export default async ({ page, log }) => {
  const ok = (n, v, x = '') => log((v ? 'ok    ' : 'FAIL  ') + n + ' ' + x);
  await page.goto('/css/style.css');
  await page.eval(`document.head.innerHTML = '<style>body{margin:0;display:flex}iframe{border:0;width:50%;height:100vh}</style>';
    document.body.innerHTML = '<iframe id="A"></iframe><iframe id="B"></iframe>'; 1`);
  for (const w of ['A', 'B']) {
    await page.eval(
      `document.querySelector('#${w}').src = '/'; window.${w} = document.querySelector('#${w}').contentWindow; 1`,
    );
    await page.until(`!!${w}.game && ${w}.document.querySelector('#load')?.classList.contains('gone')`, 90000);
    await page.eval(`(async () => { const w = ${w}; w.game.save.who = 'p01'; w.game.persist = () => {};
      const T = await w.eval("import('/js/net/transport.js')"), real = w.fetch;
      w.fetch = (u, ...a) => (/online/.test(u) && /github/.test(u) ? Promise.reject(new Error('off')) : real.call(w, u, ...a)); // the online server is off
      const L = await w.eval("import('/js/net/lobby.js')"); w.lob = L.lobby(); w.game.save.netKind = "free"; w.lob.name = 'Test ${w}'; await w.lob.open(); })()`);
  }
  ok('relays are found', (await page.eval('A.lob.state().way')) === 'relays', await page.eval('A.lob.state().way'));
  for (const w of ['A', 'B']) {
    const t = Date.now();
    await page.eval(`sessionStorage.clear(); ${w}.lob.act.world(); 1`);
    await page.until(`${w}.lob.net?.session?.ready && ${w}.lob.net.session.cur > 30`, 60000).catch((e) => log('' + e));
    log(w + ' is in after ' + (Date.now() - t) / 1000 + ' s');
  }
  const s = await page.eval(
    '[A, B].map((w) => [w.lob.room?.hosting, w.lob.room?.people.length, w.lob.s.error, w.lob.net?.session?.stats.desync])',
  );
  ok('both are in the same world', s.every((q) => q[1] === 2) && s.filter((q) => q[0]).length === 1, JSON.stringify(s));
};
