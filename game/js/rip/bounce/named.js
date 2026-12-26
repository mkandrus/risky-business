// "Everything you can see can be called": a wall is worth aiming at too. The overlays name what is special (a bell, a bus); here every other
// surface of his maps gets a name from the piece it belongs to, so that "the bakery" and "the bookshop" are two things and not both a wall.
// assets-src/call.test.mjs looks round every place and fails when too much of what you see can't be called.
//   name(place)    the last thing before settle(). Changes place.surf and the s of the shapes
/** piece -> what people call it. A number at the end of a piece doesn't matter: 'tree 4' is a tree */
const PIECES = {
  mexico: {
    verde: 'the green house', libros: 'the bookshop', cafe: 'the café', pan: 'the bakery', pelo: 'the hairdresser’s', este: 'the east house', oeste: 'the west house',
    tortillas: 'the tortilla shop', azul: 'the blue house', papel: 'the paper shop', arco: 'the arch', jugos: 'the juice bar', nw: 'the house on the north west corner', ne: 'the house on the north east corner',
    nw2: 'the house up the west street', ne2: 'the house up the east street', fondo: 'the house at the end', deco: 'the ice cream shop', fila: 'the houses behind the courtyard', patio: 'the courtyard', park: 'the park wall',
    bed: 'a flower bed', flores: 'the flower stand', juguetes: 'the toy stand', camotes: 'the sweet potato cart', tables: 'a café table', pavement: 'something on the pavement', crates: 'the crates', barrera: 'the barrier', roofs: 'something on a roof', lane: 'something in the lane', tree: 'a tree', jacaranda: 'a jacaranda',
  },
  orem: {
    court: 'the court wall', 'hall south': 'the south hall', 'hall north': 'the north hall', 'hall west': 'the west hall', 'hall east': 'the east hall', rooms: 'the back wall', gate: 'the car park doors', coats: 'the coat shop', fish: 'the fish shop', quilts: 'the quilt shop',
    hair: 'the hairdresser’s', soda: 'the soda shop', fry: 'the fries stand', cups: 'the noodle stand', pizza: 'the pizza place', arcade: 'the arcade', books: 'the bookshop', tops: 'the top shop', shoes: 'the shoe shop', candles: 'the candle shop', yarn: 'the yarn shop', glasses: 'the glasses shop',
    violins: 'the violin shop', records: 'the record shop', sweets: 'the sweet shop', library: 'the library', climb: 'the climbing wall', store: 'the big store', tree: 'the tree house', bridge: 'the bridge', booth: 'the photo booth', cocoa: 'the cocoa stand', stream: 'the edge of the stream', steel: 'a steel beam', beams: 'the beams', post: 'a post',
    fig: 'a potted fig', tub: 'a tub', about: 'something in the hall', dance: 'the dance machine', seats: 'the seats', sledges: 'the sledges', table: 'a food court table', machine: 'an arcade machine',
  },
  alley: {
    home: 'the home', shop: 'the corner shop', noodles: 'the noodle shop', kura: 'the storehouse', hall: 'the hall', sento: 'the bath house', deck: 'the deck', lattice: 'the lattice house', shutter: 'the house with the shutter', house: 'the house next door', store: 'the store', 'yard wall': 'the yard wall', news: 'the notice board', far: 'the houses beyond',
    sweets: 'the sweet stand', bikes: 'the bicycles', cakes: 'the cake stand', pole: 'a power pole', post: 'the post box', fence: 'a fence', garden: 'the garden', bits: 'something in the lane', 'gap crate': 'a crate', 'cakes crate': 'a crate', 'tree bench': 'the bench round the tree', tank: 'the water tank', tree: 'a tree', maple: 'the maple', 'deck floor': 'the deck', steps: 'the steps', chimney: 'the chimney', basin: 'the basin',
  },
  malibu: {
    hut: 'the beach hut', shade: 'the sunshade', shed: 'the shed', 'back of the shed': 'the shed', tower: 'the lifeguard tower', rack: 'the surfboard rack', bus: 'the bus', truck: 'the truck', cars: 'a parked car', van: 'the van', court: 'the court', round: 'the round wall', left: 'the far end of the beach', lot: 'the car park', lookout: 'the lookout', trailhead: 'the start of the trail',
    rails: 'the rails', masts: 'a mast', kites: 'the kites', palms: 'a palm', cypresses: 'a cypress', post: 'a post', pole: 'a pole', bicycles: 'the bicycles', logs: 'the logs', shelter: 'the shelter', drying: 'the drying rack', dory: 'the dory', headland: 'the headland', ledge: 'the ledge', cove: 'the cove', point: 'the point', landing: 'the landing', buoy: 'the buoy', lunch: 'the picnic', families: 'somebody’s beach things', pools: 'the rock pools', serpent: 'the sea serpent', castle: 'the sand castle', ramp: 'the ramp', nest: 'the nest', 'roof top': 'the roof of the hut', fence: 'a fence',
  },
  anatolia: {
    ground: 'the hillside', stairs: 'the long stair', faces: 'the rock face', 'low walls': 'a low wall', 'corner house': 'the corner house', house: 'the house', arches: 'the arches', 'lamp room': 'the lamp room', 'by the bowl': 'something by the bowl', 'at the arrival': 'something by the arrival', breakfast: 'the breakfast table', 'up by the doors': 'something by the doors', garden: 'the garden', 'on the roof': 'something on the roof',
    'tall rock': 'the tall rock', 'rock with a roof': 'the rock with a roof', 'rock of the red door': 'the rock of the red door', 'rock behind the house': 'the rock behind the house', 'rock of the yellow door': 'the rock of the yellow door', 'rock at the long stair': 'the rock at the long stair', 'rock over the arches': 'the rock over the arches', 'west rock': 'the west rock', 'north west rock': 'the north west rock', 'back rock': 'the back rock',
    ropes: 'the ropes', balloon: 'a balloon', 'hanging balloon': 'the hanging balloon', boards: 'the boards', apricot: 'an apricot tree', mulberry: 'the mulberry tree', olive: 'the olive tree', walnut: 'the walnut tree',
  },
  house: Object.fromEntries(Object.entries({
    living: 'living room', dining: 'dining room', kitchen: 'kitchen', stairs: 'stairway', entry: 'entry', porch: 'porch', piano: 'piano room', loft: 'loft', mud: 'mud room', wash: 'laundry', hall: 'hall', corridor: 'corridor', den: 'den', craft: 'craft room', bedroom: 'bedroom', dress: 'dressing room', bath: 'bathroom',
  }).flatMap(([k, n]) => [['shell ' + k, `the ${n} wall`], [k, `something in the ${n}`]])),
}; // prettier-ignore
/** what you stand on. Everybody finds it, so it is worth nothing by itself, as the ground in the other towns */
const FLOORS = new Set(
  'ground floor carpet planks slate tiles deck deckfloor quay road steps cellar drift mat'.split(' '),
);
/** the same everywhere, whoever they belong to */
const PLAIN = { thin: 'a rail', pane: 'a window', glass: 'a window', plant: 'the leaves', wire: 'the leaves', wood: 'something wooden', metal: 'something metal', stone: 'the stonework', cloth: 'the cloth', misc: 'something', house: 'a wall', wall: 'a wall', rock: 'the rock' }; // prettier-ignore
const OWN = new Set(['wood', 'metal', 'stone', 'cloth', 'misc', 'house', 'wall', 'rock', 'roof', 'palm', 'post']),
  /** nobody gets a ball back from these */
  NEVER = new Set(['valley', 'gap']);
const slug = (t) => t.normalize('NFD').replace(/^(the|an?|something) /, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/-$/, '').slice(0, 34); // prettier-ignore
export function name(place) {
  const mine = PIECES[place.name] || PIECES[place.like] || {},
    S = place.surf,
    shapes = [...place.col, ...place.more],
    says = (k) => (!S[k].call && PLAIN[k]) || S[k].label,
    // what people call it -> the one surface with that name. First what could be called already, then floors, which the rules know by name
    known = new Map();
  const first = (k) => (S[k].call ? 0 : k === 'ground' ? 1 : FLOORS.has(k) ? 2 : 3),
    used = [...new Set(shapes.map((c) => c.s))].filter((k) => S[k] && !NEVER.has(k) && !k.includes('.'));
  for (const k of used.sort((a, b) => first(a) - first(b))) if (!known.has(says(k))) known.set(says(k), k);
  /** this shape belongs to the thing called `label`. What it is made of stays: it is a part, and hitting any part counts */
  const give = (c, label, more) => {
    let id = known.get(label);
    if (id === c.s) return;
    if (!id) {
      id = slug(label);
      while (S[id]) id += '-';
      known.set(label, id);
      S[id] = { ...S[c.s], label, call: true, ...more };
    }
    const part = `${id}.${c.s}`;
    S[part] ||= { ...S[c.s], label, call: false };
    Object.assign(c, { s: id, p: part });
  };
  for (const c of shapes) {
    const q = S[c.s];
    if (!q || q.call || NEVER.has(c.s) || c.p) continue;
    const of = String(c.of || ''),
      bare = of.replace(/( -?[\d.]+)+$/, ''),
      piece = OWN.has(c.s) && [of, bare, bare.split(' ')[0]].find((k) => Object.hasOwn(mine, k));
    if (!piece) {
      give(c, says(c.s));
      continue;
    }
    const roof = c.s === 'roof' && !/roof|rock/.test(mine[piece]);
    give(c, roof ? `the roof of ${mine[piece]}` : mine[piece], {
      risk: roof ? 2 : 1,
      shy: /^something/.test(mine[piece]), // the player may call it, nobody proposes it
    });
  }
  for (const k of new Set(shapes.map((c) => c.s))) {
    const q = S[k];
    if (!q || q.call || NEVER.has(k)) continue;
    Object.assign(q, { label: says(k), risk: FLOORS.has(k) ? 0 : (q.risk ?? 1), shy: k in PLAIN });
    q.call = true;
  }
  return place;
}
