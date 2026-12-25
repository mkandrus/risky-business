// Playing with thumbs. The left half of the screen is a stick that appears where you touch, the right half turns the view, and four
// buttons sit under the right thumb. The hints on screen can be tapped too, so everything a key does is reachable.
import { T } from './tuning.js';
import { stick } from './controls.js';
import { ABILITIES } from './sim/abilities.js';
const CSS = `#touch{position:fixed;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;z-index:1}
#touch i{position:absolute;border-radius:50%;pointer-events:none;box-sizing:border-box}
#touch .base{border:3px solid #fff1d6aa;opacity:0;transition:opacity .15s}#touch .base.on{opacity:1}#touch .base.dash{border-color:#ffd56b}
#touch .nub{background:#fff1d6;opacity:0;transition:opacity .15s}#touch .nub.on{opacity:.9}
#touch button{position:absolute;display:grid;place-items:center;border:0;border-radius:50%;background:#1e1b45c4;color:#fffaf0;font:400 15px/1 var(--show),sans-serif;touch-action:none;padding:0;min-height:0;min-width:0;transform:none!important;box-shadow:inset 0 0 0 2.5px #fffaf0}
/* buttons everywhere else are painted slabs. Stretched over a circle, those look like hands */
#touch button::before,#touch button::after{display:none}
#touch button.on{background:#f2552c}
#touch .act{right:26px;bottom:34px;width:104px;height:104px;font-size:20px}
#touch .jump{right:146px;bottom:26px;width:74px;height:74px}
#touch .slide{right:34px;bottom:152px;width:64px;height:64px}
#touch .lob{right:118px;bottom:118px;width:56px;height:56px;font-size:14px}
#touch .trick{right:112px;bottom:112px;width:76px;height:76px;font-size:14px;background:#ffd56b;color:#1e1b45}#touch [hidden]{display:none}
#touch .sig{right:26px;bottom:226px;width:76px;height:76px;font-size:34px;background:#ffd56b;color:#1e1b45}#touch .sig.lit{background:#f2552c;color:#fff1d6}
#touch .side{right:112px;bottom:186px;width:52px;height:52px;font-size:14px}
body.touch #hud{z-index:2}body.touch #hint{bottom:auto;top:20px}body.touch #hint div:has(kbd){pointer-events:auto;cursor:pointer}`;
const KEYS = { Space: 'Act', Click: 'Act', Shift: 'Space', Sig: 'KeyR' };
/** g() is the game of this moment: travelling makes a new one */
export function touchControls(g, ui, start) {
  const css = document.createElement('style');
  css.textContent = CSS;
  document.head.append(css);
  document.body.classList.add('touch');
  const el = document.createElement('div');
  el.id = 'touch';
  el.innerHTML = `<i class="base"></i><i class="nub"></i><button class="act" aria-label="Throw or catch">Throw</button><button class="jump">Jump</button><button class="slide">Slide</button><button class="lob">Arc</button><button class="trick" hidden></button><button class="sig" aria-label="Signature move" hidden>★</button><button class="side" aria-label="Look over the other shoulder">Side</button>`;
  document.querySelector('#ui').before(el);
  const q = (s) => el.querySelector(s),
    base = q('.base'),
    nub = q('.nub');
  let run = null,
    look = null;
  const place = (e, x, y, r) => {
    e.style.cssText = `left:${x - r}px;top:${y - r}px;width:${r * 2}px;height:${r * 2}px`;
  };
  const drop = () => {
    run = null;
    base.classList.remove('on', 'dash');
    nub.classList.remove('on');
    const G = g();
    if (G) {
      G.touchRun = null;
      G.keys.sprint = 0;
    }
  };
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault(); // or the browser plays a mouse click afterwards
    start();
    const G = g();
    if (e.target.tagName === 'BUTTON' || !G) return;
    if (G.mode === 'replay') return G.press({ code: 'Act' });
    if (e.clientX < innerWidth * 0.45 && !run) {
      run = { id: e.pointerId, x: e.clientX, y: e.clientY };
      place(base, run.x, run.y, T.look.thumb);
      place(nub, run.x, run.y, 24);
      base.classList.add('on');
      nub.classList.add('on');
    } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    const G = g();
    if (!G) return;
    if (run?.id === e.pointerId) {
      const R = T.look.thumb;
      let dx = e.clientX - run.x,
        dy = e.clientY - run.y;
      const l = Math.hypot(dx, dy),
        far = R * 1.45;
      if (l > far) {
        // the stick follows a thumb that wanders off
        run.x += dx * (1 - far / l);
        run.y += dy * (1 - far / l);
        dx *= far / l;
        dy *= far / l;
        place(base, run.x, run.y, R);
      }
      place(nub, run.x + dx, run.y + dy, 24);
      const [x, y] = stick(dx / R, dy / R, T.look.runCurve, 0.12, 0.95);
      G.touchRun = { x, z: -y };
      G.keys.sprint = l > R * 1.25 ? 1 : 0;
      base.classList.toggle('dash', l > R * 1.25);
    } else if (look?.id === e.pointerId) {
      const k = T.look.touch / T.look.mouse;
      G.turnCam((e.clientX - look.x) * k, (e.clientY - look.y) * k, 'touch');
      look.x = e.clientX;
      look.y = e.clientY;
    }
  });
  const up = (e) => {
    if (run?.id === e.pointerId) drop();
    if (look?.id === e.pointerId) look = null;
  };
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, up);
  const button = (s, on, off) => {
    const b = q(s);
    let drag = null;
    b.addEventListener('pointerdown', (e) => {
      b.setPointerCapture(e.pointerId);
      b.classList.add('on');
      drag = { x: e.clientX, y: e.clientY };
      on(g());
    });
    // a thumb that holds the ball can also aim: dragging from the button turns the view
    b.addEventListener('pointermove', (e) => {
      if (!drag || s !== '.act') return;
      const k = T.look.touch / T.look.mouse;
      g()?.turnCam((e.clientX - drag.x) * k, (e.clientY - drag.y) * k, 'touch');
      drag = { x: e.clientX, y: e.clientY };
    });
    for (const n of ['pointerup', 'pointercancel'])
      b.addEventListener(n, () => {
        if (!drag) return;
        drag = null;
        b.classList.remove('on');
        off(g());
      });
  };
  button(
    '.act',
    (G) => ((G.keys.mouse = 1), G.press({ code: 'Act' })),
    (G) => ((G.keys.mouse = 0), G.unpress({ code: 'Act' })),
  );
  button(
    '.jump',
    (G) => G.press({ code: 'Space' }),
    (G) => G.unpress({ code: 'Space' }),
  );
  button(
    '.slide',
    (G) => (G.keys.slide = 1),
    (G) => (G.keys.slide = 0),
  );
  button(
    '.lob',
    (G) => G.press({ code: 'KeyX' }),
    () => {},
  );
  button(
    '.trick',
    (G) => (G.keys.KeyF = 1),
    (G) => (G.keys.KeyF = 0),
  );
  button(
    '.sig',
    (G) => ((G.keys.KeyR = 1), G.press({ code: 'KeyR' })),
    (G) => (G.keys.KeyR = 0),
  );
  button(
    '.side',
    (G) => G.press({ code: 'Shoulder' }),
    () => {},
  );
  // the hints are buttons
  const tap = (e) => {
    const k = e.target.closest?.('div')?.querySelector('kbd')?.textContent,
      G = g();
    if (!k || !G) return;
    e.preventDefault();
    const code = KEYS[k] || (k.length === 1 ? 'Key' + k : k);
    G.keys[code] = 1;
    G.press({ code });
    addEventListener('pointerup', () => ((G.keys[code] = 0), G.unpress({ code })), { once: true });
  };
  for (const s of ['#hint', '#chase', '#task', '#ask']) {
    const e = document.querySelector(s);
    if (e) {
      e.style.pointerEvents = 'auto';
      e.addEventListener('pointerdown', tap);
    }
  }
  /** once a frame: only there while you play */
  return () => {
    const G = g(),
      on = G && ['play', 'replay', 'crank'].includes(G.mode) && !ui.open;
    if (el.hidden === on) {
      el.hidden = !on;
      if (!on) drop();
    }
    if (on) {
      const c =
        G.charge >= 0 ? 'Let go' : G.me.st === 'fly' || G.me.st === 'loose' ? 'Catch' : G.editing ? 'Pick' : 'Throw';
      const b = q('.act');
      if (b.textContent !== c) b.textContent = c;
      // the ball's trick takes the place of the arc while it flies, if it has one
      const t = q('.trick'),
        kind = G.me.st === 'fly' ? G.me.b.kind : 0;
      if (t.hidden === !!kind) {
        t.hidden = !kind;
        q('.lob').hidden = !!kind;
        if (kind) t.textContent = ABILITIES[kind].name;
        else G.keys.KeyF = 0;
      }
      // the signature move: with a full meter and the ball in hand (lit once it is ready), and while it does something in the air
      const S = q('.sig'),
        p = G.me.p,
        B = G.me.b,
        can = G.me.st === 'hand' ? p.meter >= 1 : G.me.st === 'fly' && (B.sigR > 0 || B.sig > 0);
      if (S.hidden === can) {
        S.hidden = !can;
        if (!can) G.keys.KeyR = 0;
      }
      S.classList.toggle('lit', !!p.sigOn);
    }
  };
}
