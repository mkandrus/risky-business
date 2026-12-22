// Review sheets: the same poses, the same cameras, every time. Load after autoplay.js:
//   await import('/autoplay.js'); await import('/review.js'); await reviewAll('valparaiso')
// Pictures are saved to previews/review/*.jpg. Each cell is one moment; time runs left to right.
const G = () => window.game,
  KIDS = () => [G().you, G().juno, G().teo];
const ANG = { front: 0.45, side: Math.PI / 2, back: Math.PI - 0.4, left: -Math.PI / 2, game: Math.PI + 0.22 };
function cell(x, cx, cy, w, h, kid, cam, dist, fov = 40, lift = 0.92) {
  const g = G(),
    R = g.R,
    a = kid.a,
    V = a.pos.constructor,
    an = ANG[cam] + a.face,
    keep = [R.cam.position.clone(), R.cam.quaternion.clone(), R.lens.fov, R.lens.fish];
  const all = [...KIDS().map((k) => k.a.root), ...KIDS().map((k) => k.ball)],
    vis = all.map((o) => o.visible);
  all.forEach((o) => (o.visible = o === a.root || (o === kid.ball && vis[all.indexOf(o)])));
  const w3 = g.world,
    hid = [w3.ring, w3.pin, w3.x, w3.dots, w3.halo, w3.trail].map((o) => [o, o.visible]);
  hid.forEach((q) => (q[0].visible = false));
  R.cam.position.set(a.pos.x + Math.sin(an) * dist, a.pos.y + lift + 0.12, a.pos.z + Math.cos(an) * dist);
  R.cam.lookAt(new V(a.pos.x, a.pos.y + lift, a.pos.z));
  R.setLens(fov, 0);
  R.u.uPunch && (R.u.uPunch.value = 0);
  if (kid.ball.visible) kid.ball.frame(0, R.cam, R.H);
  g.R.sun.target.position.copy(a.pos);
  g.R.sun.target.updateMatrixWorld();
  R.render(0, kid.ball);
  const s = R.r.domElement,
    sw = (s.height * w) / h;
  x.drawImage(s, (s.width - sw) / 2, 0, sw, s.height, cx, cy, w - 3, h - 3);
  all.forEach((o, i) => (o.visible = vis[i]));
  hid.forEach((q) => (q[0].visible = q[1]));
  R.cam.position.copy(keep[0]);
  R.cam.quaternion.copy(keep[1]);
  R.setLens(keep[2], keep[3]);
}
async function sheet(name, title, rows, { w = 300, h = 375 } = {}) {
  // rows: [{label, kid, cam, dist, setup, n, dt, each}]
  const cols = Math.max(...rows.map((r) => r.n || 6)),
    c = document.createElement('canvas');
  c.width = cols * w;
  c.height = rows.length * h + 34;
  const x = c.getContext('2d');
  x.fillStyle = '#17161c';
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#fff';
  x.font = '700 20px sans-serif';
  x.fillText(title, 10, 24);
  rows.forEach((r, j) => {
    const g = G();
    r.setup?.();
    for (let i = 0; i < (r.n || 6); i++) {
      if (i || !r.setup)
        for (let k = 0, m = Math.max(1, Math.round((r.dt ?? 0.06) * 60)); k < m; k++) {
          r.each?.(i, k);
          g.frame(1 / 60);
        }
      cell(
        x,
        i * w,
        34 + j * h,
        w,
        h,
        typeof r.kid === 'string' ? g[r.kid] : r.kid,
        r.cam || 'side',
        r.dist || 2.9,
        r.fov,
        r.lift,
      );
    }
    x.fillStyle = '#17161cd0';
    x.fillRect(0, 34 + j * h, x.measureText(r.label).width + 18, 27);
    x.fillStyle = '#ffd23f';
    x.fillText(r.label, 8, 54 + j * h);
    r.done?.();
  });
  const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
  await fetch('/shot/' + name, { method: 'POST', body: b });
  return name;
}
const quiet = () => {
  const g = G();
  g.keys = {};
  g.cancel();
  g.fx.stop = 0;
  for (const k of KIDS()) {
    k.pend = k.goal = k.plan = k.gift = null;
    k.tossT = 99;
    k.a.em = null;
    k.a.cheer = 0;
    k.a.sad = 0;
    k.a.reach = null;
    if (k.st !== 'hand') {
      k.st = 'hand';
      k.sim = null;
      k.a.hold = 1;
      k.ball.visible = true;
    }
  }
  g.call = g.you.call = null;
};
const stand = (z = 0) => {
  const g = G();
  quiet();
  g.you.a.pos.set(0, 0, z);
  g.yaw = Math.PI;
  for (const [k, x] of [
    [g.juno, -3.5],
    [g.teo, 3.5],
  ]) {
    k.a.pos.set(x, 0, 2);
    k.home = { x, z: 2 };
    k.a.vel.set(0, 0, 0);
  }
  run(1.1);
};
const move = (keys, t) => () => {
  stand(-3);
  G().yaw = 0;
  run(t, () => {
    G().keys = keys;
  });
};
const walk = (id, t, sp) => () => {
  stand(-6);
  const k = G()[id];
  k.home = { x: 4, z: 1 };
  k.a.pos.set(-5, 0, 1);
  k.a.vel.set(0, 0, 0);
  run(t);
};
const winding = (back) => () => {
  stand();
  const g = G();
  if (back) g.back = true;
  g.press({ code: 'Act' });
  g.back = !!back;
  run(0.35, () => {
    g.back = !!back;
  });
};
const hold = (k) => () => {
  G().keys = k;
};
window.reviewAll = async (place, only) => {
  const g = () => G(),
    out = [];
  const S = async (n, ...a) => {
    if (!only || only.includes(n)) out.push(await sheet(place[0] + '_' + n, ...a));
  };
  if (!only || only.includes('1_still')) {
    const w = 400,
      h = 500,
      ids = ['you', 'juno', 'teo'],
      cams = ['front', 'left', 'back', 'side'],
      c = document.createElement('canvas');
    c.width = w * 4;
    c.height = h * 3;
    const x = c.getContext('2d');
    stand();
    ids.forEach((id, j) => cams.forEach((cam, i) => cell(x, i * w, j * h, w, h, g()[id], cam, 3.0, 36, 0.9)));
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92));
    await fetch('/shot/' + place[0] + '_1_still', { method: 'POST', body: b });
  }
  if (!only || only.includes('8_close')) {
    const w = 400,
      h = 400,
      ids = ['you', 'juno', 'teo'],
      sh = [
        ['front', 0.75, 1.42],
        ['side', 0.8, 1.22],
        ['left', 0.8, 1.22],
        ['front', 1.0, 0.82],
        ['back', 1.0, 0.55],
      ],
      c = document.createElement('canvas');
    c.width = w * sh.length;
    c.height = h * 3;
    const x = c.getContext('2d');
    stand();
    ids.forEach((id, j) => sh.forEach(([cam, d, y], i) => cell(x, i * w, j * h, w, h, g()[id], cam, d + 0.35, 34, y)));
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92));
    await fetch('/shot/' + place[0] + '_8_close', { method: 'POST', body: b });
  }
  await S('2_run', 'Running and walking', [
    { label: 'you run, side', kid: 'you', cam: 'side', setup: move({ KeyW: 1 }, 0.45), each: hold({ KeyW: 1 }) },
    { label: 'you run, back', kid: 'you', cam: 'back', setup: move({ KeyW: 1 }, 0.45), each: hold({ KeyW: 1 }) },
    { label: 'juno walks, front', kid: 'juno', cam: 'front', dt: 0.09, setup: walk('juno', 0.7) },
    { label: 'teo walks, side', kid: 'teo', cam: 'side', dt: 0.09, setup: walk('teo', 0.7) },
  ]);
  await S(
    '8_shoulder',
    'Close up on the shoulder and sleeve while running and throwing',
    [
      {
        label: 'run, from behind',
        kid: 'you',
        cam: 'back',
        dist: 1.35,
        lift: 1.28,
        n: 7,
        dt: 0.05,
        setup: move({ KeyW: 1 }, 0.45),
        each: hold({ KeyW: 1 }),
      },
      {
        label: 'run, side',
        kid: 'you',
        cam: 'side',
        dist: 1.35,
        lift: 1.28,
        n: 7,
        dt: 0.05,
        setup: move({ KeyW: 1 }, 0.45),
        each: hold({ KeyW: 1 }),
      },
      {
        label: 'run, feet and hems',
        kid: 'you',
        cam: 'side',
        dist: 1.7,
        lift: 0.38,
        n: 7,
        dt: 0.066,
        setup: move({ KeyW: 1 }, 0.45),
        each: hold({ KeyW: 1 }),
      },
      {
        label: 'throw, from behind',
        kid: 'you',
        cam: 'back',
        dist: 1.5,
        lift: 1.28,
        n: 7,
        dt: 0.05,
        setup: winding(),
        each: (i, k) => {
          if (i === 2 && k === 0) g().unpress({ code: 'Act' });
        },
      },
    ],
    { w: 280, h: 280 },
  );
  await S(
    '3_throw',
    'Wind-up, throw, follow through',
    ['back', 'front', 'side']
      .map((cam) => ({
        label: 'overhand, ' + cam,
        kid: 'you',
        cam,
        n: 7,
        dt: 0.05,
        setup: winding(),
        each: (i, k) => {
          if (i === 2 && k === 0) g().unpress({ code: 'Act' });
        },
      }))
      .concat([
        {
          label: 'back to the wall, tossed over the head',
          kid: 'you',
          cam: 'side',
          n: 7,
          dt: 0.05,
          setup: winding(1),
          each: (i, k) => {
            if (i < 2) g().back = true;
            if (i === 2 && k === 0) g().unpress({ code: 'Act' });
          },
        },
      ]),
    { w: 280, h: 350 },
  );
  await S(
    '4_game',
    'What the player sees: the game camera distance, from behind',
    [
      { label: 'winding up', kid: 'you', cam: 'game', dist: 2.9, lift: 0.92, n: 5, dt: 0.1, setup: winding() },
      {
        label: 'running',
        kid: 'you',
        cam: 'game',
        dist: 2.9,
        lift: 0.92,
        setup: move({ KeyW: 1 }, 0.4),
        each: hold({ KeyW: 1 }),
        n: 5,
      },
      {
        label: 'throwing',
        kid: 'you',
        cam: 'game',
        dist: 2.9,
        lift: 0.92,
        n: 5,
        dt: 0.08,
        setup: winding(),
        each: (i, k) => {
          if (i === 1 && k === 0) g().unpress({ code: 'Act' });
        },
      },
      {
        label: 'jumping and landing',
        kid: 'you',
        cam: 'game',
        dist: 2.9,
        lift: 0.92,
        n: 5,
        dt: 0.16,
        setup: () => {
          stand();
          g().press({ code: 'ShiftLeft' });
          run(0.05);
        },
      },
      {
        label: 'stopping',
        kid: 'you',
        cam: 'game',
        dist: 2.9,
        lift: 0.92,
        n: 5,
        dt: 0.09,
        setup: move({ KeyW: 1 }, 0.7),
        each: () => {
          g().keys = {};
        },
      },
    ],
    { w: 330, h: 400 },
  );
  // a real throw at the wall and a real catch, filmed through the moment the ball arrives
  const upTo = (back) => () => {
      stand(1);
      const k = g().you;
      g().save.auto = { run: true, cam: true };
      for (let t = 0; t < 4; t++) {
        if (toss1({ hits: ['mural'], back }) === 'none') continue;
        let near = false;
        run(5, () => {
          if (k.st !== 'fly') return false;
          const r = g().reachOf(k),
            s = k.sim;
          if (k.judge.ready && Math.hypot(s.x - r.x, s.y - r.y, s.z - r.z) < 2.6) {
            near = true;
            return false;
          }
        });
        if (near) return;
        quiet();
      }
    },
    grab = () => {
      const k = g().you;
      if (k.st === 'fly') {
        const r = g().reachOf(k),
          s = k.sim;
        if (Math.hypot(s.x - r.x, s.y - r.y, s.z - r.z) < 0.6) g().press({ code: 'Act' });
      }
    };
  await S(
    '5_catch',
    'Real catches off the wall, from just before the ball arrives',
    ['front', 'side', 'left'].map((cam) => ({
      label: 'catch, ' + cam,
      kid: 'you',
      cam,
      n: 8,
      dt: 0.1,
      setup: upTo(false),
      each: grab,
    })),
    { w: 250, h: 320 },
  );
  g().save.auto = undefined;
  const em =
    (id, n, t = 1.5) =>
    () => {
      stand();
      g()[id].a.emote(n, t);
    };
  await S('6_feelings', 'Celebrating and losing it', [
    { label: 'teo, big', kid: 'teo', cam: 'front', dt: 0.11, setup: em('teo', 'big') },
    { label: 'juno, clap', kid: 'juno', cam: 'front', dt: 0.08, setup: em('juno', 'clap') },
    { label: 'you, bail', kid: 'you', cam: 'side', dt: 0.11, setup: em('you', 'bail') },
    { label: 'you, pump, back', kid: 'you', cam: 'back', dt: 0.09, setup: em('you', 'pump') },
  ]);
  await S('7_change', 'Changing direction, jumping, spinning', [
    {
      label: 'zigzag, front',
      kid: 'you',
      cam: 'front',
      dt: 0.07,
      setup: move({ KeyD: 1 }, 0.4),
      each: (i) => {
        g().keys = i < 3 ? { KeyA: 1 } : { KeyD: 1 };
      },
    },
    {
      label: 'jump, side',
      kid: 'you',
      cam: 'side',
      dt: 0.13,
      setup: () => {
        stand();
        g().press({ code: 'ShiftLeft' });
      },
    },
    {
      label: 'spin, front',
      kid: 'you',
      cam: 'front',
      dt: 0.07,
      setup: () => {
        stand();
        g().you.a.spinT = 0.5;
      },
    },
    {
      label: 'stop from a run, side',
      kid: 'you',
      cam: 'side',
      dt: 0.07,
      setup: move({ KeyW: 1 }, 0.7),
      each: () => {
        g().keys = {};
      },
    },
  ]);
  await S(
    '9_motion',
    'Consecutive moments. Throw and run: 1/30 s apart. Stop: 1/20 s. Idles: 1/3 s',
    [
      {
        label: 'throw, side',
        kid: 'you',
        cam: 'side',
        n: 10,
        dt: 0.034,
        setup: winding(),
        each: (i, k) => {
          if (i === 1 && k === 0) g().unpress({ code: 'Act' });
        },
      },
      {
        label: 'run, side',
        kid: 'you',
        cam: 'side',
        n: 10,
        dt: 0.034,
        setup: move({ KeyW: 1 }, 0.5),
        each: hold({ KeyW: 1 }),
      },
      {
        label: 'run to a stop, side',
        kid: 'you',
        cam: 'side',
        n: 10,
        dt: 0.05,
        setup: move({ KeyW: 1 }, 0.7),
        each: () => {
          g().keys = {};
        },
      },
      {
        label: 'juno idle, front',
        kid: 'juno',
        cam: 'front',
        n: 10,
        dt: 0.3,
        setup: () => {
          stand();
          g().juno.a.nextHabit = 0.4;
        },
      },
      {
        label: 'teo idle, front',
        kid: 'teo',
        cam: 'front',
        n: 10,
        dt: 0.3,
        setup: () => {
          stand();
          g().teo.a.nextHabit = 0.9;
        },
      },
      {
        label: 'you idle, front',
        kid: 'you',
        cam: 'front',
        n: 10,
        dt: 0.3,
        setup: () => {
          stand();
          g().you.a.nextHabit = 1.3;
        },
      },
    ],
    { w: 200, h: 270 },
  );
  if (!only || only.includes('numbers')) {
    const o = measure();
    await fetch('/shot/' + 'numbers', { method: 'POST', body: JSON.stringify(o, null, 1) });
    out.push(o);
  }
  quiet();
  return out;
};
/** what stills can't show. roughness is how hard points change speed from frame to frame; cloth rougher than the body under it is shaking */
const measure = () => {
  const g = G(),
    res = {};
  const go = (name, secs, setup, each) => {
    setup();
    const A = g.you.a,
      q = {};
    for (const k of ['tee', 'pants']) q[k] = { s: 0, b: 0, n: 0, st: [] };
    let rev = 0,
      hv = null,
      hp = null;
    run(secs, (i) => {
      each?.(i);
      for (const k of ['tee', 'pants']) {
        const c = A.outfit[k],
          o = q[k],
          N = c.n * 3;
        if (o.x1)
          for (let j = 0; j < N; j += 3) {
            let a = 0,
              b = 0;
            for (let d = 0; d < 3; d++) {
              a += (c.x[j + d] - 2 * o.x[j + d] + o.x1[j + d]) ** 2;
              b += (c.t[j + d] - 2 * o.t[j + d] + o.t1[j + d]) ** 2;
            }
            o.s += Math.sqrt(a);
            o.b += Math.sqrt(b);
            o.n++;
          }
        o.x1 = o.x;
        o.x = c.x.slice();
        o.t1 = o.t;
        o.t = c.t.slice();
        if (i % 4 === 0)
          for (let e = 0; e < c.cn; e++)
            if (c.ck[e] > 0.9 && c.cl[e] > 0.02) {
              const a = c.ca[e] * 3,
                b = c.cb[e] * 3;
              o.st.push(Math.hypot(c.x[a] - c.x[b], c.x[a + 1] - c.x[b + 1], c.x[a + 2] - c.x[b + 2]) / c.cl[e]);
            }
      }
      const h = A.hand.clone().sub(A.pos);
      if (hp) {
        const v = h.clone().sub(hp);
        if (hv && v.length() > 0.004 && hv.length() > 0.004 && v.dot(hv) < 0) rev++;
        hv = v;
      }
      hp = h;
    });
    g.keys = {};
    const r = (res[name] = { hand_reversals_per_s: +(rev / secs).toFixed(1) });
    for (const k in q) {
      const o = q[k];
      o.st.sort((a, b) => a - b);
      r[k] = {
        cloth_roughness_mm: +((o.s / o.n) * 1000).toFixed(1),
        body_roughness_mm: +((o.b / o.n) * 1000).toFixed(1),
        stretch_99th: +o.st[(o.st.length * 0.99) | 0].toFixed(2) + 'x',
      };
    }
  };
  go('standing', 2, stand);
  go('running', 1, move({ KeyW: 1 }, 0.4), hold({ KeyW: 1 }));
  go('zigzag', 1.4, move({ KeyD: 1 }, 0.3), (i) => {
    g.keys = ((i / 18) | 0) % 2 ? { KeyA: 1 } : { KeyD: 1 };
  });
  go('holding a wind-up', 1, winding());
  go('throwing', 1, winding(), (i) => {
    if (i === 2) g.unpress({ code: 'Act' });
  });
  go('spinning', 0.8, () => {
    stand();
    g.you.a.spinT = 0.5;
  });
  quiet();
  return res;
};
/** one big picture of one person, for looking into a fault: peek('x', [['you','back',.8,1.3], ...]) */
window.peek = async (name, list, fov = 34) => {
  const c = document.createElement('canvas');
  c.width = 900 * list.length;
  c.height = 900;
  const x = c.getContext('2d');
  list.forEach(([id, cam, d, y], i) => cell(x, i * 900, 0, 900, 900, G()[id], cam, d, fov, y));
  await fetch('/shot/peek_' + name, {
    method: 'POST',
    body: await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92)),
  });
};
Object.assign(window, { stand, move, winding, quietly: quiet });
/** how far a shoe slides, in cm, while it is flat on the ground and should be still */
window.skate = (name, setup, secs, each) => {
  setup();
  const A = G().you.a,
    last = {},
    sum = { L: 0, R: 0 };
  let worst = 0;
  run(secs, (i) => {
    each?.(i);
    for (const n of 'LR') {
      const f = A.foot[n],
        q = last[n];
      if (q && f.p.y < A.pos.y + 0.012 && q.y < A.pos.y + 0.012 && f.sw >= 1) {
        const d = Math.hypot(f.p.x - q.x, f.p.z - q.z) * 100;
        sum[n] += d;
        worst = Math.max(worst, d);
      }
      last[n] = f.p.clone();
    }
  });
  G().keys = {};
  return { name, cm: +(sum.L + sum.R).toFixed(1), worst_frame_cm: +worst.toFixed(1) };
};
/** feet and hems up close: running from the side and behind, then Juno walking towards us */
window.feet = async () => {
  const g = G(),
    R = [],
    c = document.createElement('canvas'),
    w = 330,
    h = 330;
  c.width = w * 7;
  c.height = h * 4;
  const x = c.getContext('2d');
  [
    ['you', 'side', 0],
    ['you', 'back', 1],
    ['juno', 'front', 2],
    ['teo', 'side', 3],
  ].forEach(([id, cam, r]) => {
    if (id === 'you') move({ KeyW: 1 }, 0.45)();
    else walk(id, 0.7)();
    for (let i = 0; i < 7; i++) {
      for (let k = 0; k < (id === 'you' ? 3 : 6); k++) {
        if (id === 'you') g.keys = { KeyW: 1 };
        g.frame(1 / 60);
      }
      cell(x, i * w, r * h, w, h, g[id], cam, 1.55, 40, 0.34);
    }
    g.keys = {};
  });
  quiet();
  await fetch('/shot/peek_feet', { method: 'POST', body: await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92)) });
};
