// One picture of each trick, a moment after it happens. ONLY=slam,hop for some of them. TURN=2 looks from further back.
import { setup } from './throwfx-lib.mjs';
const AT = +(process.env.LATE || 0.1);
export default async ({ page, shot, log }) => {
  await setup(page);
  const only = process.env.ONLY?.split(',');
  await page.eval(`(async () => { const { ABILITIES } = await import('/js/sim/abilities.js'); const k = game.you, G = game;
    window.kinds = ABILITIES.map((a) => a.id);
    window.waitFor = (w, max) => { let n = 0, got = 0; const b = G.tfx.begin; G.tfx.begin = function (e, s) { if (e.type === 'ability' && e.what === w) got = 1; return b.call(this, e, s); };
      window.still = false; while (n++ < max * 60 && !got) { window.each?.(); G.frame(1 / 60); } window.still = true; G.tfx.begin = b; return got; };
    window.trick = (id, press, from, aim, pw) => { stand(...from); call(null); aimAt(...aim); k.b.kind = kinds.indexOf(id); k.b.lvl = 1; k.b.charge = k.b.a0 = k.b.a1 = k.b.a2 = k.b.a3 = 0;
      wind(pw, aim); letgo(); let t = 0; window.each = () => { t += 1 / 60; if (press !== null && k.st === 'fly' && k.b.tt > press) k.b.held || (G.keys = { KeyF: true }); }; }; })()`);
  // id, moment, when to press, where from, at what, how hard
  for (const [id, what, press, from, aim, pw, more = 0] of [
    ['boomerang', 'turn', null, [0, 2], [-1.6, 2.6, -9], 0.7],
    ['sticky', 'grab', null, [0, 2], [-1.6, 2.6, -9], 0.7, 0.2],
    ['sticky', 'release', null, [0, 2], [-1.6, 2.6, -9], 0.7],
    ['feather', 'float', 0.5, [0, 2], [-1.6, 4, -9], 0.7, 0.25],
    ['comet', 'boost', null, [0, 2], [-1.6, 2.6, -9], 0.7],
    ['slam', 'hang', 0.3, [0, 2], [-1.6, 4, -9], 0.7],
    ['slam', 'slam', 0.3, [0, 2], [-1.6, 4, -9], 0.7],
    ['slam', 'impact', 0.3, [0, 2], [-1.6, 4, -9], 0.7],
    ['hop', 'hop', 0.6, [0, 2], [-1.6, 3, -9], 0.7],
    ['magnet', 'pull', null, [0, -4], [-1.6, 2.4, -9], 0.7],
    ['mirror', 'mirror', null, [0, 2], [-1.6, 2.6, -9], 0.7],
    ['mirror', 'crack', null, [0, 2], [-1.6, 5, -9], 0.75],
  ]) {
    if (only && !only.includes(id)) continue;
    const ok = await page.eval(
      `trick('${id}', ${press}, ${JSON.stringify(from)}, ${JSON.stringify(aim)}, ${pw}); window.ok1 = waitFor('${what}', 6); go(${AT + more}); game.keys = {}; window.each = null; window.ok1`,
    );
    log(`${id} ${what} ${ok ? 'happened' : 'NEVER HAPPENED'}`);
    await shot(`${id}-${what}`);
  }
};
