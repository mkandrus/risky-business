// Everybody somebody made, wherever they made them. The server keeps them (characters.mjs); this browser keeps its own as well, for when there
// is no server or it didn't answer, and hands those over as soon as there is one.
//
//   remember(save, me, uid)    somebody is finished. save.me becomes them. The same uid is the same person, changed
//   handOver(save)             give the server what it doesn't have yet. Once when the game opens, and before every list
//   everybody(save, made)      -> Promise of [{ uid, me }], the newest first. made: ids from the room (net/room.js)
//   be(save, { uid, me })      this one is yours now, on this device
//
// save.me.uid says which one you are, save.kept is this browser's list: [{ uid, me, sent }]
import { clean } from './cast/mine.js';
import { made as entry } from './net/cast.js';
const KEEP = 20;
export const newId = () => [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join(''); // prettier-ignore
const list = (save) => (Array.isArray(save.kept) ? save.kept : (save.kept = []));
function keep(save, me, uid, sent) {
  save.kept = [{ uid, me: clean(me), sent }, ...list(save).filter((q) => q.uid !== uid)].slice(0, KEEP);
}
export function remember(save, me, uid = newId()) {
  save.me = { ...clean(me), uid };
  keep(save, me, uid, false);
  return handOver(save);
}
export function be(save, { uid, me }) {
  save.me = { ...clean(me), uid };
  keep(save, me, uid, true);
}
export async function handOver(save) {
  // somebody from before there was a list
  if (save.me && !save.me.uid && clean(save.me)?.name) {
    save.me.uid = newId();
    keep(save, save.me, save.me.uid, false);
  }
  for (const q of [...list(save)].reverse()) {
    if (q.sent || !q.me?.name) continue;
    const r = await fetch('/characters', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: q.uid, me: q.me }),
    }).catch(() => null);
    if (!r?.ok) return false;
    q.sent = true;
  }
  return true;
}
export async function everybody(save, made = []) {
  await handOver(save);
  const all = await fetch('/characters')
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => []),
    out = (Array.isArray(all) ? all : [])
      .map((q) => ({ uid: String(q?.id), me: clean(q?.me) }))
      .filter((q) => q.me?.name),
    has = (q) => out.some((o) => o.uid === q.uid || o.me.name === q.me.name);
  for (const q of list(save))
    if (q.me?.name && !out.some((o) => o.uid === q.uid)) out.push({ uid: q.uid, me: clean(q.me) });
  for (const id of made) {
    const me = entry(id) && clean(JSON.parse(id.slice(3)));
    if (me?.name && !has({ me })) out.push({ uid: newId(), me });
  }
  return out;
}
