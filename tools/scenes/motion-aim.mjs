// The full wind-up of all fourteen as the player sees it: is the ball in the picture, is anything over the target?
// One sheet per kind. WHO=p01,p09  KIND=throw,sig,lob,back  AT=x,z  LEFT=1: tell the camera about a left arm, as long as camera.js does not
// Everybody is played the way the game does it (Kid.be), so a move that does not start by itself shows here too
const setup = async () => {
  const { CAST } = await import('/js/cast/index.js'),
    { SIGS } = await import('/js/sim/signature.js'),
    { Gauge } = await import('/js/throwfx/gauge.js'),
    V = game.you.a.pos.constructor,
    upd = Gauge.prototype.update;
  let G = null;
  Gauge.prototype.update = function (...a) {
    G = this;
    return upd.apply(this, a);
  };
  window.windUp = (id, kind, i, n, at, left) => {
    const g = game,
      k = g.you;
    k.be(CAST.find((c) => c.id === id));
    if (left && g.rigIn) g.rigIn.arm = k.a.an.fit.left ? -1 : 1;
    g.keys = {};
    k.a.pos.set(at[0], 0, at[1]);
    g.yaw = k.a.yaw = k.a.face = 0;
    g.pitch = 0;
    run(1.2);
    k.st = 'hand';
    k.sim = null;
    k.a.hold = 1;
    run(0.4);
    k.p.meter = 1;
    k.p.power = 0; // the last throw's number stays until the next one starts
    k.p.sigOn = kind === 'sig' ? 1 : 0;
    g.lob = kind === 'lob';
    g.press({ code: 'Act' });
    run(2 / 60);
    if (kind === 'back') g.press({ code: 'KeyF' });
    let t = 0;
    while (!(k.p.wind && k.p.power >= 0.985) && t++ < 150) run(1 / 60);
    const wound = !!k.p.wind;
    const cam = g.R.cam,
      W = innerWidth,
      H = innerHeight,
      px = (v) => ((v = v.clone().project(cam)), [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]);
    cam.updateMatrixWorld();
    const power = k.p.power,
      shown = !!k.a.an.sig,
      ball = px(k.ball.position),
      edge = new V().setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(k.b.r).add(k.ball.position),
      r = Math.abs(px(edge)[0] - ball[0]),
      body = px(new V(k.p.x, k.p.y + 1.2, k.p.z)),
      gauge = G && [Math.round(G.x), Math.round(G.y)];
    // the bone nearest to the middle, as a line on the screen: whatever lies there hides the target
    let near = [1e9, ''];
    k.a.root.updateMatrixWorld(true);
    k.a.root.traverse((o) => {
      if (!o.isBone || !o.parent?.isBone) return;
      const a = px(o.getWorldPosition(new V())),
        b = px(o.parent.getWorldPosition(new V())),
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        u = Math.max(0, Math.min(1, ((W / 2 - a[0]) * dx + (H / 2 - a[1]) * dy) / (dx * dx + dy * dy || 1))),
        d = Math.hypot(a[0] + dx * u - W / 2, a[1] + dy * u - H / 2);
      if (d < near[0]) near = [d, o.name];
    });
    // into the sheet
    const cols = Math.min(4, n),
      w = 480,
      h = 270,
      c =
        document.querySelector('#film') ||
        document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'film' }));
    if (!i) {
      c.width = w * cols;
      c.height = h * Math.ceil(n / cols);
      c.style.cssText =
        'position:fixed;left:0;top:0;z-index:999;background:#222;width:100vw;height:100vh;object-fit:contain;visibility:visible';
    }
    g.frame(1 / 1000);
    const x = c.getContext('2d'),
      X = (i % cols) * w,
      Y = Math.floor(i / cols) * h;
    x.drawImage(g.R.r.domElement, X, Y, w - 2, h - 2);
    x.fillStyle = '#fff';
    x.font = '16px sans-serif';
    x.fillText(id, X + 8, Y + 20);
    g.unpress({ code: 'Act' });
    run(1.6);
    return {
      id,
      sig: kind === 'sig' ? SIGS[k.p.sig]?.id : '',
      shown,
      wound,
      why: wound
        ? ''
        : JSON.stringify([g.mode, k.st, !!k.pend, !!g.ui.open, !!g.dare, !!g.cine, !!g.pull, !!g.taken, !!g.match]),
      power: +power.toFixed(2),
      ball: ball.map(Math.round),
      r: Math.round(r),
      body: Math.round(body[0]),
      bone: [Math.round(near[0]), near[1]],
      gauge,
      W,
      H,
    };
  };
};
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(setup);
  const all = Array.from({ length: 14 }, (_, i) => 'p' + String(i + 1).padStart(2, '0')),
    who = process.env.WHO?.split(',') || all,
    at = (process.env.AT || '0,-1').split(',').map(Number);
  for (const kind of (process.env.KIND || 'throw,sig').split(',')) {
    for (let i = 0; i < who.length; i++) {
      const q = await page.eval(
          `windUp('${who[i]}', '${kind}', ${i}, ${who.length}, ${JSON.stringify(at)}, ${!!process.env.LEFT})`,
        ),
        out = q.ball[0] < q.r || q.ball[0] > q.W - q.r || q.ball[1] < q.r || q.ball[1] > q.H - q.r,
        over = Math.hypot(q.ball[0] - q.W / 2, q.ball[1] - q.H / 2) < q.r + 30;
      log(
        `${kind} ${q.id} ${q.sig}${kind === 'sig' && !q.shown ? ' NOT SHOWN' : ''} power ${q.power} ball ${q.ball} r ${q.r}` +
          `${q.wound ? '' : ' NOT WOUND UP ' + q.why} ${q.ball[0] < q.body ? 'LEFT' : 'right'} of body ${q.body}${out ? ' BALL OUT' : ''}${over ? ' BALL OVER TARGET' : ''}` +
          ` | nearest bone ${q.bone} | gauge ${q.gauge}`,
      );
    }
    await shot('aim-' + kind);
  }
  log('errors: ' + JSON.stringify(page.errors));
};
