// The square of the full-size Valparaíso, from four spots.  LOOKS=first,now for theirs and ours; ONLY=north,sea for some
//   node tools/look.mjs tools/scenes/big-square.mjs --out previews/map/big --size 1920x1080
export const VIEWS = [
  ['mural', [2.4, 1.4, 4.9], [-1.4, 2.5, -7], 69],
  ['ochre', [-2.6, 1.4, 2.4], [9, 2.3, 0.2], 69],
  ['sea', [-3.0, 1.4, 5.2], [3.4, 0.5, 14], 69],
  ['street', [-10.2, 1.4, 4.6], [-12.9, 2.5, -16], 69],
  ['west', [-3.2, 2.2, 0.8], [-17.6, 3.6, 1.6], 66],
  ['south', [-12.4, 1.6, -9], [-11.6, 2.4, 20], 62],
  ['stairs', [3.6, 1.7, -3.2], [3.8, 5.2, -16], 62],
  ['above', [0.4, 11, 13], [0.2, 0, -4], 66],
  ['down', [-5, 3.4, 5.2], [1, -6, 26], 70],
  ['harbour', [-3.6, 1.4, 6.2], [-1.6, -0.6, 14], 69],
  ['fence', [4.6, 1.4, 2.4], [9.2, 1.5, 2.2], 69],
  ['quay', [6, -7.6, 40], [-1, -2, 10], 66],
  ['high', [10, 34, 66], [0, 0, 0], 50],
  ['east', [-4, 12, 4], [20, 0, -2], 62],
];
export default async ({ page, shot, log }) => {
  const only = process.env.ONLY?.split(',');
  for (const look of (process.env.LOOKS || 'now').split(',')) {
    await page.play();
    log(await page.eval(`(async () => { ${look === 'first' ? `(game.save.looks ||= {}).valparaiso = 'first'; await game.travel('valparaiso'); await loaded(40000);` : ''} run(.4); const G = game; game.persist = () => {};
      game.frame = () => {}; window.still = (e, t, f) => { const R = G.R; for (const k of G.kids) k.a.root.visible = k.ball.visible = false; R.cam.position.set(...e); R.cam.up.set(0, 1, 0); R.cam.lookAt(...t); R.setLens(f, 0); R.sun.target.position.set(0, 0, 0);
        R.render(0.016, null);
        const P = R.r, was = P.renderBufferDirect, c = { eye: 0, sun: 0, draws: 0 }; // what the eye sees, as map-cost.mjs counts it, and what the shadows take
        P.renderBufferDirect = function (cam, sc, g, m, o, gr) { const n = Math.min(g.drawRange.count, gr ? gr.count : g.index ? g.index.count : g.attributes.position.count) / 3 * (g.instanceCount && g.instanceCount !== Infinity ? g.instanceCount : o.count || 1); cam.isPerspectiveCamera ? (c.eye += n, c.draws++) : (c.sun += n); return was.apply(this, arguments) };
        R.render(0.016, null); P.renderBufferDirect = was; const a = performance.now(); for (let n = 0; n < 20; n++) R.render(0.016, null); P.getContext().finish(); return { eye: Math.round(c.eye), sun: Math.round(c.sun), draws: c.draws, ms: +((performance.now() - a) / 20).toFixed(1) } };
      document.querySelectorAll('body > *:not(canvas):not(script)').forEach((e) => (e.style.visibility = 'hidden')); return look = '${look} ' + (G.place?.map ? 'ours' : 'theirs') })()`));
    for (const [n, e, t, f] of VIEWS) {
      if (only && !only.includes(n)) continue;
      log(n + ' ' + JSON.stringify(await page.eval(`still(${JSON.stringify(e)}, ${JSON.stringify(t)}, ${f})`)));
      await shot(n + (look === 'first' ? '-theirs' : ''));
    }
  }
};
