// Everybody you can play as, or meet in the street. One person is one file next to this one (docs/overhaul/PLAYERS.md), and their
// name is written there and nowhere else.
//
//   CAST                     the list, in the order of the select screen
//   personOf(id)             their entry. An id nobody has any more gives the first person
//   others(id, n)            n people who are not id, for the street: a different pair for everybody
//   says(person, 'made')     one of their lines, or a neutral one.   says(person, 'look', 'scout')   while looking for a hard shot
//   STATS, SIGS              what the six numbers and the signature moves are called
import { pick } from '../util.js';
import { made } from '../net/cast.js';
import p01 from './p01.js';
import p02 from './p02.js';
import p03 from './p03.js';
import p04 from './p04.js';
import p05 from './p05.js';
import p06 from './p06.js';
import p07 from './p07.js';
import p08 from './p08.js';
import p09 from './p09.js';
import p10 from './p10.js';
import p11 from './p11.js';
import p12 from './p12.js';
import p13 from './p13.js';
import p14 from './p14.js';
import p15 from './p15.js';
import p16 from './p16.js';
import p17 from './p17.js';
import p18 from './p18.js';
import luke from './luke.js';
import p19 from './p19.js';
import p20 from './p20.js';
import p21 from './p21.js';
import p22 from './p22.js';
import p23 from './p23.js';
import p24 from './p24.js';
import p25 from './p25.js';
import p26 from './p26.js';
const byName = (list) => [...list].sort((a, b) => a.name.localeCompare(b.name, 'en'));
const ANDRUS = [p01, p02, p03, p04, p05, p06, p07, p08, p09, p10, p11, p12, p13, p14, p15, p16],
  FULLER = [p17, p18, luke, p19, p20, p21],
  SANFORD = [p22, p23, p24, p25, p26];
export const CAST = [...ANDRUS, ...FULLER, ...SANFORD];
/** everybody by name: the order on a screen. Saved games, the net and the street go by id and the order of CAST */
export const LINE = byName(CAST);
/** family tabs for the character select screen; Lorelie (p10) and Lou (p09) are selectable from each tab */
export const FAMILIES = [
  { id: 'andrus', label: 'Andrus', cast: byName(ANDRUS) },
  { id: 'fuller', label: 'Fuller', cast: byName([...FULLER, p10, p09]) },
  { id: 'sanford', label: 'Sanford', cast: byName([...SANFORD, p10, p09]) },
];
/** the person this save made for itself (mine.js), or null. main.js sets it with every street, the maker when they change */
export let mine = null;
export const setMine = (p) => (mine = p);
export const personOf = (id) => (id === 'me' && mine) || CAST.find((p) => p.id === id) || made(id) || CAST[0];
export const others = (id, n = 2) => {
  const i = CAST.indexOf(personOf(id));
  return Array.from({ length: n }, (_, k) => CAST[(i + 1 + k) % CAST.length]);
};
/** which of the three old bodies they borrow in the street until everybody walks about in their own. Goes away with those */
export const standIn = (p) => p.stand || ['you', 'juno', 'teo'][CAST.indexOf(p) % 3] || 'you';
export const STATS = [
  ['arm', 'Arm'],
  ['aim', 'Aim'],
  ['hands', 'Hands'],
  ['speed', 'Speed'],
  ['jump', 'Jump'],
];
export const SIGS = {
  swap: 'Swap',
  freeze: 'Freeze',
  steer: 'Steer',
  giant: 'Giant',
  rewind: 'Rewind',
  volley: 'Volley',
  ghost: 'Ghost',
  roller: 'Roller',
  pinball: 'Pinball',
  zip: 'Zip',
  bubble: 'Bubble',
  wall: 'Wall',
  portal: 'Portal',
  anchor: 'Anchor',
  corner: 'Corner',
  echo: 'Echo',
};
// what anybody would say. A person's own `lines` come first
const NEUTRAL = {
  idle: ['Nice evening.', 'Good street, this.'],
  call: ['Watch this.', 'My call.'],
  made: ['Yes!', 'Got it.'],
  miss: ['Ah, no.', 'Next time.'],
  you: ['Nice one.', 'Okay, wow.'],
  youmiss: ['So close.', 'Unlucky.'],
  lost: ['I have another one.'],
  scout: {
    look: ['Hold on. That angle.'],
    try: ['Let me see.'],
    again: ['Once more.'],
    got: ['Your turn. From the X.'],
    cant: ['You try. Double pay.'],
    take: ['From the X.'],
    land: ['I will find a harder one.'],
    miss: ['Go again.'],
    bored: ['Nothing here.'],
  },
};
export const says = (p, kind, part) => {
  const mine = part ? p?.lines?.[part] : p?.lines,
    all = part ? NEUTRAL[part] : NEUTRAL;
  return pick(mine?.[kind]?.length ? mine[kind] : all[kind]);
};
