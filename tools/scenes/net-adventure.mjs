// Adventure with friends, in three real windows at an online server on this computer. The third has no straight way to anybody.
//   node tools/look.mjs tools/scenes/net-adventure.mjs --size 1500x420 --out previews/look/net-adventure
import { spawn } from 'node:child_process';
import net from 'node:net';
export default async ({ page, shot, log, wait }) => {
  const port = await new Promise((r) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => r(p));
    });
  });
  const srv = spawn(process.execPath, ['online.mjs', '--local'], { env: { ...process.env, PORT: port }, stdio: 'ignore' }); // prettier-ignore
  let bad = 0;
  const ok = (n, v, x = '') => (v || bad++, log((v ? 'ok    ' : 'FAIL  ') + n + ' ' + x));
  const E = (s) => page.eval(s);
  const till = (s, ms = 20000) => page.until(s, ms).then(() => true, () => false); // prettier-ignore
  try {
    await page.goto('/css/style.css');
    await E(`localStorage.setItem('risky-online', 'http://127.0.0.1:${port}');
      document.head.innerHTML = '<style>body{margin:0;background:#000;display:flex;gap:4px}iframe{border:0;width:33%;height:100vh}</style>';
      document.body.innerHTML = '<iframe id="A"></iframe><iframe id="B"></iframe><iframe id="C"></iframe>'; 1`);
    for (const w of ['A', 'B', 'C']) {
      await E(`document.querySelector('#${w}').src = '/?detail=light'; window.${w} = document.querySelector('#${w}').contentWindow; 1`); // prettier-ignore
      await page.until(`!!${w}.game && ${w}.document.querySelector('#load')?.classList.contains('gone')`, 90000);
      await E(`(async () => {
        const w = ${w}, m = await w.eval("import('/js/ball.js')"), b = Object.assign(m.rollBall(5 + 'ABC'.indexOf('${w}'), 'Chile'), { name: 'Ball ${w}', id: 'x${w}', state: 'pocket', bond: 40 });
        Object.assign(w.game.save, { balls: [b], tut: 1, who: 'p0' + (1 + 'ABC'.indexOf('${w}')) }); w.game.save.stats.landed = 9; w.game.tut = 0; w.game.persist = () => {}; w.game.you.equip(b);
        w.errs = []; w.addEventListener('error', (e) => w.errs.push(e.message)); w.addEventListener('unhandledrejection', (e) => w.errs.push(String(e.reason?.stack || e.reason)));
        if ('${w}' === 'C') { const T = await w.eval("import('/js/net/transport.js')"); T.RtcLink.prototype.hear = async () => {}; }
        const L = await w.eval("import('/js/net/lobby.js')"); w.lob = L.lobby(); w.lob.name = 'Player ${w}'; await w.lob.open();
      })()`);
    }
    await shot('0-door');
    for (const w of ['A', 'B', 'C']) {
      const t = Date.now();
      await E(`sessionStorage.clear(); ${w}.lob.act.world(); 1`);
      ok(`${w} is in, in a street of their own`, await till(`${w}.lob.party && ${w}.game.mode === 'play' && !${w}.game.net`, 40000), (Date.now() - t) / 1000 + ' s ' + (await E(`${w}.lob.s.error`))); // prettier-ignore
    }
    ok('everybody sees the other two', await till(`[A, B, C].every((w) => w.lob.party.mates.size === 2)`), await E(`[A, B, C].map((w) => w.lob.party.mates.size).join()`)); // prettier-ignore
    // B walks up to A
    const put = (w, dx, dz) => `(() => { const a = A.game.you.a.pos, g = ${w}.game, k = g.you; k.a.pos.set(a.x + ${dx}, a.y, a.z + ${dz}); g.place1(k); g.yaw = Math.atan2(-${dx}, -${dz}); 1; })()`; // prettier-ignore
    await E(put('B', 1.2, 0.6));
    await E(put('C', -1.6, 1.4));
    await wait(1500);
    const gap = await E(`(() => { const m = A.lob.party.mates.get(B.lob.room.slot).a.pos, p = B.game.you.a.pos; return Math.hypot(m.x - p.x, m.z - p.z); })()`); // prettier-ignore
    ok('A sees B where B is', gap < 0.1, gap.toFixed(3) + ' m');
    ok('a ball bounces off a friend', await E(`A.game.phys.movers.some((m) => m.id === 'mate' + B.lob.room.slot)`));
    await shot('1-together');
    // ---------- a ball that lies somewhere ----------
    await E(`(() => { const g = A.game, k = g.you, p = k.a.pos; g.press({ code: 'x' }); k.st = 'loose'; k.a.hold = 0; k.look = { t: 0, asked: 0, point: 0, from: p.clone() };
      const x = p.x + 3.4, z = p.z + 2.6; Object.assign(k.b, { x, z, y: g.phys.ground(x, p.y + 1, z, 0, 'crew') + k.b.r, vx: 0, vy: 0, vz: 0 }); k.rest = k.b; k.lay(); 1; })()`); // prettier-ignore
    ok('A is looking for it', await till(`A.game.searching(A.game.you) && B.lob.party.where(A.lob.room.slot).do === 'look'`), await E(`JSON.stringify(B.lob.party.where(A.lob.room.slot))`)); // prettier-ignore
    await E(put('B', 3.0, 2.3));
    ok('B can pick it up', await till(`!!B.lob.party.near()`, 5000), await E(`B.lob.party.hints().join()`));
    await wait(400);
    await shot('2-found');
    await E(`B.game.press({ code: 'KeyE' }); 1`);
    ok('A hears who has it', await till(`A.lob.party.held?.slot === B.lob.room.slot`, 5000));
    ok('and B can throw it back', await till(`B.lob.party.near()?.has`, 5000), await E(`B.lob.party.hints().join()`));
    await wait(500);
    await shot('3-carried');
    await E(put('B', 0.5, 0.3));
    ok('walking up to A gives it back', await till(`A.game.you.st === 'hand'`, 6000), await E(`A.game.you.st`));
    ok('and A says thank you', await till(`/Thank you/i.test(B.document.querySelector('#stamp').textContent)`, 4000), await E(`B.document.querySelector('#stamp').textContent + ' / ' + A.document.querySelector('#stamp').textContent`)); // prettier-ignore
    // ---------- a match ----------
    await E(put('B', 1.1, 0.5));
    ok('B can be challenged', await till(`A.lob.party.hints().some((h) => /Challenge/.test(h))`, 6000), await E(`A.lob.party.hints().join()`)); // prettier-ignore
    await E(`A.game.press({ code: 'KeyE' }); 1`);
    await shot('4-challenge');
    await E(`A.document.querySelector('#sheet [data-a=horse]').click(); 1`);
    ok('B is asked', await till(`!!B.lob.party.duel.asked`, 5000), await E(`B.lob.party.hints().join()`));
    await E(`B.game.press({ code: 'KeyE' }); 1`);
    ok('the match begins for both', await till(`[A, B].every((w) => w.game.net?.session?.ready && w.game.net.rule.turn >= 0)`, 20000), await E(`JSON.stringify([A, B].map((w) => [!!w.game.net, w.game.net?.rule]))`)); // prettier-ignore
    await wait(2500);
    await shot('5-match');
    ok('C goes on, and sees that they play', await E(`!C.game.net && C.lob.party.where(A.lob.room.slot).do === 'match' && C.lob.party.mates.size === 2`)); // prettier-ignore
    await E(`B.lob.party.duel.stop(); 1`);
    ok('it ends for both, and everybody is back', await till(`[A, B].every((w) => !w.game.net && w.game.you.st === 'hand' && w.lob.party.mates.size === 2 && w.game.rules.lose)`, 12000), await E(`JSON.stringify([A, B].map((w) => [!!w.game.net, w.game.you.st, w.lob.party.mates.size, w.game.you.data?.name]))`)); // prettier-ignore
    // ---------- gone for good, and other towns ----------
    await E(`(() => { const g = A.game, d = g.you.data; A.lob.party.lost(d, 'over'); 1; })()`);
    ok('the others hear that a ball is lost', await till(`/lost Ball A/.test(C.document.querySelector('#say').textContent)`, 4000), await E(`C.document.querySelector('#say').textContent`)); // prettier-ignore
    await E(`B.game.travel('bangkok', { direct: true }); 1`);
    ok('B is in another town, and still in the room', await till(`B.game.place.name === 'bangkok' && A.lob.party.where(B.lob.room.slot)?.at === 'bangkok' && A.lob.party.mates.size === 1`, 60000)); // prettier-ignore
    await E(`A.lob.party.page(); 1`);
    await wait(500);
    await shot('6-friends');
    log(await E(`A.document.querySelector('.friends').innerText.replace(/\\n+/g, ' | ')`));
    await E(`A.game.closeSheet(); A.lob.act.leave(); 1`);
    ok('the host leaves: B and C stay together, A plays on alone', await till(`B.lob.room?.hosting !== C.lob.room?.hosting && B.lob.room.people.length === 2 && C.lob.room.people.length === 2 && !A.lob.party && A.game.mode === 'play' && !A.game.net`, 20000), await E(`JSON.stringify([B, C].map((w) => [w.lob.room?.hosting, w.lob.room?.people.length]))`)); // prettier-ignore
    await E(`C.game.travel('bangkok', { direct: true }); 1`);
    ok('and meet in Bangkok', await till(`C.game.place.name === 'bangkok' && [B, C].every((w) => w.lob.party.mates.size === 1)`, 60000)); // prettier-ignore
    await wait(800);
    await shot('7-bangkok');
    const errs = await E(`JSON.stringify([A.errs, B.errs, C.errs])`);
    ok('no errors', errs === '[[],[],[]]', errs.slice(0, 1500));
    log(bad ? bad + ' FAILED' : 'ADVENTURE TOGETHER OK');
  } finally {
    srv.kill();
  }
};
