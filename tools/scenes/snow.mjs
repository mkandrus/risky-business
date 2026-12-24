// The snow house in the painted look: the starting view, eight fixed places, a throw over snow in the sun.
// ONLY=start,drive,throw picks. Says how bright each picture is: large white areas are what makes eyes tired.
import { setup } from './throwfx-lib.mjs';
const K = 1.35; // the place is this much bigger than the numbers it was measured in
export const VIEWS = {
  drive: [[-7.4, 1.5, -16.4], [-9.4, 1.7, -5]],
  street: [[-3.5, 2.2, -27], [-8.6, 1.4, -6]],
  porch: [[-7.2, 1.7, -14.2], [0.6, 1.3, -8.2]],
  side: [[-13.4, 1.5, -8.5], [-13.4, -0.6, 6]],
  swings: [[-11.5, 0.3, 15.4], [0.5, 0.1, 5.5]],
  terrace: [[17.4, 1.6, 12.6], [8.4, 1.1, 5.4]],
  lawn: [[16.6, 1.6, -1.5], [28.6, 0.7, 13.4]],
  hill: [[-2.4, 0.2, 14.2], [12, 0.6, 13.6]],
}; // prettier-ignore
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(`game.travel('snowhouse')`);
  await page.until(`game.place.name === 'snowhouse' && game.mode === 'play'`, 90000);
  await page.eval(`(async()=>{ for(let i=0;i<20;i++) game.frame(1/60); await new Promise(r=>setTimeout(r,2000)); })()`);
  const only = (process.env.ONLY || 'start,throw,' + Object.keys(VIEWS)).split(',');
  if (only.includes('start')) await shot('snow-start');
  if (only.includes('throw')) {
    await setup({ ...page, play: async () => {} });
    await page.eval(
      `(async()=>{ go(1); call(null); stand(${19.6 * K}, ${2.2 * K}); await new Promise(r=>setTimeout(r,1200)); wind(.6, [${25 * K}, .6, ${10 * K}], { hold: .3 }); })()`,
    );
    await shot('snow-throw');
    await page.eval(`letgo(); go(.55)`);
    await shot('snow-flight');
  }
  await page.eval(
    `game.frame=()=>{}; { const s=document.createElement('style'); s.textContent='#ui,#say,#hint,#task,#ball,#hud{display:none!important}'; document.head.append(s) } for (const k of game.kids){k.a.root.visible=false; k.ball.visible=false} 0`,
  );
  for (const k of only.filter((q) => VIEWS[q])) {
    const [a, b] = VIEWS[k].map((p) => p.map((q) => q * K));
    log(
      k,
      await page.eval(`(async()=>{ const R=game.R; R.cam.position.set(${a}); R.cam.up.set(0,1,0); R.cam.lookAt(${b}); R.setLens?.(58,0); await new Promise(r=>setTimeout(r,900));
      const c=document.createElement('canvas'); c.width=320; c.height=180; const x=c.getContext('2d',{willReadFrequently:true}); R.render(.0001,null); x.drawImage(R.r.domElement,0,0,320,180);
      const d=x.getImageData(0,0,320,180).data; let s=0,w=0; for(let i=0;i<d.length;i+=4){ const l=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255; s+=l; if(l>.93) w++; }
      return 'brightness '+(s/57600).toFixed(2)+', nearly white '+(w/576).toFixed(1)+'%'; })()`),
    );
    await shot('snow-' + k);
  }
};
