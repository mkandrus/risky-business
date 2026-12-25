// Finds every edge in a place that hands can hold, and writes the list next to the place's own file.
//   node assets-src/holds.mjs               all places again. Run this after any change to the walls of a place
//   node assets-src/holds.mjs valparaiso    only this one
//   node assets-src/holds.mjs --check       writes nothing; says which lists are out of date (mover.test.mjs asks the same)
// An entry in places.js may say holds: { not: ['name of a surface', ...] } to strike some out, or holds: { also: [[ax, ay, az, bx, by, bz, nx, nz]] }.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { Physics } from '../game/js/physics.js';
import { PLACES } from '../game/js/places.js';
import { filesOf } from '../game/js/local.js';
import { HANG, OUT, HOLD } from '../game/js/sim/holds.js';
import { readPlace } from './mapfile.mjs';
const NO =
    /(^|\.)(window|glass|bulb|lens|leaves|plant|flower|sheet|laundry|washing|linen|wire|rope|lantern|awning|toldo|canopy|umbrella|net|dryfish|suds|bunting|flag|gull|cat|ball|bigball|sign|hsign)\d*(\.|$)/,
  SOFT = new Set(['glass', 'cloth', 'snow', 'powder', 'ice', 'body']),
  STEP = 0.1, // looks this often along an edge
  SHORT = 0.3; // anything shorter is no use to two hands
const r3 = (v) => Math.round(v * 1000) / 1000 + 0;
/** every edge that might do, longest pieces first: [a, b, n] */
function edges(k) {
  const out = [],
    add = (a, b, nx, nz) => {
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]),
        n = Math.hypot(nx, nz);
      if (l < 1e-6 || n < 1e-6 || Math.abs(b[1] - a[1]) > l * 0.36) return;
      nx /= n;
      nz /= n;
      // u grows to the same side for everybody: a to b is the wall's normal turned a quarter
      if ((b[0] - a[0]) * -nz + (b[2] - a[2]) * nx < 0) [a, b] = [b, a];
      out.push([a, b, nx, nz]);
    };
  if (k.t === 'box') {
    const r = k.r || [1, 0, 0, 0, 1, 0, 0, 0, 1],
      ax = [0, 1, 2].map((i) => r.slice(i * 3, i * 3 + 3)),
      h = [k.hx, k.hy, k.hz],
      c = [k.x, k.y, k.z];
    for (let i = 0; i < 3; i++) {
      if (Math.abs(ax[i][1]) < 0.8) continue;
      const up = Math.sign(ax[i][1]),
        [p, q] = [0, 1, 2].filter((j) => j !== i),
        at = (s, t, u, v) => c.map((x, d) => x + ax[i][d] * h[i] * up + ax[s][d] * h[s] * u + ax[t][d] * h[t] * v);
      for (const [s, t] of [
        [p, q],
        [q, p],
      ])
        for (const o of [1, -1]) add(at(s, t, o, -1), at(s, t, o, 1), ax[s][0] * o, ax[s][2] * o);
    }
  } else if (k.t === 'tri') {
    const a = [k.x + k.ax, k.y + k.ay, k.z + k.az],
      v = [a, a.map((x, d) => x + k.e[d]), a.map((x, d) => x + k.f[d])],
      n = [
        k.e[1] * k.f[2] - k.e[2] * k.f[1],
        k.e[2] * k.f[0] - k.e[0] * k.f[2],
        k.e[0] * k.f[1] - k.e[1] * k.f[0],
      ];
    if (Math.abs(n[1]) < 0.5 * Math.hypot(...n)) return out;
    for (let i = 0; i < 3; i++) {
      const p = v[i],
        q = v[(i + 1) % 3],
        o = v[(i + 2) % 3],
        ex = q[0] - p[0],
        ez = q[2] - p[2],
        s = (o[0] - p[0]) * -ez + (o[2] - p[2]) * ex > 0 ? -1 : 1;
      add(p, q, -ez * s, ex * s);
    }
  } else if (k.t === 'rod' && Math.abs(k.uy) < 0.34 && k.rad >= 0.018 && k.rad < 0.12) {
    // a bar: from either side
    const e = (s) => [k.x + k.ux * k.l * s, k.y + k.uy * k.l * s + k.rad, k.z + k.uz * k.l * s];
    for (const o of [1, -1]) {
      const nx = -k.uz * o,
        nz = k.ux * o,
        s = (v) => [v[0] + nx * k.rad * 0.5, v[1], v[2] + nz * k.rad * 0.5];
      add(s(e(-1)), s(e(1)), nx, nz);
    }
  } else if (k.t === 'cyl' && k.rad >= 0.35) {
    const n = Math.max(8, Math.ceil((k.rad * 6.3) / 0.5)),
      p = (i) => [k.x + k.rad * Math.cos((i / n) * 2 * Math.PI), k.y + k.hy, k.z + k.rad * Math.sin((i / n) * 2 * Math.PI)];
    for (let i = 0; i < n; i++) {
      const a = p(i),
        b = p(i + 1);
      add(a, b, a[0] + b[0] - 2 * k.x, a[2] + b[2] - 2 * k.z);
    }
  }
  return out;
}
export function findHolds(phys, cf = {}) {
  const not = new Set(cf.holds?.not || []),
    near = (x, y, z) => phys.near(x, y, z, 0, 'feet', true),
    no = new Map(),
    refused = (s, p) => {
      const id = s + '/' + (p || '');
      if (!no.has(id)) {
        const q = phys.surf[s] || {};
        no.set(id, [s, p].some((n) => n && (NO.test(n) || not.has(n) || SOFT.has(cf.skins?.[n]) || SOFT.has(phys.surf[n]?.mat))) || SOFT.has(q.mat)); // prettier-ignore
      }
      return no.get(id);
    },
    spot = { x: 0, y: 0, z: 0 },
    inside = (x, y, z) => {
      if (!cf.walk) return true;
      Object.assign(spot, { x, y, z });
      cf.walk(spot);
      return Math.abs(spot.x - x) + Math.abs(spot.z - z) < 0.01;
    },
    good = (x, y, z, nx, nz) => {
      // something solid just under the edge, 3.5 cm deep, and nothing on top of it where the fingers go
      let h = near(x - nx * 0.03, y - 0.012, z - nz * 0.03);
      if (h.d > 0.006 || h.m || refused(h.s, h.p)) return false;
      h = near(x - nx * 0.02, y + 0.05, z - nz * 0.02);
      if (h.d < 0.034 || (h.d < 0.05 && h.ny < 0.75)) return false;
      if (near(x + nx * 0.06, y - 0.01, z + nz * 0.06).d < 0.03) return false; // the edge itself, not somewhere on a floor
      // air for the body that hangs there, from over the head to the feet
      const X = x + nx * OUT,
        Z = z + nz * OUT;
      for (const [q, r] of [[0.12, 0.2], [-0.15, 0.22], [-0.45, 0.24], [-0.8, 0.24], [-1.15, 0.22], [-1.36, 0.2]]) // prettier-ignore
        if (near(X, y + q, Z).d < r) return false;
      return inside(X, y - HANG, Z);
    };
  const out = [],
    seen = new Map(), // where there is a hold already, so that two boxes with the same edge make one
    cell = (v) => Math.floor(v / 0.12),
    taken = (x, y, z, nx, nz) => {
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++)
          for (let c = -1; c <= 1; c++)
            for (const q of seen.get(`${cell(x) + a},${cell(y) + b},${cell(z) + c}`) || [])
              if (q[3] * nx + q[4] * nz > 0.8 && Math.hypot(q[0] - x, q[1] - y, q[2] - z) < 0.07) return true;
      return false;
    };
  const all = phys.cols.filter((k) => !k.loose && !k.airy && !refused(k.s, k.p)).flatMap(edges);
  const size = (e) => Math.hypot(...e[0].map((v, d) => v - e[1][d]));
  all.sort((p, q) => size(q) - size(p)); // the longest first: short ones then only fill the gaps
  for (const [a, b, nx, nz] of all) {
    const l = Math.hypot(...a.map((v, d) => v - b[d]));
    if (l < 0.05) continue;
    const n = Math.max(1, Math.ceil(l / STEP)),
      at = (i) => a.map((v, d) => v + ((b[d] - v) * i) / n),
      mine = [];
    let from = -1;
    for (let i = 0; i <= n + 1; i++) {
      // a hair inside the ends, where the next shape may begin
      const p = i <= n ? at(clampTo(i, 0.012 / (l / n), n)) : null,
        fine = p && good(...p, nx, nz) && !taken(...p, nx, nz);
      if (fine) {
        mine.push([...p, nx, nz]);
        if (from < 0) from = i;
      } else if (from >= 0) {
        out.push([...at(from), ...at(i - 1), nx, nz, HOLD.EDGE]);
        from = -1;
      }
    }
    for (const p of mine) {
      const k = p.slice(0, 3).map(cell).join();
      seen.has(k) ? seen.get(k).push(p) : seen.set(k, [p]);
    }
  }
  const list = join(out).concat((cf.holds?.also || []).map((h) => [...h, HOLD.EDGE]));
  return list
    .filter((h) => Math.hypot(h[3] - h[0], h[4] - h[1], h[5] - h[2]) >= SHORT)
    .map((h) => h.map(r3))
    .sort((p, q) => { for (let i = 0; i < 8; i++) if (p[i] !== q[i]) return p[i] - q[i]; return 0; }); // prettier-ignore
}
const clampTo = (i, e, n) => Math.min(n - Math.min(e, n / 2), Math.max(Math.min(e, n / 2), i));
/** pieces of one straight line become one */
function join(l) {
  const alive = l.map((h) => h.slice());
  for (let again = true; again; ) {
    again = false;
    const start = new Map();
    const id = (x, y, z) => [x, y, z].map((v) => Math.round(v / 0.13)).join();
    alive.forEach((h, i) => h && (start.get(id(h[0], h[1], h[2])) || start.set(id(h[0], h[1], h[2]), []).get(id(h[0], h[1], h[2]))).push(i)); // prettier-ignore
    for (let i = 0; i < alive.length; i++) {
      const h = alive[i];
      if (!h) continue;
      const c = [3, 4, 5].map((d) => Math.round(h[d] / 0.13));
      for (let q = 0; q < 27; q++) {
        const js = start.get([c[0] + (q % 3) - 1, c[1] + (((q / 3) | 0) % 3) - 1, c[2] + ((q / 9) | 0) - 1].join()) || [];
        const j = js.find((m) => {
          const o = alive[m];
          if (!o || m === i || o[6] * h[6] + o[7] * h[7] < 0.9995) return false;
          if (Math.hypot(o[0] - h[3], o[1] - h[4], o[2] - h[5]) > 0.13) return false;
          // straight on: its far end lies on the same line
          const dx = h[3] - h[0], dz = h[5] - h[2], L = Math.hypot(dx, dz) || 1, ex = o[3] - h[0], ez = o[5] - h[2]; // prettier-ignore
          const t = (ex * dx + ez * dz) / L;
          return Math.abs(ex * dz - ez * dx) / L < 0.012 && Math.abs(h[1] + ((h[4] - h[1]) * t) / L - o[4]) < 0.012;
        });
        if (j !== undefined) {
          h.splice(3, 3, ...alive[j].slice(3, 6));
          alive[j] = null;
          again = true;
          break;
        }
      }
    }
  }
  return alive.filter(Boolean);
}
export const fileOf = (name) => new URL(`../game/${filesOf(name)}holds_${name}.json`, import.meta.url);
/** the list as it should be now, as the text of its file */
export async function holdsText(name) {
  const cf = PLACES[name],
    list = findHolds(new Physics(await readPlace(name), cf), cf);
  return '[\n' + list.map((h) => JSON.stringify(h)).join(',\n') + '\n]\n';
}
/** a list belongs to its place: does the file say what the walls say? */
export async function upToDate(name) {
  const f = fileOf(name);
  return fs.existsSync(f) && fs.readFileSync(f, 'utf8').replace(/\r/g, '') === (await holdsText(name));
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const args = process.argv.slice(2),
    check = args.includes('--check'),
    names = args.filter((a) => a !== '--check');
  for (const n of names.length ? names : Object.keys(PLACES).filter((n) => !PLACES[n].make)) {
    const t0 = performance.now();
    if (check) {
      const fine = await upToDate(n);
      if (!fine) process.exitCode = 1;
      console.log(fine ? 'ok   ' : 'OLD  ', n);
      continue;
    }
    const text = await holdsText(n),
      l = JSON.parse(text),
      m = l.reduce((s, h) => s + Math.hypot(h[3] - h[0], h[4] - h[1], h[5] - h[2]), 0);
    fs.writeFileSync(fileOf(n), text);
    console.log(n.padEnd(12), l.length, 'edges,', m.toFixed(0), 'm,', (text.length / 1024).toFixed(0), 'kB,', (performance.now() - t0).toFixed(0), 'ms'); // prettier-ignore
  }
}
