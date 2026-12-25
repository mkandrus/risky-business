// Which key and which button does what, as the player set it. Kept in the browser for this computer, not in a save.
//
// The rest of the game only knows the usual keys: W runs, KeyE uses. meant(code) says which of those a real key stands for now, and
// keyName(code) what to write in a hint. The same for a controller: padMap() is button -> meaning, padName(meaning) the button's name.
//   setKey(action, code)   setButton(action, name)   give it away: whatever had that key or button gets the old one in return
//   ask(f)                 the next button on a controller goes to f(name) and does nothing else. ask(null) forgets about it
const KEY = 'risky-controls';
/** [what it does, the usual key, what a controller button does for it]. Empty: not on that one */
export const ACTIONS = [
  ['Run forward', 'KeyW', ''],
  ['Run back', 'KeyS', ''],
  ['Run left', 'KeyA', ''],
  ['Run right', 'KeyD', ''],
  ['Throw, catch', 'Act', 'Act'],
  ['Jump, climb', 'Space', 'Space'],
  ['Sprint', 'ShiftLeft', 'Sprint'],
  ['Slide, let go of an edge', 'KeyZ', 'Slide'],
  ['Use, talk, pet, bug net', 'KeyE', 'KeyE'],
  ['Behind the back, ball trick', 'KeyF', 'KeyF'],
  ['Bounce as you walk', 'KeyQ', ''],
  ['Signature move', 'KeyR', 'KeyR'],
  ['High arc, cancel a throw', 'KeyX', 'KeyX'],
  ['Call a shot', 'KeyC', 'KeyC'],
  ['Dare', 'KeyG', 'KeyG'],
  ['Switch ball', 'KeyB', 'KeyB'],
  ['Replay', 'KeyT', 'KeyT'],
  ['Scrotum', 'KeyJ', 'KeyJ'],
  ['Other shoulder', 'KeyV', 'Shoulder'],
  ['Sprint on and off', '', 'Dash'],
  ['Hints', 'KeyH', ''],
  ['Mute', 'KeyM', ''],
];
// the usual buttons, by their names on a Nintendo controller
const PAD = {
  a: 'Space',
  zr: 'Act',
  b: 'Slide',
  x: 'KeyC',
  y: 'KeyG',
  l: 'KeyF', // behind the back while winding up, the ball's own trick once it flies, and the bounce as you walk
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
const FIXED = /^(Escape|Enter|Tab|Backspace|Meta|Control|Alt|Arrow|Digit|F\d)/,
  usual = Object.fromEntries(ACTIONS.filter((a) => a[1]).map((a) => [a[1], a[1] === 'Act' ? '' : a[1]]));
let keys = { ...usual }, // meaning -> real key
  pad = { ...PAD },
  back = {};
const turn = () => {
  back = {};
  // a usual key whose job went elsewhere does nothing, unless it got another one
  for (const k of Object.values(usual)) if (k) back[k] = '';
  for (const [m, k] of Object.entries(keys)) if (k) back[k] = m;
};
try {
  const s = JSON.parse(globalThis.localStorage?.getItem(KEY) || 'null');
  for (const m in s?.keys || {}) if (m in keys && typeof s.keys[m] === 'string') keys[m] = s.keys[m];
  for (const b in s?.pad || {}) if (b in pad && Object.values(PAD).includes(s.pad[b])) pad[b] = s.pad[b];
} catch {}
turn();
const keep = () => {
  turn();
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify({ keys, pad }));
  } catch {}
};
export const meant = (code) => back[code] ?? code;
export const free = (code) => !!code && !FIXED.test(code);
export const padMap = () => pad;
export function setKey(action, code) {
  if (!(action in keys) || !free(code)) return false;
  if (code === 'ShiftRight') code = 'ShiftLeft';
  const other = Object.keys(keys).find((m) => m !== action && keys[m] === code);
  if (other) keys[other] = keys[action];
  keys[action] = code;
  keep();
  return true;
}
export function setButton(action, name) {
  if (!(name in pad)) return false;
  const old = Object.keys(pad).findLast((b) => pad[b] === action);
  if (old === name) return true;
  if (old) pad[old] = pad[name];
  pad[name] = action;
  keep();
  return true;
}
export function reset() {
  keys = { ...usual };
  pad = { ...PAD };
  keep();
}
export const changed = () =>
  Object.keys(usual).some((m) => keys[m] !== usual[m]) || Object.keys(PAD).some((b) => pad[b] !== PAD[b]);
// ---------- names ----------
const WORD = {
  Space: 'Space',
  ShiftLeft: 'Shift',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Semicolon: ';',
  Quote: "'",
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Minus: '-',
  Equal: '=',
  Backquote: '`',
  CapsLock: 'Caps',
};
const say = (code) => WORD[code] || code.replace(/^Key|^Numpad/, '');
/** the name of the key that does this now. '' if there is none */
export const keyName = (m) => (keys[m] ? say(keys[m]) : m === 'Act' ? 'Click' : '');
/** a hint with the usual keys, as they are now. Only what the player changed is touched */
export const renamed = (html) =>
  html.replace(/<kbd>(Space|Shift|[A-Z])<\/kbd>/g, (all, t) => {
    const m = t === 'Shift' ? 'ShiftLeft' : t === 'Space' ? t : 'Key' + t;
    return m in keys && keys[m] !== usual[m] ? `<kbd>${keyName(m) || '?'}</kbd>` : all;
  });
/** what is written on the buttons, for each make */
const INK = {
  nintendo: { a: 'A', b: 'B', x: 'X', y: 'Y', l: 'L', r: 'R', zl: 'ZL', zr: 'ZR', minus: '−', plus: '+' },
  xbox: { a: 'A', b: 'B', x: 'X', y: 'Y', l: 'LB', r: 'RB', zl: 'LT', zr: 'RT', minus: 'View', plus: 'Menu' },
  playstation: { a: '✕', b: '○', x: '□', y: '△', l: 'L1', r: 'R1', zl: 'L2', zr: 'R2', minus: 'Create', plus: 'Options' },
}; // prettier-ignore
const SAME = { up: '▲', down: '▼', left: '◀', right: '▶', ls: 'Left stick click', rs: 'Right stick click' };
let make = 'nintendo';
/** the id a browser gives a controller, or '' for a Switch 2 one */
export const madeBy = (id) =>
  (make = /054c|sony|dualsense|dualshock|playstation/i.test(id)
    ? 'playstation'
    : /045e|xbox|xinput|microsoft/i.test(id)
      ? 'xbox'
      : 'nintendo');
export const ink = (button) => INK[make][button] || SAME[button] || '';
/** the button that does this now, as it is written on the controller. '' if there is none */
export const padName = (m) => ink(Object.keys(pad).findLast((b) => pad[b] === m) || '');
// ---------- waiting for a button ----------
let asked = null;
export const ask = (f) => (asked = f);
export const asking = () => asked;
/** somebody is choosing a key right now: nobody else may take it */
export const choosing = { on: false };
