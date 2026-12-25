// A phone that woke up has no network for a moment: it keeps trying to get back into its room (net/room.js), and gives up in the end.
//   node assets-src/rejoin.test.mjs
import { Room } from '../game/js/net/room.js';
let bad = 0;
const ok = (n, v) => {
  if (!v) bad++;
  console.log((v ? 'ok   ' : 'FAIL ') + n);
};
const wire = () => ({ open: true, said: [], tell(m) { this.said.push(m); }, send() {}, close() {} }); // prettier-ignore
async function play(fails) {
  let t = 1000,
    tries = 0,
    why = null;
  const back = wire(),
    R = new Room({
      me: { name: 'Phone' },
      load: async () => null,
      clock: () => t,
      again: async () => {
        if (++tries <= fails) throw new Error('no network');
        return back;
      },
    });
  R.on((what, d) => what === 'end' && (why = d.why));
  const up = wire();
  R.link(up);
  up.onclose(); // the connection is gone
  for (let i = 0; i < 400 && !why && !back.said.length; i++) {
    R.tick();
    await new Promise((r) => setImmediate(r));
    t += 200;
  }
  return { tries, why, back, after: (t - 1000) / 1000 };
}
let q = await play(0);
ok('back at the first try', q.tries === 1 && q.back.said[0]?.t === 'hello' && !q.why);
q = await play(5);
ok('back at the sixth, after the network has come', q.tries === 6 && q.back.said[0]?.t === 'hello' && !q.why);
q = await play(1e9);
ok(`and it gives up in the end (${Math.round(q.after)} s, ${q.tries} tries)`, /lost/.test(q.why || '') && q.after < 35);
console.log(bad ? `${bad} failed` : 'all fine');
process.exit(bad ? 1 : 0);
