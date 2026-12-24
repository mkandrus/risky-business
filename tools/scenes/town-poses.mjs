// Writes down how the nine townspeople of Valparaiso really stand, in every movement of theirs, for tools/body/poke.js:
//   node tools/look.mjs tools/scenes/town-poses.mjs && TOWN=1 node tools/body/poke.js rosa ines ...
import fs from 'node:fs';
export default async ({ page, log }) => {
  await page.play();
  const out = await page.eval(`(async () => { const { BONES, INDEX } = await import('/js/anim/skeleton.js'), o = {};
    game.locals.step = () => {};
    for (const p of game.locals.all.filter((q) => !q.d.extra)) { const r = (o[p.d.id] = {}), by = p.me.by, rest = p.me.body.rest?.[INDEX.hips] || BONES[INDEX.hips].at;
      const clips = new Set([...p.d.does.map((d) => d[0]).filter(Boolean), ...(p.d.does.some((d) => d[2]?.to) ? ['walk_guard'] : []), ...(p.d.sits ? [] : ['hand', 'f_wave', 'l_no', 'l_head', 'ouch'])]);
      for (const c of clips) { const [k, clip] = p.clip(c); for (const f of [0.1, 0.4, 0.7]) { k.at(clip, f * clip.n, p.now); p.me.follow(p.now);
        const P = {}; for (const b of BONES) { const q = by[b.name]?.quaternion; if (q && Math.abs(q.w) < 0.99999) P[b.name] = q.toArray().map((v) => +v.toFixed(4)); }
        P.at = by.hips.position.toArray().map((v, i) => +(v - rest[i]).toFixed(4)); r[c + '_' + f * 10] = P; } } }
    return JSON.stringify(o); })()`);
  fs.mkdirSync('previews/wear', { recursive: true });
  fs.writeFileSync('previews/wear/town-poses.json', out);
  const o = JSON.parse(out);
  log(
    Object.entries(o)
      .map(([n, r]) => n + ' ' + Object.keys(r).length)
      .join('  '),
  );
};
