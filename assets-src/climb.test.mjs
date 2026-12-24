import fs from 'node:fs';
import assert from 'node:assert';
import { Physics } from '../game/js/physics.js';
import { PLACES } from '../game/js/places.js';
import { Climb } from '../game/js/climb.js';
import { Clips, Mover } from '../game/js/moves.js';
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
        const wx = ((s * z - c * x) / l) * 6.0,
          wz = ((c * z + s * x) / l) * 6.0;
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

// 1. Synthetic Physical Parkour Gym
{
  const gym = new Physics({
    surf: {
      g: { mat: 'stone' },
      rail: { mat: 'metal' },
      box: { mat: 'stone' },
      ledge: { mat: 'stone' },
      wall: { mat: 'plaster' },
      sill: { mat: 'stone' },
      fence: { mat: 'metal' },
      ceil: { mat: 'stone' },
      alleyL: { mat: 'stone' },
      alleyR: { mat: 'stone' },
    },
    seaY: -50,
    col: [
      { t: 'box', s: 'g', c: [0, -1, 0], h: [40, 1, 40], r: [0, 0, 0] },
      // 0.85m vault rail at z = -3
      { t: 'box', s: 'rail', c: [0, 0.425, -3], h: [3, 0.425, 0.15], r: [0, 0, 0] },
      // 1.45m standable box at x = 6, z = -3
      { t: 'box', s: 'box', c: [6, 0.725, -3], h: [2, 0.725, 1.5], r: [0, 0, 0] },
      // 2.0m standable wide ledge at x = -6, z = -3
      { t: 'box', s: 'ledge', c: [-6, 1.0, -3], h: [3, 1.0, 1.5], r: [0, 0, 0] },
      // Tall SMOOTH plaster wall (6m tall) at x = 0, z = -11.5 (front face z = -10.0) with NO handholds at x=-2..2
      { t: 'box', s: 'wall', c: [0, 3.0, -11.5], h: [8, 3.0, 1.5], r: [0, 0, 0] },
      // Real protruding window sills on that wall at x = 4: sill 1 at y = 2.0m, sill 2 at y = 3.55m, side sill at x = 5.4, y = 2.0m
      { t: 'box', s: 'sill', c: [4.0, 1.96, -9.9], h: [0.55, 0.04, 0.12], r: [0, 0, 0] },
      { t: 'box', s: 'sill', c: [4.0, 3.51, -9.9], h: [0.55, 0.04, 0.12], r: [0, 0, 0] },
      { t: 'box', s: 'sill', c: [5.5, 1.96, -9.9], h: [0.55, 0.04, 0.12], r: [0, 0, 0] },
      // Clear slow-climbable chainlink fence (3.0m tall, 6cm thick) at x = 0, z = 6
      { t: 'box', s: 'fence', c: [0, 1.5, 6], h: [3, 1.5, 0.03], r: [0, 0, 0] },
      // Narrow alley for momentum wall-kick chaining at x = -14.8..-11.2, z = -9
      { t: 'box', s: 'alleyL', c: [-14.8, 3.5, -9], h: [0.5, 3.5, 4], r: [0, 0, 0] },
      { t: 'box', s: 'alleyR', c: [-11.2, 3.5, -9], h: [0.5, 3.5, 4], r: [0, 0, 0] },
      // Low overhang at x = 14, z = 4 (height 1.8m)
      { t: 'box', s: 'ceil', c: [14, 2.0, 4], h: [2, 0.2, 2], r: [0, 0, 0] },
    ],
  });
  const cf = {
    seaY: -50,
    walk: (p) => {
      p.x = clamp(p.x, -30, 30);
      p.z = clamp(p.z, -30, 30);
    },
  };
  const g = makeHarness(gym, cf);

  // 1a. NO SPIDER-MONKEYING on flat plaster wall: standstill vs sprint momentum wall-run!
  // Standstill at flat wall (x = 0, z = -9.45)
  g.me.a.pos.set(0, 0, -9.45);
  g.me.a.vel.set(0, 0, 0);
  g.me.a.speed = 0;
  g.me.runMom = 0;
  g.yaw = Math.PI;
  g.me.a.yaw = Math.PI;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'wallrun', 'flat plaster wall must trigger momentum wall-run, NEVER slow climb');
  let standMaxY = 0;
  for (let i = 0; i < 60; i++) {
    g.step(1 / 60);
    standMaxY = Math.max(standMaxY, g.me.a.pos.y);
  }
  assert.equal(g.me.pk, null, 'without a handhold, wall-run must peel off under gravity');
  assert(standMaxY < 1.2, `standstill wall-run should stay modest (<1.2m), got ${standMaxY.toFixed(2)}m`);

  // Full sprint into same flat wall -> MUCH higher wall-run bounce!
  g.me.a.pos.set(0, 0, -7.2);
  g.me.a.vel.set(0, 0, 0);
  g.me.wallRunCd = 0;
  g.me.grabCd = 0;
  g.me.lastWallN = null;
  g.keys = { KeyW: 1 };
  g.run(0.4); // build real sprint speed!
  const sprintSp = g.me.a.speed;
  assert(sprintSp > 4.5, `should build sprint speed, got ${sprintSp.toFixed(2)}`);
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'wallrun', 'sprinting at flat wall should trigger momentum wall-run');
  let sprintMaxY = 0;
  for (let i = 0; i < 70; i++) {
    g.step(1 / 60);
    sprintMaxY = Math.max(sprintMaxY, g.me.a.pos.y);
  }
  assert(sprintMaxY > standMaxY + 0.55, `sprint wall-run (${sprintMaxY.toFixed(2)}m) must reach much higher than standstill (${standMaxY.toFixed(2)}m)`);
  console.log(`✓ NO spider-monkeying on flat plaster: standstill wall-run ${standMaxY.toFixed(2)}m vs sprint ${sprintMaxY.toFixed(2)}m`);

  // 1b. Real handhold grab + UPWARD DYNO LUNGE from window sill 1 (y=2.0m) -> sill 2 (y=3.55m)!
  g.me.a.pos.set(4.0, 0, -9.4);
  g.me.a.vel.set(0, 0, 0);
  g.me.pk = null;
  g.me.grabCd = 0;
  g.me.wallRunCd = 0;
  g.me.lastWallN = null;
  g.me.grip = 1;
  g.yaw = Math.PI;
  g.me.a.yaw = Math.PI;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'hang', 'should grab real protruding window sill 1 at y=2.0m');
  assert(Math.abs(g.me.pk.topY - 2.0) < 0.08, `should latch onto y=2.0 sill, got ${g.me.pk.topY.toFixed(2)}`);
  // Now lunge upward (W + Shift) for sill 2 at y=3.55m!
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'lunge', 'W+Shift on window sill should initiate ballistic dyno lunge');
  let caughtSill2 = false;
  for (let i = 0; i < 65; i++) {
    g.step(1 / 60);
    if (g.me.pk?.mode === 'hang' && g.me.pk.topY > 3.4) {
      caughtSill2 = true;
      break;
    }
  }
  assert(caughtSill2, `dyno lunge from y=2.0 sill should snatch y=3.55 sill above (ended mode=${g.me.pk?.mode} y=${g.me.a.pos.y.toFixed(2)})`);
  console.log('✓ dyno lunge snatched upper window sill at y =', g.me.pk.topY.toFixed(2));

  // 1c. SIDE DYNO LUNGE across plaster gap from window sill at x=4.0 to adjacent window sill at x=5.5!
  g.me.a.pos.set(4.0, 0, -9.4);
  g.me.a.vel.set(0, 0, 0);
  g.me.pk = null;
  g.me.grabCd = 0;
  g.me.grip = 1;
  g.yaw = Math.PI;
  g.me.a.yaw = Math.PI;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'hang');
  // Facing -Z, D is screen-right (+X toward x=5.5 sill!)
  g.keys = { KeyD: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'lunge', 'D+Shift on sill should initiate side dyno lunge');
  let caughtSideSill = false;
  for (let i = 0; i < 65; i++) {
    g.step(1 / 60);
    if (g.me.pk?.mode === 'hang' && g.me.a.pos.x > 4.9) {
      caughtSideSill = true;
      break;
    }
  }
  assert(caughtSideSill, `side lunge across plaster gap should catch adjacent sill at x=5.5 (ended x=${g.me.a.pos.x.toFixed(2)})`);
  console.log('✓ side dyno lunge bridged plaster gap to adjacent window sill at x =', g.me.a.pos.x.toFixed(2));

  // 1d. Clear slow-climbable ONLY on chainlink fence (deliberate slow climb, zero air-grip above top!)
  g.me.a.pos.set(0, 0, 5.45);
  g.me.a.vel.set(0, 0, 0);
  g.me.pk = null;
  g.me.grabCd = 0;
  g.me.grip = 1;
  g.yaw = 0;
  g.me.a.yaw = 0;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'climb', 'clear chainlink fence must allow deliberate slow climb');
  let airGrip = false;
  for (let i = 0; i < 160; i++) {
    g.step(1 / 60);
    if (g.me.pk?.mode === 'climb' && g.me.a.pos.y + 1.5 > 3.18) airGrip = true;
  }
  assert(!airGrip, 'slow climb on fence must never grip empty air above top rail');
  console.log('✓ clear chainlink fence slow-climbed cleanly with zero air-grip');

  // 1e. Speed vault + Momentum jump bonus + Mantle + Non-sticky running
  g.me.a.pos.set(0, 0, -2.35);
  g.me.a.vel.set(0, 0, -4.5);
  g.me.a.speed = 4.5;
  g.me.pk = null;
  g.me.grabCd = 0;
  g.yaw = Math.PI;
  g.me.a.yaw = Math.PI;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'vault', 'should speed vault over 0.85m rail');
  g.run(0.45);
  assert(g.me.a.pos.z < -3.3, 'vault should clear far side of rail');

  // Momentum jump: sprint jump > standstill jump!
  g.me.a.pos.set(10, 0, 0);
  g.me.a.vel.set(0, 0, 0);
  g.me.a.speed = 0;
  g.me.pk = null;
  g.me.reboundT = 0;
  g.keys = {};
  g.doJump(g.me);
  const jStand = g.me.jv;
  g.me.a.pos.set(10, 0, 0);
  g.me.a.vel.set(0, 0, -6.0);
  g.me.a.speed = 6.0;
  g.doJump(g.me);
  const jSprint = g.me.jv;
  assert(jSprint > jStand + 0.65, `sprint jump (${jSprint.toFixed(2)}) must have noticeably more bounce than standstill (${jStand.toFixed(2)})`);
  console.log(`✓ momentum bounce verified: standstill jv=${jStand.toFixed(2)} vs sprint jv=${jSprint.toFixed(2)}`);

  // Narrow alley momentum wall-kick!
  g.me.a.pos.set(-13.85, 0.3, -9);
  g.me.a.vel.set(-5.0, 0, 0);
  g.me.a.speed = 5.0;
  g.me.runMom = 5.0;
  g.me.pk = null;
  g.me.grabCd = 0;
  g.me.wallRunCd = 0;
  g.me.lastWallN = null;
  g.yaw = -Math.PI / 2;
  g.me.a.yaw = -Math.PI / 2;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'wallrun', 'alley wall should start wall-run');
  g.keys = {};
  g.parkourPress();
  assert.equal(g.me.pk, null);
  assert(g.me.jv > 5.0 && g.me.a.vel.x > 4.5, 'wall-run kick should launch high & hard across alley');
  console.log(`✓ momentum wall-run kick launched with jv=${g.me.jv.toFixed(2)}, vx=${g.me.a.vel.x.toFixed(2)}`);
}

// 2. Real Town Verification (Valparaíso, Bangkok, Perugia, Chapel)
{
  // Valparaíso: sprint wall-run snatches the +2.46m striped shop awning AND climbs blue house sills via lunges!
  const vp = JSON.parse(fs.readFileSync(new URL('../game/data/valparaiso.json', import.meta.url)));
  const phys = new Physics(vp, PLACES.valparaiso);
  const g = makeHarness(phys, PLACES.valparaiso, 'valparaiso');

  // 2a. Valparaíso flat cat mural wall -> wallrun (NOT slow climb), peels off without spider-monkeying!
  g.me.a.pos.set(2.5, 0, -6.3);
  g.me.a.vel.set(0, 0, 0);
  g.me.a.speed = 0;
  g.me.runMom = 0;
  g.yaw = Math.PI;
  g.me.a.yaw = Math.PI;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.notEqual(g.me.pk?.mode, 'climb', 'cat mural wall must NEVER allow spider-monkey slow climb');
  console.log('✓ Valparaíso smooth cat mural wall refuses spider-monkey slow climb (mode =', g.me.pk?.mode, ')');

  // 2b. Valparaíso striped shop awning (+2.46m): sprint run-up snatches awning edge and pulls up!
  g.me.a.pos.set(-7.5, 0, -3.2);
  g.me.a.vel.set(0, 0, 0);
  g.me.pk = null;
  g.me.grabCd = 0;
  g.me.wallRunCd = 0;
  g.me.lastWallN = null;
  g.yaw = Math.PI;
  g.me.a.yaw = Math.PI;
  g.keys = { KeyW: 1 };
  g.run(0.32); // sprint toward awning at z = -5.8
  g.parkourPress();
  let reachedAwning = false;
  for (let i = 0; i < 90; i++) {
    g.step(1 / 60);
    if (g.me.a.pos.y > 2.2) {
      reachedAwning = true;
      break;
    }
  }
  assert(reachedAwning, `sprint wall-run should snatch and climb onto Valparaíso awning (+2.46m), got y=${g.me.a.pos.y.toFixed(2)}`);
  console.log('✓ Valparaíso sprint run-up reached striped shop awning at y =', g.me.a.pos.y.toFixed(2));

  // 2c. Valparaíso snack stand (kiosk) roof via sprint wall-run on -Z side wall!
  const kgy = phys.ground(0.4, 2, 7.6, 0, 'crew');
  g.me.a.pos.set(0.4, kgy, 7.6);
  g.me.a.vel.set(0, 0, 0);
  g.me.pk = null;
  g.me.grabCd = 0;
  g.me.wallRunCd = 0;
  g.me.lastWallN = null;
  g.yaw = 0;
  g.me.a.yaw = 0;
  g.keys = { KeyW: 1 };
  g.run(0.3); // sprint up to z ≈ 9.2
  g.parkourPress();
  for (let i = 0; i < 120; i++) {
    g.step(1 / 60);
    if (!g.me.pk && g.me.a.pos.y > kgy + 2.3) break;
  }
  assert(g.me.a.pos.y > kgy + 2.3, `sprint wall-run on kiosk side should crest onto 2.67m roof, got y=${g.me.a.pos.y.toFixed(2)}`);
  console.log('✓ Valparaíso snack stand (kiosk) roof reached via momentum wall-run at y =', g.me.a.pos.y.toFixed(2));

  // 2d. Jump-to-catch (st === 'fly') remains 100% protected!
  g.me.st = 'fly';
  g.me.call = { jump: true };
  g.me.a.pos.set(-16, 0, -13.5);
  g.me.a.gy = 0;
  g.me.a.vel.set(0, 0, 0);
  g.me.pk = null;
  g.me.grabCd = 0;
  g.me.jv = 0;
  g.yaw = -Math.PI / 2;
  g.me.a.yaw = -Math.PI / 2;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  let hijacked = false;
  for (let i = 0; i < 45; i++) {
    g.step(1 / 60);
    if (g.me.pk) hijacked = true;
  }
  assert(!hijacked, 'st===fly Jump-to-catch must NEVER be hijacked into wallrun/hang');
  console.log('✓ Jump-to-catch (st===fly) protected');
}

// 3. Bangkok Pink Hotel sill-to-cornice-to-sill dyno chain!
{
  const bp = JSON.parse(fs.readFileSync(new URL('../game/data/bangkok.json', import.meta.url)));
  const phys = new Physics(bp, PLACES.bangkok);
  const g = makeHarness(phys, PLACES.bangkok, 'bangkok');
  const gy = phys.ground(2.0, 2, -4.5, 0, 'crew');
  g.me.a.pos.set(2.0, gy, -4.5);
  g.me.a.gy = gy;
  g.me.grip = 1;
  g.yaw = Math.PI;
  g.me.a.yaw = Math.PI;
  g.keys = { KeyW: 1 };
  // Grab first hotel ledge (+1.88m)
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'hang', 'should grab Bangkok hotel +1.88m ledge');
  const h1 = g.me.pk.topY;
  // Lunge up to hotel story cornice (+2.89m) or sill (+3.36m)!
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'lunge');
  let h2 = h1;
  for (let i = 0; i < 65; i++) {
    g.step(1 / 60);
    if (g.me.pk?.mode === 'hang' && g.me.pk.topY > h1 + 0.5) {
      h2 = g.me.pk.topY;
      break;
    }
  }
  assert(h2 > h1 + 0.7, `Bangkok hotel dyno lunge should climb from ${h1.toFixed(2)}m to higher ledge/cornice, got ${h2.toFixed(2)}m`);
  console.log(`✓ Bangkok Pink Hotel handhold lunge climbed ${h1.toFixed(2)}m -> ${h2.toFixed(2)}m`);
}

// 4. Perugia East Brick Wall: shutter top -> dyno lunge to stone cornice!
{
  const pp = JSON.parse(fs.readFileSync(new URL('../game/data/perugia.json', import.meta.url)));
  const phys = new Physics(pp, PLACES.perugia);
  const g = makeHarness(phys, PLACES.perugia, 'perugia');
  g.me.a.pos.set(3.25, 0, 0);
  g.me.a.gy = 0;
  g.me.grip = 1;
  g.yaw = Math.PI / 2;
  g.me.a.yaw = Math.PI / 2;
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert(g.me.pk && (g.me.pk.mode === 'hang' || g.me.pk.mode === 'wallrun'), 'Perugia east brick wall should grab shutter or wall-run');
  for (let i = 0; i < 40 && g.me.pk?.mode === 'wallrun'; i++) g.step(1 / 60);
  assert.equal(g.me.pk?.mode, 'hang', 'should catch real shutter/trim handhold on Perugia brick wall');
  const pH1 = g.me.pk.topY;
  // Now dyno lunge up from the +1.58m shutter to the +3.47m brick cornice!
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'lunge', 'W+Shift on Perugia shutter should initiate dyno lunge');
  let pH2 = pH1;
  for (let i = 0; i < 65; i++) {
    g.step(1 / 60);
    if (g.me.pk?.mode === 'hang' && g.me.pk.topY > pH1 + 1.0) {
      pH2 = g.me.pk.topY;
      break;
    }
  }
  assert(pH2 > 3.2, `Perugia dyno lunge should snatch +3.47m brick cornice from +1.58m shutter, got ${pH2.toFixed(2)}m`);
  console.log(`✓ Perugia east brick wall handhold dyno climbed ${pH1.toFixed(2)}m -> ${pH2.toFixed(2)}m`);
}

// 5. Stationary chainlink fence grab & Valparaíso west street climb bands + speed vault plant geometry
{
  const vp = JSON.parse(fs.readFileSync(new URL('../game/data/valparaiso.json', import.meta.url)));
  const phys = new Physics(vp, PLACES.valparaiso);
  const g = makeHarness(phys, PLACES.valparaiso, 'valparaiso');

  // 5a. Stationary Shift right in front of the plaza chainlink fence latches into slow climb
  const gyF = phys.ground(8.5, 1.5, 2.5, 0, 'crew');
  g.me.a.pos.set(8.5, gyF, 2.5);
  g.me.a.gy = gyF;
  g.me.a.vel.set(0, 0, 0);
  g.me.a.speed = 0;
  g.yaw = Math.PI / 2;
  g.me.a.yaw = Math.PI / 2;
  g.keys = {};
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'climb', 'stationary Shift close to a chainlink fence should latch into slow climb');
  g.releaseParkour(g.me, 0);
  console.log('✓ Stationary Shift near chainlink fence latches directly into slow climb');

  // 5b. Speed vault over Valparaíso concrete plaza bench has flush plant + low apex
  let vFound = null;
  for (let x = -4; x <= 4 && !vFound; x += 0.5) {
    for (let z = -2; z <= 8 && !vFound; z += 0.5) {
      const gy = phys.ground(x, 1.5, z, 0, 'crew');
      for (const [dx, dz] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]) {
        const v = g.findVault(x, gy, z, dx, dz, 1.15);
        if (v) {
          vFound = { x, gy, z, dx, dz, v };
          break;
        }
      }
    }
  }
  assert(vFound, 'should find a speed-vaultable obstacle in Valparaíso plaza');
  assert(vFound.v.apex.y <= vFound.v.topY + 0.12, 'vault apex should stay close to topY for flush palm plant');
  console.log(`✓ Speed vault geometry verified (topY=${vFound.v.topY.toFixed(2)}m, apex=${vFound.v.apex.y.toFixed(2)}m)`);

  // 5c. Valparaíso west street climb bands (overnight 6bd659f) are reachable via dyno lunge
  const band1 = g.findHandhold(-16.9, 2.3, 1.5, -1, 0, 3.2, 4.2, 1.0);
  assert(band1 && band1.topY > 3.6 && band1.topY < 4.0, 'should detect west street lower climb band (~3.80m)');
  g.me.a.pos.set(-16.9, 2.3, 1.5);
  g.me.a.gy = phys.ground(-16.9, 3.0, 1.5, 0, 'crew');
  g.me.grip = 1;
  g.me.grabCd = 0;
  g.yaw = -Math.PI / 2;
  g.me.a.yaw = -Math.PI / 2;
  assert(g.startHang(g.me, band1, false), 'should hang on west street lower band');
  g.keys = { KeyW: 1 };
  g.parkourPress();
  assert.equal(g.me.pk?.mode, 'lunge', 'W+Shift on west street band should launch dyno lunge');
  let reachedBand2 = 0;
  for (let i = 0; i < 65; i++) {
    g.step(1 / 60);
    if (g.me.pk?.mode === 'hang' && g.me.pk.topY > 5.4) {
      reachedBand2 = g.me.pk.topY;
      break;
    }
  }
  assert(reachedBand2 > 5.5, `west street band dyno should snatch upper band (~5.74m), got ${reachedBand2.toFixed(2)}m`);
  console.log(`✓ Valparaíso west street climb bands chained ${band1.topY.toFixed(2)}m -> ${reachedBand2.toFixed(2)}m`);

  // 5d. Zero glass part handhold grabs across Valparaíso (blue.window, scope.lens, etc.) + lamp.bulb rejected from slow climb
  assert.equal(g.isSlowClimbable('lamp', 'lamp.bulb'), false, 'lamp.bulb (glass) must not be slow-climbable');
  assert.equal(g.isSlowClimbable('lamp', null), true, 'lamp pole should remain slow-climbable');
  let glassGrabs = 0;
  for (let x = -18; x <= 14; x += 1.0) {
    for (let z = -12; z <= 12; z += 1.0) {
      const gy = phys.ground(x, 2.0, z, 0, 'crew');
      if (gy < -3 || gy > 4) continue;
      for (const [dx, dz] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]) {
        const H = g.findHandhold(x, gy, z, dx, dz, gy + 1.2, gy + 2.4, 1.0);
        if (H && g.isGlass(H.s, H.p)) glassGrabs++;
      }
    }
  }
  assert.equal(glassGrabs, 0, `expected 0 glass handhold grabs in Valparaíso, found ${glassGrabs}`);
  console.log('✓ Zero glass part handhold grabs across Valparaíso (and lamp.bulb rejected)');

  // 5e. Camera spring-arm clearance near cat mural at oblique yaw (reproduces mural wall-run camera bug)
  const yaw = Math.PI + 0.35,
    pitch = 0.02;
  const fx = Math.sin(yaw) * Math.cos(pitch),
    fy = Math.sin(pitch),
    fz = Math.cos(yaw) * Math.cos(pitch);
  const rx = -Math.cos(yaw),
    rz = Math.sin(yaw);
  const ux = -fz * fy,
    uy = rx * fz - rz * fx,
    uz = fx * fy;
  const ul = Math.hypot(ux, uy, uz) || 1;
  const o = { x: -2.0 + rx * 0.4, y: 1.32, z: -6.73 + rz * 0.4 };
  const on = phys.near(o.x, o.y, o.z, 0, 'view');
  if (on.d < 0.28) {
    const push = 0.28 - on.d;
    o.x += on.nx * push;
    o.y += on.ny * push;
    o.z += on.nz * push;
  }
  let castX = o.x,
    castY = o.y,
    castZ = o.z,
    castLead = 0;
  const cn1 = phys.near(castX, castY, castZ, 0, 'view');
  if (cn1.d < 0.24 && cn1.nx * -fx + cn1.ny * -fy + cn1.nz * -fz > 0.05) {
    castLead = 0.08;
    castX -= fx * castLead;
    castY -= fy * castLead;
    castZ -= fz * castLead;
  }
  let bestHit = castLead + phys.ray(castX, castY, castZ, -fx, -fy, -fz, 2.97, 0, 0.2, 'view');
  for (const [wr, wu] of [
    [0.22, 0],
    [-0.22, 0],
    [0, 0.16],
    [0, -0.14],
  ]) {
    const wx = castX + rx * wr + (ux / ul) * wu,
      wy = castY + (uy / ul) * wu,
      wz = castZ + rz * wr + (uz / ul) * wu;
    if (phys.near(wx, wy, wz, 0, 'view').d < 0.16) continue;
    const wh = castLead + phys.ray(wx, wy, wz, -fx, -fy, -fz, bestHit - castLead, 0, 0.12, 'view');
    if (wh < bestHit) bestHit = wh;
  }
  const safeArm = clamp(bestHit - 0.16, 0.08, 2.75);
  assert(safeArm > 2.2, `camera near mural at oblique yaw must not collapse, got safeArm=${safeArm.toFixed(2)}m`);
  console.log(`✓ Camera spring-arm near cat mural at oblique yaw stays open (safeArm=${safeArm.toFixed(2)}m)`);
}

// 6. Chapel height cap & zero Perugia glass handhold grabs
{
  const cp = JSON.parse(fs.readFileSync(new URL('../game/data/chapel.json', import.meta.url)));
  const cPhys = new Physics(cp, PLACES.chapel);
  const cg = makeHarness(cPhys, PLACES.chapel, 'chapel');
  assert.equal(cg.maxClimbY(), 5.5, 'Chapel max climb height should be capped at 5.5m');
  assert.equal(cg.inWalkBounds(0, 5.8, 0), false, 'Chapel must block climbing above 5.5m ceiling');

  const pp = JSON.parse(fs.readFileSync(new URL('../game/data/perugia.json', import.meta.url)));
  const pPhys = new Physics(pp, PLACES.perugia);
  const pg = makeHarness(pPhys, PLACES.perugia, 'perugia');
  let pGlass = 0;
  for (let x = -4; x <= 6; x += 0.8) {
    for (let z = -6; z <= 6; z += 0.8) {
      const gy = pPhys.ground(x, 2.0, z, 0, 'crew');
      for (const [dx, dz] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]) {
        const H = pg.findHandhold(x, gy, z, dx, dz, gy + 1.2, gy + 2.4, 1.0);
        if (H && pg.isGlass(H.s, H.p)) pGlass++;
      }
    }
  }
  assert.equal(pGlass, 0, `expected 0 glass handhold grabs in Perugia, found ${pGlass}`);
  console.log('✓ Chapel ceiling cap (5.5m) & Perugia zero glass handhold grabs verified');
}

// 7. Mover wall-clearance: throwing, catching, pre-catch reach & braking near Valparaíso mural never clip into wall
{
  const vp = JSON.parse(fs.readFileSync(new URL('../game/data/valparaiso.json', import.meta.url)));
  const phys = new Physics(vp, PLACES.valparaiso);
  const clips = new Clips(JSON.parse(fs.readFileSync(new URL('../game/data/moves.json', import.meta.url))));
  const NAMES = [
    'hips', 'spine', 'chest', 'neck', 'head',
    'clavL', 'armL', 'foreL', 'handL', 'clavR', 'armR', 'foreR', 'handR',
    'legL', 'shinL', 'footL', 'toeL', 'legR', 'shinR', 'footR', 'toeR',
  ];
  const B = {}, dir = {}, len = {};
  for (let i = 0; i < NAMES.length; i++) {
    const n = NAMES[i];
    B[n] = { quaternion: { set() { return this; }, normalize() { return this; } }, position: { set() {} } };
    const child = clips.parent.indexOf(i);
    if (child >= 0) {
      const dx = clips.rest[child][0] - clips.rest[i][0],
        dy = clips.rest[child][1] - clips.rest[i][1],
        dz = clips.rest[child][2] - clips.rest[i][2],
        l = Math.hypot(dx, dy, dz) || 1;
      dir[n] = { x: dx / l, y: dy / l, z: dz / l };
      len[n] = l;
    } else {
      dir[n] = { x: 0, y: 1, z: 0 };
      len[n] = 0.1;
    }
  }
  const spring = () => ({ to: (v) => v, px: null });
  const runWallCase = (label, yaw, fn) => {
    const a = {
      id: 'you', bones: NAMES, dir, len, B,
      pos: { x: -1.5, y: 0, z: -6.73 }, vel: { x: 0, y: 0, z: 0 },
      yaw, heading: yaw, face: yaw, speed: 0, t: 0, wind: 0, swing: 9, grab: 9,
      ready: 0, wantReady: 0, back: 0, swBack: false, hold: 1, holdL: 0, crouch: 0, sad: 0, spinT: 0, full: 0, rw: 0,
      sp: { body: spring(), R: spring(), L: spring(), look: spring() },
      pal: {
        L: { F: { x: 0, y: 0, z: 1 }, N: { x: 1, y: 0, z: 0 }, inv: { x: 0, y: 0, z: 0, w: 1 } },
        R: { F: { x: 0, y: 0, z: 1 }, N: { x: -1, y: 0, z: 0 }, inv: { x: 0, y: 0, z: 0, w: 1 } },
      },
      nearAt: (x, y, z) => phys.near(x, y, z, 0, 'you'),
      rayAt: (x, y, z, dx, dy, dz, max, r = 0) => phys.ray(x, y, z, dx, dy, dz, max, 0, r, 'you'),
      groundAt: (x, y, z) => phys.ground(x, y, z, 0, 'crew'),
      wallAhead: (x, y, z, dx, dz) => phys.ray(x, y, z, dx, 0, dz, 1, 0, 0, 'you'),
    };
    const M = new Mover(a, clips);
    let minTorso = 9, minLimb = 9;
    for (let i = 0; i < 65; i++) {
      a.t += 1 / 60;
      fn(a, M, i);
      M.step(1 / 60, 0, { S: Math.sin(a.face), C: Math.cos(a.face), sp: Math.hypot(a.vel.x, a.vel.z), air: false, lean: [0, 0], vy: 0 });
      for (const [k, isTorso, isFoot] of [[0, 1, 0], [2, 1, 0], [4, 1, 0], [7, 0, 0], [8, 0, 0], [11, 0, 0], [12, 0, 0], [15, 0, 1], [19, 0, 1]]) {
        const w = M.world(M.X[k]);
        const d = phys.near(w[0], w[1] + (isFoot ? 0.11 : 0), w[2], 0, 'you').d;
        if (isTorso && d < minTorso) minTorso = d;
        if (!isTorso && d < minLimb) minLimb = d;
      }
    }
    assert(minTorso >= 0.19 && minLimb >= 0.08, `${label} clipped wall (torso=${minTorso.toFixed(3)}, limb=${minLimb.toFixed(3)})`);
  };
  runWallCase('Throw facing wall', Math.PI, (a, M, i) => { if (i < 25) { a.wind = 1; a.full = i / 25; } else if (i === 25) { a.wind = 0; a.swing = 0.01; } else a.swing += 1 / 60; });
  runWallCase('Throw back to wall', 0, (a, M, i) => { if (i < 25) { a.wind = 1; a.full = i / 25; } else if (i === 25) { a.wind = 0; a.swing = 0.01; } else a.swing += 1 / 60; });
  runWallCase('Throw side to wall', Math.PI / 2, (a, M, i) => { if (i < 25) { a.wind = 1; a.full = i / 25; } else if (i === 25) { a.wind = 0; a.swing = 0.01; } else a.swing += 1 / 60; });
  runWallCase('Overhead throw back to wall', 0, (a, M, i) => { a.back = 1; a.swBack = true; if (i < 25) { a.wind = 1; a.full = i / 25; } else if (i === 25) { a.wind = 0; a.swing = 0.01; } else a.swing += 1 / 60; });
  runWallCase('Catch lunge into wall', Math.PI, (a, M, i) => { if (i === 5) a.meet = { to: [-1.5, 1.25, -6.92], v: [0, -1, -2], t: 0.25, left: 0.25, flat: 0.35, tall: 0, hand: 'R', two: false, vy: 0, dir: [0, -1], room: 0.5 }; if (a.meet) { a.meet.left = Math.max(0, a.meet.left - 1 / 60); if (a.meet.left === 0) a.meet = null; } });
  runWallCase('Pre-catch reach into wall', Math.PI, (a) => { a.reach = { x: -1.5, y: 1.25, z: -6.95 }; a.reachV = { x: 0, y: 0, z: -1 }; a.wantReady = 1; });
  runWallCase('Brake into wall', Math.PI, (a, M, i) => { if (i < 12) { a.vel.z = -5.5; a.speed = 5.5; } else { a.vel.z = 0; a.speed = 0; } });
  console.log('✓ Mover wall-clearance verified across all 7 throw/catch/brake scenarios (0 clipping)');
}

console.log('ALL CLIMB TESTS OK');
