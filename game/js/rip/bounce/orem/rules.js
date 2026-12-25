// Names and materials of everything worth aiming at, the rooms, and the dares of the mall
const t = (label, mat, risk, call = true) => ({ label, mat, call, risk });
export const surf = {
  // by the doors
  mallplan: t('the plan of the mall', 'wood', 1),
  doorbells: t('the sleigh bells over the doors', 'bell', 3.5),
  mittenbin: t('the lost mitten bucket', 'tin', 3.5),
  lamppost: t('a twisted lamp post', 'metal', 3.5),
  gumsign: t('the giant gumball', 'glass', 3),
  cardoor: t('the open door to the car park', 'wood', 4),
  // the court
  ribbon: t('the brass ribbon over the bowl', 'bell', 4),
  armchair: t('a leather armchair', 'cloth', 1.5),
  gumballs: t('the old gumball stands', 'glass', 3),
  bison: t('the coin-ride bison', 'cloth', 2.5),
  cocoaawning: t('the cocoa awning', 'cloth', 2),
  cocoapot: t('the hot cocoa pot', 'metal', 5),
  cartbag: t('the cleaner’s bag', 'plastic', 3.5),
  shopdoor: t('an open shop door', 'wood', 4),
  // the west end
  skylight: t('a skylight', 'glass', 3),
  stream: t('the stream', 'wet', 4),
  porch: t('the porch roof of the big store', 'tiles', 2.5),
  redrock: t('the red rock wall', 'rough', 1.5),
  footrail: t('the little high bridge', 'metal', 3),
  // the playground
  treeroof: t('the roof of the tree house', 'tiles', 2.5),
  treedoor: t('the little round door', 'wood', 5),
  log: t('the hollow log', 'planks', 2),
  stoneball: t('the stone ball on the water', 'marble', 2.5),
  bones: t('the dinosaur’s bones', 'stone', 2.5),
  dig: t('the dig', 'powder', 4),
  cabinet: t('an arcade machine', 'plastic', 1.5),
  claw: t('the claw machine', 'glass', 5),
  fishbowl: t('the fish bowl', 'glass', 5),
  // the food court
  curtain: t('the photo booth curtain', 'cloth', 3.5),
  trayhole: t('the tray return', 'wood', 4),
  wishes: t('the wishing coins', 'wet', 3.5),
  pretzel: t('the great pretzel', 'wood', 3),
  cinnamon: t('the cinnamon sugar tub', 'metal', 4),
  lampshade: t('a lamp over the tables', 'tin', 3),
  hangsign: t('a hanging sign', 'wood', 2.5),
  table: t('a food court table', 'wood', 1.5),
};
/** piece id -> what its surfaces are called here */
const many = (n, pre, v) => Object.fromEntries(Array.from({ length: n }, (_, i) => [pre + i, v]));
export const names = {
  board: { wood: 'mallplan' },
  lamp: 'ribbon',
  seats: { cloth: 'armchair' },
  cocoa: { cloth: 'cocoaawning' },
  store: { roof: 'porch' },
  climb: { house: 'redrock' },
  footbridge: { metal: 'footrail' },
  tree: { roof: 'treeroof' },
  log: { wood: 'log' },
  ball: { stone: 'stoneball' },
  bones: { stone: 'bones' },
  ...many(3, 'lamp post ', { metal: 'lamppost' }),
  ...many(5, 'pendant ', 'lampshade'),
  ...many(12, 'table ', { wood: 'table' }),
  ...many(7, 'machine ', { wood: 'cabinet' }),
  'hang fries': 'hangsign',
  'hang bowl': 'hangsign',
  'hang cup': 'hangsign',
  'hang slice': 'hangsign',
};
export const rooms = {
  court: { at: [-9.5, 9.5, -9, 9, -1, 11], safe: [-1.5, 1.5, 5.4, 6.4] },
  south: { at: [-4.6, 4.6, 9, 18, -1, 11], safe: [-0.4, 2.6, 9.4, 11.9] },
  west: { at: [-22, -9.5, -9, 9, -1, 11], safe: [-12.9, -11.9, -1, 1] },
  north: { at: [-9.5, 9.6, -26, -9, -1, 11], safe: [-1, 1, -13, -11.5] },
  food: { at: [9.5, 22, -9, 9, -1, 11], safe: [14.8, 15.8, -0.8, 0.8] },
};
export const doors = [
  ['court', [0, 7.4], 'south', [0, 10.2]],
  ['court', [-7, 0], 'west', [-11, 0]],
  ['court', [0, -7], 'north', [0, -11]],
  ['court', [7, 0], 'food', [13, 0]],
];
export const dares = [
  ['o1', 'Off the plan of the mall', { hits: ['mallplan'] }, 1],
  ['o2', 'Off the red rock wall', { hits: ['redrock'] }, 1],
  ['o3', 'Off a lamp over the tables', { hits: ['lampshade'] }, 2],
  ['o4', 'Off the cocoa awning', { hits: ['cocoaawning'] }, 2],
  ['o5', 'Ring the sleigh bells over the doors', { hits: ['doorbells'] }, 3],
  ['o6', 'Off a skylight', { hits: ['skylight'] }, 3],
  ['o7', 'Ring the brass ribbon over the bowl', { hits: ['ribbon'] }, 2],
  ['o8', 'Into the lost mitten bucket', { hits: [], into: 'mittenbin' }, 3],
  ['o9', 'Off the roof of the tree house', { hits: ['treeroof'] }, 2],
  ['o10', 'Off the dinosaur’s bones', { hits: ['bones'] }, 2],
  ['o11', 'Off the great pretzel', { hits: ['pretzel'] }, 3],
  ['o12', 'Off the brass ribbon and then an armchair', { hits: ['ribbon', 'armchair'] }, 4],
  ['o13', 'Into the cinnamon sugar', { hits: [], into: 'cinnamon' }, 4],
  ['o14', 'Into the fish bowl. Say goodbye first', { hits: [], into: 'fishbowl' }, 5],
];
