// From the pieces in clay.js to a place on the screen: what loadMap in map/build.js does for Valparaíso, for places that are written in code.
// A place says drawn: () => ({ sky, light, docs: [map documents] }) and make: () => what a ball touches (both in lines.js and hall.js).
// The first document is the place itself. The others come as groups of their own, place.parts, because they come and go.
import * as THREE from 'three';
import { buildMap } from '../map/build.js';
import { SKIES } from '../paint/sky.js';
import { clearTracks } from '../paint/snow.js';
import { PLACES } from '../places.js';
import './art.js';
/** corners are only a little darker in a small room, or the whole room is a corner */
const airy = (g, least) =>
  g.traverse((o) => {
    const a = o.geometry?.attributes.ao;
    if (a) for (let i = 0; i < a.count; i++) a.array[i] = least + (1 - least) * a.array[i];
  });
export async function loadBuilt(R, id, onProgress = () => {}) {
  const cf = PLACES[id],
    { sky, light, docs } = cf.drawn(),
    place = cf.make();
  onProgress(0.3);
  R.setSky({ ...(SKIES[sky] || SKIES.gold), ...light });
  clearTracks();
  const maps = docs.map((d) => buildMap({ id, light: { sun: [0, 45] }, surf: {}, ...d })),
    group = new THREE.Group();
  for (const m of maps) airy(m.visual, 0.55), group.add(m.visual);
  onProgress(0.8);
  R.scene.add(group);
  Object.assign(place, {
    group,
    parts: maps.map((m) => m.visual),
    /** one more piece as a group, for things that move: model({ kind, ... }) */
    model: (q) => {
      const g = maps[0].model(q);
      return g;
    },
    holds: null,
    dress(world) {
      for (const m of maps) m.dress(world);
      cf.dress?.(world, place, THREE);
    },
  });
  return place;
}
