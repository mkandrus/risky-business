// The fixed views of Valparaíso, ground and rooftop, the same every round so that pictures can be compared.
//   node tools/look.mjs tools/scenes/map-tour.mjs --out previews/map/r01 [--only 1,4]
// Each view: name, eye, what it looks at, field of view.
export const VIEWS = [
  ['01-spawn', [2.4, 1.75, 4.6], [-1.6, 2.6, -7], 66],
  ['02-street-north', [-12.4, 1.6, 9], [-11.8, 3.2, -16], 62],
  ['03-street-south', [-12.4, 1.6, -9], [-11.6, 2.4, 20], 62],
  ['04-steps-to-sea', [7.6, 1.9, 5.6], [5.4, -4.6, 26], 66],
  ['05-mirador', [-3.4, 1.9, 5.4], [4.2, 0.6, 14], 66],
  ['06-painted-stairs', [3.6, 1.7, -3.2], [3.8, 5.2, -16], 62],
  ['07-landing-up', [7.4, -3.4, 18.2], [1.4, -0.2, 6], 74],
  ['08-quay-up', [6, -7.8, 38], [-2, 2, 0], 66],
  ['09-roof-of-mural', [-0.6, 10.4, -9.4], [3, -4, 24], 72],
  ['10-chapel-top', [3.8, 5.2, -14.6], [2.4, 1.4, 10], 66],
  ['11-funicular', [10.2, 3.2, 6.4], [15, 3.4, -16], 70],
  ['12-across', [-3.2, 2.2, 0.8], [-17.6, 3.4, 1.6], 64],
  ['13-sea-back', [16, -4, 60], [-2, 6, -20], 50],
  ['14-look-down', [0.4, 7.6, 3.4], [0.2, 0, -2.2], 70],
  ['15-rooftops', [-6, -0.9, 8], [1, -3.4, 22], 74],
  ['16-bridge', [-12.6, 5.1, -15.4], [-10.6, 1.6, 6], 70],
];
export default async ({ page, shot, log }) => {
  await page.play();
  const only = process.env.ONLY?.split(',').map(Number),
    list = VIEWS.filter((_, i) => !only || only.includes(i + 1)),
    per = +process.env.PER || 4;
  if (!only && !process.env.QUICK) {
    await page.eval('run(1.2)');
    await shot('00-play');
  }
  await page.eval(`(() => { const R = game.R; run(.3); const i = R.r.info;
    game.frame = () => {}; window.still = (e, t, f, kids) => { for (const k of game.kids) k.a.root.visible = !!kids, k.ball.visible = false;
      R.cam.position.set(...e); R.cam.up.set(0, 1, 0); R.cam.lookAt(...t); R.setLens(f, 0); R.sun.target.position.set(0, 0, 0);
      R.render(0.016, null); return { calls: i.render.calls, tris: i.render.triangles } };
    document.querySelectorAll('body > *:not(canvas):not(script)').forEach((e) => (e.style.visibility = 'hidden'));
    const S = document.createElement('canvas'); S.width = innerWidth; S.height = innerHeight; S.style.cssText = 'position:fixed;inset:0;z-index:99'; document.body.append(S);
    window.sheet = S; return 1; })()`);
  for (let i = 0, n = 1; i < list.length; i += per, n++) {
    const L = list.slice(i, i + per);
    for (const [k, [name, e, t, f]] of L.entries()) {
      const r = await page.eval(`(() => { const r = still(${JSON.stringify(e)}, ${JSON.stringify(t)}, ${f}, ${name === '01-spawn'}), c = Math.ceil(Math.sqrt(${per})), w = sheet.width / c, h = sheet.height / c,
        x = sheet.getContext('2d'); if (!${k}) sheet.width = sheet.width; x.drawImage(game.R.r.domElement, ${k} % c * w, Math.floor(${k} / c) * h, w - 2, h - 2); return r })()`);
      log(name + ' ' + JSON.stringify(r));
    }
    await new Promise((r) => setTimeout(r, 60));
    await shot((per === 1 ? '' : 'sheet-') + (per === 1 ? L[0][0] : n));
  }
};
