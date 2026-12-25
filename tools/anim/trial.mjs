// Tries the motions on other proportions. BODY=slim: shoulders 15% narrower, head 12% bigger, shorter torso, longer legs.
// Must be imported before anything else that reads the skeleton. The skeleton file itself is not touched.
import { BONES, INDEX } from '../../game/js/anim/skeleton.js';
const at = (n) => BONES[INDEX[n]].at;
if (process.env.BODY === 'slim') {
  const head0 = [...at('head')],
    lift = (n, dy, kx = 1) => {
      at(n)[1] += dy;
      at(n)[0] *= kx;
    };
  for (const [n, dy] of Object.entries({
    hips: 0.045,
    spine: 0.03,
    chest: 0.012,
    neck: -0.022,
    head: -0.022,
    tail1: -0.022,
    tail2: -0.022,
    bag: 0.045,
  }))
    lift(n, dy);
  for (const n of ['hemF', 'hemB', 'hemL', 'hemR']) lift(n, 0.03);
  for (const s of ['L', 'R']) {
    const x = Math.sign(at('uparm' + s)[0]) * 0.15 * -0.15;
    lift('clav' + s, -0.02);
    for (const n of ['uparm', 'forearm', 'hand', 'thumb1', 'thumb2', 'index1', 'index2', 'fing1', 'fing2', 'sleeve']) {
      at(n + s)[0] += x;
      at(n + s)[1] -= 0.02;
    }
    lift('thigh' + s, 0.045);
    lift('shin' + s, 0.022);
    lift('cuff' + s, 0.01);
  }
  for (const n of ['hairF', 'hairB', 'hairL', 'hairR'])
    for (let i = 0; i < 3; i++) at(n)[i] = at('head')[i] + (at(n)[i] - head0[i]) * 1.12;
}
