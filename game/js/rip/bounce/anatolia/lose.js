// How a ball leaves Cappadocia for good. Read as `ride` in places.js. No imports: the game loads this first.
// The condition is asked at every step while the ball last touched that surface, also for imagined balls, so it only looks
const { hypot } = Math,
  slow = (v) => (s) => hypot(s.vx, s.vy, s.vz) < v,
  way = (title, story, more) => [title, story, 'y', -99, more],
  /** down inside the basket that is tied over the garden */
  aboard = (s) => hypot(s.x + 3, s.z + 11) < 0.7 && s.y > 4.85 && s.y < 5.75 && hypot(s.vx, s.vy, s.vz) < 3.5;
export const ride = {
  valley: way(
    'went over into the valley',
    'It went over the edge and got smaller for a long time. Down among the apricot trees something bounced, once.',
  ),
  skybasket: way(
    'went up at sunrise',
    'It settled into the basket over the garden. The burner roared, and it went up with the others at sunrise.',
    aboard,
  ),
  thief: way(
    'belongs to a pigeon now',
    'It went into a hole in the rock where a pigeon was sitting. She looked at it, fluffed herself up and sat on it.',
  ),
  dog: way(
    'is under the dog',
    'It rolled up to Pamuk, who has seen every balloon there is. He put his chin on it and went back to sleep.',
    slow(2),
  ),
  tandir: way(
    'dropped into the bread oven',
    'It dropped into the clay oven in the floor. It smells of hot rubber now, and Fadime is saying something about breakfast.',
    slow(3),
  ),
  drain: way(
    'went down to the underground city',
    'It found the drain the rain uses. You heard it hop down stone steps, floor after floor, further than you thought there were floors.',
    slow(2.4),
  ),
  well: way(
    'fell down the old air shaft',
    'It rolled off the edge of the wooden lid and into the dark. People hid down there for months once, so it is in no hurry.',
    slow(2.6),
  ),
  loom: way(
    'is being woven into a carpet',
    'It caught among the threads of the loom. The weaver beat the next row down over it without looking up.',
    slow(3),
  ),
  door: way(
    'went in at the yellow door',
    'It went in at the yellow door. An old voice said thank you, as if it were a present, and the door was pushed to.',
  ),
};
/** who brings one back, and what they say. luck.js does not read this for these towns yet */
export const said = {
  driver: ['A man with a mule', 'Is this yours? It was among my apricots.'],
  back: {
    valley: ['A man with a mule', 'This fell out of the sky into my apricots.', 'Up the long path, in a sack.'],
    skybasket: ['A balloon pilot', 'It flew for an hour and never once looked down.', 'Back with the balloon crew.'],
    thief: ['Hüseyin', 'She was sitting on it. I gave her a walnut instead.', 'Warm from the pigeon.'],
    dog: ['Emre', 'Pamuk got up. It happens twice a year.', 'From under the dog.'],
    tandir: ['Fadime', 'It came out with the bread. Do not bite it.', 'Out of the ashes, warm.'],
    drain: ['A guide with a torch', 'On the fourth floor down, next to a millstone.', 'Up from underground.'],
    well: ['A guide with a torch', 'It was resting in somebody’s old kitchen.', 'Up from underground.'],
    loom: ['A weaver', 'It made a lump in my carpet, so I unpicked it.', 'Out of the loom.'],
    door: ['A grandmother', 'I gave it tea. It did not drink it.', 'Back out of the yellow door.'],
  },
};
