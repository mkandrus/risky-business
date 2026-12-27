// Standing somebody up in the town to be looked at: the select screen's half that is not the page (that is select.js).
//
//   openSelect(game, { first, done })    first: no way back.   done(person) after the pick, or done(null)
//       start: the id to stand there first.   online: table: { room, who, onMore, onLook, onPick, onChange, onStart, onRoom, onCopy, onBack }. Then picking does not leave: call .close() (table.js)
//   openExtras(game, { made, done })    everybody people made (characters.js). done(person), done('new'), or done(null)
//   openMaker(game, { done, fresh })    fresh: somebody new, also when you have made somebody. Otherwise make your own person (maker.js). Kept in save.me, played as 'me'
//   become(game, person)     you are this person now, and the others in the street are others
//   stageCam(game, cam, rdt)             called by camera.js while game.stage is set
import { sigsound } from '../sigsound.js';
import { THREE, G } from '../render.js';
import { L } from '../paint/light.js';
import * as Snd from '../audio.js';
import { damp, lerp, angleDiff } from '../util.js';
import { CAST, LINE, FAMILIES, SIGS, others, personOf, mine, setMine } from '../cast/index.js';
import { clean, person, roll, fromTheirs, seen, own, HAVE, WAYS } from '../cast/mine.js';
import { setOwn } from '../net/cast.js';
import { everybody, remember, be, newId } from '../characters.js';
import { el, from } from './el.js';
import { capsule } from './shapes.js';
import { maker } from './maker.js';
import { Figure, portrait, piece, film, sketch, bodyReady, ALONE } from './figure.js';
import { select } from './select.js';
import { callout } from './shout.js';
import { camera } from '../camera.js';
const HEAD = new THREE.Vector3();
const FACE = -0.05, // how far they are turned on average: the poses turn them a little already
  BEHIND = 0.75; // metres from their back to the curtain. The painted wall in Valparaiso is not far behind that
export function become(g, p) {
  const u = g.you,
    rest = g.kids.filter((k) => k !== u);
  g.scoutDrop?.(); // a shot somebody showed the person you were
  u.be(p);
  g.save.who = p.id;
  // whoever you are now cannot also be standing in the street
  others(p.id, rest.length).forEach((q, i) => rest[i].be(q));
  g.persist();
}
/** the person this save made, ready to be played. For every new street, and after every change */
export function ownPerson(save) {
  const me = clean(save.me);
  setMine(me && person(me));
  setOwn(mine);
}
/** the first place near the start with the sun on somebody's face and room to stand: the face is what is chosen here */
function sunny(g) {
  const { start, spots = [] } = g.cf,
    [x, z] = start[0],
    s = G.sun.value,
    ring = [2, 4, 6].flatMap((r) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [x + r * Math.sin(i * 0.785), z + r * Math.cos(i * 0.785)])), // prettier-ignore
    free = ([x, z]) => {
      const y = g.phys.ground(x, 1, z, g.phys.now, 'crew') || 0;
      return (
        Math.abs(y) < 0.4 &&
        g.phys.near(x, y + 1, z, g.phys.now, 'crew').d > 0.6 &&
        [0.5, 1.1, 1.7].every((h) => g.phys.ray(x, y + h, z, s.x, s.y, s.z, 60, g.phys.now, 0, 'crew') >= 60)
      );
    };
  return g.cf.lamp ? start[0] : [start[0], ...spots, ...ring].find(free) || start[0];
}
/**
 * Clear a place in the street for one person: a curtain behind them, a light, nobody else in the picture.
 * { s: g.stage, tint(person), put(figure or null), down() }
 */
function raise(g) {
  const u = g.you,
    [x, z] = sunny(g),
    // they look into the light: the sun comes over the camera's left shoulder, in every town. What is behind them hides behind the
    // curtain, and what is in front is left out, so any direction will do
    from = Math.atan2(G.sun.value.x, G.sun.value.z) + 0.24,
    to = [Math.sin(from), Math.cos(from)],
    yaw = Math.atan2(to[0], to[1]),
    was = { mode: g.mode, x: u.a.pos.x, y: u.a.pos.y, z: u.a.pos.z, yaw: u.a.yaw };
  camera.yield();
  g.cancel();
  g.input = null;
  g.mode = 'title'; // nobody walks, nothing is thrown
  // right behind them hangs a round curtain, in two layers. The first squares what is behind it: dark things sink into the evening, and
  // what is lit (a window, the painted steps, sun on the ground) comes through. The second is a thin veil a little in their colour. One
  // more lies on the floor
  const veil = (opacity) =>
      new THREE.MeshBasicMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        opacity,
        depthWrite: false,
        fog: false,
      }),
    floor = g.phys.ground(x, 1, z, g.phys.now, 'crew') || 0,
    set = new THREE.Group(),
    curtain = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 9, 64, 1, true, -Math.PI / 2, Math.PI), veil(0.78)),
    dusk = new THREE.Mesh(curtain.geometry, veil(1)),
    shade = new THREE.Mesh(new THREE.CircleGeometry(1, 64), veil(0.32));
  Object.assign(dusk.material, {
    blending: THREE.CustomBlending,
    blendSrc: THREE.DstColorFactor,
    blendDst: THREE.ZeroFactor,
  });
  dusk.material.color.setRGB(1.5, 1.2, 2.1);
  curtain.scale.set(4.6, 1, BEHIND);
  dusk.scale.set(4.65, 1, BEHIND + 0.03);
  shade.scale.set(4.6, 9, 1);
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.012;
  dusk.renderOrder = 49;
  curtain.renderOrder = shade.renderOrder = 50; // after everything see-through in the town, such as the paintings on its walls
  set.add(dusk, curtain, shade);
  set.position.set(x, floor, z);
  set.rotation.y = yaw + Math.PI;
  set.name = 'curtain';
  g.R.scene.add(set);
  const light = g.cf.lamp && lamp(g, g.cf.lamp);
  g.R.cam.layers.enable(ALONE);
  g.R.sharpen(true);
  // the shade from straight above is made for cars and benches: its picture is far too coarse for a throat this close
  const edge = L.uEdge.value,
    under = edge.w;
  edge.w = 0;
  const tint = (p) => {
    // ink(): the colour as it is seen, after the renderer's finish
    const c = g.R.ink('#' + new THREE.Color('#120f2e').lerp(new THREE.Color(p.colour), 0.1).getHexString());
    curtain.material.color.copy(c);
    shade.material.color.copy(c);
  };
  const s = (g.stage = { x, z, to, yaw, y: floor, a: FACE, still: 0, picked: 0, near: g.R.cam.near });
  // nobody from the street is in the picture, you included: who stands here is a figure of their own (figure.js)
  const seen = new Map(g.kids.map((k) => [k, [k.a.root.visible, k.ball.visible]]));
  g.kids.forEach((k) => (k.a.root.visible = k.ball.visible = false));
  g.ui.hud(false);
  return {
    s,
    tint,
    put(f) {
      s.figure?.root.removeFromParent();
      s.figure = f;
      if (f) g.R.scene.add(f.root);
    },
    down() {
      g.R.scene.remove(set);
      g.R.cam.layers.disable(ALONE);
      g.R.sharpen(false);
      edge.w = under;
      light?.removeFromParent();
      for (const m of [dusk, curtain, shade, light].filter(Boolean)) m.geometry.dispose(), m.material.dispose();
      g.R.cam.near = s.near;
      g.stage = null;
      u.a.pos.set(was.x, was.y, was.z);
      u.a.yaw = u.a.face = was.yaw;
      // in a room people come and go meanwhile
      g.kids.forEach((k) => ([k.a.root.visible, k.ball.visible] = seen.get(k) || [true, true]));
      g.mode = was.mode;
      if (was.mode === 'play') g.ui.hud(true);
    },
  };
}
export function openSelect(g, o = {}) {
  const { first = false, done, table } = o,
    list = mine ? [...LINE, mine] : LINE,
    tabs = FAMILIES.map((f) => ({ ...f, cast: mine ? [...f.cast, mine] : f.cast })),
    P = raise(g),
    { s, tint } = P;
  const figures = new Map(),
    make = (p) => {
      let f = figures.get(p.id);
      if (!f) figures.set(p.id, (f = new Figure(g.R, p, CAST.indexOf(p) % 2 ? 'cool' : 'show')));
      return f;
    },
    stand = (p) => {
      P.put(p && make(p));
      s.turn = 0.5; // they swing in
    };
  // whoever you picked before, or the first one in the list
  let now = list.find((p) => p.id === (o.start || table?.who || g.save.who)) || LINE[0];
  tint(now);
  const leave = (p, on) => {
    clearInterval(warm);
    clearTimeout(late);
    figures.forEach((f) => f.dispose());
    P.down();
    if (p) become(g, p);
    if (on) return on();
    g.closeSheet();
    done?.(p);
  };
  const make1 = (fresh) => openMaker(g, { fresh, done: (p) => (p ? (g.closeSheet(), done?.(p)) : openSelect(g, o)) });
  let swapped = 0,
    late = 0;
  const films = new Map();
  const S = select({
    ...table,
    cast: list,
    tabs,
    who: now.id,
    // their own body throwing, as soon as it is filmed
    sketch: (p) => Object.defineProperty(sketch(p), 'film', { get: () => films.get(p.id) }),
    onLook: (p) => {
      clearTimeout(late);
      if (p !== now) Snd.sfx.tick();
      now = p;
      tint(p);
      table?.onLook(p);
      swapped = performance.now();
      if (figures.has(p.id)) return stand(p);
      // flicking on past somebody who is not built yet: the page follows at once, the body when you stop
      stand(null);
      late = setTimeout(stand, 70, p);
    },
    onTurn: (d) => {
      g.stage.a += d;
      g.stage.still = 2.5;
    },
    onPick: (p) => {
      clearTimeout(late);
      if (s.figure?.person !== p) stand(p);
      s.picked = 1;
      // their signature throw: the body, the sound and the name over the head
      s.figure.throwNow();
      sigsound(p.sig, 'throw', { dist: 0, pan: 0 });
      s.name = callout(p.sigName || SIGS[p.sig], p.colour, { secs: 1.3 });
      table?.onPick(p);
      setTimeout(() => {
        if (!table) return leave(p);
        s.picked = 0;
        if (s.figure) s.figure.thrown = null;
      }, 1700);
    },
    onBack: table ? table.onBack : first ? null : () => leave(null),
    // your own person: a way there from here, and back again
    onMake: table ? table.onMake && (() => leave(null, table.onMake)) : () => leave(null, make1),
    onMore: table
      ? table.onMore && (() => leave(null, table.onMore))
      : () =>
          leave(null, () =>
            openExtras(g, {
              done: (p) => (p === 'new' ? make1(true) : openSelect(g, p ? { ...o, start: p.id } : o)),
            }),
          ),
  });
  const e = g.openSheet('<div></div>');
  e.replaceChildren(S.root);
  S.start();
  // everybody is built while you look at somebody, the neighbours first, and has their picture taken. After that nothing runs
  let ready = false;
  bodyReady.then((ok) => (ready = ok));
  const shown = new Set(),
    warm = setInterval(() => {
      if (!ready || s.picked || performance.now() - swapped < 180) return;
      const vis = S.visible || list,
        vi = Math.max(0, vis.indexOf(now)),
        vn = vis.length,
        nearVis = [...vis.keys()].sort((a, b) => far(a, vi, vn) - far(b, vi, vn)).map((k) => vis[k]),
        near = [...nearVis, ...list.filter((p) => !vis.includes(p))],
        face = near.find((p) => !shown.has(p.id)),
        move = near.find((p) => !films.has(p.id));
      // whoever stands there throws first, then the faces, then the other throws
      if (move === now || (move && !face)) films.set(move.id, film(g.R, make(move)));
      else if (face) {
        shown.add(face.id);
        const k = keyOf(face);
        if (!album.has(k)) album.set(k, portrait(g.R, make(face)));
        S.portrait(face.id, copyOf(album.get(k)));
      } else clearInterval(warm);
    }, 60);
  /** put it away without picking */
  S.close = () => g.stage === s && leave(null);
  return S;
}
/** make your own person, or change them. done(person), or done(null) when they went back */
/** room: made while others wait. Who you are in the street does not change yet.
 *  What is half done is kept in save.draft, so a page that closes or a game that begins takes nothing away */
export function openMaker(g, { done, room, fresh } = {}) {
  const P = raise(g),
    { s } = P,
    had = fresh ? null : g.save.me,
    draft = g.save.draft?.uid === had?.uid ? g.save.draft : null, // half made last time: this one, or somebody new
    start = clean(draft) || clean(had) || (!fresh && fromTheirs(g.save.look)) || roll();
  // whoever you play now: you have seen that one too
  if (!had && !draft) start.sig = personOf(g.save.who).sig;
  const moves = seen({ seen: [...(g.save.seen || []), personOf(g.save.who).sig, start.sig] });
  let me = start,
    touched = !!draft,
    late = 0,
    part = 'shape',
    reel = null,
    ready = false;
  const fig = (m) => new Figure(g.R, person(m), 'cool'),
    stand = (m, turn) => {
      const p = person(m),
        old = s.figure;
      P.tint(p);
      if (old && old.left === (p.hand === 'left')) return old.dress(p);
      P.put(fig(m));
      old?.dispose();
      s.turn = turn;
    };
  s.maker = true;
  stand(me, 0.5);
  const model = fig(me), // who tries everything on for the pictures
    look = () => Object.defineProperty(sketch(person(me)), 'film', { get: () => reel });
  const M = maker({
    me,
    moves,
    sketch: look,
    onChange(m, what) {
      const as = JSON.stringify(person(m).look);
      if (as !== JSON.stringify(person(me).look)) (reel = null), (late = performance.now() + 700);
      me = m;
      touched = true;
      g.save.draft = { ...clean(m), uid: had?.uid };
      g.persist();
      if (what !== 'name' && what !== 'stats' && what !== 'move') stand(me, 0);
      if (what === 'move') {
        s.figure.throwNow();
        sigsound(me.sig, 'throw', { dist: 0, pan: 0, vol: 0.6 });
        clearTimeout(s.rest);
        s.rest = setTimeout(() => s.figure && (s.figure.thrown = null), 1500);
      } else if (what !== 'name') Snd.sfx.tick();
    },
    onTurn: (d) => {
      s.a += d;
      s.still = 2.5;
    },
    wants: (p) => {
      part = p;
      s.head = p === 'shape' || p === 'hair';
    },
    onDone(m) {
      keep(m);
      leave(mine);
    },
    onBack: () => {
      // changes to somebody who is there already are off. Somebody new waits for you to come back
      if (had) delete g.save.draft;
      g.persist();
      leave(null);
    },
  });
  const e = g.openSheet('<div></div>');
  e.replaceChildren(M.root);
  M.start();
  bodyReady.then((ok) => (ready = ok));
  // the pictures on the left: your own head with every shape and every haircut, and the pieces as they hang in the shop
  const taken = new Map(),
    first = (slot, id, a, b) => {
      const [x, y] = own(slot, id);
      return { [slot]: id, [a]: x, ...(y && { [b]: y }) };
    },
    work = setInterval(() => {
      if (!ready || performance.now() < late) return;
      for (const p of [part, 'shape', 'hair', 'top', 'bottom', 'shoes'].filter((k) => HAVE[k]))
        for (const id of HAVE[p]) {
          const head = p === 'shape' || p === 'hair',
            key = head ? [me.skin, me.hairCol, p === 'hair' && me.shape, me.eyes, me.nose, me.mouth].join() : 'shop'; // prettier-ignore
          if (taken.get(p + id) === key) continue;
          taken.set(p + id, key);
          // a face by itself: long hair would hide its shape
          const on = head
            ? { hair: 'comb', [p]: id }
            : p === 'shoes'
              ? { shoes: id, shoeA: WAYS[0][0], shoeB: WAYS[0][1], bottom: 'crop', botA: '#2f2b38' }
              : p === 'top'
                ? first(p, id, 'topA', 'topB')
                : { ...first(p, id, 'botA', 'botB'), top: 'short', topA: '#fff1d6' };
          model.dress(person({ ...me, ...on }));
          return M.picture(p, id, piece(g.R, model, p));
        }
      if (!reel) {
        model.dress(person(me));
        reel = film(g.R, model);
        M.refilm();
      }
    }, 40),
    keep = (m) => {
      // with another name it is somebody else, and the old one stays on the list
      remember(g.save, m, had && clean(had).name === clean(m).name ? had.uid : newId()).then(() => g.persist());
      delete g.save.draft;
      ownPerson(g.save);
      g.persist();
    },
    leave = (p, quiet) => {
      clearInterval(work);
      clearTimeout(s.rest);
      s.figure?.dispose();
      model.dispose();
      P.down();
      if (p && !room) become(g, p);
      if (!quiet) done?.(p);
    };
  /** put it away, because the game begins or the room is gone. Whoever stands there is who you made: true if there is somebody */
  M.close = () => {
    if (g.stage !== s) return false;
    if (touched) keep(me);
    leave(null, true);
    return touched;
  };
  return M;
}
/** everybody people made, on any phone or computer that plays on this server */
export function openExtras(g, { done, made = [] } = {}) {
  let stop = null,
    open = true;
  const grid = el('ul'),
    told = el('p', { role: 'status' }, 'Looking for them'),
    leave = (p) => {
      open = false;
      stop?.();
      done?.(p);
    },
    root = el(
      'div.extras',
      {},
      el('h2', {}, 'Additional characters'),
      told,
      grid,
      el(
        'div.go',
        {},
        el('button.hot', { type: 'button', data: { fresh: '' }, onclick: () => leave('new') }, 'New character'),
        el('button.txt', { type: 'button', data: { back: '' }, onclick: () => leave(null) }, 'Back'),
      ),
    ),
    e = g.openSheet('<div></div>');
  e.replaceChildren(root);
  root.querySelector('button').focus({ preventScroll: true });
  everybody(g.save, made).then((l) => {
    if (!open) return;
    g.persist();
    told.textContent = l.length ? '' : 'Nobody has made one yet.';
    told.hidden = !!l.length;
    const at = new Map();
    for (const q of l) {
      const p = person(q.me),
        f = el('span.face', { 'aria-hidden': 'true', style: { '--c': p.colour } }, from(capsule([p.colour, p.colour]))),
        b = el(
          'button',
          {
            type: 'button',
            data: { uid: q.uid },
            'aria-current': String(q.uid === g.save.me?.uid),
            onclick: () => {
              be(g.save, q);
              delete g.save.draft;
              ownPerson(g.save);
              g.persist();
              leave(mine);
            },
          },
          f,
          el('span.nm', {}, p.name),
        );
      grid.append(el('li', {}, b));
      at.set(p, f);
    }
    stop = faces(g, [...at.keys()], (p, make) => {
      at.get(p).classList.add('drawn');
      at.get(p).replaceChildren(make());
    });
  });
  return {
    /** put it away. false: nobody was made */
    close() {
      open = false;
      stop?.();
      return false;
    },
  };
}
/** faces already drawn: they look the same everywhere. Somebody made by hand goes by what they are made of */
const album = new Map(),
  keyOf = (p) => (CAST.includes(p) ? p.id : JSON.stringify(p.look)),
  copyOf = (c) => {
    const d = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height });
    d.getContext('2d').drawImage(c, 0, 0);
    return d;
  };
/**
 * Pictures of faces for a page that is not the select screen: got(p, make) for every one, now or as soon as it is drawn. make() gives a
 * new canvas each time. Returns a function that stops it
 */
export function faces(g, people, got) {
  const late = people.filter((p) => {
    const c = album.get(keyOf(p));
    if (c) got(p, () => copyOf(c));
    return !c;
  });
  if (!late.length) return () => {};
  let ready = false;
  bodyReady.then((ok) => (ready = ok));
  const t = setInterval(() => {
    if (!ready) return;
    const p = late.shift();
    if (!p) return clearInterval(t);
    const f = new Figure(g.R, p, 'cool'),
      c = portrait(g.R, f);
    f.dispose();
    album.set(keyOf(p), c);
    got(p, () => copyOf(c));
  }, 60);
  return () => clearInterval(t);
}
/** somebody is home: a warm pane on a real window of the town. P: three of its corners, bottom left, bottom right, top left */
export function lamp(g, P) {
  const [a, b, c] = P.map((p) => new THREE.Vector3(...p)),
    at = (u, v) => a.clone().addScaledVector(b.clone().sub(a), u).addScaledVector(c.clone().sub(a), v),
    geo = new THREE.BufferGeometry(),
    XY = [],
    COL = [];
  // light above, a deeper tone below a slanting edge, as on everything painted here
  for (const [q, colour] of [
    [
      [
        [0, 0.45],
        [1, 0.3],
        [1, 1],
        [0, 1],
      ],
      '#ffe29a',
    ],
    [
      [
        [0, 0],
        [1, 0],
        [1, 0.3],
        [0, 0.45],
      ],
      '#ffb347',
    ],
  ]) {
    // prettier-ignore
    const k = g.R.ink(colour);
    for (const i of [0, 1, 2, 0, 2, 3]) XY.push(...at(...q[i])), COL.push(k.r, k.g, k.b);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(XY, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(COL, 3));
  const m = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  );
  m.renderOrder = 51; // in front of the curtain, though it hangs behind it
  g.R.scene.add(m);
  return m;
}
/** steps from one person to another in a list that goes round */
const far = (a, b, n) => Math.min((a - b + n) % n, (b - a + n) % n);
export function stageCam(g, c, rdt) {
  const s = g.stage,
    tall = innerHeight > innerWidth,
    fov = tall ? 50 : 30,
    low = tall && s.maker && innerHeight <= 740, // less street above the paper: the same line as in select.css
    f = s.figure,
    // one scale for all grown-ups: the tallest just fits from hat to shoes, and towers. Only children are shown closer, and stay small
    size = (s.size = damp(s.size ?? 1, (f?.height || 1.8) < 1.35 ? 0.7 : 1, 14, rdt)),
    // choosing a face or a haircut: up close
    k = (s.close = damp(s.close ?? 0, s.head && !s.picked ? 1 : 0, 7, rdt)),
    span = lerp((low ? 7.2 : tall ? 5.6 : 2.26) * size, low ? 2.3 : tall ? 1.75 : 0.86, k),
    d = span / 2 / Math.tan((fov * Math.PI) / 360),
    y = lerp(1.03 * size, (f?.height || 1.74) * 0.915, k);
  s.still = Math.max(0, s.still - rdt);
  if (s.picked) s.a -= angleDiff(0, s.a) * (1 - Math.exp(-9 * rdt));
  else if (!s.still && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    // a slow swing to both sides, so the face is always there. Dragging goes all the way round
    s.t = (s.t || 0) + rdt;
    s.a += angleDiff(s.a, FACE + Math.sin(s.t * 0.6) * 0.32) * (1 - Math.exp(-1.6 * rdt));
  }
  s.turn = damp(s.turn || 0, 0, 11, rdt);
  if (f) {
    f.root.position.set(s.x, s.y, s.z);
    f.root.rotation.y = s.yaw + s.a + s.turn;
    f.update(rdt);
  }
  // after the pick a step back, and a look higher: the name of the move goes over the head, not across the face
  const near = (s.back = damp(s.back ?? 1, s.picked ? 1.25 : 1, 12, rdt));
  c.near = Math.max(0.1, d * near - 1.3); // whatever stands between them and the camera is left out
  c.position.set(s.x + s.to[0] * d * near, s.y + y + 0.15 * (1 - k), s.z + s.to[1] * d * near);
  // the person stands between the names and the numbers, or above them on a phone
  const half = span / 2,
    side = tall ? 0 : half * c.aspect * 0.09,
    up = tall ? half * (low ? 0.54 : 0.42) : s.picked ? -0.27 * size : 0;
  c.lookAt(s.x + s.to[1] * side, s.y + y - up, s.z - s.to[0] * side);
  g.R.setLens(fov, 0);
  g.R.u.uTape.value = 0;
  if (s.name) {
    c.updateMatrixWorld();
    HEAD.set(s.x, s.y + (f?.height || 1.74) + 0.12, s.z).project(c);
    s.name.put((HEAD.x * 0.5 + 0.5) * innerWidth, (0.5 - HEAD.y * 0.5) * innerHeight, innerHeight * 0.13);
  }
}
