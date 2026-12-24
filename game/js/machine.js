// The 25-cent machine: buying a ball, cranking it out, meeting it and giving it a name.
// Mixed into Game.prototype by game.js, so `this` is the game.
import { THREE } from './render.js';
import { BallMesh, rollBall, traitOf, kindOf } from './ball.js';
import * as Snd from './audio.js';
import { smooth, TAU } from './util.js';
import { NAMES } from './lines.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const Machine = {
  // ---------- the ball machine ----------
  nearDisp() {
    const p = this.me.a.pos;
    return this.world.disp && Math.hypot(p.x - this.world.disp.position.x, p.z - this.world.disp.position.z) < 1.9;
  },
  buy() {
    if (this.save.coins < 1) return this.ui.say('Juno', 'You need a coin. Do a dare, or beat one of us.');
    if (this.save.balls.filter((b) => b.state === 'pocket').length >= 8)
      return this.ui.say('Teo', 'Your scrotum is full. That is a beautiful problem.');
    this.coins(-1);
    Snd.sfx.coin();
    this.mode = 'crank';
    this.crank = 0;
    this.me.a.vel.set(0, 0, 0);
    this.ui.hint('');
    this.ui.chase('<kbd>E</kbd> Hold to turn the crank');
  },
  crankStep(dt) {
    const on = this.keys.KeyE || this.keys.mouse,
      a = Math.floor(this.crank * 9),
      D = this.world.disp;
    if (on) this.crank += dt * 0.75;
    if (Math.floor(this.crank * 9) !== a) Snd.sfx.crank();
    D.parts.crank.rotation.z = -this.crank * TAU;
    if (this.crank >= 1) {
      D.parts.crank.rotation.z = 0;
      this.ui.chase('');
      const seed = (Math.random() * 1e9) | 0,
        d = rollBall(seed, this.cf.from);
      d.id = 'b' + Date.now().toString(36);
      this.newB = d;
      this.mode = 'meet';
      this.meetT = 0;
      this.show ||= new BallMesh(this.R);
      this.R.scene.add(this.show);
      this.show.noGrow = true;
      this.show.dress(d);
      this.show.visible = true;
      Snd.sfx.land(4);
    }
  },
  meetStep(dt) {
    this.meetT += dt;
    const c = this.R.cam,
      D = this.world.disp,
      a = D.localToWorld(V(0.055, 0.62, 0.27)),
      k = smooth(0, 1.2, this.meetT);
    const f = V(0, 0, -1).applyQuaternion(c.quaternion),
      r = V(1, 0, 0).applyQuaternion(c.quaternion),
      b = c.position.clone().addScaledVector(f, 0.235).addScaledVector(r, -0.045);
    b.y += Math.sin(this.meetT * 1.6) * 0.003;
    this.show.position.copy(a.lerp(b, k));
    this.show.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0.3, 1, 0.1).normalize(), dt * 0.8));
    if (this.meetT > 1.1 && !this.ui.open) this.nameIt();
  },
  nameIt() {
    const d = this.newB;
    const sug = [...NAMES].sort(() => Math.random() - 0.5).slice(0, 4);
    if (d.inspoName && !sug.includes(d.inspoName)) sug[0] = d.inspoName;
    else if (!this.save.balls.length && !sug.includes('Michelangelo')) sug[0] = 'Michelangelo';
    const k = kindOf(d),
      noBallWord = [
        'planet',
        'galaxy',
        'cateye',
        'swirl',
        'baseball',
        'bball',
        'vball',
        'melon',
        'skull',
        'smiley',
        'critter',
      ].includes(k.id);
    const desc =
      k.id === 'eyeball'
        ? 'An eyeball. It is looking at you'
        : k.id === 'smiley'
          ? 'A smiley face staring right back at you'
          : k.id === 'critter'
            ? 'A clear ball with a tiny critter floating inside'
            : `${/^[aeiou]/.test(k.name) ? 'An' : 'A'} ${k.name}${noBallWord ? '' : ' ball'}`;
    const el = this.openSheet(
      `<div><h2>What's its name?</h2><p>${desc}. ${traitOf(d).label.charAt(0).toUpperCase() + traitOf(d).label.slice(1)}.</p><form><input id="nm" maxlength="22" autocomplete="off" aria-label="Ball name" autofocus placeholder="Give it a name"><div class="row chips">${sug.map((n) => `<button type="button" data-n="${n}">${n}</button>`).join('')}</div><button class="hot">Nice to meet you</button></form></div>`,
      {},
      'right',
    );
    const i = el.querySelector('input');
    el.querySelectorAll('[data-n]').forEach(
      (b) =>
        (b.onclick = () => {
          i.value = b.dataset.n;
          i.focus();
        }),
    );
    el.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      const n = i.value.trim();
      if (!n) {
        i.focus();
        return;
      }
      d.name = n;
      d.thumb = this.thumb(d);
      this.save.balls.push(d);
      this.you.equip(d);
      this.show.visible = false;
      this.mode = 'play';
      this.persist();
      this.closeSheet();
      this.ui.stamp(n, 'Just met', 'good', 2);
      if (!this.save.tut) {
        this.tut = 1;
        setTimeout(() => this.ui.say('Juno', `Hi, ${n}. Welcome to the worst idea we have.`, 4), 900);
      }
    };
  },
  thumb(d, n = 192) {
    const R = this.R,
      r = R.r,
      rt = (this._trts ||= {})[n] || (this._trts[n] = new THREE.WebGLRenderTarget(n, n)),
      sc = new THREE.Scene(),
      cam = new THREE.PerspectiveCamera(24, 1, 0.1, 10),
      m = new BallMesh(R, d);
    m.noGrow = true;
    m.scale.setScalar(1);
    const front = ['eyeball', 'smiley', 'skull', 'heart', 'critter'].includes(d.kind);
    m.rotation.set(front ? 0.08 : 0.35, front ? -0.22 : 0.7, front ? 0 : 0.2);
    sc.add(m);
    cam.position.set(front ? 0.45 : 1.4, front ? 0.35 : 1.2, front ? 4.85 : 4.6);
    cam.lookAt(0, 0, 0);
    m.frame(0, cam, n);
    const cc = r.getClearColor(new THREE.Color()),
      ca = r.getClearAlpha();
    r.setRenderTarget(rt);
    r.setClearColor(0, 0);
    r.clear();
    r.render(sc, cam);
    const p = new Uint8Array(n * n * 4);
    r.readRenderTargetPixels(rt, 0, 0, n, n, p);
    r.setRenderTarget(null);
    r.setClearColor(cc, ca);
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d'),
      im = x.createImageData(n, n);
    for (let y = 0; y < n; y++)
      for (let q = 0; q < n * 4; q++) {
        const v = p[(n - 1 - y) * n * 4 + q];
        im.data[y * n * 4 + q] =
          q % 4 === 3 ? v : Math.min(255, Math.pow((v / 255) * (this.cf.night ? 2.3 : 1.35), 1 / 2.2) * 255);
      }
    x.putImageData(im, 0, 0);
    m.material.dispose();
    return c.toDataURL('image/png');
  },
};
