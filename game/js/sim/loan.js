// Lending: for a while, a player has other numbers than their own. In HORSE whoever copies a shot gets the move and the ball trick it was made
// with (useOf), so none of them is ever impossible to match. And several people at one computer all get the same numbers (EVEN in state.js).
//
// A loan is a flat object of numbers: { sig: 4, arm: 9 }. What is not in it is not lent. The numbers everybody reads (p.sArm, b.kind)
// are the lent ones while it lasts, so nothing else has to know. What the player owns waits in p.o_arm and so on, p.lent says which.
import { clamp } from './dmath.js';
/** name: [lowest, highest]. sig and kind are whole numbers: places in SIGS and ABILITIES */
export const LOAN = {
  arm: [1, 10],
  aim: [1, 10],
  hands: [1, 10],
  speed: [1, 10],
  jump: [1, 10],
  spin: [1, 10],
  tall: [0.8, 2.3],
  sig: [0, 16],
  kind: [0, 8],
  lvl: [0, 1],
  r: [0.02, 0.2],
  e: [0, 1.2],
  ex: [0, 2],
  lop: [0, 1],
  curve: [0, 10],
  grav: [0.1, 3],
  drag: [0, 5],
  calm: [0, 0.55],
  grab: [0, 0.2],
  bite: [0, 0.4],
  poise: [0, 0.22],
};
export const NAMES = Object.keys(LOAN);
/**
 * What whoever copies this shot gets: the ball's trick and how strong it is (none counts too: a trick of their own must not get in the way), and
 * the move, if one was ready. Only reads fields, and they are the same during the 'throw' event as after that tick
 */
export const useOf = (p, b) => {
  const sig = b.sig || b.sigR;
  return sig ? { sig, kind: b.kind, lvl: b.lvl } : { kind: b.kind, lvl: b.lvl };
};
/** does this shot need something that drives? Then whoever copies it has to wait until it comes round again: up to ROUND seconds */
export const riding = (phys, call) =>
  phys.movers.filter(
    (m) => !m.crew && m.col.some((c) => [...call.hits, call.into].some((h) => h && c.s === h.split('.')[0])),
  );
export const rides = (phys, call) => riding(phys, call).length > 0;
export const ROUND = 50;
const ON = {
    arm: 'sArm',
    aim: 'sAim',
    hands: 'sHands',
    speed: 'sSpeed',
    jump: 'sJump',
    spin: 'sSpin',
    tall: 'tall',
    sig: 'sig',
  }, // on the player. The rest is on the ball
  BALLS = NAMES.filter((n) => !ON[n]);
const whole = (n) => n === 'sig' || n === 'kind';
const size = (b) => (b.big !== 1 ? b.r0 : b.r);
const read = (p, b, n) => (ON[n] ? p[ON[n]] : n === 'r' ? size(b) : b[n]);
const write = (p, b, n, v) => {
  if (ON[n]) p[ON[n]] = v;
  else if (n === 'r') {
    if (b.big !== 1) b.r0 = v;
    b.r = v * b.big;
  } else b[n] = v;
};
const has = (p, k) => ((p.lent >> k) & 1) === 1;
/** everything somebody has that decides how they throw and catch, as numbers */
export const numbersOf = (p, b) => {
  const o = {};
  for (const n of NAMES) o[n] = read(p, b, n);
  return o;
};
/** the same, without what is lent */
export const ownOf = (p, b) => {
  const o = numbersOf(p, b);
  NAMES.forEach((n, k) => has(p, k) && (o[n] = p['o_' + n]));
  return o;
};
/** only known names, only numbers, only as far as they go. For what comes from another computer */
export function tidy(loan) {
  const o = {};
  for (const n of NAMES) {
    const v = loan?.[n];
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    o[n] = clamp(whole(n) ? Math.round(v) : v, LOAN[n][0], LOAN[n][1]);
  }
  return o;
}
/**
 * Lend this to whoever sits there, or null to take it all back. A lent move comes with a full meter; afterwards their own meter is as it was.
 * Lending twice: the second loan takes the place of the first
 */
export function lend(sim, slot, loan) {
  const p = sim.players[slot],
    b = sim.balls[slot];
  if (p.lent) {
    NAMES.forEach((n, k) => {
      if (!has(p, k)) return;
      write(p, b, n, p['o_' + n]);
      if (n === 'sig') {
        p.meter = p.o_meter;
        p.sigOn = p.o_meter = 0;
      }
      p['o_' + n] = 0;
    });
    p.lent = 0;
    hold(p, b);
  }
  if (!loan) return;
  const o = tidy(loan);
  NAMES.forEach((n, k) => {
    if (!(n in o)) return;
    p['o_' + n] = read(p, b, n);
    p.lent |= 1 << k;
    write(p, b, n, o[n]);
  });
  if ('sig' in o) {
    p.o_meter = p.meter;
    p.meter = o.sig ? 1 : 0;
    p.sigOn = 0;
  }
  hold(p, b);
}
/** a ball in the hand knows whose hand it is */
function hold(p, b) {
  if (b.mode !== 1) return;
  b.sArm = p.sArm;
  b.sAim = p.sAim;
  b.sSpin = p.sSpin;
  b.sigR = p.sigOn ? p.sig : 0;
}
/** Sim.give: a new ball in the hand of somebody with a loan. before: what the loan had made of the last one. The new one is theirs, underneath */
export const lentBall = (p, b) => {
  if (!p.lent) return null;
  const o = {};
  NAMES.forEach((n, k) => {
    if (has(p, k) && !ON[n]) o[n] = read(p, b, n);
  });
  return o;
};
export function putBack(p, b, lentOnes) {
  for (const n of BALLS)
    if (n in lentOnes) {
      p['o_' + n] = b[n];
      b[n] = lentOnes[n];
    }
}
/** the numbers of a ball as somebody with a loan throws it: spec, with what is lent on top. For whoever draws and explains */
export const withLoan = (p, b, spec) => (p.lent ? { ...spec, ...lentBall(p, b) } : spec);
