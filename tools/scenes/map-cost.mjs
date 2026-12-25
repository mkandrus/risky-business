// What the map costs: triangles by mesh and by pass (eye, near sun, far sun, from above), standing at the four throwing places.
//   node tools/look.mjs tools/scenes/map-cost.mjs --out previews/map/cost --size 1280x720
import { VIEWS } from './map-stand.mjs';
export default async ({ page, log }) => {
  await page.play();
  log(await page.eval(`(() => { const R = game.R, P = R.r, was = P.renderBufferDirect, out = []; run(1.5);
    let T; P.renderBufferDirect = function (cam, sc, g, m, o, gr) { const n = Math.min(g.drawRange.count, gr ? gr.count : g.index ? g.index.count : g.attributes.position.count) / 3 * (g.instanceCount && g.instanceCount !== Infinity ? g.instanceCount : o.count || 1);
      let q = o; while (q && !q.name && q.parent) q = q.parent; const pass = cam.isPerspectiveCamera ? 0 : cam.right > 50 ? 2 : cam.far > 100 ? 1 : 3, k = (o.name || q?.name || o.type).replace(/[|]-?[0-9]+,-?[0-9]+$/, ''); const e = T[k] ||= [0, 0, 0, 0, 0]; e[pass] += n; e[4]++; return was.apply(this, arguments); };
    game.frame = () => {};
    for (const [name, e, t, f] of ${JSON.stringify(VIEWS.slice(0, 4))}) for (const kids of [0, 1]) { T = {}; for (const k of game.kids) k.a.root.visible = !!kids, k.ball.visible = !!kids;
      R.cam.position.set(...e); R.cam.up.set(0, 1, 0); R.cam.lookAt(...t); R.setLens(f, 0); R.sun.target.position.set(0, 0, 0); R.render(.016, null); R.render(.016, null); T = {}; const a = performance.now(); R.render(.016, null); R.render(.016, null);
      const s = [0, 0, 0, 0, 0]; for (const v of Object.values(T)) v.forEach((n, i) => s[i] += n / 2);
      out.push(name + (kids ? ' with people' : '') + ': ' + Math.round((s[0] + s[1] + s[2] + s[3]) / 1000) + 'k (eye ' + Math.round(s[0] / 1000) + ', sun ' + Math.round(s[1] / 1000) + ', far sun ' + Math.round(s[2] / 1000) + ', above ' + Math.round(s[3] / 1000) + '), ' + s[4] + ' draws');
      if (name.startsWith('a')) for (const [k, v] of Object.entries(T).sort((a, b) => b[1].slice(0, 4).reduce((x, y) => x + y) - a[1].slice(0, 4).reduce((x, y) => x + y)).slice(0, 14)) out.push('    ' + k.padEnd(18) + v.map((n, i) => Math.round(n / 2 / (i < 4 ? 1000 : 1))).join('  ')); }
    return out.join('\\n'); })()`));
};
