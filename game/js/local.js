// Places that exist only on this computer: game/local/ (in .gitignore), for a place that should not be on the internet.
// game/local/index.js exports a list, each { id, ...an entry like those in places.js } plus, all optional:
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
try {
  if (await there()) for (const p of (await import(url.href)).default || []) LOCAL[p.id] = p;
} catch (e) {
  console.warn('Local places:', e.message);
}
/** the folder a place's files are in */
export const filesOf = (id) => (LOCAL[id] ? 'local/' : 'data/');
