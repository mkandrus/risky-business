// The place you walk in: a small old shopping lane, a yard with the public bowl, your home at the end of it.
//
//   const place = await alley(R, app)      { name, group, sky, room, spots, surf, col, more, dyn, holds, doors, seats, stands, paths, touch, spawn, update }
//
// plan.js   where everything is (ids and numbers)      map.js   the list of pieces, for the kit in game/js/map
// houses.js fronts.js things.js small.js wood.js       our own pieces       look.js  colours and light
// signs.js  every word and picture on one sheet        layer.js cloth, lanterns, lamplight, steam, leaves        life.js  cat, birds, bell, top
import { THREE } from '../../render.js';
import { buildMap } from '../../map/build.js';
import { DOC } from './map.js';
import { SPAWN, BOWL_AT, ROOM, DOORS, SEATS, STANDS, PATHS, EDGE } from './plan.js';
import { SKY } from './look.js';
import { dress } from './layer.js';
import { Life } from './life.js';
const box = (o) => ({ min: new THREE.Vector3(...o.min), max: new THREE.Vector3(...o.max) });
export default async function loadAlley(R, app) {
  await document.fonts?.load('20px Risky').catch(() => 0);
  const map = buildMap(DOC),
    { place, visual } = map,
    room = box(ROOM),
    layer = dress(map.outs, { crown: [11.1, 5.6, -3.6] }),
    life = new Life(map, app);
  visual.name = 'alley';
  visual.add(layer.group, life.group);
  R.scene.add(visual);
  const bowl = { ...BOWL_AT, room };
  let last = -1,
    clock = 0;
  const update = (dt, eye) => {
    last = R.r?.info.render.frame ?? 0;
    clock = performance.now();
    layer.tick(dt);
    life.update(dt, eye || app?.cam?.position);
  };
  // in a battle, or in a menu over the place, nobody calls update: the wind blows all the same
  const lamp = layer.group.children.find((m) => m.name === 'cloth and signs');
  lamp.frustumCulled = false;
  lamp.onBeforeRender = (r, s, cam) => {
    const n = performance.now();
    if (n - clock > 60 && r.info.render.frame - last > 2) {
      layer.tick(Math.min(0.1, (n - Math.max(clock, own)) / 1000));
      life.update(Math.min(0.1, (n - Math.max(clock, own)) / 1000), cam.position);
      own = n;
    }
  };
  let own = 0;
  return {
    name: 'alley',
    group: visual,
    map,
    sky: SKY,
    room: box({ min: [-7.2, 0, -21.4], max: [12.9, 9, 20.6] }),
    spots: { main: bowl, yard: bowl },
    surf: place.surf,
    col: place.col,
    more: place.more,
    dyn: [],
    holds: map.outs.flatMap((o) => o.holds || []),
    edge: EDGE, // nobody gets past it: roam/sim.js
    doors: DOORS,
    seats: SEATS,
    stands: STANDS,
    paths: PATHS,
    touch: life.touch,
    spawn: SPAWN,
    update,
  };
}
