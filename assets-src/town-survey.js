// Walks a town for you, before and after you build. Two halves:
//   node assets-src/town-survey.js bangkok          where can a player get to, which edges are invisible walls, what is there to throw at (2 s)
//   in the browser, after review-boot.js go():      const s = await import('/town-survey.js'); await s.look('before')
//     pictures from the player's own camera, 6 headings at every stop, saved to previews/review/<name>_<n>.jpg, six stops to a sheet
//     s.look('x', { at: [[2, -3], [5, 0, 90]] })    only these spots. A third number is one heading in degrees (0 = south, 90 = east) for a big picture
//     await s.dares()    plays every dare for real and says which ones land and pay
const STEP = 0.4,
  key = (i, j) => i + ',' + j;
/** everywhere a player can walk: flood fill with the game's own body size, step height and walk() limits */
export function reachable(phys, cf) {
  const [x0, , z0] = cf.respawn,
    seen = new Map(),
    stop = [],
    q = [[0, 0, phys.ground(x0, 1, z0, 0, 'crew')]];
  seen.set('0,0', q[0][2]);
  while (q.length) {
    const [i, j, y] = q.pop();
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const k = key(i + a, j + b);
      if (seen.has(k)) continue;
      const x = x0 + (i + a) * STEP,
        z = z0 + (j + b) * STEP,
        p = { x, y, z };
      cf.walk(p);
      if (Math.hypot(p.x - x, p.z - z) > 0.05) {
        /* the rules stop you here. Is there also something you can see? */
        const near = [0.3, 0.62, 1.2].some((h) => {
          const n = phys.near(x, y + h, z, 0, 'crew');
          return n.d < 0.75 && Math.abs(n.ny) < 0.75;
        });
        if (!near) stop.push({ x, y, z, drop: y - phys.ground(x + a * 0.4, y + 0.75, z + b * 0.4, 0, 'crew') });
        continue;
      }
      if ([0.62, 1.2].some((h) => phys.near(x, y + h, z, 0, 'crew').d < 0.2)) continue;
      const g = phys.ground(x, y + 0.75, z, 0, 'crew');
      if (g < y - 1.2) stop.push({ x, y, z, drop: y - g, fall: 1 });
      if (g < phys.seaY - 0.5) continue;
      seen.set(k, g);
      q.push([i + a, j + b, g]);
    }
  }
  const cells = [...seen].map(([k, y]) => {
    const [i, j] = k.split(',').map(Number);
    return { x: x0 + i * STEP, y, z: z0 + j * STEP };
  });
  return { cells, stop, area: cells.length * STEP * STEP };
}
/** stops about `gap` metres apart that between them cover everything reachable */
export function stations(R, gap = 6) {
  const out = [];
  let left = [...R.cells];
  while (left.length) {
    /* the spot nearest the middle of what is left around the first one */
    const f = left[0],
      n = left.filter((c) => Math.hypot(c.x - f.x, c.z - f.z) < gap / 2),
      mx = n.reduce((s, c) => s + c.x, 0) / n.length,
      mz = n.reduce((s, c) => s + c.z, 0) / n.length,
      b = n.sort((p, q) => Math.hypot(p.x - mx, p.z - mz) - Math.hypot(q.x - mx, q.z - mz))[0];
    out.push(b);
    left = left.filter((c) => Math.hypot(c.x - b.x, c.z - b.z) >= gap / 1.7);
  }
  return out.sort((a, b) => a.x - b.x || a.z - b.z);
}
/** named things in plain view of someone standing at p, by compass quarter: { n: ['hotel', ...], e, s, w } */
export function toys(phys, place, p, far = 12) {
  const out = { n: new Set(), e: new Set(), s: new Set(), w: new Set() },
    ey = p.y + 1.5;
  for (let a = 0; a < 72; a++)
    for (let e = -4; e < 9; e++) {
      const y = (a / 72) * Math.PI * 2,
        t = (e / 9) * 1.1,
        d = [Math.sin(y) * Math.cos(t), Math.sin(t), Math.cos(y) * Math.cos(t)],
        l = phys.ray(p.x, ey, p.z, ...d, far, 0, 0, 'crew');
      if (l >= far) continue;
      const h = phys.near(p.x + d[0] * l, ey + d[1] * l, p.z + d[2] * l, 0, 'crew'),
        id = h.s;
      if (!phys.surf[id]?.call || !phys.surf[id].risk || id === 'road' || id === 'wire') continue;
      out[Math.abs(d[0]) > Math.abs(d[2]) ? (d[0] > 0 ? 'e' : 'w') : d[2] > 0 ? 's' : 'n'].add(id);
    }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v]]));
}
/** pictures. Needs the running game */
export async function look(name, { at, gap = 6, w = 400, h = 225, heads = 6, pitch = 0.04 } = {}) {
  const g = window.game,
    R = reachable(g.phys, g.cf),
    P = (at || stations(R, gap).map((p) => [p.x, p.z])).map(([x, z, d, up, y]) => ({ x, z, d, up, y })),
    a = g.you.a,
    one = P.every((p) => p.d !== undefined),
    rows = one ? P.length : 6,
    big = one ? 2 : heads,
    out = [];
  if (g.ui.open) g.closeSheet();
  const step = g.recK;
  for (let s = 0; s < P.length; s += rows) {
    const L = P.slice(s, s + rows),
      c = document.createElement('canvas'),
      W = one ? 800 : w,
      H = one ? 450 : h;
    c.width = big * W;
    c.height = (one ? Math.ceil(L.length / 2) : L.length) * H;
    const x = c.getContext('2d');
    for (let j = 0; j < L.length; j++) {
      const p = L[j];
      for (let i = 0; i < (one ? 1 : heads); i++) {
        const deg = one ? p.d : (i * 360) / heads;
        g.keys = {};
        a.pos.set(p.x, p.y ?? g.phys.ground(p.x, 2.2, p.z, 0, 'crew'), p.z);
        g.yaw = (deg * Math.PI) / 180;
        for (let k = 0; k < 24; k++) {
          g.pitch = p.up ?? pitch;
          g.lookT = 0;
          if (g.ui.open) g.closeSheet();
          g.frame(1 / 30);
        }
        g.R.render(1 / 60, g.focusBall);
        const q = g.R.r.domElement,
          sh = Math.min(q.height, (q.width * H) / W),
          sw = (sh * W) / H,
          cx = one ? (j % 2) * W : i * W,
          cy = one ? (j >> 1) * H : j * H;
        x.drawImage(q, (q.width - sw) / 2, (q.height - sh) / 2, sw, sh, cx, cy, W - 2, H - 2);
        x.fillStyle = '#ffd23f';
        x.font = '700 15px sans-serif';
        x.fillText(`${p.x.toFixed(1)}, ${p.z.toFixed(1)}  ${deg | 0}°`, cx + 6, cy + 17);
      }
      await new Promise((r) => setTimeout(r));
    }
    const n = `${name}_${s / rows}`;
    await fetch('/shot/' + n, { method: 'POST', body: await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85)) });
    out.push(n);
  }
  return out;
}
/** milliseconds to draw a frame at each spot, waiting for the graphics card each time. The middle one of n */
export function cost(at, n = 24) {
  const g = window.game,
    gl = g.R.r.getContext(),
    px = new Uint8Array(4);
  return at.map(([x, z, d]) => {
    const T = [];
    g.you.a.pos.set(x, g.phys.ground(x, 2.2, z, 0, 'crew'), z);
    g.yaw = (d * Math.PI) / 180;
    for (let i = 0; i < n + 20; i++) {
      const t = performance.now();
      g.frame(1 / 60);
      g.R.render(1 / 60, g.focusBall);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      if (i >= 20) T.push(performance.now() - t);
    }
    return +T.sort((a, b) => a - b)[n >> 1].toFixed(1);
  });
}
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('town-survey.js')) {
  const fs = await import('node:fs'),
    { Physics } = await import('../game/js/physics.js'),
    { PLACES } = await import('../game/js/places.js'),
    { hangSign } = await import('../game/js/parts.js');
  const name = process.argv[2] || 'bangkok',
    place = JSON.parse(fs.readFileSync(new URL(`../game/data/${name}.json`, import.meta.url))),
    phys = new Physics(place, PLACES[name]);
  for (const d of place.dyn) if (d.kind === 'neon') hangSign(phys, place, d);
  const R = reachable(phys, PLACES[name]),
    S = stations(R),
    f = (v) => v.toFixed(1).padStart(6);
  console.log(`${name}: ${R.area.toFixed(0)} m2 to walk on, ${S.length} stops`);
  const G = new Map();
  for (const s of R.stop) {
    const k = [Math.round(s.x / 4), Math.round(s.z / 4), s.fall ? 'fall' : 'wall'].join();
    const e = G.get(k) || { n: 0, x: 0, z: 0, drop: 0, fall: s.fall };
    e.n++;
    e.x += s.x;
    e.z += s.z;
    e.drop = Math.max(e.drop, Math.min(9, s.drop));
    G.set(k, e);
  }
  console.log('edges with nothing to see there (metres long, middle, drop beyond):');
  for (const e of [...G.values()].sort((a, b) => b.n - a.n))
    if (e.n > 1)
      console.log(
        `  ${f(e.n * STEP)} m at ${f(e.x / e.n)},${f(e.z / e.n)}  drop ${e.drop.toFixed(1)}  ${e.fall ? 'you can step off' : 'INVISIBLE WALL'}`,
      );
  console.log('callable things in view within 12 m, by side:');
  for (const s of S) {
    const t = toys(phys, place, s);
    console.log(
      `  ${f(s.x)},${f(s.z)}  ` + Object.entries(t).map(([k, v]) => `${k}: ${v.length ? v.join(' ') : '--'}`).join('  |  '),
    );
  }
}
/** plays every dare of a place for real: walks the stops nearest to the target until it lands and pays. Needs the running game.
 *  before(dare): put guards, buses or anything else where you want them. Gives [id, landed, tries, where]. Run a few ids at a time: a script may only take 45 s */
export async function dares(ids, { tries = 8, before } = {}) {
  const g = window.game,
    keep = g.save.dares,
    coins = g.save.coins,
    P = stations(reachable(g.phys, g.cf), 2.5),
    out = [];
  g.noReplay = true;
  g.persist = () => {};
  g.save.dares = {};
  for (const [id, , c] of g.cf.dares) {
    if (ids && !ids.includes(id)) continue;
    before?.(id);
    run(0.1);
    const want = c.hits[0] || c.into,
      col = g.place.col.find((q) => q.p === want || q.s === want),
      mv = g.phys.movers.find((m) => m.col.some((q) => q.p === want || q.s === want))?.pose(g.phys.now),
      at = col ? [col.c[0], col.c[2]] : mv ? [mv.x, mv.z] : [0, 0],
      far = (p) => Math.abs(Math.hypot(p.x - at[0], p.z - at[1]) - 3.5), // 3 to 4 m away is where most shots are
      L = [...P].sort((a, b) => far(a) - far(b));
    let n = 0;
    const why = [];
    for (; n < tries && !g.save.dares[id]; n++) {
      if (g.ui.open) g.closeSheet();
      for (let i = 0; i < 20 && g.me.st !== 'hand'; i++) run(0.5);
      const p = L[n];
      g.keys = {};
      g.you.a.pos.set(p.x, g.phys.ground(p.x, 2.2, p.z, 0, 'crew'), p.z);
      before?.(id);
      run(0.1);
      if (toss1(c) === 'none') {
        why.push('no line');
        continue;
      }
      fly(6);
      run(2);
      why.push(g.me.st === 'hand' ? 'caught' : g.me.st);
      await new Promise((r) => setTimeout(r));
    }
    out.push([id, !!g.save.dares[id], n, L[n - 1].x.toFixed(1) + ', ' + L[n - 1].z.toFixed(1), why.join(' ')]);
  }
  g.save.dares = keep;
  g.save.coins = coins;
  return out;
}
