// The dares that need the running game (bus, bells, boat, a guard's hat), really done by the two smallest, p14 and p07, with an ordinary 9 cm ball:
// a throw that looks right for the ball alone is then played with the whole simulation, their own legs and hands, and human mistakes
// (assets-src/range.mjs). A guard stands still while the ball flies, and whether he saw it is not asked.
// DARE=d8 TRIES=3000: only this one, and so many throws from each place (a small far thing needs many)
//   TOWN=bangkok SECS=60 node tools/look.mjs tools/scenes/dares-small.mjs
import fs from 'node:fs';
import { person } from '../../assets-src/players.test.mjs';
const src = fs.readFileSync(new URL('../../assets-src/range.mjs', import.meta.url), 'utf8');
export default async ({ page, log }) => {
  await page.play();
  const town = process.env.TOWN || 'valparaiso',
    who = Object.fromEntries(['p14', 'p07'].map((w) => [w, person(w)]));
  if (town !== 'valparaiso')
    await page.eval(
      `(async()=>{ await game.travel('${town}'); await loaded(40000); game.persist=()=>{}; run(.5); return 1 })()`,
    );
  const o = await page.eval(`(async () => {
    const code = ${JSON.stringify(src)}.replaceAll("'../game/js/", "'" + location.origin + "/js/"),
      { Range } = await import(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))),
      S = await import('/js/shots.js'), { PLACES } = await import('/js/places.js'), { handHigh } = await import('/js/sim/throw.js'),
      { PF, BF } = await import('/js/sim/state.js'), { numbersOf } = await import('/js/sim/loan.js'), { fit } = await import('/js/sim/throw.js');
    const G = game, cf = PLACES['${town}'], who = ${JSON.stringify(who)}, out = {}, spots = ${process.env.DARE === 'd8'} ? [[3.8, -5.2], [3.4, -1.2]] /* in front of the church */ : [...cf.spots, ...cf.homes, ...(cf.posts || [])],
      ball = fit({ ...BF, r: 0.045, e: 0.88, ex: 0.6 }), t0 = performance.now(), dares = cf.dares.filter((d) => ${JSON.stringify(process.env.DARE?.split(',') || ['d7', 'd8', 'b7', 'b8', 'r6'])}.includes(d[0]));
    for (const [id] of dares) for (const w in who) out[id + ' ' + w] = { tried: 0, paper: 0, clean: 0, best: 0, from: '' };
    let moments = 0;
    while (performance.now() - t0 < ${process.env.SECS || 60} * 1000) {
      run(1.1); moments++;
      for (const [id, , c] of dares) for (const w in who) {
        const P = who[w], q = out[id + ' ' + w], call = { hits: [], back: false, spin: false, jump: false, into: null, ...c },
          me = { ...numbersOf({ ...PF }, ball), ...P.stats, tall: P.height, sig: 0 };
        if (q.best >= 40) continue;
        for (const [n, [x, z, f = 0]] of spots.entries()) {
          let seed = 1 + moments * 100 + n; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
            spot = { x, y: G.phys.ground(x, f + 1.5, z), z },
            g = S.solve(G.phys, G.place, G.movers, spot, { x, y: spot.y + handHigh(P.height), z }, { ...ball, sArm: P.stats.arm, sAim: P.stats.aim, sSpin: P.stats.spin }, { call, tries: ${+(process.env.TRIES || 42)}, enough: 99, rnd });
          let r; do r = g.next(); while (!r.done);
          q.tried += ${+(process.env.TRIES || 42)}; q.paper += r.value.length;
          if (!r.value.length) continue;
          const R = new Range(G.phys, { place: G.place, cf, spot, call });
          R.ph.movers.push(...G.phys.movers.filter((m) => /^guard/.test(m.id)));
          for (const s of r.value.slice(0, 3)) {
            const p = { t: G.phys.now, aim: s.aim, power: s.power, lob: s.lob ? 1 : 0, back: 0, use: 0, at: 1e9, ab: 1e9, abH: 1 };
            p.got = R.quick(me, p);
            if (!p.got || !R.attempt(me, p, -1)) continue;
            q.clean++;
            let k = 0; for (let j = 0; j < 40; j++) k += R.attempt(me, p, j) ? 1 : 0;
            if ((k * 100) / 40 > q.best) { q.best = (k * 100) / 40; q.from = x.toFixed(1) + ', ' + z.toFixed(1); }
          }
        }
      }
    }
    return { moments, r: ball.r, out };
  })()`);
  log(`${town}: ${o.moments} moments, ball ${(o.r * 200).toFixed(1)} cm across`);
  for (const [k, q] of Object.entries(o.out))
    log(
      `  ${k}: ${q.tried} throws tried, ${q.paper} right for the ball, ${q.clean} really done with a clean hand; best one ${q.best}% with human mistakes, from ${q.from}`,
    );
  if (page.errors.length) log('ERRORS ' + JSON.stringify(page.errors));
};
