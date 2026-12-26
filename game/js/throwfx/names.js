// The name of a signature throw, over the head of whoever throws it. UI's letters (ui/shout.js) in the player's colour, and for each
// move an entrance that does what the move does. It follows the head for a little over a second and keeps clear of the ball, of where
// the ball is going, of the cut-in and of other names.
//
// The letters are moved by the game's own clock, not by the browser's: a held picture holds them too, and one that turns out not to
// have happened online can be taken away.
import { THREE } from '../render.js';
import { clamp, lerp } from '../util.js';
import { shout } from '../ui/shout.js';
import { lift } from './ink.js';
const LIFE = 1.2,
  OUT = 0.16,
  HEAD = 0.05, // above the top of the head, m
  P = new THREE.Vector3(),
  D = new THREE.Vector3(),
  C = new THREE.Color(),
  INK = new THREE.Color('#1e1b45'),
  // where a letter stands when it is home: shout's own lift, twist and size
  HOME = 'translateY(var(--y)) rotate(var(--r)) scale(var(--k))',
  at = (o) =>
    typeof o === 'string' ? { transform: `${o} ${HOME}` } : { ...o, transform: `${o.transform || ''} ${HOME}` };
/** for letter i of n: [keyframes, length, delay, easing]. All home within 0.45 s, so there is time left to read */
const ENTER = {
  // comes in fast and leaning, and simply stops: every letter in the same instant, nothing settles
  freeze: (i, n) => [
    [
      at(`translateX(${5 + i * 1.4}em) skewX(24deg)`),
      { ...at('translateX(.05em) skewX(24deg)'), offset: 0.98 },
      at(''),
    ],
    0.17,
    0,
    'linear',
  ],
  // from a seed, past full size, the middle letters first
  giant: (i, n) => [
    [
      at({ opacity: 0, transform: 'scale(.1)' }),
      { ...at({ opacity: 1, transform: 'translateY(-.1em) scale(1.55)' }), offset: 0.7 },
      at('scale(1)'),
    ],
    0.4,
    Math.abs(i - (n - 1) / 2) * 0.025,
    'cubic-bezier(.3,0,.3,1)',
  ],
  // every letter starts in the place of its opposite, back to front, and they flip past each other
  swap: (i, n) => {
    const x = (n - 1 - 2 * i) * 0.7;
    return [
      [
        at(`translateX(${x}em) scaleX(-1)`),
        { ...at(`translateX(${x}em) scaleX(-1)`), offset: 0.25 },
        { ...at(`translate(${x / 2}em,${i % 2 ? 0.75 : -0.75}em) scale(.12,1.15)`), offset: 0.62 },
        at(''),
      ],
      0.42,
      0,
      'ease-in-out',
    ];
  },
  // shoots in stretched like a line, runs a little too far
  zip: (i) => [
    [
      at('translateX(-9em) scaleX(3.4)'),
      { ...at('translateX(.45em) scaleX(1.25)'), offset: 0.6 },
      { ...at('translateX(-.12em) scaleX(.9)'), offset: 0.82 },
      at(''),
    ],
    0.26,
    i * 0.022,
    'linear',
  ],
  // drops and bounces, each letter a little later than the one before
  pinball: (i) => [
    [
      { ...at({ opacity: 0, transform: 'translateY(-2.2em)' }), easing: 'ease-in' },
      { ...at('translateY(0) scale(1.2,.7)'), offset: 0.4, easing: 'ease-out' },
      { ...at('translateY(-.6em)'), offset: 0.62, easing: 'ease-in' },
      { ...at('translateY(0) scale(1.1,.85)'), offset: 0.82, easing: 'ease-out' },
      at(''),
    ],
    0.32,
    i * 0.02,
    'linear',
  ],
  // comes round a bend, one behind the other, each letter turned the way it travels
  steer: (i) => [
    [
      at({ opacity: 0, transform: 'translate(-4.6em,1.1em) rotate(-55deg)' }),
      { ...at({ opacity: 1, transform: 'translate(-3em,-.7em) rotate(-10deg)' }), offset: 0.35 },
      { ...at('translate(-1.2em,-.55em) rotate(32deg)'), offset: 0.68 },
      at(''),
    ],
    0.3,
    i * 0.028,
    'linear',
  ],
  // written from the last letter to the first, unwinding
  rewind: (i, n) => [
    [at({ opacity: 0, transform: 'rotate(300deg) scale(1.9)' }), at('')],
    0.24,
    (n - 1 - i) * 0.03,
    'ease-out',
  ],
  // kicked up from below, all at once
  volley: () => [
    [
      at({ opacity: 0, transform: 'translateY(2.2em) scale(.5,1.5)' }),
      { ...at({ opacity: 1, transform: 'translateY(-.45em) scale(1.2)' }), offset: 0.5 },
      { ...at('translateY(.1em) scale(1.1,.86)'), offset: 0.76 },
      at(''),
    ],
    0.3,
    0,
    'ease-out',
  ],
  // two thin halves drift together
  ghost: (i) => [
    [
      at({ opacity: 0, transform: `translate(${i % 2 ? 0.7 : -0.7}em,${i % 2 ? -0.5 : 0.5}em) scale(1.5)` }),
      at({ opacity: 1 }),
    ],
    0.42,
    0,
    'ease-out',
  ],
  // floats up from below, each at its own pace, a little too big, a little too small
  bubble: (i) => [
    [
      at({ opacity: 0, transform: `translate(${((i * 7) % 5) * 0.1 - 0.2}em,1.5em) scale(.3)` }),
      { ...at({ opacity: 1, transform: 'translateY(-.18em) scale(1.18)' }), offset: 0.7 },
      at(''),
    ],
    0.36 + ((i * 3) % 4) * 0.03,
    0,
    'ease-out',
  ],
  // thrown flat against something springy
  wall: (i) => [
    [
      at({ opacity: 0, transform: 'scale(3.2)' }),
      { ...at({ opacity: 1, transform: 'scale(1.5,.42)' }), offset: 0.45 },
      { ...at('scale(.8,1.4)'), offset: 0.65 },
      { ...at('scale(1.12,.86)'), offset: 0.83 },
      at(''),
    ],
    0.4,
    i * 0.01,
    'linear',
  ],
  // sucked into a point in the middle, then spat out again past full size
  portal: (i, n) => {
    const x = (n - 1) / 2 - i;
    return [
      [
        at({ opacity: 0, transform: `translateX(${x * -0.8}em) rotate(${x * 40}deg) scale(1.3)` }),
        { ...at({ opacity: 1, transform: `translateX(${x * 0.62}em) rotate(${x * -90}deg) scale(.12)` }), offset: 0.5 },
        { ...at(`translateX(${x * -0.22}em) scale(1.3)`), offset: 0.78 },
        at(''),
      ],
      0.42,
      0,
      'ease-in-out',
    ];
  },
  // swings in on a rope from high above, each letter a little behind the one before
  anchor: (i) => [
    [
      at({ opacity: 0, transform: 'translateY(-3em) rotate(80deg) translateY(3em)' }),
      { ...at({ opacity: 1, transform: 'translateY(-3em) rotate(-22deg) translateY(3em)' }), offset: 0.5 },
      { ...at('translateY(-3em) rotate(9deg) translateY(3em)'), offset: 0.78 },
      at(''),
    ],
    0.38,
    i * 0.012,
    'ease-in-out',
  ],
  // marches along one way, then turns a sharp corner into its place
  corner: (i) => [
    [
      at({ opacity: 0, transform: 'translate(-3.4em,-1.5em)' }),
      { ...at({ opacity: 1, transform: 'translate(0,-1.5em)' }), offset: 0.55 },
      at(''),
    ],
    0.32,
    i * 0.022,
    'linear',
  ],
  // arrives, and comes again twice, fainter and larger
  echo: (i) => [
    [
      at({ opacity: 0, transform: 'scale(.6)' }),
      { ...at({ opacity: 1, transform: 'scale(1)' }), offset: 0.22 },
      { ...at({ opacity: 0.2, transform: 'translateY(-.28em) scale(1.8)' }), offset: 0.46 },
      { ...at({ opacity: 1, transform: 'scale(.94)' }), offset: 0.52 },
      { ...at({ opacity: 0.4, transform: 'translateY(-.12em) scale(1.4)' }), offset: 0.76 },
      at('scale(1)'),
    ],
    0.45,
    i * 0.008,
    'linear',
  ],
  // rolls in along the ground
  roller: (i) => [[at('translateX(-5em) rotate(-560deg)'), at('')], 0.36, i * 0.016, 'cubic-bezier(.2,.5,.3,1)'],
};
const FADE = () => [[{ opacity: 0 }, { opacity: 1 }], 0.12, 0, 'linear'];
class Name {
  constructor() {
    this.root = document.createElement('div');
    this.root.className = 'signame';
    // above the street, below every screen and button
    this.root.style.cssText =
      'position:fixed;left:0;top:0;z-index:2;pointer-events:none;display:none;will-change:transform,opacity';
    document.body.append(this.root);
    this.run = [];
    this.t = LIFE;
    this.k = null;
    this.key = '';
    this.x = this.y = this.w = this.h = 0;
  }
  end() {
    this.t = Math.max(this.t, LIFE - OUT);
  }
  off() {
    this.k = null;
    this.t = LIFE;
    this.run.length = 0;
    this.root.style.display = 'none';
    this.root.textContent = '';
  }
}
export class Names {
  constructor(fx) {
    this.fx = fx;
    this.all = [];
  }
  /** how: which entrance. Another one for the same kid replaces it */
  say(k, text, how, colour, key = '') {
    let n = this.all.find((q) => q.k === k) || this.all.find((q) => !q.k);
    if (!n) this.all.push((n = new Name()));
    n.off();
    n.k = k;
    n.key = key;
    n.t = 0;
    n.fresh = true;
    n.moved = false;
    const color = lift(colour),
      deep = `#${C.set(color).lerp(INK, 0.8).getHexString()}`;
    n.root.innerHTML = shout(text, { color, deep }, { still: true });
    n.b = n.root.firstElementChild;
    // sized once, so the letters stay sharp
    n.len = [...text].length;
    const L = n.root.querySelectorAll('i');
    n.px = 0;
    L.forEach((e, i) => {
      const [frames, secs, wait, easing] = (this.fx.calm ? FADE : ENTER[how] || ENTER.volley)(i, L.length),
        a = e.animate(frames, { duration: secs * 1000, delay: wait * 1000, easing, fill: 'both' });
      a.pause();
      n.run.push(a);
    });
    return n;
  }
  drop(key) {
    for (const n of this.all) if (n.k && n.key === key) n.end();
  }
  /** how much is in the way of a name standing here. All in pixels, x is its middle, y its foot */
  cost(n, x, y) {
    const fx = this.fx,
      hw = n.w / 2 + 14 * fx.s,
      top = y - n.h - 12 * fx.s;
    let c = 0;
    const inside = (px, py, r) => px > x - hw - r && px < x + hw + r && py > top - r && py < y + r;
    if (n.k.ball && n.k.st !== 'hand') {
      // where it is, and where it will be by the time the name could be gone
      const big = n.k.ball.scale.x / (fx.R.cam.position.distanceTo(n.k.ball.position) * fx.px);
      for (let i = 0; i < 3; i++) {
        const b = n.k.b,
          t = i * OUT * 0.9,
          q = fx.spot(P.copy(n.k.ball.position).add(D.set(b.vx, b.vy, b.vz).multiplyScalar(t)));
        if (q.z > 0 && inside(q.x * fx.W, q.y * fx.H, Math.max((i ? 20 : 44) * fx.s, big + 8 * fx.s))) {
          c += 40;
          break;
        }
      }
    }
    // a hole in the air or an anchor is what the move is about: the name makes way for it as it does for the ball
    const s = fx.sig.now[n.k.slot],
      clear = (p, r) => {
        const q = fx.spot(P.copy(p));
        if (q.z > 0 && inside(q.x * fx.W, q.y * fx.H, r + 8 * fx.s)) c += 40;
      };
    for (const h of s.holes) if (h.shut < 0) clear(h.p, (h.z * 1.2) / (fx.R.cam.position.distanceTo(h.p) * fx.px));
    if (s.id === 'anchor') clear(s.at, 66 * fx.s);
    const way = fx.game.mode === 'play' && n.k.st === 'fly' ? fx.show.t[n.k.slot]?.way : null;
    for (let i = 0; way && i < way.length; i += 3) {
      const q = fx.spot(P.set(way[i], way[i + 1], way[i + 2]));
      if (q.z > 0 && inside(q.x * fx.W, q.y * fx.H, 16 * fx.s)) c += 5;
    }
    const e = fx.cut.e;
    if (e.on) {
      const q = fx.spot(P.copy(e.mesh.position)),
        o = fx.spot(P.copy(e.mesh.position).add(e.u.uU.value)),
        ew = Math.abs(o.x - q.x) * fx.W;
      const eh = ew * 0.27;
      if (Math.abs(q.x * fx.W - x) < ew + hw && Math.abs(q.y * fx.H - (y - n.h / 2)) < eh + n.h / 2) c += 7;
    }
    for (const o of this.all)
      if (o !== n && o.k && !o.fresh && Math.abs(o.x - x) < (o.w + n.w) / 2 && Math.abs(o.y - y) < (o.h + n.h) / 2)
        c += 12;
    return c;
  }
  update(dt) {
    const fx = this.fx;
    for (const n of this.all) {
      if (!n.k) continue;
      n.t += dt;
      // over, or whoever it belongs to is no longer here: they left the room, or we did
      if (n.t >= LIFE || !n.k.a || !fx.game.kids.includes(n.k)) {
        n.off();
        continue;
      }
      const a = n.k.a.pos,
        top = (n.k.p?.tall || 1.74) + HEAD,
        me = n.k === fx.me && fx.game.mode === 'play',
        q = fx.spot(P.set(a.x, a.y + top, a.z)),
        front = q.z > 0,
        far = fx.R.cam.position.distanceTo(P.set(a.x, a.y + top, a.z)),
        hx = front ? q.x * fx.W : fx.W / 2,
        hy = front ? q.y * fx.H : fx.H * 0.8;
      if (!n.px) {
        // as tall as the head up close, never too small to read across the street, never wider than the screen
        const most = (fx.W * 0.86) / (Math.max(4, n.len) * 0.74);
        n.px = Math.min(most, clamp(0.4 / (far * fx.px), 40, me ? 74 : 60) * fx.s * 1.35);
        n.b.style.fontSize = n.px.toFixed(1) + 'px';
        n.root.style.display = 'block';
        n.w = n.root.offsetWidth;
        n.h = n.root.offsetHeight;
      }
      // the best place over the head: higher if it must, sideways only so far that the head is still under it. Once chosen it stays,
      // unless the ball comes through it
      const hit = !n.fresh && n.t < LIFE - OUT && this.cost(n, n.x, n.y) >= 40;
      // it has been read by then: the ball goes first
      if (hit && n.t > 0.8 && !fx.sig.now[n.k.slot].holes.length) n.end();
      else if (n.fresh || hit) {
        let best = 1e9;
        for (let up = 0; up < 7; up++)
          for (let s = -1; s < 2; s++) {
            const dx = s * n.w * 0.26,
              dy = -10 * fx.s - up * n.h * 0.7,
              x = clamp(hx + dx, n.w / 2 + 10, fx.W - n.w / 2 - 10),
              y = clamp(hy + dy, n.h + 8, fx.H * 0.8),
              // never across the face
              face = Math.abs(x - hx) < n.w / 2 + 20 * fx.s && y > hy + 4 && y - n.h < hy + 80 * fx.s ? 9 : 0,
              c = this.cost(n, x, y) + face + up * 1.1 + Math.abs(s) * 0.8;
            if (c < best) {
              best = c;
              n.dx = dx;
              n.dy = dy;
            }
          }
      }
      const x = clamp(hx + n.dx, n.w / 2 + 10, fx.W - n.w / 2 - 10),
        y = clamp(hy + n.dy, n.h + 8, fx.H * 0.8),
        // a thrower who jumps across the square (swap, zip) takes the name along
        s = n.fresh ? 1 : 1 - Math.exp(-dt * (16 + Math.hypot(x - n.x, y - n.y) / fx.s));
      n.x = lerp(n.x, x, s);
      n.y = lerp(n.y, y, s);
      n.fresh = false;
      for (const r of n.run) r.currentTime = n.t * 1000;
      const z = clamp((LIFE - n.t) / OUT);
      n.root.style.opacity = z;
      n.root.style.transform = `translate(${(n.x - n.w / 2).toFixed(1)}px,${(n.y - n.h - (1 - z) * 12).toFixed(1)}px)`;
    }
  }
  dispose() {
    for (const n of this.all) n.root.remove();
    this.all.length = 0;
  }
}
