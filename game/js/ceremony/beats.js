// The pull, beat by beat. Everything lands on a beat of the same song, so the picture and the music can never drift apart.
//
//  1 beat = 0.476 s (126 a minute)     what you see                                  what you hear
//  ---------------------------------------------------------------------------------------------------------------
//  COIN      1 beat, yours             the coin flips in. The machine wakes up        clink, the street goes quiet
//            up to 3 coins             each coin is one ball                          each clink a note higher
//  CRANK     yours: one full turn      you turn it. Heavy at every quarter            a ratchet, one note up per click
//  BREATH    1 beat                    it holds its breath. Everything stops          nothing at all
//  LADDER    1 hit per step            light through the cracks changes colour        a thump and a chord, higher each time
//            common .. epic            2, 2, 3 beats apart: longer when it matters    a roll fills every gap
//            before a legendary        lights out: a rivet pops, one eye shuts, nothing  heart, heart, silence. Then BOOM
//  DROP      2 beats                   it spits out the capsule, which rolls to you   slide whistle, taps
//  SQUEEZE   yours                     hold: it creaks and bulges. Pop                a rising creak, a cork
//  ENTRANCE  3 / 5 / 7 / 10 / 16       a different one for each rarity                its own fanfare
//  CALM      yours, no clock           hold it, turn it, read it, give it a name      a music box
//
// Rules it keeps. The colour only ever climbs: it never promises more than you get. Cream light until the first hit, so nothing
// is given away early. Any press after the first second jumps to the next beat (at once, if you have
// had one that rare before). Balls after the first few go faster: a common one takes under 4 seconds.
import { define } from '../tuning.js';
export const BEAT = 60 / 126;
define('pull', 'Ball machine: the pull', {
  speed: [1, 0.5, 3, 'Speed of everything', 'x'],
  again: [1.7, 1, 4, 'Speed once you have a few balls', 'x'],
  turn: [1, 0.25, 3, 'Turns of the crank for a ball', 'turns'],
  heavy: [0.55, 0, 0.95, 'How heavy the crank gets at each quarter'],
  mouse: [1, 0.2, 4, 'Crank follows the mouse', 'x'],
  hold: [0.62, 0.1, 3, 'Holding the button turns it at', 'turns/s'],
  quick: [2, 1, 4, 'The crank turns easier once you have a few balls', 'x'],
  coins: [1.5, 0.3, 5, 'Time to put another coin in', 's'],
  step2: [2, 1, 6, 'Wait before uncommon', 'beats'],
  step3: [2, 1, 6, 'Wait before rare', 'beats'],
  step4: [3, 1, 6, 'Wait before epic', 'beats'],
  dark: [3, 0, 8, 'Lights out before a legendary', 'beats'],
  darkEpic: [35, 0, 100, 'Chance of lights out before an epic', '%'],
  squeeze: [0.5, 0.1, 2, 'Hold to pop the capsule', 's'],
  skip: [1, 0, 5, 'Can be skipped after', 's'],
  shake: [1, 0, 2, 'Shaking', 'x'],
  flash: [0.8, 0, 1, 'Flashes'],
  music: [0.8, 0, 1.5, 'Music and fanfares', 'x'],
  repaint: [true, 'bool', 'Paint the world over for the rare ones'],
  size: [4, 1, 7, 'How big a new ball is shown', 'x'],
});
/** how long each entrance is, in beats */
export const ENTRANCE = [3, 5, 7, 10, 16];
/** and once you have seen a few. A legendary is never cut short */
export const ENTRANCE2 = [1.8, 3.5, 5, 8, 16];
export const EASE = {
  out: (k) => 1 - (1 - k) ** 3,
  in: (k) => k * k * k,
  io: (k) => k * k * (3 - 2 * k),
  back: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
  bounce: (k) => {
    const n = 7.5625,
      d = 2.75;
    if (k < 1 / d) return n * k * k;
    if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
    if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375;
    return n * (k -= 2.625 / d) * k + 0.984375;
  },
};
