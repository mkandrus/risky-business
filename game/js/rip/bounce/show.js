// One of his maps on the screen: his place.js without the battle. Cloth, signs, water and animals are his layer.js and life.js
import { THREE } from '../../render.js';
import { buildMap } from '../../map/build.js';
import { L as LIGHT, lampRoom } from '../../paint/light.js';
import { clearTracks } from '../../paint/snow.js';
const optional = (p) => import(p).catch((e) => (console.warn(p, e.message), {}));
export async function show(R, cf, { doc, C, over, his }, finish, on) {
  await document.fonts?.load('20px Risky').catch(() => 0);
  clearTracks();
  const base = new URL('.', new URL(cf.file, import.meta.url)).href,
    app = { cam: R.cam, screen: null };
  R.setSky(doc.light);
  const map = buildMap(doc),
    place = map.place,
    group = new THREE.Group();
  finish(place, map.outs, over, cf);
  group.name = cf.id;
  group.add(map.visual);
  on(0.7);
  let layer, life;
  if (C) {
    const [{ dress }, { Life }, { SIGNS }, own] = await Promise.all([
      import('../cities/kit/layer.js'),
      import('../cities/kit/life.js'),
      optional(base + 'signs.js'),
      optional(base + 'life.js'),
    ]);
    const extra = await over.before?.(R);
    layer = dress(map.outs, { signs: { ...SIGNS, ...over.signs }, falls: C.falls });
    life = new Life(map, app, {
      ...C,
      hide: C.hide && { ...C.hide, act: () => {} },
      life: (L) => (over.life ? over.life(L, own.life, extra) : own.life?.(L, extra)),
    });
  } else {
    const [{ dress }, { Life }] = await Promise.all([import(base + 'layer.js'), import(base + 'life.js')]);
    layer = dress(map.outs, cf.layer || {});
    life = new Life(map, app);
  }
  group.add(layer.group, life.group);
  R.scene.add(group);
  const I = C?.indoor;
  lampRoom(I || undefined);
  if (I) LIGHT.uRoomC.value.set(...I.fill);
  place.group = group;
  place.map = map;
  place.life = life;
  /** called once by World. What moves goes through its riders: they are asked every frame, and stand still when the game does */
  place.dress = (world) => {
    map.dress(world);
    let t = null;
    world.riders.push({
      pose(now) {
        const g = globalThis.game;
        if (g?.me?.a) app.screen = { me: g.me.a.pos };
        const dt = t === null ? 0 : Math.min(0.1, now - t);
        t = now;
        if (dt > 0) layer.tick(dt), life.update(dt, R.cam.position);
        return null;
      },
    });
    over.dress?.(world, place, THREE);
  };
  on(1);
  return place;
}
