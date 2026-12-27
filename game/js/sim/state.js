// The whole truth about a moment: numbers only, no objects inside, no references. If it affects what happens next, it is a field
// here. If it is only for looks, it is not. Adding a field is one line; saving, loading, hashing and sending follow by themselves.
import { NAMES } from './loan.js';
/** an ordinary ball: half its width in metres. Everything that depends on the size of a ball starts from this */
export const BALL_R = 0.045;
export const MAXP = 8;
export const MOVE = { GROUND: 0, AIR: 1, SLIDE: 2, WALLRUN: 3, VAULT: 4, MANTLE: 5, HANG: 6, LAND: 7, ROLL: 8 };
export const BALL = { NONE: 0, HAND: 1, FLY: 2, LOOSE: 3, HELD: 4, MOUTH: 5 }; // HELD: something outside the simulation carries it (a bird, the sea). MOUTH: a dog of ours has it (sim/dogs.js)
export const PF = {
  on: 0,
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  yaw: 0, // the way the body faces
  look: 0, // the way the camera looks
  pitch: 0,
  mode: 0, // MOVE
  modeT: 0, // seconds in this mode
  gy: 0, // height of the ground underneath
  gnx: 0,
  gny: 1,
  gnz: 0,
  coyote: 0,
  jumpBuf: 0,
  jumps: 0, // jumps since the ground
  wx: 0, // normal of the wall being run on or held
  wz: 0,
  wallT: 0, // time left before the same wall can be used again
  ax: 0, // where a vault or mantle starts, passes and ends
  ay: 0,
  az: 0,
  bx: 0,
  by: 0,
  bz: 0,
  cx: 0,
  cy: 0,
  cz: 0,
  dur: 0,
  carry: 0, // speed to leave a vault or mantle with
  air: 0, // seconds in the air
  fall: 0, // speed of the last landing
  prev: 0, // buttons last tick
  wind: 0, // 1 while winding up
  windT: 0,
  power: 0, // 0..1, exactly what the meter shows and exactly what the throw will use
  lock: 0,
  lob: 0,
  back: 0,
  arm: 1, // how far the throwing arm can stretch, 0..1: less when a wall is in the way
  thr: 0, // ticks until the ball leaves the hand, after letting go
  aimx: 0,
  aimy: 0,
  aimz: 0,
  catchBuf: 0,
  catchCd: 0,
  turned: 0, // how far round a running circle has gone while the ball flies
  runWay: 9,
  abil: 0, // seconds until the ball's ability can be used again
  // how the body moves (sim/mover.js)
  gv: 0, // vertical speed while on the ground: up and down stairs and slopes
  slope: 0, // rise per metre in the direction of travel
  mvx: 0, // the speed of what you stand on (a bus roof, the cable car). vx and vz are relative to it
  mvz: 0,
  low: 0, // 0 upright .. 1 as low as a slide
  skid: 0, // seconds since the feet were planted to turn round, 0 when not turning round
  gait: 0, // 0..1 round the running cycle: the left foot lands at 0, the right one at 0.5
  slideT: 0, // seconds until a slide gives a push again
  slideBuf: 0, // slide pressed a little early
  wallC: 0, // seconds left to jump off a wall you have just left
  wallN: 0, // 1 once this wall (wx, wz) has been used up. The ground, or another wall, gives it back
  stuck: 0, // seconds spent inside something solid
  hold: 0, // number of the edge the hands are on (sim/holds.js), 0 for none
  holdU: 0, // how far along it, in metres
  holdT: 0, // hanging: seconds of pulling away from the wall. Otherwise: seconds until hands take hold again
  // what this player is good at, 1..10 with 6 ordinary (sim/stats.js), and their signature move (sim/signature.js)
  sArm: 6,
  sAim: 6,
  sHands: 6,
  sSpeed: 6,
  sJump: 6,
  sSpin: 6,
  tall: 1.74, // metres. Says where the throwing hand is, and who has to duck. The body that walks and climbs is 1.74 m for everybody
  room: 2.4, // for whoever is taller than that: metres from the feet to the lowest thing over the head, at most 2.4
  roomA: 2.4, // the lowest of that from here to a quarter of a second ahead, at least half a metre
  sig: 0, // which move they have
  meter: 0, // 0..1, full at 1
  sigOn: 0, // 1: the next throw is a signature throw
  s0: 0, // spare numbers for whoever needs a few
  s1: 0,
  s2: 0,
  s3: 0,
  grab: 0, // seconds left of trying to catch somebody else's ball (sim/share.js)
  lent: 0, // which of their numbers are borrowed right now, one bit for each name in LOAN (sim/loan.js). Their own wait in o_arm and so on
  o_meter: 0,
  share: 0, // 1: may catch and hold other people's balls. Set by the rules of an online game
};
for (const n of NAMES) PF['o_' + n] = 0;
export const BF = {
  mode: 0, // BALL
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  wx: 0,
  wy: 0,
  wz: 0,
  t: 0,
  wet: 0,
  // what this ball is like
  r: BALL_R,
  e: 0.88,
  ex: 0.6,
  lop: 0,
  curve: 1,
  grav: 1,
  drag: 1,
  calm: 0,
  grab: 0,
  bite: 0,
  poise: 0,
  kind: 0, // index of its ability in abilities.js, 0 for none
  lvl: 0, // how strong the ability is, 0..1
  // this throw
  tt: 0, // seconds since it left the hand
  n: 0, // bounces so far
  last: 0, // number of the surface it hit last (see Sim.surfId)
  lastT: 0,
  charge: 0, // for abilities: used, armed, stored
  a0: 0,
  a1: 0,
  a2: 0,
  a3: 0,
  pow: 0, // power it was thrown with
  held: 0, // the ability button is down
  jumped: 0, // caught or thrown in the air, spun, behind the back: what the rules ask about
  spun: 0,
  // the thrower's own numbers that count in flight (sim/stats.js)
  sArm: 6,
  sAim: 6,
  sSpin: 6,
  // a signature move (sim/signature.js)
  sigR: 0, // the one that waits in this ball
  sig: 0, // the one that is on now
  sigT: 0, // seconds left
  sigN: 0, // bounces left
  sigX: 0, // a direction or a place, depending on the move
  sigY: 0,
  sigZ: 0,
  sigV: 0,
  sigP: 0, // how much parkour has filled the meter in this throw
  big: 1, // how many times its own size it is
  r0: BALL_R, // its own size while it is bigger
  // places a move remembers: marked targets, the way back, a wall. kn: how many. Up to 12 with 4 numbers each
  kn: 0,
  tossed: 0, // thrown back to its owner: hands take it by themselves
  own: 0, // 1 + the slot of whoever this ball belongs to, when somebody else is playing with it. 0: it is with its owner
};
for (let n = 0; n < 48; n++) BF['k' + n] = 0;
/** the dogs of a place (sim/dogs.js). All zeros where there are none */
export const MAXD = 2;
export const DOG = { SIT: 0, STROLL: 1, SNIFF: 2, LIE: 3, BOW: 4, CHASE: 5, GUARD: 6, PET: 7, ASIDE: 8, WATCH: 9, ALERT: 10, HIDE: 11, SULK: 12, REST: 13, CARRY: 14, BRING: 15 }; // prettier-ignore
export const DF = {
  on: 0,
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  v: 0, // metres a second
  act: 0, // DOG
  actT: 0, // seconds since it began
  dur: 0, // how long it means to go on
  gx: 0, // where to
  gz: 0,
  who: 0, // 1 + the slot of whoever, or whoever's ball, it is about
  wind: 0, // breath, 0..1
  trust: 0, // 0..1
  wary: 0, // seconds until it dares again
  bored: 0, // seconds until a ball is worth it again
  ball: 0, // 1 + the slot whose ball is in its mouth
  held: 0, // seconds it has had it
  rest: 0, // not 0: HORSE. It lies out of the way, and nothing touches it. Online: the tick of the command that began the match
};
/**
 * A loan that makes everybody the same (loan.js): the ordinary player with the ordinary ball. Moves, tricks and height stay their own; a trick is
 * as strong for everybody. Only for a match on one computer with several people
 */
export const EVEN = { arm: 6, aim: 6, hands: 6, speed: 6, jump: 6, spin: 6, lvl: 0.5 };
for (const n of ['r', 'e', 'ex', 'lop', 'curve', 'grav', 'drag', 'calm', 'grab', 'bite', 'poise']) EVEN[n] = BF[n];
export const PK = Object.keys(PF),
  BK = Object.keys(BF),
  DK = Object.keys(DF),
  CLOCKS = 2, // things on rails that wait for people, at most this many in one place (waits.js): two numbers each, at the end
  SIZE = 2 + MAXP * (PK.length + BK.length) + MAXD * DK.length + 2 * CLOCKS;
