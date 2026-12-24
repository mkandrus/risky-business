// A place as the tests see it: built by code from its map document if its entry in places.js says `map`, or a file made in Blender.
import fs from 'node:fs';
import { PLACES } from '../game/js/places.js';
import { filesOf } from '../game/js/local.js';
const read = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url)));
export async function readPlace(name, first = false) {
  const place = await walls(name, first),
    holds = new URL(`../game/${filesOf(name)}holds_${name}.json`, import.meta.url);
  if (fs.existsSync(holds)) place.holds = JSON.parse(fs.readFileSync(holds));
  return place;
}
async function walls(name, first) {
  const map = new URL(`../game/data/maps/${name}.json`, import.meta.url);
  if (first || !PLACES[name]?.map || !fs.existsSync(map)) return read(`../game/${filesOf(name)}${name}.json`);
  const { assemble } = await import('../game/js/map/core.js'),
    { movers } = await import('../game/js/map/life.js'),
    doc = read(`../game/data/maps/${name}.json`),
    { outs, place } = assemble(doc);
  // not listed when the place is copied: the drawn pieces, and what moves in it (gives back where it is at any time)
  Object.defineProperties(place, { outs: { value: outs }, doc: { value: doc }, life: { value: (phys, p = place) => movers(phys, p, doc) } });
  return place;
}
