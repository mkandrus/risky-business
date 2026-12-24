// How long each ball's shader takes to get ready and to draw, one at a time. ONLY=koi,whale to pick
import { boot } from './balls.mjs';
export default async ({ page, log }) => {
  await boot(page);
  const ids = process.env.ONLY ? process.env.ONLY.split(',') : await page.eval('K.BALLS.map((b) => b.id)');
  for (const id of ids)
    log(
      JSON.stringify(
        await page.eval(async (id) => {
          const { R, THREE, L, O } = window;
          for (const c of [...R.scene.children]) if (![R.sun, R.sun.target, R.cubeCam].includes(c)) R.scene.remove(c);
          R.setLens(12, 0);
          R.cam.position.set(0, 0, 20);
          R.cam.lookAt(0, 0, 0);
          const m = new L.BallMesh(R, O.makeBall(id)),
            gl = R.r.getContext(),
            px = new Uint8Array(4),
            go = () => {
              const t = performance.now();
              m.frame(1 / 60, R.cam, R.H);
              R.render(1 / 60, null);
              gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
              return performance.now() - t;
            };
          m.noGrow = true;
          m.scale.setScalar(1);
          const base = go();
          R.scene.add(m);
          const first = go();
          let n = 0;
          for (let i = 0; i < 10; i++) n += go();
          return [
            id,
            'ready ' + Math.round(first) + ' ms',
            'draw ' + (n / 10).toFixed(1) + ' ms at half the screen high',
            gl.isContextLost(),
          ];
        }, id),
      ),
    );
};
