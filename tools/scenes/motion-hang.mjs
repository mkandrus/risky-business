// Both hands on the edge while hanging: from behind, from the side (a big head hides the hands from behind) and from above.
// Prints for each hand how far the wrist and the palm are from the edge, in cm. WHO=p09,p07,p14
import { setup } from './mover-lib.mjs';
export const become = async (id) => {
  const { default: who } = await import(`/js/cast/${id}.js`),
    { Actor } = await import('/js/anim/actor.js'),
    { WAYS } = await import('/js/anim/poses.js'),
    { setPlayer } = await import('/js/sim/signature.js'),
    k = game.you,
    was = k.a,
    a = new Actor({ look: who.look, id, moves: WAYS[id], hand: who.hand });
  a.phys = game.phys;
  a.pos.copy(was.pos);
  a.yaw = a.face = was.yaw;
  game.R.scene.remove(was.root);
  game.R.scene.add(a.root);
  k.a = a;
  setPlayer(game.sim, k.slot, { ...who, height: who.look.body.height });
};
const measure = () => {
  const an = game.me.a.an,
    e = an.ctx?.edge || game.me.a.ctx?.edge || game.me.a.edge,
    S = an.fit.size,
    cm = (v) => +(v * 100).toFixed(1),
    hands = an.rig.arms.map((g) => {
      const spot = (v) => {
        const w = an.toWorld([0, 0, 0], v),
          x = w[0] * S * an.fit.m - e.x,
          y = w[1] * S - e.y,
          z = w[2] * S - e.z;
        return { along: cm(-x * e.nz + z * e.nx), up: cm(y), out: cm(x * e.nx + z * e.nz) };
      };
      return {
        side: g.s > 0 ? 'right' : 'left',
        weight: +g.w.toFixed(2),
        wrist: spot(an.rig.wp[g.c]),
        palmGoal: spot(g.goal),
        missed: cm(g.err * S),
        inHead: cm(an.clear.worst(an.rig, g, [0, 0, 0, 1], an.skull, null, false) * S),
      };
    });
  return { mode: game.me.p.mode, stowed: game.me.a.stowed, ballSeen: game.you.ball?.root?.visible ?? null, hands };
};
const VIEWS = { behind: [0.35, 0.75, 2], side: [-1.9, 0.35, 0.25], above: [0, 1.5, 1.2] }; // to the right of the body, over the edge, behind the body
export default async (o) => {
  await setup(o);
  const { page, shot, log } = o;
  for (const who of (process.env.WHO || 'p09,p07,p14').split(',')) {
    await page.eval(become, who);
    await page.eval(`(()=>{ at(-14.9,0,3.9,-Math.PI/2); const p=game.me.p; let j=0;
      for (let t=0;t<120&&p.mode!==6;t++) { if (p.x<-16.35) j=1; game.keys={KeyW:1,jump:j}; run(1/60); }
      game.keys={}; run(.6); })()`);
    const m = await page.eval(measure);
    log(who + ' ' + JSON.stringify(m));
    if (m.mode !== 6) page.errors.push(who + ' does not hang');
    for (const [n, [r, up, back]] of Object.entries(VIEWS)) {
      await page.eval(`(async()=>{ const m=await import('/js/camera.js'), e={...game.me.a.edge}, s=Math.min(1.1, game.me.a.an.fit.size + 0.15);
        const from=[e.x+(e.nx*${back}+e.nz*${r})*s, e.y+${up}*s, e.z+(e.nz*${back}-e.nx*${r})*s];
        m.camera.request({ from:()=>from, look:()=>[e.x,e.y-.3*s,e.z], fov:46, fish:0, blend:.001, maxTime:.2, priority:9 }); run(.05); })()`);
      await shot(`hang-${who}-${n}`);
    }
    // hand over hand along it: the furthest a hand gets from its place, and into the head, cm
    const along =
      await page.eval(`(()=>{ const an=game.me.a.an, S=an.fit.size, o={missed:0,inHead:0,mode:0,went:game.me.p.z};
      for (const k of ['KeyA','KeyD']) for (let t=0;t<45;t++) { game.keys={[k]:1}; run(1/60); for (const g of an.rig.arms) {
        o.missed=Math.max(o.missed,g.err*S*100); o.inHead=Math.max(o.inHead,an.clear.worst(an.rig,g,[0,0,0,1],an.skull,null,false)*S*100); }
        if (t===44&&k==='KeyA') o.went=game.me.p.z-o.went; }
      game.keys={}; o.mode=game.me.p.mode; return o; })()`);
    log(who + ' along the edge ' + JSON.stringify(along));
    await page.eval('run(.4)');
  }
  log('errors: ' + JSON.stringify(page.errors));
};
