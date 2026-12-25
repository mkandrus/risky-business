// Small and tall people winding up, as the player sees it: the camera follows their size and leaves room for the power gauge.
// WHO=p14,p07,p02,p09. Prints that room for each picture, in pixels. What the gauge covers is tested in throwfx-gauge.mjs
import { setup } from './mover-lib.mjs';
import { WAYS } from '../../game/js/anim/poses.js';
const outside = `window.roomOutside = (g, k, f, bx, r) => {
  const xs = [bx - r, bx + r], v = k.a.root.position.clone();
  k.a.root.updateMatrixWorld(true);
  k.a.root.traverse((o) => { if (o.isBone) { const q = f.spot(o.getWorldPosition(v)); xs.push(q.x * f.W); } });
  const body = f.spot({ x: k.p.x, y: k.p.y + k.p.tall * 0.6, z: k.p.z }).x * f.W, left = body < f.W / 2, pad = 14 * f.s;
  return (left ? 'left ' : 'right ') + Math.round((left ? Math.min(...xs) - pad : f.W - Math.max(...xs) - pad) * 720 / f.H);
}`;
const become = async (id, moves) => {
  const { default: who } = await import(`/js/cast/${id}.js`),
    { Actor } = await import('/js/anim/actor.js'),
    { setPlayer } = await import('/js/sim/signature.js'),
    g = game,
    k = g.you,
    was = k.a,
    a = new Actor({ look: who.look, id, moves, hand: who.hand });
  a.phys = g.phys;
  a.pos.copy(was.pos);
  a.yaw = a.face = was.yaw;
  g.R.scene.remove(was.root);
  g.R.scene.add(a.root);
  k.a = a;
  setPlayer(g.sim, k.slot, { ...who, height: who.look.body.height });
  window.up = (x, z, yaw, pitch, side) => {
    k.a.hold = 1;
    g.save.shoulder = side;
    at(x, 0, z, yaw);
    g.pitch = pitch;
    g.press({ code: 'Act' });
    // a picture now and then: the lens is only set when one is drawn
    for (let i = 0; i < 30; i++) run(0.05);
    const f = g.tfx,
      b = f.spot(k.ball.position).clone(),
      r = (k.ball.scale.x / (k.ball.position.distanceTo(g.R.cam.position) * f.px)) * f.s,
      bx = b.x * f.W,
      by = f.H - b.y * f.H;
    return {
      'ball down the picture': +(1 - by / f.H).toFixed(2), // 1 is the bottom edge
      // from the top of the head to the feet. The card with the ball begins at 0.86
      'body down the picture': [k.p.tall, 0]
        .map((h) => +f.spot({ x: k.p.x, y: k.p.y + h, z: k.p.z }).y.toFixed(2))
        .join(' to '),
      'ball over the feet': +(k.ball.position.y - k.p.y).toFixed(2),
      cam: +g.rig.own.y.toFixed(2),
      len: +g.rig.len.x.toFixed(2),
      // room for the gauge: from the outer edge of body, arm and ball to the edge of the picture, on the side away from the aim.
      // Measured over the height the gauge takes up, at 720 high
      'room outside': roomOutside(g, k, f, bx, r),
      'ball to aim': Math.round(Math.hypot(bx - f.W / 2, by - f.H / 2) - r),
    };
  };
  window.down = () => {
    g.press({ code: 'KeyX' });
    g.keys = {};
    g.charge = -1;
    run(0.4);
  };
  return `${id} ${who.look.body.height} m`;
};
export default async (o) => {
  const { page, shot, log } = o;
  await setup(o);
  await page.eval(outside);
  for (const id of (process.env.WHO || 'p14,p07,p02,p09').split(',')) {
    log(await page.eval(become, id, WAYS[id]));
    for (const [n, a] of [
      ['', "0,-1,0,.05,'right'"],
      ['-left', "0,-1,2.4,-.12,'left'"],
      ['-wall', "8.2,5.6,-2.4,.2,'right'"],
    ]) {
      log(`${id}${n} ` + JSON.stringify(await page.eval(`up(${a})`)));
      if (!process.env.NUMBERS) await shot(`size-${id}${n}`);
      await page.eval('down()');
    }
  }
  log('errors: ' + JSON.stringify(page.errors));
};
