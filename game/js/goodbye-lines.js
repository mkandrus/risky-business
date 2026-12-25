// What a ball says when it is gone, in its own voice. goodbyes.js works out which voice a ball has, and picks.
// Each ball talks about what it is busy with. It has opinions and wrong ideas, it is silly the way a child's game is silly, and it
// is fond of you only sideways, by bothering to say all this. No jokes built for a punchline, no yearning.
// It may see things after it has gone that the game never records. It must never be wrong about what the player did.
// A line is [id, words(x), when(x)?]. The words may use only what `when` has checked, besides name, at and town.
// Ids stay as they are: saved games remember which lines were heard. No drawing and no imports in here.
//
// x: { name, at ("in the sea", "down the gutter"), town (where it went), n (bounces), days, walked (metres), saved, search,
//      grate, towns: [names], shot: { t, town }, wish ("to ..."), secret ("to ..."), tries, num(), times(), list(), cap() }

export const VOICES = {
  /* a ball with a title, or one that carries on as if it had one */
  grand: {
    token: ' I have left you a golden token for the machine, and you may consider it a great honour.',
    water: [
      [
        'gw1',
        (x) =>
          `I am ${x.at}, and I have looked it over, and it is mine now. It is very badly kept. There is a boot floating about in here that nobody has claimed, so I have appointed it to stand guard while I rest.`,
      ],
    ],
    under: [
      [
        'gu1',
        (x) =>
          `I have moved ${x.at}. It is a long, low residence with a stream running through the middle of it, and I intend to have it swept. A rat came to look at me and did not bow, which I put down to nobody having taught him.`,
      ],
    ],
    high: [
      [
        'gh1',
        () =>
          `I have gone up. From here I can see the whole of my territory, which is larger than I had been told, and a great deal of it is washing. A pigeon is standing next to me as though we were equals. I am going to let it, for today.`,
      ],
    ],
    moving: [
      [
        'gm1',
        (x) =>
          `I am ${x.at}, and I wish it to be known that this is an official journey. Nobody else here has noticed, so I have been looking very important at them, and I believe one person very nearly understood.`,
      ],
    ],
    among: [
      [
        'ga1',
        (x) =>
          `I am ${x.at}. The others present seem to think that I am one of them, and I have decided to be gracious about it until supper, after which there will have to be a serious conversation about who sits where.`,
      ],
    ],
    flat: [
      [
        'gf1',
        (x) =>
          `This is completely unacceptable. I stopped precisely where I meant to stop, in ${x.town}, and the driver was not informed. I am about to make a noise that is far beneath my position, and I would be grateful if you did not laugh until he has gone.`,
      ],
    ],
    left: [
      [
        'gl1',
        (x) =>
          `So I am to stay in ${x.town}. Very well. I had been meaning to take charge of it for some time, the whole place has been getting on without anybody, and I shall start with the dogs, who go wherever they like.`,
      ],
    ],
    taken: [
      [
        'gt1',
        () =>
          `I have accepted a position with another household. Their hands are untrained and they have not yet grasped how I am to be addressed, so I have a great deal of work ahead of me, beginning with the small one who keeps sniffing me.`,
      ],
    ],
    rome: [
      [
        'gr1',
        (x) =>
          `I am ${x.at}, which is the first sensible arrangement anyone has made for me. The guard sleeps, so I have taken over his duties, and so far not one person has got past me who was not already allowed.`,
      ],
    ],
    gone: [
      [
        'gg1',
        (x) =>
          `You will want to know where I am, and I am not able to tell you, because nobody here in ${x.town} has put up a single sign. I shall be making a complaint, as soon as I find somebody with a desk.`,
      ],
    ],
    gift: [
      [
        'gd1',
        (x) =>
          `You will recall that I wanted ${x.wish}. It has been done, and done more or less properly, and I am now occupied with it and cannot be disturbed, although you may tell people that you know me.`,
      ],
    ],
    short: [
      [
        'gs1',
        (x) =>
          `We had ${x.num(x.n)} bounces, which is hardly time to explain the rules to you, and there are a great many rules. The first one was going to be about how high.`,
        (x) => x.n > 1 && x.n < 40,
      ],
      [
        'gs2',
        () =>
          `Our acquaintance has been brief, and you have not yet been told how things are done, so you will simply have to guess, and I expect you will guess wrongly about breakfast.`,
      ],
    ],
    days: [
      [
        'gy1',
        (x) =>
          `I have supervised you for ${x.num(x.days)} days now. You are coming along, although your catching still lacks ceremony, and I want you to practise that with whoever comes next.`,
        (x) => x.days > 1,
      ],
      [
        'gy2',
        () =>
          `I had only just begun getting your affairs in order. There is the matter of the way you stand, and the matter of your left hand, and I have made a list, which you cannot see because it is in my head.`,
      ],
    ],
    rescued: [
      [
        'gr2',
        () =>
          `I have been mislaid before, as you know, and everybody behaved very well about it, especially me, who pretended to have been inspecting the area.`,
      ],
    ],
    walked: [
      [
        'gk1',
        (x) =>
          `I should like it recorded that I once proceeded ${x.walked} metres beside you without a single incident. People stood aside. One of them was carrying a ladder and could not help it, but he stood aside.`,
        (x) => x.walked,
      ],
    ],
    dared: [
      [
        'gx1',
        (x) =>
          `There was the affair of “${x.shot.t}” in ${x.shot.town}, which I permitted. I want you to understand that I permitted it, and that the landing was exactly what I had in mind all along, or very close.`,
        (x) => x.shot,
      ],
    ],
    travelled: [
      [
        'gv1',
        (x) =>
          `I have now visited ${x.list(x.towns)}, and in each of them the floor was wrong in its own way. I have been too polite to mention it until today.`,
        (x) => x.towns.length > 1,
      ],
    ],
    told: [
      [
        'go1',
        (x) =>
          `There remains the business of my wanting ${x.wish}. It has not been attended to. I am not angry, I am writing it down.`,
      ],
    ],
    reached: [
      [
        'gq1',
        (x) =>
          `I did get ${x.wish}, you remember, and I have been unbearable about it ever since, and intend to go on.`,
      ],
    ],
    secret: [
      [
        'gz1',
        (x) =>
          `Since I shall not get another audience I will mention that I did want something, which was ${x.secret}. A person in my position does not go about asking, and you will not repeat it to the others.`,
      ],
    ],
  },

  /* small and fast, and telling you about it while it happens */
  quick: {
    token: ' Oh, and I left you a gold token thing for the machine, don’t drop it, it’s really small.',
    water: [
      [
        'qw1',
        (x) =>
          `I’m ${x.at}! I’m going really fast and I’m not even doing anything, the water’s doing all of it, which I think is cheating but I’m allowing it. There’s a stick next to me and I am beating the stick.`,
      ],
    ],
    under: [
      [
        'qu1',
        (x) =>
          `I went ${x.at} and you should see how long it is, it just keeps going, and I’ve been racing a bottle top the whole way and he’s good, he’s really good, but he’s flat so he keeps getting stuck on things.`,
      ],
    ],
    high: [
      [
        'qh1',
        () =>
          `I’m up! I’m so far up! I can see a man’s bald bit and a whole table of socks and there’s a bird looking at me like I’m an egg, I’m not an egg, I keep telling him, and he keeps looking.`,
      ],
    ],
    moving: [
      [
        'qm1',
        (x) =>
          `I’m ${x.at} and it’s moving and I didn’t have to do any bouncing at all, so I’m doing some anyway, little ones, to make us go faster, and I really think it’s working because we just went past a dog.`,
      ],
    ],
    among: [
      [
        'qa1',
        (x) =>
          `I’m ${x.at}! Everybody here is very slow. I’ve explained that I’m a ball and they didn’t even look up, so I’m going round each one of them separately, and that’s going to take me until about bedtime.`,
      ],
    ],
    flat: [
      [
        'qf1',
        () =>
          `I was stopped! I was completely stopped, and I want that known, because if I’d been going nothing would have caught me, but I was having a look at a bit of gum, and it was very interesting gum, and then there was all this wheel.`,
      ],
    ],
    left: [
      [
        'ql1',
        (x) =>
          `Staying in ${x.town}? Fine, good, great, because I haven’t done the whole of it yet. There’s a slope near here that I’ve had my eye on, and I’m going down it as soon as somebody kicks me by accident.`,
      ],
    ],
    taken: [
      [
        'qt1',
        () =>
          `I’m with somebody else now and they keep me in a bag with a banana. The banana and I are not getting on. I think it’s getting bigger, or browner, one of the two, and I’m keeping an eye on it.`,
      ],
    ],
    rome: [
      [
        'qr1',
        (x) =>
          `I’m ${x.at} and I’m supposed to be keeping still, which I’m doing extremely fast. There are people walking past all day and I’ve counted nine hundred shoes, except I lost my place, so now it’s four.`,
      ],
    ],
    gone: [
      [
        'qg1',
        () =>
          `I don’t know where this is! It’s brilliant! It’s got a smell like soup and a noise like somebody dragging a chair, and I’m going to find out which way is downhill and then I’m going there.`,
      ],
    ],
    gift: [
      [
        'qd1',
        (x) =>
          `It’s happening! I wanted ${x.wish}, and it’s happening right now, this is me doing it, I can’t stop to talk, except to say that it’s even better than I thought and bumpier.`,
      ],
    ],
    short: [
      [
        'qs1',
        (x) =>
          `We only did ${x.num(x.n)} bounces! I had so many more, I had a sideways one I was saving, you hadn’t seen anything, I was still on the warming up ones.`,
        (x) => x.n > 1 && x.n < 40,
      ],
      [
        'qs2',
        () =>
          `That was so quick, even for me, and I’m the quick one. I hadn’t decided yet what my best bounce was going to be, although I had it down to about eleven.`,
      ],
    ],
    days: [
      [
        'qy1',
        (x) =>
          `We’ve done ${x.num(x.days)} days and I’ve been getting faster on every one of them, I don’t know if you noticed, you probably couldn’t see because of how fast.`,
        (x) => x.days > 1,
      ],
      [
        'qy2',
        () =>
          `I was going to show you a thing where I go off two walls and behind your knee. I haven’t done it yet, so I’ll practise on my own and you can imagine it.`,
      ],
    ],
    rescued: [
      [
        'qr2',
        () =>
          `Remember when I was gone and then I wasn’t? I’ve been telling everybody about it, and in the version I tell there’s an eagle, and you’re very brave, and the eagle is sorry.`,
      ],
    ],
    walked: [
      [
        'qk1',
        (x) =>
          `We did ${x.walked} metres once without me going off anywhere, and that was the hardest thing I have ever done, because there were so many places to go off to.`,
        (x) => x.walked,
      ],
    ],
    dared: [
      [
        'qx1',
        (x) =>
          `“${x.cap(x.shot.t)}”! In ${x.shot.town}! Best thing I ever did, and I want you to tell people I did it on purpose, all of it, including the wobbly part in the middle.`,
        (x) => x.shot,
      ],
    ],
    travelled: [
      [
        'qv1',
        (x) =>
          `I’ve bounced in ${x.list(x.towns)} now, and I’ve worked out that they’re all the same big floor with different people standing on it.`,
        (x) => x.towns.length > 1,
      ],
    ],
    told: [
      [
        'qo1',
        (x) =>
          `Also I still want ${x.wish}, so if you see it happening to anybody else, tell them that was mine first.`,
      ],
    ],
    reached: [
      ['qq1', (x) => `And I got ${x.wish}, did you see, I did get that, and I’ve only gone on about it a bit.`],
    ],
    secret: [
      [
        'qz1',
        (x) =>
          `OK quickly, there’s a thing I wanted and never said because it isn’t a fast thing. It was ${x.secret}. Don’t look at me like that, I’ve said it now and I’m going.`,
      ],
    ],
  },

  /* heavy, practical, has had a think */
  heavy: {
    token: ' There’s a gold token for the machine as well. I’d have left something bigger but that’s what there was.',
    water: [
      [
        'hw1',
        (x) =>
          `Right, I’m ${x.at}, at the bottom of it, obviously. I’ve had a think and I reckon this is where all the heavy things go, because there’s a spoon down here and half a brick, and we’re getting along fine without saying anything.`,
      ],
    ],
    under: [
      [
        'hu1',
        (x) =>
          `I’ve gone ${x.at}. It’s a solid bit of work, proper stone, and I’ve been knocking into it on the way along to test it. So far it’s holding up, though I’ve got my doubts about a corner further on.`,
      ],
    ],
    high: [
      [
        'hh1',
        () =>
          `I’m on a roof. I didn’t know I could get on a roof, I thought that was for light things and cats. One of the tiles has cracked and I want it understood that it was cracked before, or it was about to be.`,
      ],
    ],
    moving: [
      [
        'hm1',
        (x) =>
          `I’m ${x.at}. It’s slowed down a bit since I got on, which I put down to me. Nobody’s thanked me for keeping it steady but that’s what I’m doing, I’m sat right in the middle and I’m not budging.`,
      ],
    ],
    among: [
      [
        'ha1',
        (x) =>
          `I’m ${x.at}. I’ve put myself right in the middle and had a look round from there, and it’s all right, quite warm, and I’m going to stay put until somebody tips me out.`,
      ],
    ],
    flat: [
      [
        'hf1',
        () =>
          `Well, that was something heavier than me. I didn’t think there was one. I want to know what it weighs, because if it’s only a bit more then I’d like another go when I’m the right shape again.`,
      ],
    ],
    left: [
      [
        'hl1',
        (x) =>
          `So it’s ${x.town} for me. That’s fair enough, I’m a lot to lug about. I’ll find a bit of floor that slopes the right way and have a sit, and if anybody wants a door holding open they know where I am.`,
      ],
    ],
    taken: [
      [
        'ht1',
        () =>
          `Somebody else has picked me up. They said “oof”, so we’re off to a good start. I’m in a coat pocket now and the coat is hanging all to one side, and they haven’t worked out why yet.`,
      ],
    ],
    rome: [
      [
        'hr1',
        (x) =>
          `I’m ${x.at}. They’ve put some very old heavy things round here, great big lumps of marble, and I’ve been getting to know them. None of them bounce. I’ve not mentioned it, it’d be rude.`,
      ],
    ],
    gone: [
      [
        'hg1',
        () =>
          `I couldn’t tell you where I’ve ended up. It’s flat and it’s quiet and I’ve stopped, and when I’ve stopped I’ve stopped, so this is it until something bigger comes along and has an idea.`,
      ],
    ],
    gift: [
      [
        'hd1',
        (x) =>
          `Now then. I wanted ${x.wish}, and here I am doing it, and it turns out it takes a fair bit of weight to do it properly, so it’s a good job it was me.`,
      ],
    ],
    short: [
      [
        'hs1',
        (x) =>
          `${x.cap(x.num(x.n))} bounces we had. I was only getting the weight of you. You’re a light one, I’d say.`,
        (x) => x.n > 1 && x.n < 40,
      ],
      [
        'hs2',
        () =>
          `We didn’t get long. I never found out if your floor at home is any good, and I’d have liked to test it, gently, the once.`,
      ],
    ],
    days: [
      [
        'hy1',
        (x) =>
          `We’ve had ${x.num(x.days)} days, and in that time I’ve tested a lot of walls for you. Most are sound. I didn’t like to bother you about the others.`,
        (x) => x.days > 1,
      ],
      [
        'hy2',
        () =>
          `We hadn’t finished. I was going to get you throwing with more legs in it, and I had a wall picked out for us to start on, a big ugly one.`,
      ],
    ],
    rescued: [
      [
        'hr3',
        () =>
          `I’ve been got back before, and I appreciate that can’t have been easy, me being what I am. I did try rolling to meet everybody halfway, in my head.`,
      ],
    ],
    walked: [
      [
        'hk1',
        (x) =>
          `That time we went ${x.walked} metres, I enjoyed that. You don’t often get the chance to hit the same ground over and over until it knows who you are.`,
        (x) => x.walked,
      ],
    ],
    dared: [
      [
        'hx1',
        (x) =>
          `I still think about “${x.shot.t}” in ${x.shot.town}. I came in like a bag of spanners. Good bit of work by the pair of us.`,
        (x) => x.shot,
      ],
    ],
    travelled: [
      [
        'hv1',
        (x) => `I’ve hit ${x.list(x.towns)} now, and I can tell you the stone isn’t the same, whatever they say.`,
        (x) => x.towns.length > 1,
      ],
    ],
    told: [['ho1', (x) => `I never did get ${x.wish}. I’ve not gone off the idea, so if it comes up, I’m interested.`]],
    reached: [['hq1', (x) => `We did get ${x.wish}, didn’t we, and I don’t care who knows it.`]],
    secret: [
      [
        'hz1',
        (x) =>
          `While I’m at it, there was a thing I wanted, which was ${x.secret}. I didn’t bring it up because it sounded soft, and it still does.`,
      ],
    ],
  },

  /* mended, or a bit tired: has been about, has remedies and a system */
  old: {
    token: ' I’ve left you a gold token for the machine. Don’t spend it on the first thing you see.',
    water: [
      [
        'ow1',
        (x) =>
          `Now I’m ${x.at}, and it is exactly as damp as I’ve always said it would be. I’m floating with my best seam uppermost so that it dries, and I’ve told a crisp packet what I think of the way he’s carrying on.`,
      ],
    ],
    under: [
      [
        'ou1',
        (x) =>
          `So it’s ${x.at} at my time of life. They don’t build these the way they did, there’s a draught, and somebody has left a perfectly good button down here which I’m having for my collection, once I’ve started one.`,
      ],
    ],
    high: [
      [
        'oh1',
        () =>
          `I’m up on the tiles. The sun gets round to me about mid-morning, which is good for my cracks, and there’s a television aerial that hums, so I’ve got something to complain about. Honestly I could do a lot worse.`,
      ],
    ],
    moving: [
      [
        'om1',
        (x) =>
          `I’m ${x.at} and nobody offered me a seat, so I’ve wedged myself. It’s going much too fast for the conditions. I’ve mentioned it twice, and I’ll be mentioning it again at the next bump.`,
      ],
    ],
    among: [
      [
        'oa1',
        (x) =>
          `I’m ${x.at}. They’re a friendly enough lot but they’ve no system at all, things just go anywhere, so I’ve begun sorting them by size, and I expect to be thanked round about the spring.`,
      ],
    ],
    flat: [
      [
        'of1',
        () =>
          `Well, there goes all that mending. I knew a person should look both ways and I was only looking the one, on account of a very good piece of string I’d spotted, which you’re welcome to if it’s still there.`,
      ],
    ],
    left: [
      [
        'ol1',
        (x) =>
          `You’re leaving me in ${x.town}, and I can’t say I blame you, I’d have left me some while ago, I do go on. I shall find a doorstep that gets the afternoon and tell people they’re doing things wrong.`,
      ],
    ],
    taken: [
      [
        'ot1',
        () =>
          `I’ve been taken in by strangers. They’ve put me on a shelf next to a china frog, who is chipped, and hasn’t done the first thing about it, so there’s my winter sorted out.`,
      ],
    ],
    rome: [
      [
        'or1',
        (x) =>
          `I’m ${x.at}. It’s all very grand, and half of it wants mending, you can see the cracks from here. I’ve been eyeing up the guard’s elbow too, which has worn right through.`,
      ],
    ],
    gone: [
      [
        'og1',
        () =>
          `I’ve no idea where I’ve got to, and I’m not asking, because the last time I asked anybody the way they sent me round by a bakery. I’ll stop here until it looks familiar.`,
      ],
    ],
    gift: [
      [
        'od1',
        (x) =>
          `Well, I said I wanted ${x.wish}, and I’m doing it, at my age, with my seams. If I come apart I come apart, and you can tell them I looked very well while it was happening.`,
      ],
    ],
    short: [
      [
        'os1',
        (x) =>
          `Only ${x.num(x.n)} bounces, and I hadn’t even got to telling you about my cracks. There’s a story to each one and some of them have two.`,
        (x) => x.n > 1 && x.n < 40,
      ],
      [
        'os2',
        () =>
          `We’d barely met and I had a lot of advice stored up, mostly about socks. Dry them properly. That’s the main one.`,
      ],
    ],
    days: [
      [
        'oy1',
        (x) =>
          `We’ve had ${x.num(x.days)} days, and I don’t think you listened on a single one of them, but you did take me out, and I got a lot said.`,
        (x) => x.days > 1,
      ],
      [
        'oy2',
        () =>
          `I was going to teach you the right way to throw a thing, which is how my sort have always liked it, low and with some manners.`,
      ],
    ],
    rescued: [
      [
        'or2',
        () =>
          `I’ve been lost before, with you and very likely without you, and it’s never as bad as the first five minutes. You take stock, you see what’s lying about.`,
      ],
    ],
    walked: [
      [
        'ok1',
        (x) =>
          `The ${x.walked} metres was my favourite bit of business. Nothing fancy, nothing flung, a sensible pace, and I had a good look at the state of people’s front steps.`,
        (x) => x.walked,
      ],
    ],
    dared: [
      [
        'ox1',
        (x) =>
          `I told you “${x.shot.t}” in ${x.shot.town} was a silly idea, or I would have if I could have got a word in, and then it came off, and I’ve had to keep quiet about it since.`,
        (x) => x.shot,
      ],
    ],
    travelled: [
      [
        'ov1',
        (x) => `${x.cap(x.list(x.towns))}. I’ve seen the lot now, and not one of them sweeps under anything.`,
        (x) => x.towns.length > 1,
      ],
    ],
    told: [
      [
        'oo1',
        (x) =>
          `I never did get ${x.wish}. I’ve put it by with the other things I’m going to do when somebody sees to my seams.`,
      ],
    ],
    reached: [['oq1', (x) => `And I got ${x.wish}, which at my age is more than I was expecting.`]],
    secret: [
      [
        'oz1',
        (x) =>
          `I’ll tell you something now that I’ve kept in one of my cracks. I wanted ${x.secret}. There. It’ll want airing.`,
      ],
    ],
  },

  /* very light: distracted, halfway through something */
  light: {
    token: ' There’s a gold token somewhere, for the machine. It was too heavy for me so I’ve put it down.',
    water: [
      [
        'lw1',
        (x) =>
          `I’m ${x.at}, except only the very bottom of me, and the rest is just sitting here having the wind. There’s another one of me underneath, upside down, and he does everything I do, so we’re doing circles.`,
      ],
    ],
    under: [
      [
        'lu1',
        (x) =>
          `I seem to have gone ${x.at}, and I was going to be upset, but every time a drip comes down I go up a little bit on the ripple, and I’ve been doing that for, well, several drips now, and I’ve lost the thread.`,
      ],
    ],
    high: [
      [
        'lh1',
        () =>
          `I’m going over things. Roof, roof, a lady shaking a rug, roof. I did mean to come down, and I’ve still got it on my list, only there was some warm air off a chimney and it seemed a shame to waste it.`,
      ],
    ],
    moving: [
      [
        'lm1',
        (x) =>
          `I’m ${x.at}, and I can’t tell whether it’s me going or everything else. I’ve decided it’s everything else. A whole bakery just went past, followed by a man eating something out of it.`,
      ],
    ],
    among: [
      [
        'la1',
        (x) =>
          `I’m ${x.at}, sort of on top of it all. Somebody keeps poking me to see if I’ll go away and I won’t, I come straight back, and I think they’re starting to take it personally.`,
      ],
    ],
    flat: [
      [
        'lf1',
        () =>
          `Pop, it went. I’ve always wondered what I had inside me and it turns out it’s mostly more outside, which has gone off up the street, and I’m supposed to be keeping an eye on it.`,
      ],
    ],
    left: [
      [
        'll1',
        (x) =>
          `Am I stopping in ${x.town}? All right. I hadn’t really noticed which one this was, I was watching a feather, and the feather’s stopping too, so the two of us are going to see what the pigeons are up to.`,
      ],
    ],
    taken: [
      [
        'lt1',
        () =>
          `I’ve gone off with somebody who has a red suitcase. I don’t know their name and I haven’t looked at their face, because the suitcase has a little wheel that squeaks and I can’t get enough of it.`,
      ],
    ],
    rome: [
      [
        'lr1',
        (x) =>
          `I’m ${x.at}, and there’s a draught that lifts me a finger’s width every time somebody opens a door, so I’m flying, really, on and off, in a very religious way.`,
      ],
    ],
    gone: [
      [
        'lg1',
        () =>
          `This is somewhere. There’s a sort of yellow light, and a smell of oranges, or it might be a sound of oranges, and I was going to tell you something about it but a moth has arrived.`,
      ],
    ],
    gift: [
      [
        'ld1',
        (x) =>
          `Oh! This is the thing. I wanted ${x.wish}, and I’d forgotten for a moment, and now I’m in the middle of it and it’s ever so tickly.`,
      ],
    ],
    short: [
      [
        'ls1',
        (x) =>
          `Did we only do ${x.num(x.n)}? I thought there were more, but I was looking at a window for one of them and a cloud for another.`,
        (x) => x.n > 1 && x.n < 40,
      ],
      [
        'ls2',
        () =>
          `I hadn’t got round to noticing you properly. You’re the one with the shoes, I’m fairly sure. They’re good shoes.`,
      ],
    ],
    days: [
      [
        'ly1',
        (x) =>
          `We’ve had ${x.num(x.days)} days, I think, unless some of them were the same one going round again. I liked the one with the dog.`,
        (x) => x.days > 1,
      ],
      [
        'ly2',
        () =>
          `I was in the middle of learning everything. I’d got as far as which way up the sky goes, and that somebody round here sneezes.`,
      ],
    ],
    rescued: [
      [
        'lr2',
        () =>
          `This has happened before, hasn’t it, me not being where you left off. It turned out fine that time, I seem to remember, although I mostly remember a beetle.`,
      ],
    ],
    walked: [
      [
        'lk1',
        (x) =>
          `There was that long go, ${x.walked} metres, where I kept trying to see over a wall and never quite managed it.`,
        (x) => x.walked,
      ],
    ],
    dared: [
      [
        'lx1',
        (x) =>
          `We did “${x.shot.t}” in ${x.shot.town}. I was as surprised as anybody, I was thinking about soup at the time.`,
        (x) => x.shot,
      ],
    ],
    travelled: [
      [
        'lv1',
        (x) =>
          `I’ve been to ${x.list(x.towns)}, and in one of them the air is much better for me, only I didn’t write down which.`,
        (x) => x.towns.length > 1,
      ],
    ],
    told: [
      [
        'lo1',
        (x) =>
          `Oh, and I never got ${x.wish}. I did remember it, just then, and I’d like that noted before it goes again.`,
      ],
    ],
    reached: [['lq1', (x) => `I did get ${x.wish}, didn’t I, I’m nearly certain, it had a very good middle.`]],
    secret: [
      [
        'lz1',
        (x) =>
          `There was something. Hold on. Yes. I wanted ${x.secret}, and I kept meaning to say and then there’d be a butterfly.`,
      ],
    ],
  },

  /* what most balls are: sure of its facts, and wrong about nearly all of them */
  plain: {
    token: ' I’ve left you a gold token for the machine. I think it’s what they use for money in there.',
    water: [
      [
        'pw1',
        (x) =>
          `Good news, I’m ${x.at}, and I’ve worked it out: it’s a puddle that nobody has wiped up in ages. I’m going to get to the other side of it, which I can’t see yet, so I’ve allowed until lunch.`,
      ],
      [
        'pw2',
        (x) =>
          `I’m ${x.at}. A fish came up and looked at me, and I did my best bounce at him to show that I’m friendly, only it doesn’t work on water, so now he thinks I just stare.`,
      ],
    ],
    under: [
      [
        'pu1',
        (x) =>
          `I’m ${x.at}, which I now understand is where the night is kept when it’s daytime. It’s all stacked up down here. I’m being careful not to knock any of it over before this evening.`,
      ],
      [
        'pu2',
        (x) =>
          `Don’t worry about the noise, that’s me, I’m ${x.at} and I’m trying out the echo. It says everything I say but later, so I think it’s not very bright, and I’m going to teach it some new words.`,
      ],
    ],
    high: [
      [
        'ph1',
        () =>
          `I’m on top of a house! I always thought they were solid all the way through, but there’s a chimney with smoke coming out, so somebody must have left a fire in it, and I feel I should tell someone.`,
      ],
      [
        'ph2',
        () =>
          `I went over. There’s a whole other side to houses, did you know that? It’s where they keep the bins and the big underpants, and a cat who has clearly been in charge of it for years.`,
      ],
    ],
    moving: [
      [
        'pm1',
        (x) =>
          `I’m ${x.at}. I’m fairly sure I’m driving it, because every time I roll left we go left shortly afterwards, or right, and I’m still ironing that part out.`,
      ],
      [
        'pm2',
        (x) =>
          `I’m ${x.at}, off on business. I don’t know what the business is yet but everybody else here looks as if they’ve got some, so I’m looking the same way they are.`,
      ],
    ],
    among: [
      [
        'pa1',
        (x) =>
          `I’m ${x.at}, and they’ve taken to me straight away, by which I mean nobody has thrown me out. I’ve been asked to stay for tea, or possibly I’ve been asked to move, it was hard to say.`,
      ],
      [
        'pa2',
        (x) =>
          `I live ${x.at} now. It took a moment to get the rules. Mostly you keep still, and if something sniffs you, you let it, and on no account do you mention that you’re rubber.`,
      ],
    ],
    flat: [
      [
        'pf1',
        () =>
          `So it turns out the road is for the big round things and not for the small round things, which is a rule nobody told me, and I’d like a word with whoever is in charge of round.`,
      ],
      [
        'pf2',
        () =>
          `I’m flat now. I’ve had a look on the bright side and I’ll fit under doors, and nobody can say I’m likely to roll off a table, so I’m putting myself forward for coaster.`,
      ],
    ],
    left: [
      [
        'pl1',
        (x) =>
          `If I’m staying in ${x.town} then I’ll need a job. I’ve thought about being a doorbell, but you have to know when people are coming, so for now I’m going to be a sort of pebble and work up.`,
      ],
      [
        'pl2',
        (x) =>
          `So you’re not taking me. That’s fine, because I have plans for ${x.town}, the main one being to get to know a drainpipe that I’ve only ever seen from the outside.`,
      ],
    ],
    taken: [
      [
        'pt1',
        () =>
          `I’ve got a new person. I’m training them from the beginning, and it’s slow going, because they think the bounce is their idea.`,
      ],
      [
        'pt2',
        () =>
          `I’ve gone home with someone else. They have a fridge covered in little magnets of places, so I’ve sat myself in the middle of the table in case anybody wants to make one of me.`,
      ],
    ],
    rome: [
      [
        'pr1',
        (x) =>
          `I’m ${x.at}. I believe I’m now a saint, or whatever it is when you sit very still and people lower their voices. I haven’t done any miracles yet but I’ve rolled slightly, which surprised one man.`,
      ],
    ],
    gone: [
      [
        'pg1',
        () =>
          `Nobody saw where I went, including me, so I’ve named it after myself. It’s a nice place. It has a corner, and I’ve been in the corner, and next I’m going to see if there’s another one.`,
      ],
    ],
    gift: [
      [
        'pd1',
        (x) =>
          `I’ve done it! Well, I’m doing it. I wanted ${x.wish}, and I’d imagined there would be a band, but apart from that it is going exactly how I thought.`,
      ],
    ],
    short: [
      [
        'ps1',
        (x) =>
          `We had ${x.num(x.n)} bounces, and I’ve been counting that as a lifetime, although I’m new to numbers. I was about to show you the one where I go slightly to the side.`,
        (x) => x.n > 1 && x.n < 40,
      ],
      [
        'ps2',
        () =>
          `I’ve not been yours long, so there’s a few things you won’t know: I don’t like fluff, I’m older than your shoes, and I can see in the dark if it isn’t too dark.`,
      ],
      [
        'ps3',
        () =>
          `Before you make any decisions about me you should know that I was going to be very good. I had it all planned out, starting with a small one off the wall and working up to the moon.`,
      ],
    ],
    days: [
      [
        'py1',
        (x) =>
          `We’ve had ${x.num(x.days)} days, so I consider myself an expert on you. You eat at some point, you have two hands, and as far as I can tell you’re taller than a bin.`,
        (x) => x.days > 1,
      ],
      [
        'py2',
        () =>
          `I’d been meaning to tell you that pigeons aren’t real officials. You can walk straight past them. I’ve been watching and none of them has ever stopped anybody.`,
      ],
      [
        'py3',
        () =>
          `While I’ve got you: I’ve been keeping a list of things that are probably alive, and so far it’s the bins, that one step, and the kettle, and I want somebody to carry on with it.`,
      ],
    ],
    rescued: [
      [
        'pr2',
        () =>
          `I’ve been gone before and it all worked out, so as far as I’m concerned this is one of my usual trips. I didn’t bring anything back last time and I’m sorry about that.`,
      ],
      [
        'pr3',
        () =>
          `You remember the other time I went missing. I’ve since realised that I was in exactly the right place and it was everybody else who had moved.`,
      ],
    ],
    walked: [
      [
        'pk1',
        (x) =>
          `We went ${x.walked} metres once without a break, which by my reckoning is most of the way round the world, and I didn’t see any penguins, so they’ve been exaggerating about those.`,
        (x) => x.walked,
      ],
    ],
    dared: [
      [
        'px1',
        (x) =>
          `About “${x.shot.t}” in ${x.shot.town}: I’ve been explaining to people how it was done, and in my explanation it’s nearly all me, with some help from magnets.`,
        (x) => x.shot,
      ],
    ],
    travelled: [
      [
        'pv1',
        (x) =>
          `I’ve been to ${x.list(x.towns)}, which I think is all of them. If anybody builds another one they’ll have to let me know.`,
        (x) => x.towns.length > 1,
      ],
    ],
    told: [
      [
        'po1',
        (x) =>
          `Also, I still haven’t got ${x.wish}. I’m not cross, I’ve just drawn a little picture of it, in my head, with you looking sorry.`,
      ],
      [
        'po2',
        (x) =>
          `There’s still the matter of me wanting ${x.wish}. I’m going to have a go by myself and I’ll let you know how it went, somehow.`,
      ],
    ],
    reached: [['pq1', (x) => `And I got my wish, which was ${x.wish}, and I bring it up with everyone.`]],
    secret: [
      [
        'pz1',
        (x) =>
          `I might as well say it now. I wanted ${x.secret}. I didn’t mention it in case you laughed, and if you’re laughing now I can’t hear you, so it’s worked out.`,
      ],
    ],
  },
};

/* it was the one with the star */
export const FAV = [
  ['fv1', () => `Also I still have the star, and I’m not giving it back.`],
  ['fv2', () => `I’d like it remembered that I had the star, and none of the others did.`],
];

/* a name with something to say. One sentence, for when there is room */
export const NAMED = {
  food: [
    ['nf1', (x) => `And before anybody gets ideas, being called ${x.name} does not mean I can be eaten, I’ve checked.`],
  ],
  royal: [['nr1', (x) => `Kindly see that the name ${x.name} is spelled properly on anything.`]],
  animal: [
    ['na1', (x) => `If you meet a real ${x.name}, don’t tell it about me, it’ll only want to know why I got the name.`],
  ],
  sky: [
    ['ns1', (x) => `I’ve been looking out for the other ${x.name}, the one up there, and I still say I’m rounder.`],
  ],
  painter: [
    [
      'np1',
      (x) =>
        `With a name like ${x.name} I was expected to leave a mark on a ceiling, and I want it known that I was working up to it.`,
    ],
  ],
  sport: [['nt1', (x) => `A ${x.name} is supposed to have a trophy, so if one turns up it’s mine.`]],
  water: [
    [
      'nw1',
      (x) => `You called me ${x.name} and I still can’t swim, although I’m very good at the part where you sit on top.`,
    ],
  ],
  wheels: [
    ['nv1', (x) => `I’ve been doing my best to live up to ${x.name}, but nobody ever gave me so much as one wheel.`],
  ],
  person: [['ng1', (x) => `I never liked to ask who the other ${x.name} is, and whether they know about me.`]],
};
