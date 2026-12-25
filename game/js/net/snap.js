// The state of the simulation as a list of numbers: fast saving and loading, looking things up in it, comparing two, sending one.
import { MAXP, MAXD, PK, BK, DK, SIZE, CLOCKS, MOVE, DOG } from '../sim/state.js';
import { ABILITIES } from '../sim/abilities.js';
import { SIGS } from '../sim/signature.js';
import { LOAN, NAMES } from '../sim/loan.js';
const NP = PK.length,
  NB = BK.length,
  ND = DK.length;
export const PI_ = Object.fromEntries(PK.map((k, i) => [k, i])),
  BI_ = Object.fromEntries(BK.map((k, i) => [k, i]));
export const pAt = (slot) => 2 + slot * NP,
  bAt = (slot) => 2 + MAXP * NP + slot * NB,
  dAt = (i) => bAt(MAXP) + i * ND;
/** the same layout as Sim.save and Sim.load, written out field by field: ten times faster, and rolling back does this for every tick */
export function fast(sim) {
  try {
    const each = (f) => {
      let k = 2;
      const l = [];
      for (let s = 0; s < MAXP; s++) for (const q of PK) l.push(f(`P[${s}]`, q, k++));
      for (let s = 0; s < MAXP; s++) for (const q of BK) l.push(f(`B[${s}]`, q, k++));
      for (let s = 0; s < MAXD; s++) for (const q of DK) l.push(f(`D[${s}]`, q, k++));
      return l;
    };
    // one small function per person: engines give up on very long ones
    const cut = (l) => {
      const o = [];
      for (let i = 0; i < l.length; i += 40) o.push(new Function('P', 'B', 'D', 'o', l.slice(i, i + 40).join(';')));
      return o;
    };
    const S = cut(each((a, q, k) => `o[${k}]=${a}.${q}`)),
      L = cut(each((a, q, k) => `${a}.${q}=o[${k}]`));
    const P = sim.players,
      B = sim.balls,
      D = sim.dogs;
    return {
      save(o) {
        o[0] = sim.tick;
        o[1] = sim.t0;
        for (let i = 0; i < S.length; i++) S[i](P, B, D, o);
        return sim.saveClocks(o);
      },
      load(o) {
        sim.tick = o[0];
        sim.t0 = o[1];
        for (let i = 0; i < L.length; i++) L[i](P, B, D, o);
        sim.loadClocks(o);
        sim.events.length = 0;
      },
    };
  } catch {
    return { save: (o) => sim.save(o), load: (o) => sim.load(o) }; // a page that forbids building functions
  }
}
export function hashOf(o, h = 2166136261) {
  const w = new Uint32Array(o.buffer, o.byteOffset, o.length * 2);
  for (let i = 0; i < w.length; i++) h = Math.imul(h ^ w[i], 16777619);
  return h >>> 0;
}
export function hashText(s, h = 2166136261) {
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export const nameOf = (k) => {
  if (k < 2) return ['tick', 't0'][k];
  k -= 2;
  if (k < MAXP * NP) return `player ${(k / NP) | 0} ${PK[k % NP]}`;
  k -= MAXP * NP;
  if (k < MAXP * NB) return `ball ${(k / NB) | 0} ${BK[k % NB]}`;
  k -= MAXP * NB;
  if (k < MAXD * ND) return `dog ${(k / ND) | 0} ${DK[k % ND]}`;
  k -= MAXD * ND;
  return `clock ${(k / 2) | 0} ${k % 2 ? 'go' : 'late'}`;
};
/** where two states differ: [{ field, mine, theirs }], the first ones first */
export function differ(a, b, most = 12) {
  const out = [];
  for (let k = 0; k < SIZE && out.length < most; k++)
    if (!Object.is(a[k], b[k])) out.push({ field: nameOf(k), mine: a[k], theirs: b[k] });
  return out;
}
/** how many places a ball can remember: k0.. in state.js, four numbers each */
const KNOTS = BK.filter((k) => /^k\d+$/.test(k)).length / 4;
/** a state from another computer must not be able to break this one: whole, finite, and with sane choices */
export function sane(o) {
  if (o.length !== SIZE) return false;
  for (let k = 0; k < SIZE; k++) if (!Number.isFinite(o[k])) return false;
  const modes = Math.max(...Object.values(MOVE)),
    whole = (v, m) => Number.isInteger(v) && v >= 0 && v <= m;
  if (!whole(o[0], 2 ** 31)) return false;
  for (let k = SIZE - 2 * CLOCKS; k < SIZE; k += 2)
    if (!(o[k] >= 0 && o[k] < 1e7) || !(o[k + 1] >= 0 && o[k + 1] <= 1)) return false;
  const acts = Math.max(...Object.values(DOG));
  for (let i = 0; i < MAXD; i++) {
    const d = dAt(i),
      of = (n) => o[d + DK.indexOf(n)];
    if (!whole(of('on'), 1) || !whole(of('rest'), 2 ** 31) || !whole(of('act'), acts)) return false;
    if (!whole(of('who'), MAXP) || !whole(of('ball'), MAXP) || !(of('held') >= 0)) return false;
    if (!['x', 'y', 'z', 'yaw', 'gx', 'gz'].every((n) => Math.abs(of(n)) < 1e4) || !(of('v') >= 0 && of('v') < 20))
      return false;
  }
  for (let s = 0; s < MAXP; s++) {
    const p = pAt(s),
      b = bAt(s);
    if (!whole(o[p + PI_.on], 1) || !whole(o[p + PI_.mode], Math.max(modes, 32))) return false;
    if (!whole(o[b + BI_.mode], 5) || !whole(o[b + BI_.kind], ABILITIES.length - 1) || !whole(o[b + BI_.own], MAXP))
      return false;
    if (!(o[b + BI_.r] > 0.001 && o[b + BI_.r] < 1)) return false;
    if (![o[p + PI_.sig], o[b + BI_.sig], o[b + BI_.sigR]].every((v) => whole(v, SIGS.length - 1))) return false;
    // what somebody owns while they have a loan is what they get back
    if (!whole(o[p + PI_.lent], 2 ** NAMES.length - 1)) return false;
    for (let k = 0; k < NAMES.length; k++) {
      const v = o[p + PI_['o_' + NAMES[k]]],
        [lo, hi] = LOAN[NAMES[k]];
      if (!((o[p + PI_.lent] >> k) & 1)) continue;
      if (v < lo || v > hi || (/^(sig|kind)$/.test(NAMES[k]) && !Number.isInteger(v))) return false;
    }
    if (!(o[b + BI_.big] > 0) || !whole(o[b + BI_.kn], KNOTS)) return false;
    if (Math.abs(o[b + BI_.sigN]) > 100 || Math.abs(o[b + BI_.sigV]) > 1e7) return false;
    if (SIGS[o[b + BI_.sig]].id === 'roller' && o[b + BI_.sigV] > 100) return false; // it takes a step for every few centimetres
  }
  return true;
}
export const CHUNK = 4096;
/** a state and some JSON, cut into pieces small enough for any data channel */
export function* pieces(id, state, info) {
  const text = new TextEncoder().encode(JSON.stringify(info)),
    all = new Uint8Array(4 + state.length * 8 + text.length),
    v = new DataView(all.buffer);
  v.setUint32(0, state.length * 8);
  for (let i = 0; i < state.length; i++) v.setFloat64(4 + i * 8, state[i]);
  all.set(text, 4 + state.length * 8);
  const n = Math.ceil(all.length / CHUNK);
  for (let i = 0; i < n; i++) {
    const part = all.subarray(i * CHUNK, (i + 1) * CHUNK),
      o = new Uint8Array(5 + part.length);
    o[0] = 0x53;
    o[1] = id >> 8;
    o[2] = id & 255;
    o[3] = i;
    o[4] = n;
    o.set(part, 5);
    yield o;
  }
}
/** puts pieces together again. add(bytes) returns { state, info } when one is whole, else null. Throws on nonsense */
export class Joiner {
  add(a) {
    if (a.length < 6 || a[0] !== 0x53) throw new Error('not a piece');
    const id = a[1] * 256 + a[2],
      i = a[3],
      n = a[4];
    if (!n || n > 32 || i >= n || a.length - 5 > CHUNK) throw new Error('bad piece');
    if (!this.now || this.now.id !== id || this.now.n !== n) this.now = { id, n, l: [], got: 0 };
    const q = this.now;
    if (!q.l[i]) q.got++;
    q.l[i] = a.slice(5);
    if (q.got < n) return null;
    this.now = null;
    const all = new Uint8Array(q.l.reduce((s, x) => s + x.length, 0));
    let k = 0;
    for (const x of q.l) {
      all.set(x, k);
      k += x.length;
    }
    if (all.length < 4) throw new Error('empty state');
    const v = new DataView(all.buffer),
      len = v.getUint32(0);
    if (len !== SIZE * 8 || all.length < 4 + len) throw new Error('wrong size of state');
    const state = new Float64Array(SIZE);
    for (let j = 0; j < SIZE; j++) state[j] = v.getFloat64(4 + j * 8);
    if (!sane(state)) throw new Error('a state that makes no sense');
    return { state, info: JSON.parse(new TextDecoder().decode(all.subarray(4 + len))) };
  }
}
