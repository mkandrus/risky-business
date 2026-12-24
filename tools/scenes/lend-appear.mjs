// A shot set in the back lane, where a computer player gets stuck on the way (assets-src/ways.mjs). They turn up out of sight and walk the rest.
// A strip of pictures, and every jump with where it was on the screen. The setter stands at the spot and looks at it: the hardest case. Then the
// same with the setter turned round, so that they could appear in front of them.   node tools/look.mjs tools/scenes/lend-appear.mjs --out previews/look/appear
import fs from 'node:fs';
import { setup } from './throwfx-lib.mjs';
export default async ({ page, shot, log }) => {
  const list = JSON.parse(fs.readFileSync(new URL('../../previews/kids.json', import.meta.url), 'utf8')),
    q = list.find((o) => o.spot.y < -3 && o.spot.y > -8);
  await setup(page);
  await page.eval(`(() => { window.until = (s, f) => { for (let t = 0; t < s; t += 0.05) { go(0.05); if (f()) return true; } return false; };
    game.startMatch([game.juno, game.teo]); go(4); })()`);
  for (const turn of [0, Math.PI]) {
    await page.eval(`(async () => {
      const { Judge } = await import('/js/shots.js'), { THREE } = await import('/js/render.js'), G = game, m = G.match, k = G.you, q = ${JSON.stringify(q)};
      for (const p of m.players) p.letters = 0;
      m.phase = 'set'; G.beginSet(0); go(0.3); m.wait = 0;
      G.juno.a.pos.set(0, 0, 1); G.place1(G.juno);
      G.call = m.call = k.call = { ...q.call }; k.judge = new Judge(q.call); k.done = false; k.st = 'hand'; k.did ||= {};
      k.from = { x: q.spot.x, y: q.spot.y, z: q.spot.z, sim: { ...k.b }, log: q.log, use: q.use, how: q.how, pose: [] };
      k.a.pos.set(q.spot.x, q.spot.y, q.spot.z + 3); G.place1(k); k.b.tt = q.tt; G.yaw = Math.PI + ${turn}; G.pitch = -0.1; G.result(k, true, 'test');
      const where = (v) => { const p = new THREE.Vector3(v.x, v.y + 0.9, v.z).project(G.R.cam); return p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.15 ? 'on screen at ' + p.x.toFixed(2) + ', ' + p.y.toFixed(2) : 'off screen'; };
      window.jumps = []; let was = null;
      window.watch = () => { const c = m.cur, v = c.a.pos; if (m.phase !== 'copy' || c === k) { was = null; return; }
        if (was && was.c === c && Math.hypot(v.x - was.x, v.y - was.y, v.z - was.z) > 1) jumps.push(c.name + ' from ' + [was.x, was.y, was.z].map((e) => e.toFixed(1)) + ' (' + where(was) + ', seen ' + G.shows(was.x, was.y, was.z) + ') to ' + [v.x, v.y, v.z].map((e) => e.toFixed(1)) + ' (' + where(v) + ')');
        was = { c, x: v.x, y: v.y, z: v.z }; };
      until(6, () => m.phase === 'copy' && m.cur === G.juno);
      G.yaw = Math.PI + ${turn};
    })()`);
    for (let i = 0; i < 16; i++) {
      const s = await page.eval(
        `(() => { const n = jumps.length; until(1.2, () => { watch(); return jumps.length > n || game.match.cur.goal === 'chase'; }); const c = game.match.cur, v = c.a.pos; return c.name + ' ' + c.goal + ' ' + [v.x, v.y, v.z].map((e) => e.toFixed(1)); })()`,
      );
      await shot(`${turn ? 'away' : 'spot'}-${String(i).padStart(2, '0')}`);
      log(`${turn ? 'away' : 'spot'}-${i}: ${s}`);
      if (/chase/.test(s)) break;
    }
    log(
      'ground: ' +
        (await page.eval(`(() => { const G = game, k = G.match.cur, l = k.map?.l || []; return JSON.stringify({ places: l.length, hidden: l.filter((o) => !G.shows(o.x, o.y, o.z)).length, far: l.at(-1)?.far, done: !k.map?.gen, me: G.shows(k.a.pos.x, k.a.pos.y, k.a.pos.z), spot: k.spot }); })()`)),
    );
    log('jumps: ' + JSON.stringify(await page.eval('jumps')));
  }
  log('errors ' + JSON.stringify(page.errors));
};
