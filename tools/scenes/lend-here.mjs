// HORSE on one computer: a set shot with each of the moves, two kids copy it with the setter's move and trick, and everybody has their own again.
// Then two people at one computer: the same numbers for everybody while the match lasts.
//   MOVES=zip,wall node tools/look.mjs tools/scenes/lend-here.mjs --out previews/look/lend-here
import { setup } from './throwfx-lib.mjs';
const only = process.env.MOVES?.split(',');
export default async ({ page, shot, log }) => {
  await setup(page);
  await page.eval(`(async () => {
    const G = game; window.S = await import('/js/sim/signature.js'); window.N = await import('/js/sim/loan.js'); window.B = (await import('/js/sim/state.js')).EVEN;
    window.stamps = []; const st = G.ui.stamp; G.ui.stamp = function (a, b, ...r) { stamps.push(a); return st.call(this, a, b, ...r); };
    window.nums = (k) => JSON.stringify({ ...N.numbersOf(k.p, k.b), meter: k.p.meter });
    window.until = (s, f) => { for (let t = 0; t < s; t += 0.1) { go(0.1); if (f()) return true; } return false; };
    window.fired = []; const b0 = G.tfx.begin; G.tfx.begin = function (e, s) { if (/^sig(throw)?$/.test(e.type)) fired.push(e.slot + e.type); return b0.call(this, e, s); };
    window.setShot = (id) => {
      const G = game, k = G.you, m = G.match; m.phase = 'set'; G.beginSet(0); go(0.3); m.wait = 0;
      stand(0, 1.5); k.p.sig = S.sigIndex(id); k.p.meter = id ? 1 : 0; call(['mural']); m.call = G.call; aimAt(1, 3, -7); fired.length = 0; stamps.length = 0;
      if (id) { G.press({ code: 'KeyR' }); go(0.05); G.unpress({ code: 'KeyR' }); }
      wind(0.55, [1, 3, -7]); letgo(); go(id === 'rewind' ? 0.95 : 0.45); // Rewind before the bounce is no shot at all
      const flew = k.st;
      if (id && k.b.sigR) { G.press({ code: 'KeyR' }); go(1 / 60); G.unpress({ code: 'KeyR' }); }
      // I am where it comes down, as somebody who can catch would be: the kids are told that place
      let met = false;
      for (let t = 0; t < 5 && !k.done; t += 1 / 60) {
        go(1 / 60);
        if (k.st !== 'fly' || !k.judge.ready || k.b.vy > 0 || k.b.y - k.a.pos.y > 1.3) continue;
        k.a.pos.x = k.p.x = k.b.x; k.a.pos.z = k.p.z = k.b.z + 0.3; k.judge.fail = null; met = true; G.result(k, true, 'test');
      }
      return { flew, met, use: m.use, how: !!m.how, presses: m.how?.log.filter((q) => q.b).length, phase: m.phase };
    };
  })()`);
  await page.eval(`game.startMatch([game.juno, game.teo]); go(4)`);
  // a move named twice is played twice. The tool gives up after 4 minutes, so all of them need two runs
  for (const id of ['', ...(await page.eval(`S.SIGS.slice(1).map((s) => s.id)`))]) {
    for (let n = only ? only.filter((q) => q === (id || 'none')).length : 1; n > 0; n--) {
      const o = await page.eval(`(() => {
      const G = game, m = G.match, own = [G.juno, G.teo].map(nums), set = setShot('${id}'), out = [];
      for (const p of m.players) p.letters = 0;
      for (const k of [G.juno, G.teo]) {
        if (!until(12, () => m.phase === 'copy' && m.cur === k)) { out.push('no turn'); continue; }
        go(0.1); const n = N.numbersOf(k.p, k.b), full = k.p.meter, lent = !!k.p.lent, stats = JSON.stringify(Object.values(n).slice(0, 7)) === JSON.stringify(Object.values(JSON.parse(own[k === G.juno ? 0 : 1])).slice(0, 7));
        fired.length = 0; let ok = null; const r0 = G.result; G.result = function (kk, y, why) { if (kk === k && ok === null) ok = y ? 'made' : why; return r0.apply(this, arguments); };
        until(20, () => ok !== null); G.result = r0;
        out.push({ sig: n.sig === (m.use?.sig ?? n.sig), kind: n.kind === m.use?.kind, full, lent, stats, ok, fired: fired.join(' ') });
      }
      until(6, () => m.phase === 'set'); go(0.1);
      return { set, out, back: [G.juno, G.teo].map(nums).every((v, i) => v === own[i]), said: stamps.filter((s) => / gets: /.test(s)) };
    })()`);
      log((id || 'none') + ' ' + JSON.stringify(o));
      if (id === 'giant') await shot('after-giant');
    }
  }
  log(
    'two people: ' +
      JSON.stringify(
        await page.eval(`(() => {
    const G = game; G.dropMatch(); go(0.3); G.youAre(); const own = G.kids.map(nums), ball = G.you.data;
    G.startMatch([G.juno], [{ name: 'A', who: 'p07', set: {}, ball }, { name: 'B', who: 'p09', set: {}, ball }]); go(4);
    const same = (k) => { const n = N.numbersOf(k.p, k.b); return Object.keys(B).every((q) => n[q] === B[q]); }, r = { equal: same(G.you) && same(G.juno), tall: [G.you.p.tall] };
    const set = setShot('zip'); r.after = set.phase; until(8, () => G.match.phase === 'copy' && G.match.cur === G.you && !G.match.pass); go(0.2);
    r.tall.push(G.you.p.tall); r.copier = same(G.you) === (G.match.use.lvl === 0.5) && G.you.p.sig === S.sigIndex('zip') && G.you.p.meter === 1; r.said = stamps.filter((s) => /get/.test(s));
    G.dropMatch(); go(0.3); r.back = G.kids.slice(0, 2).every((k) => !k.p.lent && k.p.o_arm === 0); r.whole = nums(G.you) === own[0];
    return r;
  })()`),
      ),
  );
  await shot('end');
  log('errors ' + JSON.stringify(page.errors));
};
