// Clothes that hang, slide and swing. Two layers, the way film costumes are done: a light coarse cloth that is simulated live in the wearer's own
// space, and the fine folded cloth the tailor draped (assets-src/tailor.mjs), wrapped round it on the graphics chip. The folds change with the pose.
import { THREE } from './render.js';
import { clamp, smooth, lerp } from './util.js';
import { refine, surface, normals, BODY } from './refine.js';
const qa = new THREE.Quaternion(),
  qb = new THREE.Quaternion(),
  qc = new THREE.Quaternion(),
  qd = new THREE.Quaternion(),
  va = new THREE.Vector3(),
  vb = new THREE.Vector3(),
  mx = new THREE.Matrix4();
const raw = (b, T) => {
  const s = atob(b),
    u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return new T(u.buffer);
};
/** GLSL: find this point on the live cloth, then carry it out along its fold */
export const WRAP = `uniform highp sampler2D tM; uniform float uN; uniform vec2 uK; attribute vec4 aO; attribute vec2 aU; attribute vec3 oA,oB,nB; attribute float edge; attribute vec3 rest;
  vec4 clo(float i){ return texelFetch(tM,ivec2(int(mod(i,128.)),int(i/128.)),0); }
  void cloth(out vec3 P,out vec3 N,out float C){ vec4 w=vec4((1.-aU.x)*(1.-aU.y),aU.x*(1.-aU.y),aU.x*aU.y,(1.-aU.x)*aU.y); vec4 a=clo(aO.x),b=clo(aO.y),c=clo(aO.z),d=clo(aO.w); vec4 p=a*w.x+b*w.y+c*w.z+d*w.w;
    vec3 n=normalize(clo(aO.x+uN).xyz*w.x+clo(aO.y+uN).xyz*w.y+clo(aO.z+uN).xyz*w.z+clo(aO.w+uN).xyz*w.w), e=b.xyz-a.xyz, t=normalize(e-n*dot(e,n)), u=cross(n,t);
    float k=mix(uK.y,uK.x,smoothstep(-.06,.06,rest.x)), g=p.w; vec3 o=mix(oA,oB,k)*.12*g, l=mix(normal,nB,k); l=normalize(vec3(l.xy*g,l.z+1e-4)); P=p.xyz+t*o.x+u*o.y+n*o.z; N=normalize(t*l.x+u*l.y+n*l.z); C=p.w; }\n`;

class Garment {
  constructor(actor, d, kind, o) {
    Object.assign(this, { actor, kind, o });
    const n = (this.n = d.n),
      tee = kind === 'tee';
    this.rest = Float32Array.from(d.p);
    this.x = Float32Array.from(d.p);
    this.v = new Float32Array(n * 3);
    this.t = Float32Array.from(d.p);
    this.J = Uint8Array.from(d.j);
    this.W = Float32Array.from(d.w);
    const q = d.q,
      R = this.rest,
      F = d.flat,
      A = (this.arm = d.a ? Float32Array.from(d.a) : new Float32Array(n));
    // threads: as long as they ever get in any of the poses the tailor tried
    const pz = [R, ...d.poses],
      Lr = (a, b) =>
        Math.max(
          ...pz.map((P) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2])),
        ),
      S = (this.S = refine(n, q)),
      Cn = [],
      seen = new Set(),
      put = (a, b, k, c) => {
        if (a === b) return;
        const K = a < b ? a * 65536 + b : b * 65536 + a;
        if (seen.has(K)) return;
        seen.add(K);
        Cn.push([a, b, Lr(a, b), k, c]);
      };
    for (const e of S.edges) put(e.a, e.b, 1, e.f.length < 2 ? 0.5 : 0.2);
    for (let i = 0; i < q.length; i += 4) {
      put(q[i], q[i + 2], 0.3, 0.08);
      put(q[i + 1], q[i + 3], 0.3, 0.08);
    }
    for (const e of S.edges)
      if (e.f.length === 2) {
        const nb = (f, v, w) => {
          for (let k = 0; k < 4; k++)
            if (q[f * 4 + k] === v) {
              const a = q[f * 4 + ((k + 1) % 4)],
                b = q[f * 4 + ((k + 3) % 4)];
              return a === w ? b : a;
            }
        };
        put(nb(e.f[0], e.a, e.b), nb(e.f[1], e.a, e.b), 0.1, 0.1);
        put(nb(e.f[0], e.b, e.a), nb(e.f[1], e.b, e.a), 0.1, 0.1);
      }
    let s = 7;
    for (let i = Cn.length - 1; i > 0; i--) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      const j = s % (i + 1);
      [Cn[i], Cn[j]] = [Cn[j], Cn[i]];
    }
    const N = (this.cn = Cn.length);
    this.ca = Uint16Array.from(Cn.map((c) => c[0]));
    this.cb = Uint16Array.from(Cn.map((c) => c[1]));
    this.cl = Float32Array.from(Cn.map((c) => c[2]));
    this.ck = Float32Array.from(Cn.map((c) => c[3]));
    // held where real clothes are held: at the collar and the waistband, lightly over the shoulders. Everything else hangs
    /* the tailor drapes the leg over a flat foot, which leaves it sitting forward. Centre it on the ankle, so the heel stays inside when it lifts */
    if (!tee) {
      const lowZ = (i) => smooth(0.52, 0.2, F[i * 2 + 1]);
      const lv = new Map();
      for (let i = 0; i < n; i++)
        if (d.leg[i] && lowZ(i) > 0) {
          const k = d.leg[i] + '|' + F[i * 2 + 1].toFixed(3);
          (lv.get(k) || lv.set(k, []).get(k)).push(i);
        }
      for (const L of lv.values()) {
        let mz = 0,
          mxx = 0;
        for (const i of L) {
          mz += R[i * 3 + 2] / L.length;
          mxx += R[i * 3] / L.length;
        }
        const v = F[L[0] * 2 + 1],
          cz = lerp(-0.024, 0.006, smooth(0.12, 0.5, v)),
          cx = (d.leg[L[0]] > 0 ? 1 : -1) * 0.105,
          k = lowZ(L[0]);
        for (const i of L) {
          R[i * 3 + 2] += (cz - mz) * k;
          R[i * 3] += (cx - mxx) * k * 0.8;
        }
      }
      this.x.set(R);
    }
    this.floor = 0.012;
    this.pin = new Float32Array(n);
    this.far = new Float32Array(n);
    this.back = new Float32Array(n);
    this.q = Uint16Array.from(q);
    this.tn = new Float32Array(n * 3);
    const c = d.cut;
    for (let i = 0; i < n; i++) {
      const u = Math.abs(F[i * 2]),
        v = F[i * 2 + 1];
      if (tee) {
        const nk =
            d.b[i] === 1 ? 1 : smooth(0.085, 0.02, Math.hypot(Math.max(0, u - c.nw), v - 1.475) * (v > 1.4 ? 1 : 9)),
          top = smooth(1.3, 1.44, v) * (1 - A[i]);
        this.pin[i] = Math.max(0.9 * nk, 0.1 * top, 0.05 * A[i], 0.008);
        this.far[i] = Math.min(lerp(0.22, 0.006, nk), lerp(0.22, 0.045, top), lerp(0.22, 0.075, A[i]));
        this.back[i] = Math.min(lerp(0.1, 0.022, top), lerp(0.1, 0.035, A[i]));
      } else {
        const w = smooth(c.waist - 0.075, c.waist - 0.01, v);
        const lo = smooth(0.5, 0.18, v);
        this.pin[i] = Math.max(w, lerp(0.022, 0.07, lo));
        this.far[i] = lerp(lerp(0.15, 0.11, lo), 0.004, w);
        this.back[i] = lerp(lerp(0.05, 0.03, lo), 0.004, w);
      }
    }
    this.ia = new Uint16Array(N);
    this.ib = new Uint16Array(N);
    this.l2 = new Float32Array(N);
    this.ka = new Float32Array(N);
    this.kb = new Float32Array(N);
    this.sp = new Float32Array(N);
    this.cp = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = this.ca[i],
        b = this.cb[i],
        wa = 1 - this.pin[a] * 0.95,
        wb = 1 - this.pin[b] * 0.95,
        k = (this.ck[i] * 2) / (wa + wb + 1e-6);
      this.ia[i] = a * 3;
      this.ib[i] = b * 3;
      this.l2[i] = this.cl[i] ** 2;
      this.ka[i] = k * wa;
      this.kb[i] = k * wb;
      this.sp[i] = 1;
      this.cp[i] = Cn[i][4] / Cn[i][3];
    }
    this.B = o.body.map((b) => ({ ...b }));
    this.mask = new Uint32Array(n);
    this.B.forEach((b, k) => {
      for (let i = 0; i < n; i++) {
        const x = d.leg?.[i] || R[i * 3],
          y = R[i * 3 + 1],
          L = b.layer;
        let on = false;
        if (tee) {
          if (L === 'T') on = A[i] < 0.9 || y > 1.36;
          else if (L[0] === 'A') on = A[i] > 0.1 && x > 0 === (L[1] === 'L');
          else on = b.bone.startsWith('leg') && y < 1.1;
        } else {
          if (L === 'T') on = y > 0.7 && y < 1.3;
          else if (L[0] === 'L') on = x > 0 === (L[1] === 'L') || y > 0.84;
        }
        if (on) this.mask[i] |= 1 << k;
      }
    });
    this.dn = new Float32Array(this.o.names.length * 3);
    this.main = Uint8Array.from({ length: n }, (_, i) => {
      const w = d.w.slice(i * 4, i * 4 + 4),
        b = d.j[i * 4 + w.indexOf(Math.max(...w))],
        nm = this.o.names[b];
      return /clav|arm/.test(nm) ? this.o.names.indexOf('chest') : b;
    });
    this.N = S.n;
    this.pos = new Float32Array(S.n * 3);
    this.nor = new Float32Array(S.n * 3);
    this.cr = new Float32Array(n).fill(1);
    this.ea = Uint16Array.from(S.edges.map((e) => e.a));
    this.eb = Uint16Array.from(S.edges.map((e) => e.b));
    this.el = Float32Array.from(S.edges.map((e) => Lr(e.a, e.b)));
    this.cn_ = new Float32Array(n);
    for (const e of S.edges) {
      this.cn_[e.a]++;
      this.cn_[e.b]++;
    }
    this.sideOf = Float32Array.from({ length: n }, (_, i) =>
      d.leg?.[i] ? d.leg[i] * 0.5 + 0.5 : clamp(0.5 + R[i * 3] / 0.1),
    );
    this.fix = this.fits(d.poses);
    if (!tee) for (const f of this.fix) f.fill(0);
    /* trousers follow the leg itself; a sitting pose would pull them off a running one */ if (tee)
      for (const f of this.fix)
        for (let i = 0; i < n; i++) {
          const k = clamp(1 - this.pin[i] * 1.6);
          for (let c = 0; c < 3; c++) f[i * 3 + c] *= k;
        }
    this.K2 = [0, 0];
    this.wrap(d.fine);
    this.fresh = true;
  }
  /** the fine cloth, ready to be wrapped round the live one */
  wrap(f) {
    const S = this.S,
      own = raw(f.own, Uint16Array),
      at = raw(f.at, Uint8Array),
      flat = raw(f.flat, Int16Array),
      side = raw(f.side, Int8Array),
      tag = raw(f.tag, Int8Array),
      q = raw(f.q, Uint16Array),
      sets = Object.values(f.sets).map((s) => ({ o: raw(s.off, Int16Array), n: raw(s.nl, Int8Array) })),
      n = f.n,
      W = this.o.thick ?? (0.006 / 0.12) * 32767;
    const E = new Map(),
      k_ = (a, b) => (a < b ? a * 65536 + b : b * 65536 + a),
      inn = new Map();
    for (let i = 0; i < q.length; i += 4)
      for (let k = 0; k < 4; k++) {
        const a = q[i + k],
          b = q[i + ((k + 1) % 4)],
          K = k_(a, b);
        if (E.has(K)) E.delete(K);
        else E.set(K, [a, b, q[i + ((k + 3) % 4)], q[i + ((k + 2) % 4)]]);
      }
    const rim = [...E.values()],
      rv = new Map();
    for (const [a, b, c, d] of rim) {
      for (const [v, w] of [
        [a, c],
        [b, d],
      ])
        if (!rv.has(v)) {
          rv.set(v, rv.size);
          inn.set(v, w);
        }
    }
    const m = rv.size,
      T = n + m * 2;
    const aO = new Uint16Array(T * 4),
      aU = new Uint8Array(T * 2),
      rest = new Float32Array(T * 3),
      edge = new Float32Array(T).fill(0.2),
      O = sets.map(() => new Int16Array(T * 4)),
      Nn = sets.map(() => new Int8Array(T * 4)),
      uv = new Float32Array(T * 2);
    const put = (i, j, back) => {
      for (let k = 0; k < 4; k++) aO[i * 4 + k] = S.quads[own[j] * 4 + k];
      aU[i * 2] = (at[j] & 3) * 127.5;
      aU[i * 2 + 1] = (at[j] >> 2) * 127.5;
      const u = (flat[j * 2] / 32767) * 2,
        v = (flat[j * 2 + 1] / 32767) * 2;
      rest[i * 3] = u;
      rest[i * 3 + 1] = v;
      rest[i * 3 + 2] = side[j] * 0.1;
      uv[i * 2] = u;
      uv[i * 2 + 1] = v;
      sets.forEach((s, z) => {
        for (let k = 0; k < 3; k++) {
          O[z][i * 4 + k] = clamp(s.o[j * 3 + k] - (back ? (s.n[j * 3 + k] / 127) * W : 0), -32767, 32767);
          Nn[z][i * 4 + k] = back === 2 ? -s.n[j * 3 + k] : s.n[j * 3 + k];
        }
      });
    };
    for (let i = 0; i < n; i++) put(i, i, 0);
    for (const [v, i] of rv) {
      put(n + i, v, 1);
      put(n + m + i, inn.get(v), 2);
      edge[n + i] = edge[n + m + i] = -0.01;
    }
    {
      const H = [...rv.keys()],
        adj = Array.from({ length: n }, () => []);
      for (const v of H) edge[v] = 0;
      for (let i = 0; i < q.length; i += 4)
        for (let k = 0; k < 4; k++) {
          const a = q[i + k],
            b = q[i + ((k + 1) % 4)],
            l = Math.hypot(rest[a * 3] - rest[b * 3], rest[a * 3 + 1] - rest[b * 3 + 1]);
          adj[a].push([b, l]);
          adj[b].push([a, l]);
        }
      while (H.length) {
        const v = H.shift();
        if (edge[v] > 0.06) continue;
        for (const [b, l] of adj[v])
          if (edge[v] + l < edge[b] - 1e-5) {
            edge[b] = edge[v] + l;
            H.push(b);
          }
      }
    }
    for (let i = 0; i < T; i++) {
      const f = i < n ? edge[i] : 0;
      if (f < 0.035 && Math.abs(rest[i * 3 + 1]) > 0.5) {
        const k = lerp(0.45, 1, smooth(0, 0.035, f));
        for (const A of O) for (let c = 0; c < 3; c++) if (i < n) A[i * 4 + c] *= k;
      }
    }
    for (const [v, i] of rv)
      for (const b of [1, 2])
        sets.forEach((s, z) => {
          const a = b === 1 ? n + i : n + m + i,
            j = b === 1 ? v : inn.get(v),
            k = lerp(0.45, 1, smooth(0, 0.035, edge[j]));
          if (rest[a * 3 + 1] > 0.5)
            for (let c = 0; c < 3; c++)
              O[z][a * 4 + c] = clamp(s.o[j * 3 + c] * k - (s.n[j * 3 + c] / 127) * W, -32767, 32767);
        });
    const idx = [];
    for (let i = 0; i < q.length; i += 4) idx.push(q[i], q[i + 1], q[i + 2], q[i], q[i + 2], q[i + 3]);
    for (const [a, b] of rim) {
      const a1 = n + rv.get(a),
        b1 = n + rv.get(b),
        a2 = a1 + m,
        b2 = b1 + m;
      idx.push(b, a, a1, b, a1, b1, b1, a1, a2, b1, a2, b2);
    }
    const g = (this.geo = new THREE.BufferGeometry()),
      B = THREE.BufferAttribute;
    g.setAttribute('position', new B(rest, 3));
    g.setAttribute('rest', g.attributes.position);
    g.setAttribute('normal', new B(Nn[0], 4, true));
    g.setAttribute('nB', new B(Nn[1], 4, true));
    g.setAttribute('oA', new B(O[0], 4, true));
    g.setAttribute('oB', new B(O[1], 4, true));
    g.setAttribute('aO', new B(aO, 4));
    g.setAttribute('aU', new B(aU, 2, true));
    g.setAttribute('edge', new B(edge, 1));
    g.setAttribute('uv', new B(uv, 2));
    g.setIndex(new B(T > 65535 ? Uint32Array.from(idx) : Uint16Array.from(idx), 1));
    this.fineOf = { own, at, n: T, src: (i) => (i < n ? i : null) };
    const h = Math.ceil((S.n * 2) / 128);
    this.td = new Float32Array(128 * h * 4);
    this.tex = new THREE.DataTexture(this.td, 128, h, THREE.RGBAFormat, THREE.FloatType);
    this.tex.needsUpdate = true;
    this.u = { tM: { value: this.tex }, uN: { value: S.n }, uK: { value: new THREE.Vector2() } };
  }
  /** hold the folds down where a strap presses on them */
  press(path, r = 0.045) {
    const g = this.geo,
      a = g.attributes,
      S = this.S,
      R = surface(S, this.rest, new Float32Array(S.n * 3));
    for (let i = 0; i < a.rest.count; i++) {
      const j = a.aO.array[i * 4] * 3;
      let m = 9;
      for (const p of path) {
        const d = (R[j] - p[0]) ** 2 + (R[j + 1] - p[1]) ** 2 + (R[j + 2] - p[2]) ** 2;
        if (d < m) m = d;
      }
      const f = lerp(0.12, 1, smooth(0.012, r, Math.sqrt(m)));
      if (f < 1) for (const k of ['oA', 'oB']) for (let c = 0; c < 3; c++) a[k].array[i * 4 + c] *= f;
    }
    a.oA.needsUpdate = a.oB.needsUpdate = true;
  }
  /** what the tailor's key poses add to plain skinning, so the live cloth is pulled towards a real drape and not a bent tube */
  fits(poses) {
    const n = this.n,
      nm = this.o.names,
      h = this.o.rest,
      I = (b) => nm.indexOf(b),
      tee = this.kind === 'tee',
      M = nm.map(() => {
        const e = new Float32Array(16);
        e[0] = e[5] = e[10] = e[15] = 1;
        return e;
      }),
      about = (p, Q) => {
        const c = new THREE.Vector3(...p),
          m = new THREE.Matrix4().makeRotationFromQuaternion(Q),
          t = c.clone().sub(c.clone().applyMatrix4(m));
        m.setPosition(t);
        return m;
      },
      ax = (x, y, z, a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(x, y, z), a);
    return poses.map((P, z) => {
      const T = tee
        ? [
            { lift: -0.46, fwd: 0.1 },
            { lift: 1.75, fwd: 0.25 },
          ][z]
        : [
            { hip: 0, knee: 0 },
            { hip: 1.05, knee: 1.35 },
          ][z];
      for (const [s, S] of [
        ['L', 1],
        ['R', -1],
      ]) {
        if (tee)
          M[I('arm' + s)].set(
            about([0.18 * S, 1.415, -0.008], ax(1, 0, 0, -T.fwd)).multiply(
              about([0.18 * S, 1.415, -0.008], ax(0, 0, 1, T.lift * S)),
            ).elements,
          );
        else {
          const H = about([0.088 * S, 0.93, 0], ax(1, 0, 0, -T.hip));
          M[I('leg' + s)].set(H.elements);
          M[I('shin' + s)].set(H.clone().multiply(about([0.098 * S, 0.505, 0.008], ax(1, 0, 0, T.knee))).elements);
        }
      }
      this.skin(M);
      const d = new Float32Array(n * 3);
      for (let i = 0; i < n * 3; i++) d[i] = clamp(P[i] - this.t[i], -0.09, 0.09);
      return d;
    });
  }
  normals(p, nr) {
    return normals(this.S.quads, p, nr);
  }
  surface(x, out) {
    return surface(this.S, x, out);
  }
  /** where the cloth would sit if it followed the body exactly. Shoulders, hips and knees turn in an arc round the joint, so nothing pinches; a sleeve ignores the arm's own twist */
  skin(M) {
    const { n, J, W, rest: R, t } = this;
    let K = this.K;
    if (!K) K = this.K = this.joints();
    const N = 48,
      put = (o, q, P) => {
        const f = (o.m ||= new Float32Array((N + 1) * 9));
        o.P = P;
        for (let i = 0; i <= N; i++) {
          qa.identity().slerp(q, i / N);
          const { x, y, z, w } = qa,
            j = i * 9;
          f[j] = 1 - 2 * (y * y + z * z);
          f[j + 1] = 2 * (x * y - z * w);
          f[j + 2] = 2 * (x * z + y * w);
          f[j + 3] = 2 * (x * y + z * w);
          f[j + 4] = 1 - 2 * (x * x + z * z);
          f[j + 5] = 2 * (y * z - x * w);
          f[j + 6] = 2 * (x * z - y * w);
          f[j + 7] = 2 * (y * z + x * w);
          f[j + 8] = 1 - 2 * (x * x + y * y);
        }
      };
    const at = (e, h) => [
        e[0] * h[0] + e[4] * h[1] + e[8] * h[2] + e[12],
        e[1] * h[0] + e[5] * h[1] + e[9] * h[2] + e[13],
        e[2] * h[0] + e[6] * h[1] + e[10] * h[2] + e[14],
      ],
      quat = (e, q) => q.setFromRotationMatrix(mx.fromArray(e));
    for (const o of K.j) {
      const A = M[o.from],
        B = M[o.to];
      if (o.swing) {
        va.set(...o.dir).applyQuaternion(quat(A, qb));
        vb.set(...o.dir).applyQuaternion(quat(B, qc));
        qd.setFromUnitVectors(va.normalize(), vb.normalize());
      } else qd.copy(quat(B, qc)).multiply(quat(A, qb).invert());
      if (qd.w < 0) qd.set(-qd.x, -qd.y, -qd.z, -qd.w);
      o.ang = 2 * Math.acos(Math.min(1, qd.w));
      put(o, qd, at(A, o.h));
    }
    const { bw, bj, k0, a0, k1, a1 } = K;
    for (let i = 0; i < n; i++) {
      let X = 0,
        Y = 0,
        Z = 0;
      const j = i * 3,
        x = R[j],
        y = R[j + 1],
        z = R[j + 2];
      for (let k = i * 5; k < i * 5 + 5; k++) {
        const w = bw[k];
        if (w < 0.004) continue;
        const e = M[bj[k]];
        X += w * (e[0] * x + e[4] * y + e[8] * z + e[12]);
        Y += w * (e[1] * x + e[5] * y + e[9] * z + e[13]);
        Z += w * (e[2] * x + e[6] * y + e[10] * z + e[14]);
      }
      for (let s = 0; s < 2; s++) {
        const a = s ? a1[i] : a0[i];
        if (a <= 0) continue;
        const o = K.j[s ? k1[i] : k0[i]],
          f = o.m,
          P = o.P,
          u = Math.round(a * N) * 9,
          dx = X - P[0],
          dy = Y - P[1],
          dz = Z - P[2];
        let qx = P[0] + f[u] * dx + f[u + 1] * dy + f[u + 2] * dz,
          qy = P[1] + f[u + 3] * dx + f[u + 4] * dy + f[u + 5] * dz,
          qz = P[2] + f[u + 6] * dx + f[u + 7] * dy + f[u + 8] * dz;
        const m = s ? 0 : K.mix[i];
        if (m > 0) {
          const o2 = K.j[k0[i] ^ 1],
            f2 = o2.m,
            Q = o2.P,
            ex = X - Q[0],
            ey = Y - Q[1],
            ez = Z - Q[2];
          qx += (Q[0] + f2[u] * ex + f2[u + 1] * ey + f2[u + 2] * ez - qx) * m;
          qy += (Q[1] + f2[u + 3] * ex + f2[u + 4] * ey + f2[u + 5] * ez - qy) * m;
          qz += (Q[2] + f2[u + 6] * ex + f2[u + 7] * ey + f2[u + 8] * ez - qz) * m;
        }
        X = qx;
        Y = qy;
        Z = qz;
      }
      t[j] = X;
      t[j + 1] = Y;
      t[j + 2] = Z;
    }
  }
  /** split each point's weights into "which part of the trunk" and "how far round each joint" */
  joints() {
    const { n, J, W, rest: R, kind } = this,
      nm = this.o.names,
      h = this.o.rest,
      dir = this.o.dir,
      I = (b) => nm.indexOf(b),
      tee = kind === 'tee',
      K = {
        bw: new Float32Array(n * 5),
        bj: new Uint8Array(n * 5),
        k0: new Uint8Array(n),
        a0: new Float32Array(n),
        k1: new Uint8Array(n),
        a1: new Float32Array(n),
        mix: new Float32Array(n),
      };
    K.j = tee
      ? ['L', 'R'].map((s) => ({
          from: I('clav' + s),
          to: I('arm' + s),
          h: h[I('arm' + s)],
          dir: dir['arm' + s].toArray(),
          swing: 1,
        }))
      : [
          ...['L', 'R'].map((s) => ({ from: I('hips'), to: I('leg' + s), h: h[I('leg' + s)] })),
          ...['L', 'R'].map((s) => ({ from: I('leg' + s), to: I('shin' + s), h: h[I('shin' + s)] })),
        ];
    for (let i = 0; i < n; i++) {
      const g = {};
      for (let k = 0; k < 4; k++) {
        const b = nm[J[i * 4 + k]];
        g[b] = (g[b] || 0) + W[i * 4 + k];
      }
      const w = (b) => g[b] || 0;
      if (tee) {
        const s = R[i * 3] > 0 ? 0 : 1,
          S = 'LR'[s],
          a = w('arm' + S),
          c = 1 - a,
          u = a < 0.02 ? 0 : smooth(0.0, 0.5, a);
        K.k0[i] = s;
        K.a0[i] = a;
        ['hips', 'spine', 'chest', 'clav' + S].forEach((b, k) => {
          K.bj[i * 5 + k] = I(b);
          K.bw[i * 5 + k] = (c > 0.001 ? w(b) / c : 0) * (1 - u) + (k === 3 ? u : 0);
        });
        if (c <= 0.001) {
          K.bw[i * 5 + 3] = 1;
        }
      } else {
        const L = w('legL') + w('shinL'),
          Rr = w('legR') + w('shinR'),
          l = L + Rr,
          s = L >= Rr ? 0 : 1;
        K.bj[i * 5] = I('hips');
        K.bw[i * 5] = 1;
        K.k0[i] = s;
        K.a0[i] = l;
        K.mix[i] = l > 0.001 ? Math.min(L, Rr) / l : 0;
        K.k1[i] = 2 + s;
        K.a1[i] = l > 0.001 ? (w('shinL') + w('shinR')) / l : 0;
      }
    }
    return K;
  }
  facing() {
    const Q = this.q,
      p = this.t,
      nr = this.tn;
    nr.fill(0);
    for (let i = 0; i < Q.length; i += 4) {
      const a = Q[i] * 3,
        b = Q[i + 1] * 3,
        c = Q[i + 2] * 3,
        d = Q[i + 3] * 3,
        ux = p[c] - p[a],
        uy = p[c + 1] - p[a + 1],
        uz = p[c + 2] - p[a + 2],
        vx = p[d] - p[b],
        vy = p[d + 1] - p[b + 1],
        vz = p[d + 2] - p[b + 2],
        x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx;
      for (const k of [a, b, c, d]) {
        nr[k] += x;
        nr[k + 1] += y;
        nr[k + 2] += z;
      }
    }
    for (let i = 0; i < nr.length; i += 3) {
      const l = 1 / (Math.hypot(nr[i], nr[i + 1], nr[i + 2]) || 1);
      nr[i] *= l;
      nr[i + 1] *= l;
      nr[i + 2] *= l;
    }
  }
  collide(fr) {
    const { n, x, B, mask, p0 } = this;
    for (let k = 0; k < B.length; k++) {
      const b = B[k],
        [ax, ay, az] = b.A,
        dx = b.E[0] - ax,
        dy = b.E[1] - ay,
        dz = b.E[2] - az,
        L = 1 / (dx * dx + dy * dy + dz * dz + 1e-9),
        bit = 1 << k,
        r0 = b.r0,
        dr = b.r1 - b.r0;
      for (let i = 0; i < n; i++)
        if (mask[i] & bit) {
          const j = i * 3,
            px = x[j] - ax,
            py = x[j + 1] - ay,
            pz = x[j + 2] - az;
          let u = (px * dx + py * dy + pz * dz) * L;
          u = u < 0 ? 0 : u > 1 ? 1 : u;
          const qx = px - dx * u,
            qy = py - dy * u,
            qz = pz - dz * u,
            r = r0 + dr * u,
            d2 = qx * qx + qy * qy + qz * qz;
          if (d2 < r * r && d2 > 1e-10) {
            const d = Math.sqrt(d2),
              s = (r - d) / d;
            x[j] += qx * s;
            x[j + 1] += qy * s;
            x[j + 2] += qz * s;
            x[j] += (p0[j] - x[j]) * fr;
            x[j + 1] += (p0[j + 1] - x[j + 1]) * fr;
            x[j + 2] += (p0[j + 2] - x[j + 2]) * fr;
          }
        }
    }
  }
  /** M: bone matrices in the wearer's space. mv: how the wearer's space itself moved, so the cloth can lag behind it */
  step(M, dt, mv) {
    const { n, x, v, t, pin, far, back, tn, ia, ib, l2, ka, kb, sp, cp, cn } = this;
    const main = this.main,
      dn_ = this.dn;
    for (let b = 0; b < M.length; b++) {
      dn_[b * 3] = -M[b][4];
      dn_[b * 3 + 1] = -M[b][5];
      dn_[b * 3 + 2] = -M[b][6];
    }
    this.skin(M);
    this.pose(M);
    this.facing();
    for (const b of this.B) {
      const e = M[b.i],
        T = (p, o) => {
          o[0] = e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12];
          o[1] = e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13];
          o[2] = e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14];
        };
      T(b.a, b.A);
      T(b.e, b.E);
    }
    if (this.fresh) {
      x.set(t);
      v.fill(0);
    }
    const p0 = (this.p0 ||= new Float32Array(n * 3)),
      damp = Math.exp(-dt * (this.o.damp ?? 5)),
      g = -9.8 * dt * dt * 0.8,
      kr = this.o.lag ?? 0.3,
      rc = mv ? Math.cos(mv.r * kr) : 1,
      rs = mv ? Math.sin(mv.r * kr) : 0;
    for (let i = 0; i < n; i++) {
      const j = i * 3;
      let X = x[j],
        Y = x[j + 1],
        Z = x[j + 2];
      if (mv) {
        const nx = X * rc - Z * rs,
          nz = X * rs + Z * rc;
        X = nx;
        Z = nz;
        v[j] -= mv.ax;
        v[j + 1] -= mv.ay;
        v[j + 2] -= mv.az;
      }
      p0[j] = X;
      p0[j + 1] = Y;
      p0[j + 2] = Z;
      x[j] = X + v[j] * dt * damp;
      x[j + 1] = Y + v[j + 1] * dt * damp + g;
      x[j + 2] = Z + v[j + 2] * dt * damp;
      const a = pin[i];
      x[j] += (t[j] - x[j]) * a;
      x[j + 1] += (t[j + 1] - x[j + 1]) * a;
      x[j + 2] += (t[j + 2] - x[j + 2]) * a;
    }
    const its = this.o.its ?? 7;
    for (let it = 0; it < its; it++) {
      // edges, without a square root: close to exact when the length is nearly right, and much cheaper
      for (let c0 = 0; c0 < cn; c0++) {
        const c = it & 1 ? cn - 1 - c0 : c0,
          a = ia[c],
          b = ib[c],
          dx = x[b] - x[a],
          dy = x[b + 1] - x[a + 1],
          dz = x[b + 2] - x[a + 2],
          L = l2[c],
          s = 0.5 - L / (dx * dx + dy * dy + dz * dz + L),
          f = s > 0 ? sp[c] : cp[c],
          p = s * ka[c] * f,
          q = s * kb[c] * f;
        x[a] += dx * p;
        x[a + 1] += dy * p;
        x[a + 2] += dz * p;
        x[b] -= dx * q;
        x[b + 1] -= dy * q;
        x[b + 2] -= dz * q;
      }
      for (let i = 0; i < n; i++) {
        const j = i * 3,
          dx = x[j] - t[j],
          dy = x[j + 1] - t[j + 1],
          dz = x[j + 2] - t[j + 2],
          f = far[i],
          d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > f * f) {
          const s = f / Math.sqrt(d2);
          x[j] = t[j] + dx * s;
          x[j + 1] = t[j + 1] + dy * s;
          x[j + 2] = t[j + 2] + dz * s;
        }
        {
          const m = main[i] * 3,
            dn =
              (x[j] - t[j]) * this.dn[m] +
              (x[j + 1] - t[j + 1]) * this.dn[m + 1] +
              (x[j + 2] - t[j + 2]) * this.dn[m + 2] -
              0.01;
          if (dn > 0) {
            x[j] -= this.dn[m] * dn;
            x[j + 1] -= this.dn[m + 1] * dn;
            x[j + 2] -= this.dn[m + 2] * dn;
          }
        }
        const h =
          (x[j] - t[j]) * tn[j] + (x[j + 1] - t[j + 1]) * tn[j + 1] + (x[j + 2] - t[j + 2]) * tn[j + 2] + back[i];
        if (h < 0) {
          x[j] -= tn[j] * h;
          x[j + 1] -= tn[j + 1] * h;
          x[j + 2] -= tn[j + 2] * h;
        }
      }
      if (this.kind === 'pants') for (let j = 1; j < n * 3; j += 3) if (x[j] < this.floor) x[j] = this.floor;
      if (it > its - 4 || it === 1) this.collide(it === its - 1 ? 0.35 : 0);
    }
    const id = 1 / dt,
      vm = 5;
    for (let i = 0; i < n * 3; i++) {
      const q = (x[i] - p0[i]) * id;
      v[i] = q > vm ? vm : q < -vm ? -vm : q;
    }
  }
  /** how high each arm is, or how bent each knee, picks the folds and nudges the cloth towards the tailor's drape of that pose */
  pose(M) {
    const tee = this.kind === 'tee',
      nm = this.o.names,
      D = this.o.dir,
      I = (b) => nm.indexOf(b),
      t = this.t,
      F = this.fix,
      R = this.rest;
    const base = M[I(tee ? 'chest' : 'hips')];
    qb.setFromRotationMatrix(mx.fromArray(base)).invert();
    const lo = [0, 0],
      hi = [0, 0];
    ['L', 'R'].forEach((s, k) => {
      if (tee) {
        va.copy(D['arm' + s])
          .applyQuaternion(qc.setFromRotationMatrix(mx.fromArray(M[I('arm' + s)])))
          .applyQuaternion(qb);
        const el = Math.asin(clamp(va.y, -1, 1)) + 0.89;
        lo[k] = clamp(-el / 0.46);
        hi[k] = clamp(el / 1.75);
        this.K2[k] = smooth(0, 1, clamp((el + 0.3) / 1.7));
      } else {
        const a = qc.setFromRotationMatrix(mx.fromArray(M[I('leg' + s)])),
          b = qd.setFromRotationMatrix(mx.fromArray(M[I('shin' + s)]));
        hi[k] = clamp(a.angleTo(b) / 1.35);
        this.K2[k] = smooth(0, 1, hi[k]);
      }
    });
    const e = base;
    for (let i = 0; i < this.n; i++) {
      const j = i * 3,
        w = this.sideOf[i],
        l = lo[1] + (lo[0] - lo[1]) * w,
        h = hi[1] + (hi[0] - hi[1]) * w;
      if (l + h < 0.01) continue;
      const x = F[0][j] * l + F[1][j] * h,
        y = F[0][j + 1] * l + F[1][j + 1] * h,
        z = F[0][j + 2] * l + F[1][j + 2] * h;
      t[j] += e[0] * x + e[4] * y + e[8] * z;
      t[j + 1] += e[1] * x + e[5] * y + e[9] * z;
      t[j + 2] += e[2] * x + e[6] * y + e[10] * z;
    }
    this.u.uK.value.set(this.K2[0], this.K2[1]);
  }
  /** slack cloth folds deeper, tight cloth pulls flat */
  slack() {
    const { x, cr, cn_, ea, eb, el, n } = this,
      t = (this.ct ||= new Float32Array(n));
    t.fill(0);
    for (let i = 0; i < ea.length; i++) {
      const a = ea[i] * 3,
        b = eb[i] * 3,
        r = 1 - Math.sqrt((x[a] - x[b]) ** 2 + (x[a + 1] - x[b + 1]) ** 2 + (x[a + 2] - x[b + 2]) ** 2) / el[i];
      t[ea[i]] += r;
      t[eb[i]] += r;
    }
    for (let i = 0; i < n; i++) {
      const r = t[i] / cn_[i];
      cr[i] += (clamp(0.92 + (r > 0 ? r * 1.6 : r * 5), 0.3, 1.45) - cr[i]) * 0.25;
    }
  }
  draw() {
    this.slack();
    const { pos, nor, td, S, cr } = this,
      n = S.n;
    surface(S, this.x, pos);
    normals(S.quads, pos, nor);
    const { off, ix, wt } = S;
    for (let i = 0, j = 0, k = 0, m = n * 4; i < n; i++, j += 3, k += 4, m += 4) {
      let c = 0;
      for (let e = off[i], z = off[i + 1]; e < z; e++) c += cr[ix[e]] * wt[e];
      td[k] = pos[j];
      td[k + 1] = pos[j + 1];
      td[k + 2] = pos[j + 2];
      td[k + 3] = c;
      td[m] = nor[j];
      td[m + 1] = nor[j + 1];
      td[m + 2] = nor[j + 2];
    }
    this.tex.needsUpdate = true;
  }
}

/** drawn a touch nearer than it is, so cloth can't swallow it */
export const onTop = (m, d) => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>\n { vec4 q=projectionMatrix*(mvPosition+vec4(0.,0.,${d.toFixed(3)},0.)); gl_Position.z=q.z/q.w*gl_Position.w; }`,
    );
  };
  m.customProgramCacheKey = () => 'top' + d;
  return m;
};
/** a flat webbing strap that lies on the shirt, and the bag that hangs from it */
class Strap {
  constructor(g, side, color, bag) {
    this.g = g;
    const S = g.S,
      R = new Float32Array(g.N * 3);
    g.surface(g.rest, R);
    const nv = S.n,
      adj = Array.from({ length: nv }, () => []),
      P3 = (i) => [R[i * 3], R[i * 3 + 1], R[i * 3 + 2]],
      dist = (a, b) => Math.hypot(R[a * 3] - R[b * 3], R[a * 3 + 1] - R[b * 3 + 1], R[a * 3 + 2] - R[b * 3 + 2]);
    for (let f = 0; f < S.quads.length; f += 4)
      for (const [k, l] of [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
        [0, 2],
        [1, 3],
      ]) {
        const a = S.quads[f + k],
          b = S.quads[f + l],
          d = dist(a, b);
        adj[a].push([b, d]);
        adj[b].push([a, d]);
      }
    const near = (x, y, front) => {
        let b = 0,
          bd = 9;
        for (let i = 0; i < nv; i++) {
          const p = P3(i),
            d = Math.hypot(p[0] - x, p[1] - y, front === 0 ? p[2] * 0.6 : 0) + (front > 0 && p[2] < 0.02 ? 9 : 0);
          if (d < bd) {
            bd = d;
            b = i;
          }
        }
        return b;
      },
      top = near(side * 0.15, 1.5, 0),
      low = near(side * -0.19, 1.075, 1);
    const walk = (back) => {
      const D = new Float32Array(nv).fill(1e9),
        from = new Int32Array(nv).fill(-1),
        Q = [top];
      D[top] = 0;
      const ok = (i) => {
        const p = P3(i);
        if (Math.abs(p[0]) > 0.3) return false;
        const over = p[1] > 1.4 && Math.abs(p[0] - side * 0.15) < 0.07;
        return back ? p[2] < 0 || over || (p[0] * side < -0.13 && p[1] < 1.2) : p[2] > 0 || over;
      };
      while (Q.length) {
        Q.sort((a, b) => D[b] - D[a]);
        const v = Q.pop();
        if (v === low) break;
        for (const [w, d] of adj[v])
          if (ok(w) && D[v] + d < D[w] - 1e-6) {
            D[w] = D[v] + d;
            from[w] = v;
            if (!Q.includes(w)) Q.push(w);
          }
      }
      const L = [];
      for (let v = low; v >= 0; v = from[v]) L.push(v);
      return L.reverse();
    };
    const loop = [...walk(false), ...walk(true).reverse().slice(1, -1)],
      n = (this.n = 72),
      W = (p) => [0, 1, 2].map((k) => R[p.a * 3 + k] * (1 - p.t) + R[p.b * 3 + k] * p.t),
      len = [0];
    for (let i = 1; i <= loop.length; i++) len.push(len[i - 1] + dist(loop[i - 1], loop[i % loop.length]));
    this.s = Array.from({ length: n }, (_, i) => {
      const L = (i / n) * len[loop.length];
      let k = 0;
      while (k < loop.length - 1 && len[k + 1] < L) k++;
      return { a: loop[k], b: loop[(k + 1) % loop.length], t: clamp((L - len[k]) / (len[k + 1] - len[k] || 1)) };
    });
    this.c = new Float32Array(n * 3);
    this.m = new Float32Array(n * 3);
    this.tmp = new Float32Array(n * 3);
    let bi = 0,
      bd = 9;
    this.s.forEach((p, i) => {
      const q = W(p),
        d = Math.hypot(q[0] - side * -0.19, q[1] - 1.075) + (q[2] < 0 ? 9 : 0);
      if (d < bd) {
        bd = d;
        bi = i;
      }
    });
    this.bi = bi;
    let ki = 0;
    bd = 9;
    this.s.forEach((p, i) => {
      const q = W(p),
        d = Math.abs(q[1] - 1.33) + (q[2] < 0 ? 9 : 0);
      if (d < bd) {
        bd = d;
        ki = i;
      }
    });
    this.ki = ki;
    this.pos = new Float32Array(n * 4 * 3);
    this.nor = new Float32Array(n * 4 * 3);
    const ix = [];
    for (let i = 0; i < n; i++) {
      if (bag && (i - this.bi + 2 + n) % n < 4) continue;
      /* the bag hangs in this gap */ const a = i * 4,
        b = ((i + 1) % n) * 4;
      for (let k = 0; k < 4; k++) {
        const c = (k + 1) % 4;
        ix.push(a + k, b + k, b + c, a + k, b + c, a + c);
      }
    }
    const geo = (this.geo = new THREE.BufferGeometry());
    geo.setAttribute('position', (this.pa = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)));
    geo.setAttribute('normal', (this.na = new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage)));
    geo.setIndex(ix);
    this.mesh = new THREE.Mesh(
      geo,
      onTop(new THREE.MeshStandardMaterial({ color, roughness: 0.72, side: THREE.DoubleSide }), 0.03),
    );
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.03, 0.01),
      new THREE.MeshStandardMaterial({ color: '#1c1b1f', roughness: 0.35, metalness: 0.3 }),
    );
    this.buckle.castShadow = false; // it lies on the strap, which casts: its own shadow is never seen and costs two draws
    this.ring = [0, 1].map(() => {
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(0.0165, 0.0034, 7, 16),
        onTop(new THREE.MeshStandardMaterial({ color: '#c9ccd2', roughness: 0.3, metalness: 0.6 }), 0.032),
      );
      return r;
    });
    this.bag = bag;
    this.bq = null;
    this.side = side;
    g.press(this.s.map(W));
  }
  draw(dt) {
    const { n, s, c, m, tmp, g } = this,
      P = g.pos,
      N = g.nor;
    for (let i = 0; i < n; i++) {
      const { a, b, t } = s[i];
      for (let k = 0; k < 3; k++) {
        c[i * 3 + k] = P[a * 3 + k] * (1 - t) + P[b * 3 + k] * t;
        m[i * 3 + k] = N[a * 3 + k] * (1 - t) + N[b * 3 + k] * t;
      }
    }
    const sm = (A, it, w) => {
      for (; it--; ) {
        for (let i = 0; i < n; i++)
          for (let k = 0; k < 3; k++) {
            const p = ((i + n - 1) % n) * 3 + k,
              q = ((i + 1) % n) * 3 + k;
            tmp[i * 3 + k] = A[i * 3 + k] * (1 - w) + (A[p] + A[q]) * w * 0.5;
          }
        A.set(tmp);
      }
    };
    const T3 = this.g.B.filter((b) => b.layer === 'T' && b.bone !== 'neck');
    const out = () => {
      for (const b of T3) {
        const [ax, ay, az] = b.A,
          dx = b.E[0] - ax,
          dy = b.E[1] - ay,
          dz = b.E[2] - az,
          L = 1 / (dx * dx + dy * dy + dz * dz + 1e-9);
        for (let i = 0; i < n * 3; i += 3) {
          const px = c[i] - ax,
            py = c[i + 1] - ay,
            pz = c[i + 2] - az,
            u = clamp((px * dx + py * dy + pz * dz) * L),
            qx = px - dx * u,
            qy = py - dy * u,
            qz = pz - dz * u,
            r = b.r0 + (b.r1 - b.r0) * u + 0.006,
            d = Math.hypot(qx, qy, qz);
          if (d < r && d > 1e-5) {
            const k = (r - d) / d;
            c[i] += qx * k;
            c[i + 1] += qy * k;
            c[i + 2] += qz * k;
          }
        }
      }
    };
    for (let k = 0; k < 16; k++) {
      sm(c, 4, 1);
      out();
    } /* pulled tight round the body, however the shirt is moving underneath */
    {
      const nv = g.n,
        A = g.arm;
      for (let i = 0; i < n * 3; i += 3) {
        let W = 0,
          x = 0,
          y = 0,
          z = 0,
          d = 0;
        const L = (this.near ||= Array.from({ length: nv }, (_, v) => v).filter(
          (v) => A[v] <= 0.55 && g.rest[v * 3 + 1] > 0.95,
        ));
        for (const v of L) {
          const j = v * 3,
            dx = P[j] - c[i],
            dy = P[j + 1] - c[i + 1],
            dz = P[j + 2] - c[i + 2],
            q = dx * dx + dy * dy + dz * dz;
          if (q > 0.008) continue;
          const w = Math.exp(-q * 1800);
          W += w;
          x += N[j] * w;
          y += N[j + 1] * w;
          z += N[j + 2] * w;
          d += (dx * N[j] + dy * N[j + 1] + dz * N[j + 2]) * w;
        }
        if (W > 1e-6) {
          const l = 1 / (Math.hypot(x, y, z) || 1);
          m[i] = x * l;
          m[i + 1] = y * l;
          m[i + 2] = z * l;
          d /= W;
          c[i] += m[i] * d;
          c[i + 1] += m[i + 1] * d;
          c[i + 2] += m[i + 2] * d;
        }
      }
    } /* then laid on the cloth */
    const o = c.slice();
    sm(c, 5, 0.8);
    sm(m, 8, 0.8);
    for (let i = 0; i < n * 3; i += 3) {
      const l = 1 / (Math.hypot(m[i], m[i + 1], m[i + 2]) || 1);
      m[i] *= l;
      m[i + 1] *= l;
      m[i + 2] *= l;
      const d = (o[i] - c[i]) * m[i] + (o[i + 1] - c[i + 1]) * m[i + 1] + (o[i + 2] - c[i + 2]) * m[i + 2];
      tmp[i] = Math.max(0, d) + 0.0075;
    }
    for (let i = 0; i < n * 3; i += 3) {
      const d = Math.max(tmp[i], (tmp[(i + 3) % (n * 3)] + tmp[(i + n * 3 - 3) % (n * 3)]) / 2);
      c[i] += m[i] * d;
      c[i + 1] += m[i + 1] * d;
      c[i + 2] += m[i + 2] * d;
    }
    const V = THREE.Vector3;
    if (this.bag) {
      const i = this.bi * 3,
        z = new V(m[i], m[i + 1] * 0.3, m[i + 2]).normalize(),
        y = new V(0, 1, 0).addScaledVector(z, -z.y).normalize(),
        x = new V().crossVectors(y, z),
        q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)),
        at = new V(c[i], c[i + 1] + 0.012, c[i + 2]).addScaledVector(z, 0.034);
      for (const b of g.B)
        if (b.layer[0] === 'A' && b.bone.startsWith('fore')) {
          const a = new V(...b.A),
            e = new V(...b.E).sub(a).multiplyScalar(1.4),
            h = at.clone();
          h.y -= 0.045;
          const u = clamp(h.clone().sub(a).dot(e) / e.lengthSq()),
            w = h.sub(a.addScaledVector(e, u)),
            l = w.length(),
            R = 0.125;
          if (l < R) {
            const k = R - l;
            at.addScaledVector(w.normalize(), k * 0.6);
            at.y -= k * 0.7;
            at.x += Math.sign(at.x || 1) * k * 0.5;
          }
        }
      if (!this.bq) {
        this.bq = q;
        this.bag.position.copy(at);
      }
      this.bq.slerp(q, 1 - Math.exp(-10 * dt));
      this.bag.position.lerp(at, 1 - Math.exp(-26 * dt));
      this.bag.quaternion.copy(this.bq);
      const bb = (this.bb ||= (this.bag.geometry.computeBoundingBox(), this.bag.geometry.boundingBox)),
        hw = ((bb.max.x - bb.min.x) / 2) * 0.86,
        mid = (bb.max.x + bb.min.x) / 2,
        bz = (bb.max.z + bb.min.z) / 2,
        ends = [-1, 1].map((k) => new V(mid + k * hw, -0.006, bz).applyQuaternion(this.bq).add(this.bag.position)),
        B2 = this.bi,
        w = (k) => ((B2 + k + n * 2) % n) * 3,
        e0 = w(-3),
        e1 = w(3),
        near = (p, j) => Math.hypot(p.x - c[j], p.y - c[j + 1], p.z - c[j + 2]);
      if (near(ends[0], e0) + near(ends[1], e1) > near(ends[1], e0) + near(ends[0], e1)) ends.reverse();
      const FALL = 12;
      ends.forEach((E, q) => {
        const sg = q ? 1 : -1,
          j0 = w(sg * 2),
          d = [E.x - c[j0], E.y - c[j0 + 1], E.z - c[j0 + 2]];
        for (let k = 2; k < FALL; k++) {
          const u = 1 - (k - 2) / (FALL - 2),
            f = u * u * (3 - 2 * u),
            j = w(sg * k);
          c[j] += d[0] * f;
          c[j + 1] += d[1] * f;
          c[j + 2] += d[2] * f;
        }
        this.ring[q].position.copy(E);
        this.ring[q].quaternion.copy(this.bq);
      });
      for (let k = -1; k <= 1; k++) {
        const j = w(k),
          f = (k + 2) / 4,
          L = ends[0],
          R = ends[1];
        c[j] = L.x + (R.x - L.x) * f;
        c[j + 1] = L.y + (R.y - L.y) * f - 0.02;
        c[j + 2] = L.z + (R.z - L.z) * f;
      }
    }
    const W = 0.0135,
      H = 0.003;
    const T = (this.T ||= new V()),
      M = (this.M ||= new V()),
      S = (this.Sd ||= new V());
    for (let i = 0; i < n; i++) {
      const a = ((i + n - 1) % n) * 3,
        b = ((i + 1) % n) * 3;
      T.set(c[b] - c[a], c[b + 1] - c[a + 1], c[b + 2] - c[a + 2]).normalize();
      M.set(m[i * 3], m[i * 3 + 1], m[i * 3 + 2]);
      S.crossVectors(T, M).normalize();
      M.crossVectors(S, T).normalize();
      const q = [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ];
      for (let k = 0; k < 4; k++) {
        const j = (i * 4 + k) * 3,
          [u, w] = q[k];
        this.pos[j] = c[i * 3] + S.x * W * u + M.x * H * w;
        this.pos[j + 1] = c[i * 3 + 1] + S.y * W * u + M.y * H * w;
        this.pos[j + 2] = c[i * 3 + 2] + S.z * W * u + M.z * H * w;
        this.nor[j] = M.x * w + S.x * u * 0.35;
        this.nor[j + 1] = M.y * w + S.y * u * 0.35;
        this.nor[j + 2] = M.z * w + S.z * u * 0.35;
      }
      if (i === this.ki) {
        this.buckle.position.set(c[i * 3], c[i * 3 + 1], c[i * 3 + 2]).addScaledVector(M, 0.004);
        this.buckle.quaternion.setFromRotationMatrix(
          (this.mx ||= new THREE.Matrix4()).makeBasis(S.clone(), T.clone(), M.clone().negate()),
        );
      }
    }
    this.pa.needsUpdate = this.na.needsUpdate = true;
  }
}

/** everything one person wears */
/* the stiff collar of a high shoe turns with the foot, not the shin, so it needs its own shape: without it the heel of the shoe cuts out through the back of the trouser leg */
const COLLAR = [1, -1].map((k) => [
  'foot' + (k > 0 ? 'L' : 'R'),
  [0.1 * k, 0.1, -0.022],
  [0.098 * k, 0.19, -0.022],
  0.062,
  0.06,
  'L' + (k > 0 ? 'L' : 'R'),
]);
export class Outfit {
  constructor(actor, bones, d, mats, o = {}) {
    this.actor = actor;
    this.names = bones.map((b) => b.n);
    this.rest = bones.map((b) => b.h);
    this.M = bones.map(() => new Float32Array(16));
    this.g = [];
    this.inv = new THREE.Matrix4();
    this.tm = new THREE.Matrix4();
    this.last = null;
    const w = o.w ?? 1,
      body = (pad) =>
        [...BODY(w), ...COLLAR].map(([bone, a, e, r0, r1, layer]) => ({
          bone,
          i: this.names.indexOf(bone),
          a,
          e,
          r0: r0 + pad(bone, layer),
          r1: r1 + pad(bone, layer),
          layer,
          A: [0, 0, 0],
          E: [0, 0, 0],
        }));
    const hip = o.hip ?? 0.026,
      sk = { names: this.names, rest: this.rest, dir: actor.dir };
    this.tee = new Garment(actor, d.tee, 'tee', {
      ...sk,
      body: body((b, l) => (l[0] === 'L' ? 0.046 : l[0] === 'A' ? 0.01 : b === 'hips' ? hip : 0.01)),
      damp: 5,
      lag: 0.42,
      bend: 0.06,
      shear: 0.24,
      its: 6,
    });
    this.pants = new Garment(actor, d.pants, 'pants', {
      ...sk,
      body: body((b) => (b.startsWith('foot') ? 0.018 : b.startsWith('shin') ? 0.01 : 0.01)).filter(
        (b) => b.layer[0] !== 'A' && !/clav|neck|chest/.test(b.bone),
      ),
      damp: 6,
      lag: 0.34,
      bend: 0.15,
      shear: 0.28,
      its: 5,
    });
    for (const [k, m] of [
      ['tee', mats.tee],
      ['pants', mats.pants],
    ]) {
      const q = new THREE.Mesh(this[k].geo, m);
      q.castShadow = q.receiveShadow = true;
      q.frustumCulled = false;
      {
        const G_ = this[k],
          dm = (q.customDepthMaterial = new THREE.MeshDepthMaterial({
            depthPacking: THREE.RGBADepthPacking,
            side: THREE.DoubleSide,
          }));
        dm.onBeforeCompile = (s) => {
          Object.assign(s.uniforms, G_.u);
          s.vertexShader = s.vertexShader
            .replace('#include <common>', '#include <common>\n' + WRAP)
            .replace(
              '#include <begin_vertex>',
              'vec3 transformed,cN_; float cC_; cloth(transformed,cN_,cC_); transformed-=cN_*.004;',
            );
        };
        dm.customProgramCacheKey = () => 'clothdepth';
        m.userData.cloth = G_.u;
      }
      actor.root.add(q);
      this.g.push(this[k]);
      this[k].mesh = q;
    }
    if (d.bag) {
      this.strap = new Strap(this.tee, o.side, o.strap, mats.bag);
      actor.root.add(this.strap.mesh, mats.bag, ...this.strap.ring);
    }
  }
  /** snap to the body, then let everything hang for a moment */
  settle() {
    for (const g of this.g) g.fresh = true;
    this.last = null;
    this.matrices();
    for (let i = 0; i < 40; i++) {
      for (const g of this.g) {
        g.step(this.M, 1 / 60, null);
        g.fresh = false;
      }
    }
    for (const g of this.g) {
      g.v.fill(0);
      g.draw();
    }
    if (this.strap) this.strap.bq = null;
    this.strap?.draw(1);
  }
  matrices() {
    const r = this.actor.root;
    this.inv.copy(r.matrixWorld).invert();
    this.actor.bones.forEach((b, i) => {
      const e = this.tm.multiplyMatrices(this.inv, b.matrixWorld).elements,
        h = this.rest[i],
        o = this.M[i];
      o.set(e);
      o[12] = e[12] - (e[0] * h[0] + e[4] * h[1] + e[8] * h[2]);
      o[13] = e[13] - (e[1] * h[0] + e[5] * h[1] + e[9] * h[2]);
      o[14] = e[14] - (e[2] * h[0] + e[6] * h[1] + e[10] * h[2]);
    });
  }
  /** every: 1 for people close to the camera, 2 or 3 for people further off, whose clothes move on every second or third frame */
  update(dt, every = 1) {
    if (dt <= 0) return;
    this.owed = (this.owed || 0) + dt;
    this.tick = (this.tick ?? Outfit.n++) + 1;
    if (every > 1 && this.tick % every && this.last) return;
    dt = this.owed;
    this.owed = 0;
    const r = this.actor.root,
      p = r.position,
      y = r.rotation.y,
      L = this.last;
    if (!L || Math.hypot(p.x - L.x, p.y - L.y, p.z - L.z) > 1) {
      this.settle();
      this.last = { x: p.x, y: p.y, z: p.z, r: y };
      return;
    }
    this.matrices();
    const c = Math.cos(y),
      s = Math.sin(y),
      dx = p.x - L.x,
      dz = p.z - L.z;
    let dr = (y - L.r) % (Math.PI * 2);
    if (dr > Math.PI) dr -= Math.PI * 2;
    if (dr < -Math.PI) dr += Math.PI * 2; // what the wearer's own motion feels like from inside the clothes: thrown back when they speed up, forward when they stop, plus a little wind
    const q = 1 / dt,
      vx = clamp((dx * c - dz * s) * q, -8, 8),
      vy = clamp((p.y - L.y) * q, -6, 6),
      vz = clamp((dx * s + dz * c) * q, -8, 8),
      ov = L.v || [vx, vy, vz],
      wd = 1.1 * dt,
      mv = {
        ax: clamp(vx - ov[0], -1.2, 1.2) * 0.28 + vx * wd,
        ay: clamp(vy - ov[1], -1.6, 1.6) * 0.45 + vy * wd,
        az: clamp(vz - ov[2], -1.2, 1.2) * 0.28 + vz * wd,
        r: clamp(dr, -0.3, 0.3),
      };
    const h = Math.max(dt, 1 / 240),
      n = dt > 1 / 28 ? 2 : 1;
    for (let i = 0; i < n; i++)
      for (const g of this.g) {
        g.floor = 0.012 - Math.max(0, p.y - (this.actor.gy ?? p.y));
        g.step(this.M, Math.min(h / n, 1 / 28), i ? null : mv);
      }
    for (const g of this.g) g.draw();
    this.strap?.draw(dt);
    this.last = { x: p.x, y: p.y, z: p.z, r: y, v: [vx, vy, vz] };
  }
}
Outfit.n = 0;
