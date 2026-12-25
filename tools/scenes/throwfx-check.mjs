// Numbers rather than pictures: is the preview true, are repeated and undone events handled, is any frame blank, what does it cost.
import { setup } from './throwfx-lib.mjs';
export default async ({ page, log }) => {
  await setup(page);
  // 1. what was drawn against what happened, over several aims and powers
  for (const [at, aim, p] of [
    ['0, 2', '-3.2, 4.2, -9', 0.45],
    ['0, 2', '-1, 3, -9', 0.9],
    ['2, 3', '6, 3, -9', 0.7],
    ['-2, 5', '-6, 2, -8', 0.62],
    ['0, 4', '0, 0, -3', 0.55],
  ])
    log(
      'truth ' +
        JSON.stringify(
          await page.eval(`(() => { stand(${at}); call(null); aimAt(${aim}); wind(${p}, [${aim}]);
      let want = null; const got = [], F = game.tfx, old = game.onHit; game.onHit = function (k, e) { if (k === game.you && k.st === 'fly' && e.v > 0.3) got.push([e.x, e.y, e.z, e.s]); return old.call(this, k, e); };
      const snap = () => { if (F.path.out && game.you.st === 'hand') want = F.path.out.hits.map((h) => [h.x, h.y, h.z, h.s]); };
      letgo(); go(1.9, snap); game.onHit = old;
      return want.slice(0, 3).map((w, i) => got[i] ? w[3] + '/' + got[i][3] + ' ' + (100 * Math.hypot(w[0] - got[i][0], w[1] - got[i][1], w[2] - got[i][2])).toFixed(1) + 'cm' : 'none') })()`),
        ),
    );
  // 2 and 3: the same event twice, and one taken back
  log(
    'events ' +
      JSON.stringify(
        await page.eval(`(() => { stand(0, 2); call(['mural']); fire(game.call); game.tfx.show.t[0].tier = 3; go(1 / 60); const F = game.tfx, W = F.world, n = () => W.pool.filter((m) => m.on).length;
    go(.8); const e = { slot: 0, type: 'throw', tick: 999999 }; const a = n(); F.begin(e); F.show.measure = ((o) => function (k) { const r = o.call(this, k); r.tier = 3; return r; })(F.show.measure); F.thrown(game.you); const b = n(); F.begin(e); F.thrown(game.you); const c = n();
    const cut = F.cut.e.on; F.undo(0, 'throw', 999999); go(.12); return { before: a, once: b, twice: c, cut, afterUndo: W.pool.filter((m) => m.on && m.key === '0:throw:999999').length, cutAfter: F.cut.e.on } })()`),
      ),
  );
  // 4 and 5: every frame of a full-ceremony shot really drawn, looked at, and timed
  for (const calm of ['off', 'on'])
    log(
      'frames calm=' +
        calm +
        ' ' +
        JSON.stringify(
          await page.eval(`(async () => { const { T } = await import('/js/tuning.js'); T.throwfx.calm = '${calm}'; stand(0, 2); call(['mural']); aimAt(-3.2, 4.2, -9);
      const F = game.tfx, R = game.R, gl = R.r.getContext(), px = new Uint8Array(4); let blank = 0, n = 0, imp = 0, cut = 0, held = 0, calls = 0, base = 1e9, up = 0, worst = 0; F.cut.last = -99;
      const u = F.update; F.update = function (dt) { const t = performance.now(); u.call(this, dt); const d = performance.now() - t; up += d; worst = Math.max(worst, d); };
      R.r.info.autoReset = false;
      const each = () => { R.r.info.reset(); R.render(1 / 60, game.focusBall); calls = Math.max(calls, R.r.info.render.calls); base = Math.min(base, R.r.info.render.calls); n++; let lo = 255, hi = 0; for (let i = 0; i < 12; i++) { gl.readPixels(gl.drawingBufferWidth * (.1 + .07 * i), gl.drawingBufferHeight * (.15 + (i * .37) % .7), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const l = px[0] + px[1] + px[2]; lo = Math.min(lo, l / 3); hi = Math.max(hi, l / 3); } if (hi - lo < 6) blank++; if (F.post.two > 0) imp++; if (F.post.held > 0) held++; if (F.cut.e.on) cut++; pilot0(); };
      const pilot0 = () => { const k = game.you, f = F.flight; if (k.st === 'fly' && f.hot && f.plan.in <= .03) { game.press({ code: 'Act' }); game.unpress({ code: 'Act' }); } };
      game.press({ code: 'Act' }); let g = 0; go(1, () => { each(); if (game.pw >= .62 && !g++) game.unpress({ code: 'Act' }); }); go(1.8, each); F.update = u; R.r.info.autoReset = true; T.throwfx.calm = 'system';
      return { frames: n, blank, impactFrames: imp, heldFrames: held, cutFrames: cut, drawCalls: [base, calls], updateMs: +(up / n).toFixed(2), worstMs: +worst.toFixed(1) } })()`),
        ),
    );
};
