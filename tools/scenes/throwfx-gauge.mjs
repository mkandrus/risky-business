// The gauge is a ring round the dot you aim with. Is it exactly in the middle, is its inside really empty, and do head and ball stay
// clear of it? Tall and small people, both shoulders, the aim swept up and down.   WHO=p02,p09,p07,p11   PICS=0 for only the numbers
import { setup } from './throwfx-lib.mjs';
import { WAYS } from '../../game/js/anim/poses.js';
export const install = () => {
  const G = game,
    fx = G.tfx,
    drawn = G.R.render;
  // the lens and nothing else, as render() sets it: hundreds of frames need no picture
  const lens = () => {
    const R = G.R,
      f = Math.max(R.lens.fish, 0.0101),
      m = Math.hypot(R.asp, 1),
      half = Math.tan((R.lens.fov * Math.PI) / 360),
      grow = 1 / ((Math.tan(f / m) / Math.tan(f)) * m);
    R.cam.fov = Math.min(135, (Math.atan(half * (R.lens.fish > 0.01 ? grow : 1)) * 360) / Math.PI);
    R.cam.updateProjectionMatrix();
    R.cam.updateMatrixWorld();
    R.u.uFish.value = R.lens.fish;
  };
  window.become = async (id, moves) => {
    const { default: who } = await import(`/js/cast/${id}.js`),
      { Actor } = await import('/js/anim/actor.js'),
      { setPlayer } = await import('/js/sim/signature.js'),
      k = G.you,
      was = k.a,
      a = new Actor({ look: who.look, id, moves, hand: who.hand });
    a.phys = G.phys;
    a.pos.copy(was.pos);
    a.yaw = a.face = was.yaw;
    G.R.scene.remove(was.root);
    G.R.scene.add(a.root);
    k.a = a;
    setPlayer(G.sim, k.slot, { ...who, height: who.look.body.height });
  };
  /** the gauge alone, on nothing: how far its paint is from the middle, and what is painted inside */
  window.alone = async () => {
    const { THREE } = await import('/js/render.js'),
      P = fx.post,
      r = G.R.r,
      [W, H] = [innerWidth, innerHeight],
      t = new THREE.WebGLRenderTarget(W, H),
      px = new Uint8Array(W * H * 4),
      seen = P.top.children.map((o) => o.visible);
    P.top.children.forEach((o) => (o.visible = o === fx.gauge.mesh));
    r.setRenderTarget(t);
    r.setClearColor(0, 0);
    r.clear();
    r.render(P.top, P.cam);
    r.readRenderTargetPixels(t, 0, 0, W, H, px);
    r.setRenderTarget(null);
    P.top.children.forEach((o, i) => (o.visible = seen[i]));
    t.dispose();
    const u = Math.min(W, H) / 720,
      R = fx.gauge.r * u,
      clear = R - 8 * u; // the band, its edge, and the broader mint block
    let [x0, x1, y1, inside, n, near] = [1e9, -1, -1, 0, 0, 1e9];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (px[(y * W + x) * 4 + 3] > 2) {
          const d = Math.hypot(x + 0.5 - W / 2, y + 0.5 - H / 2);
          n++;
          near = Math.min(near, d);
          if (d < clear) inside++;
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x + 1);
          y1 = Math.max(y1, y + 1);
        }
    // sideways it reaches as far left as right; upwards as far as sideways (the gap is below)
    return {
      painted: n,
      'off the middle': [(x0 + x1) / 2 - W / 2, y1 - H / 2 - (x1 - x0) / 2],
      'painted inside': inside,
      'empty to': +near.toFixed(1),
      radius: +R.toFixed(1),
    };
  };
  /** the least room between the ring and head or ball, in pixels of a 720 picture, over a sweep of the aim */
  window.room = (side, at) => {
    const k = G.you,
      o = { head: 1e9, ball: 1e9 };
    G.R.render = lens;
    G.save.shoulder = side;
    stand(...at);
    G.yaw = Math.PI;
    G.pitch = 0;
    G.rig?.snap();
    go(0.3);
    G.press({ code: 'Act' });
    let head = null;
    k.a.root.traverse((b) => {
      if (b.isBone && /^head$/i.test(b.name)) head = b;
    });
    const v = head.position.clone(),
      gap = (r) => {
        const d = v.distanceTo(G.R.cam.position),
          u = fx.spot(v, v);
        return u.z < 0
          ? 1e9
          : Math.hypot((u.x - 0.5) * fx.W, (u.y - 0.5) * fx.H) / fx.s - r / (d * fx.px) - fx.gauge.r - 6;
      };
    let i = 0;
    go(4, () => {
      G.pitch = 0.2 - 0.5 * Math.cos(i++ / 26);
      G.yaw = Math.PI + 0.5 * Math.sin(i / 40);
      lens();
      if (i < 12) return;
      k.a.root.updateMatrixWorld(true);
      head.getWorldPosition(v);
      v.y += 0.09 * (k.p.tall / 1.74);
      const h = gap(0.13 * Math.sqrt(k.p.tall / 1.74));
      if (h < o.head) (o.head = h), (o.at = +G.pitch.toFixed(2));
      v.copy(k.ball.position);
      o.ball = Math.min(o.ball, gap(k.ball.scale.x));
    });
    G.cancel();
    G.unpress({ code: 'Act' });
    G.R.render = drawn;
    go(0.2);
    return { head: Math.round(o.head), 'aim up': o.at, ball: Math.round(o.ball) };
  };
};
export default async ({ page, shot, log }) => {
  await setup(page);
  await page.eval(`(${install})()`);
  await page.eval(`game.juno.a.pos.set(-4, 0, -2.5); game.teo.a.pos.set(4.5, 0, -2.5)`);
  // the moment of tools/scenes/ui-quiet.mjs: winding up at the mural
  const moment = `stand(0, 1), game.yaw = Math.PI - .2, game.pitch = .03, go(1), wind(.45, [-1.5, 2.2, -8], { hold: .2 })`,
    off = `game.cancel(), game.unpress({ code: 'Act' }), go(.3)`,
    pic = async (n) => {
      await page.eval(moment);
      log(n, JSON.stringify(await page.eval('alone()')));
      await page.eval('game.R.render(0, game.focusBall)');
      if (process.env.PICS !== '0') await shot(n);
      await page.eval(off);
    };
  await pic('ring-you');
  for (const id of (process.env.WHO || 'p14,p02,p09,p07,p11').split(',')) {
    await page.eval((a) => become(...a), [id, WAYS[id]]);
    await pic(`ring-${id}`);
    const o = {};
    for (const side of ['right', 'left']) o[side] = await page.eval((s) => room(s, [0, 1]), side);
    log(`${id} room to the ring`, JSON.stringify(o));
  }
};
