// How a ball leaves the café quarter for good. Read as `ride` in places.js. No imports: the game loads this first.
// The condition of a ride is asked at every step while the ball last touched that surface, also for imagined balls
// (danger.js), so anything a person sees or hears happens only for a real one.
const { atan2, hypot, cos, sin, PI, random } = Math,
  speed = (s) => hypot(s.vx, s.vy, s.vz),
  real = (s) => globalThis.game?.kids?.some((k) => k.sim === s),
  /** set by the overlay's life: the axolotl comes up */
  axo = { peek: null },
  /** the water goes round: the ball is turned towards the way it flows. Never loses anything by itself */
  current = (s) => {
    const r = hypot(s.x, s.z);
    if (r < 3.05 || r > 3.9 || s.y > 0.36) return false;
    const a = atan2(s.z, s.x),
      tx = -sin(a),
      tz = cos(a),
      add = (1.5 - (s.vx * tx + s.vz * tz)) * 0.06;
    s.vx += tx * add;
    s.vz += tz * add;
    return false;
  },
  /** it keeps what it likes, and pushes the rest back out to whoever threw it. One ball is one object from throw to
   *  throw, so what it decided is remembered for a few seconds only */
  keeps = (s) => {
    if (s.y > 0.62 || speed(s) > 2.6) return false;
    const again = Date.now() - s.asked < 2500;
    if (!again) {
      s.asked = Date.now();
      s.likes = random() < 0.6;
      if (real(s)) axo.peek?.();
    }
    if (s.likes) return true;
    if (again) return false;
    const p = globalThis.game?.me?.a?.pos,
      to = p ? atan2(p.z - s.z, p.x - s.x) : PI * 0.25,
      far = p ? hypot(p.x - s.x, p.z - s.z) : 3;
    s.vx = cos(to) * far * 0.9;
    s.vz = sin(to) * far * 0.9;
    s.vy = 4.6;
    if (real(s)) globalThis.game.ui?.say('From the basin', 'Blub. Not that one. Have it back.', 3);
    return false;
  },
  way = (title, story, more) => [title, story, 'y', -99, more],
  slow = (s) => speed(s) < 2.4;
export { axo };
export const ride = {
  channel: way('went round with the water', 'It went round and round with the water.', current),
  drain: way(
    'went down the drain',
    'The water carried it round to the grate, and the grate let it through. It is under the park now, going round corners without you.',
    slow,
  ),
  'bus.door': way(
    'caught the bus',
    'It went in at the open door and rolled under a seat. The driver shut the door and set off for the centre.',
  ),
  'bus.roof': way(
    'left on the roof of the bus',
    'It settled on the roof of the little green bus, between two ridges, and the bus had somewhere to be.',
    slow,
  ),
  drawer: way(
    'is in with the sweet potatoes',
    'It dropped into Don Beto’s warm drawer, between two camotes. He slid the drawer shut without looking and blew his whistle.',
    slow,
  ),
  chimney: way(
    'went down the chimney',
    'It fell down the pipe over the fire. The whistle went off by itself, and after that the whole street smelled of hot rubber.',
  ),
  axo: way(
    'belongs to the axolotl now',
    'Something pink came up underneath it, smiled, and took it down to the bottom. The water is very still.',
    keeps,
  ),
  counter: way(
    'went behind the counter',
    'It sailed in at the café door and dropped behind the counter. The coffee machine hissed, and nobody back there is looking for a ball.',
  ),
  coladera: way(
    'went down the courtyard drain',
    'It rolled across the wet stones and dropped between the bars. You heard it land in water, a long way under the washing.',
    slow,
  ),
  tub: way(
    'went in with the dirty cups',
    'It landed in Iker’s tub among the saucers. He carried the whole lot inside, humming, and never looked down.',
    slow,
  ),
  garden: way(
    'went over the garden wall',
    'It dropped into somebody’s garden. You heard a dog get up, and then you heard it trot away with its mouth full.',
  ),
  gap: way(
    'rolled under the shutter',
    'It went under the shutter of the bicycle shop, into the dark. You heard it tick against a row of wheels and stop.',
  ),
};
/** who brings one back, and what they say. luck.js does not read this for these towns yet */
export const said = {
  driver: ['Bus driver', '¡Oye! Is this yours? It was on seat six.'],
  back: {
    drain: ['A man with a long net', 'This came out by the park pump. Washed, free of charge.'],
    'bus.door': ['Bus driver', '¡Oye! Is this yours? It was on seat six.', 'Back on the next bus.'],
    'bus.roof': ['Bus driver', 'It rode the whole route up there. No ticket.', 'Back on the next bus.'],
    drawer: ['Don Beto', 'I nearly sold this with condensed milk on it.', 'Out of the drawer, still warm.'],
    chimney: ['Don Beto', 'Fished it out of the ash. It is a little darker.', 'Out of the fire pan.'],
    axo: ['From the basin', 'Blub.', 'It floated up again, licked.'],
    tub: ['Iker', 'Who orders a ball? Six cups and a ball.', 'Washed with the saucers.'],
    counter: ['Somebody behind the counter', 'Yours? It was in the sugar.', 'Back over the counter, sticky.'],
    coladera: ['A man with a long net', 'Fished it out from under your courtyard.'],
    garden: ['A voice over the wall', 'The dog is finished with it!', 'Back over the wall, wet.'],
    gap: ['A voice behind the shutter', 'It was in my spare inner tube.', 'Back under the shutter.'],
  },
};
