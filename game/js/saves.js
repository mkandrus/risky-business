// Multi-slot save storage with automatic one-time migration from the legacy single save.
import { PLACES, TOWNS } from './places.js';
import { normalizeLook } from './wardrobe.js';

export const SLOT_IDS = ['slot-1', 'slot-2', 'slot-3'];
const SLOTS_KEY = 'risky-business-slots';
const ACTIVE_KEY = 'risky-business-active';
const LEGACY_KEY = 'risky-business';

export function freshSave() {
  return {
    v: 1,
    coins: 1,
    balls: [],
    cur: null,
    dares: {},
    stats: { landed: 0, bails: 0, wins: 0 },
    tut: 0,
    at: 'valparaiso',
    updated: Date.now(),
  };
}

export function cleanSave(raw) {
  if (!raw || raw.v !== 1) return null;
  const base = freshSave();
  const s = { ...base, ...raw };
  s.stats = { landed: 0, bails: 0, wins: 0, ...(raw.stats || {}) };
  s.dares = raw.dares && typeof raw.dares === 'object' ? raw.dares : {};
  s.balls = (Array.isArray(raw.balls) ? raw.balls : [])
    .filter((b) => b && b.name && b.kind && b.col)
    .map((b) => ({ bond: 0, landed: 0, dropped: 0, best: 0, scuffs: [], state: 'pocket', ...b }));
  s.at = TOWNS.includes(s.at) ? s.at : 'valparaiso';
  s.updated = Number(raw.updated) || Date.now();
  return s;
}

function readRawSlots() {
  try {
    const raw = localStorage.getItem(SLOTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const out = {};
        for (const id of SLOT_IDS) out[id] = cleanSave(parsed[id]);
        return out;
      }
    }
  } catch {}
  return null;
}

function persistRawSlots(slots) {
  try {
    localStorage.setItem(SLOTS_KEY, JSON.stringify(slots));
    return true;
  } catch {
    return false;
  }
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

/** Load all 3 save slots and the active slot id, migrating legacy 'risky-business' into slot-1 once. */
export function loadStore() {
  let slots = readRawSlots();
  if (!slots) {
    slots = { 'slot-1': null, 'slot-2': null, 'slot-3': null };
    try {
      const legacy = cleanSave(JSON.parse(localStorage.getItem(LEGACY_KEY)));
      if (legacy) slots['slot-1'] = legacy;
    } catch {}
    if (!slots['slot-1']) slots['slot-1'] = freshSave();
    persistRawSlots(slots);
  }
  let active = null;
  try {
    const a = localStorage.getItem(ACTIVE_KEY);
    if (SLOT_IDS.includes(a) && slots[a]) active = a;
  } catch {}
  if (!active) active = SLOT_IDS.find((id) => slots[id]) || 'slot-1';
  if (!slots[active]) {
    slots[active] = freshSave();
    persistRawSlots(slots);
  }
  try {
    localStorage.setItem(ACTIVE_KEY, active);
  } catch {}
  return { slots, active, save: slots[active] };
}

/** false: there was no room, and nothing was saved */
export function writeSlot(slotId, saveObj) {
  if (!SLOT_IDS.includes(slotId)) return true;
  const slots = readRawSlots() || { 'slot-1': null, 'slot-2': null, 'slot-3': null };
  saveObj.updated = Date.now();
  slots[slotId] = saveObj;
  const ok = persistRawSlots(slots);
  try {
    localStorage.setItem(ACTIVE_KEY, slotId);
  } catch {}
  return ok;
}

export function setActiveSlot(slotId) {
  if (!SLOT_IDS.includes(slotId)) return;
  try {
    localStorage.setItem(ACTIVE_KEY, slotId);
  } catch {}
}

export function createSlot(slotId) {
  const slots = readRawSlots() || { 'slot-1': null, 'slot-2': null, 'slot-3': null };
  const s = freshSave();
  slots[slotId] = s;
  persistRawSlots(slots);
  setActiveSlot(slotId);
  return s;
}

export function deleteSlot(slotId) {
  const slots = readRawSlots() || { 'slot-1': null, 'slot-2': null, 'slot-3': null };
  slots[slotId] = null;
  let active = SLOT_IDS.find((id) => slots[id]);
  if (!active) {
    active = 'slot-1';
    slots[active] = freshSave();
  }
  persistRawSlots(slots);
  setActiveSlot(active);
  return { slots, active, save: slots[active] };
}

export function isFreshSave(s) {
  if (!s) return true;
  return (
    !s.balls?.length &&
    !s.stats?.landed &&
    !s.stats?.wins &&
    !Object.keys(s.dares || {}).length &&
    (s.coins ?? 1) <= 1 &&
    !s.look
  );
}

export function timeAgo(ts) {
  const sec = Math.max(0, Math.floor((Date.now() - (ts || Date.now())) / 1000));
  if (sec < 60) return 'Just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  if (days < 14) return `${days}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function slotSummary(s) {
  if (!s) return null;
  const look = normalizeLook(s.look);
  const pocket = (s.balls || []).filter((b) => b.state === 'pocket');
  const curBall = pocket.find((b) => b.id === s.cur) || pocket[0] || null;
  const townId = TOWNS.includes(s.at) ? s.at : 'valparaiso';
  const town = PLACES[townId]?.title || 'Valparaíso';
  const fresh = isFreshSave(s);
  return {
    look,
    townId,
    town,
    pocketCount: pocket.length,
    totalBalls: (s.balls || []).length,
    coins: s.coins ?? 1,
    wins: s.stats?.wins || 0,
    landed: s.stats?.landed || 0,
    curBallName: curBall?.name || '',
    fresh,
    when: timeAgo(s.updated),
  };
}
