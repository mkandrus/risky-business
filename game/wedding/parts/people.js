// Who is at the wedding: the game's own cast (js/cast/index.js), everybody once, and nobody invented. They are the same bodies as when you play
// them. Whoever is being played, by you, by a friend, or by the two kids who come along, is not standing in the yard as well.
//   guest('p13', { at: [x, y, z], yaw, does, says, mood, sits })      the fields: LOCALS in js/locals.js
//     yaw 0 looks to +z (away from the street). does: [clip, seconds]. Nobody walks: online everybody has to find them at the same spot
//     clips, js/moves.js and data/moves_locals.json: w_dance w_groove w_clap w_one w_two w_dab hop f_wave f_fold idle_guard idle_you talk listen sing
//       phone drive cast hand guitar water kick cross. Sitting: sits: 1 with sit or sittalk, and something to sit on under them
// What one costs: docs/levels/wedding.md
import { CAST } from '../../js/cast/index.js';
export function guest(id, o) {
  const p = CAST.find((q) => q.id === id);
  if (!p) throw new Error('nobody in the cast is called ' + id);
  return {
    id: 'guest-' + id,
    name: p.name,
    wear: p.look, // body, clothes and height as in their own file
    gone: (g) => g.kids.some((k) => k.who?.id === id),
    yaw: 0,
    does: [['idle_you', 9]],
    ...o,
  };
}
export const locals = [
  guest('p13', {
    at: [15.9, 0, 14.6],
    yaw: -2.5,
    mood: 'happy',
    does: [
      ['w_dance', 9],
      ['w_groove', 7],
      ['w_clap', 2.4],
    ],
    says: {
      hello: ['Come and dance. Put the ball down for one song. Or bring it.'],
      hit: ['Hey! I was in the middle of a turn.'],
      near: ['Whoa, that went past my ear.'],
      clap: ['Did everybody see that?'],
      miss: ['Doesn’t matter. Listen to this song instead.'],
      keep: ['I’m holding on to this until the song is over.'],
      back: ['Here, song’s over.'],
    },
  }),
];
