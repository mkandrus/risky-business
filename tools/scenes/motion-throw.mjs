// The throw itself as the player sees it, tick by tick: does the ball leave beside the head, or cross the face?
// One sheet, a row for each person.  WHO=p07,p14  KIND=throw|sig|lob|back  EVERY=ticks between pictures  POWER=0.7  ZOOM=2.5
const setup = async () => {
  const { CAST } = await import('/js/cast/index.js');
  window.filmThrow = (id, kind, row, rows, every, power, zoom) => {
    const g = game,
      k = g.you,
      V = k.a.pos.constructor;
    k.be(CAST.find((c) => c.id === id));
    g.keys = {};
    k.a.pos.set(0, 0, -1);
    g.yaw = k.a.yaw = k.a.face = 0;
    g.pitch = 0;
    run(1.2);
    k.st = 'hand';
    k.sim = null;
    k.a.hold = 1;
    run(0.4);
    k.p.meter = 1;
    k.p.power = 0;
    k.p.sigOn = kind === 'sig' ? 1 : 0;
    g.lob = kind === 'lob';
    g.press({ code: 'Act' });
    run(2 / 60);
    if (kind === 'back') g.press({ code: 'KeyF' });
    let t = 0;
    while (!(k.p.wind && k.p.power >= power) && t++ < 150) run(1 / 60);
    const N = 10,
      w = 384,
      h = 216,
      c =
        document.querySelector('#film') ||
        document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'film' }));
    if (!row) {
      c.width = w * 5;
      c.height = h * 2 * rows;
      c.style.cssText =
        'position:fixed;left:0;top:0;z-index:999;background:#222;width:100vw;height:100vh;object-fit:contain;visibility:visible';
    }
    const x = c.getContext('2d'),
      cam = g.R.cam,
      px = (v) => ((v = v.clone().project(cam)), [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]),
      out = [];
    let head = null;
    k.a.root.traverse((o) => o.isBone && o.name === 'head' && (head = o));
    for (let i = 0; i < N; i++) {
      if (i === 1) g.unpress({ code: 'Act' });
      if (i) run(every / 60);
      g.frame(1 / 1000);
      cam.updateMatrixWorld();
      k.a.root.updateMatrixWorld(true);
      const S = (k.a.body?.size || 1) * (k.a.an.headK || 1),
        H = head.localToWorld(new V(0, 0.09, 0)),
        side = new V().setFromMatrixColumn(cam.matrixWorld, 0),
        hp = px(H),
        hr = Math.abs(
          px(
            side
              .clone()
              .multiplyScalar(0.12 * S)
              .add(H),
          )[0] - hp[0],
        ),
        bp = px(k.ball.position),
        br = Math.abs(px(side.clone().multiplyScalar(k.b.r).add(k.ball.position))[0] - bp[0]);
      out.push(Math.round(Math.hypot(bp[0] - hp[0], bp[1] - hp[1]) - hr - br)); // pixels of air between ball and head on the screen
      const X = (i % 5) * w,
        Y = (row * 2 + Math.floor(i / 5)) * h;
      // ZOOM: only that part of the picture, round the head
      const src = g.R.r.domElement,
        sw = src.width / zoom,
        sh = src.height / zoom;
      x.drawImage(
        src,
        Math.max(0, Math.min(src.width - sw, (hp[0] / innerWidth) * src.width - sw / 2)),
        Math.max(0, Math.min(src.height - sh, (hp[1] / innerHeight) * src.height - sh * 0.35)),
        sw,
        sh,
        X,
        Y,
        w - 2,
        h - 2,
      );
      x.fillStyle = '#fff';
      x.font = '15px sans-serif';
      x.fillText(`${id} ${i ? '+' + (i * every * 1000) / 60 / 1000 : 'held'}`.slice(0, 11), X + 8, Y + 18);
    }
    run(1.6);
    return { id, air: out };
  };
};
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(setup);
  const who = (process.env.WHO || 'p07,p14').split(',');
  for (const kind of (process.env.KIND || 'throw').split(',')) {
    for (let i = 0; i < who.length; i++) {
      const q = await page.eval(
        `filmThrow('${who[i]}', '${kind}', ${i}, ${who.length}, ${+(process.env.EVERY || 2)}, ${+(process.env.POWER || 0.7)}, ${+(process.env.ZOOM || 1)})`,
      );
      log(`${kind} ${q.id}: air between ball and head on the screen, pixels: ${q.air.join(' ')}`);
    }
    await shot('throw-' + kind);
  }
  log('errors: ' + JSON.stringify(page.errors));
};
