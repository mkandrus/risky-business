// Can the kids copy every move? Set shots that somebody really made (node assets-src/lend.test.mjs kids 3 previews/kids.json), copied by both kids.
// They miss on purpose now and then (skill, slip): that is off here, so that a miss means their plan was bad.
// NTH=24,31: only these of the list. TRACE=1: also where they and the ball were, four times a second
//   MOVES=portal,bubble node tools/look.mjs tools/scenes/lend-kids.mjs --out previews/look/lend-kids
import fs from 'node:fs';
import { setup } from './throwfx-lib.mjs';
const only = process.env.MOVES?.split(','),
  from = +(process.env.FROM || 0);
export default async ({ page, log }) => {
  const list = JSON.parse(fs.readFileSync(new URL('../../previews/kids.json', import.meta.url), 'utf8'));
  await setup(page);
  await page.eval(`(() => { window.until = (s, f) => { for (let t = 0; t < s; t += 0.1) { go(0.1); if (f()) return true; } return false; };
    game.startMatch([game.juno, game.teo]); go(4); })()`);
  for (const [n, q] of list.entries()) {
    if (n < from || (process.env.NTH && !process.env.NTH.split(',').includes(String(n)))) continue;
    if (only && !only.includes(q.id)) continue;
    const o = await page.eval(`(async () => {
      const { Judge } = await import('/js/shots.js'), G = game, m = G.match, k = G.you, q = ${JSON.stringify(q)}, out = [], rnd = Math.random;
      for (const p of m.players) p.letters = 0;
      m.phase = 'set'; G.beginSet(0); go(0.3); m.wait = 0;
      // as if I had just thrown and caught it
      G.call = m.call = k.call = { ...q.call }; k.judge = new Judge(q.call); k.done = false; k.st = 'hand'; k.did ||= {};
      k.from = { x: q.spot.x, y: q.spot.y, z: q.spot.z, sim: { ...k.b }, log: q.log, use: q.use, how: q.how, pose: G.phys.movers.filter((o) => !o.crew).map((o) => ({ m: o, at: o.pose(q.t) })) };
      const { x, y, z } = k.a.pos; k.a.pos.set(q.end.x, q.end.y, q.end.z); k.b.tt = q.tt; G.result(k, true, 'test'); k.a.pos.set(x, y, z); k.b.tt = 0;
      for (const c of [G.juno, G.teo]) {
        if (!until(12, () => m.phase === 'copy' && m.cur === c)) { out.push('no turn'); continue; }
        const skill = c.skill; c.skill = 0; let ok = null; const r0 = G.result; G.result = function (a, y, why) { if (a === c && ok === null) ok = y ? 'made' : why; return r0.apply(this, arguments); };
        // a miss says why: did the ball do the call, how near did they get to it after that, how far were they from where they meant to catch it
        let near = 99, far = 99, ready = false, hits = [], tr = [], at = 0; const t0 = m.phase;
        until(80, () => { if (c.goal === 'wind') window.sure = c.trick?.sure; c.butter = false;
          const s = c.sim;
          if (${!!process.env.TRACE} && (c.trick || c.goal === 'think') && ok === null && (at += 0.1) > (c.goal === 'think' ? 1.9 : 0.24)) { at = 0; const v = (o) => o ? [o.x, o.y, o.z].map((e) => (+e || 0).toFixed(1)).join(' ') : '-'; tr.push([c.goal, c.st, c.late?.toFixed(1), s ? s.tt?.toFixed(2) : '', 'me', v(c.a.pos), 'ball', v(s || c.b), 'to', v(c.plan), 'sig', c.b.sig, c.b.sigR].join(' ')); }
          if (c.st === 'fly' && s && !c.pend) { const j = c.judge; hits = j?.events?.slice(-6).map((e) => e.s || e) || hits; if (j?.ready) { ready = true; const P = G.reachOf(c); near = Math.min(near, Math.hypot(s.x - P.x, s.y - P.y, s.z - P.z)); }
            const w = c.trick?.got; if (w) far = Math.min(far, Math.hypot(w.x - c.a.pos.x, w.z - c.a.pos.z)); }
          return ok !== null; }); G.result = r0; c.skill = skill;
        if (tr.length) out.push('\\n' + 'spot ' + JSON.stringify(c.spot) + ' got ' + JSON.stringify(c.trick?.got) + '\\n' + tr.join('\\n') + '\\n');
        if (ok !== 'made') ok += ' (' + (ready ? 'did the call, nearest ' + near.toFixed(2) + ' m' : 'not the call') + ', ' + far.toFixed(1) + ' m from the plan, plan ' + c.trick?.got?.t?.toFixed(2) + ' s, hits ' + hits + ')';
        out.push(ok + ' ' + (window.sure ?? 'as seen')); window.sure = undefined;
      }
      until(6, () => m.phase === 'set');
      return out.join(', ');
    })()`);
    log(`${q.id} by ${q.who} ${q.call.hits.join(' ')}: ${o}`);
  }
  log('errors ' + JSON.stringify(page.errors));
};
