// The one skeleton everybody shares: the sculptor skins to it, the animator moves it, the customizer hangs things on it.
//
// Metres, y up. In rest the person stands at the origin facing +z, so their LEFT is +x. Every bone's rest rotation is identity: a
// bone is only a position, and a pose is one rotation per bone, in its parent's axes. Arms rest in an A pose, 45 degrees down.
// Every part of a person is drawn on one board, at one size, by the numbers below. The figure is then set here: LEGS metres are added
// between ankle and hip, NECK metres in the throat, and the head is made HEAD times its drawn size. Bones, skin, clothes and hats
// all pass through the same two functions, so they always agree. Result: 1.68 m to the top of the skull, about six and a half heads
// with a hat on, legs a little over half.
export const LEGS = 0.1,
  NECK = 0.018,
  HEAD = 0.8;
const PIVOT = [1.345, -0.012], // where head meets neck on the board: y, z
  part = (a, b, v) => (v <= a ? 0 : v >= b ? 1 : (v - a) / (b - a));
/** height on the board to height on the person */
export const lift = (y) => y + LEGS * part(0.1, 0.74, y) + NECK * part(1.28, 1.34, y);
/** move P[i..i+2] from the board to the person. head: 0 body, 1 something that sits on the head, 2 the skin of head and neck */
export function settle(P, i, head = 0) {
  const y = P[i + 1];
  if (!head || (head > 1 && y < 1.316)) return void (P[i + 1] = lift(y));
  const k = head > 1 ? 1 + (HEAD - 1) * part(1.316, PIVOT[0], y) : HEAD;
  P[i] *= k;
  P[i + 1] = head > 1 && y < PIVOT[0] ? lift(y) : lift(PIVOT[0]) + (y - PIVOT[0]) * HEAD;
  P[i + 2] = PIVOT[1] + (P[i + 2] - PIVOT[1]) * k;
}
const A = Math.SQRT1_2;
export const ARM = { x: 0.104, y: 1.23, elbow: 0.235, wrist: 0.45, hand: 1.03 }; // on the board. metres down the arm; hand: its scale
const down = (m) => [ARM.x + m * A, ARM.y - m * A],
  inHand = (x, y) => [ARM.x + ARM.wrist * A + x * ARM.hand, ARM.y - ARM.wrist * A + y * ARM.hand];
const side = (s, k) =>
  [
    // [name, parent, [x, y], z]
    ['clav' + s, 'chest', [0.02, 1.236], 0.0],
    ['uparm' + s, 'clav' + s, down(0), -0.01],
    ['forearm' + s, 'uparm' + s, down(ARM.elbow), -0.012],
    ['hand' + s, 'forearm' + s, down(ARM.wrist), 0.0],
    ['thumb1' + s, 'hand' + s, inHand(0.0165, -0.0185), 0.0324],
    ['thumb2' + s, 'thumb1' + s, inHand(0.0405, -0.0475), 0.054],
    ['index1' + s, 'hand' + s, inHand(0.0655, -0.0635), 0.0281],
    ['index2' + s, 'index1' + s, inHand(0.0915, -0.0915), 0.0302],
    ['fing1' + s, 'hand' + s, inHand(0.0655, -0.0655), -0.0151], // the other three fingers move as one
    ['fing2' + s, 'fing1' + s, inHand(0.0925, -0.0945), -0.0151],
    ['thigh' + s, 'hips', [0.075, 0.865], 0.0],
    ['shin' + s, 'thigh' + s, [0.08, 0.465], 0.006],
    ['foot' + s, 'shin' + s, [0.084, 0.075], -0.014],
    ['toe' + s, 'foot' + s, [0.09, 0.026], 0.105],
    // loose things. The animator drives these with springs: nobody poses them by hand
    ['cuff' + s, 'shin' + s, [0.09, 0.18], -0.01], // the bottom of a wide trouser leg
    ['sleeve' + s, 'uparm' + s, [0.212, 1.085], -0.012], // the opening of a wide short sleeve
  ].map(([n, p, [x, y], z]) => [n, p, x * k, y, z]);
export const BONES = [
  ['root', null, 0, 0, 0],
  ['hips', 'root', 0, 0.9, 0.0],
  ['spine', 'hips', 0, 0.985, 0.004],
  ['chest', 'spine', 0, 1.09, 0.0],
  ['neck', 'chest', 0, 1.275, -0.012],
  ['head', 'neck', 0, 1.375, 0.0],
  ...side('L', 1),
  ...side('R', -1),
  ['hemF', 'hips', 0, 0.84, 0.115], // the bottom edge of a loose top
  ['hemB', 'hips', 0, 0.84, -0.115],
  ['hemL', 'hips', 0.16, 0.84, 0],
  ['hemR', 'hips', -0.16, 0.84, 0],
  ['hairF', 'head', 0, 1.565, 0.1],
  ['hairB', 'head', 0, 1.46, -0.11],
  ['hairL', 'head', 0.1, 1.45, 0],
  ['hairR', 'head', -0.1, 1.45, 0],
  ['tail1', 'neck', 0, 1.275, -0.09], // scarf, hood, ponytail end, hat point
  ['tail2', 'tail1', 0, 1.19, -0.12],
  ['bag', 'hips', -0.176, 0.875, -0.03],
  ['bagL', 'hips', 0.178, 0.87, -0.07], // one worn on their left
].map(([name, parent, ...at]) => {
  settle(at, 0, /^(head|hair)/.test(name) ? 1 : 0);
  return { name, parent, at };
});
export const INDEX = Object.fromEntries(BONES.map((b, i) => [b.name, i]));
export const HEIGHT = 1.68,
  CROWN = 1.68,
  CHIN = 1.462,
  EYES = 1.562;
/** three.js bones in rest, parented. Returns { list, by: { name: Bone }, root } */
export function makeBones(THREE) {
  const by = {},
    list = BONES.map((b) => {
      const o = (by[b.name] = new THREE.Bone()),
        p = b.parent && BONES[INDEX[b.parent]].at;
      o.name = b.name;
      o.position.set(b.at[0] - (p ? p[0] : 0), b.at[1] - (p ? p[1] : 0), b.at[2] - (p ? p[2] : 0));
      if (b.parent) by[b.parent].add(o);
      return o;
    });
  return { list, by, root: by.root };
}
