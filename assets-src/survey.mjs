// Survey a town: where can a player walk, where are they stopped, and by what?
//   node assets-src/survey.mjs <town>              a map of the walkable area, the invisible walls, the edges, and panorama points
//   node assets-src/survey.mjs serve [port]        serves survey-page.js (/s.js, pictures) and walk-page.js (/walk.js, rooms and heights) to the game's page
// In the map: letters are height bands (. is within 40 cm of the start), # is something solid, ! is an invisible wall (cf.walk stops you),
// v is a drop you can walk off.
import fs from 'node:fs';
import http from 'node:http';
if (process.argv[2] === 'serve') {
  const port = +process.argv[3] || 5296;
  http
    .createServer((q, r) => {
      r.writeHead(200, { 'content-type': 'text/javascript', 'access-control-allow-origin': '*', 'cache-control': 'no-store' });
      r.end(fs.readFileSync(new URL(q.url.startsWith('/walk') ? './walk-page.js' : './survey-page.js', import.meta.url)));
    })
    .listen(port, '127.0.0.1', () => console.log(`await import('http://127.0.0.1:${port}/s.js')`));
} else {
  const { town } = await import('./parts.mjs');
  const name = process.argv[2] || 'valparaiso',
    STEP = 0.5,
    t = await town(name),
    { phys, cf } = t,
    // the same two rules as Game.walk in game.js: pushed out of steep things at two heights, then clamped by the town
    move = (p) => {
      const q = { x: p.x, y: p.y, z: p.z };
      let hit = null;
      for (let i = 0; i < 2; i++)
        for (const h of [0.62, 1.2]) {
          const n = phys.near(q.x, q.y + h, q.z);
          if (n.d < 0.27 && Math.abs(n.ny) < 0.75) {
            const l = Math.hypot(n.nx, n.nz) || 1;
            hit = n.s;
            q.x += (n.nx / l) * (0.27 - n.d);
            q.z += (n.nz / l) * (0.27 - n.d);
          }
        }
      const a = q.x,
        b = q.z;
      cf.walk(q);
      const wall = Math.hypot(q.x - a, q.z - b) > 0.02;
      q.y = phys.ground(q.x, p.y + 0.75, q.z);
      return { q, hit, wall };
    };
  const [sx, , sz] = cf.start[0].length === 3 ? [cf.start[0][0], 0, cf.start[0][1]] : cf.start[0],
    key = (i, j) => i + ',' + j,
    seen = new Map(),
    walls = [],
    stops = {},
    drops = [];
  const y0 = phys.ground(sx, 1.5, sz),
    todo = [{ i: 0, j: 0, x: sx, y: y0, z: sz }];
  seen.set('0,0', todo[0]);
  while (todo.length) {
    const p = todo.shift();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = key(p.i + di, p.j + dj);
      if (seen.has(k)) continue;
      let q = { ...p },
        why = null;
      for (let s = 0; s < 5; s++) {
        const m = move({ x: q.x + (di * STEP) / 5, y: q.y, z: q.z + (dj * STEP) / 5 });
        if (m.wall) why = '!';
        else if (m.hit) why ||= m.hit;
        q = { ...m.q };
      }
      const got = (q.x - p.x) * di + (q.z - p.z) * dj;
      if (got < STEP * 0.75 || !isFinite(q.y)) {
        if (why === '!') walls.push([+q.x.toFixed(1), +q.y.toFixed(1), +q.z.toFixed(1)]);
        else stops[why] = (stops[why] || 0) + 1;
        continue;
      }
      if (q.y < p.y - 1.2) drops.push([+p.x.toFixed(1), +p.z.toFixed(1), +(p.y - q.y).toFixed(1)]);
      const n = { i: p.i + di, j: p.j + dj, x: sx + (p.i + di) * STEP, y: q.y, z: sz + (p.j + dj) * STEP };
      if (q.y < cf.seaY - 1) continue;
      seen.set(k, n);
      todo.push(n);
    }
  }
  const C = [...seen.values()],
    I = C.map((c) => c.i),
    J = C.map((c) => c.j),
    lo = [Math.min(...I) - 1, Math.min(...J) - 1],
    hi = [Math.max(...I) + 1, Math.max(...J) + 1];
  const W = new Set(walls.map(([x, , z]) => key(Math.round((x - sx) / STEP), Math.round((z - sz) / STEP))));
  console.log(`${name}: ${C.length * STEP * STEP} m2 to walk on, x ${Math.min(...C.map((c) => c.x))}..${Math.max(...C.map((c) => c.x))} z ${Math.min(...C.map((c) => c.z))}..${Math.max(...C.map((c) => c.z))}`);
  for (let j = lo[1]; j <= hi[1]; j += 2)
    console.log(
      String((sz + j * STEP).toFixed(0)).padStart(5) + ' ' +
        Array.from({ length: hi[0] - lo[0] + 1 }, (_, k) => {
          const c = seen.get(key(lo[0] + k, j));
          if (!c) return '#';
          if (W.has(key(lo[0] + k, j))) return '!';
          const h = c.y - y0;
          return Math.abs(h) < 0.4 ? '.' : h > 0 ? 'ABCDEFGH'[Math.min(7, Math.floor(h))] : 'abcdefghijklm'[Math.min(12, Math.floor(-h))];
        }).join(''),
    );
  const group = (L) => {
    const G = [];
    for (const w of L) {
      const g = G.find((g) => g.some((q) => Math.hypot(q[0] - w[0], q[q.length - 1] - w[w.length - 1]) < 1.2));
      g ? g.push(w) : G.push([w]);
    }
    return G.map((g) => ({ n: g.length, from: g[0], to: g.at(-1) }));
  };
  console.log('invisible walls (nothing to see, but you stop):');
  for (const g of group(walls)) console.log('  ', (g.n * STEP).toFixed(1) + ' m', 'x,y,z', g.from.join(','), 'to', g.to.join(','));
  console.log('drops you can walk off: ' + group(drops).map((g) => `${g.from.join(',')}..${g.to.join(',')}`).slice(0, 20).join('  '));
  console.log('stopped by: ' + Object.entries(stops).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', '));
  // panorama points: spread at least 6 m apart over the walkable cells, open ones first
  const P = [];
  for (const c of C.map((c) => ({ ...c, d: phys.near(c.x, c.y + 1.2, c.z).d })).sort((a, b) => b.d - a.d))
    if (P.every((p) => Math.hypot(p.x - c.x, p.z - c.z, (p.y - c.y) * 2) > 6)) P.push(c);
  console.log('panorama points: ' + JSON.stringify(P.map((p) => [+p.x.toFixed(1), +p.y.toFixed(2), +p.z.toFixed(1)])));
}
