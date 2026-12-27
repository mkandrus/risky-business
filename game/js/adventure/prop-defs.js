// Pure geometric definitions for Adventure Ball Stands and interactive Throwing-Secret props.
// Zero THREE or DOM imports so Node tests (adventure.test.mjs, call.test.mjs) can validate every collider and surface.
import { sameAs } from '../places.js';
import { ROSTER, rosterFor } from './roster.js';

const STAND_SURF = 'adv_stand';

/** rotate local [lx, ly, lz] by yaw around Y and translate by origin [ox, oy, oz] */
export function localToWorld([ox, oy, oz], yaw, [lx, ly, lz]) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return [ox + lx * c + lz * s, oy + ly, oz - lx * s + lz * c];
}

/** build exact colliders for a Ball Stand positioned at [x, y, z] facing yaw */
export function standColliders(at, yaw, s = STAND_SURF) {
  const w = (p) => localToWorld(at, yaw, p);
  return [
    // painted wood counter body
    { t: 'box', s, c: w([0, 0.46, 0]), h: [0.95, 0.46, 0.42], r: [yaw, 0, 0] },
    // counter lip / tabletop
    { t: 'box', s, c: w([0, 0.94, 0.02]), h: [1.02, 0.04, 0.48], r: [yaw, 0, 0] },
    // left and right awning support posts
    { t: 'cyl', s, c: w([-0.86, 1.56, -0.32]), r: 0.045, h: 0.62 },
    { t: 'cyl', s, c: w([0.86, 1.56, -0.32]), r: 0.045, h: 0.62 },
    // striped canvas awning canopy
    { t: 'box', s, c: w([0, 2.26, 0.06]), h: [1.08, 0.08, 0.56], r: [yaw, 0.14, 0] },
    // top signboard
    { t: 'box', s, c: w([0, 2.52, -0.32]), h: [0.84, 0.18, 0.04], r: [yaw, 0, 0] },
  ];
}

/** build exact colliders for one interactive secret prop */
export function propColliders(prop, yOverride) {
  const at = yOverride === undefined ? prop.at : [prop.at[0], yOverride, prop.at[2]];
  const s = prop.surf;
  const yaw = prop.yaw || 0;
  if (prop.kind === 'target') {
    const r = prop.size || 0.3;
    return [{ t: 'box', s, c: [at[0], at[1], at[2]], h: [r, r, 0.05], r: [yaw, 0, 0] }];
  }
  if (prop.kind === 'bell') {
    return [
      { t: 'cyl', s, c: [at[0], at[1], at[2]], r: 0.19, h: 0.21 },
      { t: 'ball', s, c: [at[0], at[1] - 0.18, at[2]], r: 0.08 },
    ];
  }
  if (prop.kind === 'chime') {
    return [{ t: 'cyl', s, c: [at[0], at[1], at[2]], r: 0.16, h: 0.36 }];
  }
  if (prop.kind === 'cup') {
    const r = prop.radius || 0.26,
      h = prop.height || 0.25;
    return [{ t: 'cup', s, c: [at[0], at[1] + h, at[2]], r, h, wall: 0.024 }];
  }
  if (prop.kind === 'icicle') {
    return [{ t: 'cyl', s, c: [at[0], at[1], at[2]], r: 0.14, h: 0.34 }];
  }
  if (prop.kind === 'ring') {
    // 8 rod segments around the rim so balls bounce off the physical hoop and pass cleanly through the center
    const R = prop.radius || 0.46,
      tube = prop.tube || 0.045,
      segs = 8,
      out = [];
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2,
        a1 = ((i + 1) / segs) * Math.PI * 2;
      const p0 = localToWorld(at, yaw, [Math.cos(a0) * R, Math.sin(a0) * R, 0]);
      const p1 = localToWorld(at, yaw, [Math.cos(a1) * R, Math.sin(a1) * R, 0]);
      out.push({ t: 'rod', s, a: p0, b: p1, r: tube });
    }
    return out;
  }
  return [];
}

/** town-specific prop layouts: every surf ID matches roster.js secrets and every label is globally unique */
const PROP_SPECS = {
  valparaiso: [
    {
      key: 'cat1',
      kind: 'target',
      at: [-4.4, 2.1, -6.8],
      yaw: 0.2,
      color: '#ff5a1f',
      accent: '#ffd56b',
      label: 'the first tin cat',
      mat: 'tin',
      risk: 2.5,
    },
    {
      key: 'cat2',
      kind: 'target',
      at: [4.6, 2.4, -7.2],
      yaw: -0.35,
      color: '#3ddbd9',
      accent: '#fffaf0',
      label: 'the second tin cat',
      mat: 'tin',
      risk: 2.5,
    },
    {
      key: 'cat3',
      kind: 'target',
      at: [5.8, 1.9, 10.6],
      yaw: -2.4,
      color: '#ee5a8b',
      accent: '#ffd56b',
      label: 'the third tin cat',
      mat: 'tin',
      risk: 2.8,
    },
    {
      key: 'portbell',
      kind: 'bell',
      at: [5.2, 2.6, 2.2],
      yaw: -1.4,
      color: '#e8b13a',
      accent: '#7b482e',
      label: 'the brass port bell',
      mat: 'bell',
      risk: 3.5,
    },
    {
      key: 'ring',
      kind: 'ring',
      at: [0.4, 2.35, 6.2],
      yaw: 0.15,
      radius: 0.48,
      color: '#3f8fe0',
      accent: '#ffd56b',
      label: 'the blue port ring',
      mat: 'metal',
      risk: 3.2,
    },
    {
      key: 'paintcup',
      kind: 'cup',
      at: [-7.4, 0, 8.2],
      yaw: 0,
      radius: 0.27,
      height: 0.24,
      ground: true,
      color: '#ffd23f',
      accent: '#f2552c',
      label: 'the yellow paint tin',
      mat: 'tin',
      risk: 3.5,
    },
  ],
  bangkok: [
    {
      key: 'chime1',
      kind: 'chime',
      at: [-4.2, 2.6, -4.2],
      yaw: 0.1,
      color: '#ee5a8b',
      accent: '#8fe3cf',
      label: 'the pink soi chime',
      mat: 'bell',
      risk: 2.8,
    },
    {
      key: 'chime2',
      kind: 'chime',
      at: [8.6, 2.5, -4.0],
      yaw: -0.2,
      color: '#8fe3cf',
      accent: '#ffd56b',
      label: 'the mint soi chime',
      mat: 'bell',
      risk: 2.8,
    },
    {
      key: 'chime3',
      kind: 'chime',
      at: [18.8, 2.4, -4.8],
      yaw: -0.4,
      color: '#ffd56b',
      accent: '#ee5a8b',
      label: 'the temple yard chime',
      mat: 'bell',
      risk: 3.0,
    },
    {
      key: 'canalbell',
      kind: 'bell',
      at: [3.8, 2.4, 4.1],
      yaw: 3.1,
      color: '#f7a63f',
      accent: '#2a2438',
      label: 'the canal brass bell',
      mat: 'bell',
      risk: 3.5,
    },
    {
      key: 'ring',
      kind: 'ring',
      at: [16.2, 2.3, 2.4],
      yaw: 0.9,
      radius: 0.48,
      color: '#ffd23f',
      accent: '#ee5a8b',
      label: 'the gold temple ring',
      mat: 'metal',
      risk: 3.2,
    },
    {
      key: 'urn',
      kind: 'cup',
      at: [10.4, 0, 3.6],
      yaw: 0,
      radius: 0.27,
      height: 0.26,
      ground: true,
      color: '#3f7fb0',
      accent: '#8fe3cf',
      label: 'the blue night urn',
      mat: 'plaster',
      risk: 3.5,
    },
  ],
  alley: [
    {
      key: 'plate1',
      kind: 'target',
      at: [-1.6, 2.2, 13.6],
      yaw: 1.5,
      color: '#e2413a',
      accent: '#fffaf0',
      label: 'the lane festival plate',
      mat: 'wood',
      risk: 2.5,
    },
    {
      key: 'plate2',
      kind: 'target',
      at: [6.8, 2.4, -1.2],
      yaw: -1.3,
      color: '#ffd23f',
      accent: '#e2413a',
      label: 'the yard festival plate',
      mat: 'wood',
      risk: 2.5,
    },
    {
      key: 'plate3',
      kind: 'target',
      at: [5.8, 2.2, -14.2],
      yaw: -1.7,
      color: '#8fe3cf',
      accent: '#1e1b45',
      label: 'the bath festival plate',
      mat: 'wood',
      risk: 2.8,
    },
    {
      key: 'bell',
      kind: 'bell',
      at: [1.4, 2.6, 12.2],
      yaw: -1.5,
      color: '#e8b13a',
      accent: '#8a5a34',
      label: 'the hanging alley bell',
      mat: 'bell',
      risk: 3.5,
    },
    {
      key: 'ring',
      kind: 'ring',
      at: [4.2, 2.3, -3.2],
      yaw: 0.4,
      radius: 0.46,
      color: '#e2413a',
      accent: '#ffd56b',
      label: 'the shrine brass ring',
      mat: 'metal',
      risk: 3.2,
    },
    {
      key: 'tub',
      kind: 'cup',
      at: [6.4, 0, -16.8],
      yaw: 0,
      radius: 0.27,
      height: 0.23,
      ground: true,
      color: '#d4a36a',
      accent: '#8a5a34',
      label: 'the hinoki bath tub',
      mat: 'wood',
      risk: 3.5,
    },
  ],
  mexico: [
    {
      key: 'plate1',
      kind: 'target',
      at: [-4.6, 2.3, 3.8],
      yaw: 0.8,
      color: '#ee5a8b',
      accent: '#ffd23f',
      label: 'the west park plate',
      mat: 'plaster',
      risk: 2.5,
    },
    {
      key: 'plate2',
      kind: 'target',
      at: [6.4, 2.4, -3.2],
      yaw: -0.9,
      color: '#2a9d8f',
      accent: '#fffaf0',
      label: 'the east park plate',
      mat: 'plaster',
      risk: 2.5,
    },
    {
      key: 'plate3',
      kind: 'target',
      at: [-16.2, 2.2, 1.6],
      yaw: 1.2,
      color: '#ffd23f',
      accent: '#e2413a',
      label: 'the patio folk plate',
      mat: 'plaster',
      risk: 2.8,
    },
    {
      key: 'chime',
      kind: 'chime',
      at: [-2.8, 2.6, -13.4],
      yaw: 0.2,
      color: '#f7a63f',
      accent: '#2a9d8f',
      label: 'the north park chime',
      mat: 'bell',
      risk: 3.5,
    },
    {
      key: 'ring',
      kind: 'ring',
      at: [0.0, 2.5, 6.2],
      yaw: 0,
      radius: 0.48,
      color: '#2a9d8f',
      accent: '#ffd23f',
      label: 'the wrought-iron ring',
      mat: 'metal',
      risk: 3.2,
    },
    {
      key: 'pot',
      kind: 'cup',
      at: [8.8, 0, 2.6],
      yaw: 0,
      radius: 0.27,
      height: 0.25,
      ground: true,
      color: '#c95a38',
      accent: '#ffd23f',
      label: 'the marigold clay pot',
      mat: 'plaster',
      risk: 3.5,
    },
  ],
  perugia: [
    {
      key: 'plate1',
      kind: 'target',
      at: [2.4, 2.4, -7.2],
      yaw: -0.4,
      color: '#5b8cff',
      accent: '#ffd56b',
      label: 'the arch ceramic plate',
      mat: 'plaster',
      risk: 2.6,
    },
    {
      key: 'plate2',
      kind: 'target',
      at: [8.2, 3.4, -15.4],
      yaw: -0.5,
      color: '#e8b13a',
      accent: '#2b2e38',
      label: 'the piazza ceramic plate',
      mat: 'plaster',
      risk: 2.8,
    },
    {
      key: 'plate3',
      kind: 'target',
      at: [-14.5, -1.8, 18.2],
      yaw: 0.9,
      color: '#c5342f',
      accent: '#fff1d6',
      label: 'the terrace ceramic plate',
      mat: 'plaster',
      risk: 2.8,
    },
    {
      key: 'bell',
      kind: 'bell',
      at: [-1.8, 2.6, -7.8],
      yaw: 0.3,
      color: '#c9a36a',
      accent: '#4a4038',
      label: 'the iron arch bell',
      mat: 'bell',
      risk: 3.6,
    },
    {
      key: 'ring',
      kind: 'ring',
      at: [0.0, 2.5, -10.4],
      yaw: 0,
      radius: 0.48,
      color: '#5d4a3a',
      accent: '#ffd56b',
      label: 'the vault iron ring',
      mat: 'metal',
      risk: 3.4,
    },
  ],
  malibu: [
    {
      key: 'fin1',
      kind: 'target',
      at: [2.4, 2.2, -3.6],
      yaw: -0.2,
      color: '#3ddbd9',
      accent: '#ffd23f',
      label: 'the boardwalk surf fin',
      mat: 'wood',
      risk: 2.6,
    },
    {
      key: 'fin2',
      kind: 'target',
      at: [11.2, 2.2, 3.8],
      yaw: -1.1,
      color: '#ff5a1f',
      accent: '#fffaf0',
      label: 'the yard surf fin',
      mat: 'wood',
      risk: 2.6,
    },
    {
      key: 'fin3',
      kind: 'target',
      at: [-10.4, 2.1, -3.5],
      yaw: 1.2,
      color: '#ffd23f',
      accent: '#3f4bd1',
      label: 'the cove surf fin',
      mat: 'wood',
      risk: 2.8,
    },
    {
      key: 'surfbell',
      kind: 'bell',
      at: [4.4, 2.5, -5.8],
      yaw: -0.6,
      color: '#e8b13a',
      accent: '#3ddbd9',
      label: 'the hanging surf bell',
      mat: 'bell',
      risk: 3.6,
    },
    {
      key: 'ring',
      kind: 'ring',
      at: [0.8, 2.4, -2.0],
      yaw: 0.2,
      radius: 0.48,
      color: '#ff5a1f',
      accent: '#fffaf0',
      label: 'the orange life-ring',
      mat: 'plastic',
      risk: 3.3,
    },
    {
      key: 'pail',
      kind: 'cup',
      at: [8.8, 0, 5.4],
      yaw: 0,
      radius: 0.27,
      height: 0.24,
      ground: true,
      color: '#9ab0bf',
      accent: '#3ddbd9',
      label: 'the driftwood beach pail',
      mat: 'tin',
      risk: 3.5,
    },
  ],
  orem: [
    {
      key: 'star1',
      kind: 'target',
      at: [-5.2, 2.5, 2.8],
      yaw: 0.7,
      color: '#5b8cff',
      accent: '#ffd23f',
      label: 'the west atrium star',
      mat: 'plastic',
      risk: 2.6,
    },
    {
      key: 'star2',
      kind: 'target',
      at: [4.8, 2.6, -4.4],
      yaw: -0.7,
      color: '#ff5fa8',
      accent: '#fffaf0',
      label: 'the north atrium star',
      mat: 'plastic',
      risk: 2.6,
    },
    {
      key: 'star3',
      kind: 'target',
      at: [14.2, 2.5, -2.6],
      yaw: -1.5,
      color: '#8fe3cf',
      accent: '#1e1b45',
      label: 'the food court star',
      mat: 'plastic',
      risk: 2.8,
    },
    {
      key: 'chime',
      kind: 'chime',
      at: [-13.4, 2.7, -1.2],
      yaw: 1.4,
      color: '#ffd23f',
      accent: '#5b8cff',
      label: 'the red rock chime',
      mat: 'bell',
      risk: 3.5,
    },
    {
      key: 'ring',
      kind: 'ring',
      at: [0.0, 2.6, 6.8],
      yaw: 0,
      radius: 0.48,
      color: '#e8b13a',
      accent: '#ff5fa8',
      label: 'the brass atrium ring',
      mat: 'metal',
      risk: 3.3,
    },
    {
      key: 'tin',
      kind: 'cup',
      at: [13.8, 0, 2.2],
      yaw: 0,
      radius: 0.27,
      height: 0.24,
      ground: true,
      color: '#d47c45',
      accent: '#ffd56b',
      label: 'the copper sugar tin',
      mat: 'tin',
      risk: 3.5,
    },
  ],
  snowhouse: [
    {
      key: 'mit1',
      kind: 'target',
      at: [-13.5, 2.3, -10.5],
      yaw: 0.3,
      color: '#c8262c',
      accent: '#fffaf0',
      label: 'the driveway mitten',
      mat: 'wood',
      risk: 2.6,
    },
    {
      key: 'mit2',
      kind: 'target',
      at: [22.8, 2.4, 5.2],
      yaw: -1.1,
      color: '#2a9d8f',
      accent: '#ffd56b',
      label: 'the lawn mitten',
      mat: 'wood',
      risk: 2.8,
    },
    {
      key: 'mit3',
      kind: 'target',
      at: [-4.8, 0.2, 13.8],
      yaw: 0.5,
      color: '#f2b134',
      accent: '#c8262c',
      label: 'the backyard mitten',
      mat: 'wood',
      risk: 2.8,
    },
    {
      key: 'bell',
      kind: 'bell',
      at: [-10.2, 2.7, -9.4],
      yaw: 0.4,
      color: '#e8b13a',
      accent: '#c8262c',
      label: 'the hanging porch bell',
      mat: 'bell',
      risk: 3.6,
    },
    {
      key: 'ring',
      kind: 'ring',
      at: [-11.2, 2.5, -16.8],
      yaw: 0.2,
      radius: 0.48,
      color: '#c8262c',
      accent: '#fffaf0',
      label: 'the red winter ring',
      mat: 'metal',
      risk: 3.3,
    },
    {
      key: 'bucket',
      kind: 'cup',
      at: [12.8, 0, 13.2],
      yaw: 0,
      radius: 0.28,
      height: 0.25,
      ground: true,
      color: '#8f98a6',
      accent: '#c8262c',
      label: 'the fire ash bucket',
      mat: 'tin',
      risk: 3.5,
    },
    {
      key: 'icicle',
      kind: 'icicle',
      at: [-5.96, 2.75, -9.56],
      yaw: 0.78,
      color: '#bfefff',
      accent: '#ffffff',
      label: 'the hidden icicle',
      mat: 'glass',
      risk: 4.0,
      seasonToggle: true,
    },
  ],
  anatolia: [
    {
      key: 'tile1',
      kind: 'target',
      at: [9.2, 3.2, 2.4],
      yaw: 0.8,
      color: '#2fa9ad',
      accent: '#ffd23f',
      label: 'the arrival cave tile',
      mat: 'plaster',
      risk: 2.8,
    },
    {
      key: 'tile2',
      kind: 'target',
      at: [-3.2, 2.4, 4.2],
      yaw: -0.4,
      color: '#e8602c',
      accent: '#fffaf0',
      label: 'the bowl cave tile',
      mat: 'plaster',
      risk: 2.8,
    },
    {
      key: 'tile3',
      kind: 'target',
      at: [-11.8, 4.3, 2.8],
      yaw: 1.1,
      color: '#ffd23f',
      accent: '#2fa9ad',
      label: 'the terrace cave tile',
      mat: 'plaster',
      risk: 3.0,
    },
    {
      key: 'chime',
      kind: 'chime',
      at: [5.2, 3.2, -1.6],
      yaw: -0.5,
      color: '#d47c45',
      accent: '#ffd23f',
      label: 'the ridge copper chime',
      mat: 'bell',
      risk: 3.8,
    },
    {
      key: 'ring',
      kind: 'ring',
      at: [12.4, 3.4, 0.8],
      yaw: -0.7,
      radius: 0.48,
      color: '#ffd23f',
      accent: '#e8602c',
      label: 'the gilded sunrise ring',
      mat: 'metal',
      risk: 3.5,
    },
  ],
};

/**
 * Returns pure stand + secret prop specs, physics colliders, and surface definitions for `townId`.
 * Safe to run in Node without Three.js or DOM.
 */
export function propsFor(townId) {
  const id = sameAs(townId || '');
  const r = rosterFor(townId || '') || ROSTER[id];
  if (!r) return { stand: null, props: [], colliders: [], surfs: {} };

  const stand = {
    ...r.stand,
    surf: STAND_SURF,
    townId: id,
    ground: true,
  };

  const surfs = {
    [STAND_SURF]: { label: 'the ball stand', mat: 'wood', call: true, risk: 1.5 },
  };
  const colliders = [...standColliders(stand.at, stand.yaw, STAND_SURF)];
  const props = [];

  for (const raw of PROP_SPECS[id] || []) {
    const surf = `adv_${id}_${raw.key}`;
    const prop = { ...raw, surf, townId: id };
    props.push(prop);
    surfs[surf] = {
      label: prop.label,
      mat: prop.mat || 'metal',
      call: true,
      risk: prop.risk || 3.0,
    };
    colliders.push(...propColliders(prop));
  }

  return { stand, props, colliders, surfs };
}
