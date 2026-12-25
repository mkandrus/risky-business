// What we put into the alley: the things to land in, to ring, and the places a ball does not come back from. Pure: node draws them too.
import { piece } from '../../cities/kit/build.js';
import { HUE, tone } from '../../cities/kit/draw.js';
import { HUNG } from '../../alley/map.js';
import { make } from '../../../map/core.js';
import { DOC } from '../../alley/map.js';

const WALL = (c, o) => ({ m: 'wall', c, s: null, ...o });
/** something open at the top that a ball can stay in: a wall that rings or thuds, and a floor of its own */
const cup = (out, r, y0, h, c, wall, floor = wall, lip = tone(c, 0.2)) => {
  // prettier-ignore
  out.lathe([0, y0, 0], [[r * 0.82, 0], [r + 0.015, 0.05], [r + 0.015, h], [r + 0.015, h, lip], [r - 0.015, h], [r - 0.015, 0.07, tone(c, -0.35)], [0, 0.07]], WALL(c, { seg: 18 }));
  out.hard({ t: 'cup', c: out.P(0, y0 + h / 2, 0), r, h: h / 2, wall: 0.025 }, { s: wall });
  out.hardBox([0, y0 + 0.035, 0], [r * 1.42, 0.07, r * 1.42], { s: floor });
};
/** a grating with its lid gone: a dark mouth with a few bars left */
const drain = (out, w, d) => {
  out.span([-w / 2, 0, -d / 2], [w / 2, 0.026, d / 2], { m: 'wall', c: '#241f3a', s: 'drain' });
  for (const x of [-w / 2 - 0.03, w / 2 + 0.03])
    out.span([x - 0.035, 0, -d / 2 - 0.05], [x + 0.035, 0.04, d / 2 + 0.05], WALL('#8a8fb5'));
  for (let z = -d / 2; z < d / 2 + 0.01; z += d / 5)
    out.span([-w / 2, 0.02, z - 0.02], [w / 2, 0.045, z + 0.02], WALL('#7b7fa8'));
};
/** a round shape for a thing that moves or is drawn by somebody else, for balls only. Short drums: the throwing sums want a height */
const round = (out, p, r, s) => out.hard({ t: 'cyl', c: out.P(...p), r, h: r * 0.9, airy: 1 }, { s });

/** where his paper lanterns hang: drawn by his layer.js, so a ball needs a shape for each */
function lanterns() {
  const L = DOC.items.flatMap((it, i) => make(it, i).lamps || []);
  return piece('lantern shapes', [0, 0, 0], 0, (out) => {
    for (const q of L) round(out, [q.at[0], q.at[1] - 0.37 * q.k, q.at[2]], 0.17 * q.k, 'lantern');
  });
}

export const items = () => [
  lanterns(),
  // ---------- what his life.js draws, so that a ball feels it ----------
  piece('hung', [0, 0, 0], 0, (out) => {
    const [bx, by, bz] = HUNG.bell;
    out.hard({ t: 'cyl', c: [bx, by - 0.2, bz], r: 0.16, h: 0.17, airy: 1 }, { s: 'hallbell' });
    for (const [x, y, z] of HUNG.chimes) round(out, [x, y - 0.2, z], 0.13, 'chimes');
    const [tx, ty, tz] = HUNG.top;
    out.hard({ t: 'cyl', c: [tx, ty + 0.72, tz], r: 0.97, h: 0.2, airy: 1 }, { s: 'bigtop' });
    out.hard({ t: 'cyl', c: [tx, ty + 0.36, tz], r: 0.3, h: 0.3, airy: 1 }, { s: 'bigtop' });
    round(out, [2.28, 2.16, -3.35], 0.2, 'wallcat');
    round(out, [1.35, 0.17, -6.75], 0.22, 'gardencat');
    round(out, [2.75, 0.98, 16], 0.2, 'lanecat');
  }),

  // ---------- the lane ----------
  // in front of the toy shop: the very first ball, on a post, where the toy seller can see it
  piece('first ball', [1.12, 0, 4.28], 0, (out) => {
    out.lathe([0, 0, 0], [[0.2, 0], [0.2, 0.08], [0.07, 0.12], [0.06, 0.95], [0.14, 1.0], [0.14, 1.04], [0, 1.04]], WALL('#a79aa6', { s: 'stone', seg: 10, as: 'cyl' })); // prettier-ignore
    out.ball([0, 1.15, 0], 0.11, WALL('#ffc933', { seg: 16, rings: 10 }));
    round(out, [0, 1.15, 0], 0.11, 'firstball');
  }),
  // a red mat for whoever is putting a coin in
  piece('machine mat', [0.45, 0, 4.95], 35, (out) => {
    out.span([-0.65, 0, -0.35], [0.65, 0.022, 0.55], WALL(HUE.red2, { s: 'mat' }));
    out.span([-0.55, 0.022, -0.25], [0.55, 0.026, 0.45], WALL(HUE.coral));
  }),
  // the bargain tub: all the balls nobody bought
  piece('bargain tub', [-1.5, 0, 10.25], 0, (out) => {
    cup(out, 0.36, 0, 0.8, '#3f7fc0', 'tub');
    for (const y of [0.18, 0.62])
      out.lathe(
        [0, y, 0],
        [
          [0.385, 0],
          [0.385, 0.05],
        ],
        WALL('#8a8fb5', { seg: 18 }),
      );
  }),
  // a jar of sweets on a stool: small, high and tempting
  piece('sweet jar', [-1.62, 0, 16.35], 0, (out) => {
    out.span([-0.22, 0.72, -0.22], [0.22, 0.78, 0.22], WALL(HUE.cream, { s: 'wood' }));
    for (const x of [-0.15, 0.15])
      for (const z of [-0.15, 0.15]) out.rod([x, 0, z], [x, 0.73, z], 0.022, WALL('#8a5a40'));
    cup(out, 0.19, 0.78, 0.42, '#bfe8ee', 'jar', 'jar', HUE.red);
    for (let i = 0; i < 9; i++)
      out.ball([0.09 * Math.cos(i * 2.4), 0.88 + (i % 3) * 0.035, 0.09 * Math.sin(i * 2.4)], 0.04, WALL([HUE.pink, HUE.butter, HUE.mint][i % 3], { seg: 8, rings: 5 })); // prettier-ignore
  }),
  // Sato's big pot, out in the lane on its own fire
  piece('broth pot', [1.62, 0, 8.45], 0, (out) => {
    out.lathe([0, 0, 0], [[0.3, 0], [0.34, 0.3], [0.28, 0.34], [0, 0.34]], WALL('#a5644e', { s: 'stone', seg: 12, as: 'cyl' })); // prettier-ignore
    out.span([-0.1, 0.06, -0.345], [0.1, 0.2, -0.3], { m: 'glow', c: '#ffb45e', s: null });
    cup(out, 0.3, 0.34, 0.42, '#6d6f96', 'pot', 'broth');
    out.lathe(
      [0, 0.62, 0],
      [
        [0, 0],
        [0.275, 0],
      ],
      WALL('#e8b45a', { seg: 18 }),
    );
    (out.steam ||= []).push([...out.P(0, 0.85, 0), 0.22, 1.8]);
  }),
  // one grating in the whole lane has lost its lid. Two, if you count the one by the bath
  piece('drain south', [1.42, 0, 12.3], 0, (out) => drain(out, 0.8, 1.7)),

  // ---------- the yard ----------
  // the yard floods when it rains, so it has a grating too. Nobody has put it back
  piece('drain yard', [4.55, 0, -1.9], 12, (out) => drain(out, 0.9, 1.7)),
  // the offering box before the hall: slats on top, and no bottom you could reach
  piece('offering box', [9.2, 0, -7.75], 0, (out) => {
    out.span([-0.46, 0, -0.26], [0.46, 0.5, 0.26], WALL('#8a4a3c', { s: 'offeringbox' }));
    for (const x of [-0.46, 0.4]) out.span([x, 0.5, -0.26], [x + 0.06, 0.62, 0.26], WALL('#a35f45', { s: 'offeringbox' })); // prettier-ignore
    for (const z of [-0.26, 0.2]) out.span([-0.46, 0.5, z], [0.46, 0.62, z + 0.06], WALL('#a35f45', { s: 'offeringbox' })); // prettier-ignore
    for (let i = 0; i < 4; i++) out.span([-0.3 + i * 0.2 - 0.025, 0.56, -0.2], [-0.3 + i * 0.2 + 0.025, 0.6, 0.2], WALL('#c9804f')); // prettier-ignore
    out.span([-0.4, 0.5, -0.2], [0.4, 0.52, 0.2], { m: 'wall', c: '#241f3a', s: 'offering' });
  }),
  // the drum for the tournament
  piece('drum', [6.5, 0, -8.15], 0, (out) => {
    for (const x of [-0.3, 0.3]) out.rod([x * 1.5, 0, 0], [x, 0.66, 0], 0.035, WALL('#8a5a40', { s: 'wood' }));
    out.lathe([0, 0.62, 0], [[0, 0], [0.34, 0], [0.42, 0.16], [0.42, 0.44], [0.34, 0.6], [0, 0.6]], WALL(HUE.red2, { seg: 18 })); // prettier-ignore
    out.lathe(
      [0, 1.225, 0],
      [
        [0.3, 0],
        [0, 0.005],
      ],
      WALL(HUE.cream, { seg: 18 }),
    );
    out.hard({ t: 'cyl', c: out.P(0, 0.92, 0), r: 0.4, h: 0.3 }, { s: 'drum' });
  }),
  piece('rain barrel', [11.75, 0, 0.75], 0, (out) => cup(out, 0.36, 0, 0.85, '#8a5a40', 'barrel')),
  // the crown of the big tree: whatever goes in among those leaves may stay there
  piece('tree crown', [11.1, 0, -3.6], 0, (out) => round(out, [0, 5.7, 0], 1.9, 'crown')),

  // ---------- the deck ----------
  piece('washtub', [7.25, 2.9, 5.55], 0, (out) => cup(out, 0.38, 0, 0.62, '#9fb8c8', 'washtub')),
  // a water tank on legs: the highest thing up here that goes bong
  piece('tank', [7.15, 2.9, 2.7], 0, (out) => {
    for (const x of [-0.19, 0.19])
      for (const z of [-0.19, 0.19]) out.rod([x, 0, z], [x, 1.3, z], 0.03, WALL('#6d5a72', { s: 'metal' }));
    out.lathe(
      [0, 0.8, 0],
      [
        [0, 0],
        [0.4, 0],
        [0.4, 0.75],
        [0.12, 0.9],
        [0, 0.9],
      ],
      WALL('#d9a05e', { seg: 16 }),
    );
    out.hard({ t: 'cyl', c: out.P(0, 1.6, 0), r: 0.29, h: 0.3 }, { s: 'tank' });
  }),
  // the skylight of the store room, left open
  piece('hatch', [9.05, 2.9, 3.5], 0, (out) => {
    out.span([-0.45, 0, -0.45], [0.45, 0.02, 0.45], { m: 'wall', c: '#1e1b45', s: 'hatch' });
    for (const x of [-0.5, 0.45]) out.span([x, 0, -0.5], [x + 0.05, 0.06, 0.5], WALL('#d9a05e', { s: 'wood' }));
    for (const z of [-0.5, 0.45]) out.span([-0.45, 0, z], [0.45, 0.06, z + 0.05], WALL('#d9a05e', { s: 'wood' }));
    // the lid, propped up behind
    out.box([0, 0.42, 0.66], [0.95, 0.84, 0.05], WALL('#a9e0e6', { s: 'lid', pitch: -0.3 }));
  }),
  // the frame of the morning glories has a top, and nobody can reach it
  piece('vine top', [11.05, 5.3, 5.4], 0, (out) => out.hardBox([0, 0, 0], [2.5, 0.1, 1.7], { s: 'vine' })),

  // ---------- the upper lane and the bath ----------
  piece('drain north', [4.75, 0, -14.3], 0, (out) => drain(out, 0.75, 1.1)),
  piece('bath bucket', [6.25, 0, -19.55], 0, (out) => cup(out, 0.31, 0, 0.8, '#ffd23f', 'bucket')),
  // milk for after the bath, two crates high
  piece('milk', [2.0, 0, -19.95], 8, (out) => {
    for (const y of [0, 0.34]) out.span([-0.3, y, -0.22], [0.3, y + 0.3, 0.22], WALL(y ? '#3f7fc0' : '#f2552c', { s: 'milk' })); // prettier-ignore
    for (let i = 0; i < 6; i++)
      out.lathe([-0.18 + (i % 3) * 0.18, 0.62, i > 2 ? 0.09 : -0.09], [[0.05, 0], [0.05, 0.13], [0.025, 0.18], [0.03, 0.22], [0, 0.22, HUE.red]], WALL('#fffaf0', { s: 'milk', seg: 8, as: 'cyl' })); // prettier-ignore
  }),
  // a brass wash basin hung up as a gong, for closing time
  piece('basin', [5.55, 0, -19.9], -12, (out) => {
    out.rod([0.5, 0, 0], [0.5, 3.0, 0], 0.045, WALL('#8a5a40', { s: 'wood' }));
    out.rod([0.5, 2.95, 0], [-0.05, 2.95, 0], 0.025, WALL('#8a5a40', { s: 'wood' }));
    out.rod([0, 2.95, 0], [0, 2.72, 0], 0.006, WALL(HUE.navy, { m: 'thin' }));
    out.ball([0, 2.45, 0], 0.01, WALL(HUE.navy));
    out.lathe(
      [0, 2.45, -0.04],
      [
        [0, 0],
        [0.01, 0],
      ],
      WALL('#e0a840', { seg: 6 }),
    );
    const P = (r, z) => Array.from({ length: 20 }, (_, i) => [r * Math.cos((i / 20) * 6.2832), 2.45 + r * Math.sin((i / 20) * 6.2832), z]); // prettier-ignore
    out.prism(P(0.3, 0).map(([x, y]) => [x, y]), -0.03, 0.04, WALL('#e0a840')); // prettier-ignore
    out.poly(P(0.2, 0.045), { m: 'mark', c: '#ffd98a', s: null });
    out.hardBox([0, 2.45, 0.005], [0.52, 0.52, 0.09], { s: 'basin' });
  }),
  // the closed shop's shutter: slats, so it rattles
  piece('shutter slats', [5.9, 0, -16.65], -90, (out) =>
    out.hardBox([-0.42, 1.2, 0.08], [2.55, 2.3, 0.05], { s: 'shutter' }),
  ),
];
