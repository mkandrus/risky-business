// Starts everything: loads the place, connects keys and mouse, handles travel, and calls the frame loop.
import { Renderer, loadPlace, loadTextures, texturesReady } from './render.js';
import { Game } from './game.js';
import { UI } from './ui.js';
import { Actor } from './people.js';
import { Clips } from './moves.js';
import * as Snd from './audio.js';
import { PLACES } from './places.js';
import { Locals } from './locals.js';
import { connect, recall, looking, status, held, canConnect, poll } from './pads.js';
const ui = new UI(),
  R = new Renderer(document.getElementById('c'));
R.u.uExpo.value = 1.75;
let save = { v: 1, coins: 1, balls: [], cur: null, dares: {}, stats: { landed: 0, bails: 0, wins: 0 }, tut: 0 };
try {
  const s = JSON.parse(localStorage.getItem('risky-business'));
  if (s?.v === 1) {
    save = { ...save, ...s };
    save.balls = (Array.isArray(save.balls) ? save.balls : [])
      .filter((b) => b && b.name && b.kind && b.col)
      .map((b) => ({ bond: 0, landed: 0, dropped: 0, best: 0, scuffs: [], state: 'pocket', ...b }));
  }
} catch {}
const json = async (u) => {
  const r = await fetch(u);
  if (!r.ok) throw new Error('could not load ' + u);
  return r.json();
};
try {
  document.fonts?.load('40px "Dela Gothic One"', 'Rボ').catch(() => {});
  for (const w of [800, 900]) document.fonts?.load(`${w} 40px Kanit`, 'เด้งก๋วย24').catch(() => {});
  const names = ['you', 'juno', 'teo', 'guard'];
  let g,
    props,
    crewD,
    wearD,
    trip = 0;
  /** Load a place and start a fresh Game in it. The save carries over. */
  async function enter(id) {
    let done = 0;
    const step = (t) => (p) => {
      ui.progress(++done / 10, t);
      return p;
    };
    const L = document.querySelector('#load');
    L.classList.remove('gone');
    ui.progress(0.03, PLACES[id].trip);
    ui.tape(false);
    for (const c of [...R.scene.children])
      if (![R.sun, R.sun.target, R.cubeCam].includes(c)) {
        R.scene.remove(c);
        c.traverse((o) => {
          o.geometry?.dispose?.();
          o.skeleton?.dispose?.();
          for (const m of [].concat(o.material || [])) {
            for (const v of Object.values(m)) if (v?.isTexture && v !== R.env?.texture) v.dispose();
            m.dispose?.();
          }
        });
      }
    const [wear, moves, place, pr, ...crew] = await Promise.all([
      wearD || json('data/garments.json'),
      Actor.clips || json('data/moves.json').catch(() => null),
      loadPlace(R, id, PLACES[id].looks?.some((q) => q[0] === save.looks?.[id]) ? save.looks[id] : '').then(
        step(
          { chapel: 'Dusting the ceiling', bangkok: 'Turning on the neon', perugia: 'Laying the cobblestones' }[id] ||
            'Painting the houses',
        ),
      ),
      props || json('data/props.json').then(step('Filling the ball machine')),
      ...names.map((n) => crewD?.[n] || json(`data/crew_${n}.json`).then(step('Lacing up'))),
    ]);
    props = Array.isArray(pr) ? Object.fromEntries(pr.map((p) => [p.name, p])) : pr;
    crewD = Object.fromEntries(
      crew.map((c) => {
        const d = Array.isArray(c) ? c[0] : c;
        d.wear = wear[d.name];
        return [d.name, d];
      }),
    );
    wearD = wear;
    if (moves && !Actor.clips) Actor.clips = new Clips(moves);
    await Locals.load(id);
    await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 2500))]);
    await texturesReady();
    R.cubeInit = false;
    R.u.uTape.value = R.u.uSlow.value = 0;
    R.u.uExpo.value = PLACES[id].expo;
    if (id !== 'chapel') {
      save.at = id;
    }
    Snd.scene(PLACES[id].night);
    const old = g;
    g = window.game = new Game(R, place, crewD, props, ui, save);
    if (old) g.onclose = old.onclose;
    g.travel = async (to) => {
      if (trip) return;
      trip = 1;
      try {
        await enter(to);
        g.mode = 'play';
        g.juno.home = { x: g.cf.homes[0][0], z: g.cf.homes[0][1] };
        g.teo.home = { x: g.cf.homes[1][0], z: g.cf.homes[1][1] };
        g.you.a.look = null;
        g.yaw = g.cf.look ?? Math.PI;
        if (to !== 'chapel') {
          const q = g.you.a.pos;
          g.teo.a.pos.set(q.x - 1.4, 0, q.z - 0.15);
          g.teo.a.yaw = g.teo.a.face = 0.3;
        }
        g.persist();
        if (to !== 'chapel')
          setTimeout(
            () =>
              ui.say(
                to === 'bangkok' ? 'Teo' : 'Juno',
                to === 'bangkok'
                  ? 'Kevin says it smells incredible here. Mind the canal.'
                  : to === 'perugia'
                    ? 'Via Scura. Mind the stair behind you. And the cat.'
                    : 'Back on the hill. Mind the steps.',
                5,
              ),
            900,
          );
        ui.hud(true);
      } catch (e) {
        console.error(e);
        ui.progress(0.99, 'Something went wrong: ' + e.message);
      }
      trip = 0;
    };
    await texturesReady();
    if (PLACES[id].night) {
      g.world.update(0);
      R.captureEnv(
        [-0.8, 2.0, 0.4],
        g.kids.flatMap((k) => [k.a.root, k.ball]),
      );
      for (const k of g.kids)
        k.a.root.traverse((o) => {
          const m = o.material;
          if (m) {
            m.envMap = R.env.texture;
            m.envMapIntensity = 2.1;
            m.needsUpdate = true;
          }
        });
    }
    // (the block above puts neon light on faces, so people read at night)
    ui.progress(0.94, 'Turning on the boombox');
    R.r.setRenderTarget(R.rt);
    await Promise.race([R.r.compileAsync(R.scene, R.cam).catch(() => {}), new Promise((r) => setTimeout(r, 8000))]);
    R.r.setRenderTarget(null);
    for (let i = 0; i < 8; i++) {
      await new Promise((r) => setTimeout(r, 20));
      g.frame(0.016);
      R.render(0.016, g.focusBall);
    }
    R.fps = 60;
    ui.progress(1);
  }
  ui.progress(0.02, 'Mixing concrete');
  await loadTextures();
  await enter(['bangkok', 'perugia'].includes(save.at) ? save.at : 'valparaiso');
  const cv = document.getElementById('c');
  let locked = false,
    lx = null,
    ly = null;
  const lock = () => {
    /* a controller doesn't need the cursor, and a refused capture would open the bag */
    if (locked || ui.pad || ui.open || g.mode !== 'play') return;
    try {
      const p = cv.requestPointerLock?.();
      p?.catch?.(() => {});
    } catch {}
  };
  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === cv;
    if (locked && ui.open) return document.exitPointerLock();
    /* a menu opened while the cursor was being captured */ if (
      !locked &&
      g.mode === 'play' &&
      !ui.open &&
      !g.quietUnlock
    ) {
      /* Esc: show the bag */ g.journal();
    }
  });
  const onclose = () => {
    if (g.mode === 'play') lock();
  };
  g.onclose = onclose;
  addEventListener('mousemove', (e) => {
    if (ui.open || g.mode === 'title') {
      lx = null;
      return;
    }
    if (locked) g.turnCam(e.movementX, e.movementY);
    else {
      if (lx !== null) g.turnCam((e.clientX - lx) * 1.6, (e.clientY - ly) * 1.6);
      lx = e.clientX;
      ly = e.clientY;
    }
  });
  cv.addEventListener('mousedown', (e) => {
    if (g.mode === 'title' || ui.open) return;
    Snd.start();
    if (!locked) lock();
    g.keys.mouse = 1;
    g.press({ code: e.button === 2 ? 'Mouse2' : 'Act' });
  });
  addEventListener('mouseup', (e) => {
    g.keys.mouse = 0;
    if (e.button !== 2) g.unpress({ code: 'Act' });
  });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  // Keys that are really down. When frames drop, a late "still held" repeat can arrive after the key was let go;
  // believing it left the player running with nothing pressed.
  const down = new Set();
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (e.repeat && !down.has(e.code)) return e.preventDefault();
    down.add(e.code);
    if (ui.open) {
      if (e.code === 'Escape' && !e.repeat && g.mode === 'studio') {
        e.preventDefault();
        g.closeStudio(false);
        return;
      }
      if (
        (e.code === 'KeyJ' || e.code === 'Tab' || e.code === 'Escape') &&
        !e.repeat &&
        document.querySelector('.dares, .shelf')
      ) {
        e.preventDefault();
        g.closeSheet();
        if (e.code !== 'Escape') lock();
      }
      return;
    }
    if (g.mode === 'title') return;
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace'].includes(e.code))
      e.preventDefault();
    if (e.metaKey || e.ctrlKey) return;
    const opp = { KeyW: 'KeyS', KeyS: 'KeyW', KeyA: 'KeyD', KeyD: 'KeyA' }[e.code];
    if (opp && !e.repeat) g.keys[opp] = 0;
    g.keys[e.code] = 1;
    if (e.repeat) return;
    Snd.start();
    if (e.code === 'Space') {
      g.keys.mouse = 1;
      g.press({ code: 'Act' });
    } else g.press(e);
    if (e.code !== 'Escape') lock();
  });
  /* any click or key in play captures the cursor; menus let it go */ addEventListener('click', () => setTimeout(lock));
  addEventListener('keyup', (e) => {
    down.delete(e.code);
    if (e.key === 'Meta' || e.key === 'Control' || e.key === 'Alt') {
      g.keys = {};
      down.clear();
    }
    g.keys[e.code] = 0;
    if (e.code === 'Space') {
      g.keys.mouse = 0;
      g.unpress({ code: 'Act' });
    }
  });
  const drop = () => {
    g.keys = {};
    down.clear();
    g.cancel();
  };
  addEventListener('blur', drop);
  document.addEventListener('visibilitychange', drop);
  // leaving the page: write the save now if one is waiting
  for (const e of ['pagehide', 'blur']) addEventListener(e, () => g.flush());
  document.addEventListener('visibilitychange', () => g.flush());
  document.addEventListener('pointerlockchange', () => {
    for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) g.keys[c] = 0;
  });
  // B or + on a controller: leave a sheet, if it has a way out
  const back = () => ui.el.querySelector('[data-a="close"]')?.click();
  // Connecting asks for one controller at a time, and only from a click
  const say = (t) => document.querySelectorAll('.padsay').forEach((q) => (q.textContent = t));
  const link = async () => {
    const b = [...document.querySelectorAll('[data-pad]')];
    b.forEach((q) => (q.disabled = true));
    say('Hold the small sync button until the lights run, then pick it from the list.');
    try {
      const kind = await connect();
      ui.usePad(true);
      const other = { 'Joy-Con (L)': 'Joy-Con (R)', 'Joy-Con (R)': 'Joy-Con (L)' }[kind];
      say(
        `${kind} connected.${other && !held.some((q) => q.kind === other) ? ` Now add the ${other} the same way.` : ''}`,
      );
    } catch (e) {
      console.warn('controller:', e);
      const off = /adapter|globally/i.test(e.message);
      say(
        /gesture/i.test(e.message)
          ? 'The browser wants a real click for this one. Use the mouse or trackpad.'
          : e.name === 'NotFoundError' && !off
            ? 'Nothing picked. Hold the sync button until the lights run, and try again.'
            : off || e.name === 'SecurityError' || e.name === 'NotAllowedError'
              ? 'Bluetooth is off or blocked. Turn it on, and allow it for this browser in System Settings, under Privacy & Security.'
              : 'That did not connect. Turn the Switch 2 off or move it away, hold the sync button, and try again.',
      );
    }
    b.forEach((q) => (q.disabled = false));
  };
  addEventListener('click', (e) => {
    if (e.target.closest?.('[data-pad]')) link();
  });
  for (const n of ['keydown', 'mousedown']) addEventListener(n, () => ui.usePad(false), true);
  const arrows = (dt) => {
    const K = g.keys,
      x = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0),
      y = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0);
    g.arT = x || y ? Math.min(1, (g.arT || 0.25) + dt * 1.6) : 0;
    if (x || y) g.turnCam(x * 760 * g.arT * dt, y * 520 * g.arT * dt);
  };
  const go = () => {
    Snd.start();
    ui.sheet('');
    g.mode = 'play';
    g.juno.home = { x: g.cf.homes[0][0], z: g.cf.homes[0][1] };
    g.teo.home = { x: g.cf.homes[1][0], z: g.cf.homes[1][1] };
    g.you.a.look = null;
    ui.hud(true);
    lock();
    /* browsers only allow sound after a click or a key, and a controller that came back by itself is neither */
    setTimeout(() => Snd.waiting() && ui.say('Juno', 'Click once, or press a key, to turn the sound on.', 6), 600);
    if (!save.balls.some((b) => b.state === 'pocket')) {
      if (save.coins < 1) g.coins(1);
      setTimeout(() => ui.say('Juno', "You can't play without a ball. Here, take my last coin.", 6), 700);
      {
        const D = g.world.disp.position,
          q = g.you.a.pos;
        g.yaw = Math.atan2(D.x - q.x, D.z - q.z) + 0.32;
        g.pitch = 0;
      }
    } else {
      ui.say('Teo', `Look who's back. And you brought ${g.you.data.name}.`, 4);
      if (!save.tut) {
        g.tut = save.stats.landed ? 2 : 1;
      }
    }
  };
  const touch = matchMedia('(pointer:coarse)').matches;
  const showTitle = () => {
    const e = ui.sheet(
      `<div><h1>Risky<br>Business</h1><p>Find a bouncy ball. Give it a name. Then say something ridiculous out loud, like "off the mural, off the lamp post, and I catch it behind my back", and actually do it.</p>${touch ? '<p>This one needs a keyboard, or a game controller.</p>' : ''}<div class="row"><button class="hot" id="go">${save.balls.length ? 'Back to the street' : 'Hit the street'}</button><button id="style">Character</button>${canConnect() ? '<button data-pad>Connect a Switch 2 controller</button>' : ''}</div><p class="padsay" role="status"></p><p>Best with sound on.</p></div>`,
    );
    e.querySelector('#go').onclick = go;
    e.querySelector('#style').onclick = () => {
      Snd.start();
      g.openStudio('title');
    };
  };
  g.showTitle = showTitle;
  showTitle();
  recall({
    lost: (k) => {
      say(status());
      ui.say('Teo', `Your ${k} dropped out. Hold its sync button.`, 5);
    },
    back: (k) => {
      ui.usePad(true);
      say(status());
      if (g.mode === 'play') ui.say('Teo', `Your ${k} is back.`, 2.5);
    },
  }).then(() => looking.size && say(status()));
  let last = performance.now();
  const loop = (t) => {
    requestAnimationFrame(loop);
    const dt = Math.min(Math.max((t - last) / 1000, 0), 0.05);
    last = t;
    if (trip) return;
    if (g.mode === 'play') {
      arrows(dt);
    }
    poll(g, ui, dt, back);
    g.frame(dt);
    R.render(dt, g.focusBall);
    g.tapePicture();
  };
  requestAnimationFrame(loop);
} catch (err) {
  console.error(err);
  ui.progress(0.99, 'Something went wrong: ' + err.message);
}
