// Your home: a big warm house behind a small front in the alley. What a place gives back: docs/WORLD.md. The house itself: docs/notes/home.md
//
// plan.js   rooms, doors, windows, stairs as numbers      shell.js   walls, floors, ceilings and frames made from them
// kit.js    furniture      rooms.js   what stands in each room      draw.js   meshes, and which rooms are shown
import { THREE } from '../../render.js';
import { SKIES } from '../../paint/sky.js';
import { L, lampRoom } from '../../paint/light.js';
import { BOUNDS, BOWL_AT, BOWL_ROOM, EDGE, SUN } from './plan.js';
import { furnish, SURF, SPAWN, DOORS, SEATS, STANDS, PATHS } from './rooms.js';
import { House } from './draw.js';
import { garden } from './garden.js';
import { Life } from './life.js';
const LIGHT = { ...SKIES.gold, sun: SUN, haze: 0, depth: 0.62, hue: 0.52 },
  box = (o) => ({ min: new THREE.Vector3(...o.min), max: new THREE.Vector3(...o.max) }),
  // the sun shines through walls and roof, from behind the camera of a battle. What turns away from it is lit from the other side and
  // from below, by all the light in a bright house: every colour stays itself, shade is only a cooler step of it
  LAMP = { from: BOUNDS.min.map((v) => v - 1), to: BOUNDS.max.map((v) => v + 1), at: [30, -60, -90] },
  FILL = [0.9, 0.885, 0.86];
export default async function loadHome(R, app) {
  const { rooms, col, more } = furnish(),
    house = new House(R, rooms),
    { group } = house,
    life = new Life(house, app);
  house.make('living');
  house.build(group, 'garden', [garden()], false);
  R.scene.add(group);
  const was = new THREE.Vector3();
  let lit = false,
    told = 0, // when somebody last called update
    own = 0,
    calm = 0; // pictures without a battle, one after the other
  const update = (dt, eye) => {
    told = performance.now();
    life.update(dt, eye || app?.cam?.position);
  };
  const before = R.scene.onBeforeRender;
  R.scene.onBeforeRender = function (r, s, cam, ...q) {
    before?.call(this, r, s, cam, ...q);
    if (cam !== R.cam) return;
    if (group.visible !== lit) {
      lit = group.visible;
      if (lit) lampRoom(LAMP), was.copy(L.uRoomC.value), L.uRoomC.value.set(...FILL);
      else {
        L.uRoomC.value.copy(was);
        if (L.uRoomL.value.x === LAMP.at[0] && L.uRoomL.value.z === LAMP.at[2]) lampRoom(); // unless somebody else has hung theirs
      }
    }
    if (!lit) return;
    house.look(cam);
    const battle = !!app?.bowl?.children.length,
      now = performance.now();
    house.rooms.living.live.calm.visible = battle;
    // in a menu nobody calls update: the clocks go on all the same
    if (now - told > 60) life.update(Math.min(0.05, (now - Math.max(told, own)) / 1000), cam.position);
    own = now;
    // rooms nobody has seen yet are made one by one while nothing much happens
    calm = battle ? 0 : calm + 1;
    if (calm > 90 && calm % 40 === 0) house.more();
  };
  return {
    name: 'home',
    group,
    house,
    sky: LIGHT,
    room: box(BOUNDS),
    spots: { main: { ...BOWL_AT, y: 0, room: box(BOWL_ROOM) } },
    surf: SURF,
    col,
    more,
    dyn: [],
    edge: EDGE,
    low: -2,
    spawn: SPAWN,
    folk: true, // who is here changes with the day: folk/house.js
    doors: DOORS,
    seats: SEATS,
    stands: STANDS,
    paths: PATHS,
    touch: life.touch,
    update,
  };
}
