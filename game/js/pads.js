// Game controllers: ordinary ones through the browser, and Nintendo Switch 2 ones over Bluetooth.
// macOS and browsers don't know the Switch 2 controllers, so the page talks to them itself (Web Bluetooth: Chrome, Edge).
// Message layouts: https://github.com/ndeadly/switch2_controller_research
import * as Snd from './audio.js';
import { T } from './tuning.js';
import { stick, stickTurn } from './controls.js';
const NINTENDO = 0x0553,
  id = (s) => `ab7de9be-89fe-49ad-828f-118f09df7${s}`,
  SERVICE = id('fd0'),
  INPUT = id('fd2'),
  COMMAND = '649d4ac9-8eb7-4e6c-af44-1ea54fe5f005',
  // each kind has its own rumble channel, which tells us what we are holding
  KINDS = {
    '289326cb-a471-485d-a8f4-240c14f18241': 'Joy-Con (L)',
    'fa19b0fb-cd1f-46a7-84a1-bbb09e00c149': 'Joy-Con (R)',
    'cc483f51-9258-427d-a939-630c31f72b05': 'Pro Controller',
    '3f8fb670-ab25-45bf-b540-38c72834d064': 'GameCube controller',
  };
// where each button sits in the 32-bit button field
const BIT = {
  y: 0,
  x: 1,
  b: 2,
  a: 3,
  r: 6,
  zr: 7,
  minus: 8,
  plus: 9,
  rs: 10,
  ls: 11,
  down: 16,
  up: 17,
  right: 18,
  left: 19,
  l: 22,
  zl: 23,
};
// the same buttons in the browser's standard order. Nintendo pads have A and B, X and Y the other way round
const STD = {
  a: 0,
  b: 1,
  x: 2,
  y: 3,
  l: 4,
  r: 5,
  zl: 6,
  zr: 7,
  minus: 8,
  plus: 9,
  ls: 10,
  rs: 11,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
};
const FLIP = { a: 'b', b: 'a', x: 'y', y: 'x' };
const NAMES = Object.keys(BIT);
export const held = []; // Switch 2 controllers connected now
export const canConnect = () => !!navigator.bluetooth;

// Sticks send raw numbers around 2048, a bit different on each one. Learn the middle and how far it goes.
class Stick {
  constructor() {
    this.c = null;
    this.far = [1100, 1100, 1100, 1100];
    this.x = this.y = 0;
  }
  read(v, o) {
    const raw = [v.getUint8(o) | ((v.getUint8(o + 1) & 15) << 8), (v.getUint8(o + 1) >> 4) | (v.getUint8(o + 2) << 4)];
    if (!raw[0] && !raw[1]) return; // this side has no stick
    this.c ||= raw.map((q) => (Math.abs(q - 2048) < 350 ? q : 2048)); // unless it was held over at the start
    [this.x, this.y] = raw.map((q, i) => {
      const d = q - this.c[i],
        k = i * 2 + (d < 0 ? 1 : 0);
      this.far[k] = Math.max(this.far[k], Math.min(1700, Math.abs(d)));
      return d / this.far[k];
    });
  }
}

const nap = (ms) => new Promise((r) => setTimeout(r, ms)),
  joining = new Map(), // one attempt at a time for each controller
  tell = { lost() {}, back() {} };
export const looking = new Set(); // controllers we know and are waiting for
/** Can this browser keep a controller when the page reloads? In Chromium it is still behind a switch. */
export const remembers = () => !!navigator.bluetooth?.getDevices;

/** Opens the browser's Bluetooth list. Has to be called from a real click. Returns what was connected. */
export async function connect() {
  const dev = await navigator.bluetooth.requestDevice({
    filters: [{ manufacturerData: [{ companyIdentifier: NINTENDO }] }],
    optionalServices: [SERVICE],
  });
  // if we were already trying this one and that try fails, have one more go
  if (joining.has(dev)) await joining.get(dev).catch(() => {});
  return (await join(dev, 15000)).kind;
}
/** Call once at the start: finds controllers from last time, and says when one leaves or returns. */
export async function recall(on) {
  Object.assign(tell, on);
  if (!remembers()) return;
  try {
    for (const dev of await navigator.bluetooth.getDevices()) seek(dev);
  } catch (e) {
    console.warn('controller:', e);
  }
}
function join(dev, ms) {
  const c = held.find((q) => q.dev === dev);
  if (c) return Promise.resolve(c);
  if (!joining.has(dev))
    joining.set(
      dev,
      attach(dev, ms).finally(() => joining.delete(dev)),
    );
  return joining.get(dev);
}
async function attach(dev, ms) {
  let timer,
    open = true;
  const late = new Promise((_, no) => {
    timer = setTimeout(() => no(new Error('timeout')), ms);
  });
  const c = { dev, now: 0, seen: 0, l: new Stick(), r: new Stick(), busy: false, hum: 0 };
  try {
    await Promise.race([late, setUp(c, () => open)]);
    if (!dev.gatt.connected) throw new Error('disconnected');
  } catch (e) {
    open = false;
    dev.gatt.disconnect();
    throw e;
  } finally {
    clearTimeout(timer);
  }
  held.push(c);
  looking.delete(dev);
  dev.addEventListener(
    'gattserverdisconnected',
    () => {
      held.splice(held.indexOf(c), 1);
      seek(dev);
      tell.lost(c.kind);
    },
    { once: true },
  );
  return c;
}
/** Keep trying a controller we already know, for ten minutes. Holding its sync button wakes it; other buttons don't. */
async function seek(dev) {
  if (looking.has(dev)) return;
  looking.add(dev);
  const stop = new AbortController(),
    end = performance.now() + 600000;
  let heard = () => {};
  const call = () => heard();
  dev.addEventListener('advertisementreceived', call);
  // hearing it call out lets us answer at once. Not every browser can listen
  dev.watchAdvertisements?.({ signal: stop.signal })?.catch(() => {});
  while (looking.has(dev) && performance.now() < end) {
    try {
      const c = await join(dev, 8000);
      tell.back(c.kind);
      break;
    } catch {
      await Promise.race([nap(1500), new Promise((r) => (heard = r))]);
    }
  }
  looking.delete(dev);
  stop.abort();
  dev.removeEventListener('advertisementreceived', call);
}
/** One line on how the controllers are doing. */
export function status() {
  const t = [];
  if (held.length) t.push(`Connected: ${held.map((q) => q.kind).join(', ')}.`);
  if (looking.size)
    t.push(`Looking for ${[...looking].map((d) => d.name || 'your controller').join(' and ')}. Hold the sync button.`);
  return t.join(' ') || 'One Joy-Con at a time.';
}
async function setUp(c, open) {
  const gatt = await c.dev.gatt.connect();
  if (!open()) return gatt.disconnect(); // answered after we gave up
  const all = await (await gatt.getPrimaryService(SERVICE)).getCharacteristics(),
    get = (u) => all.find((q) => q.uuid === u),
    input = get(INPUT);
  if (!input) throw new Error('not a controller');
  c.kind = KINDS[all.find((q) => KINDS[q.uuid])?.uuid] || 'Controller';
  c.cmd = get(COMMAND);
  // the first light on, so it stops searching
  await send(c, [0x09, 0x91, 0x01, 0x07, 0, 8, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]);
  input.addEventListener('characteristicvaluechanged', () => report(c, input.value));
  await input.startNotifications();
}
function report(c, v) {
  if (v.byteLength < 16) return;
  c.now = v.getUint32(4, true);
  c.seen |= c.now; // a quick tap between two frames still counts
  if (c.kind !== 'Joy-Con (R)') c.l.read(v, 10);
  if (c.kind !== 'Joy-Con (L)') c.r.read(v, 13);
}
async function send(c, bytes) {
  if (c.busy || !c.cmd) return;
  c.busy = true;
  try {
    await c.cmd.writeValueWithoutResponse(new Uint8Array(bytes));
  } catch {
    /* lights and rumble are extras: play on without them */
  }
  c.busy = false;
}
/** These controllers only offer ready-made buzzes: a soft one and a strong one. */
export function buzz(strength) {
  const t = performance.now();
  for (const c of held) {
    if (strength < 0.3 || t - c.hum < 160) continue;
    c.hum = t;
    send(c, [0x0a, 0x91, 0x01, 0x02, 0, 4, 0, 0, strength > 0.6 ? 5 : 3, 0, 0, 0]);
  }
}

/** Everything held right now as one controller, so two Joy-Cons make a pair. */
function read() {
  const far = (a, b) => (Math.abs(b) > Math.abs(a) ? b : a),
    z = (v) => Math.max(-1.2, Math.min(1.2, v)),
    shape = (o) => {
      const a = o.ax;
      o.ax = [...stick(a[0], a[1], T.look.runCurve), ...stick(a[2], a[3], T.look.lookCurve)];
      return o;
    };
  if (held.length) {
    const o = { on: {}, ax: [0, 0, 0, 0] };
    let bits = 0;
    for (const c of held) {
      bits |= c.seen | c.now;
      c.seen = 0;
      [c.l.x, -c.l.y, c.r.x, -c.r.y].forEach((v, i) => (o.ax[i] = far(o.ax[i], z(v))));
    }
    for (const n of NAMES) o.on[n] = !!((bits >>> BIT[n]) & 1);
    return shape(o);
  }
  const p = [...(navigator.getGamepads?.() || [])].find((q) => q?.connected && q.axes.length >= 2);
  if (!p) return null;
  const flip = p.mapping === 'standard' && /057e/i.test(p.id),
    o = { on: {}, ax: [0, 1, 2, 3].map((i) => z(p.axes[i] || 0)) };
  for (const n of NAMES) {
    const b = p.buttons[STD[(flip && FLIP[n]) || n]];
    o.on[n] = !!b && (b.pressed || b.value > 0.4);
  }
  return shape(o);
}

// what each button does, as the key it stands for
const PLAY = {
  a: 'Space', // jump
  zr: 'Act', // the ball
  b: 'Slide',
  x: 'KeyC',
  y: 'KeyG',
  l: 'KeyF', // behind the back while winding up, the ball's own trick once it flies
  zl: 'Sprint',
  ls: 'Dash',
  rs: 'Shoulder',
  down: 'KeyE',
  left: 'KeyX',
  up: 'KeyR',
  right: 'KeyT',
  minus: 'KeyB',
  plus: 'KeyJ',
  r: 'KeyR', // the signature move. Last, so hints for R say R and not d-pad up
};
const CALL = {
  a: 'Act',
  zr: 'Act',
  b: 'Backspace',
  x: 'KeyC',
  y: 'KeyX',
  up: 'Digit1',
  right: 'Digit2',
  down: 'Digit3',
  left: 'Digit4',
  l: 'Digit5',
  r: 'Digit6',
};
// the same, as written on the controller, for the hints on screen
const INK = {
  a: 'A',
  b: 'B',
  x: 'X',
  y: 'Y',
  l: 'L',
  zr: 'ZR',
  zl: 'ZL',
  r: 'R',
  up: '▲',
  down: '▼',
  left: '◀',
  right: '▶',
  minus: '−',
  plus: '+',
};
// hints are written with Space for the ball and Shift for jumping (see controls.js)
const KEY = { Act: 'Space', Space: 'Shift', Backspace: '⌫' };
const words = (map) =>
  Object.fromEntries(
    Object.entries(map)
      .filter(([n]) => INK[n])
      .map(([n, k]) => [KEY[k] || k.replace(/Key|Digit/, ''), INK[n]]),
  );
const SAY = {
  play: { ...words(PLAY), Sig: 'R', 'W A S D': 'Left stick' },
  call: { ...words(CALL), 6: 'R', Space: 'A' },
};
/** Turns the keys in a hint into controller buttons. */
export const inked = (html, call) =>
  html
    .replace('<kbd>X</kbd>Cancel', '<kbd>B</kbd>Cancel')
    .replace(/<kbd>(.*?)<\/kbd>/g, (m, k) => `<kbd>${SAY[call ? 'call' : 'play'][k] || k}</kbd>`)
    .replace('tap Space', 'tap A');

const was = {},
  did = {},
  COUGH = { l: 'KeyQ' };
let nav = 0,
  dash = false; // left stick clicked: sprint until it is let go
/** Once a frame. `g` is the game, `close` shuts the open sheet if it can be shut. */
export function poll(g, ui, dt, close) {
  const p = read();
  g.pad = null;
  const on = p?.on || {},
    ax = p?.ax || [0, 0, 0, 0],
    edge = NAMES.filter((n) => !!on[n] !== !!was[n]);
  for (const n of edge) was[n] = !!on[n];
  if (edge.some((n) => on[n]) || ax.some((v) => Math.abs(v) > 0.3)) ui.usePad(true);
  if (edge.some((n) => on[n])) Snd.start();
  const down = (n) => edge.includes(n) && on[n];
  if (ui.open) return menu(ui, ax, dt, down, close);
  nav = 0;
  if (g.mode === 'title') return;
  if (g.mode === 'play' && p) {
    g.pad = ax[0] || ax[1] ? { x: ax[0], z: -ax[1] } : null;
    const [x, y] = stickTurn(ax[2], ax[3], dt, g.charge >= 0);
    if (x || y) g.turnCam(x / T.look.mouse, y / T.look.mouse, 'stick');
    if (!g.pad) dash = false;
    g.keys.sprint = on.zl || dash ? 1 : 0;
  }
  for (const n of edge) {
    if (ui.open) break; // the last press opened a sheet
    // a button means at its release what it meant when it went down, even if a shot was being called in between
    const code = on[n] ? (did[n] = (g.editing ? CALL : g.sneak && n === 'l' ? COUGH : PLAY)[n]) : did[n];
    if (n === 'down') g.keys.KeyE = on[n] ? 1 : 0;
    if (code === 'Act' || code === 'Space') {
      // two buttons may do the same: only the first press and the last release count
      if (NAMES.some((q) => q !== n && on[q] && did[q] === code)) continue;
      if (code === 'Act') g.keys.mouse = on[n] ? 1 : 0;
      if (on[n]) g.press({ code });
      else g.unpress({ code });
    } else if (code === 'Slide') {
      if (on[n] && g.charge >= 0) g.press({ code: 'KeyX' });
      else g.keys.slide = on[n] ? 1 : 0;
      if (on[n] && g.mode === 'replay') g.press({ code });
    } else if (code === 'KeyF' || code === 'KeyR') {
      g.keys[code] = on[n] ? 1 : 0; // some tricks are held
      if (on[n]) g.press({ code });
    } else if (code === 'Dash') dash = on[n] ? !dash : dash;
    else if (on[n] && code) g.press({ code });
  }
}
/** Sheets: move between the buttons with the d-pad or left stick, A picks, B goes back. */
function menu(ui, ax, dt, down, close) {
  const s = ui.el,
    list = [...s.querySelectorAll('button, input')].filter((q) => !q.disabled && q.offsetParent),
    at = list.indexOf(document.activeElement),
    push = Math.abs(ax[1]) > Math.abs(ax[0]) ? ax[1] : ax[0];
  let step = (down('down') || down('right') ? 1 : 0) - (down('up') || down('left') ? 1 : 0);
  if (Math.abs(push) < 0.55) nav = 0;
  else if ((nav -= dt) <= 0) {
    step = Math.sign(push);
    nav = nav < -dt * 1.5 || !menu.held ? 0.38 : 0.16;
  }
  menu.held = Math.abs(push) >= 0.55;
  if (ax[3]) s.scrollTop += ax[3] * 1100 * dt;
  if (step && list.length) {
    const e = list[at < 0 ? 0 : Math.max(0, Math.min(list.length - 1, at + step))];
    e.focus({ preventScroll: true });
    e.scrollIntoView({ block: 'nearest' });
  }
  if (down('a')) {
    const e = list[at];
    if (e?.tagName === 'INPUT') e.form?.requestSubmit();
    else e?.click();
  } else if (down('b') || down('plus')) close();
}
