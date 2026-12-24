// How loud is it? The same throw at the same spots, a picture at every moment that has cues in it. Made for before and after sheets.
//   TOWN=valparaiso or snowhouse for one of them   LANDED=0 shows what somebody sees at their first catches
import { setup } from './throwfx-lib.mjs';
const SPOTS = {
  valparaiso: { at: [1.6, 0.7], aim: [1.6, 3, -6.3], pw: 0.45, hit: 'mural' },
  snowhouse: { at: [-15.6, -20.5], aim: [-22.3, 1.6, -18.7], pw: 0.45, hit: 'boards' },
};
export default async (o) => {
  for (const town of (process.env.TOWN || 'valparaiso,snowhouse').split(',')) await one(o, town);
};
async function one({ page, shot, log }, town) {
  const { at, aim, pw, hit } = SPOTS[town],
    say = (n, v) => log(n + ' ' + JSON.stringify(v)),
    pic = (n) => shot(`${town}-${n}`);
  await setup(page);
  if (town !== 'valparaiso') {
    await page.eval(`(async () => { await game.travel('${town}'); await loaded(60000); })()`);
    // already past the title: only a ball in the hand is missing
    const play = () =>
      page.eval(
        `(async () => { if (!game.you.data) game.you.equip(game.save.balls.at(-1)); game.tut = 0; game.persist = () => {}; run(.5); })()`,
      );
    await setup({ ...page, play });
  }
  await page.eval(`(() => { const G = game, k = G.you, f = G.tfx.flight, A = ${JSON.stringify(aim)};
    let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    G.save.stats.landed = ${+(process.env.LANDED ?? 9)};
    const look = () => { const c = G.R.cam.position, x = A[0] - c.x, y = A[1] - c.y, z = A[2] - c.z; G.yaw = Math.atan2(x, z); G.pitch = Math.atan2(y, Math.hypot(x, z)); };
    // walks to where the mark is and presses when it says so. No other help
    const pilot = () => { G.keys = {}; const m = f.plan; if (k.st !== 'fly' || !window.pilotOn) return;
      if (m.on && Math.hypot(m.x - k.p.x, m.z - k.p.z) > .2) { const w = Math.atan2(m.x - k.p.x, m.z - k.p.z) - G.yaw; G.keys = { KeyW: Math.cos(w) > .38, KeyS: Math.cos(w) < -.38, KeyA: Math.sin(w) > .38, KeyD: Math.sin(w) < -.38 }; }
      if (f.hot && m.in <= .03) { G.press({ code: 'Act' }); G.unpress({ code: 'Act' }); } };
    window.pilotOn = 1;
    window.until = (q, max) => { let n = 0; window.still = false; while (n++ < max * 60 && !q()) { if (k.st === 'hand' && G.charge >= 0) look(); pilot(); G.frame(1 / 60); } G.keys = {}; window.still = true; G.R.render(1 / 60, G.focusBall); return n; };
    window.ready = (c) => { call(c); stand(${at}); aimAt(...A); };
    window.windup = (p) => { G.press({ code: 'Act' }); until(() => G.pw >= p, 3); };
    window.state = () => ({ st: k.st, pw: +G.pw.toFixed(2), in: +f.plan.in.toFixed(2), t: +f.plan.t.toFixed(2), on: f.plan.on, n: k.b.n, grade: k.grade, shown: G.tfx.world.pool.filter((m) => m.on).length }); })()`);
  const part = process.env.PART; // 'throw' or 'horse' for only that half
  if (part !== 'horse') {
    // an ordinary throw
    await page.eval(`ready(null); windup(${pw})`);
    say('aim', await page.eval('state()'));
    await pic('1-aim');
    await page.eval(`game.unpress({ code: 'Act' }); until(() => game.you.st === 'fly', 1); until(() => 0, .05)`);
    await pic('2-release');
    await page.eval(`until(() => 0, .3)`);
    say('flight', await page.eval('state()'));
    await pic('2b-flight');
    await page.eval(`until(() => game.you.b.n > 0 || game.you.st !== 'fly', 3); until(() => 0, .05)`);
    say('bounce', await page.eval('state()'));
    await pic('3-bounce');
    await page.eval(
      `until(() => (game.tfx.flight.plan.in >= 0 && game.tfx.flight.plan.in < .6) || game.you.st !== 'fly', 3)`,
    );
    say('coming', await page.eval('state()'));
    await pic('4-coming');
    await page.eval(`until(() => game.tfx.flight.hot || game.you.st !== 'fly', 3)`);
    say('now', await page.eval('state()'));
    await pic('5-now');
    await page.eval(`until(() => game.you.st !== 'fly', 2); until(() => 0, .07)`);
    say('caught', await page.eval('state()'));
    await pic('6-catch');
    // the same one, and nobody catches it
    await page.eval(
      `until(() => 0, 1); pilotOn = 0; ready(null); windup(${pw}); game.unpress({ code: 'Act' }); until(() => game.you.st === 'fly', 1); until(() => game.you.st !== 'fly', 6); until(() => 0, .2)`,
    );
    say('missed', await page.eval('state()'));
    await pic('7-miss');
    // called
    await page.eval(`until(() => 0, 1); pilotOn = 1; ready(['${hit}']); windup(${pw})`);
    await pic('8-called');
    await page.eval(
      `game.unpress({ code: 'Act' }); until(() => game.you.st === 'fly', 1); until(() => game.you.b.n > 0 || game.you.st !== 'fly', 3); until(() => 0, .05)`,
    );
    await pic('9-called-hit');
  }
  if (part === 'throw') return;
  // a match: their throw, and then your turn to copy one
  await page.eval(`until(() => game.you.st !== 'fly', 3); until(() => 0, 1); pilotOn = 0; call(null); stand(${at}); game.startMatch([game.juno || game.teo || game.kids.find((k) => k !== game.you)]); until(() => game.match.wait <= 0, 8);
    game.beginSet(1); until(() => { const c = game.match?.cur; return c && c !== game.you && c.st === 'fly'; }, 60); { const c = game.match.cur, q = c.ball.position, e = game.R.cam.position; game.yaw = Math.atan2(q.x - e.x, q.z - e.z); } until(() => 0, .4)`);
  const who =
    '({ mode: game.mode, phase: game.match?.phase, mine: game.match?.cur === game.you, st: game.match?.cur?.st, call: game.match?.call?.hits })';
  say('theirs', await page.eval(who));
  await pic('a-horse-theirs');
  await page.eval(`{ const m = game.match, s = game.you.p; m.phase = 'copy'; m.queue = []; m.call = { hits: ['${hit}'], back: false, spin: false, air: false, jump: false, into: null, sac: false, free: false }; m.spot = { x: ${at[0]}, y: 0, z: ${at[1]} }; game.turn(m.players[0]); }
    until(() => game.you.st === 'hand' && game.match.wait <= 0, 4); until(() => 0, 2.8); stand(${at}); aimAt(${aim}); windup(${pw})`);
  say('mine', await page.eval(who));
  await pic('b-horse-mine');
}
