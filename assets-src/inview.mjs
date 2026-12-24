// Can you always see the game? From everywhere a player can stand, looking 8 ways, how much of the middle of the picture is covered by
// something closer than the player? The real camera (camrig.js), the triangles that are really drawn, and what fades left out.
//   node assets-src/wayback.mjs perugia     first: it finds the spots
//   node assets-src/inview.mjs perugia [-v] [-before] [every nth spot] [pitch]
import fs from 'node:fs';
import { Physics } from '../game/js/physics.js';
import { PLACES } from '../game/js/places.js';
import { Rig, lookPast, veils } from '../game/js/camrig.js';
import { loose, finder, whose, covers } from '../game/js/loose.js';
import { readPlace } from './mapfile.mjs';
import { triangles } from './solid.test.mjs';
const args = process.argv.slice(2),
  loud = args.includes('-v'),
  nums = args.filter((a) => /^-?[\d.]+$/.test(a)).map(Number),
  name = args.find((a) => /^[a-z]/.test(a)) || 'valparaiso',
  nth = nums[0] || 1,
  pitch = nums[1] || 0,
  WAYS = 8,
  [NX, NY] = [16, 10], // rays through the middle half of the picture, each way
  LIMIT = 0.15;
const place = await readPlace(name),
  ph = new Physics(place, PLACES[name]),
  one = process.env.AT?.split(',').map(Number), // AT=x,y,z,yaw: only this view, and what is in it
  spots = one ? [one] : JSON.parse(fs.readFileSync(new URL(`../previews/look/spots-${name}.json`, import.meta.url)));
// ---- what is drawn, in cells of a metre ----
const T = [],
  leafy = []; // which of them are leaves: drawn a little uneven round what a ball hits
for (const [k, m] of Object.entries(place.mesh))
  if (!/^far/.test(k)) for (const t of triangles(m)) T.push(t), leafy.push(/leaf|plant/.test(k));
const V = new Float64Array(T.length * 9),
  seen = new Int32Array(T.length).fill(-1),
  grid = new Map(),
  key = (x, y, z) => ((x + 500) * 1000 + z + 500) * 1000 + y + 500;
T.forEach((t, i) => {
  V.set(t.flat(), i * 9);
  const lo = [0, 1, 2].map((k) => Math.floor(Math.min(t[0][k], t[1][k], t[2][k]) - 1e-4)),
    hi = [0, 1, 2].map((k) => Math.floor(Math.max(t[0][k], t[1][k], t[2][k]) + 1e-4));
  if (hi[0] - lo[0] > 200 || hi[2] - lo[2] > 200) return;
  for (let x = lo[0]; x <= hi[0]; x++)
    for (let y = lo[1]; y <= hi[1]; y++)
      for (let z = lo[2]; z <= hi[2]; z++) {
        const c = key(x, y, z);
        if (!grid.has(c)) grid.set(c, []);
        grid.get(c).push(i);
      }
});
let ray = 0,
  neck = 0;
/** the nearest drawn triangle along a direction that `leave` does not leave out, or -1 */
function look(o, d, max, leave) {
  ray++;
  const c = o.map(Math.floor),
    s = d.map(Math.sign),
    step = d.map((v) => Math.abs(1 / (v || 1e-12))),
    next = d.map((v, i) => (v > 0 ? c[i] + 1 - o[i] : o[i] - c[i]) * step[i]);
  let best = max,
    who = -1;
  for (let t = 0; t < best; ) {
    for (const i of grid.get(key(...c)) || []) {
      if (seen[i] === ray) continue;
      seen[i] = ray;
      const q = i * 9,
        ax = V[q],
        ay = V[q + 1],
        az = V[q + 2], // prettier-ignore
        ex = V[q + 3] - ax,
        ey = V[q + 4] - ay,
        ez = V[q + 5] - az, // prettier-ignore
        fx = V[q + 6] - ax,
        fy = V[q + 7] - ay,
        fz = V[q + 8] - az, // prettier-ignore
        px = d[1] * fz - d[2] * fy,
        py = d[2] * fx - d[0] * fz,
        pz = d[0] * fy - d[1] * fx, // prettier-ignore
        det = ex * px + ey * py + ez * pz;
      if (Math.abs(det) < 1e-12) continue;
      const tx = o[0] - ax,
        ty = o[1] - ay,
        tz = o[2] - az, // prettier-ignore
        u = (tx * px + ty * py + tz * pz) / det;
      if (u < 0 || u > 1) continue;
      const qx = ty * ez - tz * ey,
        qy = tz * ex - tx * ez,
        qz = tx * ey - ty * ex, // prettier-ignore
        v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
      if (v < 0 || u + v > 1) continue;
      const l = (fx * qx + fy * qy + fz * qz) / det;
      if (l > 0.02 && l < best && !leave(i)) (best = l), (who = i);
    }
    const a = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2;
    t = next[a];
    next[a] += step[a];
    c[a] += s[a];
  }
  return who;
}
// ---- what fades ----
const before = args.includes('-before'); // as it was: only posts fade, and the camera does not mind what covers the picture
if (before) for (const k of ph.cols) k.loose = null;
const things = before ? [] : loose(ph),
  of = finder(ph, things),
  posts = lookPast(ph),
  owner = new Map(); // triangle -> the thing it belongs to
const inside = (k, p) => {
  const [a, b] = k.ends,
    u = b.map((v, i) => v - a[i]),
    w = p.map((v, i) => v - a[i]),
    l2 = u.reduce((s, v) => s + v * v, 0) || 1,
    t = u.reduce((s, v, i) => s + v * w[i], 0) / l2,
    e = 0.35 / Math.sqrt(l2);
  return t >= -e && t <= 1 + e && u.reduce((s, v, i) => s + (w[i] - v * t) ** 2, 0) < (k.r + 0.06) ** 2;
};
for (const k of posts) {
  const [a, b] = k.ends,
    lo = a.map((v, i) => Math.floor(Math.min(v, b[i]) - k.r)),
    hi = a.map((v, i) => Math.floor(Math.max(v, b[i]) + k.r));
  for (let x = lo[0]; x <= hi[0]; x++)
    for (let y = lo[1]; y <= hi[1]; y++)
      for (let z = lo[2]; z <= hi[2]; z++)
        for (const i of grid.get(key(x, y, z)) || [])
          if (!owner.has(i) && T[i].every((p) => inside(k, p))) owner.set(i, k);
}
T.forEach((t, i) => {
  if (owner.has(i)) return;
  const k = whose(of, t.flat(), leafy[i] ? 0.5 : 0.12);
  if (k) owner.set(i, k);
});
// ---- everywhere, every way ----
const kinds = new Map(); // what covers, by the name of its surface
const nameOf = (i, p) => {
  const h = ph.near(...p, 0, null, true);
  return h.d < 0.15 && h.s ? h.s : 'drawn only';
};
const view = new Rig(...['view', 'sight'].map((m) => (x, y, z) => ph.near(x, y, z, 0, m, true))),
  all = [],
  dist = [],
  t0 = Date.now();
if (before) view.covered = () => 0;
for (let n = 0; n < spots.length; n += nth) {
  const [x, y, z] = spots[n];
  for (let w = 0; w < WAYS; w++) {
    const yaw = one ? one[3] : (w * Math.PI * 2) / WAYS,
      s = { x, y, z, vx: 0, vy: 0, vz: 0, yaw, pitch, hand: 1, arm: 1, speed: 0, run: 4, sprint: 6, wall: null, ball: null, top: null, low: 0 }; // prettier-ignore
    view.snap();
    let c = view.update(1 / 60, s);
    for (let k = 0; k < 3; k++) c = view.update(0.25, s);
    for (const k of [...posts, ...things]) k.w = 0;
    const at = [x, y + 1.05, z],
      loosely = covers(things, c, at, 10, before ? [] : posts),
      out = [...veils(posts, c, at, 10), ...loosely],
      f = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)],
      r = [-Math.cos(yaw), 0, Math.sin(yaw)],
      u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]],
      h = Math.tan((c.fov * Math.PI) / 360),
      deep = (x - c.x) * f[0] + (y + 1 - c.y) * f[1] + (z - c.z) * f[2],
      by = new Map(),
      leave = (i) => owner.get(i)?.w > 0.5 && out.includes(owner.get(i));
    let hit = 0;
    for (let i = 0; i < NX; i++)
      for (let j = 0; j < NY; j++) {
        const a = ((i + 0.5) / NX - 0.5) * h * (16 / 9),
          b = ((j + 0.5) / NY - 0.5) * h,
          d = f.map((v, k) => v + r[k] * a + u[k] * b),
          l = Math.hypot(...d),
          q = look([c.x, c.y, c.z], d.map((v) => v / l), Math.max(0.05, deep - 0.3) * l, leave); // prettier-ignore
        if (q < 0) continue;
        hit++;
        if (one && w === 0) {
          const h = ph.near(...T[q][0], 0, null, true),
            o = owner.get(q);
          console.log(i, j, T[q].map((p) => p.map((v) => v.toFixed(2)).join(' ')).join(' | '), h.s, o?.name, o?.w);
        }
        if (!loud) continue;
        const m = [0, 1, 2].map((k) => (T[q][0][k] + T[q][1][k] + T[q][2][k]) / 3),
          s = nameOf(q, m);
        by.set(s, (by.get(s) || 0) + 1);
      }
    dist.push(Math.hypot(c.x - x, c.z - z));
    const share = hit / (NX * NY);
    all.push({ x, y, z, yaw, share, deep, by, cam: [c.x, c.y, c.z] });
    if (Math.hypot(...[0, 1, 2].map((k) => [c.x, c.y, c.z][k] - [x, y + 1.4, z][k])) < 0.9) neck++;
    if (share > LIMIT) {
      const [s] = [...by].sort((a, b) => b[1] - a[1])[0] || ['?'];
      const k = kinds.get(s) || kinds.set(s, { n: 0, worst: 0 }).get(s);
      k.n++;
      if (share > k.worst) (k.worst = share), (k.at = all.at(-1));
    }
  }
}
all.sort((a, b) => b.share - a.share);
const pc = (v) => (v * 100).toFixed(1) + '%',
  over = (l) => all.filter((q) => q.share > l).length;
console.log(
  `${name}: ${all.length} views from ${all.length / WAYS} spots. Worst ${pc(all[0].share)}, 1 in 100 above ${pc(all[Math.floor(all.length / 100)].share)}, over 15%: ${over(0.15)} (${pc(over(0.15) / all.length)}), over 30%: ${over(0.3)}, over 50%: ${over(0.5)}. camera ${(dist.reduce((a, b) => a + b) / dist.length).toFixed(2)} m away on average, right behind the neck ${neck} times. ${((Date.now() - t0) / 1000) | 0} s`,
);
if (loud)
  for (const [s, k] of [...kinds].sort((a, b) => b[1].n - a[1].n).slice(0, 40)) {
    const q = k.at;
    console.log(
      `  ${s}: ${k.n} views, worst ${pc(k.worst)} at(${[q.x, q.y, q.z, q.yaw].map((v) => v.toFixed(2))}) camera ${q.cam.map((v) => v.toFixed(2))}`,
    );
  }
if (loud && over(LIMIT) <= 60)
  for (const q of all.slice(0, over(LIMIT)))
    console.log(
      `    ${pc(q.share)} AT=${[q.x, q.y, q.z, q.yaw].map((v) => +v.toFixed(3))} ${[...q.by].map((e) => e.join(' ')).join(', ')}`,
    );
process.exitCode = over(LIMIT) ? 1 : 0;
