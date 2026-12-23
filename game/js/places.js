// What makes each street itself: where you can stand, where a ball gets lost, who shouts at you.
import { damp, clamp } from './util.js';
export const PLACES = {
  valparaiso: {
    title: 'Valparaíso',
    skins: {
      yellow: 'ribbed',
      blue: 'ribbed',
      shutter: 'slats',
      ochre: 'brick',
      quay: 'cobble',
      roofs: 'tiles',
      road: 'asphalt',
      barrier: 'rough',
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
    play: [-9.2, 9.2, -16, 13.2, -0.6],
    deepY: -9.4,
    bounds: [30, 46],
    safe: [-16, 9, -16, 34],
    walk: (p) => {
      p.z = clamp(p.z, -16.6, 35.6);
      p.x = clamp(p.x, -17.2, 24);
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
    ],
    sunBox: [-8, 8, -9, 30],
    where: 'The machine is on your right, by the brick house.',
    help: ['Neighbour', '¡Cuidado, cabros! Here.'],
    ride: {
      bus: ['left on the 802', 'It rode off on the roof, down past the port. Somebody will find it.', 'z', 40],
      larder: [
        'went in the empanadas',
        'Through the hatch and into the kitchen of the snack stand. Rosa has not noticed. Somebody is going to bite it at lunch.',
        'z',
        9,
        (s) => s.x < 0.93 && s.x > -0.5 && s.y > 0.9 && s.y < 2.2 && s.z > 9.8 && s.z < 12.2,
      ],
    },
    moving: ['bus', 'ascensor'],
    sea: 'the sea',
    dash: 'Run down the steps!',
    reach: (s) => s.z < 37.5,
    lost: ['is at sea', 'The current took it out between the ships. It floats. It always floated.'],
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
    trip: 'Night flight to Bangkok',
    blurb:
      'A wet lane beside a canal, just after dark. Neon, noodles, a temple yard full of bells, and black water one bad bounce away.',
    expo: 2.1,
    seaY: -1.55,
    night: 1,
    play: [-14.6, 23.6, -5.3, 4.5, -0.3],
    deepY: -1.4,
    bounds: [36, 32],
    safe: [-14, 22, -3, 4],
    /* the crossing between its two barriers, the hump bridge, the lane, the footbridge up to its gate, the temple yard and its porch */
    walk: (p) => {
      const shop = p.z > -8.7 && p.z < -2.7; /* the tyre shop is open: you can walk in */
      p.x = clamp(p.x, shop ? -26.4 : -23.7, 23.9);
      if (p.x < -14.7) {
        p.z = clamp(p.z, -14.3, 12.9);
        if (p.z > 4.75 || p.z < -5.15) p.x = Math.min(p.x, -15);
      } else if (p.x > 13.75) p.z = clamp(p.z, -7.7, 4.75);
      else if (p.z > 4.75 && p.x > 9) {
        p.x = clamp(p.x, 11.75, 13.0);
        p.z = Math.min(p.z, 11.3);
      } else if (p.z > 4.75 && p.x > -3.7 && p.x < 1.9) {
        p.x = clamp(p.x, -3.4, 1.6);
        p.z = Math.min(p.z, 7);
      } else p.z = clamp(p.z, -5.15, 4.75);
    },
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
    where: 'The machine is under the pink sign.',
    help: ['Noodle auntie', 'ระวังหน่อยลูก! Here, take it.'],
    ride: {
      tuk: ['left in a tuk-tuk', 'It is somewhere on Sukhumvit by now, seeing everything.', 'z', 27],
      boat: [
        'took the longtail',
        'It sat down in the boat like it had a ticket. Off down the canal, all the way to the river.',
        'x',
        27,
      ],
      pond: [
        'belongs to the temple turtles',
        'It sank between the lily pads and a turtle sat on it. She looks comfortable. She looks like she has always had it.',
        'x',
        14,
        (s) => Math.hypot(s.vx, s.vy, s.vz) < 1.2,
      ],
    },
    moving: ['tuk', 'boat'],
    sea: 'the canal',
    dash: 'Get to the water steps!',
    reach: (s) => Math.abs(s.x) < 15,
    lost: [
      'went down the canal',
      'Past the temples, under the bridges, out to the big river. It floats. It always floated.',
    ],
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
      ['b6', 'Off the hotel, off the canal ledge', { hits: ['hotel', 'ledge'] }, 2],
      ['b7', 'Off the longtail boat as it goes by', { hits: ['boat'] }, 4],
      ['b8', 'Bang the temple gong', { hits: ['bell'] }, 4],
      ['b9', 'Off an exclamation mark', { hits: ['shutter.bang'] }, 2],
      ['b10', 'Off the L in HOTEL', { hits: ['hsign.l'] }, 3],
      ['b11', 'Into the neon noodle bowl and out again', { hits: ['sign.bowl'] }, 4],
      ['b12', 'Ring a temple bell', { hits: ['chime'] }, 2],
      ['b13', "Off the elephant's trunk", { hits: ['elephant.trunk'] }, 3],
      ['b14', 'Into the open dragon jar', { hits: [], into: 'bigjar' }, 2],
      ['b15', 'Feed the catfish: into the takraw hoop', { hits: [], into: 'hoop' }, 3],
      ['b16', "Off the catfish's eye", { hits: ['catfish.eye'] }, 2],
      ['b17', "Off the fruit boat's parasol", { hits: ['sampan.parasol'] }, 4],
    ],
  },
  perugia: {
    wip: 1 /* unfinished: only listed when the address ends in ?wip */,
    title: 'Perugia',
    skins: {},
    patches: {},
    scout: 'juno',
    from: 'Perugia, Italy',
    trip: 'Train to Perugia',
    blurb:
      'A stone landing inside Via Scura. The arch above, the long stair below, and a cat who keeps what it catches.',
    expo: 1.8,
    seaY: -60 /* no water here. A ball leaves by the stair, the drain or the cat: see ride */,
    play: [-3.95, 3.95, -9.1, 5.6, -0.4],
    deepY: -0.4,
    bounds: [14, 30],
    safe: [-3, 3, -5, 4.5],
    walk: (p) => {
      p.z = clamp(p.z, -15.6, 21.2);
      p.x = clamp(p.x, -8.6, 8.6);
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
    disp: [3.6, 0, 4.7, -Math.PI / 2],
    tunes: [0, 6.6, -9],
    look: Math.PI,
    title_: [
      [1.3, 1.1, 4.9],
      [-0.3, 2.6, -6],
    ],
    sunBox: [-4, 4, -13, 16],
    where: 'The machine is on the landing, by the corner house.',
    help: ['Somebody upstairs', 'Attento! Here you go.'],
    /* how a ball leaves for good: [title, what happened, axis, how far along it, and (optional) one more thing that must be true] */
    ride: {
      steps: [
        'went down the long stair',
        'Twenty-eight steps, round the bend, and off into the dark part of Perugia. You could hear it for quite a while.',
        'z',
        21.5,
        (s) => s.z > 0,
      ],
      drain: [
        'went down the drain',
        'One plop, a long way down. These drains are older than most countries. It is somewhere under the town now.',
        'y',
        1.2,
        (s) => s.y < 0,
      ],
      cat: [
        'belongs to the cat now',
        'It rolled up against a paw. The paw closed. The cat looked at you the whole time.',
        'x',
        2.6,
        (s) => Math.hypot(s.vx, s.vy, s.vz) < 1.6,
      ],
    },
    moving: [],
    sea: 'the bottom of the stair',
    dash: 'Run down the stair!',
    reach: () => false,
    lost: ['is gone', 'Nobody saw where it went.'],
    grab: [0, -99],
    drift: () => {},
    danger: (s) => s.z > 5.6 && s.y < 1 && s.vz > 0.5,
    dares: [
      ['vs1', 'Off the big arch', { hits: ['arch'] }, 1],
      ['vs2', 'Off the green shutters', { hits: ['shutter'] }, 1],
      ['vs3', 'Into the stone basin', { hits: [], into: 'basin' }, 1],
      ['vs4', 'Off the flying arch', { hits: ['flying'] }, 2],
      ['vs5', 'Off the bar awning', { hits: ['awning'] }, 2],
      ['vs6', 'Through the arch and back, off the Corso', { hits: ['corso'] }, 3],
      ['vs7', 'Off the lantern', { hits: ['lantern'] }, 3],
      ['vs8', 'Ring the wall bell', { hits: ['bell'] }, 4],
      ['vs9', 'Off the glass of the lantern', { hits: ['lantern.glass'] }, 3],
      ['vs10', 'Off the keystone of the big arch', { hits: ['arch.key'] }, 2],
    ],
  },
  chapel: {
    title: 'Rome',
    skins: { ground: 'marble', screen: 'marble', altar: 'marble', choir: 'wood' },
    patches: { ground: [[-5.3, 18.7, 5.3, 28, 'pave']] },
    from: 'Rome, Italy',
    blurb:
      'The Sistine Chapel. Guards, gold rings, and a strict rule about throwing. A ball you leave here stays for good.',
    trip: 'Night train to Rome',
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
    help: ['Juno', 'Psst. Here. Quietly.'],
    ride: {
      laundry: [
        'went out with the washing',
        'Sixty degrees, two hours, with forty pairs of striped socks. Somewhere in this city is a very clean ball.',
        'z',
        18.7,
        (s) => s.y < 0.42 /* it is in the basket, not on the rim */,
      ],
    },
    moving: [],
    sea: 'the floor',
    lost: ['is gone', ''],
    grab: [0, -99],
    drift: () => {},
    danger: () => false,
    /* a throw that a guard sees never counts here: see chapel.js */
    dares: [
      ['r1', 'Off a tapestry, without a sound', { hits: ['tapestry'] }, 1],
      ['r2', "Into the restorer's plaster tub", { hits: [], into: 'tub' }, 2],
      ['r3', "Off the guards' washing, before the basket gets it", { hits: ['washing'] }, 2],
      ['r4', 'Off the NO BALLS sign', { hits: ['sign'] }, 2],
      ['r5', 'Ring the organ pipes and get away with it', { hits: ['organ'] }, 3],
      ['r6', "Off a guard's hat, before he sees it", { hits: ['guard.hat'] }, 5],
    ],
  },
};
