// The rules of a ride. They hold in every city and never name anybody: a goal asks for TAGS, and whoever has them that day gets the part.
// needs: 'asleep' has the tag, '!asleep' hasn't, 'open|round' has either. Tags come from the person, what they are doing and what they carry.

export const LEGS = 4; /* stretches between stops */
export const FAIR = 2; /* a goal stays possible for at least this many legs, or it isn't given */

/** how far the guard looks up and what you get away with. 1: miles away, 5: has heard about you */
export const ATTENTION = [
  null,
  { word: 'miles away', looks: 12, hears: 0.4, strikes: 4 },
  { word: 'half there', looks: 9, hears: 0.7, strikes: 3 },
  { word: 'on duty', looks: 7, hears: 1, strikes: 3 },
  { word: 'sharp', looks: 5, hears: 1.3, strikes: 2 },
  { word: 'has heard about you', looks: 3.5, hears: 1.6, strikes: 2 },
];

export const fits = (tags, needs) =>
  needs.split(' ').every((n) => (n[0] === '!' ? !tags.includes(n.slice(1)) : n.split('|').some((t) => tags.includes(t))));

// a, b: who is needed. leg: something the ride must do while they are aboard. guard: attentiveness it makes sense for. helps: what makes a good moment.
// staffed: needs a guard who is really there, not a voice. loses: its own ending already costs you the ball, and this is where it goes.
// twist: the same goal turns out differently when the person also has another tag. The first that fits replaces those texts. Most of the jokes live here.
// In the texts: c.a and c.b are names, c.G the guard, c.hat what the guard wears, c.ride 'bus', c.of('a','open') the thing of a's with that tag.
export const RULES = [
  { id: 'wake', a: 'asleep', b: 'loud !asleep', cheek: 3, helps: ['dark'],
    title: (c) => `Wake ${c.a} with ${c.b}'s ${c.of('b', 'loud')}.`,
    how: (c) => `One hard shot off the ${c.of('b', 'loud')}. Be admiring the view, empty-handed, before ${c.a} has both eyes open.`,
    wrong: (c) => `Everybody jumps except you. ${c.G} notices who didn't jump.`,
    twist: [
      ['stern', { title: (c) => `Wake ${c.a} with ${c.b}'s ${c.of('b', 'loud')}. ${c.a} was not asleep.`, wrong: (c) => `${c.a} was resting their eyes, and tells ${c.G} so, and tells ${c.G} who interrupted.` }],
      ['animal', { wrong: () => `One ear goes up. Only the ear. It turns, slowly, and points at you.` }],
    ] },
  { id: 'lull', a: 'asleep', cheek: 2, helps: ['loud'],
    title: (c) => `Eight bounces beside ${c.a}'s ear. No waking.`,
    how: () => `The nonchalant bounce, soft and even. Closer to the ear pays more.`,
    wrong: (c) => `Miss one beat and ${c.a} wakes up, takes the ball for a pillow, and goes back to sleep on it.`,
    twist: [
      ['animal', { title: (c) => `Eight bounces beside ${c.a}, who has never let a ball go by in their life.`, wrong: () => `One eye opens. You have company for the rest of the ride.` }],
      ['standing', { title: (c) => `Bounce once all the way round ${c.a}, who is asleep standing up.`, how: (c) => `Eight soft bounces make a circle. The last three are the ones ${c.G} can see.` }],
      ['stern', { wrong: (c) => `${c.a} wakes, says nothing, and pats the seat beside them. You sit there now.` }],
    ] },
  { id: 'blame', staffed: 1, a: 'suspect !asleep', cheek: 4, helps: ['dark', 'jolt'],
    title: (c) => `Get ${c.a} told off for your ball.`,
    how: (c) => `Off ${c.G}'s ${c.hat}, back to your hand, into your pocket. Then stand behind ${c.a} and look let down.`,
    wrong: (c) => `${c.a} points at you. With the whole arm.`,
    twist: [
      ['kind', { title: (c) => `Get ${c.a}, who has only ever been nice, told off for your ball.`, wrong: (c) => `It works. ${c.a} says sorry, says it was theirs, and winks at you. You have to live with that.` }],
      ['phone', { wrong: (c) => `${c.a} describes you to the phone, in detail. The phone would like a word with your mother.` }],
      ['asleep|music', { wrong: (c) => `${c.a} can prove it: both hands were busy, and half the ${c.ride} was watching them.` }],
    ] },
  { id: 'lodge', loses: 'office', a: 'open', cheek: 3, helps: ['jolt'],
    title: (c) => `Let the ball ride one whole stop in ${c.a}'s ${c.of('a', 'open')}.`,
    how: () => `A soft lob in. Wait for the doors to open and close. Then fish it out while they look elsewhere.`,
    wrong: (c) => `${c.off ? `${c.a} gets off at ${c.off}` : `${c.a} moves down the ${c.ride}`}, and so does your ball. Neither of them knows.`,
    twist: [
      ['music loud', { title: (c) => `Let the ball ride one whole stop in ${c.a}'s ${c.of('a', 'open')}, music and all.`, wrong: () => `The low notes go missing. Then the ball comes out, on the high one.` }],
      ['asleep', { wrong: (c) => `${c.a} turns over and hugs the ${c.of('a', 'open')}. Your ball is in there. So is your arm.` }],
    ] },
  { id: 'disguise', staffed: 1, a: 'round', cheek: 3, helps: ['dark'],
    title: (c) => `Get the ball past ${c.G} as one of ${c.a}'s ${c.of('a', 'round')}.`,
    how: (c) => `Slip it in among them, stand well back, and let ${c.G} walk by. Don't whistle.`,
    wrong: (c) => `${c.a} counts them, is delighted to have one more, and offers it to ${c.G}.`,
    twist: [
      ['asleep', { wrong: (c) => `${c.a} wakes, counts them, gets one more than before, and is so happy that you can't possibly ask for it back.` }],
      ['food', { wrong: (c) => `${c.a} offers ${c.G} one. ${c.G} takes their time choosing, and chooses yours.` }],
    ] },
  { id: 'between', a: 'busy', b: 'busy', cheek: 2, helps: ['loud'],
    title: (c) => `Play a rally between ${c.a} and ${c.b}. Neither may look up.`,
    how: () => `Bounce it off the wall beside one, then beside the other. Four times. Cloth is silent; the wall isn't.`,
    wrong: (c) => `They look up together, at each other first, and then at you. They are a team now.` },
  { id: 'fullstop', a: 'talker !asleep', cheek: 2, helps: [],
    title: (c) => `Put a bounce at the end of ${c.a}'s every sentence.`,
    how: (c) => `Walk-bounce and listen. Five in a row and ${c.a} starts pausing for it.`,
    wrong: (c) => `Come in mid-sentence and ${c.a} starts the whole story again. To you.`,
    twist: [
      ['phone', { wrong: (c) => `The voice on the phone asks who the drummer is. ${c.a} turns the phone round so it can see.` }],
      ['stern', { wrong: (c) => `${c.a} objects. ${c.a} has eleven objections and starts with the first.` }],
    ] },
  { id: 'holdon', loses: 'aboard', a: 'phone', cheek: 2, helps: [],
    title: (c) => `Make ${c.a} say "hold on" into the phone three times.`,
    how: () => `Bounce close enough to be interesting, never close enough to touch. By the third, the caller is asking about you.`,
    wrong: (c) => `${c.a} hands you the phone. You have to explain it yourself, and the ball waits in their pocket.` },
  { id: 'drummer', a: 'music', cheek: 2, helps: [],
    title: (c) => `Be ${c.a}'s drummer for eight bars. Nobody asked.`,
    how: () => `Bounce on the beat. It speeds up whenever you get comfortable.`,
    wrong: (c) => `Miss two and the music stops, which is much louder than the music. ${c.G} turns round.`,
    twist: [
      ['standing', { wrong: (c) => `Miss two and ${c.a} introduces you to the ${c.ride} as the new drummer. There is applause. ${c.G} turns round.` }],
    ] },
  { id: 'hat', a: 'hat !asleep', leg: 'jolt', cheek: 3, helps: ['jolt'],
    title: (c) => `Tip ${c.a}'s ${c.of('a', 'hat')} and let the ${c.ride} take the blame.`,
    how: (c) => `Call the ${c.of('a', 'hat')} exactly, and let go as the ${c.ride} jolts.`,
    wrong: (c) => `No jolt, no excuse. ${c.a} straightens the ${c.of('a', 'hat')} and takes a long look down the ${c.ride}.`,
    twist: [
      ['stern', { title: (c) => `Tip ${c.a}'s ${c.of('a', 'hat')} while ${c.a} is disapproving of somebody else.` }],
    ] },
  { id: 'oops', loses: 'aboard', a: 'kind !asleep', cheek: 1, helps: [],
    title: (c) => `"Drop" the ball so ${c.a} hands it back. Three times.`,
    how: () => `Let it roll to their feet and look helpless. Each time has to look like the first.`,
    wrong: (c) => `The third time ${c.a} keeps it, kindly, so you have both hands free to hold on.`,
    twist: [
      ['nosy', { wrong: (c) => `${c.a} gives it back, sits you down and starts on your love life. This takes two stops.` }],
      ['food', { wrong: (c) => `${c.a} gives you the ${c.of('a', 'food')} instead, and won't hear a word. The ball stays with them.` }],
    ] },
  { id: 'applause', a: 'stern !asleep', cheek: 4, helps: [],
    title: (c) => `Make ${c.a} clap. ${c.a} does not clap.`,
    how: () => `One surface gets nothing. Two, an eyebrow. Ceiling, pole, window and home, right in front of them, might do it.`,
    wrong: (c) => `The other passengers clap. ${c.a} doesn't, and ${c.G} wants to know what the clapping is about.`,
    twist: [
      ['wary', { wrong: (c) => `${c.a} claps once, to get your attention. That was not the clap.` }],
    ] },
  { id: 'crown', a: 'stack', cheek: 4, helps: [],
    title: (c) => `Leave the ball on top of ${c.a}'s ${c.of('a', 'stack')} through a whole stop.`,
    how: (c) => `Set it down as the ${c.ride} is slowing, not before. Then take your hand away and keep it away.`,
    wrong: (c) => `It all leans. You and ${c.a} end up holding it together until the next stop, not speaking.`,
    twist: [
      ['asleep', { title: (c) => `Leave the ball on top of ${c.a}'s ${c.of('a', 'stack')} through a whole stop, and ${c.a} asleep underneath.`, wrong: (c) => `It all slides, very gently, into ${c.a}'s lap. ${c.a} says thank you and pulls it up like a blanket.` }],
      ['phone', { wrong: (c) => `You catch the ${c.of('a', 'stack')}, ${c.a} keeps talking, and that is your job now until the next stop.` }],
    ] },
  { id: 'seat', a: 'nosy !asleep !standing', cheek: 3, helps: [],
    title: (c) => `Get ${c.a} to stand up. Take the seat.`,
    how: (c) => `Ring something at the far end. ${c.a} has to know. Walk, don't run.`,
    wrong: (c) => `${c.a} comes back and stands over you for the rest of the ride. The whole ${c.ride} is on their side.`,
    twist: [
      ['talker|phone', { title: (c) => `Get ${c.a} to stand up in the middle of a story. Take the seat.`, wrong: (c) => `${c.a} isn't going anywhere before the end. You get the seat next to them, and the beginning.` }],
    ] },
  { id: 'chime', a: 'drink !asleep', cheek: 4, helps: [],
    title: (c) => `Ting ${c.a}'s ${c.of('a', 'drink')}. Not a drop spilled.`,
    how: () => `The gentlest called shot there is, between two jolts. The rim pays double.`,
    wrong: (c) => `Too loud: the whole ${c.ride} goes quiet and waits for your speech. ${c.a} raises the ${c.of('a', 'drink')}. You will have to give one.` },
  { id: 'smuggler', staffed: 1, a: 'animal', b: 'food !asleep !animal', cheek: 3, helps: [],
    title: (c) => `Have ${c.a} carry the ball past ${c.G}. Buy it back with ${c.b}'s ${c.of('b', 'food')}.`,
    how: (c) => `Roll it to ${c.a}: nobody searches ${c.a}. Then knock a corner off the ${c.of('b', 'food')} to trade.`,
    wrong: (c) => `${c.a} eats the payment and keeps the ball.` },
  { id: 'service', staffed: 1, guard: [1, 3], cheek: 3, helps: [],
    title: (c) => `Get ${c.G} to hand you your own ball and wish you a nice day.`,
    how: (c) => `Let it roll to ${c.G}'s shoes from far away. Arrive late, out of breath, very grateful.`,
    wrong: () => `There is a form. There is always a form. You ride one stop filling it in.` },
  { id: 'homing', a: 'wary !asleep', leg: 'slope', cheek: 3, helps: ['slope'],
    title: (c) => `Roll the ball the length of the ${c.ride}, past ${c.a}'s feet, and have it come home.`,
    how: () => `Don't throw. Put it down when the floor tilts, and be standing there when it tilts back.`,
    wrong: (c) => `${c.a} puts a foot on it without looking down, and waits to see who comes.` },
  { id: 'doors', loses: 'office', leg: 'doors', cheek: 4, helps: [],
    title: (c) => `At ${c.stop}: out of the door, off the ${c.outside}, back in before we leave.`,
    how: (c) => `You have ${c.open} seconds. Throw through the people getting on, not at them.`,
    wrong: (c) => `The ${c.ride} leaves and the ball doesn't. It watches you go. Lost property has it by evening.` },
  { id: 'custom', a: '@stirs !asleep', cheek: 3, helps: [],
    title: (c) => `${c.custom.cause} until ${c.a} says something about it.`,
    how: (c) => c.custom.how,
    wrong: (c) => c.custom.wrong },
];
