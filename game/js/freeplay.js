// Freeplay: any place, any ball, right now, and nothing can go wrong. Hotseat RISKY plays in here too. The rules are the row `freeplay` in modes.js.
//
// It is an ordinary street with a save of its own, which is never stored: dares, landed shots and what happens to a ball are gone when you leave.
// Your own balls come along as copies. A copy is `house`, like a family ball: it can't be lost, grows no closer, and has no story.
//
//   freeSave(real, pick)   the save to play with.   pick: { at, season, who, ball }, what the page asked. All of it may be missing
//   bringBack(s, real)     what somebody changed on the way that is about them and not about a ball goes to the real save
import { fresh } from './saves.js';
import { family } from './balls/family.js';
/** names, characters you made and how you like to play: the same in every mode */
const YOURS = [
  'people',
  'auto',
  'text',
  'hints',
  'looks',
  'shoulder',
  'me',
  'draft',
  'madeHere',
  'kept',
  'look',
  'seen',
  'netName',
  'netLook',
  'netBall',
];
export function freeSave(real, pick) {
  const s = { ...fresh(), free: true, coins: 0, tut: 1, at: pick?.at || real.at, who: pick?.who || real.who };
  for (const k of YOURS) if (real[k] !== undefined) s[k] = real[k];
  const copies = real.balls
    .filter((b) => b.state === 'pocket')
    .map((b) => ({ ...structuredClone(b), house: true, copy: true }));
  s.balls = [...family(), ...copies];
  const has = (id) => s.balls.some((b) => b.id === id) && id;
  s.cur = has(pick?.ball) || has(real.cur) || copies.at(-1)?.id || s.balls[0].id;
  const season = pick ? pick.season : real.season;
  if (season) s.season = season;
  s.picked = !!pick;
  return s;
}
export function bringBack(s, real) {
  for (const k of YOURS) if (s[k] !== undefined) real[k] = s[k];
  /* and what you picked last, for next time. Not after a game for several people: those were everybody's */
  if (s.picked) real.freeplay = { at: s.at, who: s.who, ball: s.cur, ...(s.season && { season: s.season }) };
}
