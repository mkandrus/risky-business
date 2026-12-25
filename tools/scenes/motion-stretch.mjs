// A stretch while standing about, five moments, from the front and from the side of that arm: does it go through hair, head or jacket on the
// way up or down?   WHO=p08
import { setup } from './mover-lib.mjs';
import { become } from './motion-hang.mjs';
export default async (o) => {
  await setup(o);
  const { page, shot, log } = o;
  for (const who of (process.env.WHO || 'p08').split(',')) {
    await page.eval(become, who);
    await page.eval('at(0,0,-1,0); game.keys={}; run(1.5)');
    log(
      who,
      await page.eval(
        `(()=>{ const a=game.me.a.anim||game.me.anim||game.me.a; window.AN=[a,game.me.a,game.me].find(q=>q&&'nextHabit' in q)||Object.values(game.me.a).find(q=>q&&typeof q==='object'&&'nextHabit' in q); return !!window.AN })()`,
      ),
    );
    await page.eval(`AN.habit={name:'stretch',t:0}`);
    for (const [n, dt] of [
      ['a', 0.33],
      ['b', 0.27],
      ['c', 0.5],
      ['d', 0.3],
      ['e', 0.18],
    ])
      for (const [view, ahead, aside] of [
        ['front', 1.9, 0.9],
        ['side', 0.1, -2.1],
      ]) {
        // the second view is a frame later, no more
        log(
          n,
          view,
          await page.eval(`(async()=>{ const m=await import('/js/camera.js'), p=game.me.a.pos, a=game.me.a.face??0, c=Math.cos(a), s=Math.sin(a), k=AN.fit.size, q=game.me.p?.left||game.me.left?-1:1;
        const L=()=>[p.x,p.y+1.2*k,p.z], F=()=>[p.x+(s*${ahead}-c*${aside}*q)*k,p.y+1.45*k,p.z+(c*${ahead}+s*${aside}*q)*k]; m.camera.request({from:F,look:L,fov:45,fish:0,blend:.001,maxTime:3,priority:9}); run(${view === 'front' ? dt : 0.017}); return AN.key+' '+JSON.stringify(AN.habit) })()`),
        );
        await shot(`stretch-${who}-${n}-${view}`);
      }
  }
  log('errors ' + JSON.stringify(page.errors));
};
