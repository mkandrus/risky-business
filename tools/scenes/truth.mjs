// Is what you are shown what you get? And does the same throw go the same way whatever the frame rate?
export default async ({ page, log }) => {
  await page.play();
  log(JSON.stringify(await page.eval(`(async () => {
    const T = await import('/js/sim/throw.js'), G = game, k = G.you, out = { rates: [], preview: [] };
    const reset = () => { k.st = 'hand'; k.a.hold = 1; k.call = G.call = null; k.a.pos.set(0, 0, 1); G.yaw = Math.PI - .1; G.pitch = .05; G.keys = {}; };
    const go = (fps) => {
      reset();
      for (let i = 0; i < fps * .5; i++) G.frame(1 / fps);
      const ev = [], lim = (f, n) => { for (let i = 0; f(); i++) { if (i > fps * 4) throw new Error("stuck: " + n + " " + JSON.stringify({ fps, st: k.st, pw: G.pw, hold: G.hold, mode: G.mode, open: G.ui.open, prev: k.p.prev, wind: k.p.wind, thr: k.p.thr, pulse: G.pulse, acc: G.session.acc })); G.frame(1 / fps); } };
      const off = G.session.on((e) => e.slot === 0 && (e.type === 'hit' || e.type === 'throw') && ev.push(e));
      G.press({ code: 'Act' });
      lim(() => G.pw < .5, "wind up");
      G.unpress({ code: 'Act' });
      lim(() => k.st !== "fly", "let go");
      const p = k.p, b = { ...k.b }, pw = p.power, aim = [p.aimx, p.aimy, p.aimz];
      // what a preview made from the same hand, aim and power says
      const g = T.launchFrom({ ...k.b }, T.handOf(p, p.look), { x: aim[0], y: aim[1], z: aim[2] }, pw, p.lob || p.back, k.b.t);
      const hits = [];
      for (let i = 0; i < 120; i++) T.stepBall(G.phys, g, 1 / 60, (e) => hits.push([e.s, e.x, e.y, e.z]));
      for (let i = 0; i < fps * 2 && k.st !== 'hand'; i++) G.frame(1 / fps);
      off();
      const real = ev.filter((e) => e.type === 'hit').map((e) => [e.e.s, e.e.x, e.e.y, e.e.z]);
      const err = real.slice(0, 4).map((h, i) => hits[i] ? +(100 * Math.hypot(h[1] - hits[i][1], h[2] - hits[i][2], h[3] - hits[i][3])).toFixed(2) : null);
      return { fps, pw: +pw.toFixed(3), hits: real.slice(0, 4).map((h) => h[0] + '@' + h.slice(1).map((v) => v.toFixed(2)).join()).join(' '), cm: err };
    };
    for (const f of [30, 60, 144]) out.rates.push(go(f));
    return out;
  })()`), null, 1));
};
