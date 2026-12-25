// The painted 802 and funicular car: does a ball bounce wherever you see something, panes too, and can nothing get inside?
//   node assets-src/vehicles.test.mjs
// Straight lines from all round, at each vehicle. The first thing drawn on the line must be solid at that very spot.
import { make } from '../game/js/map/core.js';
import { Physics } from '../game/js/physics.js';
let seed = 11, ok = true;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** how far along the line the triangle is, seen from its front */
const hit = (o, d, [a, e, f, n]) => { if (dot(n, d) >= 0) return Infinity; const h = cross(d, f), k = dot(e, h); if (Math.abs(k) < 1e-9) return Infinity; const s = sub(o, a), u = dot(s, h) / k; if (u < 0 || u > 1) return Infinity; const q = cross(s, e), v = dot(d, q) / k; if (v < 0 || u + v > 1) return Infinity; const t = dot(f, q) / k; return t > 0 ? t : Infinity; };
for (const [kind, L] of [['trolley', 4.2], ['ascensor', 1.5]]) {
  const m = make({ at: [0, 0, 0], kind }), T = [], K = [];
  for (const [k, g] of Object.entries(m.geo)) for (let i = 0; i < g.i.length; i += 3) { const [a, b, c] = [0, 1, 2].map((q) => g.p.slice(g.i[i + q] * 3, g.i[i + q] * 3 + 3)), e = sub(b, a), f = sub(c, a); T.push([a, e, f, cross(e, f)]); K.push(k.split('|')[1]); }
  const ph = new Physics({ surf: {}, col: [...m.col, ...m.more].map((c) => { delete c.of; return c; }) }), n = {}, bad = {};
  for (let i = 0; i < 6000; i++) {
    const a = rnd() * 6.2832, o = [Math.sin(a) * 9, 0.4 + rnd() * 4.5, Math.cos(a) * 11], p = [(rnd() - 0.5) * 2.2, 0.5 + rnd() * 2.4, (rnd() - 0.5) * 2 * L], d = sub(p, o), l = Math.hypot(...d);
    let t = Infinity, w = 0; const u = d.map((v) => v / l); T.forEach((q, j) => { const s = hit(o, u, q); if (s < t) { t = s; w = j; } }); if (t === Infinity) continue;
    const at = o.map((v, j) => v + u[j] * t), k = K[w]; n[k] = (n[k] || 0) + 1; if (ph.near(...at).d > 0.04) (bad[k] ||= []).push(at.map((v) => +v.toFixed(2)).join(' '));
  }
  const wrong = Object.values(bad).flat().length; if (wrong > 6) ok = false;
  console.log(`${kind}: ${Object.entries(n).map(([k, v]) => `${k} ${v}`).join(', ')} lines; not solid: ${wrong}${wrong ? ' ' + Object.entries(bad).map(([k, v]) => k + ' ' + v.length + ' e.g. ' + v.slice(0, 3).join(' | ')).join('; ') : ''}`);
}
console.log(ok ? 'VEHICLES SOLID' : 'VEHICLES HAVE HOLES'); process.exit(ok ? 0 : 1);
