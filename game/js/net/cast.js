// Who can be played, and what that means in the simulation. Only a character's id travels between computers. The numbers behind it come
// from each computer's own files, and print() is part of the fingerprint everybody compares when joining (digest.js).
//
// Whoever starts the game hands over the list once:   use(CAST)
//   [{ id, stats: { arm, aim, hands, speed, jump, spin }, sig, look: { body: { height } }, ... }]
import { setPlayer, SIGS } from '../sim/signature.js';
import { clean, person } from '../cast/mine.js';
const STATS = ['arm', 'aim', 'hands', 'speed', 'jump', 'spin'];
let list = [];
export function use(l) {
  list = [...l];
}
export const all = () => list;
/** the person somebody made for themselves on this computer: an entry like the others, with the id 'me'. Travels with carry() */
let own = null;
export const setOwn = (c) => (own = c);
// Somebody made in the game travels inside the id: 'me:' and what they are made of (cast/mine.js). So whoever has the id has the person too,
// two of them never get mixed up, and their numbers are in every command and every state that names them.
const MADE = 'me:',
  people = new Map();
/** the id for somebody made in the game, or ''. me: as cast/mine.js keeps them */
export function carry(me) {
  let q = clean(me);
  if (!q) return '';
  q = clean({ ...q, name: q.name.replace(/[^\p{L}\p{N}\p{P}\p{S} ]/gu, '') }); // twice, so that cleaning it again changes nothing
  return MADE + JSON.stringify(q);
}
/** the entry for such an id, also from a stranger, or null */
export function made(id) {
  if (typeof id !== 'string' || !id.startsWith(MADE) || id.length > 1500) return null;
  if (people.has(id)) return people.get(id);
  let c = null;
  try {
    const own = carry(JSON.parse(id.slice(MADE.length)));
    if (own) c = { ...person(JSON.parse(own.slice(MADE.length))), id: own };
  } catch {}
  if (people.size > 100) people.clear();
  people.set(id, c);
  return c;
}
/** an id nobody knows gives the first character, on every computer alike */
export const find = (id) => (id === 'me' && own) || made(id) || list.find((c) => c.id === id) || list[0] || null;
/** an id that somebody sent: only what we know, or nothing */
export const known = (id) => made(id)?.id ?? (typeof id === 'string' && list.some((c) => c.id === id) ? id : '');
/** metres, from the same number the body is drawn with. It decides where the ball leaves the hand */
export const heightOf = (c) => c.look?.body?.height ?? 1.74;
/** this person now plays this character: their stats and their move, and an empty meter */
export function become(sim, slot, id) {
  const c = find(id);
  if (c) setPlayer(sim, slot, { stats: c.stats, sig: c.sig, height: heightOf(c) });
}
/** everything about them that decides what happens */
export const print = () =>
  SIGS.map((s) => s.id).join() +
  '|' +
  list.map((c) => [c.id, ...STATS.map((s) => c.stats?.[s]), c.sig, heightOf(c)].join(':')).join('|');
