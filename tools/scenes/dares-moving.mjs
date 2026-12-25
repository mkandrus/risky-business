// Can the dares that need moving or ringing things (bus, boat, bells) still be done? Counts random throws that do each one, from
// every standing spot, while the thing moves. TOWN=bangkok for the second pair. Compare two versions of the game with it.
export default async ({ page, log }) => {
  await page.play();
  const town = process.env.TOWN || 'valparaiso';
  if (town !== 'valparaiso')
    await page.eval(`(async()=>{ await game.travel('${town}'); await loaded(40000); game.persist=()=>{}; run(.5); return 1 })()`);
  log(town + ' ' + JSON.stringify(await page.eval(`(async () => {
    const S = await import('/js/shots.js'), { PLACES } = await import('/js/places.js'), G = game, cf = PLACES['${town}'], out = {};
    if (!G.you.data) G.you.equip(G.save.balls.at(-1));
    const spots = [...(cf.spots || []), ...(cf.homes || []), ...(cf.posts || [])].map((s) => (Array.isArray(s) ? { x: s[0], y: s.length > 2 ? s[1] : 0, z: s.at(-1) } : s));
    const ids = cf.dares.filter((d) => ['d7', 'd8', 'b7', 'b8'].includes(d[0]));
    const t0 = performance.now(); let moments = 0;
    for (const d of ids) out[d[0]] = { ways: 0, tries: 0, moments: 0, best: 0 };
    while (performance.now() - t0 < 38000) {
      run(1.1); moments++;
      for (const [id, , c] of ids) {
        const call = { hits: [], back: false, spin: false, jump: false, into: null, free: false, ...c }; let here = 0;
        for (const p of spots) {
          const g = S.solve(G.phys, G.place, G.movers, p, { x: p.x + .2, y: (p.y || 0) + 1.45, z: p.z }, G.you.spec(), { call, tries: 42, enough: 99 });
          let r; do r = g.next(); while (!r.done);
          out[id].tries += 42; out[id].ways += r.value.length; here += r.value.length; out[id].best = Math.max(out[id].best, r.value.length);
        }
        if (here) out[id].moments++;
      }
    }
    return { spots: spots.length, moments, out };
  })()`)));
};
