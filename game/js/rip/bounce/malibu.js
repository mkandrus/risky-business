// Zuma Beach: what makes his map a town for bouncy balls. How this works: adapter.js. What was done and why: docs/levels/malibu.md
import { town } from './adapter.js';
import * as P from '../cities/malibu/plan.js';
import { locals } from './malibu/people.js';
/** how high the water stands. The ball is wet below it: sand lies lower than this from z -11.8 out */
const SEA = -0.1,
  slow = (s) => Math.hypot(s.vx, s.vy, s.vz) < 1.7,
  { min, max, sin } = Math;
/* wet sand along the water is firm */
const WET = [[-30, -40, 30, -8.8, 'rough']];
const zuma = town({
  id: 'malibu',
  file: '../cities/malibu/map.js',
  edge: P.EDGE,
  title: 'Zuma Beach',
  from: 'Malibu, California',
  trip: 'Travelling to Zuma Beach',
  loading: 'Shaking the sand out',
  arrive: 'Dry sand stops a ball dead. The boards keep it going. The sea keeps it.',
  blurb: 'Sand, a lifeguard tower, and a sea that does not give things back.',
  scout: 'juno',
  patches: { ground: WET },
  /* what people and their feet call water: well under what the ball does, or the whole beach would count as sea to them */
  seaY: -0.45,
  safe: [-2, 2, 2, 4],
  respawn: [0, 0.02, 4],
  start: [
    [0, 4, 3.14],
    [1.2, 3.4, 2.74],
    [-1.2, 3.4, 3.54],
  ],
  homes: [
    [1.4, 3],
    [-1.4, 3],
  ],
  bench: [
    [1.6, 2],
    [-1.6, 2],
  ],
  spots: [
    [0, 4],
    [2.6, 0.5],
    [-2.8, -1.5],
    [0, -7],
    [4, -5.5],
    [9.6, -9],
    [2, 7],
    [8.2, 6.5],
    [9, 1],
    [-8, -2],
    [-12, -8],
    [-13, 3],
  ],
  posts: [
    [12.9, 15.7, 1.75],
    [3, 16, 1.75],
    [-18.5, -2, 3.2],
    [10.5, -14, 0.28],
    [-18, -12.8, 0.45],
    [16.5, 8, 0],
  ],
  look: 3.14,
  disp: [-3.0, 0.015, 5.0, 3.14],
  tunes: [3.37, 0.5, 7.15],
  where: 'The machine is at the back of the boards, by the sun roof.',
  help: ['Somebody with a sandy towel', 'Heads! Here it is.'],
  gone: ['went over the headland', 'It cleared the last rock, and the wind carried it somewhere with no beach.'],
  rooms: {
    cove: { at: [-20.6, -6.5, -19.5, 20.9, -1, 9.6], safe: [-9.6, -7.8, -2.4, -1.2] },
    deck: { at: [-6.5, 6.5, -5.5, 5.5, -1, 9.6], safe: [-2, 2, 2, 4] },
    shore: { at: [-6.5, 20.6, -19.5, -5.5, -1, 9.6], safe: [0.2, 2.6, -7.2, -6.2] },
    yard: { at: [-6.5, 20.6, -5.5, 20.9, -1, 9.6], safe: [7.4, 9, 2.4, 3.8] },
  },
  doors: [
    ['cove', [-8, -2], 'deck', [-5, -2]],
    ['cove', [-8, -8], 'shore', [-4.4, -7.4]],
    ['deck', [1, -4.6], 'shore', [1, -6.4]],
    ['deck', [5.4, 4.3], 'yard', [7.6, 5.4]],
  ],
  lost: ['went out to sea', 'A wave took it, and the next one took it further. It bobbed for a long time.'],
  sea: 'the sea',
  dash: 'Wade in and grab it!',
  reach: (s) => s.z > -20,
  grab: [2.3, 1],
  /* each wave brings it in a little and takes it out more */
  drift: (s, dt, t, L) => {
    s.x = max(-20, min(16.4, s.x + s.vx * dt * 0.25));
    s.z = max(-21.2, s.z + (sin(t * 2.3) * 0.7 - 0.5 + L * 0.12) * dt);
    s.y += (SEA + 0.03 - s.y) * min(1, dt * 6);
  },
  danger: (s) => s.z < -9.5 && s.vz < -0.6,
  digs: ['drift'],
  ride: {
    gap: [
      'fell under the boards',
      'It rolled in where two boards are gone. You can hear it knock on something, a long way in.',
      'y',
      -99,
      slow,
    ],
    kitchen: [
      'is in Bea’s kitchen',
      'It flew in over the counter while the oil was hot. Bea did not look up from the chips.',
      'y',
      -99,
      (s) => s.z > 11.35 && s.z < 13.2 && s.x > 0.1 && s.x < 4 && s.y < 2.1,
    ],
    vanbed: [
      'is going home in the van',
      'It landed on the bed in the van, between a kettle and somebody’s socks. The van is nearly ready to leave.',
      'y',
      -99,
      slow,
    ],
    pelican: [
      'is inside the pelican',
      'June’s pelican took it out of the air and swallowed. He looks very pleased, and a little lumpy.',
      'y',
      -99,
      (s) => Math.hypot(s.vx, s.vy, s.vz) < 6,
    ],
    sealion: [
      'belongs to the sealion',
      'It dropped into the pool behind the arch. Something with whiskers came up, and they both went down.',
      'y',
      -99,
      slow,
    ],
  },
  said: {
    back: {
      gap: ['A crab', '...', 'A crab pushed it out again.'],
      kitchen: ['Bea', 'This is not a potato!', 'Back over the counter, smelling of chips.'],
      vanbed: ['Somebody with wet hair', 'Hey! You left this on my pillow.', 'Out of the van.'],
      pelican: ['June', 'Spit it out. SPIT it out.', 'The pelican gave it back, warm.'],
      sealion: ['Theo', 'She is bored of it now.', 'The sealion flipped it out of the pool.'],
    },
  },
  dares: [
    ['z1', 'Off an old surfboard', { hits: ['spring'] }, 1],
    ['z2', 'Off the net', { hits: ['net'] }, 1],
    ['z3', 'Ring the bell over the bowl', { hits: ['bell'] }, 2],
    ['z4', 'Into the bottle drum', { hits: [], into: 'drum' }, 2],
    ['z5', "Off the whale's side", { hits: ['whale'] }, 1],
    ['z6', 'Off the rock ledge', { hits: ['ledge'] }, 1],
    ['z7', "Off the hut's roof", { hits: ['roof'] }, 2],
    ['z8', 'Ring the lunch bell', { hits: ['lunchbell'] }, 3],
    ['z9', 'Sound the old iron float', { hits: ['gong'] }, 2],
    ['z10', "Off the tower's roof", { hits: ['towerroof'] }, 3],
    ['z11', 'Ring the buoy bell, out in the waves', { hits: ['buoy'] }, 4],
    ['z12', 'Off June’s pelican, and get it back', { hits: ['pelican'] }, 3],
    ['z13', 'Into the bait bucket on the yellow truck', { hits: [], into: 'bait' }, 4],
    ['z14', 'Off the net, then off an old surfboard', { hits: ['net', 'spring'] }, 4],
    ['z15', 'Ring the tower bell', { hits: ['towerbell'] }, 3],
  ],
  locals,
  overlay: async () => {
    const { surf, names, items } = await import('./malibu/town.js');
    return {
      /** the sand and the sea are one sheet of their own */
      before: async () => (await import('../cities/malibu/sea.js')).beach(),
      surf,
      names,
      items: items(),
    };
  },
});
/* the adapter knows no sea of its own: tell what a ball touches where the water stands */
const { make, bring } = zuma;
/* and his tower is one material to him: the roof is the top of it */
const wet = (place) => {
  for (const c of place.col) if (c.of === 'tower' && c.s === 'tower' && c.c?.[1] > 3.9) c.s = 'towerroof';
  return Object.assign(place, { seaY: SEA });
};
zuma.make = async () => wet(await make());
zuma.bring = async (...a) => wet(await bring(...a));
export default zuma;
