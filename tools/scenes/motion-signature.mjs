// The signature throws in the real game, by the people they belong to (needs game/js/cast/, from swarm/wear). WHO=p02,p04,p07. USUAL=1: their everyday throw instead
// For each: a strip, above from the side, below from behind like the player's camera, and one picture by the game's own camera
import * as motion from './motion.mjs';
import { WAYS } from '../../game/js/anim/poses.js';
/** you become this person: their body, their size, their hand, their move, with a full meter and the throw readied */
const become = async (id, moves, usual) => {
  const { default: who } = await import(`/js/cast/${id}.js`),
    { Actor } = await import('/js/anim/actor.js'),
    { setPlayer } = await import('/js/sim/signature.js'),
    g = game,
    k = g.you,
    was = k.a,
    a = new Actor({ look: who.look, id, moves, hand: who.hand });
  a.phys = g.phys;
  a.pos.copy(was.pos);
  a.yaw = a.face = was.yaw;
  g.R.scene.remove(was.root);
  g.R.scene.add(a.root);
  k.a = a;
  setPlayer(g.sim, k.slot, { ...who, height: who.look.body.height });
  // a move the simulation does not have yet is only shown
  window.ready = () => !usual && (k.p.sig ? ((k.p.meter = 1), (k.p.sigOn = 1)) : a.an.ready(who.sig));
  return [id, who.sig, who.look.body.height, k.p.sig];
};
export default async (o) => {
  const { page, shot, log } = o;
  process.env.ONLY = 'none'; // only its set-up
  await motion.default({ ...o, shot: async () => {}, log: () => {} }).catch(() => {});
  for (const id of (process.env.WHO || 'p02,p04,p07').split(',')) {
    log(JSON.stringify(await page.eval(become, id, WAYS[id], !!process.env.USUAL)));
    const name = process.env.USUAL ? 'throw-' : 'sig-',
      small = id === 'p07' || id === 'p14';
    log(
      await page.eval(
        `sheet({ at: [0, -1], yaw: 0, hips: 1, n: 7, every: 0.13, w: 182, h: 340, dist: ${small ? 3 : 3.9}, cams: [-90, 196],
          before: () => { ready(); game.press({ code: 'Act' }); run(0.75) },
          each: (i, j) => { if (i === 1 && !j) game.unpress({ code: 'Act' }) } })`,
      ),
    );
    await shot(name + id);
    // and as the player sees it
    await page.eval(
      `(() => { document.querySelector('#film')?.remove(); game.you.a.pos.set(0, 0, -1); run(1.5); game.you.st = 'hand'; game.you.sim = null; game.you.a.hold = 1; run(0.5); ready(); game.press({ code: 'Act' }); run(0.75) })()`,
    );
    await shot(name + id + '-camera');
    await page.eval(`game.unpress({ code: 'Act' }); run(2)`);
  }
  log('errors: ' + JSON.stringify(page.errors));
};
