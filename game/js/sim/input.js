// What a player did in one tick, small enough to send 60 times a second. Everything the simulation knows about a person comes
// through here, so a match can be replayed from inputs alone.
export const BTN = {
  JUMP: 1,
  SLIDE: 2, // hold: slide when fast, crouch when slow
  SPRINT: 4,
  THROW: 8, // hold to wind up, let go to throw
  CATCH: 16,
  BACK: 32, // throw from behind the back
  LOB: 64, // the high arc instead of the flat one
  LOCK: 128, // hold the power where it is while winding up
  CANCEL: 256,
  ABILITY: 512,
  FACE: 1024, // turn the body to `yaw` instead of the way it runs (kids, and calling a shot)
  RECALL: 2048,
  SIG: 4096, // the signature throw: ready it, and start its move in flight
  USE: 8192, // hold: pet the dog next to you
  BOUNCE: 16384, // in a room: the ball was just pushed at the ground. Only for the eye (bouncing.js), the simulation takes no notice
};
export const YAW = 65536 / 6.283185307179586, // steps per radian
  AIM = 64; // steps per metre
/** yaw, pitch: where the camera looks. mx: right, mz: forward, both -127..127, relative to yaw. ax ay az: the exact point under the reticle */
export const blank = () => ({ b: 0, mx: 0, mz: 0, yaw: 0, pitch: 0, ax: 0, ay: 0, az: 0 });
const q = (v, k) => Math.round(v * k) + 0; // + 0: Math.round(-0.2) is -0, which is not what arrives on the other side
/** from real units to steps. Do this BEFORE the local player's own simulation sees it, or prediction and truth differ */
export const pack = (o) => ({
  b: o.b | 0,
  mx: Math.max(-127, Math.min(127, q(o.mx || 0, 127))),
  mz: Math.max(-127, Math.min(127, q(o.mz || 0, 127))),
  yaw: q(o.yaw || 0, YAW) & 65535,
  pitch: Math.max(-32768, Math.min(32767, q(o.pitch || 0, YAW))),
  ax: Math.max(-32768, Math.min(32767, q(o.aim?.x || 0, AIM))),
  ay: Math.max(-32768, Math.min(32767, q(o.aim?.y || 0, AIM))),
  az: Math.max(-32768, Math.min(32767, q(o.aim?.z || 0, AIM))),
});
export const BYTES = 14;
export function write(v, at, i) {
  v.setUint16(at, i.b);
  v.setInt8(at + 2, i.mx);
  v.setInt8(at + 3, i.mz);
  v.setUint16(at + 4, i.yaw);
  v.setInt16(at + 6, i.pitch);
  v.setInt16(at + 8, i.ax);
  v.setInt16(at + 10, i.ay);
  v.setInt16(at + 12, i.az);
  return at + BYTES;
}
export const read = (v, at) => ({
  b: v.getUint16(at),
  mx: v.getInt8(at + 2),
  mz: v.getInt8(at + 3),
  yaw: v.getUint16(at + 4),
  pitch: v.getInt16(at + 6),
  ax: v.getInt16(at + 8),
  ay: v.getInt16(at + 10),
  az: v.getInt16(at + 12),
});
export const same = (a, b) =>
  a.b === b.b &&
  a.mx === b.mx &&
  a.mz === b.mz &&
  a.yaw === b.yaw &&
  a.pitch === b.pitch &&
  a.ax === b.ax &&
  a.ay === b.ay &&
  a.az === b.az;
