// The inside of the snow house on the screen: home/home.js of Lil Rippers without the battle, and with snow outside its windows, or late summer (house-summer.js)
import { THREE } from '../../render.js';
import { SKIES } from '../../paint/sky.js';
import { L, lampRoom } from '../../paint/light.js';
import { clearTracks } from '../../paint/snow.js';
import { BOUNDS, SUN } from '../home/plan.js';
import { House } from '../home/draw.js';
import { garden } from '../home/garden.js';
import { Life } from '../home/life.js';
import { inLeaf } from './house-summer.js';
const LIGHT = { ...SKIES.gold, sun: SUN, haze: 0, depth: 0.62, hue: 0.52 },
  // the whole house is one lit room: what turns away from the sun keeps its colour. See home.js
  LAMP = { from: BOUNDS.min.map((v) => v - 1), to: BOUNDS.max.map((v) => v + 1), at: [30, -60, -90] },
  FILL = [0.9, 0.885, 0.86];
/** the same garden after a night of snow: grass, bushes and roofs are white, walls and stems stay as they are */
function white(o) {
  for (const g of Object.values(o.geo))
    for (let i = 0; i < g.c.length; i += 3) {
      const [r, a, b] = [g.c[i], g.c[i + 1], g.c[i + 2]],
        green = a > r * 1.02 && a > b * 1.08,
        k = green ? 0.86 : 0;
      if (k) (g.c[i] = r + (0.86 - r) * k), (g.c[i + 1] = a + (0.9 - a) * k), (g.c[i + 2] = b + (0.97 - b) * k);
    }
  return o;
}
let hook = null;
export async function showHouse(R, q, on, summer) {
  await document.fonts?.load('20px Risky').catch(() => 0);
  clearTracks();
  R.setSky(LIGHT);
  const place = q.build(),
    house = new House(R, q.R),
    app = { cam: R.cam },
    life = new Life(house, app),
    { group } = house;
  // nothing crackles where nothing burns
  if (summer) life.sounds.list = life.sounds.list.filter((s) => s.kind !== 'fire');
  on(0.6);
  house.build(group, 'garden', [summer ? inLeaf(garden(), BOUNDS) : white(garden())], false);
  for (const id in house.rooms) house.make(id); // all at once behind the loading screen: a throw goes round corners faster than a room is built
  R.scene.add(group);
  lampRoom(LAMP);
  L.uRoomC.value.set(...FILL);
  // only the rooms one can look into are drawn
  // from one season of the house straight into the other: the hook of the last one goes first, or it would take ours away
  if (hook && R.scene.onBeforeRender === hook.mine) R.scene.onBeforeRender = hook.before;
  const before = R.scene.onBeforeRender,
    mine = function (r, s, cam, ...o) {
      before?.call(this, r, s, cam, ...o);
      if (!group.parent) return void ((R.scene.onBeforeRender = before), lampRoom());
      if (cam === R.cam) house.look(cam);
    };
  R.scene.onBeforeRender = mine;
  hook = { mine, before };
  Object.assign(place, {
    group,
    house,
    life,
    dress(world) {
      let t = null;
      world.riders.push({
        pose(now) {
          const dt = t === null ? 0 : Math.min(0.1, now - t);
          t = now;
          if (dt > 0) life.update(dt, R.cam.position);
          return null;
        },
      });
    },
  });
  on(1);
  return place;
}
