import fs from 'node:fs';
import assert from 'node:assert';
import { Physics } from '../game/js/physics.js';
import { PLACES } from '../game/js/places.js';
import { Climb } from '../game/js/climb.js';
import { clamp, damp, angleDiff } from '../game/js/util.js';

class V3 {
  constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }
  set(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
  copy(v) {
    this.x = v.x;
    this.y = v.y;
    this.z = v.z;
    return this;
  }
  clone() {
    return new V3(this.x, this.y, this.z);
  }
  lerpVectors(a, b, t) {
    this.x = a.x + (b.x - a.x) * t;
    this.y = a.y + (b.y - a.y) * t;
    this.z = a.z + (b.z - a.z) * t;
    return this;
  }
  distanceTo(v) {
    return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z);
  }
}

function makeHarness(phys, cf, placeName = 'gym') {
  const g = {
    phys,
    cf,
    place: { name: placeName },
    mode: 'play',
    editing: false,
    ui: { open: false },
    cine: null,
    charge: -1,
    yaw: Math.PI,
    keys: {},
    pad: { x: 0, z: 0 },
    fx: { puff() {}, kick() {}, rumble() {} },
    cancel() {
      this.charge = -1;
    },
    me: {
      id: 'you',
      human: true,
      st: 'hand',
      jv: 0,
      grip: 1,
      a: {
        pos: new V3(0, 0, 0),
        vel: new V3(0, 0, 0),
        yaw: Math.PI,
        gy: 0,
        speed: 0,
        pk: null,
      },
    },
    step(dt = 1 / 60) {
      const k = this.me,
        a = k.a,
        p = a.pos;
      this.phys.now = (this.phys.now || 0) + dt;
      if (!k.pk) {
        const K = this.keys;
        let x = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0),
          z = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0);
        const inp = Math.hypot(x, z) > 0.15,
          l = Math.max(1, Math.hypot(x, z)),
          s = Math.sin(this.yaw),
          c = Math.cos(this.yaw);
        const wx = ((s * z - c * x) / l) * 5.6,
          wz = ((c * z + s * x) / l) * 5.6;
        const kk = p.y > (a.gy ?? 0) + 0.05 ? 3 : inp ? 13 : 16;
        a.vel.x = damp(a.vel.x, inp ? wx : 0, kk, dt);
        a.vel.z = damp(a.vel.z, inp ? wz : 0, kk, dt);
        a.speed = Math.hypot(a.vel.x, a.vel.z);
        if (inp) a.yaw += angleDiff(a.yaw, Math.atan2(a.vel.x, a.vel.z)) * Math.min(1, dt * 13);
      }
      if (this.climbWalk(k, dt)) return;
      p.x += a.vel.x * dt;
      p.z += a.vel.z * dt;
      for (let i = 0; i < 2; i++)
        for (const h of [0.62, 1.2]) {
          const n = this.phys.near(p.x, p.y + h, p.z, this.phys.now, k.id);
          if (n.d < 0.27 && Math.abs(n.ny) < 0.75) {
            const l = Math.hypot(n.nx, n.nz) || 1;
            p.x += (n.nx / l) * (0.27 - n.d);
            p.z += (n.nz / l) * (0.27 - n.d);
          }
        }
      this.cf.walk(p);
      const probeY = k.jv > 0 ? p.y + 0.14 : p.y + 0.42;
      const gy = this.phys.ground(p.x, probeY, p.z, this.phys.now, 'crew');
      a.gy = gy;
      if (p.y > gy + 0.05 || k.jv > 0) {
        if (k.coyote > 0) k.coyote = Math.max(0, k.coyote - dt);
        k.jv -= 12.5 * dt;
        if (k.jv > 0) {
          const ceil = this.phys.near(p.x, p.y + 1.56 + k.jv * dt, p.z, this.phys.now, 'crew');
          if (ceil.d < 0.1 && ceil.ny < -0.45) k.jv = 0;
        }
        p.y += k.jv * dt;
        if (p.y <= gy && k.jv <= 0) {
          p.y = gy;
          k.jv = 0;
          k.grip = 1;
          k.wallKickChain = 0;
          if ((k.jumpBuf || 0) > 0) this.doJump(k);
        }
      } else {
        p.y = damp(p.y, gy, 18, dt);
        k.jv = 0;
        k.coyote = 0.14;
        k.grip = 1;
        k.wallKickChain = 0;
        if ((k.jumpBuf || 0) > 0) this.doJump(k);
      }
    },
    run(sec, dt = 1 / 60) {
      const steps = Math.round(sec / dt);
      for (let i = 0; i < steps; i++) this.step(dt);
    },
  };
  Object.defineProperties(g, Object.getOwnPropertyDescriptors(Climb));
  return g;
}

// 1. Synthetic Parkour Gym: vault, low mantle, high mantle, hang+shimmy, wall climb+crest, alley wall-kick chain, headroom rejection, ceiling bonk, coyote time
{
  const gym = new Physics({
    surf: {
      g: { mat: 'stone' },
      rail: { mat: 'metal' },
      box: { mat: 'stone' },
      ledge: { mat: 'stone' },
      wall: { mat: 'brick' },
      ceil: { mat: 'stone' },
      alleyL: { mat: 'stone' },
      alleyR: { mat: 'stone' },
    },
    seaY: -50,
    col: [
      { t: 'box', s: 'g', c: [0, -1, 0], h: [40, 1, 40], r: [0, 0, 0] },
      // 0.85m high, 0.3m deep vault rail at z = -3
      { t: 'box', s: 'rail', c: [0, 0.425, -3], h: [3, 0.425, 0.15], r: [0, 0, 0] },
      // 1.45m high platform at x = 6, z = -3
      { t: 'box', s: 'box', c: [6, 0.725, -3], h: [2, 0.725, 1.5], r: [0, 0, 0] },
      // 2.0m high wide ledge for hang & shimmy at x = -6, z = -3
      { t: 'box', s: 'ledge', c: [-6, 1.0, -3], h: [3, 1.0, 1.5], r: [0, 0, 0] },
      // 4.2m tall climbable wall with flat roof at x = 0, z = -10
      { t: 'box', s: 'wall', c: [0, 2.1, -11.5], h: [3, 2.1, 1.5], r: [0, 0, 0] },
      // Low-clearance blocked ledge (1.2m platform with ceiling only 0.8m above it) at x = 14, z = -3
      { t: 'box', s: 'box', c: [14, 0.6, -3], h: [2, 0.6, 1.5], r: [0, 0, 0] },
      { t: 'box', s: 'ceil', c: [14, 2.2, -3], h: [2, 0.2, 1.5], r: [0, 0, 0] },
      // Narrow alley for wall-kick chaining at x = -14..-11.6, z = -12..-6
      { t: 'box', s: 'alleyL', c: [-14.8, 3.5, -9], h: [0.5, 3.5, 4], r: [0, 0, 0] },
      { t: 'box', s: 'alleyR', c: [-11.2, 3.5, -9], h: [0.5, 3.5, 4], r: [0, 0, 0] },
      // Low overhang at x = 14, z = 4 (height 1.8m) to test ceiling bonk & no ground-snap teleport
      { t: 'box', s: 'ceil', c: [14, 2.0, 4], h: [2, 0.2, 2], r: [0, 0, 0] },
      // Tall thin chainlink fence (2.2m tall, 6cm thick) at x = 0, z = 6 to ensure hands NEVER grip air above top rail
      { t: 'box', s: 'rail', c: [0, 1.1, 6], h: [3, 1.1, 0.03], r: [0, 0, 0] },
    ],
  });
  const cf = { seaY: -50, walk: (p) => { p.x = clamp(p.x, -30, 30); p.z = clamp(p.z, -30, 30); } };
  const g = makeHarness(gym, cf);

  // 1a. Speed vault over rail at z = -3
  g.me.a.pos.set(0, 0, -2.35);
  g.yaw = Math.PI;
  g.me.a.yaw = Math.PI;
  g.keys = { KeyW: 1 };
  g.run(0.05);
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'vault', 'should start speed vault over 0.85m rail');
  g.run(0.45);
  assert.equal(g.me.pk, null, 'vault should complete cleanly');
  assert(g.me.a.pos.z < -3.3, `vault should clear far side of rail, got z=${g.me.a.pos.z.toFixed(2)}`);
  console.log('✓ speed vault cleared rail to z =', g.me.a.pos.z.toFixed(2));

  // 1b. Mantle onto 1.45m box at x = 6, z = -3 (front face at z = -1.5)
  g.me.a.pos.set(6, 0, -0.95);
  g.me.a.vel.set(0, 0, 0);
  g.me.grabCd = 0;
  g.yaw = Math.PI;
  g.me.a.yaw = Math.PI;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'mantle', 'should mantle onto 1.45m platform');
  g.run(0.6);
  assert.equal(g.me.pk, null);
  assert(Math.abs(g.me.a.pos.y - 1.45) < 0.08, `should stand atop 1.45m box, got y=${g.me.a.pos.y.toFixed(2)}`);
  console.log('✓ mantle topped 1.45m platform at y =', g.me.a.pos.y.toFixed(2));

  // 1c. Hang + Shimmy + Pull up on 2.0m ledge at x = -6, front z = -1.5
  g.me.a.pos.set(-6, 0, -0.95);
  g.me.a.vel.set(0, 0, 0);
  g.me.grabCd = 0;
  g.yaw = Math.PI;
  g.me.a.yaw = Math.PI;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'hang', 'should catch hang on 2.0m ledge');
  const x0 = g.me.a.pos.x;
  g.keys = { KeyD: 1 };
  g.run(0.45);
  assert(Math.abs(g.me.a.pos.x - x0) > 0.45, `should shimmy along ledge, dx=${(g.me.a.pos.x - x0).toFixed(2)}`);
  g.keys = { KeyW: 1 };
  g.run(0.65);
  assert.equal(g.me.pk, null);
  assert(Math.abs(g.me.a.pos.y - 2.0) < 0.08, `should pull up onto 2.0m ledge, got y=${g.me.a.pos.y.toFixed(2)}`);
  console.log('✓ ledge hang -> shimmy -> pull up to y =', g.me.a.pos.y.toFixed(2));

  // 1d. Free wall climb up 4.2m wall + auto-crest mantle onto roof
  g.me.a.pos.set(0, 0, -9.5);
  g.me.a.vel.set(0, 0, 0);
  g.me.grabCd = 0;
  g.me.grip = 1;
  g.yaw = Math.PI;
  g.me.a.yaw = Math.PI;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'climb', 'should attach to tall 4.2m wall');
  assert(g.me.pk.holds && g.me.pk.holds.LH && g.me.pk.holds.RF, 'climb should initialize 4-limb world holds');
  // Verify LH is to the character's left (smaller x when facing -Z) and RH is to the right (larger x)
  assert(
    g.me.pk.holds.LH.p.x < g.me.pk.holds.RH.p.x,
    `LH (${g.me.pk.holds.LH.p.x.toFixed(2)}) should be left of RH (${g.me.pk.holds.RH.p.x.toFixed(2)}) when facing -Z`,
  );
  for (let i = 0; i < 150 && g.me.pk; i++) g.step(1 / 60);
  g.keys = {};
  g.run(0.1);
  assert.equal(g.me.pk, null, 'climbing to top of 4.2m wall should auto-crest and finish mantle');
  assert(Math.abs(g.me.a.pos.y - 4.2) < 0.08, `should crest onto 4.2m roof, got y=${g.me.a.pos.y.toFixed(2)}`);
  console.log('✓ wall climb + 4-limb holds + auto-crest onto 4.2m roof at y =', g.me.a.pos.y.toFixed(2));

  // 1e. Blocked headroom rejection (1.2m box with ceiling 0.8m above it at x = 14)
  g.me.a.pos.set(14, 0, -0.95);
  g.me.a.vel.set(0, 0, 0);
  g.me.grabCd = 0;
  g.yaw = Math.PI;
  g.me.a.yaw = Math.PI;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.notEqual(g.me.pk?.mode, 'mantle', 'must refuse mantle when headroom is blocked by ceiling');
  console.log('✓ blocked-headroom ledge cleanly refused mantle');

  // 1f. Under-overhang jump bonks cleanly without teleporting up onto ceiling
  g.me.a.pos.set(14, 0, 4);
  g.me.a.vel.set(0, 0, 0);
  g.me.pk = null;
  g.me.grabCd = 0;
  g.keys = {};
  g.run(0.05);
  g.parkourPress();
  let maxY = 0;
  for (let i = 0; i < 45; i++) {
    g.step(1 / 60);
    maxY = Math.max(maxY, g.me.a.pos.y);
  }
  assert(maxY < 1.5, `jumping under 1.8m overhang must not teleport on top, maxY=${maxY.toFixed(2)}`);
  console.log('✓ under-overhang jump stayed below ceiling, maxY =', maxY.toFixed(2));

  // 1g. Narrow alley wall-kick chain!
  g.me.a.pos.set(-13.85, 0.3, -9);
  g.me.a.vel.set(0, 0, 0);
  g.me.pk = null;
  g.me.grabCd = 0;
  g.me.grip = 1;
  g.yaw = -Math.PI / 2;
  g.me.a.yaw = -Math.PI / 2;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'climb', 'should grab left alley wall');
  // Kick off toward right alley wall while holding Shift to catch it
  g.keys = { ShiftLeft: 1, KeyD: 1 };
  g.yaw = Math.PI;
  g.parkourPress();
  assert.equal(g.me.pk, null, 'wall-kick should launch airborne');
  assert(g.me.jv > 4.2 && g.me.a.vel.x > 3.5, 'wall-kick should spring upward and across alley');
  // Fly across to opposite wall at x = -11.7 while holding Shift + moving right
  g.keys = { ShiftLeft: 1, KeyD: 1 };
  let caughtOpposite = false;
  for (let i = 0; i < 60; i++) {
    g.step(1 / 60);
    if (g.me.pk?.mode === 'climb' && g.me.pk.nx < -0.5) {
      caughtOpposite = true;
      break;
    }
  }
  assert(caughtOpposite, 'wall-kick across narrow alley should catch opposite wall');
  console.log('✓ alley wall-kick chained across to opposite wall at y =', g.me.a.pos.y.toFixed(2));

  // 1h. Non-sticky walking alongside wall
  g.me.a.pos.set(0, 0, -9.65);
  g.me.a.vel.set(0, 0, 0);
  g.me.pk = null;
  g.me.grabCd = 0;
  g.yaw = Math.PI / 2;
  g.keys = { KeyW: 1 };
  g.run(0.6);
  assert.equal(g.me.pk, null, 'running alongside a wall must NEVER accidentally stick to it');
  console.log('✓ running alongside wall is 100% non-sticky');

  // 1i. Thin 2.2m fence: climbing up MUST never grip empty air above the top rail (should top-vault or cap hands at 2.2m!)
  g.me.a.pos.set(0, 0, 5.45);
  g.me.a.vel.set(0, 0, 0);
  g.me.pk = null;
  g.me.grabCd = 0;
  g.me.grip = 1;
  g.yaw = 0;
  g.me.a.yaw = 0;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  let climbedOrVaulted = !!g.me.pk;
  let airGrip = false;
  for (let i = 0; i < 120; i++) {
    g.step(1 / 60);
    if (g.me.pk?.mode === 'climb' && g.me.a.pos.y + 1.5 > 2.38) airGrip = true;
  }
  assert(climbedOrVaulted, 'should grab or hang thin 2.2m fence');
  assert(!airGrip, `must NEVER climb hands into empty air above 2.2m fence top rail (reached y=${g.me.a.pos.y.toFixed(2)})`);
  console.log('✓ thin 2.2m fence: zero air-gripping above top rail (ended at z =', g.me.a.pos.z.toFixed(2), 'y =', g.me.a.pos.y.toFixed(2), ')');

  // 1j. Early Shift grace window: pressing Shift slightly early before rail converts smoothly into vault
  g.me.a.pos.set(0, 0, -1.65);
  g.me.a.vel.set(0, 0, -4.5);
  g.me.a.speed = 4.5;
  g.me.pk = null;
  g.me.grabCd = 0;
  g.yaw = Math.PI;
  g.me.a.yaw = Math.PI;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  let didVault = g.me.pk?.mode === 'vault';
  for (let i = 0; i < 30 && !didVault; i++) {
    g.step(1 / 60);
    if (g.me.pk?.mode === 'vault') didVault = true;
  }
  assert(didVault, 'early Shift while sprinting toward rail should convert smoothly into speed vault');
  console.log('✓ early-Shift sprint forgiveness converted cleanly into vault');

  // 1k. Camera turned 70 deg sideways while climbing: W + Shift must hop UP (not wall-kick off!) AND limbs stay within anatomical reach
  g.me.a.pos.set(0, 0.2, -9.5);
  g.me.a.vel.set(0, 0, 0);
  g.me.pk = null;
  g.me.grabCd = 0;
  g.me.grip = 1;
  g.yaw = Math.PI;
  g.me.a.yaw = Math.PI;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'climb');
  g.run(0.25);
  g.yaw = Math.PI + (70 * Math.PI) / 180;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'climb', 'W+Shift with camera turned 70 deg must stay climbing (dyno hop)');
  assert(g.me.pk.hopT > 0.1, 'W+Shift with sideways camera must trigger hopT');
  let maxHand = 0,
    maxFoot = 0;
  for (let i = 0; i < 20 && g.me.pk?.mode === 'climb'; i++) {
    g.step(1 / 60);
    const H = g.me.pk?.holds;
    if (H) {
      const p = g.me.a.pos;
      const shY = p.y + 1.38,
        hipY = p.y + 0.88;
      maxHand = Math.max(
        maxHand,
        Math.hypot(H.LH.p.x - p.x, H.LH.p.y - shY, H.LH.p.z - p.z),
        Math.hypot(H.RH.p.x - p.x, H.RH.p.y - shY, H.RH.p.z - p.z),
      );
      maxFoot = Math.max(
        maxFoot,
        Math.hypot(H.LF.p.x - p.x, H.LF.p.y - hipY, H.LF.p.z - p.z),
        Math.hypot(H.RF.p.x - p.x, H.RF.p.y - hipY, H.RF.p.z - p.z),
      );
    }
  }
  assert(maxHand < 0.72, `dyno hand reach must stay anatomical, got ${maxHand.toFixed(2)}m`);
  assert(maxFoot < 0.88, `dyno foot reach must stay anatomical, got ${maxFoot.toFixed(2)}m`);
  console.log(`✓ sideways-camera climb-hop worked cleanly (maxHand=${maxHand.toFixed(2)}m, maxFoot=${maxFoot.toFixed(2)}m)`);
}

// 2. Real Town Geometry Integration Tests (Valparaíso, Bangkok, Perugia, Chapel)
for (const name of ['valparaiso', 'bangkok', 'perugia', 'chapel']) {
  const place = JSON.parse(fs.readFileSync(new URL(`../game/data/${name}.json`, import.meta.url)));
  const cf = PLACES[name];
  const phys = new Physics(place, cf);
  const g = makeHarness(phys, cf, name);

  // Sample playable positions around town and verify probes find real climbable/mantleable/vaultable spots and never throw or leave bounds
  const [sx, sz] = cf.start[0];
  const sy = phys.ground(sx, 3, sz, 0, 'crew');
  g.me.a.pos.set(sx, sy, sz);
  g.me.a.gy = sy;
  g.keys = {};
  g.parkourPress();
  assert(g.me.jv > 3.5, `${name}: jump from start should work`);
  g.run(0.9);
  assert(Math.abs(g.me.a.pos.y - sy) < 0.2, `${name}: should land back cleanly near start ground`);

  // Scan radial directions from town spots to count valid parkour affordances in real geometry
  let vaults = 0,
    mantles = 0,
    walls = 0;
  const spots = cf.spots || [[sx, sz]];
  for (const [px, pz] of spots) {
    const py = phys.ground(px, 4, pz, 0, 'crew');
    if (py < (cf.seaY ?? -50) + 1) continue;
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2,
        dx = Math.sin(ang),
        dz = Math.cos(ang);
      for (const dist of [0.6, 1.5, 2.5, 3.8]) {
        const tx = px + dx * dist,
          tz = pz + dz * dist;
        if (!g.inWalkBounds(tx, py, tz)) continue;
        const ty = phys.ground(tx, py + 1.2, tz, 0, 'crew');
        if (Math.abs(ty - py) > 1.5) continue;
        if (g.findVault(tx, ty, tz, dx, dz)) vaults++;
        const L = g.findLedge(tx, ty, tz, dx, dz);
        if (L && L.clear) mantles++;
        if (g.findWall(tx, ty, tz, dx, dz)) walls++;
      }
    }
  }
  console.log(`✓ ${name}: live geometry scan -> ${vaults} vaults, ${mantles} mantles, ${walls} climbable walls`);
  assert(walls > 0, `${name} should have climbable walls`);
}

// 3. Real town end-to-end climb test in Valparaíso (climb onto kiosk / yellow wall / awning)
{
  const place = JSON.parse(fs.readFileSync(new URL('../game/data/valparaiso.json', import.meta.url)));
  const cf = PLACES.valparaiso;
  const phys = new Physics(place, cf);
  const g = makeHarness(phys, cf, 'valparaiso');
  // Stand in front of Valparaíso yellow house wall (z ≈ -7.0, facing -Z)
  const gy = phys.ground(-2.5, 2, -6.3, 0, 'crew');
  g.me.a.pos.set(-2.5, gy, -6.3);
  g.me.a.gy = gy;
  g.yaw = Math.PI;
  g.me.a.yaw = Math.PI;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert(g.me.pk && (g.me.pk.mode === 'climb' || g.me.pk.mode === 'mantle'), 'Valparaíso wall should be climbable');
  g.run(1.2);
  assert(g.me.a.pos.y > gy + 1.5, `should climb >1.5m up Valparaíso facade, reached y=${g.me.a.pos.y.toFixed(2)}`);
  // Wall kick off the Valparaíso facade!
  if (g.me.pk?.mode === 'climb') {
    g.keys = { KeyS: 1 };
    g.parkourPress();
    assert.equal(g.me.pk, null, 'wall-kick off Valparaíso facade should detach cleanly');
    assert(g.me.jv > 4.0, 'wall-kick should launch upward');
  }
  g.run(1.0);
  assert(g.inWalkBounds(g.me.a.pos.x, g.me.a.pos.y, g.me.a.pos.z), 'landing after wall-kick stays in walk bounds');
  console.log('✓ Valparaíso facade climb + wall-kick + clean landing verified');

  // 3b. Valparaíso snack stand (kiosk) roof climbable from side walls (-Z and +Z)
  const kgy = phys.ground(0.4, 2, 9.2, 0, 'crew');
  g.me.a.pos.set(0.4, kgy, 9.2);
  g.me.a.vel.set(0, 0, 0);
  g.me.a.gy = kgy;
  g.me.pk = null;
  g.me.grabCd = 0;
  g.me.grip = 1;
  g.yaw = 0;
  g.me.a.yaw = 0;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  for (let i = 0; i < 160 && g.me.pk; i++) g.step(1 / 60);
  g.keys = {};
  g.run(0.1);
  assert(
    g.me.a.pos.y > kgy + 2.4,
    `should reach Valparaíso snack stand roof, got y=${g.me.a.pos.y.toFixed(2)} (ground ${kgy.toFixed(2)})`,
  );
  console.log('✓ Valparaíso snack stand (kiosk) roof climbed to y =', g.me.a.pos.y.toFixed(2));
}

// 4. Adversarial regression checks across real towns: zero sill hang-traps, zero underground hangs, Perugia room-cap
{
  const pPlace = JSON.parse(fs.readFileSync(new URL('../game/data/perugia.json', import.meta.url)));
  const pCf = PLACES.perugia;
  const pPhys = new Physics(pPlace, pCf);
  const pg = makeHarness(pPhys, pCf, 'perugia');

  pg.me.a.pos.set(3.1, 0, 0);
  pg.me.a.gy = 0;
  pg.yaw = Math.PI / 2;
  pg.me.a.yaw = Math.PI / 2;
  pg.keys = { KeyW: 1 };
  pg.parkourPress();
  let trapped = false;
  for (let i = 0; i < 90; i++) {
    pg.step(1 / 60);
    if (pg.me.pk?.mode === 'hang' && !pg.me.pk.clear) trapped = true;
  }
  assert(!trapped, 'Perugia landing east wall shutter must NOT trap climber in clear=false hang');
  assert(pg.me.a.pos.y <= 8.5, `Perugia climb must stay inside ROOMS height cap, got y=${pg.me.a.pos.y.toFixed(2)}`);
  console.log('✓ Perugia shutter climb passed cleanly without hang-trap, y =', pg.me.a.pos.y.toFixed(2));

  const vPlace = JSON.parse(fs.readFileSync(new URL('../game/data/valparaiso.json', import.meta.url)));
  const vCf = PLACES.valparaiso;
  const vPhys = new Physics(vPlace, vCf);
  const vg = makeHarness(vPhys, vCf, 'valparaiso');
  const vgy = vPhys.ground(-8.5, 4, -6, 0, 'crew');
  vg.me.a.pos.set(-8.5, vgy, -6);
  vg.me.a.gy = vgy;
  vg.yaw = Math.PI;
  vg.me.a.yaw = Math.PI;
  vg.keys = { KeyW: 1 };
  vg.parkourPress();
  for (let i = 0; i < 45; i++) {
    vg.step(1 / 60);
    if (vg.me.pk?.mode === 'hang') {
      const gAt = vPhys.ground(vg.me.a.pos.x, vg.me.a.pos.y + 1.4, vg.me.a.pos.z, vg.phys.now, 'crew');
      assert(vg.me.a.pos.y >= gAt - 0.02, `hang feet sunk underground: y=${vg.me.a.pos.y.toFixed(2)} < gy=${gAt.toFixed(2)}`);
    }
  }
  console.log('✓ Sloped cobble hang-ground-clearance verified (0 underground feet)');

  // Repro 3: Wire & washing lines must NEVER be grabbed/vaulted (Bangkok wire, Valparaíso sheet)
  const bPlace = JSON.parse(fs.readFileSync(new URL('../game/data/bangkok.json', import.meta.url)));
  const bCf = PLACES.bangkok;
  const bPhys = new Physics(bPlace, bCf);
  const bg = makeHarness(bPhys, bCf, 'bangkok');
  bg.me.a.pos.set(-13.8, 3.1, -4.5);
  bg.me.a.gy = 3.1;
  bg.yaw = Math.PI;
  bg.me.a.yaw = Math.PI;
  bg.keys = { KeyW: 1 };
  bg.parkourPress();
  assert(bg.me.pk?.s !== 'wire', 'Bangkok overhead wire must NEVER be grabbed');

  vg.me.a.pos.set(0.2, 0.0, 7.6);
  vg.me.a.gy = 0.0;
  vg.me.pk = null;
  vg.me.grabCd = 0;
  vg.yaw = -Math.PI / 2;
  vg.me.a.yaw = -Math.PI / 2;
  vg.keys = { KeyW: 1 };
  vg.parkourPress();
  assert(vg.me.pk?.s !== 'sheet', 'Valparaíso hanging sheet must NEVER be vaulted/climbed');

  // Repro 4: parkourPress() ground-start in Perugia narrow lane (-11.3, 1.2, -8) & Bangkok (-9.4, 0.1, -4.5) must NOT trap in clear=false hang
  pg.me.a.pos.set(-11.3, 1.2, -8);
  pg.me.a.gy = 1.2;
  pg.me.pk = null;
  pg.me.grabCd = 0;
  pg.yaw = -Math.PI / 2;
  pg.me.a.yaw = -Math.PI / 2;
  pg.keys = { KeyW: 1 };
  pg.parkourPress();
  assert(!(pg.me.pk?.mode === 'hang' && !pg.me.pk.clear), 'Perugia lane wall start must climb instead of clear=false sill hang');

  bg.me.a.pos.set(-9.4, 0.1, -4.5);
  bg.me.a.gy = 0.1;
  bg.me.pk = null;
  bg.me.grabCd = 0;
  bg.yaw = Math.PI;
  bg.me.a.yaw = Math.PI;
  bg.keys = { KeyW: 1 };
  bg.parkourPress();
  assert(!(bg.me.pk?.mode === 'hang' && !bg.me.pk.clear), 'Bangkok wall start must climb instead of clear=false sill hang');

  // Repro 5: Jump-to-catch (st === 'fly') near a ledge/box must jump instead of hijacking into mantle/vault
  pg.me.st = 'fly';
  pg.me.call = { jump: true };
  pg.me.a.pos.set(6, 0, -0.95);
  pg.me.a.gy = 0;
  pg.me.pk = null;
  pg.me.grabCd = 0;
  pg.me.jv = 0;
  pg.yaw = Math.PI;
  pg.me.a.yaw = Math.PI;
  pg.keys = { KeyW: 1 };
  pg.parkourPress();
  assert.equal(pg.me.pk, null, 'st===fly Jump-to-catch must not hijack into mantle/vault');
  assert(pg.me.jv > 3.5, 'st===fly Jump-to-catch must execute a real jump');

  // Repro 6: Airborne Jump-to-catch (st === 'fly') next to Valparaíso wall (-16, 0, -13.5) must NEVER auto-hijack into hang mid-jump
  vg.me.st = 'fly';
  vg.me.call = { jump: true };
  vg.me.a.pos.set(-16, 0, -13.5);
  vg.me.a.gy = 0;
  vg.me.a.vel.set(0, 0, 0);
  vg.me.pk = null;
  vg.me.grabCd = 0;
  vg.me.jv = 0;
  vg.yaw = -Math.PI / 2;
  vg.me.a.yaw = -Math.PI / 2;
  vg.keys = { KeyW: 1 };
  vg.parkourPress();
  let hijacked = false;
  for (let i = 0; i < 45; i++) {
    vg.step(1 / 60);
    if (vg.me.pk) hijacked = true;
  }
  assert(!hijacked, 'st===fly Jump-to-catch must NEVER be auto-hijacked into airborne hang near a wall');

  // Repro 7: Fragile parasol/lantern/umbrella/tree props must NEVER be climbed/mantled
  pg.me.st = 'hand';
  pg.me.call = null;
  pg.me.a.pos.set(4, 1.2, -25);
  pg.me.a.gy = 1.2;
  pg.me.pk = null;
  pg.me.grabCd = 0;
  pg.yaw = 0;
  pg.me.a.yaw = 0;
  pg.keys = { KeyW: 1 };
  pg.parkourPress();
  assert(pg.me.pk?.s !== 'parasol', 'Perugia café parasol must NEVER be grabbed/climbed');

  console.log('✓ wire/sheet/parasol exclusion, airborne Jump-to-catch & mid-air sill protection verified');
}

console.log('ALL CLIMB TESTS OK');
