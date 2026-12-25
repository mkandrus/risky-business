// Who is about in the café quarter. His people, with the faces and clothes he gave them (cities/mexico/people.js), and new
// lines: here they are about balls. A town's locals are as in game/js/locals.js
import { LOCALS as his, OTHERS } from '../../cities/mexico/people.js';
import { STANDS, SEATS } from '../../cities/mexico/plan.js';
const all = [...his, ...OTHERS],
  look = (id) => all.find((q) => q.id === id).look,
  spot = (id) => {
    const q = STANDS.find((s) => s.id === id) || SEATS.find((s) => s.id === id);
    return { at: [+q.x.toFixed(2), 0, +q.z.toFixed(2)], yaw: +q.yaw.toFixed(2) };
  },
  who = (id, name, of, where, o) => ({ id: 'mx-' + id, name, wear: look(of), ...spot(where), ...o });
export const locals = [
  who('beto', 'Don Beto', 'mexico-3', 'sweet-potatoes', {
    returns: ['drawer', 'chimney'],
    does: [
      ['hand', 2.3],
      ['listen', 7],
      ['talk', 6],
    ],
    says: {
      hit: ['That was my ear. It is not for sale.', 'Slower, niño. Everything good is slow.'],
      near: ['The drawer is open!', 'Not over the fire.'],
      clap: ['Ah! That one I would pay to see again.', 'Good. Now eat something.'],
      miss: ['The cart has eaten worse.', 'Low heat, low throw.'],
      hello: ['Sweet potatoes, plantains. Balls I do not serve.', 'Whatever lands in the drawer gets milk on it.'],
      keep: ['Into the apron. It can think about what it did.'],
      back: ['Here. Warm. Do not ask.'],
    },
  }),
  who('lucia', 'Lucía', 'mexico-2', 'flower-seller', {
    does: [
      ['hand', 2.3],
      ['talk', 8, { mood: 'happy' }],
      ['listen', 5],
    ],
    says: {
      hit: ['I am not a flower. Do not try to pollinate me.', 'Right in the apron. Rude.'],
      near: ['The dahlias!', 'Easy, easy, they bruise.'],
      clap: ['Oh, that was pretty. Take a marigold.', 'Look at it go!'],
      miss: ['My mother threw better, and she is eighty.', 'The stall roof likes you, at least.'],
      hello: [
        'The water in the park goes round. What it takes, it mostly keeps.',
        'You look like somebody with a favourite ball.',
      ],
      keep: ['It goes in a bucket with the lilies.'],
      back: ['Here. It smells nicer than before.'],
    },
  }),
  who('tere', 'Tere', 'mexico-tere', 'baker', {
    does: [
      ['talk', 7, { mood: 'happy' }],
      ['hand', 2.3],
      ['f_shake', 2.6],
      ['listen', 5],
    ],
    says: {
      hit: ['I have been up since four. Choose somebody else.', 'Flour everywhere. Thank you.'],
      near: ['Mind the glass!', 'That nearly joined the conchas.'],
      clap: ['Did you hear my bell? Again!', 'A pink one for you. Later.'],
      miss: ['Too much elbow, not enough breakfast.', 'The awning gave you that one back.'],
      hello: [
        'Ring the bell and I come out. Ring it with a ball and I come out faster.',
        'Three colours of shell today.',
      ],
      keep: ['It is round, it is warm, I might ice it.'],
      back: ['Here, before it goes in the oven.'],
    },
  }),
  who('iker', 'Iker', 'mexico-iker', 'waiter', {
    returns: ['tub'],
    does: [
      ['hand', 2.3],
      ['listen', 4],
      ['talk', 6],
    ],
    says: {
      hit: ['Six cups. No spills. One bruise.', 'Sir. Madam. Whatever you are. Please.'],
      near: ['Not the coffee!', 'I moved. You are welcome.'],
      clap: ['On the house. The clap, I mean.', 'Table four saw that. Table four never looks up.'],
      miss: ['I have dropped better than that.', 'Would you like to see the menu instead?'],
      hello: ['Anything in my tub goes to the sink. I do not look.', 'Table by the tree? No? Just throwing things.'],
      keep: ['Lost property. Ask me after my shift.'],
      back: ['Your order.'],
    },
  }),
  who('carmen', 'Doña Carmen', 'mexico-5', 'park-4a', {
    sits: 1,
    does: [
      ['listen', 9],
      ['talk', 6],
      ['', 7],
    ],
    says: {
      hit: ['I was asleep. I am not now.', 'Sixty years on this bench and you pick today.'],
      near: ['Be gentle, dear. I am not.', 'Close. I felt it in my bun.'],
      clap: ['Good. Now I am awake.', 'I have seen that done once, by a boy who married badly.'],
      miss: ['Watch the water. It goes round to the grate.', 'With the wrist, dear.'],
      hello: [
        'The grates are at the far end. Run before it gets there.',
        'Sit. Watch. Then lose it like everybody else.',
      ],
      keep: ['Mine. I am old, you may not argue.'],
      back: ['Take it. It was digging into me.'],
    },
  }),
  who('mateo', 'Mateo', 'mexico-1', 'hopscotch', {
    size: 1,
    does: [
      ['hand', 2.3],
      ['f_shake', 2.6],
      ['listen', 4],
    ],
    says: {
      hit: ['OW. Do it again, I was not ready.', 'That counts as a tag! You are it!'],
      near: ['Whoa!', 'The bus is right there, you know.'],
      clap: ['Show me that!', 'No way. No WAY.'],
      miss: ['My sister can do that. She is seven.', 'You threw it at the bus. The bus keeps things.'],
      hello: [
        'The last square is the sky. Nobody gets the sky.',
        'My uncle lost three balls on that bus. He is a grown man.',
      ],
      keep: ['Finders!'],
      back: ['Fine. Here. I licked it.'],
    },
  }),
  who('ines', 'Inés', 'mexico-4', 'cafe-2a', {
    sits: 1,
    does: [
      ['listen', 8],
      ['talk', 5],
      ['phone', 6],
    ],
    says: {
      hit: ['You have ruined a very good window.', 'Ow. I will have to redraw my face.'],
      near: ['My coffee!', 'That was nine degrees off. I am being kind.'],
      clap: ['Just as I would have drawn it.', 'Hold still, I want to sketch that.'],
      miss: ['The angle was never there.', 'The tower is curved. It does not send things back straight.'],
      hello: [
        'The ice cream shop is from 1934. It has been bouncing things wrong ever since.',
        'I have drawn that awning forty times.',
      ],
      keep: ['Evidence. I am keeping it for the drawing.'],
      back: ['Here. I drew it while I had it.'],
    },
  }),
];
