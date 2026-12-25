// everything a review needs, in one import: loads the game like a player does, then takes the sheets
export async function go(place = 'valparaiso', only) {
  for (let i = 0; i < 150 && !window.game; i++) await new Promise((r) => setTimeout(r, 100));
  await import('/autoplay.js');
  await import('/review.js');
  const load = await loaded(40000);
  document.querySelector('#go')?.click();
  game.save.tut = 1;
  game.ui.sheet('');
  if (game.place.name !== place) {
    await demoBall({ name: 'Pickle', bond: 32 });
    await game.travel(place, { direct: true });
    await loaded(40000);
    game.ui.sheet('');
  }
  if (!game.you.data) await demoBall({ name: 'Pickle', bond: 32 });
  game.persist = () => {};
  return { load, sheets: await reviewAll(place, only) };
}
// Watches the scout find shots while a stand-in player tries them: m.scoutTest(3), then read window.scoutLog
export async function scoutTest(shots = 3, max = 60) {
  const G = window.game,
    log = (window.scoutLog = []);
  G.tut = 0;
  for (let n = 0; n < shots; n++) {
    const t0 = G.t;
    for (let i = 0; i < max * 2 && !G.found; i++) {
      run(0.5);
      if (i % 4 === 3) await new Promise((r) => setTimeout(r));
    }
    const S = G.scout;
    if (!G.found) {
      log.push(['none', S?.st, S?.res?.length]);
      continue;
    }
    const o = {
      sec: Math.round(G.t - t0),
      shot: S.call.hits.join('>'),
      risk: S.r,
      open: +S.open.toFixed(2),
      kid: S.did,
      tries: S.n,
      at: [+S.spot.x.toFixed(1), +S.spot.z.toFixed(1)],
    };
    run(2.5);
    o.side = +Math.hypot(S.k.a.pos.x - S.spot.x, S.k.a.pos.z - S.spot.z).toFixed(1);
    const put = () => G.you.a.pos.set(S.spot.x, S.spot.y, S.spot.z);
    put();
    G.keys = {};
    run(0.4);
    o.near = G.near?.id;
    G.press({ code: 'KeyE' });
    o.taken = G.taken;
    const c0 = G.save.coins;
    let tr = 0;
    for (; tr < 6 && G.scout === S; tr++) {
      put();
      if (toss1({ hits: S.call.hits }) === 'none') {
        o.none = 1;
        break;
      }
      fly(6);
      run(0.3);
      await new Promise((r) => setTimeout(r));
    }
    o.myTries = tr;
    o.paid = G.save.coins - c0;
    if (G.scout === S) G.scoutNext(1);
    log.push(o);
  }
  log.push('done');
}
