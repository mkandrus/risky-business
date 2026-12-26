// Nothing from another computer is used before it has been through here. Each function returns a fresh, checked copy, or null.
import { ABILITIES } from '../sim/abilities.js';
import { BALL_R, MAXP } from '../sim/state.js';
import { known } from './cast.js';
import { tidy } from '../sim/loan.js';
const num = (v, a, b, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d);
export const isSlot = (s) => Number.isInteger(s) && s >= 0 && s < MAXP;
export const isTick = (t) => Number.isInteger(t) && t >= 0 && t < 2 ** 31;
/** words somebody typed: no control characters, no invisible or direction-changing ones, not too long. Still escape it when you show it */
export function text(s, most = 16) {
  if (typeof s !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  const t = s.replace(
    /[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff\ufff0-\uffff]/g,
    ' ',
  );
  return [...t.replace(/\s+/g, ' ').trim()].slice(0, most).join('');
}
export const name = (s) => text(s, 16) || 'Somebody';
/** plain data of limited size: looks and balls, whose exact fields belong to others (body/, balls/) */
export function data(o, most = 2000) {
  let left = most;
  const go = (v, deep) => {
    if ((left -= 2) < 0 || deep > 6) throw 0;
    if (v === null || typeof v === 'boolean') return v;
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    if (typeof v === 'string') {
      if ((left -= v.length) < 0) throw 0;
      return text(v, 80);
    }
    if (Array.isArray(v)) return v.slice(0, 64).map((q) => go(q, deep + 1));
    if (typeof v !== 'object') return null;
    const r = {};
    for (const [k, q] of Object.entries(v)) {
      if (!/^[A-Za-z][\w-]{0,23}$/.test(k) || k in Object.prototype) continue;
      left -= k.length;
      r[k] = go(q, deep + 1);
    }
    return r;
  };
  try {
    return o && typeof o === 'object' && !Array.isArray(o) ? go(o, 0) : null;
  } catch {
    return null;
  }
}
const SPEC = {
  r: [0.012, 0.2, BALL_R],
  e: [0.3, 0.98, 0.88],
  ex: [0, 1, 0.6],
  lop: [0, 0.2, 0],
  curve: [0, 5, 1],
  grav: [0.2, 3, 1],
  drag: [0, 5, 1],
  lvl: [0, 1, 0],
};
/** what a ball is like in the simulation */
export function spec(o) {
  const r = {};
  for (const [k, [a, b, d]] of Object.entries(SPEC)) r[k] = num(o?.[k], a, b, d);
  r.kind = Number.isInteger(o?.kind) && o.kind >= 0 && o.kind < ABILITIES.length ? o.kind : 0;
  return r;
}
/** a ball as people see it: enough to draw it, nothing about its past */
export function ball(o) {
  const d = data(o, 1500);
  if (!d) return null;
  const col = Array.isArray(d.col) ? d.col.filter((c) => /^#[0-9a-f]{6}$/i.test(c)) : [];
  while (col.length < 3) col.push('#ff5a1f');
  const { scuffs, thumb, log, got, left, lostAt, from, dream, ...keep } = d; // eslint-disable-line no-unused-vars
  return { ...keep, name: text(d.name, 20), col: col.slice(0, 3) };
}
const id = (s) => typeof s === 'string' && /^[A-Za-z0-9_][\w.-]{0,47}$/.test(s) && !(s in Object.prototype);
/** a called shot. known(id): is this a thing here that can be called? */
export function call(o, known = () => true) {
  if (!o || typeof o !== 'object') return null;
  const ok = (s) => id(s) && known(s);
  if (!Array.isArray(o.hits) || o.hits.length > 5 || !o.hits.every(ok)) return null;
  if (o.into != null && !ok(o.into)) return null;
  const c = { hits: [...o.hits], into: o.into ?? null };
  for (const k of ['back', 'spin', 'air', 'jump', 'sac']) c[k] = o[k] === true;
  // a dare the game thought up: 1 begins a run, 2 goes on with it (rules.js)
  if (o.dare === 1 || o.dare === 2) c.dare = o.dare;
  return c.hits.length || c.into || c.back || c.spin || c.air || c.jump ? c : null;
}
/** how many people may share one computer, and how many turns there can be in a match */
export const HERE = 4,
  MOST = 16;
export const MODES = ['free', 'catch', 'horse', 'top'];
/** what the mode 'top' is called, everywhere */
export const TOP_NAME = 'Top Shot';
/** nobody twice, and everybody a number that exists */
const whole = (l, who) =>
  Array.isArray(l) &&
  l.length === who.length &&
  l.every((p) => Number.isInteger(p) && p >= 0 && p < HERE) &&
  new Set(l.map((p, i) => who[i] * HERE + p)).size === l.length;
/** what the rules ask for, when it comes from another computer */
export function act(c) {
  if (!isSlot(c?.slot) || !isTick(c.tick)) return null;
  const o = { type: c.type, slot: c.slot, tick: c.tick };
  if (['loose', 'back', 'hand', 'unlend', 'refill'].includes(c.type)) return o;
  if (c.type === 'rest') return isTick(c.of) ? { ...o, of: c.of, on: c.on === true } : null;
  if (c.type === 'goto') {
    if (![c.x, c.y, c.z, c.yaw].every(Number.isFinite) || !isSlot(c.i)) return null;
    const x = num(c.x, -500, 500, 0),
      y = num(c.y, -100, 100, 0);
    return { ...o, x, y, z: num(c.z, -500, 500, 0), yaw: num(c.yaw, -10, 10, 0), i: c.i, soft: c.soft === true };
  }
  if (c.type === 'lend') return { ...o, loan: c.loan && typeof c.loan === 'object' ? tidy(c.loan) : null };
  return c.type === 'as'
    ? { ...o, pick: known(c.pick), spec: spec(c.spec), meter: num(c.meter, 0, 1, 0), ball: c.ball !== false }
    : null;
}
/** what the host may order: each kind of command, and the check for it */
export const CMD = {
  join: (c) =>
    [c.x, c.y, c.z, c.yaw].every(Number.isFinite) && {
      slot: c.slot,
      x: num(c.x, -500, 500, 0),
      y: num(c.y, -100, 100, 0),
      z: num(c.z, -500, 500, 0),
      yaw: num(c.yaw, -10, 10, 0),
      share: c.share ? 1 : 0,
      ball: c.ball === false ? false : true,
      spec: spec(c.spec),
      pick: known(c.pick),
      key: isTick(c.key) ? c.key : 0, // the same for the same name, so somebody who comes back is known (top.js)
    },
  spot: (c) => ({ slot: c.slot }),
  away: (c) => ({ slot: c.slot, away: c.away === true }),
  pick: (c) => ({ slot: c.slot, pick: known(c.pick) }),
  leave: (c) => ({ slot: c.slot }),
  give: (c) => ({ slot: c.slot, spec: spec(c.spec) }),
  call: (c) => {
    const q = c.call == null ? null : call(c.call);
    return (c.call == null || q) && { slot: c.slot, call: q };
  },
  start: (c) =>
    MODES.includes(c.mode) &&
    Array.isArray(c.who) &&
    c.who.length <= MOST &&
    c.who.every(isSlot) &&
    whole(c.persons ?? c.who.map(() => 0), c.who) &&
    Array.isArray(c.specs) &&
    c.specs.length === c.who.length && {
      slot: 0,
      mode: c.mode,
      who: [...c.who], // a seat may be in here more than once: several people take turns at that computer
      persons: c.who.map((_, i) => c.persons?.[i] ?? 0), // which of them
      specs: c.specs.map(spec),
      picks: c.who.map((s, i) => known(c.picks?.[i])),
    },
  tune: (c) =>
    typeof c.path === 'string' &&
    /^[A-Za-z]\w{0,23}\.[A-Za-z]\w{0,23}$/.test(c.path) &&
    ['number', 'boolean', 'string'].includes(typeof c.v) &&
    String(c.v).length < 40 && { slot: 0, path: c.path, v: c.v },
};
/** a command from the host, with its place in the order and its tick */
export function command(c) {
  if (!c || typeof c !== 'object' || !Object.hasOwn(CMD, c.type)) return null;
  if (!isTick(c.tick) || !Number.isInteger(c.seq) || c.seq < 1 || c.seq > 1e9) return null;
  if (c.slot !== undefined && !isSlot(c.slot)) return null;
  const o = CMD[c.type]({ slot: 0, ...c });
  return o ? { ...o, type: c.type, tick: c.tick, seq: c.seq } : null;
}
/** tuning values: { group: { key: value } }, small and flat. Whether a key exists is checked by tuning.js */
export function tuning(o) {
  const r = {};
  if (!o || typeof o !== 'object') return r;
  for (const [g, q] of Object.entries(o).slice(0, 60)) {
    if (!/^[A-Za-z]\w{0,23}$/.test(g) || !q || typeof q !== 'object') continue;
    for (const [k, v] of Object.entries(q).slice(0, 100))
      if (
        /^[A-Za-z]\w{0,23}$/.test(k) &&
        ((typeof v === 'number' && Number.isFinite(v)) ||
          typeof v === 'boolean' ||
          (typeof v === 'string' && v.length < 40))
      )
        (r[g] ||= {})[k] = v;
  }
  return r;
}
