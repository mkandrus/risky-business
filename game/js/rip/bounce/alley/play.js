// What the alley does while you play: bells ring, the big top spins up, somebody in the bath complains, and a third cat sits on the crate.
const AT = { bell: [11.82, 2.1, -8.18], chimes: [10.6, 4.9, 4.65], top: [-0.3, 6, 2.6], cat: [2.75, 1, 16] };
const BATH = [
  'Oi! Some of us are soaking.',
  'Something just splashed me. Something small.',
  'Is that a ball? In the BATH?',
];
export function live(world, place) {
  const life = place.life,
    eye = () => world.R?.cam?.position,
    g = () => globalThis.game,
    ring = (kind, at, reach = 22) => life.sounds.play(kind, at, eye(), reach);
  // the cat on the crate by the gate. His maps draw cats: this is one more of his
  const o = { color: '#3a3454', color2: '#fff1d6', dark: '#2a2440', loaf: 1, collar: '#f2552c' },
    cat = place.map.model({ kind: 'catbody', ...o }),
    head = place.map.model({ kind: 'cathead', ...o }),
    tail = place.map.model({ kind: 'cattail', ...o });
  head.position.set(0, 0.115, 0.165);
  tail.position.set(0, 0, -0.18);
  cat.add(head, tail);
  cat.position.set(2.75, 0.8, 16);
  cat.rotation.y = -1.5;
  place.group.add(cat);
  let spin = 0,
    last = null,
    said = -99,
    t = 0;
  place.hit = (e) => {
    if (e.v < 0.9) return;
    const k = Math.min(6, e.v);
    if (e.s === 'hallbell') (life.bell.v += k * 0.8), ring('bell', AT.bell);
    else if (e.s === 'chimes') life.ring(eye(), k * 0.6);
    else if (e.s === 'tank' || e.s === 'basin') ring('bell', [e.x, e.y, e.z], 18);
    else if (e.s === 'bigtop') (spin += k * 2), ring('chime', AT.top);
    else if (e.s === 'lanecat' || e.s === 'wallcat' || e.s === 'gardencat') ring('purr', AT.cat, 30);
    else if (e.s === 'dispenser') life.turn(eye());
    else if (e.s === 'bath' && t - said > 12) {
      said = t;
      g()?.ui?.say('Somebody in the bath', BATH[Math.floor(Math.random() * BATH.length)], 3);
    }
  };
  world.riders.push({
    pose(now) {
      const dt = last === null ? 0 : Math.min(0.1, now - last);
      last = now;
      t = now;
      if (dt > 0) {
        life.top.rotateY(spin * dt);
        spin *= Math.exp(-dt * 0.6);
        head.rotation.y = 0.5 * Math.sin(now * 0.4);
        tail.rotation.y = 0.3 * Math.sin(now * 1.3);
      }
      return null;
    },
  });
}
