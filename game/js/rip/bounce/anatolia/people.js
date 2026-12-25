// Who is about in the cave hotels. His people, with the faces and clothes he gave them (cities/anatolia/people.js), and new
// lines: here they are about balls. A town's locals are as in game/js/locals.js
import { LOCALS as his, HERO, OTHERS } from '../../cities/anatolia/people.js';
import { STANDS } from '../../cities/anatolia/plan.js';
const all = [...his, HERO, ...OTHERS],
  look = (id) => all.find((q) => q.id === id).look,
  spot = (id) => {
    const s = STANDS.find((q) => q.id === id);
    return { at: [+s.x.toFixed(2), s.y, +s.z.toFixed(2)], yaw: +s.yaw.toFixed(2) };
  },
  who = (id, name, of, where, o) => ({ id: 'an-' + id, name, wear: look(of), ...spot(where), ...o });
export const locals = [
  who('deniz', 'Deniz', 'anatolia-1', 'practise-corner', {
    does: [
      ['talk', 6],
      ['hand', 2.3],
      ['listen', 5],
    ],
    says: {
      hit: ['Ow! Now I have lost count.', 'That was my glasses side!'],
      near: ['Thirty-one, thirty-two... was that a balloon?', 'Watch the edge. I lost a slipper there.'],
      clap: ['Again! I will count the bounces.', 'That one went up higher than breakfast.'],
      miss: ['It is still there. Probably.', 'Run! The stairs will take it.'],
      hello: [
        'I count the balloons every morning. I never get the same number twice.',
        'Do not throw it over the low wall. The valley does not give things back.',
      ],
      keep: ['I will hold it. I am not going to count it.'],
      back: ['Here. It is exactly one ball.'],
    },
  }),
  who('emre', 'Emre', 'anatolia-2', 'balloon-crew', {
    does: [
      ['listen', 4],
      ['hand', 2.3],
      ['talk', 7],
    ],
    says: {
      hit: ['I have been up since four. I felt that twice.', 'Soft. Like a landing I would be proud of.'],
      near: ['Not at the ropes!', 'Mind the edge. I cannot fly down for it.'],
      clap: ['That is how you go up.', 'Good air in that one.'],
      miss: ['Wind. Always the wind.', 'Pamuk saw where it went. He will not say.'],
      hello: [
        'The basket here stays. The one over the garden goes at sunrise, and it does not ask who is in it.',
        'The machine is over there. Buy one you can bear to see the back of.',
      ],
      keep: ['I will keep it in my pocket, away from the burner.'],
      back: ['Back to you. It was getting ideas about flying.'],
    },
  }),
  who('nermin', 'Nermin', 'anatolia-3', 'breakfast-serve', {
    does: [
      ['hand', 2.3],
      ['talk', 8],
      ['listen', 4],
    ],
    says: {
      hit: ['In my apron! You may as well stay and eat.', 'Child. I am holding hot tea.'],
      near: ['Thirty glasses on that table. I have counted them.', 'Not in the honey.'],
      clap: ['Bravo! More honey for you.', 'My mother would have clapped. She never clapped.'],
      miss: ['Eat something. You throw like you are hungry.', 'Look by the pots. Things go to the pots.'],
      hello: ['Ring the bell and everybody comes. Ring it with a ball and I come first.'],
      keep: ['It can sit by the bread.'],
      back: ['Here. I wiped the jam off.'],
    },
  }),
  who('kerem', 'Kerem', 'anatolia-4', 'potter', {
    does: [
      ['hand', 2.3],
      ['hand', 2.3],
      ['listen', 5],
    ],
    says: {
      hit: ['My hands were in clay. Now my ear is too.', 'I am not a jar.'],
      near: [
        'The wet ones! Please, not the wet ones.',
        'That jar took me a week. Look how it is not broken. Keep it so.',
      ],
      clap: ['Did you hear it ring? I made that note.', 'Fine. You may hit that one again. Gently.'],
      miss: ['Thank you for missing.', 'Every jar in that row is somebody’s birthday present.'],
      hello: ['Three jars at the end are open. Each one says something different. None of them says yes.'],
      keep: ['I will put it in a jar. I will remember which.'],
      back: ['It was in the third jar I tried.'],
    },
  }),
  who('huseyin', 'Hüseyin', 'anatolia-5', 'doves', {
    does: [
      ['listen', 8],
      ['hand', 2.3],
      ['talk', 4],
    ],
    says: {
      hit: ['Slowly. You frighten the birds.', 'My cap has had worse from above.'],
      near: ['She is sitting. Let her sit.', 'Over the wall is a long walk for an old man.'],
      clap: ['Well flown.', 'It came home. Good.'],
      miss: ['Mine do not always come back either. Then they do.', 'Look up. Then look in the holes.'],
      hello: ['There is one over the lamp room who takes things. Grey. Pleased with herself.'],
      keep: ['It can wait with me and the birds.'],
      back: ['Here. No feathers on it. Almost none.'],
    },
  }),
  who('zeynep', 'Zeynep', 'anatolia-hero', 'rail', {
    does: [
      ['talk', 5],
      ['listen', 6],
    ],
    says: {
      hit: ['Straight at me! I like it.', 'You missed the whole valley and found my knee.'],
      near: ['Faster!', 'Ha. The loom nearly had that.'],
      clap: ['Now do it from the roof.', 'That is a throw with somewhere to be.'],
      miss: ['So go down and get it. That is what legs are for.', 'Nobody ever got anything back by looking sad.'],
      hello: ['From up here you can throw at the whole town. From up here the whole town can watch you lose it.'],
      keep: ['I will hold it. I am not promising not to bounce it.'],
      back: ['Catch.'],
    },
  }),
  who('fadime', 'Fadime', 'anatolia-fadime', 'oven', {
    returns: ['tandir'],
    does: [
      ['hand', 2.3],
      ['listen', 6],
      ['talk', 5],
    ],
    says: {
      hit: ['That was my kerchief.', 'I bake here. I do not play goalkeeper.'],
      near: ['The oven is open!', 'My mother never had a ball in her bread.'],
      clap: ['Good. Now wash your hands.', 'That one rose nicely.'],
      miss: ['Cold bread waits. So can you.', 'The floor has a hole in it. I did not put it there for you.'],
      hello: ['There is an oven in the floor by the tall rock. It is hot, and it is not choosy.'],
      keep: ['It can sit on the flour sack.'],
      back: ['Still warm. Do not ask why.'],
    },
  }),
];
