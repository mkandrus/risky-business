// Places that bring everything along in a folder of their own. game/snowhouse/ and game/wedding/ are two, and part of the game for everybody.
// game/local/ (in .gitignore) is for places that should stay on this computer; one with the same id goes before the public one.
// index.js in such a folder exports a list, each { id, ...an entry like those in places.js } plus, all optional:
//   dress(world, THREE, { Tracks, growTwigs, glitter })  signs, tracks and other things drawn by the game    locals, animals  who lives there    said  how a lost ball comes back
//   arrive  what Juno says when you get there    loading  the line under the loading bar    maxClimb  how high anybody may climb, in metres
// Its files (<id>.json, lm_<id>.jpg, sky_<id>.jpg) stand next to index.js. Without the folder nothing happens. How such a place is made: docs/levels/from-photos.md
const url = new URL('../local/index.js', import.meta.url);
const there = async () => {
  if (globalThis.process?.versions?.node) return (await import(/* @vite-ignore */ 'node:fs')).existsSync(url);
  /* somebody with an invite link (?key=...) may see them too: serve.mjs checks the key */
  try {
    if (new URLSearchParams(location.search).has('key')) sessionStorage.setItem('rb-invited', '1');
    if (sessionStorage.getItem('rb-invited')) return true;
  } catch {}
  /* otherwise only ask a server on this very computer: it answers with an empty list if there is nothing */
  return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(globalThis.location?.hostname || '');
};
export const LOCAL = {};
const DIR = {};
const add = async (dir) => {
  try {
    for (const p of (await import(new URL(`../${dir}index.js`, import.meta.url).href)).default || []) {
      LOCAL[p.id] = p;
      DIR[p.id] = dir;
    }
  } catch (e) {
    console.warn(`Places in ${dir}`, e.message);
  }
};
await add('snowhouse/');
await add('wedding/'); // the same house in late summer
await add('js/rip/'); // the maps of Lil Rippers
if (await there()) await add('local/');
/** the folder a place's files are in */
export const filesOf = (id) => DIR[id] || 'data/';
