// Pose the skeleton without three.js, for pictures and tests in plain node.
import { BONES, INDEX } from '../../game/js/anim/skeleton.js';
import { build, HELPERS, JOINTS, share } from '../../game/js/body/rig.js';
const qm = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const rot = (q, v) => {
  const [x, y, z, w] = q,
    a = 2 * (y * v[2] - z * v[1]),
    b = 2 * (z * v[0] - x * v[2]),
    c = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a];
};
export const ax = (x, y, z, deg) => {
  const l = Math.hypot(x, y, z),
    a = (deg * Math.PI) / 360,
    s = Math.sin(a) / l;
  return [x * s, y * s, z * s, Math.cos(a)];
};
/** degrees about x, then y, then z of the parent (extrinsic xyz) */
export const eu = (x = 0, y = 0, z = 0) => qm(ax(0, 0, 1, z), qm(ax(0, 1, 0, y), ax(1, 0, 0, x)));
export const chain = (...q) => q.reduce((a, b) => qm(a, b));
/** pose: { bone: quaternion, at: [x,y,z] move of the hips }. look: a complete look, for its head and its limbs. Returns [{ q, p, o, s }] per joint: v -> rot(q, v - o) + p */
export function solve(pose = {}, look = {}) {
  const J = [],
    big = look.head ?? 1,
    own = build(look)?.rest,
    AT = BONES.map((b, i) => own?.[i] || b.at);
  BONES.forEach((b, i) => {
    const q = pose[b.name] || [0, 0, 0, 1];
    if (!b.parent) return void J.push({ q, p: [0, 0, 0], o: AT[i] });
    const m = J[INDEX[b.parent]],
      o = AT[INDEX[b.parent]],
      l = AT[i].map((v, k) => v - o[k] + (b.name === 'hips' && pose.at ? pose.at[k] : 0)),
      r = rot(m.q, l);
    // a child's larger head: it grows from the neck, and the hair on it with it
    const s = b.name === 'head' ? big : (m.s ?? 1);
    J.push({ q: qm(m.q, q), p: r.map((v, k) => v * (m.s ?? 1) + m.p[k]), o: AT[i], s });
  });
  for (const h of HELPERS) {
    const q = share([], pose[h.child] || [0, 0, 0, 1], h);
    J.push({ q: qm(J[INDEX[h.parent]].q, q), p: J[INDEX[h.child]].p, o: AT[INDEX[h.child]] });
  }
  if (J.length !== JOINTS) throw new Error('joints');
  return J;
}
const norm = (v) => {
    const l = Math.hypot(...v) || 1;
    return v.map((e) => e / l);
  },
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  off = (v, d) => {
    const k = v[0] * d[0] + v[1] * d[1] + v[2] * d[2];
    return norm(v.map((e, i) => e - d[i] * k));
  };
/** the turn that takes axes a (three perpendicular unit vectors) to axes b */
function between(a, b) {
  const M = [0, 1, 2].map((i) => [0, 1, 2].map((j) => a[0][j] * b[0][i] + a[1][j] * b[1][i] + a[2][j] * b[2][i])),
    t = M[0][0] + M[1][1] + M[2][2];
  let q;
  if (t > 0) q = [M[2][1] - M[1][2], M[0][2] - M[2][0], M[1][0] - M[0][1], t + 1];
  else if (M[0][0] > M[1][1] && M[0][0] > M[2][2])
    q = [1 + M[0][0] - M[1][1] - M[2][2], M[0][1] + M[1][0], M[0][2] + M[2][0], M[2][1] - M[1][2]];
  else if (M[1][1] > M[2][2])
    q = [M[0][1] + M[1][0], 1 + M[1][1] - M[0][0] - M[2][2], M[1][2] + M[2][1], M[0][2] - M[2][0]];
  else q = [M[0][2] + M[2][0], M[1][2] + M[2][1], 1 + M[2][2] - M[0][0] - M[1][1], M[1][0] - M[0][1]];
  const l = Math.hypot(...q);
  return q.map((v) => v / l);
}
/**
 * Point an arm in world directions, whatever the body under it does. upper, fore: which way each half goes; back: where the back of
 * the hand faces. Returns the pose with that arm set.
 */
export function reach(pose, s, upper, fore, back) {
  const k = s === 'L' ? 1 : -1,
    A = Math.SQRT1_2,
    rest = [
      [k * A, -A, 0],
      [k * A, A, 0],
      [0, 0, 1],
    ],
    none = [0, 0, 0, 1],
    axes = (d, n) => [d, n, cross(d, n).map((v) => v * k)],
    inv = (q) => [-q[0], -q[1], -q[2], q[3]],
    u = norm(upper),
    f = norm(fore),
    t = off(f, u),
    under = ['hips', 'spine', 'chest', 'clav' + s].reduce((q, b) => qm(q, pose[b] || none), none),
    a = between(
      rest,
      axes(
        u,
        cross(t, u).map((v) => v * k),
      ),
    ),
    b = between(rest, axes(f, off(back, f)));
  return { ...pose, ['uparm' + s]: qm(inv(under), a), ['forearm' + s]: qm(inv(a), b) };
}
/** where a point of the rest pose goes with one joint */
export const move = (j, p) =>
  rot(
    j.q,
    p.map((v, i) => v - j.o[i]),
  ).map((v, i) => v + j.p[i]);
/** moved positions and normals. mesh: { P, N, J, K } */
export function skin(m, J) {
  const n = m.P.length / 3,
    P = new Float32Array(n * 3),
    N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 4; k++) {
      const w = m.K[i * 4 + k];
      if (!w) continue;
      const j = J[m.J[i * 4 + k]],
        z = j.s || 1,
        a = rot(j.q, [(m.P[i * 3] - j.o[0]) * z, (m.P[i * 3 + 1] - j.o[1]) * z, (m.P[i * 3 + 2] - j.o[2]) * z]),
        b = rot(j.q, [m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2]]);
      for (let c = 0; c < 3; c++) {
        P[i * 3 + c] += w * (a[c] + j.p[c]);
        N[i * 3 + c] += w * b[c];
      }
    }
  return { ...m, P, N };
}
