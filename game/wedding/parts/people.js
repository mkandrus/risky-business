// Who is at the wedding: the game's own cast (js/cast/index.js), everybody once, and Cousin Luke, who plays the music (js/cast/luke.js). Nobody is
// invented. They are the same bodies as when you play them. Whoever is being played, by you, by a friend, or by the two kids who come along, is not
// standing in the yard as well.
//   guest('p13', { at: [x, y, z], yaw, does, says, mood })      the fields: above LOCALS in js/locals.js
//     yaw 0 looks to +z (away from the street). does: [clip, seconds, { mood, stoop, to }]. Only Lorelie walks, and online nobody does
//     clips, js/moves.js and data/moves_locals.json: w_dance w_groove w_clap w_one w_two w_dab hop f_wave f_fold idle_guard idle_you talk listen sing
//       phone drive cast hand guitar water kick. Sitting: sits: 1 with sit or sittalk, `at` is 0.45 below the seat; floor: 1 with cross, on a quilt
// What they say: docs/WRITING.md. Whole sentences, about what is here. Nothing about who anybody is outside the game
import { CAST } from '../../js/cast/index.js';
import { cos, sin } from '../../js/sim/dmath.js';
import { LOW } from '../plan.js';
const { PI } = Math,
  SEAT = 0.45,
  /** a goblet, held by its bowl */
  GOBLET = { holds: [{ hand: 'R', col: '#e8843a', rod: [[0, -0.09, 0.0], [0, -0.09, 0.09]], r: [0.036, 0.044] }, { hand: 'R', col: '#dceff2', rod: [[0, -0.09, -0.09], [0, -0.09, 0.0]], r: [0.007, 0.007] }], grip: { R: 0.75 } }; // prettier-ignore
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
/** Lorelie's ways: from the planters over the lawn and through under the banner to the roses, and along the long bed */
const ROSES = [[22.7, 1.2], [22.9, 5.4], [22.3, 10.75], [17.6, 10.75], [13, 11.2], [10, 12.7], [7.9, 12.9], [7.4, 13.8], [7.45, 15.1]], // prettier-ignore
  HOME = [21.2, -0.8],
  FENCE = [[23.4, -1.6], [27.4, -0.9]]; // prettier-ignore
export const locals = [
  // ---------- the garden
  guest('p10', {
    at: [HOME[0], 0, HOME[1]],
    yaw: -PI / 2,
    mood: 'happy',
    strolls: 1,
    holds: [
      { hand: 'L', col: '#4f9a8a', rod: [[0, -0.17, 0], [0, -0.36, 0]], r: [0.075, 0.088] },
      { hand: 'L', col: '#3f8576', rod: [[0, -0.32, 0.07], [0, -0.2, 0.25]], r: [0.016, 0.012] },
      { hand: 'L', col: '#3f8576', rod: [[0, -0.09, -0.05], [0, -0.09, 0.05]], r: [0.012, 0.012] },
    ], // prettier-ignore
    grip: { L: 0.8 },
    does: [
      ['listen', 8, { stoop: 1 }],
      ['hand', 5, { stoop: 0.8 }],
      ['idle_guard', 7],
      ['listen', 9, { stoop: 1 }],
      ['', 0, { to: ROSES, face: -0.95 }],
      ['listen', 9, { stoop: 0.5 }],
      ['hand', 5, { stoop: 0.4 }],
      ['idle_guard', 9],
      ['listen', 8, { stoop: 0.9 }],
      ['', 0, { to: [...ROSES].reverse().slice(1).concat(FENCE), face: 2.6 }],
      ['listen', 9, { stoop: 1 }],
      ['idle_guard', 7],
      ['', 0, { to: [FENCE[0], HOME], face: -PI / 2 }],
    ],
    says: {
      hello: [
        'Take a nasturtium leaf, go on. You can eat them, and they taste of pepper.',
        'A ground cherry is ripe when it lets go of the plant by itself. So look on the ground, and leave the ones that are still hanging.',
        'Go and put your nose in the roses by the bird bath. They all smell different, so you have to do every one.',
        'Those deep yellow ones are black-eyed Susans. They’ll go on flowering until it gets properly cold.',
      ],
      hit: [
        'Oh! I’m all right. Did it come down on the lavender?',
        'If it’s going to land on one of us, I’m glad it was me and not the squash.',
      ],
      near: [
        'Mind the nasturtiums, love. They’re only just over the edge.',
        'That went right between two asters and didn’t touch either of them.',
      ],
      clap: ['I saw that one! I had my hands full of leaves, but I saw it.', 'Lovely. And not one flower broken.'],
      miss: ['It’s only gone in the grass. The grass doesn’t mind.', 'Have another go. I’m here all afternoon.'],
      keep: ['I’ll hang on to this until I’ve finished watering, and then you can have it.'],
      back: ['Here you are. I gave it a rinse.'],
    },
  }),
  // ---------- the two whose day it is, by the banner
  guest('p01', {
    at: [20.95, 0, 11.95],
    yaw: 1.25,
    mood: 'joy',
    does: [
      ['idle_you', 8],
      ['w_groove', 7],
      ['talk', 8, { mood: 'happy' }],
      ['f_wave', 4.3],
      ['w_dance', 6],
    ],
    says: {
      hello: [
        'Everybody I like is standing on the same lawn. I keep walking round it to check.',
        'There’s a jar of McKane Juice by the fence with nasturtium syrup in it, and the nasturtiums came from right over there.',
        'Seventeen cards, all on clothes pegs. If you hit a letter, tell me which one it was.',
      ],
      hit: ['You got me. In front of everybody I know, too.', 'That’s fine, I’ve been hugged harder than that today.'],
      near: ['That was very nearly in the photos.'],
      clap: [
        'That’s going to be somebody’s favourite part of the whole day, and I think it might be mine.',
        'Did you all see that? Please say somebody saw that.',
      ],
      miss: ['Try it again. We’re not cutting the cake without you.'],
      keep: ['This is a wedding present now. Give me a minute with it.'],
      back: ['We talked it over, and it wants to go home with you.'],
    },
  }),
  guest('p02', {
    at: [20.95, 0, 12.85],
    yaw: 1.85,
    mood: 'joy',
    does: [
      ['w_dance', 7],
      ['idle_juno', 8],
      ['listen', 6, { mood: 'happy' }],
      ['w_clap', 2.8],
      ['w_two', 5],
    ],
    says: {
      hello: [
        'Hi! You came! Have you had cake? There’s a white one and a green one, and I’d start with the green one.',
        'The Joice Juice is the red jar with the mint in it. I’m not saying it’s the better one. I’m just telling you which one it is.',
        'Find yourself a quilt. If they’re all full, sit down on the end of one and people move up.',
      ],
      hit: [
        'Hey! Okay. That one was for luck, right?',
        'You hit me on Tandrus Day! I’m going to tell everyone, and I’m going to tell it better than it was.',
      ],
      near: ['It went past my hair! I felt the wind of it!'],
      clap: ['Yes! Do it again, I want to stand closer!', 'Okay, you’re opening the dancing.'],
      miss: ['So close. Eat something and try again, that’s how I do everything.'],
      keep: ['I’m going to dance with this one for a bit.'],
      back: ['It’s a good dancer. Here, your turn.'],
    },
  }),
  // ---------- the dance floor
  guest('luke', {
    label: 'Cousin Luke',
    at: [7.98, 0, 10.35],
    yaw: PI / 2,
    mood: 'happy',
    nods: 1,
    does: [
      ['idle_guard', 10],
      ['rail', 7],
      ['hand', 4.8],
      ['listen', 9],
      ['w_one', 4.2, { mood: 'joy' }],
      ['listen', 6],
    ],
    says: {
      hello: [
        'I’m Luke, I’m doing the music. If there’s a song you’d like, just tell me, and if your ball’s got one, I’ll hear that too.',
        'You don’t have to be good at dancing. I can see the whole floor from here and nobody is, and it looks wonderful.',
        'Bounce it for me? A little slower. There, that’s the next song.',
      ],
      hit: [
        'Oh, that’s all right. You were on the beat, actually.',
        'Careful with the platter, it does skip. I’m fine, I don’t.',
      ],
      near: ['That bounce was in time.', 'I could use that. Do it again when the drums come back in.'],
      clap: [
        'That was beautiful. I’m turning it up for you.',
        'I missed a whole change watching that, and I’m not sorry.',
      ],
      miss: ['It’s okay, there’s another verse coming.'],
      keep: ['I’ll keep it up here by the mixer, so it can hear properly.'],
      back: ['Here you go. It asked for something slow later on.'],
    },
  }),
  guest('p13', {
    at: [13.9, 0, 13.1],
    yaw: -1.5,
    mood: 'joy',
    does: [
      ['w_dance', 9],
      ['w_groove', 7],
      ['w_clap', 2.4],
    ],
    says: {
      hello: [
        'Come and dance. Put the ball down for one song, or bring it, I don’t mind.',
        'You can see the flags moving when Luke turns it up. Look, up there, under the beams.',
      ],
      hit: ['Hey! I was in the middle of a turn.', 'I’m counting that as a dance step, and it wasn’t a bad one.'],
      near: ['Whoa, that went past my ear, and it was going faster than the song.'],
      clap: ['Did everybody see that? I stopped dancing for that, and I don’t stop.'],
      miss: ['Doesn’t matter. Listen to this bit, this is the good bit.'],
      keep: ['I’m holding on to this until the song is over.'],
      back: ['Here, song’s over. It was a long one, sorry.'],
    },
  }),
  guest('p15', {
    at: [12.5, 0, 13.75],
    yaw: 0.3 + PI,
    mood: 'happy',
    does: [
      ['w_groove', 8],
      ['w_two', 5],
      ['w_dance', 8],
    ],
    says: {
      hello: [
        'I’ve got about three moves and I’m going round and round with them, and so far nobody has noticed.',
        'The concrete’s the best floor out here. On the grass a ball comes up about this high and then it thinks about it.',
      ],
      hit: ['Was that a request to stop? I’m not going to stop.'],
      near: ['I ducked and it looked like dancing, so I’m keeping it.'],
      clap: ['Okay, I’m learning that. Show me with your feet first.'],
      miss: ['You were early. I’m always early too.'],
      keep: ['Now I’ve got four moves. This is the one with the ball.'],
      back: ['Take it back, I dropped it twice.'],
    },
  }),
  guest('p12', {
    at: [11.15, 0, 13.0],
    yaw: 1.7,
    mood: 'happy',
    does: [
      ['w_groove', 9],
      ['idle_guard', 7],
      ['listen', 6],
      ['w_dab', 1.6],
    ],
    says: {
      hello: [
        'If you stand right here you get the bass off the post as well. Put your hand on it, you can feel it.',
        'I’ve been watching the candles in that chandelier for ages. Nobody’s hit one yet.',
      ],
      hit: ['Ow. No, it’s good, I’m awake.'],
      near: ['The speaker gives it back harder than you throw it, so watch your teeth.'],
      clap: ['That was so good I’m going to be quiet for a minute.'],
      miss: ['The floor’s fine. It’s the rest of the garden that’s in the way.'],
      keep: ['Let me just feel how heavy it is.'],
      back: ['Heavier than it looks. Here.'],
    },
  }),
  // the other dancers, on the house side: the middle of the floor stays free
  guest('p20', {
    at: [13.35, 0, 7.05],
    yaw: -0.35,
    mood: 'joy',
    does: [
      ['w_groove', 8],
      ['w_dance', 7],
      ['idle_guard', 5, { mood: 'happy' }],
      ['w_two', 5],
    ],
    says: {
      hello: [
        'I only came over to ask Luke what this song is, and then I was dancing to it.',
        'There’s room between Sam and the wall if you want to dance. We’ll move up.',
      ],
      hit: ['Whoa, okay! I’m still dancing, though.', 'That got me right in the jacket. It’s a good jacket for that.'],
      near: ['I felt that one go by. Good speed.'],
      clap: ['Sam, tell me you saw that!', 'Yes! Luke, play something for that one!'],
      miss: ['That was close. Give it a bit more height.'],
      keep: ['I’ll dance with it until the drums stop.'],
      back: ['Here you go. It keeps better time than I do.'],
    },
  }),
  guest('p21', {
    at: [11.75, 0, 7.0],
    yaw: 0.3,
    mood: 'joy',
    does: [
      ['w_two', 5],
      ['w_groove', 7],
      ['idle_teo', 6, { mood: 'happy' }],
      ['w_dance', 6],
    ],
    says: {
      hello: [
        'Luke said I can pick the next song. I’ve got it down to four.',
        'Try bouncing it off the speaker. It comes back really fast.',
      ],
      hit: ['Ha! Okay, my turn next.', 'You got me! That was actually a good throw.'],
      near: ['Whoa! I almost had that.'],
      clap: ['That was so good! Can you do it again?', 'No way! Zach, did you see?'],
      miss: ['Nearly. I think it needed one more bounce.'],
      keep: ['Can I try it for one song?'],
      back: ['Thanks! It bounces really well on this floor.'],
    },
  }),
  guest('p16', {
    at: [14.8, 0, 12.35],
    yaw: PI / 2,
    mood: 'happy',
    does: [
      ['hand', 4.8],
      ['idle_juno', 8],
      ['listen', 7, { stoop: 0.35 }],
      ['talk', 7],
    ],
    says: {
      hello: [
        'I came over for one of the yellow sweets and that was a while ago now.',
        'The green one is marzipan with raspberries. The heap over there is marshmallow brownies, and it was a bigger heap before.',
      ],
      hit: ['My plate! No, it’s all right, it was empty. That’s why I’m standing here.'],
      near: ['Not the white cake! Everything else, all right, but not the white cake.'],
      clap: [
        'For that you get the piece with the most raspberries.',
        'I clapped with a spoon in my hand and now there’s cream on my sleeve.',
      ],
      miss: ['Have a ladyfinger. They help.'],
      keep: ['It’s the same size as the sweets, you know. I nearly ate it.'],
      back: ['I wiped the sugar off. Most of it.'],
    },
  }),
  // ---------- the bench under the banner, looking out over the lawn
  guest('p17', {
    at: [19.52, 0.7 - SEAT, 8.27],
    yaw: PI / 2 - 0.12,
    sits: 1,
    mood: 'joy',
    does: [
      ['sittalk', 9],
      ['sit', 10, { mood: 'happy' }],
    ],
    says: {
      hello: [
        'This is the best seat here. You can see the dancing if you turn round, and the whole lawn if you don’t.',
        'Look up, the letters are hanging right over us. Every one is a different card.',
      ],
      hit: ['Oh! Hello to you too.', 'I’m fine! That was a very soft landing.'],
      near: ['That one had a lovely curve on it.'],
      clap: ['Oh, that was wonderful! Do that again!', 'Jon, look! Did you see where that went?'],
      miss: ['Good try. It was going the right way.'],
      keep: ['I’ll have it on my lap for a minute.'],
      back: ['There you are. Off you go.'],
    },
  }),
  guest('p18', {
    at: [19.52, 0.7 - SEAT, 9.03],
    yaw: PI / 2 + 0.12,
    sits: 1,
    mood: 'happy',
    does: [
      ['sit', 11],
      ['sittalk', 8],
    ],
    says: {
      hello: [
        'I sat down for one song, and that was five songs ago. It’s a good bench.',
        'You can hear Luke really well from here, and you can still talk. Sit down if you like.',
      ],
      hit: ['No harm done. You’ve got a good arm.', 'Well, I wasn’t going anywhere.'],
      near: ['Close! I’d have caught it if I’d had my hands out.'],
      clap: ['Now that was a throw!', 'I’m going to be telling people about that one.'],
      miss: ['Take your time with it. Nobody’s in a hurry today.'],
      keep: ['I’ll look after it. It’s safe here.'],
      back: ['Here it is, good as new.'],
    },
  }),
  // ---------- the lawn
  guest('p04', {
    at: [26.55, 0.09, 3.12],
    yaw: -PI / 2,
    sits: 1,
    floor: 1,
    mood: 'happy',
    does: [
      ['cross', 14],
      ['cross', 9, { mood: 'joy' }],
    ],
    says: {
      hello: [
        'Shoes off and sit down, this quilt is softer than it looks. Freya’s in charge of it, though, so ask her.',
        'I’m lying down properly in a minute. I’ve been saying that since the food.',
      ],
      hit: ['I was sitting down! I couldn’t have been an easier shot.'],
      near: ['Low ones over there, please, we’ve got a very small person here.'],
      clap: ['I’d get up for that one, if I could get up.'],
      miss: ['It rolled right past the strawberries, and it looked happy.'],
      keep: ['It can sit with us for a while.'],
      back: ['Freya says you can have it. I think that’s what she said.'],
    },
  }),
  guest('p14', {
    at: [25.4, 0.09, 3.3],
    yaw: PI / 2,
    sits: 1,
    floor: 1,
    mood: 'happy',
    does: [
      ['cross', 10],
      ['cross', 6, { mood: 'joy' }],
    ],
    says: {
      hello: [
        'Ba! (She points at your ball, and then at a strawberry on the quilt, and then at your ball.)',
        'Da. Da da. (She pats the quilt next to her.)',
      ],
      hit: ['...! (She looks at the ball, then at you, and then she laughs.)'],
      near: ['Oooh! (She watches it all the way.)'],
      clap: ['Aaaah! (Both hands in the air.)'],
      miss: ['Buh.'],
      keep: ['Mm! (She has it with both hands.)'],
      back: ['Ta. (It’s a bit wet now.)'],
    },
  }),
  guest('p11', {
    at: [31.0, 0, 1.45],
    yaw: PI,
    mood: 'happy',
    does: [
      ['listen', 9],
      ['hand', 4.8],
      ['idle_juno', 8],
      ['f_scratch', 2.4],
    ],
    says: {
      hello: [
        'There are forty-five of them and I’m on the second row. The mushroom one is my favourite so far.',
        'Somebody has pegged one on crooked, and I’ve decided it’s meant to be like that.',
      ],
      hit: ['I was in the middle of a row! Now I have to start from the left again.'],
      near: ['It made all the pictures swing. Do that again, that was pretty.'],
      clap: ['Somebody draw that and peg it up!'],
      miss: ['It’s in with the flowers. I’ll look, I’m looking at everything today anyway.'],
      keep: ['I just want to see it next to the blue ones.'],
      back: ['It goes with all of them. Here you are.'],
    },
  }),
  guest('p26', {
    at: [32.35, 0, 2.2],
    yaw: PI - 0.25,
    mood: 'happy',
    does: [
      ['listen', 9],
      ['idle_you', 7],
      ['talk', 7, { mood: 'joy' }],
      ['hand', 4.8],
    ],
    says: {
      hello: [
        'Mar’s starting on the left and I’m starting on the right. We’re meeting at the mushroom.',
        'I keep finding a new favourite. Right now it’s the one at the end of the top row.',
      ],
      hit: ['Oh! I was miles away. Hi!', 'That’s all right. Do you want to look at the pictures too?'],
      near: ['That nearly went into the picture with the blue in it.'],
      clap: ['Mar, turn round! You have to see this!', 'That was so pretty. I’m glad I looked up.'],
      miss: ['It bounced nicely, though.'],
      keep: ['I’ll hold it while I do this row.'],
      back: ['Row’s done. Here’s your ball.'],
    },
  }),
  // ---------- by the drinks, a little way off from the jars
  guest('p22', {
    at: [38.45, 0, 6.15],
    yaw: 0.45,
    mood: 'joy',
    does: [
      ['talk', 9],
      ['idle_juno', 8],
      ['listen', 7, { mood: 'happy' }],
    ],
    says: {
      hello: [
        'Try the red one with the mint. Then try the orange one. Then come back and tell me.',
        'I walked all the way round the garden, and it smells different at every corner.',
      ],
      hit: ['Oh! Good thing I’d finished my drink.', 'Hi! Yes, I’m awake now.'],
      near: ['That went by so fast I only saw the colour.'],
      clap: ['That was beautiful! Scott, did you catch that?', 'Yes! I want to see that one again.'],
      miss: ['You’ll get it. The grass is slow, that’s all.'],
      keep: ['Let me have a look at it. It’s a lovely colour.'],
      back: ['Here, it’s yours. Have fun with it.'],
    },
  }),
  guest('p23', {
    at: [39.0, 0, 7.2],
    yaw: 0.45 + PI,
    mood: 'happy',
    does: [
      ['listen', 8],
      ['talk', 8],
      ['idle_guard', 8],
      ['w_clap', 2.4],
    ],
    says: {
      hello: [
        'The iron gate’s right behind me, and it’s a good thing to aim at. It rings.',
        'Have you eaten? There’s a table right over there with plenty of room.',
      ],
      hit: ['Good shot! I didn’t see that coming at all.', 'That’s one point for you.'],
      near: ['Ooh, just wide. Try it from the other side of the table.'],
      clap: ['Now that’s a shot!', 'Hey, everybody, watch this one!'],
      miss: ['You had the right idea. Same again, a bit softer.'],
      keep: ['Give me one minute with it. I want to see how it bounces.'],
      back: ['That’s a good one. Hang on to it.'],
    },
  }),
  guest('p06', {
    at: [35.7, 0, 5.95],
    yaw: -0.75,
    mood: 'happy',
    ...GOBLET,
    does: [
      ['idle_guard', 9],
      ['talk', 8],
      ['listen', 7],
    ],
    says: {
      hello: [
        'There’s an orange jar and a red jar, and I’m being asked to take sides, so I’ve had a glass of each.',
        'Hold the glass right under the tap. It comes out slowly, and then all of a sudden it doesn’t.',
      ],
      hit: ['Good arm! You didn’t spill a drop of this, either.', 'Ha! It’ll take more than that to move me.'],
      near: ['If it goes in the jar, we’ll never see it again, so aim a bit left.'],
      clap: ['Now that’s how you throw a ball! Come here and have some juice.'],
      miss: ['Bend your knees. I don’t bend mine, but you should.'],
      keep: ['I’ll put it here next to the lemons, where I can see it.'],
      back: ['There. Catch it with both hands.'],
    },
  }),
  // ---------- the quilts under the old leaning tree
  guest('p24', {
    at: [38.15, 0.09, 13.75],
    yaw: -1.35,
    sits: 1,
    floor: 1,
    mood: 'joy',
    does: [
      ['cross', 12],
      ['cross', 8, { mood: 'happy' }],
    ],
    says: {
      hello: [
        'Sit down with us, there are cushions everywhere. The one with the leaves is the softest.',
        'If you lie back here you can count the flags. We got to sixty and then somebody laughed.',
      ],
      hit: ['Hey! Okay, you’ve got good aim.', 'It landed right on me. It must like the quilt.'],
      near: ['It nearly landed in the flowers on the tray!'],
      clap: ['Oh wow, that was so good!', 'Robert, did you see that? It went right over!'],
      miss: ['That was close! It just rolled the wrong way.'],
      keep: ['It can have this cushion for a bit.'],
      back: ['Okay, it’s had a rest. Here.'],
    },
  }),
  guest('p25', {
    at: [36.5, 0.09, 13.5],
    yaw: PI / 2 - 0.1,
    sits: 1,
    floor: 1,
    mood: 'happy',
    does: [
      ['cross', 9],
      ['cross', 13, { mood: 'joy' }],
    ],
    says: {
      hello: [
        'We’re staying on this quilt until somebody brings cake past. So far it’s working.',
        'That big rock over there is for jumping off. I’m going again in a minute.',
      ],
      hit: ['Ha! I should have kept my hands up.', 'Direct hit! That one counts.'],
      near: ['Ooh! I could have reached that if I’d been standing.'],
      clap: ['That was amazing. How did you do that?', 'Yes! Jade, that’s the best one today.'],
      miss: ['So close! One more, we’re watching.'],
      keep: ['Let me hold on to it, just for a minute.'],
      back: ['Here, catch! Go and show everybody.'],
    },
  }),
  guest('p09', {
    at: [35.18, 0.61 - SEAT, 16.08],
    yaw: 0,
    sits: 1,
    mood: 'happy',
    does: [
      ['sit', 14],
      ['sittalk', 8],
    ],
    says: {
      hello: [
        'Sit down, there’s room for four of you. The fire’s lit and nobody’s using it.',
        'I can see the whole lawn from this sofa, and I can hear the music, and I don’t have to get up for either of them.',
      ],
      hit: ['I hardly felt it. Was that you? Come and have a proper throw.'],
      near: ['Over the fire, please, and not into it.'],
      clap: ['Well, look at that! That was worth staying awake for.'],
      miss: ['Everybody who jumps off that rock over there falls down the first time. You’re doing fine.'],
      keep: ['I’ll keep it warm here for a minute.'],
      back: ['There you go. Nice and warm.'],
    },
  }),
  guest('p19', {
    at: [36.72, 0.61 - SEAT, 18.05],
    yaw: -PI / 2,
    sits: 1,
    mood: 'joy',
    does: [
      ['sittalk', 9],
      ['sit', 11, { mood: 'happy' }],
    ],
    says: {
      hello: [
        'Lou’s been telling me about the garden, and I’ve been getting warm feet. It’s a very good evening.',
        'I had a piece of the green cake, and now I’m having a sit-down about it.',
      ],
      hit: ['Oh! That’s all right, I had a cushion behind me.', 'You found me! Good throw.'],
      near: ['That went right over the fire. I liked that.'],
      clap: ['Bravo! That was really something!', 'Lou, look at that! Oh, that was good.'],
      miss: ['Never mind, it was fun to watch.'],
      keep: ['I’ll keep it here on the sofa with me.'],
      back: ['Here you are. It’s nice and warm now.'],
    },
  }),
  // ---------- the lower yard: these two throw a ball to each other, see life() below
  guest('p08', {
    at: [-4.0, LOW, 19.25],
    yaw: PI / 2,
    mood: 'happy',
    does: [
      ['idle_teo', 9],
      ['idle_guard', 8],
    ],
    says: {
      hello: [
        'Peri’s teaching me. I’m allowed to throw it like this, but I’m not allowed to throw it like that.',
        'It’s a softer floor down here. A ball gives up on the grass, so you’ve got to throw it to somebody.',
      ],
      hit: ['Hey, we’ve already got a ball! Although I’d play with two.'],
      near: ['I almost caught that one by accident.'],
      clap: ['Peri, did you see that? We’re doing that next.'],
      miss: ['Down the slope they all end up by the fence. I go and get ours about once a minute.'],
      keep: ['Two balls now. This is getting serious.'],
      back: ['Peri says one is enough. Here.'],
    },
  }),
  guest('p07', {
    at: [-0.6, LOW, 19.35],
    yaw: -PI / 2,
    mood: 'joy',
    does: [
      ['idle_juno', 7],
      ['hop', 1.4],
      ['idle_you', 7],
      ['w_two', 4],
    ],
    says: {
      hello: [
        'Do you want to play? You have to stand on the light grass, because the dark grass is water.',
        'I went down the slide eleven times. Then I counted again and it was nine.',
      ],
      hit: ['That’s not how you do it! You have to say “ready” first!'],
      near: ['It nearly landed in the water!'],
      clap: ['WOW. Do it again. Do it again but higher.'],
      miss: ['You can have one more go. Everybody gets one more go.'],
      keep: ['It’s my turn with this one now.'],
      back: ['Okay, now it’s your turn.'],
    },
  }),
  guest('p03', {
    at: [-14.76, LOW + 0.04, 17.65],
    yaw: PI + 0.44,
    sits: 1,
    soft: 1,
    does: [
      ['sit', 16],
      ['sit', 9, { mood: 'happy' }],
    ],
    says: {
      hello: [
        '(quietly) You can come in. Nobody has to say anything in here.',
        '(quietly) If you listen, you can still hear the music, but it’s small now.',
        '(quietly) There’s a rabbit in the basket. You can hold it for as long as you want.',
      ],
      hit: ['(quietly) That’s okay. Let it roll, it’ll stop by itself.'],
      near: ['(quietly) Even the ball goes slower in here.'],
      clap: ['(very quietly) That was really good.'],
      miss: ['(quietly) It doesn’t matter. Sit down for a bit.'],
      keep: ['(quietly) I’ll put it on the soft one.'],
      back: ['(quietly) Here.'],
    },
  }),
  // ---------- in front, sitting cross-legged on the porch landing above the steps (avoids legs clipping into shallow risers)
  guest('p05', {
    at: [0.55, 1.49, -9.55],
    yaw: PI - 0.12,
    sits: 1,
    floor: 1,
    mood: 'smirk',
    does: [
      ['cross', 12],
      ['cross', 7, { mood: 'happy' }],
    ],
    says: {
      hello: [
        'It’s all round the back. Go past the garage, or take the little gate on the other side and walk through under the vine.',
        'I’m only out here for five minutes, because I wanted to hear what it sounds like from the front. It sounds like a party.',
      ],
      hit: ['I sat down here because nothing happens at the front.'],
      near: ['Mind the pots, there’s one on every step and I’ve already apologised to two of them.'],
      clap: ['That was wasted on me. Go round the back and do it again for everybody.'],
      miss: ['The gnomes saw that as well.'],
      keep: ['Entrance fee.'],
      back: ['I’m joking. Go on in.'],
    },
  }),
];
/** Dax and Peri throw a ball to each other: only drawn, and only while both are here. Whoever has it throws, the other one waits for it */
export const life = (L) => {
  const g = L.put((out) => out.ball([0, 0, 0], 0.05, { m: 'wall', c: '#f6c23a', stripes: ['#f6c23a', '#e8503a', '#f6c23a', '#fff6ea', '#f6c23a'], s: null, seg: 12, rings: 8 }), [0, -9, 0]); // prettier-ignore
  let who = 0,
    t = -2,
    from = null;
  const FLY = 1.15,
    hand = { x: 0, y: 0, z: 0 },
    /** where hands are, in front of the chest */
    at = (p, h) => {
      const S = p.d.wear.body.height / 1.66;
      return [p.pos.x + sin(p.yaw) * 0.34 * S - cos(p.yaw) * 0.16 * S, p.pos.y + h * S, p.pos.z + cos(p.yaw) * 0.34 * S + sin(p.yaw) * 0.16 * S]; // prettier-ignore
    };
  L.each((dt, now) => {
    const all = globalThis.game?.locals?.list || [],
      two = ['guest-p08', 'guest-p07'].map((id) => all.find((p) => p.d.id === id)),
      ok = two.every((p) => p && !p.away);
    g.visible = ok;
    if (!ok) return;
    const [a, b] = who ? [two[1], two[0]] : two;
    t += dt;
    if (t < 0) {
      // it waits in the hands of the one who has it, and hops a little
      const [x, y, z] = at(a, 1.12);
      g.position.set(x, y, z);
      if (t > -0.25 && !from) {
        from = 1;
        if (!a.over) a.act('throw_you', { from: a.clip('throw_you')[1].out - 14, to: a.clip('throw_you')[1].end, in: 0.12 }); // prettier-ignore
      }
      return;
    }
    if (from === 1) from = at(a, 1.35);
    const u = Math.min(1, t / FLY),
      to = at(b, 1.12),
      h = 0.5 * 9.81 * FLY * FLY;
    Object.assign(hand, { x: from[0] + (to[0] - from[0]) * u, z: from[2] + (to[2] - from[2]) * u });
    g.position.set(hand.x, from[1] + (to[1] - from[1]) * u + h * u * (1 - u), hand.z);
    g.rotation.x = now * 7;
    if (u > 0.62 && !b.over) b.act('peg', { t: 0.7, in: 0.16 });
    if (u >= 1) {
      who = 1 - who;
      t = -1.4 - ((now * 7) % 1.6);
      from = null;
    }
  });
};
