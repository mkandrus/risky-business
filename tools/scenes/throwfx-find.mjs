// Which called shots work from which spot, and what the ceremony makes of them. For picking scenes.
import { setup } from './throwfx-lib.mjs';
export default async ({ page, log }) => {
  await setup(page);
  log(
    await page.eval(
      `(() => { const S = Object.entries(game.phys.surf).filter(([k, v]) => v.call).map(([k]) => k); return S.join(' ') })()`,
    ),
  );
  // CALLS='mural,ground;blue,mural' AT='0, 1'
  const t0 = Date.now();
  for (const c of (process.env.CALLS || 'ledge,mural;blue,ground').split(';').map((q) => q.split(',')))
    if (Date.now() - t0 < 35e3)
      log(
        c +
          ' ' +
          JSON.stringify(
            await page.eval(`(() => { stand(${process.env.AT || '0, 1'}); call(${JSON.stringify(c)}); try { const v = fire(game.call); if (v === 'none') return 0; go(1 / 60); const o = game.tfx.show.t[0];
        return [v, o.tier, +o.len.toFixed(1), o.hits.join('>')] } catch (e) { return String(e) } })()`),
          ),
      );
};
