// Three saved games, in this browser. No screens in here (ui/menu.js), and nothing that needs a page: assets-src/saves.test.mjs.
//
//   const S = openSaves()       { slots: [save or null, x3], active: 0..2, save, unread: [bool x3], waiting }
//   S.write(slot, save)         false when the browser would not take it
//   S.use(slot)                 play this one from now on: gives its save, a new one if the slot is empty
//   S.erase(slot)
//   S.put(slot, save)           a save from somewhere else goes in here, whatever was in it. False: the browser would not take it
//   toFile(save) -> text        a copy to keep outside the browser. fromFile(text) -> the save in it, checked, or null. nameFor(save): for the file
//   best(save)                  the ball they love most, or null.    started(save)  is there anything in it?
//
// Where it lies:
//   risky-business-slots    { 'slot-1': save, 'slot-2': save or null, ... }     the same as in the other half's version, so their three slots just open
//   risky-business-active   'slot-1'
//   risky-business          the one save from before there were slots, ours or theirs. It moves into the first empty slot. It is never changed or
//                           taken away, and risky-business-moved says which one was moved, so that it does not come back after you erase it
// Nothing is thrown away because we do not understand it: a slot we cannot read is left as it is and cannot be written, and a ball or a
// word in a save that this version does not know stays in there.
export const SLOTS = ['slot-1', 'slot-2', 'slot-3'];
const KEY = 'risky-business-slots',
  ACTIVE = 'risky-business-active',
  OLD = 'risky-business',
  MOVED = 'risky-business-moved';
export const fresh = () => ({
  v: 1,
  coins: 1,
  balls: [],
  cur: null,
  dares: {},
  stats: { landed: 0, bails: 0, wins: 0 },
  tut: 0,
});
const thing = (o) => !!o && typeof o === 'object' && !Array.isArray(o),
  whole = (b) => thing(b) && b.name && b.kind && Array.isArray(b.col);
/** a save as the game wants it, or null. What we do not know is kept: whole fields as they are, odd balls in `odd` */
export function clean(raw) {
  if (!thing(raw) || raw.v !== 1) return null;
  const all = Array.isArray(raw.balls) ? raw.balls : [],
    odd = [...(Array.isArray(raw.odd) ? raw.odd : []), ...all.filter((b) => !whole(b))],
    s = { ...fresh(), ...raw };
  s.stats = { ...fresh().stats, ...(thing(raw.stats) && raw.stats) };
  s.dares = thing(raw.dares) ? raw.dares : {};
  s.coins = Number.isFinite(raw.coins) ? raw.coins : 1;
  s.balls = all
    .filter(whole)
    .map((b) => ({ bond: 0, landed: 0, dropped: 0, best: 0, scuffs: [], state: 'pocket', ...b }));
  delete s.odd;
  if (odd.length) s.odd = odd;
  return s;
}
const WHAT = 'risky-business-save',
  PICTURE = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/;
/** the most a file may weigh: more than any browser keeps for one game */
export const HEAVY = 12e6;
export const toFile = (save) => JSON.stringify({ what: WHAT, at: new Date().toISOString(), save });
export const nameFor = (save, at = new Date()) =>
  `risky-${(best(save)?.name || 'save').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 24)}-${at.toISOString().slice(0, 10)}.json`;
/** anybody can write such a file. Pictures have to be pictures, ids have to be ids, and no word in it can become part of the page */
export function fromFile(text) {
  if (typeof text !== 'string' || text.length > HEAVY) return null;
  let o;
  try {
    o = JSON.parse(text);
  } catch {
    return null;
  }
  if (!thing(o) || o.what !== WHAT) return null;
  const plain = (v, deep = 0) => {
    if (deep > 30) return null;
    if (typeof v === 'string') return v.replace(/[<>]/g, '');
    if (Array.isArray(v)) return v.map((q) => plain(q, deep + 1));
    if (!thing(v)) return v;
    const r = {};
    for (const k of Object.keys(v))
      if (!/^(__proto__|constructor|prototype)$/.test(k)) r[plain(k)] = plain(v[k], deep + 1);
    return r;
  };
  const s = clean(plain(o.save));
  if (!s) return null;
  delete s.free;
  s.balls = s.balls.filter((b) => typeof b.name === 'string');
  for (const [i, b] of s.balls.entries()) {
    b.id =
      String(b.id ?? '')
        .replace(/[^\w.:-]/g, '')
        .slice(0, 80) || `copy${i}`;
    if (b.thumb && !PICTURE.test(b.thumb)) delete b.thumb;
    if (b.story?.pic && !PICTURE.test(b.story.pic)) b.story.pic = null;
  }
  return started(s) ? s : null;
}
/** did anybody play this one? A save nobody touched counts as an empty slot */
export const started = (s) =>
  !!s &&
  !!(s.balls.length || s.odd || s.who || s.look || s.stats.landed || s.stats.wins || Object.keys(s.dares).length || s.coins > 1); // prettier-ignore
/** which lesson they are at. 1: throw and catch, 2: call a shot, 0: whoever landed a few without calling knows enough */
export const lesson = (s) => (!s.stats.landed ? 1 : s.stats.landed < 5 ? 2 : 0);
/** the ball they love most: one they still have, if there is one */
export const best = (s) => {
  const top = (l) => l.reduce((a, b) => (!a || (b.bond || 0) > (a.bond || 0) ? b : a), null);
  return s ? top(s.balls.filter((b) => b.state === 'pocket')) || top(s.balls) : null;
};
/** a short number for a long text, to know it again */
const mark = (t) => {
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return `${t.length}.${h.toString(36)}`;
};
export function openSaves(store = globalThis.localStorage) {
  const get = (k) => {
      try {
        return store.getItem(k);
      } catch {
        return null; // a browser that keeps nothing. The game still plays
      }
    },
    put = (k, v) => {
      try {
        store.setItem(k, v);
        return true;
      } catch {
        return false;
      }
    },
    parse = (t) => {
      try {
        return JSON.parse(t);
      } catch {
        return undefined;
      }
    };
  // another tab may be playing another slot: always read again before writing
  const read = () => {
    const t = get(KEY),
      o = t === null ? {} : parse(t);
    return thing(o) ? o : null; // null: there is something, and we cannot read it
  };
  let aside = -1; // the slot whose save still lies in the old place, because the browser is full
  const S = { slots: [], unread: [], active: 0, save: null, waiting: null };
  const look = () => {
    let o = read();
    if (!o) {
      // spoiled as a whole: put it aside under its own name before anything new is written
      const t = get(KEY);
      if (!put(`${KEY}-unread-${mark(t)}`, t))
        return (S.unread = SLOTS.map(() => true)), (S.slots = SLOTS.map(() => null));
      put(KEY, '{}');
      o = {};
    }
    S.slots = SLOTS.map((id) => clean(o[id]));
    S.unread = SLOTS.map((id, i) => o[id] !== undefined && o[id] !== null && !S.slots[i]);
  };
  const store1 = (i, save) => {
    const o = read();
    if (!o || S.unread[i]) return false;
    o[SLOTS[i]] = save;
    return put(KEY, JSON.stringify(o));
  };
  S.write = (i, save) => {
    save.updated = Date.now();
    // it could not move in: it goes on living where it was
    if (i === aside) return put(OLD, JSON.stringify(save));
    if (!store1(i, save)) return false;
    S.slots[i] = save;
    return true;
  };
  S.use = (i) => {
    put(ACTIVE, SLOTS[i]);
    S.active = i;
    return (S.save = S.slots[i] || fresh());
  };
  S.put = (i, save) => {
    if (i === aside || !store1(i, save)) return false;
    S.slots[i] = save;
    if (i === S.active) S.save = save;
    return true;
  };
  S.erase = (i) => {
    if (i === aside) return false; // the only copy there is
    if (!store1(i, null)) return false;
    S.slots[i] = null;
    // room at last for the one that waits
    if (S.waiting && store1(i, S.waiting)) {
      S.slots[i] = S.waiting;
      S.waiting = null;
      put(MOVED, mark(get(OLD)));
    }
    if (i === S.active) S.save = S.slots[i] || fresh();
    return true;
  };
  look();
  // the one save from before slots
  const t = get(OLD),
    old = t && mark(t) !== get(MOVED) ? clean(parse(t)) : null;
  if (old && started(old)) {
    // the other half's version moved it already, and people went on playing there: everything in it is in that slot too, or more.
    // If this one got further in anything, both stay
    const within = (s) =>
        s &&
        old.balls.every((b) =>
          s.balls.some((q) => q.id && q.id === b.id && q.bond >= b.bond && q.landed >= b.landed),
        ) &&
        Object.keys(old.dares).every((k) => s.dares[k]) &&
        ['landed', 'wins'].every((k) => s.stats[k] >= old.stats[k]) &&
        (!old.who || s.who === old.who) &&
        !old.odd,
      at = S.slots.findIndex(within),
      room = S.slots.findIndex((s, i) => !started(s) && !S.unread[i]);
    if (at >= 0) put(MOVED, mark(t));
    else if (room < 0)
      S.waiting = old; // three full slots: it stays where it is until there is room
    else {
      S.slots[room] = old;
      if (store1(room, old)) put(MOVED, mark(t));
      else aside = room;
      if (!SLOTS.includes(get(ACTIVE)) || !started(S.slots[SLOTS.indexOf(get(ACTIVE))])) put(ACTIVE, SLOTS[room]);
    }
  }
  const a = aside >= 0 ? aside : SLOTS.indexOf(get(ACTIVE)),
    full = S.slots.findIndex(started);
  S.active = a >= 0 && !S.unread[a] ? a : full >= 0 ? full : Math.max(0, S.unread.indexOf(false));
  S.save = S.slots[S.active] || fresh();
  return S;
}
/** The browser is full. Give up the least important thing in this save, and say what it was: { ball } if it was a ball that waited somewhere.
 *  Order: balls nobody knew that are gone, then pictures of balls that are gone, then waiting balls you hardly knew, then other waiting ones,
 *  each time the oldest. Balls you carry, relics and what you did are never touched. Null: there is nothing left to give up */
export function makeRoom(save) {
  const old = (l) => l.sort((a, b) => (a.left || 0) - (b.left || 0))[0],
    gone = save.balls.filter((b) => !['pocket', 'left', 'relic'].includes(b.state) && !b.dreamed),
    left = save.balls.filter((b) => b.state === 'left'),
    knew = (b) => (b.bond || 0) >= 10;
  const stranger = old(gone.filter((b) => !knew(b) && !b.puddle));
  if (stranger) {
    save.balls = save.balls.filter((b) => b !== stranger);
    save.strangers = (save.strangers || 0) + 1;
    return { what: 'stranger' };
  }
  const pic = old(gone.filter((b) => b.story?.pic));
  if (pic) {
    pic.story.pic = null;
    return { what: 'photo' };
  }
  const b = old(left.filter((q) => !knew(q))) || old(left);
  if (!b) return null;
  save.balls = save.balls.filter((q) => q !== b);
  return { what: 'ball', ball: b };
}
