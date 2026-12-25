// What a player is good at: six numbers from 1 to 10 on each player. 6 is an ordinary player, exactly the tuning everywhere else.
// This is the only place that turns them into anything. Whoever needs one multiplies by k(p.sSpeed, 'speed').
//
// What counts in flight travels with the ball (sArm, sAim, sSpin, and sigR: the signature move readied for this throw). So any throw
// worked out from a ball, or from combine(), is that player's own: preview, solver and green zone cannot forget who is throwing.
import { define, T } from '../tuning.js';
import { lerp, clamp } from './dmath.js';
const WHAT = {
    arm: [0.84, 1.16, 'Arm: hardest throw'],
    fine: [1.13, 0.88, 'Aim: how fast the meter runs through the middle'],
    fill: [0.91, 1.08, 'Aim: time to full power'],
    reach: [0.84, 1.16, 'Hands: how far they reach'],
    timing: [0.8, 1.2, 'Hands: how early or late you may press'],
    speed: [0.88, 1.12, 'Speed: run and sprint'],
    jump: [0.9, 1.1, 'Jump: take-off speed'],
    air: [0.75, 1.25, 'Jump: steering in the air'],
    spin: [0.3, 2, 'Spin: how much the ball curves'],
  },
  rows = {};
for (const [n, [lo, hi, label]] of Object.entries(WHAT)) {
  rows[n + '1'] = [lo, 0.2, 3, label + ', at 1', 'x'];
  rows[n + '10'] = [hi, 0.2, 3, label + ', at 10', 'x'];
}
define('stats', 'Player stats', rows, { sim: true, note: 'Times the ordinary number. At 6 it is always 1' });
/** how many times the ordinary number somebody with v points gets */
export const k = (v, what) =>
  v === 6 ? 1 : v < 6 ? lerp(T.stats[what + '1'], 1, (v - 1) / 5) : lerp(1, T.stats[what + '10'], (v - 6) / 4);
export const STATS = { arm: 'sArm', aim: 'sAim', hands: 'sHands', speed: 'sSpeed', jump: 'sJump', spin: 'sSpin' };
/** write { arm, aim, hands, speed, jump, spin } on a player. What is left out is 6 */
export function setStats(p, s) {
  for (const [n, f] of Object.entries(STATS)) p[f] = Number.isFinite(+s?.[n]) ? clamp(+s[n], 1, 10) : 6;
  return p;
}
/** a ball in the hands of this player: the ball's own numbers plus the player's that count in flight. Changes `ball` and gives it back */
export function combine(p, ball) {
  ball.sArm = p.sArm;
  ball.sAim = p.sAim;
  ball.sSpin = p.sSpin;
  ball.sigR = p.sigOn ? p.sig : 0;
  return ball;
}
