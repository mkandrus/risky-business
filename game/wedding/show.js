// The wedding on the screen. Only ever loaded by a page
import { THREE, loadPlace } from '../js/render.js';
import { buildMap } from '../js/map/build.js';
import { dress } from '../js/rip/cities/kit/layer.js';
import { SIGNS } from './kit/signs.js';
import { clothOf } from './kit/cloth-draw.js';
import { flowersOf } from './kit/flowers-draw.js';
export async function show(R, { doc, join, SKY, PARTS }, on) {
  await document.fonts?.load('20px Risky').catch(() => 0);
  const d = await loadPlace(R, 'wedding', '', (p) => on(p * 0.6)),
    built = d.group;
  R.setSky(SKY);
  const map = buildMap(doc),
    parts = Object.values(PARTS),
    place = join(d, doc, map.outs, map.place),
    group = new THREE.Group();
  // lawns and paving are wide flat shapes with few corners: a corner that lies in a dark spot would darken all of it. Their shade comes from the sky
  for (const m of map.visual.children) if (m.name.startsWith('near|ground')) m.geometry.attributes.ao.array.fill(1);
  on(0.8);
  group.name = 'wedding';
  const layer = dress(map.outs, { signs: Object.assign({ ...SIGNS }, ...parts.map((p) => p.signs || {})), falls: parts.flatMap((p) => p.falls || []) }), // prettier-ignore
    cloth = clothOf(map.outs),
    flowers = flowersOf(map.outs);
  R.scene.remove(built);
  group.add(built, map.visual, layer.group, cloth.group, flowers.group);
  // things that move
  const each = [],
    L = {
      group,
      map,
      place,
      me: () => globalThis.game?.me?.a?.pos || R.cam.position,
      /** a thing of its own that can move: drawn with the same clay, but not solid by itself */
      put(draw, at = [0, 0, 0], yaw = 0) {
        const g = map.model({ kind: 'c.piece', draw });
        g.position.set(...at);
        g.rotation.y = yaw;
        group.add(g);
        return g;
      },
      each: (f) => each.push(f),
      /** s: { a, v }: something that swings back to 0. Push it with s.v += 3 */
      swing(s, dt, stiff = 30, calm = 1.2) {
        s.v += (-s.a * stiff - s.v * calm) * dt;
        s.a += s.v * dt;
        return s.a;
      },
    };
  for (const p of parts) p.life?.(L);
  R.scene.add(group);
  place.group = group;
  place.map = map;
  /** called once by World. What moves goes through its riders: they are asked every picture, and stand still when the game does */
  place.dress = (world) => {
    map.dress(world);
    let t = null;
    world.riders.push({
      pose(now) {
        const dt = t === null ? 0 : Math.min(0.1, now - t);
        t = now;
        if (dt > 0) {
          layer.tick(dt);
          for (const f of each) f(dt, now);
        }
        return null;
      },
    });
  };
  on(1);
  return place;
}
