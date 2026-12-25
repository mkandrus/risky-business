// What the screen tells you: hints, the reticle, sheets, and the scrotum (the pouch your balls travel in; its list is in passport.js).
// Mixed into Game.prototype by game.js, so `this` is the game.
import { THREE } from './render.js';
import { traitOf } from './ball.js';
import { simulate, launch, aimAt, meet } from './shots.js';
import * as Snd from './audio.js';
import { esc } from './ui.js';
import { seeing } from './bond.js';
import { isRelic } from './story.js';
import { PLACES } from './places.js';
import { clamp } from './util.js';
import { spots } from './parts.js';
import { canConnect, remembers, status } from './pads.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** a place's art style: [file ending, name] */
const lookOf = (save, id) => PLACES[id].looks.find((q) => q[0] === save.looks?.[id]) || PLACES[id].looks[0];
export const Hud = {
  // ---------- sheets ----------
  openSheet(html, acts = {}, cls = '') {
    document.exitPointerLock?.();
    this.keys = {};
    this.charge = -1;
    Snd.tension(-1);
    this.ui.grip(-1);
    const e = this.ui.sheet(html);
    e.className = cls;
    for (const [k, f] of Object.entries({ close: null, ...acts }))
      e.querySelectorAll(`[data-a="${k}"]`).forEach(
        (b) =>
          (b.onclick = () => {
            this.closeSheet();
            f?.();
          }),
      );
    return e;
  },
  closeSheet() {
    this.ui.sheet('');
    this.onclose?.();
  },
  askMatch(k) {
    const o = k === this.juno ? this.teo : this.juno;
    this.openSheet(
      `<div><h2>Play for letters?</h2><p>Call a shot and make it. Then everyone else has to make it too, from the same spot. Miss, and you take a letter. R-I-S-K-Y and you're out. Winning pays 3 coins.</p><div class="row"><button class="hot" data-a="one">Play ${k.name}</button><button data-a="both">Play Juno and Teo</button></div><h3>With real people</h3><p>2 to 8 of you, passing the controls around. Your own ball, your own settings.</p><div class="row"><button data-a="people">Pick the players</button></div><button class="txt" data-a="close">Not now</button></div>`,
      {
        one: () => this.startMatch([k]),
        both: () => this.startMatch([k, o]),
        people: () => this.lineUp(),
      },
    );
  },
  swapBall() {
    if (this.match?.stranger) return; /* the ball at stake is the ball you play with */
    const k = this.you,
      bag = this.save.balls.filter((b) => b.state === 'pocket');
    if (bag.length < 2 || k.st !== 'hand' || k.pend || this.charge >= 0 || this.editing) return;
    const i = bag.indexOf(k.data),
      next = bag[(i + 1) % bag.length];
    k.equip(next);
    if (this.match?.pl.human) this.match.pl.ball = next;
    k.a.hold = 1;
    this.zone = null;
    this.persist();
    Snd.sfx.tick();
    this.ui.stamp(next.name, traitOf(next).label, 'good', 1.2);
  },
  journal() {
    if (
      this.sneak?.done ||
      (this.me.data && this.me.st !== 'hand' && !this.searching()) ||
      this.me.pend ||
      this.me.join
    )
      return;
    const S = this.save;
    const e = this.openSheet(
      `<div><h2>The scrotum</h2><p>${S.coins} coin${S.coins === 1 ? '' : 's'}. ${S.stats.landed} shot${S.stats.landed === 1 ? '' : 's'} landed, ${S.stats.wins} match${S.stats.wins === 1 ? '' : 'es'} won.</p><div class="row"><button class="hot" data-a="close" autofocus>Back to the street</button>${this.match || this.run || this.sneak ? '' : '<button data-a="studio">Style &amp; character</button><button data-a="tapes">Your tapes</button>'}${this.net?.room ? '<button data-a="leaveRoom">Leave online room</button>' : this.match ? '<button data-a="quit">Leave the match</button>' : ''}${this.sneak ? '<button data-a="home">Leave the chapel</button>' : ''}${this.toTitle && !this.net?.room ? '<button data-a="title">Title menu</button>' : ''}</div>${this.ballList()}<h3>Controls</h3><p><kbd>Space</kbd> or click: hold to wind up, let go in the green, tap to catch <kbd>Trackpad</kbd> or arrow keys: aim <kbd>W A S D</kbd>Run <kbd>G</kbd>Dare run <kbd>C</kbd>Call your own shot <kbd>X</kbd>While calling: the exact part or the whole thing <kbd>B</kbd>Switch ball <kbd>Q</kbd>Bounce it as you walk: tap each time it comes up <kbd>F</kbd>Behind the back <kbd>X</kbd>High or flat arc <kbd>Shift</kbd>Jump, vault, climb <kbd>T</kbd>Watch the tape <kbd>M</kbd>Mute</p><p>To spin yourself, run in a full circle while the ball is in the air.</p><h3>Controller</h3><p>Left stick runs, right stick aims <kbd>A</kbd>or <kbd>ZR</kbd>Throw and catch <kbd>▼</kbd>Use the machine, play a kid <kbd>X</kbd>Call your own shot <kbd>Y</kbd>Dare run <kbd>B</kbd>High or flat arc <kbd>R</kbd>Jump, vault, climb <kbd>◀</kbd>Behind the back <kbd>▲</kbd>Ask for the ball <kbd>▶</kbd>Watch the tape <kbd>L</kbd>Bounce it as you walk <kbd>−</kbd>Switch ball <kbd>+</kbd>The scrotum</p>${canConnect() ? `<div class="row"><button data-pad>Connect a Switch 2 controller</button></div><p class="padsay" role="status">${status()}</p>${remembers() ? '' : '<p>This browser forgets controllers when the page reloads. To change that, open <b>chrome://flags/#enable-web-bluetooth-new-permissions-backend</b>, choose Enabled, restart the browser and connect them once more.</p>'}` : '<p>Switch 2 controllers need Chrome or Edge.</p>'}<h3>Settings${this.match?.pl.set ? ` for ${esc(this.match.pl.name)}` : ''}</h3>${this.setRows()}${
        this.sneak
          ? ''
          : `<h3>Places</h3><ul class="trips">${[
              'valparaiso',
              'bangkok',
              'perugia',
              ...Object.keys(PLACES).filter((id) => PLACES[id].own),
              'chapel',
            ]
              .filter((id) => !PLACES[id].wip || id === this.place.name || location.search.includes('wip'))
              .map(
                (id) =>
                  `<li><b>${PLACES[id].title}</b><p>${PLACES[id].blurb}</p>${id === this.place.name ? '<span>You are here</span>' : this.match || this.run ? '' : id === 'chapel' && !this.you.data && !S.balls.some(isRelic) ? '<span>Bring a ball</span>' : `<button data-t="${id}">Go to ${PLACES[id].title}${id === 'chapel' && this.you.data ? ` with ${esc(this.you.data.name)}` : ''}</button>`}${PLACES[id].looks && !this.match && !this.run && !this.sneak ? `<button data-look="${id}">Look: ${lookOf(this.save, id)[1]}</button>` : ''}</li>`,
              )
              .join('')}</ul>`
      }<h3>Dares around here</h3><ul class="dares">${this.cf.dares
        .map(([id, t, , pay]) => ({ id, t, pay }))
        .map(
          (d) =>
            `<li><span class="${S.dares[d.id] ? 'y' : ''}">${d.t}</span><span>${S.dares[d.id] ? 'Done' : d.pay + (d.pay > 1 ? ' coins' : ' coin')}</span></li>`,
        )
        .join(
          '',
        )}</ul><h3>Credits</h3><p>Walking, jogging and standing adapted from <a href="https://zenodo.org/records/8127870" target="_blank" rel="noopener">The 100STYLE Dataset - Ian Mason</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, trimmed and fitted to our people. Runs, throws and cheers adapted from <a href="https://github.com/Mesh2Motion/mesh2motion-app" target="_blank" rel="noopener">Mesh2Motion</a>, CC0.</p></div>`,
      {
        home: () => this.travel(this.save.at || 'valparaiso'),
        quit: () => (this.match?.stranger ? this.strangerQuit() : this.dropMatch()),
        leaveRoom: () => this.leaveOnlineRoom?.(true),
        studio: () => this.openStudio('bag'),
        tapes: () => this.shelf(),
        title: () => this.toTitle?.(),
      },
    );
    this.bindRows(e);
    this.bindBalls(e);
    e.querySelectorAll('[data-t]').forEach(
      (b) =>
        (b.onclick = () => {
          this.setOff(b.dataset.t);
        }),
    );
    // the same place in another art style. If you are standing in it, it is rebuilt around you
    e.querySelectorAll('[data-look]').forEach(
      (b) =>
        (b.onclick = () => {
          const id = b.dataset.look,
            L = PLACES[id].looks,
            next = L[(L.indexOf(lookOf(S, id)) + 1) % L.length];
          (S.looks ||= {})[id] = next[0];
          this.persist();
          Snd.sfx.tick();
          if (id !== this.place.name) return void (b.textContent = `Look: ${next[1]}`);
          this.ui.sheet('');
          this.travel(id);
        }),
    );
    e.querySelectorAll('[data-r]').forEach(
      (b) =>
        (b.onclick = () => {
          this.stopLooking();
          this.you.equip(S.balls.find((q) => q.id === b.dataset.r));
          this.persist();
          this.ui.sheet('');
          this.travel('chapel');
        }),
    );
    e.querySelectorAll('[data-b]').forEach(
      (b) =>
        (b.onclick = () => {
          this.stopLooking();
          this.you.equip(S.balls.find((q) => q.id === b.dataset.b));
          this.you.a.hold = 1;
          this.zone = null;
          this.persist();
          this.closeSheet();
        }),
    );
  },
  /** where a named thing is, as a point worth looking at */
  targetAt(s) {
    const o = this.world.hl.get(s),
      me = this.me,
      p = V();
    if (!o) return null;
    if (s.includes('.') || (!o.follow && o.riding)) {
      /* the part itself, the one nearest to you */
      let bd = 1e9;
      for (const q of spots(this.phys, this.place, s, this.world.t)) {
        const d = Math.hypot(q.c[0] - me.a.pos.x, q.c[1] - me.a.pos.y, q.c[2] - me.a.pos.z);
        if (d < bd) {
          bd = d;
          p.set(...q.c);
        }
      }
      return p;
    }
    if (o.follow) return p.copy(o.follow.position).add(V(0, 1.6, 0));
    if (!o.children.length) return p.copy(me.a.pos).add(V(Math.sin(this.yaw) * 1.6, 0.03, Math.cos(this.yaw) * 1.6));
    let bd = 1e9;
    for (const g of o.children) {
      const c = g.position.clone();
      c.y = Math.min(c.y, me.a.pos.y + 2.2);
      const d = c.distanceTo(me.a.pos);
      if (d < bd) {
        bd = d;
        p.copy(c);
      }
    }
    return p;
  },
  /** the next thing a new player should do. It stays on screen until they have done it. */
  guide() {
    const me = this.me,
      c = this.call,
      first = this.cf.dares[0]?.[2].hits[0];
    if (this.mode !== 'play' || this.match || this.cine) return null;
    if (!me.data) {
      if (!this.world.disp || this.transit?.state === 'go') return null;
      const D = this.world.disp.position;
      return this.nearDisp()
        ? { t: '<kbd>E</kbd> Put your coin in' }
        : { t: '<kbd>W A S D</kbd> Run to the ball machine', at: V(D.x, D.y + 1.55, D.z), n: 'Ball machine' };
    }
    if (this.run || !this.tut || !first) return null;
    const n = this.surf(first).label;
    if (this.tut === 1) {
      if (me.st === 'fly' || me.join)
        return me.judge?.events.length
          ? {
              t:
                this.ringAt && Math.hypot(this.ringAt.x - me.a.pos.x, this.ringAt.z - me.a.pos.z) > 0.8
                  ? '<kbd>W A S D</kbd> Run to the orange ring'
                  : 'Tap <kbd>Space</kbd> as it reaches you',
            }
          : null;
      if (me.st !== 'hand') return null;
      return this.charge >= 0
        ? { t: 'Let go of <kbd>Space</kbd> in the green' }
        : { t: `Aim at ${n} and hold <kbd>Space</kbd>`, at: this.targetAt(first), n };
    }
    if (this.editing)
      return c && (c.hits.length || c.into)
        ? { t: "<kbd>C</kbd> That's the shot" }
        : { t: `Point at ${n} and tap <kbd>Space</kbd>`, at: this.targetAt(first), n };
    if (!c) return me.st === 'hand' && !me.join ? { t: '<kbd>C</kbd> Call your shot' } : null;
    return me.st === 'hand' && !me.join ? { t: 'Said it. Now do it' } : null;
  },
  feedback(dt) {
    if (this.sneak && (this.sneak.done || this.mode !== 'play')) {
      this.ui.meter(null);
      this.ui.grip(-1);
      this.world.setDots([]);
      this.ui.labels([]);
      this.ui.arrow(null);
      this.ui.task('');
      return;
    }
    const me = this.me,
      w = this.world,
      ui = this.ui,
      m = this.match,
      P = this.R,
      lab = [];
    const play = this.mode === 'play';
    // aim arc: how much you can see depends on how well you know the ball
    if (this.charge > 0.03 && play) {
      const h = this.aimHand(),
        q = this.aim || this.aimPoint(),
        v = this.speed(),
        at = (v) => launch(h, aimAt(h, q.p, v, this.lob || this.back), v, me.spec(), this.phys.now, this.spin * 55),
        b = at(v),
        L = seeing(me.data),
        risky = me.human ? this.riskAim(at, v) : null,
        max = [1, 1, 2, 3, 5][L],
        tail = [9, 26, 26, 30, 70][L];
      let n = 0,
        left = -1,
        last = null;
      const path = [];
      if (risky) ui.danger(...risky);
      simulate(
        this.phys,
        b,
        3.2,
        (e) => {
          if (e.v > 0.5 && !(last && last.s === e.s && e.t - last.t < 0.05)) {
            last = e;
            n++;
            path.push([e.x + e.n[0] * 0.03, e.y + e.n[1] * 0.03, e.z + e.n[2] * 0.03, 1]);
            if (n >= max) left = tail;
          }
        },
        (s, i) => {
          if (i % 6 === 0) {
            path.push([s.x, s.y, s.z]);
            if (left >= 0 && --left < 0) return false;
          }
          if (this.back && i > 40) return false;
        },
      );
      w.setDots(path, '#ffffff');
    } else w.setDots([]);
    ui.meter(
      play && me.st === 'hand' && !me.join && !me.pend && !me.pk && me.data && (!m || m.cur === me) && !this.dare
        ? {
            on: this.charge >= 0,
            p: this.pw,
            z: this.zone,
            line: this.hadLine,
            spin: this.spin,
            called: !!me.call,
            tgt: this.onTarget,
          }
        : null,
    );
    if (this.flash && (this.flash.t -= dt) <= 0) this.flash = null;
    ui.run(this.run, this.streak);
    if (!m) {
      const sp = (this.run && this.call && this.spot) || this.found?.spot;
      w.x.visible = !!sp;
      if (sp?.x !== undefined) w.x.position.set(sp.x, sp.y + 0.015, sp.z);
    }
    // where to be
    let ring = null;
    /* while a hand is on its way to the ball, all of this looks the same for a catch and a fumble */
    if (play && me.st === 'fly' && !me.join && me.sim && !me.judge?.call.sac) {
      const ok = (q) => q.vy < 2.5 && q.y - me.a.pos.y < 1.62;
      ring =
        meet(this.phys, me.sim, me.a.pos, { judge: me.judge, speed: 4.4, react: 0.04, T: 3.6, ok }) ||
        meet(this.phys, me.sim, me.a.pos, { judge: me.judge, speed: 30, react: 0, T: 3.6, ok });
    }
    if (ring) {
      const g = this.phys.ground(ring.x, ring.y, ring.z, this.phys.now, 'crew'),
        k = 0.32 + Math.min(1.6, ring.t * 0.85);
      w.ring.visible = w.pin.visible = true;
      w.ring.position.set(ring.x, g + 0.02, ring.z);
      w.ring.scale.setScalar(k);
      w.pin.position.set(ring.x, g + 0.02, ring.z);
    } else w.ring.visible = w.pin.visible = false;
    this.ringAt = ring;
    const cd = me.sim ? this.catchDist(me) : 9;
    w.halo2(
      play && me.st === 'fly' && !me.join && me.judge?.ready && me.sim && !me.judge.call.into && !me.judge.call.sac
        ? me.sim
        : null,
      cd,
      this.catchChance(cd),
    );
    const on =
      play &&
      (me.st === 'fly' ||
        !!me.join ||
        (me.st === 'loose' && !!me.sim && Math.hypot(me.sim.vx, me.sim.vy, me.sim.vz) > 2));
    w.pushTrail(me.ball.position, on, me.data?.col[0], me.ball.scale.x);
    // targets
    const hl = {},
      q = play && this.editing ? this.aimPoint() : null;
    const at = q ? this.pointed(q) : null;
    this.hover = at?.id || null;
    const c = this.call;
    if (c) {
      c.hits.forEach((s, i) => {
        const done =
          me.judge && (me.st === 'fly' || me.join) && m?.cur !== this.juno && m?.cur !== this.teo
            ? me.judge.i > i
            : m && !m.pl?.human && m.cur.judge && m.cur.st === 'fly' && m.cur.judge.i > i;
        hl[s] = done ? '#23d17a' : '#ff5a1f';
      });
      if (c.into) hl[c.into] = '#ffd23f';
    }
    if (this.hover) {
      hl[this.hover] = this.hover.includes('.') ? '#ff7fb2' : '#ffffff'; /* sills and signs are often white already */
    }
    if (this.flash) hl[this.flash.s] = '#ffffff';
    w.highlight(hl);
    if (q) lab.push({ t: this.hover ? this.surf(this.hover).label : 'nothing to call here', x: 0.5, y: 0.5 + 0.045 });
    if (me.st === 'fly' && me.call?.spin && !me.did.spin) {
      const u = P.project(V(me.a.pos.x, me.a.pos.y + 2.05, me.a.pos.z)),
        n = Math.min(99, Math.round((Math.abs(this.turned || 0) / 5.6) * 100));
      if (u.z > 0)
        lab.push({ t: n < 5 ? 'Run in a full circle' : `Spin ${n}%`, x: u.x, y: clamp(u.y, 0.06, 0.94), c: 'way on' });
    }
    if (at?.next) lab.push({ t: `X: ${this.surf(at.next).label}`, x: 0.5, y: 0.5 - 0.062, c: 'alt' });
    if (c && !this.editing)
      c.hits.forEach((s, i) => {
        const o = w.hl.get(s);
        if (!o) return;
        const p = this.targetAt(s),
          u = P.project(p);
        if (u.z > 0)
          lab.push({
            t: String(i + 1),
            x: u.x + i * 0.004,
            y: u.y - (s.includes('.') ? 0.055 : 0) - (c.hits.indexOf(s) !== i ? 0.05 : 0),
            c: 'n' + (hl[s] === '#23d17a' ? ' done' : ''),
          });
      });
    if (!this.isSpectating?.())
      ui.call(this.editing || (c && play) ? c : null, this.phys.surf, {
        edit: this.editing,
        match: !!m,
        who: m && !m.pl?.human ? m.cur.name + ':' : this.run ? 'Dare:' : '',
        done: (me.st === 'fly' || me.join) && me.judge && me.call && me.judge.ready,
      });
    // off-screen ball
    let ar = null;
    const bs =
      m && !m.pl?.human && m.cur.st === 'fly'
        ? m.cur.ball
        : me.st === 'hand' || me.st === 'none'
          ? null
          : /* a lost ball has to be looked for, unless a friend points or you asked for an arrow */
            this.searching(me) && !(me.look?.point > 0 || this.auto('point'))
            ? null
            : me.ball;
    if (play && bs) {
      const u = P.project(bs.position);
      if (u.z < 0 || u.x < 0.02 || u.x > 0.98 || u.y < 0.02 || u.y > 0.98) {
        let x = (u.x - 0.5) * u.z,
          y = (u.y - 0.5) * u.z;
        const a = Math.atan2(y * innerHeight, x * innerWidth);
        ar = { x: 0.5 + Math.cos(a) * 0.4, y: 0.5 + Math.sin(a) * 0.38, a };
      }
    }
    const gd = this.guide();
    ui.task(gd ? gd.t : '', this.editing);
    let to = gd?.at ? { p: gd.at, n: gd.n } : null;
    if (!to && c && !this.editing && play && me.st === 'hand' && !me.join && (!m || m.pl?.human)) {
      const s = c.hits[0] || c.into,
        p = s && this.targetAt(s);
      if (p && this.world.hl.get(s).children.length) to = { p, n: this.surf(s).label, off: 1 };
    }
    if (to && !ar) {
      const u = P.project(to.p),
        out = u.z < 0 || u.x < 0.04 || u.x > 0.96 || u.y < 0.04 || u.y > 0.96;
      if (out) {
        const x = (u.x - 0.5) * u.z,
          y = (u.y - 0.5) * u.z,
          a = Math.atan2(y * innerHeight * 0.4, x * innerWidth);
        ar = { x: 0.5 + Math.cos(a) * 0.4, y: 0.5 + Math.sin(a) * 0.34, a };
        lab.push({ t: to.n, x: clamp(ar.x, 0.1, 0.9), y: ar.y + 0.055, c: 'way' });
      } else if (!to.off) lab.push({ t: to.n, x: u.x, y: u.y - 0.03 + Math.sin(this.t * 5) * 0.006, c: 'way on' });
    }
    const chalk = play && !this.editing && this.charge < 0 && this.markLabel();
    if (chalk) {
      const u = P.project(chalk.p);
      if (u.z > 0 && u.x > 0.02 && u.x < 0.98) lab.push({ t: chalk.t, x: u.x, y: clamp(u.y, 0.06, 0.94), c: 'alt' });
    }
    /* somebody points: who it is, and the ball itself */
    const L = me.look;
    if (play && L?.point > 0 && this.searching(me)) {
      const tag = (q, y, t) => {
        const u = P.project(V(q.x, q.y + y, q.z));
        if (u.z > 0 && u.x > 0.02 && u.x < 0.98) lab.push({ t, x: u.x, y: clamp(u.y, 0.06, 0.94), c: 'way on' });
      };
      tag(L.who.pos, 2.05, `${L.who.name} saw it`);
      tag(me.sim, 0.25, me.data.name);
    }
    const waits = play && !this.editing && this.charge < 0 && this.waitNear();
    if (waits) {
      const u = P.project(V(waits.p.x, waits.p.y + 0.3, waits.p.z));
      if (u.z > 0 && u.x > 0.02 && u.x < 0.98)
        lab.push({ t: waits.d.name, x: u.x, y: clamp(u.y, 0.06, 0.94), c: 'way on' });
    }
    if (this.found && play && !this.editing && me.st === 'hand' && !me.join && this.charge < 0) {
      const S = this.found,
        on = this.taken,
        q = on ? S.spot : S.k.a.pos,
        u = P.project(V(q.x, q.y + (on ? 0.25 : 2.05), q.z));
      if (u.z > 0 && u.x > 0.02 && u.x < 0.98 && !(on && Math.hypot(me.a.pos.x - q.x, me.a.pos.z - q.z) < 1.3))
        lab.push({
          t: on ? 'Throw from here' : `${S.k.name} found a shot`,
          x: u.x,
          y: clamp(u.y, 0.06, 0.94),
          c: 'way on',
        });
    }
    ui.arrow(ar);
    ui.labels(lab);
    if (me.st === 'sea') {
      this.seaT -= dt;
      const s = me.sim;
      if (!this.bird?.got) this.cf.drift(s, dt, this.seaT, this.seaL ?? 0);
      if (!(this.bird?.got && !this.bird.off))
        me.ball.position.set(s.x, this.phys.seaY + 0.012 + Math.sin(this.t * 2) * 0.02, s.z);
      const d = Math.hypot(s.x - me.a.pos.x, s.z - me.a.pos.z);
      this.canGrab = !this.bird?.got && d < this.cf.grab[0] && me.a.pos.y < this.cf.grab[1];
      if (!this.bird)
        ui.chase(
          this.canGrab
            ? `<kbd>E</kbd> Lie down and grab ${esc(me.data.name)}`
            : `${esc(me.data.name)} is in ${this.cf.sea}! ${d < 26 && (this.cf.reach?.(s) ?? true) ? this.cf.dash : 'Hope for a miracle'} ${Math.max(0, Math.ceil(this.seaT))}`,
        );
      if (this.seaT <= 0 && me.st === 'sea') this.gone(me, 'sea');
    } else if (play && !this.sneak) {
      const s = me.sim;
      ui.chase(
        this.bugnet
          ? this.bugnet.say || ''
          : me.st === 'loose' && s && !me.rest && this.cf.danger(s)
            ? `${esc(me.data?.name || 'It')} is heading for ${this.cf.sea}. Run!`
            : '',
      );
    }
    if (this.sneak && !this.editing) {
      this.sneak.hud?.();
      return;
    }
    this.near = null;
    if (!m && play)
      for (const k of [this.juno, this.teo])
        if (
          k.a.pos.distanceTo(me.a.pos) < (this.found?.k === k ? 3.2 : 2.4) &&
          !(this.near && this.near === this.found?.k)
        )
          this.near = k;
    const h = [];
    if (play && !this.editing) {
      if (this.isSpectating?.()) {
        h.push('<kbd>1</kbd>–<kbd>4</kbd>React', '<kbd>Arrows</kbd>Orbit camera', '<kbd>J</kbd>The scrotum');
      } else if (me.pk) {
        if (me.pk.mode === 'hang')
          h.push(
            ...(me.pk.clear
              ? ['<kbd>W</kbd>Pull up', '<kbd>A D</kbd>Shimmy']
              : ['<kbd>W</kbd>+<kbd>Shift</kbd>Lunge up', '<kbd>A D</kbd>Shimmy / +<kbd>Shift</kbd>Lunge']),
            '<kbd>S</kbd>+<kbd>Shift</kbd>Kick off',
            '<kbd>X</kbd>Drop',
          );
        else if (me.pk.mode === 'wallrun') h.push('<kbd>Shift</kbd>Wall kick');
        else if (me.pk.mode === 'climb')
          h.push('<kbd>W A S D</kbd>Slow climb', '<kbd>Shift</kbd>Kick off', '<kbd>X</kbd>Drop');
      } else {
        if (me.st === 'buried')
          h.push(
            this.dug?.near ? 'Hold <kbd>E</kbd>Dig' : 'Your ball is in the snow. Go and dig',
            '<kbd>R</kbd>Ask a friend',
          );
        if (!this.searching(me) && this.netCan()) h.push('Hold <kbd>E</kbd>Bug net');
        if (this.transit) h.push(...this.transit.hints());
        const drain = this.drainHint();
        if (drain) h.push(drain);
        const dog = this.dogs?.offer();
        if (dog) h.push(dog.t);
        if (me.st === 'mouth') h.push('<kbd>R</kbd>Call them over');
        if (m && m.cur !== me) h.push(`${esc(m.cur.name)}'s turn. Watch this`);
        else if (
          this.nearDisp() &&
          !m &&
          me.st !== 'fly' &&
          me.st !== 'buried' &&
          !(this.near && this.near === this.found?.k && !this.taken)
        )
          h.push(
            `<kbd>E</kbd>${this.save.tokens?.length ? 'Use your golden token' : this.save.coins > 0 ? 'Get a ball (1 coin)' : 'Ball machine (needs a coin)'}`,
          );
        else if (!dog && this.near && me.data && me.st === 'hand' && !me.join && this.charge < 0 && !this.run)
          h.push(
            this.found?.k === this.near && !this.taken
              ? `<kbd>E</kbd>Try ${this.near.name}'s shot`
              : `<kbd>E</kbd>Play ${this.near.name} for letters`,
          );
        if (this.pkPrompt === 'vault') h.push('<kbd>Shift</kbd>Vault');
        else if (this.pkPrompt === 'climb') h.push('<kbd>Shift</kbd>Climb up');
        else if (this.pkPrompt === 'grab') h.push('<kbd>Shift</kbd>Grab ledge');
        else if (this.pkPrompt === 'slowclimb') h.push('<kbd>Shift</kbd>Slow climb');
        else if (this.pkPrompt === 'wallrun') h.push('<kbd>Shift</kbd>Wall run');
        if (me.st === 'hand' && !me.join && me.data && !(m && m.cur !== me)) {
          if (this.charge >= 0)
            h.push(
              this.hadLine ? 'Let go in the <b class="g">green</b>' : 'No line. Move your aim',
              '<kbd>F</kbd>Behind the back',
              '<kbd>X</kbd>Cancel',
            );
          else
            h.push(
              '<kbd>Space</kbd>Hold to wind up',
              ...(m && m.phase === 'copy'
                ? []
                : m
                  ? [`<kbd>C</kbd>${this.call ? 'Change the call' : 'Call a shot'}`]
                  : this.run
                    ? ['<kbd>G</kbd>Stop the run']
                    : [...(this.transit ? [] : ['<kbd>G</kbd>Dare me']), `<kbd>C</kbd>${this.call ? 'Change the call' : 'Call a shot'}`]),
              ...(this.save.balls.filter((b) => b.state === 'pocket').length > 1 ? ['<kbd>B</kbd>Switch ball'] : []),
              `<kbd>X</kbd>${this.lob ? 'High arc' : 'Flat arc'}`,
              ...(m || this.run ? [] : ['<kbd>Q</kbd>Bounce it as you walk']),
              '<kbd>J</kbd>The scrotum',
            );
        } else if (me.st === 'dribble') h.push('<kbd>Q</kbd>Tap as it comes up', 'Stop tapping to hold it');
        else if (me.st === 'fly' || me.join) h.push('<kbd>Space</kbd>Catch', '<kbd>Shift</kbd>Jump');
        else if (this.searching(me))
          h.push(
            `<kbd>R</kbd>${['Ask if anybody saw it', 'Ask them to point', 'Ask them for it'][Math.min(2, me.look?.asked || 0)]}`,
            '<kbd>J</kbd>Stop looking',
            ...(this.netCan() ? ['Hold <kbd>E</kbd>Bug net'] : []),
          );
        else if (me.st === 'loose' && !me.tossed) h.push('<kbd>R</kbd>Ask for it back');
      }
    }
    const showGrip =
      play &&
      (me.pk?.mode === 'climb' || (me.pk?.mode === 'hang' && !me.pk.clear) || me.pk?.mode === 'lunge') &&
      (me.grip ?? 1) < 0.92;
    ui.grip(showGrip ? me.grip : -1);
    ui.hint(h.map((x) => `<div>${x}</div>`).join(''));
    if (!(this.charge > 0.03 && play)) ui.danger('');
    ui.ball(
      me.data,
      `${me.data && me.data.id === this.save.fav ? '★ Favorite. ' : ''}${this.save.coins} coin${this.save.coins === 1 ? '' : 's'}`,
    );
    const cam = P.cam,
      rt = V(1, 0, 0).applyQuaternion(cam.quaternion),
      sp = (p) => {
        const d = V(...p).sub(cam.position),
          l = d.length();
        return [l, d.dot(rt) / l];
      };
    const [bd, bp] = sp(this.cf.tunes);
    Snd.boombox(0.42 / (1 + bd * 0.34), bp * 0.8);
    const loud = w.loudest?.(cam.position);
    if (loud) {
      const [d, p] = sp([loud.x, 1.2, loud.z]);
      Snd.engine(d, p);
    } else Snd.engine(99, 0);
  },
};
