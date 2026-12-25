// Which devices get the lighter picture (game/js/detail.js).
//   node assets-src/detail.test.mjs
import { pick, D } from '../game/js/detail.js';
let bad = 0;
const ok = (n, v) => {
  if (!v) bad++;
  console.log((v ? 'ok   ' : 'FAIL ') + n);
};
ok('a phone', pick({ coarse: true, short: 390 }) === 'light');
ok('a tablet', pick({ coarse: true, short: 820 }) === 'light');
ok('a laptop', pick({ coarse: false, short: 900 }) === 'full');
ok('a big touch table', pick({ coarse: true, short: 1440 }) === 'full');
ok('what somebody chose wins', pick({ chosen: 'full', coarse: true, short: 390 }) === 'full' && pick({ chosen: 'light', coarse: false }) === 'light'); // prettier-ignore
ok('nonsense is not a choice', pick({ chosen: 'huge', coarse: true, short: 390 }) === 'light');
ok('without a browser (the tests) everything is as it was', !D.light && D.far === 3072);
console.log(bad ? `${bad} failed` : 'all fine');
process.exit(bad ? 1 : 0);
