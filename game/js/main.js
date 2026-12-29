// Starts everything: loads the place, connects keys and mouse, handles travel, and calls the frame loop.
import { meant } from './remap.js';
import { Renderer, loadPlace, loadTextures, texturesReady } from './render.js';
import { loadMap } from './map/build.js';
import { loadBuilt } from './transit/stage.js';
import { unveil } from './veil.js';
import { Game } from './game.js';
import { Locals } from './locals.js';
import { UI } from './ui.js';
import * as Snd from './audio.js';
import { showLevel } from './ui/mixer.js';
import { PLACES, townOf, seasonOf, homeOf } from './places.js';
import { throughHall } from './transit/terminal.js';
import { openSaves, lesson } from './saves.js';
import { freeSave, bringBack } from './freeplay.js';
import { isOpen, opened } from './fares.js';
import { openMenu, savesPage } from './ui/menu.js';
import { door, textSize } from './ui/bag.js';
import { openSelect, ownPerson } from './ui/stage.js';
import { handOver } from './characters.js';
door({ where: 'bag', label: 'Character', go: (g) => openSelect(g) });
door({ where: 'bag', label: 'Friends', go: () => F.party?.page(), when: () => !!F.party });
import { hints } from './ui/hints.js';
import { connect, recall, looking, status, held, poll } from './pads.js';
import { spaceJumps } from './controls.js';
import { KeyGuard } from './keyguard.js';
import { touchControls } from './touch.js';
import { firstTap } from './nobars.js';
import { D } from './detail.js';
import { F } from './net/friends.js';
import { trace, reports } from './trace.js';
import { startIn, arrived } from './restart.js';
const ui = new UI(),
  R = new Renderer(document.getElementById('c'));
R.u.uExpo.value = 1.75;
const saves = openSaves();
let save = saves.save;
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
  /** the town we leave: its walls and shapes go before the next one is built. A phone has no room for two */
  const forget = (g) => {
    if (!g) return;
    g.advMarkers?.destroy?.();
    g.advModeCleanup?.();
    const { phys, place } = g;
    phys.grid.clear();
    phys.fine.clear();
    phys.cols = [];
    phys.movers = [];
    place.col = [];
    place.more = [];
    if (place.map?.outs) place.map.outs.length = 0;
  };
  /** Load a place and start a fresh Game in it. The save carries over. */
  async function enter(id) {
    let done = 0;
    const step = (t) => (p) => {
      ui.progress(++done / 10, t);
      trace('loaded ' + t);
      return p;
    };
    const L = document.querySelector('#load');
    L.classList.remove('gone');
    ui.progress(0.03, PLACES[id].trip);
    trace('to ' + id);
    ui.tape(false);
    unveil();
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
    forget(g);
    const [wear, place, pr, ...crew] = await Promise.all([
      wearD || json('data/garments.json'),
      (PLACES[id].bring
        ? PLACES[id].bring
        : PLACES[id].drawn
          ? (R, id, _, on) => loadBuilt(R, id, on)
          : PLACES[id].map && save.looks?.[id] !== 'first'
            ? loadMap
            : loadPlace)(
        R,
        id,
        PLACES[id].looks?.some((q) => q[0] === save.looks?.[id]) ? save.looks[id].replace('first', '') : '',
      ).then(step({ chapel: 'Rome', bangkok: 'Bangkok', perugia: 'Perugia' }[id] || 'Valparaíso')),
      props || json('data/props.json').then(step('Balls')),
      ...names.map((n) => crewD?.[n] || json(`data/crew_${n}.json`).then(step('Shoes'))),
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
    await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 2500))]);
    await Promise.all([texturesReady(), Locals.load(id)]);
    R.cubeInit = false;
    R.u.uTape.value = R.u.uSlow.value = 0;
    R.look(PLACES[id]);
    /* on the way somewhere you are not anywhere yet */
    /* nor in a town you haven't paid for, where friends online took you */
    opened(save);
    if (id !== 'chapel' && !PLACES[id].through && isOpen(save, id)) {
      save.at = townOf(id);
      if (seasonOf(id)) save.season = seasonOf(id);
    }
    Snd.scene(PLACES[id].night);
    const old = g;
    ownPerson(save);
    g = window.game = new Game(R, place, crewD, props, ui, save);
    const mine = saves.active, // this street belongs to this save, also when it writes a moment too late
      real = saves.save;
    /* Freeplay's own save is stored nowhere. (true: nothing has to be thrown out to make room) */
    g.keep = (s) => (s.free ? (bringBack(s, real), saves.write(mine, real), true) : saves.write(mine, s));
    g.menu = old?.menu; // back to the opening menu, for whoever covered it
    g.leave = old?.leave; // out of the street, to the opening menu
    if (old) g.onclose = old.onclose;
    g.travel = async (to, o) => {
      if (trip) return;
      trip = 1;
      const { stop, landed } = throughHall(g, to, o); /* between towns the way goes through the baggage hall */
      to = stop;
      try {
        await enter(to);
        g.mode = 'play';
        g.juno.home = { x: g.cf.homes[0][0], z: g.cf.homes[0][1] };
        g.teo.home = { x: g.cf.homes[1][0], z: g.cf.homes[1][1] };
        g.you.a.look = null;
        g.yaw = g.cf.look ?? Math.PI;
        if (to !== 'chapel' && !PLACES[to].through) {
          const q = g.you.a.pos;
          g.teo.a.pos.set(q.x - 1.4, 0, q.z - 0.15);
          g.teo.a.yaw = g.teo.a.face = 0.3;
        }
        if (o?.gate) g.gateArrive(o.gate);
        g.persist();
        if (to !== 'chapel' && !PLACES[to].through)
          setTimeout(
            () =>
              ui.say(
                (to === 'bangkok' ? g.teo : g.juno).name,
                PLACES[to].arrive ||
                  (to === 'bangkok' ? 'Mind the canal.' : to === 'perugia' ? 'Mind the cat.' : 'Mind the steps.'),
                5,
              ),
            900,
          );
        ui.hud(true);
        landed?.(g);
      } catch (e) {
        console.error(e);
        ui.progress(0.99, 'Error: ' + e.message);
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
      // also for somebody who arrives later, see Kid.bodyOf
      g.lit = (root) =>
        root.traverse((o) => {
          const m = o.material;
          if (m?.isMeshStandardMaterial) {
            m.envMap = R.env.texture;
            m.envMapIntensity = 2.1;
            m.needsUpdate = true;
          }
        });
      for (const k of g.kids) g.lit(k.a.root);
    }
    // (the block above puts neon light on faces, so people read at night)
    ui.progress(0.94, 'Music');
    trace('built, now the shaders');
    R.r.setRenderTarget(R.rt);
    await Promise.race([R.r.compileAsync(R.scene, R.cam).catch(() => {}), new Promise((r) => setTimeout(r, 8000))]);
    R.r.setRenderTarget(null);
    for (let i = 0; i < 8; i++) {
      await new Promise((r) => setTimeout(r, 20));
      g.frame(0.016);
      R.render(0.016, g.focusBall);
    }
    R.fps = 60;
    trace('ready');
    ui.progress(1);
  }
  textSize(save);
  hints.set(save, () => g?.persist?.());
  hints.listen(() => ui.open || !g);
  ui.progress(0.02, 'Concrete');
  await loadTextures();
  const home = () => homeOf(save);
  const told = startIn(); // a phone on its way to friends in another town
  await enter(PLACES[told] ? told : home());
  if (told) arrived();
  const cv = document.getElementById('c');
  let locked = false,
    lx = null,
    ly = null;
  const MAC = /Mac/.test(navigator.platform);
  const lock = () => {
    /* a controller doesn't need the cursor, and a refused capture would open the bag */
    if (locked || ui.pad || ui.device === 'touch' || ui.open || g.mode !== 'play') return;
    try {
      // the raw hand movement, without the speeding up that the system adds for its own cursor. Not on a Mac: there people walked on by
      // themselves after a click, as if the key was never let go
      const p = cv.requestPointerLock?.(...(MAC ? [] : [{ unadjustedMovement: true }]));
      p?.catch?.((e) => {
        if (e.name === 'NotSupportedError') cv.requestPointerLock()?.catch?.(() => {});
      });
    } catch {}
  };
  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === cv;
    if (locked && ui.open) return document.exitPointerLock();
    /* a menu opened while the cursor was being captured */
    if (locked || g.mode !== 'play' || ui.open || g.quietUnlock) return;
    /* Esc: show the bag. But a browser may also take the cursor back in the middle of a click, or when Shift is down as well. Then you are playing:
       the next click or key captures it again, and Esc still opens the bag */
    if (!guard.busy(performance.now())) g.journal();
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
    if (locked) {
      // Chrome sometimes reports one wild jump just after the cursor is captured
      if (Math.abs(e.movementX) + Math.abs(e.movementY) < 900) g.turnCam(e.movementX, e.movementY);
    } else {
      if (lx !== null) g.turnCam((e.clientX - lx) * 1.6, (e.clientY - ly) * 1.6);
      lx = e.clientX;
      ly = e.clientY;
    }
  });
  cv.addEventListener('mousedown', (e) => {
    e.preventDefault(); // no dragging or selecting: that keeps the keyboard to itself
    if (document.activeElement !== document.body) document.activeElement?.blur?.();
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
  // which keys are really down: keyguard.js
  const guard = new KeyGuard((raw) => {
    const code = meant(raw);
    g.keys[code] = 0;
    if (code === 'Act') return void ((g.keys.mouse = 0), g.unpress({ code }));
    if (code !== 'Space') return;
    g.unpress({ code: g.spaceActs ? 'Act' : 'Space' });
    if (g.spaceActs) g.keys.mouse = g.spaceActs = 0;
  }, globalThis.localStorage);
  window.keylog = () => guard.log.join('\n'); // when somebody walks on by themselves: copy(keylog()) in the console says what the browser told us
  const watch = (now) => {
    requestAnimationFrame(watch);
    if (!document.hidden) guard.tick(now);
  };
  requestAnimationFrame(watch);
  let paged = false; // a page was open when this key went down: Esc closed it, and that was all
  addEventListener('keydown', () => (paged = ui.open), true);
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (!guard.key(e.code, e.repeat, performance.now())) return e.preventDefault();
    if (ui.open) {
      if (
        (meant(e.code) === 'KeyJ' || e.code === 'Tab' || e.code === 'Escape') &&
        !e.repeat &&
        document.querySelector('.dares, .shelf, .pass')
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
    if (e.code === 'Escape' && !e.repeat && !locked && !paged) return g.journal();
    if (e.metaKey || e.ctrlKey) return;
    const code = meant(e.code); // from here on: what this key stands for (remap.js)
    if (!code) return;
    const opp = { KeyW: 'KeyS', KeyS: 'KeyW', KeyA: 'KeyD', KeyD: 'KeyA' }[code];
    if (opp && !e.repeat) g.keys[opp] = 0;
    g.keys[code] = 1;
    if (e.repeat) return;
    Snd.start();
    if (code === 'Space' && !spaceJumps(g)) {
      g.keys.mouse = g.spaceActs = 1;
      g.press({ code: 'Act' });
    } else if (code === 'Act') {
      g.keys.mouse = 1;
      g.press({ code });
    } else g.press({ code: code.startsWith('Shift') ? 'Sprint' : code === 'KeyV' ? 'Shoulder' : code });
    if (e.code !== 'Escape') lock();
  });
  /* any click or key in play captures the cursor; menus let it go */ addEventListener('click', () => setTimeout(lock));
  addEventListener('keyup', (e) => {
    guard.up(e.code, performance.now());
    if (e.key === 'Meta' || e.key === 'Control' || e.key === 'Alt') {
      g.keys = {};
      guard.clear();
    }
    const code = meant(e.code);
    g.keys[code] = 0;
    if (code === 'Act') {
      g.keys.mouse = 0;
      g.unpress({ code });
    } else if (code === 'Space' && g.spaceActs) {
      g.keys.mouse = g.spaceActs = 0;
      g.unpress({ code: 'Act' });
    } else if (code === 'Space') g.unpress({ code });
  });
  const drop = () => {
    g.keys = {};
    guard.clear();
    g.cancel();
  };
  for (const n of ['mousedown', 'mouseup']) addEventListener(n, () => guard.click(performance.now()));
  for (const n of ['mousedown', 'mouseup', 'mousemove', 'keydown'])
    addEventListener(n, (e) => guard.shift(e.shiftKey, performance.now()));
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
    say('Hold sync, then pick it.');
    try {
      const kind = await connect();
      ui.usePad(true);
      const other = { 'Joy-Con (L)': 'Joy-Con (R)', 'Joy-Con (R)': 'Joy-Con (L)' }[kind];
      say(`${kind} connected.${other && !held.some((q) => q.kind === other) ? ` Now the ${other}.` : ''}`);
    } catch (e) {
      console.warn('controller:', e);
      const off = /adapter|globally/i.test(e.message);
      say(
        /gesture/i.test(e.message)
          ? 'Click this one with the mouse.'
          : e.name === 'NotFoundError' && !off
            ? 'Nothing picked. Hold the sync button.'
            : off || e.name === 'SecurityError' || e.name === 'NotAllowedError'
              ? 'Bluetooth is off or blocked.'
              : 'No connection. Turn the Switch 2 off.',
      );
    }
    b.forEach((q) => (q.disabled = false));
  };
  addEventListener('click', (e) => {
    if (e.target.closest?.('[data-pad]')) link();
  });
  addEventListener('input', (e) => {
    const id = e.target.dataset?.vol;
    if (!id) return;
    const v = e.target.value / 100;
    Snd.start();
    if (Snd.isMuted() && v) Snd.setMute(false); // whoever turns it up wants to hear it
    Snd.setLevel(id, v);
    showLevel(id, v);
  });
  // let go of the slider: this is how loud it is now
  addEventListener('change', (e) => e.target.dataset?.vol === 'fx' && Snd.sfx.catch());
  addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-mute]')) return;
    Snd.setMute(!Snd.isMuted());
    Snd.start();
    Snd.sfx.tick();
  });
  for (const n of ['keydown', 'mousedown']) addEventListener(n, () => ui.usePad(false), true);
  const arrows = (dt) => {
    const K = g.keys,
      x = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0),
      y = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0);
    g.arT = x || y ? Math.min(1, (g.arT || 0.25) + dt * 1.6) : 0;
    if (x || y) g.turnCam(x * 760 * g.arT * dt, y * 520 * g.arT * dt, 'keys');
  };
  /** into the street */
  const street = () => {
    ui.sheet('');
    g.mode = 'play';
    g.juno.home = { x: g.cf.homes[0][0], z: g.cf.homes[0][1] };
    g.teo.home = { x: g.cf.homes[1][0], z: g.cf.homes[1][1] };
    g.you.a.look = null;
    ui.hud(true);
  };
  /** another save from here on */
  const carry = (s) => {
    save = s;
    textSize(save);
    hints.set(save, () => g?.persist?.());
  };
  /** Freeplay. pick: where, who and which ball. Without it: several people at this computer, so straight on to who plays */
  const free = async (pick) => {
    if (trip) return;
    Snd.start();
    g.flush();
    carry(freeSave(saves.save, pick));
    await again();
    street();
    g.tut = 0;
    if (pick) return g.persist();
    g.lineBack = g.leave;
    g.lineUp();
  };
  const go = () => {
    Snd.start();
    // the very first time you say who you are. (noReplay: a test is driving)
    if (!save.who && !g.noReplay) return openSelect(g, { first: true, done: go });
    street();
    if (g.strangerResume()) return;
    const some = save.balls.some((b) => b.state === 'pocket');
    lock();
    /* browsers only allow sound after a click or a key, and a controller that came back by itself is neither */
    setTimeout(() => Snd.waiting() && ui.say(g.juno.name, 'Click for sound.', 6), 600);
    if (!some) {
      if (save.coins < 1) g.coins(1);
      {
        const D = g.world.disp.position,
          q = g.you.a.pos;
        g.yaw = Math.atan2(D.x - q.x, D.z - q.z) + 0.32;
        g.pitch = 0;
      }
    } else {
      ui.say(g.teo.name, `${g.you.data.name}! You're back.`, 4);
      if (!save.tut) g.tut = lesson(save);
    }
  };
  F.play = go;
  const touch = matchMedia('(pointer:coarse)').matches;
  const menu = {
    game: () => g,
    saves,
    go,
    local: () => free(),
    free,
    online: () => table(),
    // another save: everything in the street is built again, so nothing of the last one stays behind
    async swap(slot) {
      if (trip) return;
      if (slot === saves.active) return openMenu(menu);
      g.flush();
      carry(saves.use(slot));
      await again();
      openMenu(menu);
    },
    /** a copy somebody kept goes into this slot, and is played from now on */
    async take(slot, s) {
      if (trip) return;
      g.flush();
      if (!saves.put(slot, s)) return savesPage(menu, -1, slot, 'This browser has no room for it.');
      g.unsave();
      carry(saves.use(slot));
      await again();
      savesPage(menu, -1, slot, 'Loaded.');
    },
    async erase(slot) {
      const here = slot === saves.active;
      if (!saves.erase(slot)) return savesPage(menu, -1, slot);
      if (here) g.unsave();
      if (here) {
        carry(saves.save);
        await again();
      }
      savesPage(menu, -1, slot);
    },
  };
  const again = async () => {
    trip = 1;
    try {
      ui.sheet('');
      await enter(home());
    } finally {
      trip = 0;
    }
  };
  // playing with people on other computers (net/)
  const table = async (code) => {
    const { lobby } = await import('./net/lobby.js'),
      l = lobby();
    if (code) l.s.busy = 'Joining'; // from the first moment: nobody who follows a link has to see a menu
    await l.open();
    if (code) l.join(code);
  };
  g.menu = () => openMenu(menu, '[data-net]');
  g.leave = async () => {
    if (trip) return;
    const from = save.free && (save.picked ? '[data-free]' : '[data-local]');
    g.persist();
    g.flush();
    g.mode = 'title';
    ui.hud(false);
    document.querySelectorAll('#ride, #heads').forEach((e) => e.remove());
    if (save.free) carry(saves.save);
    await again();
    document.exitPointerLock?.(); // closing the page before this may have captured it
    openMenu(menu, from || 'go');
  };
  /* a link to a room leads into that room, not to the menu. Back is there all the same */
  if (!/[?&](room|table|living)\b/.test(location.search)) openMenu(menu);
  /* whoever was made in this browser is for all of them */
  if (save.me || save.kept) handOver(save).then(() => g.persist());
  // ?speed=1 after the address: a panel that says how fast this machine is going (speed.js). Remembered until it is switched off
  try {
    const asked = new URLSearchParams(location.search).get('speed');
    if (asked !== null) localStorage.setItem('risky-speed', asked === '0' ? '' : '1');
    const seen = localStorage.getItem('risky-speed');
    if (seen || reports) import('./speed.js').then((m) => m.speed(() => g, R, !seen));
  } catch {}
  const here = new URL(location.href),
    asked = here.searchParams.get('room') || here.searchParams.get('table');
  // the key to private places has done its work (serve.mjs keeps it in a cookie). It should not stay in the address, where people see and copy it
  if (here.searchParams.has('key')) {
    here.searchParams.delete('key');
    history.replaceState(history.state, '', here);
  }
  firstTap();
  if (asked) table(asked).catch((e) => (console.warn('room:', e.message), openMenu(menu)));
  else if (here.searchParams.has('living')) {
    // "Living room.command" opens this. Gone from the address at once, so a reload doesn't host a second time
    here.searchParams.delete('living');
    history.replaceState(history.state, '', here);
    import('./net/lobby.js')
      .then((m) => m.lobby().livingRoom())
      .catch((e) => (console.warn('room:', e.message), openMenu(menu)));
  }
  recall({
    lost: (k) => {
      say(status());
      ui.say(g.teo.name, `${k} disconnected.`, 5);
    },
    back: (k) => {
      ui.usePad(true);
      say(status());
      if (g.mode === 'play') ui.say(g.teo.name, `${k} connected.`, 2.5);
    },
  }).then(() => looking.size && say(status()));
  const thumbs = touch
    ? touchControls(
        () => g,
        ui,
        () => Snd.start(),
      )
    : null;
  let last = performance.now();
  const loop = (t) => {
    requestAnimationFrame(loop);
    // a phone whose screen shows 120 pictures a second need not draw them all: it gets hot, and the battery goes
    if (D.fps && t - last < 1000 / D.fps - 3) return;
    const dt = Math.min(Math.max((t - last) / 1000, 0), 0.05);
    last = t;
    if (trip) return;
    if (g.mode === 'play') {
      arrows(dt);
    }
    poll(g, ui, dt, back);
    thumbs?.();
    g.frame(dt);
    R.render(dt, g.focusBall);
    g.tapePicture();
    g.photoStep();
  };
  requestAnimationFrame(loop);
} catch (err) {
  console.error(err);
  ui.progress(0.99, 'Error: ' + err.message);
}
