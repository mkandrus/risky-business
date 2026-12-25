// Aiming at everything a new player might aim at.
import { setup } from './throwfx-lib.mjs';
export default async ({ page, shot, log }) => {
  await setup(page);
  const only = process.env.ONLY?.split(',');
  const one = async (name, js) => {
    if (only && !only.includes(name)) return;
    try {
      const r = await page.eval(
        `(() => { ${js}; const p = game.tfx.path; return { pw: +game.pw.toFixed(2), hits: p.out?.hits.map((h) => h.s), dead: p.dead, far: p.far, need: +p.reach.toFixed(2), sat: p.sat } })()`,
      );
      log(name + ' ' + JSON.stringify(r));
    } catch (e) {
      log(name + ' FAILED ' + e.message.slice(0, 300));
    }
    await shot('aim-' + name);
    await page.eval(`game.cancel(); go(.02); game.unpress({code:'Act'}); go(.5)`);
  };
  await one('low', `call(null); stand(0, 1); wind(.25, [-2.5, 1.8, -5.6])`);
  await one('mid', `call(null); stand(0, 1); wind(.55, [-2.5, 1.8, -5.6])`);
  await one('full', `call(null); stand(0, 1); wind(1, [-2.5, 1.8, -5.6], { hold: .6 })`);
  await one('called', `call(['blue']); stand(0, 1); wind(.6, [1.5, 2, -5.6])`);
  await one('long', `call(null); stand(-6, 4); wind(.9, [8, 3, -9])`);
  await one('corner', `call(null); stand(3.5, -1); wind(.75, [4.6, 1.6, -5.4])`);
  await one('stairs', `call(null); stand(0, -2); wind(.6, [2.4, 2.5, -9])`);
  await one('blocked', `call(null); stand(-4, 0); wind(.8, [-5.6, 1.2, -9])`);
  await one('lob', `call(null); stand(0, 1); wind(.8, [-2.5, 1.8, -5.6], { lob: 1 })`);
  await one('sat', `call(['mural']); stand(0, 1); wind(.6, [-2.5, 1.8, -5.6])`);
  await one('sea', `call(null); stand(8.5, 9); wind(.8, [10, 0, 40])`);
};
