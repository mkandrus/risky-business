// The street and the harbour of the full-size Valparaíso.  ONLY=stop,quay for some
export let VIEWS = [
  ['street', [-12, 1.25, 13], [-13.4, 2.0, 26], 69],
  ['hoop', [-13.4, 1.25, 13.4], [-17.6, 1.8, 17.6], 69],
  ['gull', [-11.4, 1.1, 12.2], [-9.3, 0.9, 11.6], 60],
  ['stop', [-10.4, 1.25, 20], [-16.5, 1.6, 27], 69],
  ['wash', [-11.6, 1.3, 27.5], [-9.4, 1.2, 30.4], 60],
  ['southend', [-12.6, 1.25, 22], [-12.4, 2.6, 40], 69],
  ['northend', [-12.6, 1.25, -5], [-12.6, 2.2, -18], 69],
  ['quay', [1.2, -8.8, 31.8], [14, -8.6, 33.4], 69],
  ['quaywest', [10, -8.8, 35], [-6, -8, 31], 69],
  ['jetty', [17, -8.8, 33], [22, -9.6, 41], 69],
  ['tub', [0.4, -8.8, 33.2], [-3.2, -9.4, 30.4], 69],
  ['boats', [-2, -8.8, 35.4], [-6, -11, 41], 69],
  ['port', [8, -8.8, 40.2], [0, -5, 20], 69],
  ['landing', [7.6, -3.6, 17], [3, -5.6, 30], 69],
  ['steps', [7.6, -8.7, 27.6], [7.4, -4, 8], 69],
];
/** the same camera for another list */
export const useViews = (v) => (VIEWS = v);
export default async ({ page, shot, log }) => {
  const only = process.env.ONLY?.split(',');
  await page.play();
  await page.eval(`(() => { run(.4); const G = game; G.persist = () => {}; G.frame = () => {}; for (const k of G.kids) k.a.root.visible = k.ball.visible = false;
    window.still = (e, t, f) => { const R = G.R, P = R.r, was = P.renderBufferDirect, c = { eye: 0, draws: 0 }; R.cam.position.set(...e); R.cam.up.set(0, 1, 0); R.cam.lookAt(...t); R.setLens(f, 0); R.sun.target.position.set(e[0], 0, e[2]); R.render(0.016, null);
      P.renderBufferDirect = function (cam, sc, g, m, o, gr) { if (cam.isPerspectiveCamera) (c.eye += Math.min(g.drawRange.count, gr ? gr.count : g.index ? g.index.count : g.attributes.position.count) / 3 * (g.instanceCount && g.instanceCount !== Infinity ? g.instanceCount : o.count || 1)), c.draws++; return was.apply(this, arguments) };
      R.render(0.016, null); P.renderBufferDirect = was; const a = performance.now(); for (let n = 0; n < 20; n++) R.render(0.016, null); P.getContext().finish(); return { eye: Math.round(c.eye), draws: c.draws, ms: +((performance.now() - a) / 20).toFixed(1) } };
    document.querySelectorAll('body > *:not(canvas):not(script)').forEach((e) => (e.style.visibility = 'hidden')); return 1 })()`);
  for (const [n, e, t, f] of VIEWS) if (!only || only.includes(n)) log(n + ' ' + JSON.stringify(await page.eval(`still(${JSON.stringify(e)}, ${JSON.stringify(t)}, ${f})`))), await shot(n);
};
