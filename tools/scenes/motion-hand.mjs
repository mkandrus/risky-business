// The ball in the hand, up close, from three sides: do the fingers close on it?  WHO=p02,p07,p09,p14
import { setup } from './mover-lib.mjs';
import { become } from './motion-hang.mjs';
const VIEWS = { front: [0.1, 0.05, 1], outside: [1, 0.1, 0.15], inside: [-0.45, 0.5, 0.75] }; // to the person's right, up, ahead
export default async (o) => {
  await setup(o);
  const { page, shot, log } = o;
  await page.eval('at(0,0,-1,0)');
  for (const who of (process.env.WHO || 'p02,p07,p09,p14').split(',')) {
    await page.eval(become, who);
    await page.eval('at(0,0,-1,0); game.keys={}; run(.8)');
    for (const [n, [r, up, f]] of Object.entries(VIEWS)) {
      await page.eval(`(async()=>{ const m=await import('/js/camera.js'), b=game.you.ball.position, a=game.me.a.face??0, c=Math.cos(a), s=Math.sin(a), d=.42;
        const at=()=>[b.x,b.y,b.z], from=()=>[b.x+(-c*${r}+s*${f})*d, b.y+${up}*d, b.z+(s*${r}+c*${f})*d];
        m.camera.request({ from, look:at, fov:40, fish:0, blend:.001, maxTime:.2, priority:9 }); run(.05); })()`);
      await shot(`hand-${who}-${n}`);
    }
    await page.eval('run(.3)');
  }
  log('errors: ' + JSON.stringify(page.errors));
};
