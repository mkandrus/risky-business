// What covers the picture: the same places as it was (only posts fade) and as it is. Places from assets-src/inview.mjs -before -v.
import { setup } from './mover-lib.mjs';
const AT = {
  cypress: '8.2,0,5.6,-2.4',
  palm: '-6.75,1.04,6.84,0',
  hill: '15.71,-1.3,-2.13,3.14',
  awning: '-8.44,1.02,-3.71,5.5',
  sheet: '.61,0,6.65,1.57',
  railing: '7.9,-.76,8.69,.79',
  quay: '-9.03,-10.2,29.8,3.14',
  kiosk: '.71,0,9.53,1.57',
  boombox: '0,0,0,3.14', // winding up: its aerial is right in front of the lens. Last, because the ball leaves the hand after it
};
export default async (o) => {
  await setup(o);
  const { page, shot, log } = o;
  await page.eval(`(()=>{
    const all = game.loose, was = game.rig.covered, l = game.phys.cols.filter((k) => k.loose);
    window.asWas = (on) => { game.loose = on ? [] : all; for (const k of l) k.thin = !on; if (on) game.rig.covered = () => 0; else delete game.rig.covered };
    for (const k of game.kids) if (k !== game.me) { k.p.x = -30; k.a.pos.x = -30 }
  })()`);
  for (const was of process.env.QUICK ? [0] : [1, 0]) {
    await page.eval(`asWas(${was})`);
    for (const [n, a] of Object.entries(AT)) {
      if (was && n === 'boombox') continue;
      await page.eval(`at(${a});run(1.2)`);
      if (n === 'boombox') await page.eval(`game.pitch=.28;game.press({code:'Act'});run(.7)`);
      await shot(`inview-${n}-${was ? 'before' : 'after'}`);
      if (!was)
        log(
          n +
            ' ' +
            JSON.stringify(
              await page.eval(
                `({len:+game.rig.len.x.toFixed(2),calls:game.R.r.info.render.calls,gone:game.loose.filter(k=>k.w>.05).map(k=>[k.name,+k.w.toFixed(2),k.parts.map(q=>q.from.name+' '+(q.tris||q.list).length).join()])})`,
              ),
            ),
        );
    }
  }
  // half way, where a seam or a hole would show
  await page.eval(`at(${AT.cypress});game.loose.forEach(k=>k.w=0);run(.07)`);
  await shot('inview-half');
  log(
    JSON.stringify(
      await page.eval(`(async()=>{
    const { loose, finder } = await import('/js/loose.js'), { lookPast } = await import('/js/camrig.js'), { veil } = await import('/js/veil.js');
    const o = {}, t = (n, f) => { const a = performance.now(), v = f(); o[n] = Math.round(performance.now() - a); return v };
    const ph = game.phys, l = t('loose', () => loose(ph)), p = t('posts', () => lookPast(ph)), f = t('finder', () => finder(ph, l));
    t('veil without', () => veil(game.R.r, game.R.scene, p)); t('veil', () => veil(game.R.r, game.R.scene, p, l, f));
    game.posts = p; game.loose = l;
    const r = game.rig, s = { ...game.rigIn }; t('200 pictures of the camera', () => { for (let i = 0; i < 200; i++) r.update(1 / 60, s) });
    return o;
  })()`),
    ),
  );
};
