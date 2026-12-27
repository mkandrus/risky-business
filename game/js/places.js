// What makes each street itself: where you can stand, where a ball gets lost, who shouts at you.
import { damp, clamp } from './util.js';
import { LOCAL } from './local.js';
import { AIRPORT } from './transit/hall.js';
import * as exact from './sim/dmath.js'; // the same to the last bit in every browser
export const PLACES = {
  valparaiso: {
    title: 'Valparaíso',
    map: 1 /* built by map/build.js from data/maps/valparaiso.json. The one from Blender is the look called 'first' */,
    looks: [
      ['', 'Painted'],
      ['first', 'First version'],
    ],
    skins: {
      yellow: 'ribbed',
      blue: 'ribbed',
      shutter: 'slats',
      ochre: 'brick',
      quay: 'cobble',
      roofs: 'tiles',
      road: 'asphalt',
      barrier: 'rough',
      lane: 'cobble',
      jetty: 'planks',
      tin: 'ribbed',
      tin2: 'ribbed',
    },
    patches: {
      ground: [
        [-9.3, -7.05, 6.2, -5.6, 'cobble'],
        [-17.7, -45, -15.5, 45, 'pave'],
        [-0.6, 6.95, 6, 13.4, 'planks'],
      ],
    },
    scout: 'juno',
    from: 'Valparaíso, Chile',
    trip: 'Flying to Valparaíso',
    blurb: 'A painted hill above the port. Cable cars, a trolleybus, sixty steps to the sea.',
    expo: 1.75,
    seaY: -11.9,
    /* the square and its deck, the lower street, the quay and the back lane: see HILL_ROOMS at the end */
    get play() {
      return room(VALPO)?.play || [-9.2, 9.2, -16, 13.2, -0.6];
    },
    get safe() {
      return room(VALPO)?.safe || [-16, 9, -16, 34];
    },
    get deepY() {
      return room(VALPO)?.at[4] < -5 ? -10.6 : -9.4;
    },
    playAt: (p) => VALPO.rooms[roomOf(p, VALPO)]?.play,
    path: (p, to) => path(p, to, VALPO),
    /** the other places to stand, for tests: x, z, floor */
    posts: [
      [-13.5, 12],
      [-13.5, 20],
      [-13.5, 28],
      [0.5, 32, -10.2],
      [12.6, 33.6, -10.2],
      [18.6, 31.4, -10.2],
      [23.5, 9, -3.7],
      [23.5, 15.5, -6],
    ],
    bounds: [34, 46],
    walk: (p) => {
      if (p.y < -11.3) {
        /* overboard, or through a crack nobody found: back on the nearest dry stone, not up in the square */
        p.x = p.x < 12 ? clamp(p.x, 0, 10) : clamp(p.x, 16.8, 20);
        p.y = -10.1;
        p.z = 31.5;
        return;
      }
      if (p.x < -17.2 && p.y > 4.5) {
        /* up on the roofs of the west street: a taller row behind them, a taller house at each end */
        p.x = Math.max(p.x, -25.3);
        p.z = clamp(p.z, -17.55, 36.15);
        return;
      }
      if (p.x > 22.4 && p.y > -5.6 && p.z > 30) {
        /* on top of the blue container: up to its very edge */
        p.x = Math.min(p.x, 24.86);
        p.z = Math.min(p.z, 37.3);
        return;
      }
      p.x = clamp(p.x, -17.2, 24.72);
      if (p.z > 35.6 && p.y < -4 && p.x > 8.2 && p.x < 10.8) {
        /* out on the jetty */
        p.x = clamp(p.x, 8.5, 10.5);
        p.z = Math.min(p.z, 42);
      } else p.z = clamp(p.z, -16.6, 35.6);
    },
    respawn: [7.6, 0, 5.5],
    start: [
      [1.55, 0.7, 0.1],
      [2.65, -0.1, -0.25],
      [3.75, 0.55, -0.55],
    ],
    homes: [
      [3.4, -1.2],
      [-4.4, 0.8],
    ],
    bench: [
      [5.4, 1.4],
      [-6.6, 2.2],
    ],
    spots: [
      [0, 1.2],
      [-2.2, 0.4],
      [3.2, 0.2],
      [-4.6, -2.2],
      [0.6, -2.4],
      [4.4, 3.2],
      [2.6, 8.6],
      [3.2, 10.8],
    ],
    disp: [8.45, 0, -4.4, -Math.PI / 2],
    tunes: [0.9, 0.6, 2.55],
    look: Math.PI - 0.95,
    title_: [
      [1.9, 0.62, 3.6],
      [1.15, 1.42, -4.5],
      'boombox', // right behind Play: not in this picture
    ],
    sunBox: [-8, 8, -9, 30],
    where: 'The machine is on your right, by the brick house.',
    help: ['Neighbour', '¡Cuidado, cabros! Here.'],
    ride: {
      bus: [
        'left on the 802',
        'It landed on the roof of the trolleybus, and the trolleybus drove on, down past the port.',
        'z',
        40,
      ],
      larder: [
        'went in the empanadas',
        'It went through the hatch, into the kitchen of the snack stand. Rosa was folding empanadas and did not see it.',
        'z',
        9,
        (s) => s.x < 0.93 && s.x > -0.5 && s.y > 0.9 && s.y < 2.2 && s.z > 9.8 && s.z < 12.2,
      ],
      chute: [
        'is in the wash',
        'It went down the laundry chute with somebody’s socks. Later they will hang on a line in the sun, over the port.',
        'z',
        29,
        (s) => s.x > -9.2 && s.x < -8 && s.y < 0.9 && s.y > -1,
      ],
    },
    moving: ['bus', 'ascensor'],
    sea: 'the sea',
    dash: 'Run down the steps!',
    reach: (s) => s.z < 37.5,
    lost: ['is at sea', 'The current took it out between the ships. You could see it for a while.'],
    grab: [3.4, -8],
    drift: (s, dt, t, L) => {
      s.x += s.vx * dt * 0.3;
      if (L >= 2 && t > 2.5) s.z = damp(s.z, 38.2, 0.35 + L * 0.1, dt);
      else s.z += (1.05 - L * 0.12) * dt;
    },
    danger: (s) => s.z > 7 && s.x > 6 && s.y < -0.4 && s.vz > 0.5,
    dares: [
      ['d1', 'Off the mural', { hits: ['mural'] }, 1],
      ['d2', 'Off the ledge, off the mural', { hits: ['ledge', 'mural'] }, 1],
      ['d3', 'Into the trash can', { hits: [], into: 'trash' }, 1],
      ['d4', 'Behind your back, off the mural', { hits: ['mural'], back: true }, 2],
      ['d5', 'Off the lamp post', { hits: ['lamp'] }, 2],
      ['d6', 'Off the mural, into the trash can', { hits: ['mural'], into: 'trash' }, 3],
      ['d7', 'Off the 802 while it drives by', { hits: ['bus'] }, 3],
      ['d8', 'Ring the church bell', { hits: ['bell'] }, 4],
      ['d9', "Off the cat's eye", { hits: ['mural.eye'] }, 2],
      ['d10', 'Off a streetlight bulb', { hits: ['lamp.bulb'] }, 3],
      ['d11', "Off the cat's eye, off the ledge", { hits: ['mural.eye', 'ledge'] }, 4],
      ['d12', 'Off the roof of the snack stand', { hits: ['kiosk.roof'] }, 1],
      ['d13', "Ring the ship's bell", { hits: ['shipbell'] }, 2],
      ['d14', 'Off the top of the slide, into the rain barrel', { hits: ['slide'], into: 'barrel' }, 4],
      ['d15', 'Into the hoop on the lower street', { hits: [], into: 'hoop' }, 2],
      ['d16', 'Off the concrete gull, without losing it to the port', { hits: ['gull'] }, 3],
      ['d17', 'Into the fish tub on the quay', { hits: [], into: 'fishtub' }, 2],
      ['d18', 'Ring the harbour bell', { hits: ['harbell'] }, 3],
      ['d19', 'Off the upturned boat', { hits: ['hull'] }, 1],
      ['d20', 'Ring the goat bell in the back lane', { hits: ['lanebell'] }, 3],
    ],
  },
  bangkok: {
    title: 'Bangkok',
    skins: { shutter: 'slats', ground: 'wet', road: 'wet', bridge: 'planks', far: 'planks', ledge: 'stone' },
    patches: {
      ground: [
        [-15.1, -5.5, 13.5, -3.6, 'pave'],
        [13.5, -5.5, 24.5, 5.2, 'pave'],
        [-27, -35, -22.9, 4.5, 'pave'],
      ],
    },
    scout: 'teo',
    from: 'Bangkok, Thailand',
    trip: 'Bangkok',
    blurb: '',
    expo: 2.1,
    seaY: -1.55,
    night: 1,
    /* on the roofs a ball comes back to you on the roof you are on; everywhere else the lane, the crossing and the yard count */
    get play() {
      return loft()?.play || [-14.6, 23.6, -5.3, 4.5, -0.3];
    },
    get safe() {
      return loft()?.safe || [-14, 22, -3, 4];
    },
    deepY: -1.4,
    bounds: [36, 32],
    walk: (p) => stay(p, p.y > 4.1 ? SOI_HIGH : SOI),
    /** the roofs, for tests: x, z, floor */
    posts: [
      [-11.6, -8.6, 7],
      [-3, -9, 6.3],
      [1.6, -6.8, 6.55],
      [8.6, -8.2, 6.8],
      [-11.6, -16.5, 6.6],
      [-26.6, -12, 7],
      [-26.6, -5, 6.2],
      [-27, 1.4, 6.8],
    ],
    respawn: [0, 0, 0],
    start: [
      [1.3, 0.8, 0.1],
      [2.4, 0, -0.25],
      [3.5, 0.65, -0.55],
    ],
    homes: [
      [3.6, 1.2],
      [-4.8, 1.0],
    ],
    bench: [
      [6.2, 1.6],
      [-7.0, 2.0],
    ],
    spots: [
      [0, 1],
      [-3, 0.2],
      [3.4, 0.6],
      [-5.6, 1.4],
      [6.4, 0],
      [-8.4, 0.6],
      [17, 1.6] /* in the temple yard: a straight walk through the gate */,
      [-20.5, -4] /* the crossing */,
    ],
    disp: [0.75, 0.1, -4.82, 0],
    tunes: [2.9, 0.5, -4.5],
    look: Math.PI + 0.1,
    title_: [
      [1.7, 0.62, 3.9],
      [1.05, 1.55, -4.0],
    ],
    sunBox: [-10, 10, -4, 4],
    where: 'Under the pink sign',
    help: ['Noodle auntie', 'ระวังหน่อยลูก! Here, take it.'],
    ride: {
      tuk: [
        'left in a tuk-tuk',
        'It dropped onto the back seat, and the driver pulled out into the traffic without looking round.',
        'z',
        27,
      ],
      boat: [
        'took the longtail',
        'It came down in the longtail as the boat was leaving. You could see it on the floor boards until the bend.',
        'x',
        27,
      ],
      pond: [
        'belongs to the temple turtles',
        'It sank between the lily pads. A turtle swam over and lay down on top of it, and stayed.',
        'x',
        14,
        (s) => exact.hypot(s.vx, s.vy, s.vz) < 1.2,
      ],
      soup: [
        'is in the noodle soup',
        'It went down the hatch into the kitchen, where the big pots stand. Nobody down there heard you call.',
        'y',
        6.5,
        (s) => Math.abs(s.x + 9.9) < 0.75 && Math.abs(s.z + 7.5) < 0.75 && s.y < 7.5,
      ],
    },
    moving: ['tuk', 'boat'],
    sea: 'the canal',
    dash: 'Get to the water steps!',
    reach: (s) => Math.abs(s.x) < 15,
    lost: ['went down the canal', 'The canal took it past the temples and under the bridges, out to the big river.'],
    over: ['went over the houses', 'It cleared the last roof. You waited, and did not hear it come down.'],
    grab: [2.9, 9],
    drift: (s, dt, t, L) => {
      s.z = damp(s.z, 6.7 - L * 0.22, 0.8, dt);
      s.x += (2.5 - L * 0.42) * dt;
    },
    danger: () => false,
    dares: [
      ['b1', 'Off the big shutter', { hits: ['shutter'] }, 1],
      ['b2', 'Off the pink hotel', { hits: ['hotel'] }, 1],
      ['b3', 'Off the tarp', { hits: ['awning'] }, 2],
      ['b4', 'Into the bin', { hits: [], into: 'trash' }, 1],
      ['b5', 'Off the noodle sign', { hits: ['sign'] }, 3],
      ['b6', 'Off the hotel, off the ledge', { hits: ['hotel', 'ledge'] }, 2],
      ['b7', 'Off the longtail boat', { hits: ['boat'] }, 4],
      ['b8', 'Bang the temple gong', { hits: ['bell'] }, 4],
      ['b9', 'Off an exclamation mark', { hits: ['shutter.bang'] }, 2],
      ['b10', 'Off the L in HOTEL', { hits: ['hsign.l'] }, 3],
      ['b11', 'Through the neon noodle bowl', { hits: ['sign.bowl'] }, 4],
      ['b12', 'Ring a temple bell', { hits: ['chime'] }, 2],
      ['b13', "Off the elephant's trunk", { hits: ['elephant.trunk'] }, 3],
      ['b14', 'Into the open dragon jar', { hits: [], into: 'bigjar' }, 2],
      ['b15', 'Into the takraw hoop', { hits: [], into: 'hoop' }, 3],
      ['b16', "Off the catfish's eye", { hits: ['catfish.eye'] }, 2],
      ['b17', "Off the fruit boat's parasol", { hits: ['sampan.parasol'] }, 4],
      ['b18', 'Up on the roofs: boom the water tank', { hits: ['tank'] }, 2],
      ['b19', 'From behind it: off the neon bottle', { hits: ['bigsign'] }, 3],
      ['b20', 'Into the paddling pool on the hotel roof', { hits: [], into: 'pool' }, 3],
      ['b21', "Off the giant gecko's eye", { hits: ['tokay.eye'] }, 3],
    ],
  },
  perugia: {
    title: 'Perugia',
    looks: [
      ['', 'Stone'],
      ['blocks', 'Blocks'],
    ],
    skins: {},
    patches: {},
    scout: 'juno',
    from: 'Perugia, Italy',
    trip: 'Perugia',
    blurb: '',
    expo: 1.8,
    seaY: -60 /* no water here. How a ball gets lost: see ride */,
    /* three heights and walls between them, so what counts as "near you" depends on the room you are in: see ROOMS at the end */
    get play() {
      return room()?.play || [-20.9, 14.4, -28.6, 23.9, -4.4];
    },
    get safe() {
      return room()?.safe || [-3, 3, -5, 4.5];
    },
    deepY: -4.6,
    bounds: [30, 66],
    /* for the kids: the box of the room a point is in, and the next corner on the way somewhere. Ready for scouts.js and match.js to use */
    playAt: (p) => ROOMS[roomOf(p)]?.play,
    path: (p, to) => path(p, to),
    walk: (p) => {
      p.x = clamp(p.x, -20.7, 14.1);
      p.z = clamp(p.z, -28.4, 23.7);
      if (p.y > 8.6) {
        /* the roofs over the long stair are for climbing. The taller houses round them are not */
        p.x = clamp(p.x, -9.3, 8.73);
        p.z = clamp(p.z, 5.77, 23.7);
      }
    },
    respawn: [0, 0.2, 2.5],
    start: [
      [0.2, 2.6, Math.PI],
      [2.3, 1.7, Math.PI + 0.5],
      [-1.9, 3.0, Math.PI - 0.4],
    ],
    homes: [
      [2.6, 1.0],
      [-2.7, 2.2],
    ],
    bench: [
      [3.2, 3.6],
      [-3.2, 4.6],
    ],
    spots: [
      [0, 0],
      [-1.6, 1.6],
      [1.6, -1.4],
      [-1.8, -2.6],
      [0.4, 3.2],
      [0, -4.2],
    ],
    /* good places to throw from in the other rooms, [x, z, floor]. The tests stand here too */
    posts: [
      [6, -18, 1.2],
      [11, -18, 1.2],
      [8.5, -24, 1.2],
      [6, -14.5, 1.2],
      [-10.3, -8, 1.2],
      [-10.3, 2, 1.2],
      [-10.3, 14.4, 1.2],
      [-12.4, 13.8, 0] /* on the ramp beside the high balcony: from here the smallest and the tallest can do vs16 */,
      [-2.2, 11.2, 1.2],
      [-0.6, 12.2, -1.857],
      [-0.6, 17.2, -3.286],
      [-13, 20, -4],
      [-15, 21.5, -4],
      [-17, 16.5, -4],
      [-12.5, 16, -4],
      /* up on the roofs, west and east of the long stair */
      [-6, 7.2, 6.5],
      [4.6, 15.4, 6.5],
      [6.4, 20.4, 6.5],
    ],
    disp: [3.6, 0, 4.7, -Math.PI / 2],
    tunes: [0, 6.6, -9],
    look: Math.PI,
    title_: [
      [1.3, 1.1, 4.9],
      [-0.3, 2.6, -6],
    ],
    sunBox: [-19, 13, -26, 22],
    where: 'By the corner house',
    help: ['Somebody upstairs', 'Attento! Here you go.'],
    /* how a ball leaves for good: [title, what happened, axis, how far along it, and (optional) one more thing that must be true] */
    ride: {
      steps: [
        'went down to the valley',
        'It went under the little gate and on down the steps, one at a time. You could hear it nearly to the olive trees.',
        'x',
        22.4,
        (s) => s.x < 0 && s.y < -4,
      ],
      cellar: [
        'went into the cellar',
        'It went down twenty-eight steps and through the hatch. You heard it roll in the dark between the barrels, and stop.',
        'y',
        5,
        (s) => s.y < 0,
      ],
      valley: [
        'went over the wall',
        'It is lying in one of the fields below the town. From up here you can’t see which.',
        'y',
        8,
        (s) => s.y < 0,
      ],
      mobile: [
        'took the escalator',
        'It rolled onto the escalator and rode down through the inside of the hill, all the way to the bus station.',
        'x',
        16.5,
        (s) => s.x > 0,
      ],
      drain: [
        'went down the drain',
        'It fell between the bars. It took a long time until you heard it land.',
        'y',
        1.2,
        (s) => s.y < 0,
      ],
      cat: [
        'belongs to the cat now',
        'It rolled up against the cat’s paw, and the cat put the paw on it. The cat looked at you the whole time.',
        'x',
        2.6,
        (s) => exact.hypot(s.vx, s.vy, s.vz) < 1.6,
      ],
      fumo: [
        'is in the soup',
        'It went down the chimney, into the convent kitchen. On Thursdays they make bean soup there.',
        'y',
        6.6,
        (s) => s.y < 7.7 && s.x > 0,
      ],
    },
    moving: [],
    sea: 'the valley',
    dash: 'Run down the stair!',
    reach: () => false,
    lost: ['is gone', 'Nobody saw where it went.'],
    over: ['went over the houses', 'It cleared the last roof. You waited, and did not hear it come down.'],
    grab: [0, -99],
    drift: () => {},
    danger: (s) =>
      (s.z > 5.6 && s.x > -2.6 && s.x < 1.4 && s.y < 1 && s.vz > 0.5) || (s.y < -3 && s.x < -16 && s.vx < -1),
    dares: [
      ['vs1', 'Off the big arch', { hits: ['arch'] }, 1],
      ['vs2', 'Off the green shutters', { hits: ['shutter'] }, 1],
      ['vs3', 'Into the stone basin', { hits: [], into: 'basin' }, 1],
      ['vs4', 'Off the flying arch', { hits: ['flying'] }, 2],
      ['vs5', 'Off the bar awning', { hits: ['awning'] }, 2],
      ['vs6', 'Through the arch, off the Corso', { hits: ['corso'] }, 3],
      ['vs7', 'Off the lantern', { hits: ['lantern'] }, 3],
      ['vs8', 'Ring the wall bell', { hits: ['bell'] }, 4],
      ['vs9', 'Off the glass of the lantern', { hits: ['lantern.glass'] }, 3],
      ['vs10', 'Off the arch keystone', { hits: ['arch.key'] }, 2],
      ['vs11', 'Off a column of the loggia', { hits: ['loggia.column'] }, 2],
      ['vs12', 'Off the town clock', { hits: ['clock.face'] }, 3],
      ['vs13', 'Into the top fountain bowl', { hits: [], into: 'bowl' }, 2],
      ['vs14', 'Off the low roof', { hits: ['lean'] }, 1],
      ['vs15', 'Ring the tower bell', { hits: ['campana'] }, 3],
      ['vs16', 'Off the balcony, into the well', { hits: ['belvedere'], into: 'well' }, 4],
      ['vs17', 'Into the wash tub on the roofs', { hits: [], into: 'tinozza' }, 2],
      ['vs18', 'Ring the convent bell', { hits: ['squilla'] }, 3],
    ],
  },
  chapel: {
    title: 'Rome',
    skins: { ground: 'marble', screen: 'marble', altar: 'marble', choir: 'wood' },
    patches: { ground: [[-5.3, 18.7, 5.3, 28, 'pave']] },
    from: 'Rome, Italy',
    blurb: '',
    trip: 'Rome',
    expo: 2.6,
    seaY: -40,
    play: [-6, 6, -19, 27.4, -0.5],
    deepY: -9,
    bounds: [30, 30],
    safe: [-4.5, 4.5, -10, 26],
    walk: (p) => {
      const yard = p.z > 18; /* the guards' courtyard, through the door */
      p.x = clamp(p.x, yard ? -4.92 : -6.3, yard ? 4.92 : 6.3);
      p.z = clamp(p.z, -19.4, 27.5);
    },
    respawn: [0, 0, 14],
    start: [
      [1.2, 15.6, Math.PI],
      [2.6, 14.9, Math.PI],
      [0, 11.8, Math.PI],
    ],
    homes: [
      [2.6, 14.9],
      [0, 11.8],
    ],
    bench: [
      [0, 0],
      [0, 0],
    ],
    spots: [[0, 0]],
    tunes: [0, 0, 99],
    look: Math.PI,
    sunBox: [-4, 4, -9, 24],
    help: ['', 'Psst. Here. Quietly.'],
    ride: {
      laundry: [
        'went out with the washing',
        'It landed in the basket, among forty pairs of striped socks, and somebody carried the basket away.',
        'z',
        18.7,
        (s) => s.y < 0.42 /* it is in the basket, not on the rim */,
      ],
    },
    moving: [],
    sea: 'the floor',
    lost: ['is gone', 'Nobody saw where it went.'],
    grab: [0, -99],
    drift: () => {},
    danger: () => false,
    /* a throw that a guard sees never counts here: see chapel.js */
    dares: [
      ['r1', 'Off a tapestry, silently', { hits: ['tapestry'] }, 1],
      ['r2', "Into the restorer's plaster tub", { hits: [], into: 'tub' }, 2],
      ['r3', "Off the guards' washing", { hits: ['washing'] }, 2],
      ['r4', 'Off the NO BALLS sign', { hits: ['sign'] }, 2],
      ['r5', 'Ring the organ pipes', { hits: ['organ'] }, 3],
      ['r6', "Off a guard's hat", { hits: ['guard.hat'] }, 5],
    ],
  },
  airport: AIRPORT,
};

// Perugia's rooms, smallest first. at: [x0, x1, z0, z1, lowest floor, highest a head can be]. `play` is the same box; `safe` is where a ball that
// is thrown back to you starts from, kept in the open part of the room so that no wall or ceiling is in the way.
const ROOMS = {
  /* over the houses on both sides of the long stair, and the little bridge between them. Nobody but you gets up here */
  roofs: {
    at: [-9.4, 9, 5.2, 24, 6, 14],
    get safe() {
      return (globalThis.game?.me?.a?.pos.x ?? 5) < -0.6 ? [-8.2, -3.4, 6.4, 8.6] : [2.4, 8, 13.6, 20];
    },
  },
  arch: { at: [-1.6, 1.6, -12.7, -9.1, 1, 9], safe: [-1.2, 1.2, -9.2, -7] },
  landing: { at: [-3.95, 3.95, -9.1, 5.6, -0.4, 9], safe: [-3, 3, -5, 4.5] },
  stair: { at: [-2.6, 1.4, 5.6, 20.5, -4.2, 0.4], safe: [-2, 0.8, 7, 19] },
  lookout: { at: [-9, -1.6, 9.9, 12.5, 0.8, 9], safe: [-2.4, -1.9, 10.4, 12] },
  square: { at: [2.5, 14.5, -28.7, -12.6, 0.8, 9], safe: [3.2, 13.6, -25.8, -13.4] },
  corso: { at: [-11.6, 2.5, -16, -12.6, 0.8, 9], safe: [-10.8, 2, -15.4, -13.2] },
  lane: {
    at: [-11.6, -9, -12.6, 15.4, 0.8, 9],
    /* the bridge house and the washing hang across the lane: a ball must come from your side of them */
    get safe() {
      const z = globalThis.game?.me?.a?.pos.z ?? 0;
      return [-11, -9.6, ...(z < -4.8 ? [-12, -7] : z < 5.5 ? [-2.6, 4.9] : [6.2, 14.8])];
    },
  },
  bend: { at: [-9, 1.4, 20.5, 24, -4.4, 0.4], safe: [-5.6, 0.8, 21.8, 23.4] },
  steep: { at: [-21, -11.6, 12, 14, -4.4, 9], safe: [-20, -12.4, 14.4, 15] },
  terrace: { at: [-21, -9, 14, 24, -4.4, 0.8], safe: [-20, -10, 14.6, 23.2] },
};
// Bangkok: where you can walk, as boxes [x0, x1, z0, z1] that touch. Down in the street: the crossing, the tyre shop, the hump bridge, the lane, the
// water steps, the footbridge up to its gate, the temple yard and its porch. From 4 m up also the roofs and the footbridge between them
const SOI = [
    [-23.7, -15, -14.3, 4.45],
    [-26.4, -23.7, -8.7, -2.7],
    [-22.72, -15.3, 4.45, 12.9],
    [-15, 13.8, -5.15, 4.8],
    [-3.4, 1.6, 4.8, 6.75],
    [11.8, 13, 4.8, 11.3],
    [13.4, 24.02, -7.7, 4.8],
  ],
  SOI_HIGH = [
    ...SOI,
    [-15, 13.4, -12.2, -5.15],
    [-15, -8.65, -18.8, -12.2],
    [-29.75, -23.7, -15.2, 3.75],
    [-24, -14.9, -14.5, -13.2],
    [13.4, 24.02, -8.85, -7.7],
  ];
function stay(p, L) {
  let best = 1e9,
    x = p.x,
    z = p.z;
  for (const [x0, x1, z0, z1] of L) {
    const a = clamp(p.x, x0, x1),
      b = clamp(p.z, z0, z1),
      d = exact.sq(a - p.x) + exact.sq(b - p.z);
    if (d >= best) continue;
    best = d;
    x = a;
    z = b;
    if (!d) return;
  }
  p.x = x;
  p.z = z;
}
/** the roofs the player is on, east or west of the crossing: where a loose ball is handed back, and where that ball starts from */
const LOFTS = [
  { play: [-14.8, 13.2, -12.3, -5.5, 6.1], safe: [-13, 12, -9.5, -6.5] },
  { play: [-14.8, -8.6, -18.8, -12.3, 6.1], safe: [-13, -10, -17, -14] },
  { play: [-29.8, -24.1, -15.2, 4, 5.9], safe: [-28, -25.5, -13, 2.5] },
];
const loft = () => {
  const p = globalThis.game?.me?.a?.pos;
  return p?.y > 5.6
    ? LOFTS.find(({ play: [a, b, c, d] }) => p.x > a - 0.5 && p.x < b + 0.5 && p.z > c && p.z < d + 0.4)
    : null;
};
// Valparaiso: the square, and what can be reached from it. The first box that fits counts, so the steps come before the square. The way down to the quay is the long steps, left of their handrail
const HILL_ROOMS = {
  top: { at: [6.4, 9.1, 3.4, 6.9, -0.6, 9], safe: [6.8, 8.6, 3.6, 6.2] },
  steps: { at: [6.2, 9, 6.9, 28.3, -10.4, 1.6], safe: [6.5, 7.3, 8, 27] },
  square: { at: [-9.2, 9.2, -16, 13.2, -0.6, 9], safe: [-8.6, 8.6, -6.2, 6.4] },
  street: { at: [-17.4, -9.2, -16.6, 35.6, -0.6, 9], safe: [-14.5, -10.2, -15, 34] },
  landing: { at: [3.4, 8.9, 14.6, 18.7, -5.6, -3], safe: [3.8, 7, 15, 18.2] },
  lane: { at: [22, 24.9, -17, 27, -10, 9], safe: [22.6, 24.4, -16, 26] },
  quay: { at: [-4.6, 24.9, 26.8, 42.3, -11, -5], safe: [-3.6, 21.8, 30, 35] },
};
const HILL_DOORS = [
  ['square', [-8.6, -1.5], 'street', [-10, -1.5]],
  ['square', [6, 4.2], 'top', [6.95, 4.6]],
  ['top', [6.95, 6.2], 'steps', [6.95, 7.6]],
  ['steps', [6.95, 27.8], 'quay', [6.95, 29.4]],
  ['quay', [23.4, 28.2], 'lane', [23.4, 26.4]],
];
for (const r of [...Object.values(ROOMS), ...Object.values(HILL_ROOMS)]) r.play = r.at.slice(0, 5);
HILL_ROOMS.top.play = HILL_ROOMS.square.play; /* only a corner of the square, on the way to the steps */
const roomOf = (p, T = UMBRIA) =>
  Object.keys(T.rooms).find((k) => {
    const [x0, x1, z0, z1, y0, y1] = T.rooms[k].at;
    return p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1 && p.y > y0 - 0.1 && p.y < y1;
  });
/** the room the player is in. Nothing in tests, where there is no game: then the whole town counts */
const room = (T = UMBRIA) => (globalThis.game?.me?.a ? T.rooms[roomOf(globalThis.game.me.a.pos, T)] : null);
// Where one room opens into the next: [room, a point just inside it, the other room, a point just inside that]. In a room you walk in a straight line
const DOORS = [
  ['landing', [0, -8.6], 'arch', [0, -9.7]],
  ['arch', [0, -12.2], 'corso', [0, -13.6]],
  ['corso', [2, -14.3], 'square', [3.2, -14.3]],
  ['corso', [-10.3, -13.4], 'lane', [-10.3, -12]],
  ['lane', [-9.6, 11.2], 'lookout', [-8.4, 11.2]],
  ['lane', [-10.8, 13], 'steep', [-12.2, 13]],
  ['steep', [-20.4, 13.2], 'terrace', [-20.2, 14.8]],
  ['terrace', [-9.7, 22.7], 'bend', [-8.3, 22.7]],
  ['bend', [-0.6, 21], 'stair', [-0.6, 20]],
  ['stair', [-0.6, 6.2], 'landing', [-0.6, 5]],
];
const UMBRIA = { rooms: ROOMS, doors: DOORS },
  VALPO = { rooms: HILL_ROOMS, doors: HILL_DOORS };
/** where somebody at `p` should walk next to get to `to`: through the next door on the shortest way, or `to` itself. All are {x, y, z} */
function path(p, to, T = UMBRIA) {
  const goal = roomOf(to, T),
    walk = (at, x, z, been) => {
      if (at === goal) return { l: exact.hypot(to.x - x, to.z - z), next: to };
      let best = null;
      for (const [a, pa, b, pb] of T.doors) {
        const on = at === a ? b : at === b ? a : null,
          q = at === a ? pb : pa;
        if (!on || been.includes(on)) continue;
        const w = walk(on, ...q, [...been, on]),
          l = exact.hypot(q[0] - x, q[1] - z) + (w?.l ?? 1e9);
        if (w && !(best?.l <= l)) best = { l, next: { x: q[0], z: q[1] } };
      }
      return best;
    },
    at = roomOf(p, T);
  return (at && goal && walk(at, p.x, p.z, [at])?.next) || to;
}
// places that are only on this computer. Rooms work as above: give `rooms` and `doors`, and play, safe and the way through doors follow
for (const [id, d] of Object.entries(LOCAL)) {
  const T = { rooms: d.rooms, doors: d.doors };
  for (const r of Object.values(T.rooms)) r.play = r.at.slice(0, 5);
  PLACES[id] = Object.defineProperties(
    { skins: {}, patches: {}, moving: [], grab: [0, -99], drift: () => {}, reach: () => false, danger: () => false },
    Object.getOwnPropertyDescriptors({
      ...d,
      own: 1,
      get play() {
        return room(T)?.play || d.play;
      },
      get safe() {
        return room(T)?.safe || d.safe;
      },
      playAt: (p) => T.rooms[roomOf(p, T)]?.play,
      path: (p, to) => path(p, to, T),
    }),
  );
}
/** every street people can play in, but not the inside of a house (`inside`) or another season of a place (`version`): the towns, and places
 *  that live only on this computer */
export const TOWNS = [
  'valparaiso',
  'bangkok',
  'perugia',
  ...Object.keys(LOCAL).filter((id) => !LOCAL[id].inside && !LOCAL[id].version),
];
// A place can have another season: the snow house in late summer is an entry of its own (rules, dares, light, walls) with `version: 'snowhouse'`.
// To the player, and to every ball, the two are one place. The inside of its house has the same two versions, and `yard` says which garden is outside.
// A save keeps the town in `at` and the version in `season`, a room online has `season` as well: '' or the id of the garden they were in last
const entry = (id) => (typeof id === 'string' && Object.hasOwn(PLACES, id) ? PLACES[id] : null);
/** the place itself, whatever the season. Where balls, marks and memories are */
export const sameAs = (id) => entry(id)?.version || id;
/** the town it belongs to: the garden for a house */
export const townOf = (id) => entry(id)?.inside || sameAs(id);
/** all seasons of a town, the usual one first. Empty: it has only one */
export const versionsOf = (id) => {
  const l = Object.keys(PLACES).filter((q) => PLACES[q].version === id);
  return l.length ? [id, ...l] : [];
};
/** which season a place is in, as the id of that garden. '': it has none, like the mall */
export const seasonOf = (id) => {
  const g = entry(id)?.yard || entry(id)?.inside || id;
  return versionsOf(sameAs(g)).includes(g) ? g : '';
};
/** this town in that season, or as usual */
export const inSeason = (id, season) => (entry(season)?.version === id ? season : id);
/** where a save is, in the season it was in last (new saves start at the snow house on Tandrus Day) */
export const homeOf = (save) => {
  const t = townOf(save.at);
  return TOWNS.includes(t) ? inSeason(t, save.season || (t === 'snowhouse' ? 'wedding' : '')) : 'wedding';
};
/** what the player calls it. A version: 'The snow house: Tandrus Day' */
export const nameOf = (id) =>
  entry(id)?.version && !entry(id).inside ? `${PLACES[entry(id).version].title}: ${entry(id).title}` : entry(id)?.title;
/** the word on the button for one version */
export const seasonName = (id) => PLACES[id].season || PLACES[id].title;
