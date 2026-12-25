// Every line that can be said when a ball is gone. goodbyes.js picks among them.
// A line is [id, words(x), when(x)?]. `when` is what has to be true before it may be said, and the words may use nothing else.
// Ids stay as they are: saved games remember which lines were heard. No drawing and no imports in here.
//
// x: { name, n (bounces), days, saved, search (seconds), grate, waited (a town), walked (metres), row (bounces in a row),
//      shot: { t, town } or undefined, towns: [names], machine (it came out of one), lost (it is gone, and not left, claimed or gone up),
//      sea (lost in water), fav, hint, wish, tries, parent (name), touched, num(), list(), cap(), times() }

const many = (x) => x.towns.length > 1;

export const STORY = {
  /* a great deal of life. Some count it over, most take one or two things and leave the rest */
  great: [
    [
      'g01',
      (x) => `${x.cap(x.num(x.days))} days. You would need most of them again to tell anybody.`,
      (x) => x.days > 1,
    ],
    [
      'g02',
      (x) =>
        `There was that walk, ${x.walked} metres, where neither of you had anywhere to be. Of everything, take that one with you.`,
      (x) => x.walked,
    ],
    [
      'g03',
      (x) => `You went back to ${x.waited} for it. Other things happened, lots of them, but you went back.`,
      (x) => x.waited,
    ],
    [
      'g04',
      (x) =>
        `“${x.cap(x.shot.t)}.” You can still say it and see the whole thing: where you stood in ${x.shot.town}, how your arm went, the wait, and then it in your hand.`,
      (x) => x.shot,
    ],
    [
      'g05',
      (x) =>
        `Your hand is going to go on being the shape of ${x.name} for a while. It will close on an apple, on a doorknob, on nothing, checking.`,
      (x) => x.lost,
    ],
    [
      'g06',
      (x) =>
        `${x.cap(x.list(x.towns))}. It never knew their names. It knew which had the good flat walls, and so did you, because you found out together.`,
      many,
    ],
    [
      'g07',
      () =>
        `Somewhere along the way you stopped thinking about how to catch it. Your hand just went to the right place, and you carried on with whatever you were saying.`,
    ],
    [
      'g08',
      (x) =>
        `Ask anybody else and it was a bouncy ball. You could tell them about the ${x.times(x.saved)} it looked gone, and they would nod, and they still wouldn't have it. You had to be the one carrying it.`,
      (x) => x.saved > 1,
    ],
    ['g09', () => `There's too much of it to say. Don't try yet.`, (x) => x.lost],
    [
      'g10',
      (x) =>
        `${x.name} has been thrown at walls, missed, caught, put away and got out again. As far as anyone can tell, that is the whole of what a ball hopes for.`,
      (x) => x.lost,
    ],
    [
      'g11',
      (x) =>
        `You know things about ${x.name} that nobody else does, such as how hard to throw it so that it comes back to you. There is nowhere else to use that.`,
    ],
    [
      'g12',
      (x) =>
        `${x.cap(x.n > 200 ? `${x.n} bounces` : 'all those bounces')}, and you couldn't pick out one of them. That is what most of being together was.`,
      (x) => x.n > 20,
    ],
    [
      'g13',
      (x) =>
        `Think what went into this one: ${x.things.join(', and ')}. All of that in something that shut inside your fist.`,
      (x) => x.things.length > 3,
    ],
  ],
  /* it had been as good as gone before */
  rescued: [
    [
      'r01',
      () =>
        `This wasn't the first time you two had to manage without each other. It was fine the other time, so some part of you is still waiting.`,
      (x) => x.lost,
    ],
    [
      'r02',
      (x) => `It looked gone ${x.times(x.saved)}, and came back. You started to think that was something it could do.`,
      (x) => x.saved > 1,
    ],
    [
      'r03',
      () =>
        `There was one time already when you thought that was that. Your stomach dropped, and then there it was, looking exactly as if nothing had happened.`,
      (x) => x.saved === 1,
    ],
    [
      'r04',
      (x) =>
        `${x.cap(x.num(x.search))} seconds you looked, that time. Under things, behind things, the same place twice. Then there it was, and you acted as if you had never been worried.`,
      (x) => x.search > 25,
    ],
    [
      'r05',
      () => `That ball had been under a grate. You got a hook and had it up again, filthy, probably, and yours.`,
      (x) => x.grate,
    ],
    [
      'r06',
      () => `The grate was supposed to be the end of it. You went and found something long enough.`,
      (x) => x.grate,
    ],
    [
      'r07',
      (x) =>
        `You're good at finding things. You looked for ${x.name} for ${x.search} seconds once, and you'd have gone on.`,
      (x) => x.search > 25,
    ],
    ['r08', () => `You two had a knack for only nearly losing each other.`, (x) => x.lost],
    ['r09', () => `You two had a habit: it went, it turned up. Balls aren't supposed to be so reliable.`],
    [
      'r10',
      () => `After the first time it went missing you probably held it a bit differently. Not so anyone would notice.`,
    ],
    [
      'r11',
      () =>
        `The first time it went missing was the worst, because you didn't know yet how much you would mind. By now you know.`,
      (x) => x.lost,
    ],
    [
      'r12',
      () =>
        `You've had this feeling before, the one where you look at the place it should be. Last time it ended well, and you remember that too.`,
      (x) => x.lost,
    ],
    [
      'r13',
      () =>
        `It had been as good as gone, and then it was back in your hand, warm from wherever. Everything after that was extra, and you used all of it.`,
    ],
    [
      'r14',
      (x) =>
        `Ball, gone. Ball, back. That was how it went with ${x.name}, and you were both getting rather pleased with yourselves.`,
    ],
    [
      'r15',
      (x) => `You once went back to ${x.waited} for it. It isn't a small thing to turn round for.`,
      (x) => x.waited,
    ],
    ['r16', () => `Some balls you only ever have. This one you got back.`],
  ],
  walked: [
    [
      'w01',
      (x) =>
        `Mostly the two of you just walked. Once it was ${x.walked} metres, down to the ground and back up into your hand, with no trick in it and nothing to win.`,
    ],
    ['w02', (x) => `${x.walked} metres. Tock, hand. Tock, hand. You can hear it now if you stand still.`],
    [
      'w03',
      (x) =>
        `It was a good ball for going places slowly. You would set off for somewhere, ${x.name} going down and up beside your shoes, and arrive without remembering the way.`,
    ],
    [
      'w04',
      (x) =>
        `${x.row} bounces in a row, and somewhere in the middle of them you stopped counting and started looking about you.`,
      (x) => x.row > 15,
    ],
    [
      'w05',
      () =>
        `Nobody watches a person bouncing a ball along a street. That was what was good about it. It was only for the two of you.`,
    ],
    ['w06', () => `You never had much to say to each other. You walked.`],
    ['w07', (x) => `The furthest you got was ${x.walked} metres. There was further to go.`, (x) => x.lost],
    [
      'w08',
      (x) =>
        `Walking is going to feel a bit quiet. It isn't that ${x.name} was loud: one small sound, over and over, so steady that you only hear it now there is room.`,
      (x) => x.lost,
    ],
    ['w09', (x) => `${x.name} came along. That is nearly all there is to it: you went somewhere, and it came too.`],
    ['w10', () => `Some people whistle. You had this.`],
  ],
  dared: [
    ['d01', (x) => `You two didn't play it safe. There was “${x.shot.t}” in ${x.shot.town}, and you landed it.`],
    [
      'd02',
      (x) =>
        `“${x.cap(x.shot.t)},” you thought, in ${x.shot.town}, where a sensible person would have put the ball away. It came off.`,
    ],
    ['d03', () => `It was the ball you did the stupid ones with. The good stupid ones.`],
    [
      'd04',
      (x) =>
        `There is a spot in ${x.shot.town} you would know again. You threw from it, ${x.name} went where ${x.name} went, and for about a second neither of you knew anything.`,
    ],
    [
      'd05',
      () => `There are balls you keep in your pocket and take out to look at. This was never going to be one of them.`,
    ],
    [
      'd06',
      (x) =>
        `You asked a lot of ${x.name}. It's a ball, so it didn't say no. That time in ${x.shot.town} it came through.`,
    ],
    [
      'd07',
      (x) => `Somebody careful would still have it, and would never have seen it do “${x.shot.t}”.`,
      (x) => x.lost,
    ],
    [
      'd08',
      () =>
        `The risky ones are what you'll tell people about. You will move your hands a lot, and make it slightly higher than it was.`,
    ],
    ['d09', (x) => `Ask your arm about ${x.shot.town}.`],
    ['d10', () => `It got thrown from places. Not every ball can say so, or any ball, but you take the meaning.`],
  ],
  travelled: [
    [
      't01',
      (x) => `It went places with you: ${x.list(x.towns)}. You took it along and showed it the ground in each one.`,
    ],
    ['t02', (x) => `It bounced in ${x.list(x.towns)}. It bounced differently in each, or you did.`],
    [
      't03',
      (x) =>
        `Somewhere in ${x.towns[0]} is the first thing ${x.name} ever hit for you, before either of you knew you would be leaving.`,
    ],
    [
      't04',
      () =>
        `A ball doesn't know what a country is. As far as it could tell, the ground kept changing and your hand stayed.`,
    ],
    [
      't05',
      (x) =>
        `From ${x.towns[0]} to ${x.towns[x.towns.length - 1]} it rode in the scrotum, in the dark. It didn't see much of the journey.`,
    ],
    [
      't06',
      (x) =>
        `When you think of ${x.towns[x.towns.length - 1]} you are going to think of it with ${x.name} in it. That is how the place goes now.`,
    ],
    ['t07', (x) => `You didn't have to bring it from ${x.towns[0]}. There are other balls wherever you get off.`],
    ['t08', (x) => `${x.cap(x.towns[0])}, where the two of you started bouncing, is a long way back now.`],
    ['t09', () => `New street, same ball. You got to have that more than once.`],
    ['t10', (x) => `It was the one thing that was the same in ${x.list(x.towns)}, apart from you.`],
  ],
  days: [
    [
      'y01',
      (x) =>
        `You took it out on ${x.num(x.days)} different days. You pick a thing up, and then another day you pick it up again, and at some point it has become yours.`,
    ],
    ['y02', (x) => `${x.cap(x.num(x.days))} days. Not all of them were interesting.`],
    [
      'y03',
      () =>
        `The last time you played, before this, you didn't do anything special. You'd have said there was no hurry.`,
      (x) => x.lost && x.days > 1,
    ],
    ['y04', (x) => `It had a place in your day. Somewhere between setting off and coming home, out came ${x.name}.`],
    [
      'y05',
      (x) =>
        `${x.cap(x.num(x.days))} different days you could have left it where it was, and you put it in your pocket and took it with you.`,
    ],
    ['y06', () => `You know what it felt like, cold first thing and warm after a few throws.`],
    ['y07', (x) => `${x.name}, again. That's what it was: the one you had again.`],
    ['y08', () => `Nothing much to report. A ball, some afternoons, a wall that was good for it.`],
    ['y09', () => `You weren't finished. It was the sort of having where you assume another go.`, (x) => x.lost],
    ['y10', () => `Somewhere between the first day and the latest one, its bounce stopped surprising you. Mostly.`],
    [
      'y11',
      () =>
        `It came out with you more than once, which is already more than plenty of things from the bottom of a bag can say.`,
    ],
    ['y12', () => `Your hand got used to it. Hands are slow to hear news.`, (x) => x.lost],
    ['y13', () => `It was an everyday ball. That isn't a small job.`],
  ],
  begun: [
    ['b01', () => `You two had only got as far as liking each other.`],
    ['b02', () => `You were still finding out which way it goes off a corner.`],
    [
      'b03',
      (x) =>
        `${x.cap(x.n > 1 ? `${x.num(x.n)} bounces` : 'hardly a bounce')} in. That is about where you find out whether the name fits.`,
    ],
    ['b04', () => `It had started. You would not have said so to anyone.`],
    [
      'b05',
      () => `There was going to be more of this: throws you hadn't thought of yet, a bad one, a very good one.`,
      (x) => x.lost,
    ],
    ['b06', () => `Early days. Everything was still being decided, such as whether it was a lucky ball.`],
    [
      'b07',
      (x) =>
        `You know a few things about ${x.name}. Its colour. Roughly how high. It's a short list, and you're the only one who has it.`,
    ],
    ['b08', () => `You had just stopped being careful with it, which is when it gets good.`],
    ['b09', () => `Not a long time. Long enough to have started on habits.`],
    ['b10', (x) => `${x.name}: a name you had only just got used to saying.`],
    ['b11', () => `You were getting somewhere, you and this one.`],
    ['b12', () => `It hadn't had a chance to get properly scruffy.`],
  ],
  /* you had hardly begun */
  wanted: [
    [
      'h01',
      (x) =>
        `You leaned on that button as hard as you could, and out ${x.name} came. All that wanting, and then about a minute of having.`,
      (x) => x.machine && x.n < 15,
    ],
    [
      'h02',
      () => `This was the one behind the glass that you meant. You pressed like it could hear you.`,
      (x) => x.machine,
    ],
    [
      'h03',
      () => `You loved it on sight. Nothing had happened yet: it was round and it was that colour and that was enough.`,
    ],
    ['h04', (x) => `Some balls you just get. ${x.name} you got with both thumbs.`, (x) => x.machine],
    ['h05', () => `You were so pleased when it came out. That happened too, and it was all yours.`],
    ['h06', (x) => `${x.name} had a very good start. Not many get pressed for like that.`, (x) => x.machine],
    ['h07', () => `There was no sensible reason to want that one so much.`],
    [
      'h08',
      (x) =>
        `Your face, when it rolled down the chute. ${x.name} didn't see it, having no eyes to speak of, but it was a sight.`,
      (x) => x.machine,
    ],
    ['h09', (x) => `You wanted ${x.name} before it was ${x.name}.`],
    ['h10', () => `All that pressing. Both hands, probably a bit of a face.`, (x) => x.machine],
  ],
  few: [
    [
      'f01',
      (x) => `You'd hardly said hello. ${x.cap(x.num(x.n))} bounces by your shoes, and that's the lot.`,
      (x) => x.n <= 30,
    ],
    [
      'f02',
      (x) => `It was here for ${x.num(x.n)} bounces. You could very nearly do them again from memory.`,
      (x) => x.n <= 30,
    ],
    ['f03', () => `That was quick.`],
    ['f04', () => `You hadn't even decided what you thought of it.`],
    ['f05', () => `A coin, a clunk, a ball, and here you are.`, (x) => x.machine],
    ['f06', (x) => `${x.name} didn't even have time to get scuffed.`, (x) => !x.marks && x.n <= 30],
    ['f07', () => `You were still trying it out. It was doing fine.`, (x) => x.n > 0],
    ['f08', () => `It is all right to feel silly about minding. You had it for no time at all.`],
    ['f09', () => `You know how it bounced, more or less. Nobody else got that far.`],
    ['f10', () => `Short, this one.`],
    ['f11', (x) => `You had time to look at ${x.name} properly and give it a go or two.`, (x) => x.n > 0],
    ['f12', () => `Some of them are only passing through your hand.`],
    ['f13', () => `There wasn't time for anything to become a habit.`],
  ],
  hardly: [
    ['n01', () => `You had only just got it. It hadn't learned your hand and you hadn't learned which way it goes.`],
    ['n02', () => `That ball had no time to be anything but new.`],
    ['n03', (x) => `${x.name}. You had got as far as the name.`],
    ['n04', () => `The coin was hardly out of your fingers.`, (x) => x.machine],
    ['n05', () => `Well. That was brief.`],
    ['n06', () => `It still smelled of the machine, probably. You didn't get round to checking.`, (x) => x.machine],
    ['n07', () => `You hardly met.`],
    ['n08', () => `For a moment it was in your pocket, being yours.`],
    ['n09', () => `No scuffs, no stories. It left exactly as round as it came.`, (x) => !x.marks],
    ['n10', (x) => `If anybody asks about ${x.name}, you can say what colour.`],
    ['n11', () => `Blink, and there was a ball there.`],
    ['n12', () => `It never got its first proper throw with you.`, (x) => x.n === 0],
  ],
};

export const EXTRA = {
  /* its parent went the same way in the same place */
  again: [
    [
      'a01',
      (x) =>
        `${x.parent} was lost here too. You put the token in and got somebody new, and you brought it to the same town, because you don't stop going places.`,
    ],
    ['a02', (x) => `Here again. ${x.parent}, and now ${x.name}. You might give this spot a hard look.`],
    ['a03', (x) => `It runs in the family: ${x.name} went exactly the way ${x.parent} did.`],
    [
      'a04',
      (x) =>
        `You knew what this place could do. It had done it to ${x.parent}. You showed ${x.name} round it all the same.`,
    ],
    [
      'a05',
      (x) =>
        `${x.parent} and ${x.name} can't keep each other company, being balls, and gone. You can think of them together if you like.`,
    ],
  ],
  child: [
    ['c01', (x) => `It came to you out of ${x.parent}'s token.`],
    ['c02', (x) => `This was ${x.parent}'s little one.`],
    ['c03', (x) => `You had it because of ${x.parent}, who left you a token.`],
    ['c04', (x) => `${x.parent} came first, and ${x.name} never had to hear how good.`],
    ['c05', (x) => `Now there's ${x.parent} to remember, and ${x.name} next to it.`],
  ],
  /* told you its dream, and it hasn't happened */
  told: [
    ['o01', (x) => `${x.name} wanted ${x.wish}. You're the one who knows that now.`],
    ['o02', (x) => `${x.name} had told you: it wanted ${x.wish}.${x.tries ? ` You tried ${x.times(x.tries)}.` : ''}`],
    ['o03', (x) => `There is still this, unfinished. ${x.name} wanted ${x.wish}.`],
    [
      'o04',
      (x) =>
        `You tried ${x.times(x.tries)} to give ${x.name} what it asked for, ${x.wish}. That is how many goes you got.`,
      (x) => x.tries && x.lost,
    ],
    [
      'o05',
      (x) => `${x.name} wanted ${x.wish}. It didn't happen, and there's no making that sound better.`,
      (x) => x.lost,
    ],
    ['o06', (x) => `The last you heard on the subject, ${x.name} still wanted ${x.wish}.`],
  ],
  /* and it did */
  reached: [
    ['q01', (x) => `${x.name} wanted ${x.wish}, and you two did it.`],
    ['q02', (x) => `${x.name} got its wish: ${x.wish}. You were the other half of it.`],
    ['q03', (x) => `Remember, it wanted ${x.wish}. Done. That one is finished and nothing can get at it.`],
    [
      'q04',
      (x) => `It asked you for one thing, ${x.wish}, and you didn't laugh, or if you did you went and did it anyway.`,
    ],
    ['q05', (x) => `And it had wanted ${x.wish}. Had. You saw to that.`],
  ],
  /* it never got as far as telling */
  unsaid: [
    ['u01', (x) => `There was a dream it hadn't told you yet. ${x.hint}`, (x) => x.hint],
    ['u02', (x) => `${x.hint} You never did find out what that was about.`, (x) => x.hint && x.lost],
    ['u03', (x) => `It was working up to something. ${x.hint}`, (x) => x.hint],
    ['u04', (x) => `${x.name} had something it hadn't said.`],
    ['u05', (x) => `${x.name} was going to tell you something. That much you could see.`],
    ['u06', (x) => `You had noticed things. ${x.hint} You were getting close.`, (x) => x.hint],
    ['u07', (x) => `Whatever ${x.name} wanted, it hadn't found the way to put it.`],
  ],
  fav: [
    ['v01', (x) => `${x.name} was the one with the star.`],
    ['v02', (x) => `${x.name} was your favorite. You're allowed one, and that was the one.`],
    ['v03', () => `Of all of them, this.`],
    ['v04', (x) => `The star was on ${x.name}.`],
    ['v05', () => `Your favorite, too. Of course it is the favorite that gets thrown.`],
  ],
  /* you didn't think much of it at first */
  shrug: [
    ['s01', (x) => `You shrugged when ${x.name} came out of the machine. You aren't shrugging.`, (x) => x.machine],
    ['s02', () => `To think you nearly didn't care which one you got.`],
    ['s03', (x) => `At the machine you gave ${x.name} about half a look.`, (x) => x.machine],
    ['s04', () => `It didn't impress you at first. It didn't try to. It just went on being there.`],
    ['s05', () => `"Oh. That one." That was about the size of it, the day you got it.`],
  ],
  /* you chose to leave it */
  gaveup: [
    ['l01', () => `Leaving it behind doesn't go back and undo any of that.`],
    ['l02', () => `You're allowed to choose this. It did happen, though.`],
    ['l03', (x) => `${x.name} won't know you aren't coming. You will.`],
    ['l04', () => `There. Decided.`],
    ['l05', () => `It's in one place and you'll be in others.`],
    ['l06', (x) => `Say the name once more if you want to: ${x.name}.`],
  ],
};

export const HOW = {
  lay: [
    ['lay1', () => `It was lying in the road, and you were still looking for it.`],
    ['lay2', () => `It had come to rest in the road before you could get to it.`],
    ['lay3', () => `It wasn't even moving. It was just there, in the way of things.`],
    ['lay4', () => `You hadn't reached it yet. The traffic didn't wait.`],
    ['lay5', () => `It lay where it stopped, and where it stopped was the road.`],
  ],
  stroll: [
    [
      'str1',
      (x) =>
        `You were only walking along together.${x.k > 5 ? ` ${x.k} bounces in a row, and then one went wide.` : ''}`,
    ],
    ['str2', () => `No shot, no dare. You were strolling, and the ball got away from you.`],
    ['str3', (x) => `Down, up, down, up${x.k > 5 ? `, ${x.k} times` : ''}, and then down and not up.`],
    ['str4', () => `It only takes one bad bounce, and there it was.`],
    ['str5', () => `One bounce caught an edge and went its own way.`],
    [
      'str6',
      (x) =>
        `It happened on a walk${x.k > 5 ? `, after ${x.k} good ones` : ''}. Nothing about that bounce looked special.`,
    ],
  ],
  dare: [
    ['dar1', () => `It was a dare. You took it, and the ball went where you sent it.`],
    ['dar2', () => `Somebody dared you. You said yes with this ball in your hand.`],
    ['dar3', () => `A dare, your throw, no take-backs.`],
    ['dar4', () => `You had taken the dare. There was no putting it back after that.`],
    ['dar5', () => `It was for a dare, which seemed an excellent reason at the time.`],
  ],
  match: [
    ['mat1', () => `You were playing for letters, it was your turn, and this was the one in your hand.`],
    ['mat2', () => `It was a match, and everybody was waiting for your throw.`],
    ['mat3', () => `Your turn came round in the game, and you threw what you had.`],
    ['mat4', () => `You were in the middle of a match.`],
    ['mat5', () => `It went during a game, with the others looking on.`],
  ],
  called: [
    ['cal1', (x) => `You said it first, out loud: ${x.shot}. Then you threw it, and you meant it.`],
    ['cal2', (x) => `“${x.cap(x.shot)},” you said.`],
    ['cal3', (x) => `You called it, “${x.shot}”, and let go.`],
    ['cal4', (x) => `The plan was “${x.shot}”. It was a plan right up to the moment it left your fingers.`],
    ['cal5', (x) => `You had it all worked out: ${x.shot}.`],
    ['cal6', (x) => `${x.cap(x.shot)}. That was what you told it to do.`],
  ],
  danger: [
    ['ris1', () => `It was a bad spot to throw from. You knew, and you let go.`],
    ['ris2', () => `You looked at where you were standing, and threw anyway.`],
    ['ris3', () => `That was never a safe one.`],
    ['ris4', () => `You could see what might happen. You threw from there anyway.`],
    ['ris5', () => `The place was trouble. It was also a very good throw to try.`],
    ['ris6', () => `You took the chance with it.`],
  ],
  plain: [
    ['pla1', () => `It was an ordinary throw, the kind you don't think about.`],
    ['pla2', () => `You threw it. It kept going.`],
    ['pla3', () => `Nothing about that throw said this was the one.`],
    ['pla4', () => `It left your hand the way it had before, and then it didn't do the rest.`, (x) => x.n > 2],
    ['pla5', () => `One easy throw, a little off.`],
    ['pla6', () => `You weren't even trying anything.`],
    ['pla7', () => `A bounce you didn't see coming, and another after it.`],
    ['pla8', () => `It was just a throw.`],
  ],
};

export const LAST = {
  touched: [
    ['end1', (x) => `The last thing it touched was ${x.touched}.`],
    ['end2', (x) => `It went by way of ${x.touched}.`],
    ['end3', (x) => `${x.cap(x.touched)} had the last bounce, not you.`],
    ['end4', (x) => `Off ${x.touched}, and that was the end of it.`],
    ['end5', (x) => `You may look at ${x.touched} differently for a while.`],
    ['end6', (x) => `The last you heard of it was against ${x.touched}.`],
  ],
  /* it went where it had wanted to go */
  giftClose: [
    ['gic1', () => `You could have held on to it. You gave it what it asked for.`],
    ['gic2', () => `This one you didn't lose. You know exactly what happened.`],
    ['gic3', () => `Your hand is empty, and you did that on purpose.`],
    ['gic4', () => `Wave, if you like. Nobody will ask.`],
    ['gic5', () => `It would have stayed with you. It had something else to do first, and you let it.`],
  ],
  gift: [
    ['gif1', () => `It asked, and you took it there.`],
    ['gif2', () => `That was where it wanted to be.`],
    ['gif3', () => `Off it went, to do its thing.`],
    ['gif4', () => `You helped it get where it was going.`],
    ['gif5', () => `Goodbye, then. Good luck with it.`],
  ],
};
