// The camera next to things: walls behind and beside you, poles, both shoulders, winding up. Logs where the player is in the picture.
import { setup } from './mover-lib.mjs';
export default async (o) => {
  const { say } = await setup(o),
    { page, shot, log } = o;
  const where = () =>
    page.eval(
      `(()=>{const v=game.me.a.pos.clone();v.y+=1.2;v.project(game.R.cam);return {x:+((v.x+1)/2).toFixed(2),y:+((1-v.y)/2).toFixed(2),hand:game.rig.hand,posts:game.posts.filter(p=>p.w>.05).length}})()`,
    );
  for (const [n, a, more = ''] of [
    ['open', '0,0,1,2.6'],
    ['left', '0,0,1,2.6', "game.press({code:'Shoulder'}); run(1.2)"],
    ['aim', '0,0,1,2.6', "game.press({code:'Shoulder'}); run(1.2); game.press({code:'Act'}); run(.5)"],
    ['wallright', '0,0,9.2,0', "game.press({code:'Mouse2'}); run(.4); game.press({code:'Act'}); run(.6)"],
    ['wallbehind', '-8.5,0,6.4,1.57'],
    ['pole', '-7.4,0,5.4,2.1'],
    ['pole2', '8.2,0,5.6,-2.4'],
    ['fence', '8.6,0,2.5,1.57'],
    ['steps', '6.95,0,5.5,0', 'go(1.1,{KeyW:1})'],
  ]) {
    await page.eval(`at(${a}); run(1.2); ${more}`);
    await shot('cam-' + n);
    log(JSON.stringify(await where()));
    await say(n);
  }
};
