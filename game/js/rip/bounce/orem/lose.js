// How a ball leaves the mall for good. Read as `ride` in places.js. No imports: the game loads this first.
const way = (title, story, more) => [title, story, 'y', -99, more],
  slow = (s) => Math.hypot(s.vx, s.vy, s.vz) < 2.4;
export const ride = {
  cardoor: way(
    'is out in the car park',
    'It went out through the open door into the snow and rolled under a parked truck. The truck’s lights came on.',
  ),
  cartbag: way(
    'went out with the rubbish',
    'It dropped into the black bag on the cleaning cart. Gus tied a knot in the top and wheeled it away.',
    slow,
  ),
  shopdoor: way(
    'went into a shop',
    'It flew in at the open door and rolled away under the shelves. The shop is very full, and it is somewhere in it.',
  ),
  stream: way(
    'went down the stream',
    'The water took it along to the grate and pushed it through. You can hear the pipe running under the floor.',
    slow,
  ),
  fishbowl: way(
    'lives with the fish now',
    'It sank to the bottom of the bowl, and the goldfish parked itself on top. The fish shop says the bowl is not for dipping into.',
    slow,
  ),
  cocoapot: way(
    'is in the cocoa',
    'It went into the hot cocoa and did not come up. Ama put the lid on to keep it warm.',
    slow,
  ),
  claw: way(
    'is a prize now',
    'It landed among the prizes in the claw machine. One go costs a quarter, and the claw is weak.',
    slow,
  ),
  dig: way(
    'is buried at the dig',
    'It sat down in the soft sand, and two small children buried it very carefully. Neither of them remembers where.',
    slow,
  ),
  treedoor: way(
    'went in at the little door',
    'It went in at the round door of the tree house. Somebody very small is playing with it up there, and the grown-ups do not fit.',
  ),
  curtain: way(
    'is in the photo booth',
    'The curtain swallowed it. The booth counted three, two, one and flashed, and the curtain stayed shut.',
  ),
  trayhole: way(
    'went back with the trays',
    'It went in at the round hole with the paper cups and fell to the bottom of the cupboard.',
  ),
  wishes: way(
    'is somebody’s wish now',
    'It came to rest among the coins in the old basin. A sign says the coins go to the library, and nobody takes anything out.',
    slow,
  ),
};
export const said = {
  driver: ['A woman with a lot of shopping', 'This was in my bag. I did not buy it.'],
  back: {
    cardoor: ['A man in a big coat', 'Found it on my wiper blade.', 'In from the cold, and very cold.'],
    cartbag: ['Gus', 'I go through the bags. Do not tell anybody.', 'Out of the bag, smelling of orange peel.'],
    shopdoor: ['The shopkeeper', 'I nearly put a price on it.', 'Back out of the shop.'],
    stream: ['Gus', 'It was in the filter with a button and nine pennies.', 'Out of the filter, wet.'],
    fishbowl: ['The woman at the fish shop', 'The fish has had it long enough.', 'Out of the bowl, dripping.'],
    cocoapot: ['Ama', 'Fished it out with the ladle. It is brown now.', 'Out of the pot, sticky.'],
    claw: ['Junie', 'I won it! It took four quarters. You can have it.', 'Out of the claw.'],
    dig: ['A very small archaeologist', 'I found a egg.', 'Dug up, sandy.'],
    treedoor: ['Somebody very small', 'MINE. Fine. Yours.', 'Down the slide.'],
    curtain: [
      'The photo booth',
      'Your pictures are ready.',
      'It comes out with four pictures of itself. In one its eyes are shut.',
    ],
    trayhole: ['A voice behind the counter', 'Whose is this? It was in the trays.', 'Back with a smear of ketchup.'],
    wishes: ['Elena', 'Your wish did not come true. Have it back.', 'Out of the basin, with a penny stuck to it.'],
  },
};
