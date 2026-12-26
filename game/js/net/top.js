// Top Shot: everybody sets shots for a minute, the one with the most style is the set shot, everybody is taken to where it was thrown
// from, and has two minutes to do it. Part of the shared rules (rules.js): confirmed ticks, JSON state, no local anything.
// Style is risk() in shots.js. The danger of losing the ball (danger.js) is left out: it guesses with many imagined throws, which
// use Math.random and the world as it is drawn right now, so two computers would not get the same number.
import { risk, FLOOR } from '../shots.js';
import { useOf } from '../sim/loan.js';
import { MAXP, MOVE, BALL } from '../sim/state.js';
/** in ticks, 60 a second */
export const TOP = { rounds: 5, set: 3600, show: 180, copy: 7200, result: 360, near: 2.5, uncalled: 0.75 };
const STANDING = new Set([MOVE.GROUND, MOVE.SLIDE, MOVE.LAND]);
const face = (read, k) => new Proxy({}, { get: (_, f) => (typeof f === 'string' ? read(k, f) : undefined) });
const tenth = (x) => Math.round(x * 10) / 10;
/** what a shot is worth to whoever does it */
export const worth = (style) => Math.round(style * 10);

export function begin(r) {
  const s = r.s;
  s.top = { round: 1, pts: {}, at: {}, gone: [], stood: {}, moved: {}, rest: 0 };
  setPhase(r, 'set');
}
function setPhase(r, phase) {
  const s = r.s,
    q = s.top;
  s.phase = phase;
  q.till = r.t + TOP[phase];
  q.since = r.t;
  if (phase === 'set') Object.assign(q, { again: 0, best: null, spot: null, done: {}, first: false, result: null });
  r.say('top', 0, { phase });
}
export const members = (r) => Object.keys(r.s.top.pts).map(Number);
const here = (r) => members(r).filter((k) => !r.s.away[k]);
const lends = (s) => s.phase === 'show' || s.phase === 'copy';

/** send somebody to the set shot's spot. soft: only if they are not throwing just then */
function send(r, k, soft) {
  const q = r.s.top,
    [x, y, z] = q.spot;
  q.moved[k] = r.t + r.lag;
  r.act('goto', k, { x, y, z, yaw: q.yaw, i: (k - q.best.slot + MAXP) % MAXP, soft });
}
/** who is at the table, looked up every tick: joining and leaving need nothing else */
export function who(r) {
  const s = r.s,
    q = s.top;
  for (let k = 0; k < MAXP; k++) {
    const on = !!r.S.p(k, 'on');
    if (on && !(k in q.pts)) {
      const key = s.keys[k] || 0,
        i = key ? q.gone.findIndex((g) => g.key === key) : -1,
        old = i < 0 ? null : q.gone.splice(i, 1)[0];
      q.pts[k] = old?.pts || 0;
      q.at[k] = old?.at || 0;
      if (old?.done && old.round === q.round && q.done) q.done[k] = old.done;
      if (lends(s)) {
        r.act('lend', k, { loan: q.best.use });
        send(r, k, false);
      }
    } else if (!on && k in q.pts) {
      q.gone = [
        { key: s.keys[k] || 0, pts: q.pts[k], at: q.at[k], round: q.round, done: q.done?.[k] || 0 },
        ...q.gone,
      ].slice(0, 16);
      delete q.pts[k];
      delete q.at[k];
      delete q.done?.[k];
      delete q.stood[k];
      delete q.moved[k];
      delete s.away[k];
    } else if (on && s.phase === 'set' && STANDING.has(r.S.p(k, 'mode')) && !r.S.p(k, 'mvx') && !r.S.p(k, 'mvz'))
      q.stood[k] = [r.S.p(k, 'x'), r.S.p(k, 'y'), r.S.p(k, 'z')];
  }
}
/** a ball leaves a hand */
export function thrown(r, k, e) {
  const s = r.s,
    q = s.top,
    S = r.S,
    live = r.t > q.since && r.t < q.till;
  const shot = { call: s.calls[k] || null, due: '', t: r.t, back: !!e.back, spin: false, slow: 0, sac: 0 };
  if (live && s.phase === 'set') {
    const x = S.p(k, 'x'),
      gy = S.p(k, 'gy'),
      z = S.p(k, 'z');
    Object.assign(shot, {
      due: 'set',
      hits: [],
      // thrown from high in the air: where they last stood, or nobody could get there
      from: S.p(k, 'y') - gy < 1.3 || !q.stood[k] ? [x, gy, z] : q.stood[k],
      yaw: S.p(k, 'yaw'),
      use: useOf(face(S.p, k), face(S.b, k)),
      ride: Math.abs(S.p(k, 'mvx')) + Math.abs(S.p(k, 'mvz')) > 0.05,
    });
  } else if (live && s.phase === 'copy' && !q.done[k]) {
    const dx = S.p(k, 'x') - q.spot[0],
      dz = S.p(k, 'z') - q.spot[2];
    if (dx * dx + dz * dz <= TOP.near * TOP.near && Math.abs(S.p(k, 'gy') - q.spot[1]) <= 1.6)
      Object.assign(shot, { due: 'copy', call: q.best.call });
    else {
      shot.call = null;
      r.say('notfrom', k);
      refill(r, k);
    }
  } else if (lends(s)) shot.call = null;
  return shot;
}
/** what a thrown ball has touched, so that a shot nobody called still has a name */
export function touched(r, shot, e) {
  if (shot.due !== 'set' || shot.call || e.v < 2) return; // it only grazed it
  const last = shot.lastHit;
  if (last && last[0] === e.s && e.t - last[1] < 0.05) return;
  shot.lastHit = [e.s, e.t];
  // only what is worth aiming at. The ground, a rail, a passer-by: that just happens, and nobody has to copy it
  const q = r.o.surf[e.s];
  if (shot.hits.length < 3 && q?.call && !q.shy && !FLOOR(e.s) && shot.hits.at(-1) !== e.s) shot.hits.push(e.s);
}
/** caught cleanly: the shot it turned out to be */
export function caught(shot) {
  if (shot.due !== 'set' || !shot.hits.length) return;
  shot.got = {
    hits: [...shot.hits],
    into: null,
    back: shot.back,
    // you turn, jump and catch early without meaning to. It counts when you say so first
    spin: false,
    air: false,
    jump: false,
    sac: false,
  };
}
const refill = (r, k) => r.s.top.best?.use.sig && r.act('refill', k);

/** a throw that counted for something is over */
export function ended(r, k, ok, why, shot) {
  const s = r.s,
    q = s.top,
    c = shot.call;
  if (shot.due === 'set') {
    if (s.phase !== 'set') return;
    // what was called is the line, exactly that. Only without a call it is what the ball did
    const best = c
      ? ok && { call: c, style: risk(c, r.o.surf) }
      : shot.got && { call: shot.got, style: tenth(risk(shot.got, r.o.surf) * TOP.uncalled) };
    if (!best) {
      if (c) r.say('missed', k, { why, call: c });
      else if (why === 'twice' && shot.hits.length) r.say('twice', k);
      return;
    }
    if (shot.ride) return void r.say('moving', k);
    const call = { ...best.call };
    delete call.dare;
    const lead = !q.best || best.style > q.best.style;
    r.say('shot', k, { call, style: best.style, lead });
    if (lead) q.best = { slot: k, style: best.style, call, from: shot.from, yaw: shot.yaw, use: shot.use };
  } else {
    if (s.phase !== 'copy' || q.done[k]) return;
    refill(r, k);
    if (!ok) return void r.say('missed', k, { why, call: c });
    const base = worth(q.best.style),
      setter = k === q.best.slot,
      first = !setter && !q.first;
    let pts = base;
    if (first) (pts += Math.round(base / 2)), (q.first = true);
    if (setter) pts += Math.round(base / 4);
    q.done[k] = pts;
    q.pts[k] += pts;
    q.at[k] = r.t;
    r.say('did', k, { pts, first, style: q.best.style, call: c });
  }
}
/** once a tick, after the balls: is this phase over? */
export function clock(r) {
  const s = r.s,
    q = s.top,
    late = r.t >= q.till,
    flying = Object.values(s.shots).some((v) => v.due === s.phase);
  if (s.phase === 'set') {
    if (!late || flying) return;
    if (q.best) show(r);
    else if (!q.again) {
      q.again = 1;
      q.till = r.t + TOP.set;
      r.say('top', 0, { phase: 'again' });
    } else result(r);
  } else if (s.phase === 'show') {
    if (late) setPhase(r, 'copy');
  } else if (s.phase === 'copy') {
    const l = here(r);
    if ((l.length && l.every((k) => q.done[k])) || (late && !flying)) result(r);
  } else if (s.phase === 'result' && late) {
    if (q.round >= TOP.rounds) return over(r);
    q.round++;
    setPhase(r, 'set');
  }
}
function show(r) {
  const s = r.s,
    q = s.top;
  q.spot = q.best.from;
  q.yaw = q.best.yaw;
  s.calls = {};
  s.shots = {};
  r.judges = {};
  for (const k of members(r)) {
    r.act('lend', k, { loan: q.best.use });
    send(r, k, false);
  }
  q.rest = r.t;
  r.act('rest', 0, { of: r.t, on: true }); // no dog runs off with a ball while the shot is being tried
  setPhase(r, 'show');
}
/** the loans go back and the dogs may get up */
export function settle(r, l) {
  const q = r.s.top;
  for (const k of l) r.act('unlend', k);
  if (q.rest) r.act('rest', 0, { of: q.rest });
  q.rest = 0;
}
function result(r) {
  const s = r.s,
    q = s.top,
    b = q.best;
  if (s.phase === 'copy') {
    // nobody else managed it: more for whoever set it, if they did it again
    if (q.done[b.slot] && !Object.keys(q.done).some((k) => +k !== b.slot)) {
      const extra = Math.round(worth(b.style) / 4);
      q.done[b.slot] += extra;
      q.pts[b.slot] += extra;
    }
    settle(r, members(r));
  }
  s.shots = {};
  r.judges = {};
  q.result = b ? { got: { ...q.done } } : { none: true };
  setPhase(r, 'result');
}
/** the most points. Level: whoever got there first */
export const ranked = (q) => Object.keys(q.pts).map(Number).sort((a, b) => q.pts[b] - q.pts[a] || q.at[a] - q.at[b]); // prettier-ignore
function over(r) {
  const s = r.s,
    q = s.top,
    w = ranked(q)[0];
  s.phase = 'over';
  r.say('top', 0, { phase: 'over', winner: q.pts[w] > 0 ? w : -1 });
}
/** somebody asks to be taken back */
export function back(r, k) {
  const q = r.s.top;
  if (!lends(r.s) || !(k in q.pts) || (q.moved[k] || 0) >= r.t) return;
  if (r.S.p(k, 'wind') || r.S.p(k, 'thr') || r.S.b(k, 'mode') === BALL.FLY) return;
  send(r, k, true);
}
