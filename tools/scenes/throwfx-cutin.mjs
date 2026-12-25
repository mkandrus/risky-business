// The cut-in on a wall and in the sky, and the impact frames, held still to look at.
import { setup } from './throwfx-lib.mjs';
export default async ({ page, shot, log }) => {
  await setup(page);
  const throwIt = (at, hits, yaw = 0) =>
    page.eval(`(() => { stand(${at}); call(${JSON.stringify(hits)}); go(.2); const v = fire(game.call); if (v === 'none') return v;
    game.yaw = Math.atan2(game.you.b.vx, game.you.b.vz) + ${yaw}; game.pitch = .12; game.R.render(1/60, game.focusBall); return v })()`);
  const E = `const k=game.you,o=game.tfx.show.t[0]`;
  // 1: the thrower's eyes on the wall
  log(await throwIt('0, 2', ['mural']));
  await page.eval(`(()=>{ ${E}; go(.03); game.tfx.cut.eyes(k,o.first,o.nrm,o.has,2,'x'); go(.09) })()`);
  await shot('c1-eyes-a');
  await page.eval(`go(.2)`);
  await shot('c1-eyes-b');
  await page.eval(`go(.4)`);
  await shot('c1-eyes-c');
  // in the sky
  await page.eval(`game.tfx.cut.stop()`);
  log(await throwIt('-6, 6', ['blue']));
  await page.eval(`(()=>{ ${E}; go(.03); game.tfx.cut.eyes(k,o.first,o.nrm,false,2,'x'); go(.25) })()`);
  await shot('c1-eyes-sky');
  await page.eval(`game.tfx.cut.stop()`);
  // 3: the world round the ball turns into a printed page
  log(await throwIt('0, 3', ['blue']));
  await page.eval(
    `(()=>{ ${E}; go(.3); game.tfx.post.last=-9; const s=game.tfx.spot(k.ball.position); game.tfx.post.impact(s.x,s.y,.3,.5); go(.02) })()`,
  );
  await shot('c3-page');
  await page.eval(
    `(()=>{ game.tfx.post.stop(); game.tfx.post.last=-9; game.tfx.post.impact(.5,.4,2.4,.5); go(.02) })()`,
  );
  await shot('c3-page-full');
  await page.eval(`(()=>{ go(.07) })()`);
  await shot('c3-page-back');
};
