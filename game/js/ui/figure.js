// One person from the cast, standing to be looked at, and a small picture of their face. Both are drawn from cast/<id>.js.
//
//   const f = new Figure(R, person, 'show' or 'cool');  scene.add(f.root);  f.update(dt) each frame;  f.throwNow();  f.dispose()
//   lookOf(person)                    what they look like. Somebody who has no look yet borrows one, with a shirt in their own colour
//   sketch(person)                    the same person in a few flat colours, for the move window (demo.js)
//   piece(R, figure, 'top')           the same of what they wear, for the maker
//   portrait(R, figure, size)         a canvas with their head on it and nothing behind it
//   film(R, figure)                   the same body throwing, from the side: a few small pictures for the move window
// The poses are few and made by hand. The people in the street are moved by anim/, not by this.
import { THREE, G } from '../render.js';
import { makeBody, bodyReady } from '../body/body.js';
import { LOOKS, find, lookOf as whole } from '../body/wardrobe.js';
import { standIn } from '../cast/index.js';
import { BallMesh } from '../ball.js';
import { paint } from '../paint.js';
import { heightOf } from '../net/cast.js';
export { bodyReady };
/** the layer for what only the player's own camera sees */
export const ALONE = 5;
const A = Math.SQRT1_2,
  RAD = Math.PI / 180,
  Q = (x = 0, y = 0, z = 0, w = 1) => new THREE.Quaternion(x, y, z, w).normalize(),
  /** degrees about x, then y, then z of the parent */
  eu = (x = 0, y = 0, z = 0) => Q().setFromEuler(new THREE.Euler(x * RAD, y * RAD, z * RAD, 'ZYX')),
  ax = (x, y, z, d) => Q().setFromAxisAngle(new THREE.Vector3(x, y, z).normalize(), d * RAD),
  /** fingers: index, the other three, thumb */
  curl = (s, i, f, t) => {
    const k = s === 'L' ? 1 : -1;
    return {
      ['index1' + s]: ax(0, 0, -k, i),
      ['index2' + s]: ax(0, 0, -k, i * 1.15),
      ['fing1' + s]: ax(0, 0, -k, f),
      ['fing2' + s]: ax(0, 0, -k, f * 1.15),
      ['thumb1' + s]: ax(k * A, -A, 0, -k * t * 0.9).multiply(ax(0, k, 0, t * 0.5)),
      ['thumb2' + s]: ax(0, 0, -k, t * 0.5),
    };
  };
/** the same pose seen in a mirror */
const mirror = (p) => {
  const o = {};
  for (const k in p)
    if (k === 'at') o.at = [-p.at[0], p.at[1], p.at[2]];
    else {
      const q = p[k];
      o[k.replace(/[LR]$/, (s) => (s === 'L' ? 'R' : 'L'))] = Q(q.x, -q.y, -q.z, q.w);
    }
  return o;
};
// Every pose is for somebody who throws with the right hand; the others get it mirrored
const POSES = {
  // hip out, chin up, the ball held out on an open hand
  show: mirror({
    ...curl('R', 20, 28, 6),
    ...curl('L', 26, 34, 22),
    at: [-0.105, -0.03, 0],
    hips: eu(4, -10, -15),
    spine: eu(-9, 5, 17),
    chest: eu(-5, 6, 14),
    neck: eu(10, 4, -8),
    head: eu(-4, 8, -9),
    thighR: eu(-3, -4, 20),
    shinR: eu(5, 0, 1),
    footR: eu(-3, -8, -5),
    thighL: eu(-22, 34, 27),
    shinL: eu(33, 0, -6),
    footL: eu(-12, 16, -4),
    clavR: eu(0, 0, 3),
    clavL: eu(0, 0, 5),
    handL: ax(A, A, 0, 14),
    uparmL: Q(-0.009, 0.432, -0.3, 0.851),
    forearmL: Q(0.682, -0.009, 0.632, -0.368),
    uparmR: Q(0.315, 0.091, 0.112, 0.938),
    forearmR: Q(-0.226, 0.087, 0.023, 0.97),
  }),
  // a hand on the hip, the ball hanging ready
  cool: {
    ...curl('R', 38, 46, 20),
    ...curl('L', 30, 36, 14),
    at: [0.075, -0.02, 0],
    hips: eu(2, 10, 10),
    spine: eu(-3, -4, -12),
    chest: eu(-3, -6, -8),
    neck: eu(4, 2, 4),
    head: eu(-3, 4, 7),
    clavL: eu(0, 0, 6),
    clavR: eu(0, 0, -2),
    uparmL: Q(0.559, -0.309, -0.003, 0.769),
    forearmL: Q(-0.563, -0.56, -0.003, 0.608),
    uparmR: Q(0.136, 0.084, 0.321, 0.934),
    forearmR: Q(-0.309, -0.012, 0.05, 0.95),
    thighL: eu(-2, -4, -15),
    shinL: eu(4, 0, 0),
    footL: eu(-3, 4, 5),
    thighR: eu(-14, -24, -20),
    shinR: eu(22, 0, 2),
    footR: eu(-9, -10, 5),
  },
  wind: {
    ...curl('L', 24, 27, 8),
    ...curl('R', 40, 44, 26),
    hips: eu(0, -28, 0),
    spine: eu(-3, -10, -4),
    chest: eu(-6, -22, -6),
    head: eu(4, 45, 0),
    clavR: ax(0, 0, -1, 14),
    uparmR: eu(0, 42, 0).multiply(ax(0, 0, -1, 58)),
    forearmR: ax(0.2, 0.75, 0.65, 95),
    clavL: eu(0, -12, 6),
    uparmL: eu(0, -55, 0).multiply(ax(0, 0, 1, 40)),
    forearmL: ax(-A, -A, 0, 25),
    thighL: eu(-62, -10, 0),
    shinL: eu(58, 0, 0),
    footL: eu(12, 0, 0),
    thighR: eu(14, 20, 4),
    shinR: eu(16, 0, 0),
  },
  let: {
    ...curl('L', 60, 66, 30),
    ...curl('R', 12, 16, 4),
    at: [0, -0.05, 0.1],
    hips: eu(8, 20, 0),
    spine: eu(10, 10, 4),
    chest: eu(12, 22, 5),
    head: eu(-24, -30, 0),
    clavR: eu(0, 16, -12),
    uparmR: eu(-20, 70, 0).multiply(ax(0, 0, -1, 52)),
    forearmR: ax(-A, A, 0, 12),
    uparmL: eu(35, 0, 0).multiply(eu(0, 0, -20)),
    forearmL: ax(-A, -A, 0, 70),
    thighL: eu(-48, 0, 0),
    shinL: eu(42, 0, 0),
    thighR: eu(38, 0, 0),
    shinR: eu(28, 0, 0),
    footR: eu(28, 0, 0),
    toeR: eu(-32, 0, 0),
  },
};
/** a ball met with the foot, for the move window */
POSES.kick = {
  ...curl('L', 24, 30, 10),
  ...curl('R', 24, 30, 10),
  at: [0, -0.02, -0.06],
  hips: eu(-14, 14, 0),
  spine: eu(6, -8, 0),
  chest: eu(8, -10, 0),
  head: eu(8, -8, 0),
  uparmL: eu(-34, -30, 0).multiply(ax(0, 0, 1, 14)),
  forearmL: ax(-A, -A, 0, 34),
  uparmR: eu(30, 50, 0).multiply(ax(0, 0, -1, 16)),
  forearmR: ax(-A, A, 0, 30),
  thighL: eu(16, 0, 0),
  shinL: eu(8, 0, 0),
  thighR: eu(-66, 0, 0),
  shinR: eu(24, 0, 0),
  footR: eu(18, 0, 0),
};
const LEFT = Object.fromEntries(Object.entries(POSES).map(([k, p]) => [k, mirror(p)])),
  NONE = Q(),
  soft = (t) => ((t = Math.max(0, Math.min(1, t))), t * t * (3 - 2 * t)),
  tint = (c, k, to) => '#' + new THREE.Color(c).lerp(new THREE.Color(to), k).getHexString();

export function lookOf(p) {
  if (p.look?.body || p.look?.wear) return p.look;
  const l = LOOKS[standIn(p)] || LOOKS.you,
    main = p.colour;
  return {
    ...l,
    top: { ...l.top, colors: { ...l.top.colors, main, trim: tint(main, 0.35, '#1e1b45'), under: '#fff1d6' } },
  };
}
export function sketch(p) {
  const l = whole(lookOf(p)),
    of = (slot, it) => it && { ...find(slot, it.id).colors, ...it.colors },
    hat = of('hat', l.hat),
    phones = l.extra.find((e) => e.id === 'phones'),
    bald = l.hair.style === 'none';
  return {
    skin: l.skin.base,
    hair: bald ? '' : l.hair.color,
    tip: l.hair.tip,
    long: l.hair.length,
    legs: of('bottom', l.bottom).main,
    hat: hat && {
      main: hat.main,
      edge: hat.brim || hat.cuff || hat.main,
      peak: { cap: 1, capback: -1 }[l.hat.id] || 0,
    },
    phones: phones && of('extra', phones).main,
  };
}
// every haircut has its shine drawn on already. The paint's own gloss on top of that is pale patches, this close
let hair = null;
export class Figure {
  constructor(R, p, pose = 'show') {
    this.person = p;
    this.left = p.hand === 'left';
    this.height = heightOf(p);
    // a borrowed look is as tall as the game takes them to be
    this.body = makeBody({ ...lookOf(p), ...(!p.look?.body && { height: this.height }) });
    this.root = this.body.root;
    this.by = this.body.bones.by;
    hair ||= paint({ vertexColors: true, kind: 'hair', brush: 0, gloss: 0 });
    for (const m of this.root.children) if (m.name === 'hair') m.material = hair;
    this.rest = this.by.hips.position.clone();
    const [a, b] = [p.colour, tint(p.colour, 0.72, '#fff8e8')];
    this.ball = new BallMesh(R, {
      ...(p.ball || { seed: 7, kind: 'swirl', col: [a, b, '#fff8e8'], trait: 'true' }),
      scuffs: [],
    });
    this.ball.position.set(this.left ? -0.007 : 0.007, -0.092, 0.012); // in the palm
    this.t = Math.random() * 9;
    // the ball mirrors the street from a picture taken without it: it must not be in that picture while it reads it
    this.ball.layers.set(ALONE);
    this.thrown = null;
    this.idle = pose;
    this.by['hand' + (this.left ? 'L' : 'R')].add(this.ball);
    this.update(0);
  }
  throwNow() {
    this.thrown = 0;
  }
  /** other clothes, another face, the same body */
  dress(p) {
    this.person = p;
    this.body.set({ ...lookOf(p), ...(!p.look?.body && { height: this.height }) });
  }
  update(dt) {
    this.t += dt;
    const P = this.left ? LEFT : POSES,
      t = this.t,
      { bones, face } = this.body;
    const own = P[this.idle];
    let a = own,
      b = own,
      k = 0;
    if (this.thrown !== null) {
      const q = (this.thrown += dt);
      if (q < 0.34) [b, k] = [P.wind, soft(q / 0.3)];
      else if (q < 0.95) [a, b, k] = [P.wind, P.let, 1 - (1 - Math.min(1, (q - 0.34) / 0.12)) ** 2];
      else [a, b, k] = [P.let, own, soft((q - 0.95) / 0.35)];
      this.ball.visible = q < 0.42;
      face.set(q < 0.42 ? 'focus' : 'happy', 1);
      this.felt = true;
    } else if (this.felt) {
      // back to their own face, which is not a smile for everybody
      face.set('neutral', 1);
      this.ball.visible = true;
      this.felt = false;
    }
    for (const o of bones.list) {
      const u = a[o.name] || NONE;
      if (k) o.quaternion.slerpQuaternions(u, b[o.name] || NONE, k);
      else o.quaternion.copy(u);
    }
    const at = (i) => (a.at?.[i] || 0) * (1 - k) + (b.at?.[i] || 0) * k,
      H = this.rest;
    this.by.hips.position.set(H.x + at(0), H.y + at(1), H.z + at(2));
    // alive: breath, a slow look about, a blink now and then
    const breath = Math.sin(t * 1.9);
    turn(this.by.chest, breath * 0.012, 0, 0);
    turn(this.by.neck, -breath * 0.008, Math.sin(t * 0.53) * 0.05, 0);
    turn(this.by.head, Math.sin(t * 0.8) * 0.02, Math.sin(t * 0.53) * 0.07, Math.sin(t * 0.37) * 0.025);
    const w = t % 3.7;
    face.blink(w < 0.16 ? Math.sin((w / 0.16) * Math.PI) : 0);
    // the ball is lit from the street, however the hand is turned
    this.ball.updateWorldMatrix(true, false);
    this.ball.material.uniforms.uInv.value.setFromMatrix4(turned.extractRotation(this.ball.matrixWorld)).transpose();
  }
  dispose() {
    this.ball.material.dispose();
    this.body.dispose();
  }
}
const turned = new THREE.Matrix4(),
  spin = new THREE.Quaternion(),
  angles = new THREE.Euler();
function turn(bone, x, y, z) {
  bone.quaternion.multiply(spin.setFromEuler(angles.set(x, y, z)));
}

let booth = null;
const HIGH = 300; // metres over the town, where nothing throws a shadow on them
/**
 * The renderer draws a few more small pictures, between two frames of the game: `n` of them side by side in rows of `cols`.
 * place(i, cam, from) sets up picture i. The camera stands at the angle `from`, where the sun comes over its left shoulder
 */
function shootAll(R, f, { size, cols, n, cam }, place) {
  const r = R.r;
  if (!booth) {
    const scene = new THREE.Scene(),
      sun = new THREE.DirectionalLight('#fff0d8', 2.4);
    scene.add(sun, new THREE.AmbientLight('#e6c9dc', 1.9));
    booth = { scene, sun, mask: new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }) };
  }
  const { scene, sun, mask } = booth,
    W = size * cols,
    H = size * Math.ceil(n / cols),
    rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, colorSpace: THREE.SRGBColorSpace }),
    { root, ball } = f,
    home = root.parent,
    keep = [root.position.clone(), root.rotation.y, ball.visible, f.t, f.thrown, f.idle],
    old = [r.getRenderTarget(), r.getClearColor(new THREE.Color()), r.getClearAlpha(), r.shadowMap.needsUpdate],
    from = Math.atan2(G.sun.value.x, G.sun.value.z) + 0.6;
  sun.position.copy(G.sun.value);
  root.position.set(0, HIGH, 0);
  ball.visible = false;
  scene.add(root);
  r.setClearColor(0, 0);
  r.shadowMap.needsUpdate = false;
  rt.scissorTest = true;
  const read = () => {
    const px = new Uint8Array(W * H * 4);
    r.readRenderTargetPixels(rt, 0, 0, W, H, px);
    return px;
  };
  // once in colour and once in plain white: the second says where they are, whatever the paint does with the fourth number
  const [px, on] = [null, mask].map((m) => {
    scene.overrideMaterial = m;
    for (let i = 0; i < n; i++) {
      place(i, cam, from);
      ball.visible = false;
      f.body.face.blink(0); // not in the middle of a blink
      const at = [(i % cols) * size, H - size - Math.floor(i / cols) * size, size, size];
      rt.viewport.set(...at);
      rt.scissor.set(...at);
      r.setRenderTarget(rt);
      r.clear();
      r.render(scene, cam);
    }
    return read();
  });
  r.setRenderTarget(old[0]);
  r.setClearColor(old[1], old[2]);
  r.shadowMap.needsUpdate = old[3];
  rt.dispose();
  root.removeFromParent();
  home?.add(root);
  root.position.copy(keep[0]);
  root.rotation.y = keep[1];
  [, , , f.t, f.thrown, f.idle] = keep;
  f.update(0);
  ball.visible = keep[2];
  const c = document.createElement('canvas'),
    x = c.getContext('2d'),
    im = x.createImageData(W, H);
  c.width = W;
  c.height = H;
  // upside down, and the edges come mixed with black
  for (let y = 0; y < H; y++)
    for (let q = 0; q < W; q++) {
      const a = ((H - 1 - y) * W + q) * 4,
        b = (y * W + q) * 4,
        w = on[a];
      for (let i = 0; i < 3; i++) im.data[b + i] = w ? (px[a + i] * 255) / w : 0;
      im.data[b + 3] = w;
    }
  x.putImageData(im, 0, 0);
  return c;
}
const AT = new THREE.Vector3(),
  WAY = new THREE.Vector3(),
  TURN = new THREE.Quaternion();
/** what is in a picture of one piece: the middle and how much, in metres, on somebody of 1.74 m */
const PIECE = { top: [1.13, 0.8], bottom: [0.52, 1.14], shoes: [0.1, 0.44] };
/** a cut-out picture of what they wear. part: 'top', 'bottom', 'shoes', and anything else is the head */
export function piece(R, f, part, size = 160) {
  const q = PIECE[part];
  return shootAll(R, f, { size, cols: 1, n: 1, cam: new THREE.PerspectiveCamera(15, 1, 0.1, 20) }, (i, cam, from) => {
    f.thrown = null;
    f.t = 1;
    f.update(0);
    f.root.rotation.y = from + (part === 'shoes' ? 0.7 : 0.38) * (f.left ? 1 : -1);
    f.root.updateWorldMatrix(true, true);
    if (part === 'shape') {
      // like a passport picture: exactly from the front however they hold their head, with the sun on all of it
      const at = Math.atan2(G.sun.value.x, G.sun.value.z) + 0.1;
      WAY.set(0, 0, 1).applyQuaternion(f.by.head.getWorldQuaternion(TURN));
      f.root.rotation.y += at - Math.atan2(WAY.x, WAY.z);
      f.root.updateWorldMatrix(true, true);
      f.by.head.getWorldQuaternion(TURN);
      f.by.head.getWorldPosition(AT);
      AT.add(WAY.set(0, 0.062, 0).applyQuaternion(TURN));
      cam.up.set(0, 1, 0).applyQuaternion(TURN);
      cam.position.copy(AT).add(WAY.set(0, 0, 1.12).applyQuaternion(TURN));
      return cam.lookAt(AT);
    }
    let far = 1.75,
      up = 0.02;
    if (q) {
      AT.set(0, HIGH + q[0], 0);
      far = q[1] / 2 / Math.tan(Math.PI / 24);
      up = part === 'shoes' ? 0.5 : 0.1;
    } else {
      f.by.head.getWorldPosition(AT);
      AT.y += 0.085;
    }
    cam.position.set(AT.x + Math.sin(from) * far, AT.y + up, AT.z + Math.cos(from) * far);
    cam.lookAt(AT);
  });
}
export function portrait(R, f, size = 144) {
  const c = shootAll(
    R,
    f,
    { size, cols: 1, n: 1, cam: new THREE.PerspectiveCamera(15, 1, 0.1, 10) },
    (i, cam, from) => {
      f.thrown = null;
      f.update(0);
      f.root.rotation.y = from + (f.left ? 0.38 : -0.38);
      f.root.updateWorldMatrix(true, true);
      f.by.head.getWorldPosition(AT);
      const s = f.body.size * f.body.look.head;
      AT.y += 0.098 * s;
      cam.position.set(AT.x + Math.sin(from) * 1.5 * s, AT.y + 0.02, AT.z + Math.cos(from) * 1.5 * s);
      cam.lookAt(AT);
    },
  );
  // broad shoulders stay inside the round patch behind the face (select.css: the picture is 1.24 times as wide). Hair and hats may stick out
  const x = c.getContext('2d'),
    r = size / 2.48;
  x.globalCompositeOperation = 'destination-in';
  x.beginPath();
  x.rect(0, 0, size, size - r);
  x.arc(size / 2, size - r, r, 0, Math.PI);
  x.fill();
  return c;
}
/** the moments of a throw that are drawn, in seconds of throwNow(). After them: the kick */
const SHOTS = [0, 0.09, 0.15, 0.21, 0.32, 0.37, 0.41, 0.46, 1.04, 1.13, 1.31],
  TALL = 2.5; // metres in one picture, top to bottom
export function film(R, f, size = 224) {
  const n = SHOTS.length + 1,
    cols = 4,
    hands = [],
    half = TALL / 2,
    own = f.idle;
  const c = shootAll(
    R,
    f,
    { size, cols, n, cam: new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 12) },
    (i, cam, from) => {
      f.t = 1; // no blink, and everybody breathes alike
      f.thrown = SHOTS[i] ?? null;
      f.idle = i === n - 1 ? 'kick' : own;
      f.update(0);
      // they look to the right, and a little at you
      f.root.rotation.y = from + 0.92;
      f.root.updateWorldMatrix(true, true);
      cam.position.set(Math.sin(from) * 5, HIGH + 1.07, Math.cos(from) * 5);
      cam.lookAt(0, HIGH + 1.07, 0);
      cam.updateMatrixWorld();
      f.ball.getWorldPosition(AT).project(cam);
      hands[i] = [AT.x * half, AT.y * half + 1.07];
    },
  );
  // an ink line all round, as thick as a brush
  const o = document.createElement('canvas'),
    x = o.getContext('2d'),
    w = size * 0.017;
  o.width = c.width;
  o.height = c.height;
  for (let a = 0; a < 12; a++) x.drawImage(c, Math.cos((a * Math.PI) / 6) * w, Math.sin((a * Math.PI) / 6) * w);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#1e1b45';
  x.fillRect(0, 0, o.width, o.height);
  x.globalCompositeOperation = 'source-over';
  x.drawImage(c, 0, 0);
  return {
    canvas: o,
    size,
    tall: TALL,
    low: 1.07 - half, // how far under their feet a picture begins
    hands,
    kick: n - 1,
    rest: SHOTS.length - 1,
    /** which picture belongs to this many seconds after the arm goes back */
    at(q) {
      let i = 0;
      while (i < SHOTS.length - 1 && SHOTS[i + 1] <= q) i++;
      return i;
    },
  };
}
