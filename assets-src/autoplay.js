// Playtest autopilot, loaded by hand in the console: await import('/autoplay.js') while developing.
const shots = await import('/js/shots.js');
const g = new Proxy(
  {},
  {
    get: (_, k) => {
      const v = window.game[k];
      return typeof v === 'function' ? v.bind(window.game) : v;
    },
    set: (_, k, v) => ((window.game[k] = v), true),
  },
);
g.noReplay = 1;
window.run = (s, f) => {
  const n = Math.round(s * 60);
  for (let i = 0; i < n; i++) {
    g.frame(1 / 60);
    if (f && f(i) === false) break;
  }
  g.R.render(1 / 60, g.focusBall);
};
window.find = (call) => {
  const k = g.me,
    h = g.handFrom(k, call?.back),
    gen = shots.solve(g.phys, g.place, g.movers, k.a.pos, h, k.spec(), { call, tries: 3000, enough: 30 });
  let r;
  do r = gen.next();
  while (!r.done);
  return r.value.map((q) => ({ q, s: shots.sturdiness(g.phys, q, k.a.pos, 8, 0.02) })).sort((a, b) => b.s - a.s)[0]?.q;
};
window.fly = (T = 6, stop) => {
  const k = g.me;
  let n = 0;
  run(T, (i) => {
    if (k.st !== 'fly') return ++n < 15;
    const m = shots.meet(g.phys, k.sim, k.a.pos, { judge: k.judge, speed: 4.6, react: 0.02, T: 3 });
    g.keys = {};
    if (m) {
      const dx = m.x - k.a.pos.x,
        dz = m.z - k.a.pos.z;
      if (Math.hypot(dx, dz) > 0.2) {
        g.yaw = Math.atan2(dx, dz);
        g.keys.KeyW = 1;
      }
    }
    const r = g.reachOf(k),
      d = Math.hypot(k.sim.x - r.x, k.sim.y - r.y, k.sim.z - r.z);
    if (k.judge.call.spin && k.tt > 0.15 && !k.did.spin) g.press({ code: 'KeyQ' });
    if (k.judge.ready && !k.judge.call.into && d < 0.85) g.press({ code: 'Act' });
    if (stop && stop(k, d)) return false;
  });
  g.keys = {};
};
window.toss1 = (call, bad) => {
  const k = g.me;
  if (k.st !== 'hand') {
    k.st = 'hand';
    k.sim = null;
    k.a.hold = 1;
  }
  const c = call && { hits: [], back: false, spin: false, jump: false, into: null, free: false, ...call };
  k.call = g.call = c;
  if (g.match && g.match.phase === 'set') g.match.call = c;
  const q = find(c);
  if (!q) return 'none';
  k.sim = { ...q.b, skip: 'you', t: g.phys.now };
  if (bad) k.sim.vx += 5;
  k.a.yaw = Math.atan2(k.sim.vx, k.sim.vz);
  g.release(k, !!c?.back);
  return q.r;
};
window.playMatch = (turns = 9, badAt = [3]) => {
  const log = [],
    S = (c) =>
      c ? c.hits.join('>') + (c.into ? '>[' + c.into + ']' : '') + (c.back ? ' B' : '') + (c.spin ? ' S' : '') : null;
  for (let t = 0; t < turns && g.match; t++) {
    const m = g.match,
      who = m.pl.name,
      ph = m.phase;
    if (m.pl.human) {
      if (ph === 'copy') {
        g.you.a.pos.set(m.spot.x, 0, m.spot.z);
        run(0.1);
      }
      const c = ph === 'set' ? [{ hits: ['mural'] }, { hits: ['ledge', 'mural'] }, { hits: ['blue'] }][t % 3] : m.call,
        r = toss1(c, badAt.includes(t));
      fly(8);
      log.push([who, ph, S(m.call), 'risk ' + r, document.querySelector('#stamp').innerText.replace('\n', ' / ')]);
      if (g.me.st === 'fly') run(9, () => g.me.st === 'fly');
    } else {
      let cap = null;
      run(22, () => {
        if (m.cur.st === 'fly' && !cap) cap = S(m.call);
        return !(m.wait > 0);
      });
      log.push([who, ph, cap, m.cur.st, document.querySelector('#stamp').innerText.replace('\n', ' / ')]);
    }
    run(5, () => g.match && g.match.wait > 0);
  }
  return { log, letters: g.match?.players.map((p) => p.name + ' ' + p.letters) };
};
// Contact sheet of an actor over time. frames: [{t, cam:'front|side|back|face'}]; step(dt) advances the game.
window.film = (o) => {
  const G0 = window.game,
    R = G0.R,
    n = o.n ?? 12,
    cols = o.cols ?? 6,
    w = o.w ?? 213,
    h = o.h ?? 300,
    k = o.kid || G0.you;
  let c = document.querySelector('#film');
  if (!c) {
    c = document.createElement('canvas');
    c.id = 'film';
    c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;background:#222';
    document.body.append(c);
  }
  c.width = w * cols;
  c.height = h * Math.ceil(n / cols);
  const x = c.getContext('2d');
  const dt = o.dt ?? 0.066;
  const V = k.a.pos.constructor;
  const save = [R.cam.position.clone(), R.cam.quaternion.clone(), R.lens.fov, R.lens.fish];
  for (let i = 0; i < n; i++) {
    const st = Math.max(1, Math.round(dt * 60));
    for (let j = 0; j < st; j++) {
      o.each?.(i, j);
      G0.frame(1 / 60);
    }
    const a = k.a,
      y = (o.world ?? false) ? 0 : a.face,
      ang = { front: 0.5, side: Math.PI / 2, back: Math.PI - 0.5, face: 0.25 }[o.cam || 'side'] + y,
      d = o.cam === 'face' ? 0.75 : (o.dist ?? 3.1);
    R.cam.position.set(
      a.pos.x + Math.sin(ang) * d,
      a.pos.y + (o.cam === 'face' ? 1.62 : 1.15),
      a.pos.z + Math.cos(ang) * d,
    );
    R.cam.lookAt(new V(a.pos.x, a.pos.y + (o.cam === 'face' ? 1.6 : 0.95), a.pos.z));
    R.setLens(o.cam === 'face' ? 34 : 44, 0);
    for (const q of G0.kids) q.ball.visible && q.ball.frame(0, R.cam, R.H);
    R.render(0, G0.focusBall);
    const s = R.r.domElement,
      ar = w / h,
      sw = s.height * ar;
    x.drawImage(s, (s.width - sw) / 2, 0, sw, s.height, (i % cols) * w, Math.floor(i / cols) * h, w - 2, h - 2);
  }
  R.cam.position.copy(save[0]);
  R.cam.quaternion.copy(save[1]);
  R.setLens(save[2], save[3]);
  return 'ok';
};
window.unfilm = () => document.querySelector('#film')?.remove();
window.demoBall = async (o = {}) => {
  const { rollBall } = await import('/js/ball.js');
  const b = { ...rollBall(9, 'Valparaíso, Chile'), id: 'x' + Math.random(), name: 'Pickle', bond: 32, ...o };
  g.save.balls.push(b);
  g.you.equip(b);
  b.thumb = window.game.thumb(b);
  return b;
};
// Plays with the actual buttons, the way a person would. skill: 0..1 (timing wobble)
window.human = (o = {}) => {
  const G = window.game,
    k = G.you,
    log = {};
  const was = G.save.auto;
  if (!o.manual) G.save.auto = { run: true, cam: true };
  const T = o.T ?? 9;
  let phase = 0,
    want = null,
    t = 0,
    hold = 0;
  const jit = () => (Math.random() - 0.5) * (o.wobble ?? 0.03);
  if (o.look) {
    const [x, y, z] = o.look,
      p = k.a.pos;
    G.yaw = Math.atan2(x - p.x, z - p.z);
    G.pitch = Math.atan2(y - p.y - 1.5, Math.hypot(x - p.x, z - p.z));
    run(0.5);
  }
  log.line = !!G.hadLine;
  G.press({ code: 'Act' });
  run(T, (i) => {
    t += 1 / 60;
    if (phase === 0) {
      hold++;
      const r = G.runOf(G.pw),
        z = G.zone ? [...G.zone] : [];
      if (!log.green) log.green = z.filter((q) => q).length;
      if (hold > 12 && r && Math.abs(G.pw - r.m + (want ??= jit())) < 0.02) {
        G.unpress({ code: 'Act' });
        log.rel = k.rel;
        log.pw = +G.pw.toFixed(2);
        phase = 1;
        o.onThrow?.();
      }
      if (hold > 260) {
        G.unpress({ code: 'Act' });
        phase = 1;
        log.rel = 'none';
      }
    } else if (phase === 1) {
      if (k.st === 'fly') phase = 2;
    } else if (phase === 2) {
      if (k.st !== 'fly') {
        phase = 3;
        log.st = k.st;
        log.stamp = document.querySelector('#stamp').innerText.replace(/\n/g, ' / ');
        return false;
      }
      const r = G.reachOf(k),
        d = Math.hypot(k.sim.x - r.x, k.sim.y - r.y, k.sim.z - r.z);
      if (k.judge.call.spin && !k.did.spin && k.tt > 0.1) G.press({ code: 'KeyQ' });
      if (k.judge.call.jump && k.judge.ready && d < 1.9) G.press({ code: 'ShiftLeft' });
      if (k.judge.ready && d < (o.at ?? 0.8)) {
        log.d = +d.toFixed(2);
        if (o.stopAt === 'catch') return false;
        G.press({ code: 'Act' });
        G.unpress({ code: 'Act' });
      }
    }
    if (o.until?.(k, phase)) return false;
  });
  log.ev = k.judge?.events.map((e) => e.s).join('>');
  G.save.auto = was;
  return log;
};
// A whole dare run, by the buttons. Aims with the solver (as an attentive person would) but presses like a human.
window.dareRun = (o = {}) => {
  const G = window.game,
    k = G.you,
    out = [];
  G.startRun();
  let t0 = G.t,
    guard = 0;
  while (G.run && guard++ < (o.max ?? 14)) {
    run(6, () => !(G.call && k.st === 'hand' && !G.dare));
    if (!G.run || !G.call) break;
    if (G.spot) {
      k.a.pos.set(G.spot.x, G.spot.y, G.spot.z);
      run(0.15);
    }
    const q = find(k.call);
    if (!q) {
      out.push('unsolved ' + G.call.hits);
      break;
    }
    const b = q.b,
      v = Math.hypot(b.vx, b.vy, b.vz);
    const c = G.R.cam;
    G.yaw = Math.atan2(b.vx, b.vz);
    const s = { ...b };
    let hit = null;
    shots.simulate(G.phys, s, 3, (e) => {
      hit = [e.x, e.y, e.z];
      return false;
    });
    const a = G.t;
    for (let n = 0; n < 3; n++) {
      const o = c.position,
        d = hit.map((x, i) => x - [o.x, o.y, o.z][i]);
      G.yaw = Math.atan2(d[0], d[2]);
      G.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
      run(0.25);
    }
    const r = human({ wobble: o.wobble ?? 0.05, at: 0.5 + Math.random() * 0.5 });
    out.push(
      [
        G.run?.n,
        k.judge?.call.hits.join('>') +
          (k.judge?.call.back ? ' BACK' : '') +
          (k.judge?.call.spin ? ' SPIN' : '') +
          (k.judge?.call.jump ? ' JUMP' : ''),
        'green ' + (r.green ?? 0),
        r.rel,
        r.st,
        r.stamp,
        +(G.t - a).toFixed(1) + 's',
      ].join(' | '),
    );
    if (k.judge?.call.spin) {
    }
    run(0.6);
  }
  return {
    out,
    score: G.run?.score ?? 'over: ' + document.querySelector('#stamp').innerText.replace(/\n/g, ' / '),
    secs: +(G.t - t0).toFixed(0),
  };
};
// Finds joints that snap: the biggest turn any arm bone makes in one frame, relative to its parent, with what was going on.
window.jerk = (secs, each) => {
  const G0 = window.game,
    names = ['armR', 'foreR', 'handR', 'armL', 'foreL', 'handL', 'legL', 'legR', 'shinL', 'shinR', 'head'],
    prev = {},
    ev = [];
  run(secs, (i) => {
    each?.(i);
    for (const k of G0.kids) {
      const a = k.a;
      for (const n of names) {
        const q = a.B[n].quaternion,
          id = k.id + n,
          p = prev[id];
        if (p) {
          const d = 2 * Math.acos(Math.min(1, Math.abs(p[0] * q.x + p[1] * q.y + p[2] * q.z + p[3] * q.w))) * 57.3;
          if (d > 38)
            ev.push([
              Math.round(d),
              k.id,
              n,
              a.em ||
                (a.swing < 0.3
                  ? 'throwing'
                  : a.wind > 0.1
                    ? 'windup'
                    : a.grab < 0.5
                      ? 'catch'
                      : a.reach
                        ? 'reach'
                        : a.speed > 0.5
                          ? 'run'
                          : 'idle'),
              i,
            ]);
        }
        prev[id] = [q.x, q.y, q.z, q.w];
      }
    }
  });
  const by = {};
  for (const e of ev) {
    const key = e[2] + ' while ' + e[3];
    (by[key] ||= { n: 0, max: 0 }).n++;
    by[key].max = Math.max(by[key].max, e[0]);
  }
  return {
    snaps: ev.length,
    per_min: Math.round((ev.length / secs) * 60),
    worst: Object.entries(by)
      .sort((a, b) => b[1].n - a[1].n)
      .slice(0, 14)
      .map(([k, v]) => `${k}: ${v.n}x, up to ${v.max} deg/frame`),
  };
};
window.workout = () => {
  const k = window.game.you,
    G = window.game;
  let t = 0,
    st = 0;
  return (i) => {
    t++;
    if (k.st === 'hand' && !k.pend && G.charge < 0 && t > 50) {
      k.call = G.call = {
        hits: [['mural'], ['blue'], ['yellow'], ['shutter'], ['hotel']][Math.floor(Math.random() * 3)],
        back: Math.random() < 0.25,
        spin: false,
        jump: false,
        into: null,
        free: false,
      };
      G.yaw = Math.PI + (Math.random() - 0.5) * 0.9;
      G.pitch = 0.05;
      G.press({ code: 'Act' });
      st = 0;
    }
    if (G.charge >= 0 && ++st > 26) {
      G.unpress({ code: 'Act' });
      t = 0;
    }
    if (k.st === 'fly' && k.sim) {
      const r = G.reachOf(k),
        d = Math.hypot(k.sim.x - r.x, k.sim.y - r.y, k.sim.z - r.z);
      if (d < 0.8 && Math.random() < 0.3) G.press({ code: 'Act' });
    }
    if (i % 700 === 300) k.a.emote(['big', 'bail', 'clap', 'pump'][((i / 700) | 0) % 4], 1.4);
  };
};
// Waits for the loading screen to leave by itself, like a player has to. Never hide #load by hand: that once hid a real hang.
window.loaded = async (ms = 45000) => {
  const t = performance.now(),
    L = document.querySelector('#load');
  while (!L.classList.contains('gone')) {
    if (performance.now() - t > ms)
      throw new Error('loading is stuck at: ' + document.querySelector('#lt').textContent);
    await new Promise((r) => setTimeout(r, 100));
  }
  return ((performance.now() - t) / 1000).toFixed(1) + 's';
};
