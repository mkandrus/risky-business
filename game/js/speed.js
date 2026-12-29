// How fast is it, on the machine in front of you? Put ?speed=1 after the address (it is remembered; "off" or ?speed=0 forgets it).
// A small panel says how long a picture takes and where the time goes. "test drawing" switches parts of the drawing off one at a time and
// times each, and "picture" changes how sharp it is while you look. Every ten seconds, and after a test, a phone's numbers also go to the
// computer that serves the game, which keeps them in speed.log (trace.js). There it does so without a panel, too. Only looks: nothing the game reads
import * as THREE from 'three';
import { D } from './detail.js';
import { reports, send as tell } from './trace.js';

const KEY = 'risky-speed';
const flat = new THREE.MeshBasicMaterial({ color: '#8f8aa8' });
const SHARP = [1, 1.5, 2, 2.5, 3];

/** how fast this device runs a program at all, whatever the game does: about 0.15 ms on an M4 laptop, 8 when a browser may not compile */
function pace() {
  const a = new Float64Array(3000),
    o = Array.from({ length: 300 }, (_, i) => ({ x: i, y: i * 2, z: 1 }));
  const work = () => {
    let s = 0;
    for (let k = 0; k < 60; k++) {
      for (let i = 0; i < 3000; i++) {
        a[i] = a[(i * 7) % 3000] * 0.5 + i;
        s += Math.sqrt(a[i]);
      }
      for (const p of o) {
        p.x += p.y * 0.01;
        s += p.x * p.z;
      }
    }
    return s;
  };
  const till = performance.now() + 60;
  while (performance.now() < till) work(); // warm
  const t = performance.now();
  let n = 0;
  while (performance.now() - t < 80) work(), n++;
  return (performance.now() - t) / n;
}
/** quiet: no panel, only the numbers for the computer at home */
export function speed(game, R, quiet = false) {
  const took = {}, // ms spent in each part since the panel was last written
    ready = performance.now();
  let frames = 0,
    slow = 0,
    last = 0,
    since = ready,
    steps = 0,
    beats = 0, // how often the screen asks for a picture: 30 a second means the phone is saving power
    device = pace(),
    stats = null,
    report = '',
    testing = false;
  const time = (o, name, label, then) => {
    const f = o?.[name];
    if (!f || f.timed) return;
    const w = function (...a) {
      const t = performance.now(),
        r = f.apply(this, a);
      took[label] = (took[label] || 0) + performance.now() - t;
      then?.(r);
      return r;
    };
    w.timed = true;
    o[name] = w;
  };
  /* a new town brings a new game, a new session and a new simulation */
  const watch = () => {
    const g = game();
    time(g, 'frame', 'game');
    time(g.session, 'advance', 'sim', (n) => (steps += n || 0));
    time(g, 'scan', 'green');
    time(g, 'storyStep', 'story');
    time(g, 'ai', 'kids');
    time(g.phys, 'ray', 'rays');
    time(R, 'render', 'draw');
  };

  const el = document.createElement('div');
  el.style.cssText =
    'position:fixed;left:50%;top:env(safe-area-inset-top,0px);transform:translateX(-50%);z-index:999;pointer-events:none;' +
    'font:10px/1.35 ui-monospace,Menlo,monospace;color:#fff;background:rgba(14,10,30,.92);padding:4px 7px;border-radius:0 0 6px 6px;' +
    'white-space:pre;max-width:96vw;overflow:hidden;-webkit-user-select:none;user-select:none';
  const text = document.createElement('div'),
    bar = document.createElement('div');
  bar.style.cssText = 'display:flex;gap:6px;margin-top:3px';
  /* the game dresses every button in painted paper, which here would cover the writing */
  el.id = 'speed';
  const plain = document.createElement('style');
  plain.textContent = '#speed button::before,#speed button::after{display:none}';
  el.append(plain, text, bar);
  const button = (label, f) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText =
      'all:unset;cursor:pointer;pointer-events:auto;font:inherit;color:inherit;background:#3a3170;border:0;border-radius:4px;padding:5px 8px';
    /* the game listens to the whole window: none of this is a throw or a step */
    for (const n of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click'])
      b.addEventListener(n, (e) => {
        e.stopPropagation();
        if (n === 'click') f(b);
      });
    bar.append(b);
    return b;
  };
  if (!quiet) document.body.append(el);

  const sharpness = (w) => (w / (innerWidth || 1)).toFixed(2);
  button('picture: as it is', (b) => {
    const now = SHARP.indexOf(D.dpr),
      next = SHARP[(now + 1) % SHARP.length];
    D.dpr = D.close = D.least = next; // held there, so what you see is what you asked for
    if (R.sharpness) {
      R.held = true;
      R.sharpness.steps = [[next, Math.max(next, D.out)]];
      R.sharpness.at = 0;
    }
    R.scale = 1;
    R.stale = true;
    b.textContent = `picture: ${next}x`;
  });
  button('test drawing', () => test());
  /* one stray thumb must not lose it: it asks first */
  button('off', (b) => {
    if (b.textContent === 'off') {
      b.textContent = 'really off?';
      setTimeout(() => (b.textContent = 'off'), 3000);
      return;
    }
    try {
      localStorage.removeItem(KEY);
    } catch {}
    el.remove();
    stats = false;
  });

  /* each line draws the same view with one thing left out, and waits for the graphics chip after every picture */
  async function test() {
    if (testing) return;
    testing = true;
    const r = R.r,
      gl = r.getContext(),
      px = new Uint8Array(4),
      g = game(),
      plain = r.render;
    const wait = () => {
      r.setRenderTarget(null);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    };
    const without = (skip) => {
      r.render = function (s, c) {
        if (!skip(s)) plain.call(this, s, c);
      };
      return () => (r.render = plain);
    };
    const resize = (k) => {
      const w = R.rt.width,
        h = R.rt.height;
      R.rt.setSize(Math.round(w * k), Math.round(h * k));
      return () => R.rt.setSize(w, h);
    };
    const hidden = (is) => {
      const off = [];
      R.scene.traverseVisible((o) => o.isMesh && is(o) && off.push(o));
      for (const o of off) o.visible = false;
      return () => off.forEach((o) => (o.visible = true));
    };
    /* the same shapes in one flat colour: what is saved is what the paint costs, what is left is the shapes */
    const plainly = () => {
      const was = R.scene.overrideMaterial;
      R.scene.overrideMaterial = flat;
      return () => (R.scene.overrideMaterial = was);
    };
    const parts = [
      ['everything', null],
      [
        'no shadows drawn',
        () => {
          const u = R.shadows.update;
          R.shadows.update = () => {};
          Object.defineProperty(r.shadowMap, 'needsUpdate', { get: () => false, set() {}, configurable: true });
          return () => {
            R.shadows.update = u;
            Object.defineProperty(r.shadowMap, 'needsUpdate', { value: true, writable: true, configurable: true });
          };
        },
      ],
      ['no glow', () => without((s) => s === R.fsScene && R.quad.material === R.blur)],
      ['no last pass', () => without((s) => s === R.fsScene && R.quad.material === R.fin)],
      ['no town or people', () => without((s) => s === R.scene)],
      ['no people', () => hidden((o) => o.isSkinnedMesh)],
      [
        'no plants',
        () => hidden((o) => /bough|lea[fv]|flower|grass|twig|petal|bush/i.test(`${o.name} ${o.material?.name}`)),
      ],
      ['plain paint', () => plainly()],
      ['half as sharp', () => resize(0.5)],
    ];
    const took = parts.map(() => []),
      adapt = () => (R.adapt = -1e9);
    for (let round = 0; round < 5; round++)
      for (let i = 0; i < parts.length; i++) {
        text.textContent = `testing drawing ${round + 1}/5: ${parts[i][0]}`;
        await new Promise((ok) => setTimeout(ok, 30));
        adapt();
        const undo = parts[i][1]?.();
        R.render(0, g.focusBall);
        wait();
        const t = performance.now();
        for (let n = 0; n < 8; n++) {
          R.render(0, g.focusBall);
          wait();
        }
        took[i].push((performance.now() - t) / 8);
        undo?.();
      }
    R.adapt = 0;
    device = pace();
    const mid = took.map((v) => v.sort((a, b) => a - b)[2]);
    report = parts
      .map(
        ([n], i) =>
          `${n.padEnd(18)}${mid[i].toFixed(1).padStart(6)} ms${i ? `  (saves ${(mid[0] - mid[i]).toFixed(1)})` : ''}`,
      )
      .join('\n');
    testing = false;
  }

  let sent = ready,
    told = '';
  const send = (t) => {
    /* often at first: that is when a phone gives up */
    if (!reports || (t - sent < (t - ready < 40000 ? 3000 : 10000) && report === told)) return;
    sent = t;
    told = report;
    tell('\n' + text.textContent);
  };

  const ms = (k) => ((took[k] || 0) / Math.max(frames, 1)).toFixed(1);
  const loop = (t) => {
    if (stats === false) return;
    requestAnimationFrame(loop);
    watch();
    beats++;
    /* count the game's pictures, not the screen's: on a phone at 120 a second only every other one is drawn */
    const n = R.r.info.render.frame;
    if (n !== loop.n) {
      loop.n = n;
      if (last) slow = Math.max(slow, t - last);
      last = t;
      frames++;
    }
    if (t - since < 1000 || testing) return;
    const g = game(),
      s = g.net ? g.session?.stats : null,
      info = R.r.info.render,
      secs = (t - since) / 1000,
      js = ((took.game || 0) + (took.draw || 0)) / Math.max(frames, 1);
    let online = '';
    if (s) {
      const was = stats || { rolls: s.rolls, ticks: s.ticks, ms: s.ms };
      online =
        `\nonline ${(steps / Math.max(frames, 1)).toFixed(1)} steps a picture, ${((s.rolls - was.rolls) / secs).toFixed(0)} corrections a second, ` +
        `${((s.ticks - was.ticks) / Math.max(1, s.rolls - was.rolls)).toFixed(1)} steps each, ${((s.ms - was.ms) / Math.max(frames, 1)).toFixed(1)} ms a picture`;
      stats = { rolls: s.rolls, ticks: s.ticks, ms: s.ms };
    }
    text.textContent =
      `${(frames / secs).toFixed(0)} pictures a second, slowest ${slow.toFixed(0)} ms\n` +
      `program ${js.toFixed(1)} ms: game ${ms('game')} (sim ${ms('sim')}, green ${ms('green')}, story ${ms('story')}, kids ${ms('kids')}, rays ${ms('rays')}), drawing ${ms('draw')}\n` +
      `scene ${R.rt.width}x${R.rt.height} (${sharpness(R.rt.width)}x), shown ${R.W}x${R.H} (${sharpness(R.W)}x) on a ${devicePixelRatio}x screen, ${R.sharpness ? `step ${R.sharpness.at + 1} of ${R.sharpness.steps.length}` : `shrunk to ${R.scale.toFixed(2)}`}, ${D.light ? 'light' : 'full'}\n` +
      `${info.calls} draw calls, ${(info.triangles / 1e6).toFixed(2)}M triangles, ready in ${(ready / 1000).toFixed(1)} s\n` +
      `device ${device.toFixed(2)} ms (laptop 0.15), screen asks ${(beats / secs).toFixed(0)} a second` +
      online +
      (report ? `\n${report}` : '');
    send(t);
    for (const k in took) took[k] = 0;
    frames = steps = slow = beats = 0;
    since = t;
  };
  requestAnimationFrame(loop);
}
