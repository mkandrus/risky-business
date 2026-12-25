// What the hands do, turned into numbers. Plain maths, so it can be tested in node.
//
// Keys:  W A S D run · mouse look · mouse button (hold) wind up, tap to catch · Space jump (hold: higher) · Shift sprint (while winding
//        up: hold the power where it is) · Q bounces the ball as you walk (sprinting or empty-handed: slide) · Z slide / crouch · C call · X high arc, or cancel · F behind the back while winding up,
//        the ball's own trick while it flies
// Pad:   left stick run · right stick look · ZR wind up / catch · A or R jump · B slide (cancels a wind-up) · ZL or left stick click sprint
// Touch: left thumb run (push past the rim to sprint) · right side look · buttons for the ball, jump and slide (touch.js)
// While calling a shot, time stands still and Space / A picks a target, as it always did.
import { define, T } from './tuning.js';
import { renamed } from './remap.js';
define('look', 'Controls', {
  mouse: [0.0023, 0.0003, 0.01, 'Mouse: turn per count', 'rad'],
  aim: [0.68, 0.1, 1, 'Slower while winding up, times'],
  invert: [false, 'bool', 'Up is down'],
  space: ['jump', ['jump', 'throw'], 'Space bar'],
  stickYaw: [3.5, 0.5, 10, 'Stick: fastest turn', 'rad/s'],
  stickPitch: [2.3, 0.5, 8, 'Stick: fastest up and down', 'rad/s'],
  stickBoost: [1.45, 1, 3, 'Stick held at the rim turns faster, times'],
  dead: [0.13, 0, 0.5, 'Stick: ignore the middle'],
  rim: [0.94, 0.5, 1, 'Stick: full from here'],
  lookCurve: [1.8, 1, 4, 'Right stick curve (1 is straight)'],
  runCurve: [1.25, 1, 4, 'Left stick curve (1 is straight)'],
  friction: [0.62, 0.1, 1, 'Stick: slower on your called target, times'],
  touch: [0.0062, 0.001, 0.03, 'Touch: turn per point', 'rad'],
  thumb: [58, 20, 140, 'Touch: size of the run stick', 'px'],
});
/** a stick as a hand means it: the dead middle and the curve depend on how far, never on which way, so diagonals are not special */
export function stick(x, y, curve = 1, dead = T.look.dead, rim = T.look.rim) {
  const l = Math.hypot(x, y);
  if (l <= dead) return [0, 0];
  const k = Math.min(1, (l - dead) / (rim - dead)) ** curve / l;
  return [x * k, y * k];
}
let rimT = 0;
/** radians to turn this frame, for a shaped right stick. A little faster once it has rested at the rim, never while aiming */
export function stickTurn(x, y, dt, aiming) {
  rimT = Math.hypot(x, y) > 0.97 && !aiming ? Math.min(0.55, rimT + dt) : 0;
  const k = 1 + (T.look.stickBoost - 1) * Math.max(0, (rimT - 0.2) / 0.35);
  return [x * T.look.stickYaw * k * dt, y * T.look.stickPitch * dt];
}
export const spaceJumps = (g) => T.look.space === 'jump' && !g.editing;
/**
 * Hints are written with Space for the ball and Shift for jumping, from before there was parkour, and with Sprint, Slide and Sig (the signature move) by name.
 * This says what the keys do now. In one go, or Sprint's Shift would be read as a jump
 */
export const keyed = (html) => {
  const now = {
    Sprint: 'Shift',
    Slide: 'Z',
    Bounce: 'Q',
    Sig: 'R',
    ...(T.look.space === 'jump' && { Space: 'Click', Shift: 'Space' }),
  };
  return renamed(
    html.replace(/<kbd>(Space|Shift|Sprint|Slide|Bounce|Sig)<\/kbd>/g, (m, k) => `<kbd>${now[k] || k}</kbd>`),
  );
};
