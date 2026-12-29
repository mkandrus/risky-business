// What the screen tells you: hints, the reticle, sheets, and the scrotum (the pouch your balls travel in; its list is in passport.js).
// Mixed into Game.prototype by game.js, so `this` is the game.
import { F } from './net/friends.js';
import { D, choose } from './detail.js';
import { THREE } from './render.js';
import { traitOf, kindOf } from './ball.js';
import { simulate, meet } from './shots.js';
import { throwAt } from './sim/throw.js';
import { SIGS } from './sim/signature.js';
import { holding, canUp } from './sim/mover.js';
import { ABILITIES } from './sim/abilities.js';
import * as Snd from './audio.js';
import { esc } from './ui.js';
import { seeing } from './bond.js';
import { PLACES, homeOf } from './places.js';
import { fareOf, openTown } from './fares.js';
import { clamp } from './util.js';
import { spots } from './parts.js';
import { bagHtml, showSeason, bindControls, about, lookOf, textSize, SIZES, DOORS } from './ui/bag.js';
import { bindTownTab } from './adventure/ui.js';
import { pendingLevel } from './balls/perks.js';
import { tabs } from './ui/nav.js';
import { capsule } from './ui/shapes.js';
import { hints, MODES } from './ui/hints.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// on everything drawn over the street: cream, and mint for "now" or "it works"
const CREAM = '#fffaf0',
  MINT = '#8fe3cf';
export const Hud = {
  // ---------- sheets ----------
  openSheet(html, acts = {}, cls = '') {
    document.exitPointerLock?.();
    this.keys = {};
    this.cancel();
    Snd.tension(-1);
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
      `<div><h2>Play for letters</h2><div class="spell" aria-hidden="true">${[...'RISKY'].map((c, i) => `<i>${capsule(['hot', 'butter', 'mint', 'pink', 'lilac'][i], { base: ['#fffaf0', '#f3cdb0'] })}${c}</i>`).join('')}</div><p>Miss their shot, take a letter.${this.rules.coins ? ' Winner gets 3 coins.' : ''}</p><div class="row"><button class="hot" data-a="one">Play ${k.name}</button><button data-a="both">Play both</button></div>${this.rules.lose ? '' : '<h3>Same screen</h3><p>2 to 16 players, taking turns</p><div class="row"><button data-a="people">Players</button></div>'}<button class="txt" data-a="close">Back</button></div>`,
      {
        one: () => this.startMatch([k]),
        both: () => this.startMatch([k, o]),
        people: () => this.lineUp(),
      },
    );
  },
  swapBall() {
    if (this.match?.stranger) return; /* the ball at stake is the ball you play with */
    if (this.save.free) return this.freeBall(); /* two dozen are too many to go through one by one */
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
    this.ui.news(traitOf(next).label);
  },
  /** the settings, in the bag and in the opening menu */
  bindSettings(e) {
    const S = this.save;
    const z = e.querySelector('[data-size]');
    z.onclick = () => {
      const q = SIZES[(SIZES.findIndex((v) => v[0] === (S.text || 1)) + 1) % SIZES.length];
      S.text = q[0];
      z.textContent = q[1];
      textSize(S);
      this.persist();
      Snd.sfx.tick();
    };
    const hb = e.querySelector('[data-hints]');
    hb.onclick = () => {
      const q = MODES[(MODES.findIndex((v) => v[0] === hints.mode()) + 1) % MODES.length];
      hints.mode(q[0]);
      hb.textContent = q[1];
      Snd.sfx.tick();
    };
    const pic = e.querySelector('[data-picture]');
    pic.onclick = () => {
      choose(D.light ? 'full' : 'light');
      this.persist();
      this.flush();
      location.reload();
    };
    this.bindRows(e);
    bindControls(e);
  },
  /** at: the page to open it on */
  journal(at) {
    hints.did('bag');
    if (this.net) return this.net.menu();
    if (this.sneak?.done || (this.me.data && this.me.st !== 'hand' && !this.searching()) || this.me.pend) return;
    const S = this.save,
      e = this.openSheet(
        bagHtml(this),
        {
          home: () => this.travel(homeOf(this.save)),
          quit: () => (this.match?.stranger ? this.strangerQuit() : this.dropMatch()),
          quitAdv: () => this.advModeCancel?.(),
          tapes: () => this.shelf(),
          menu: () => this.leave?.(),
        },
        'wide',
      );
    tabs(e, 'bag', typeof at === 'string' ? at : undefined);
    const show = (id) => {
      const b = S.balls.find((q) => q.id === id),
        a = e.querySelector('.about');
      if (!b || !a) return;
      e.querySelectorAll('[data-look-at]').forEach((q) => q.setAttribute('aria-pressed', q.dataset.lookAt === id));
      a.innerHTML = about(this, b);
      a.querySelectorAll('[data-b]').forEach(
        (q) =>
          (q.onclick = () => {
            this.stopLooking();
            this.you.equip(b);
            this.you.a.hold = 1;
            this.zone = null;
            this.persist();
            this.closeSheet();
          }),
      );
      a.querySelectorAll('[data-r]').forEach(
        (q) =>
          (q.onclick = () => {
            this.stopLooking();
            this.you.equip(b);
            this.persist();
            this.ui.sheet('');
            this.travel('chapel');
          }),
      );
      a.querySelectorAll('[data-lvlup]').forEach(
        (q) =>
          (q.onclick = () => {
            this.openLevelUp?.(b);
          }),
      );
      this.bindBalls(a);
    };
    e.querySelectorAll('[data-look-at]').forEach((b) => (b.onclick = b.onfocus = () => show(b.dataset.lookAt)));
    // the one in your hand, or else the first on the shelf: lost ones come last
    const held = this.you.data?.id;
    show(S.balls.some((q) => q.id === held) ? held : e.querySelector('[data-look-at]')?.dataset.lookAt);
    e.querySelectorAll('[data-door]').forEach(
      (b) =>
        (b.onclick = () => {
          this.closeSheet();
          DOORS[b.dataset.door].go(this);
        }),
    );
    this.bindSettings(e);
    bindTownTab?.(this, e);
    // paying for the way to a new town, once. The second press pays
    e.querySelectorAll('[data-open]').forEach(
      (b) =>
        (b.onclick = () => {
          const id = b.dataset.open;
          if (!b.dataset.sure) {
            b.dataset.sure = 1;
            b.textContent = `Pay ${fareOf(id)}?`;
            return void Snd.sfx.tick();
          }
          if (!openTown(S, id)) return;
          this.persist();
          Snd.sfx.coin();
          this.journal('places');
          this.ui.el.querySelector(`[data-t="${id}"]`)?.focus();
        }),
    );
    // which season of a town its card shows. Nobody goes anywhere yet
    e.querySelectorAll('[data-season]').forEach(
      (b) =>
        (b.onclick = () => {
          showSeason(this, b.dataset.season);
          Snd.sfx.tick();
          this.journal('places');
          this.ui.el.querySelector(`[data-season="${b.dataset.season}"]`)?.focus();
        }),
    );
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
        ? { t: '<kbd>E</kbd> Insert coin' }
        : { t: '<kbd>W A S D</kbd> Go to the machine', at: V(D.x, D.y + 1.55, D.z), n: 'Ball machine' };
    }
    if (this.run || !this.tut || !first) return null;
    const n = this.surf(first).label;
    if (this.tut === 1) {
      if (me.st === 'fly')
        return me.judge?.events.length
          ? {
              t:
                this.ringAt && Math.hypot(this.ringAt.x - me.a.pos.x, this.ringAt.z - me.a.pos.z) > 0.8
                  ? '<kbd>W A S D</kbd> Go to the ring'
                  : '<kbd>Space</kbd> Catch',
            }
          : null;
      if (me.st !== 'hand') return null;
      return this.charge >= 0
        ? { t: 'Let go in green' }
        : { t: `<kbd>Space</kbd> Aim at ${n}, hold`, at: this.targetAt(first), n };
    }
    if (this.editing)
      return c && (c.hits.length || c.into)
        ? { t: '<kbd>C</kbd> Done' }
        : { t: `<kbd>Space</kbd> Point at ${n}, tap`, at: this.targetAt(first), n };
    if (!c) return me.st === 'hand' ? { t: '<kbd>C</kbd> Call a shot' } : null;
    return me.st === 'hand' ? { t: 'Now do it' } : null;
  },
  feedback(dt) {
    if (this.sneak && (this.sneak.done || this.mode !== 'play')) {
      this.ui.meter(null);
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
    const play = this.mode === 'play',
      air = play && !this.sneak && (me.st === 'fly' || m?.cur?.st === 'fly');
    ui.hush(air);
    // aim arc: how much you can see depends on how well you know the ball
    if (!this.tfx && this.charge > 0.03 && play) {
      const h = this.aimHand(),
        q = this.aim || this.aimPoint(),
        b = throwAt(this.phys, me.spec(), h, q.p, this.pw, this.lob || this.back, this.phys.now),
        L = seeing(me.data),
        max = [1, 1, 2, 3, 5][L],
        tail = [9, 26, 26, 30, 70][L];
      let n = 0,
        left = -1,
        last = null;
      const path = [];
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
          if (i % 2 === 0) {
            path.push([s.x, s.y, s.z]);
            if (left >= 0 && --left < 0) return false;
          }
          if (this.back && i > 10) return false;
        },
      );
      w.setDots(path, '#ffffff');
    } else w.setDots([]);
    // how likely this throw is to lose the ball, in a word over the ring. It says more, sooner, than any meter
    let risky = null;
    if (this.rules.lose && play && this.charge > 0.03 && me.human && me.data && !this.sneak) {
      const h = this.aimHand(),
        at = (this.aim || this.aimPoint()).p,
        spec = me.spec();
      risky = this.riskAim(() => throwAt(this.phys, spec, h, at, this.pw, this.lob || this.back, this.phys.now));
    }
    ui.danger(...(risky || ['']));
    (this.tfx || ui).meter(
      play && me.st === 'hand' && !me.pend && me.data && (!m || m.cur === me) && !this.dare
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
    ui.run(this.net ? null : this.run, this.streak); // in a room the board at the top says it for everybody
    if (!m) {
      const sp = this.net
        ? this.net.mark()
        : (this.run && this.call && this.spot) || this.found?.spot || this.advSpot?.();
      w.x.visible = !!sp;
      if (sp?.x !== undefined) w.x.position.set(sp.x, sp.y + 0.015, sp.z);
    }
    // where to be
    let ring = null;
    if (play && me.st === 'fly' && me.sim && !me.judge?.call.sac) {
      const ok = (q) => q.vy < 2.5 && q.y - me.a.pos.y < 1.62;
      ring = this.tfx
        ? this.tfx.meet(me)
        : meet(this.phys, me.sim, me.a.pos, { judge: me.judge, speed: 4.4, react: 0.04, T: 3.6, ok }) ||
          meet(this.phys, me.sim, me.a.pos, { judge: me.judge, speed: 30, react: 0, T: 3.6, ok });
    }
    if (ring && !this.tfx) {
      const g = this.phys.ground(ring.x, ring.y, ring.z, this.phys.now, 'crew'),
        k = 0.32 + Math.min(1.6, ring.t * 0.85);
      w.ring.visible = w.pin.visible = true;
      w.ring.position.set(ring.x, g + 0.02, ring.z);
      w.ring.scale.setScalar(k);
      w.pin.position.set(ring.x, g + 0.02, ring.z);
    } else w.ring.visible = w.pin.visible = false;
    this.ringAt = ring;
    const cd = me.sim ? this.catchDist(me) : 9;
    if (!this.tfx)
      w.halo2(
        play && me.st === 'fly' && me.judge?.ready && me.sim && !me.judge.call.into && !me.judge.call.sac
          ? me.sim
          : null,
        cd,
        this.catchChance(cd),
      );
    const on = play && (me.st === 'fly' || (me.st === 'loose' && Math.hypot(me.sim.vx, me.sim.vy, me.sim.vz) > 2));
    if (!this.tfx) w.pushTrail(me.ball.position, on, me.data?.col[0], me.ball.scale.x);
    // targets
    const hl = {},
      q = play && this.editing ? this.aimPoint() : null;
    const at = q ? this.pointed(q) : null;
    this.hover = at?.id || null;
    const c = this.call;
    if (c) {
      c.hits.forEach((s, i) => {
        const done =
          me.judge && me.st === 'fly' && m?.cur !== this.juno && m?.cur !== this.teo
            ? me.judge.i > i
            : (m && !m.pl?.human && m.cur.judge && m.cur.st === 'fly' && m.cur.judge.i > i) ||
              (this.tfx && this.charge >= 0 && this.tfx.path.got > i);
        hl[s] = done ? MINT : CREAM;
      });
      if (c.into) hl[c.into] = CREAM;
    }
    if (this.hover && ui.device !== 'touch') {
      hl[this.hover] = MINT;
    }
    if (this.flash) hl[this.flash.s] = '#ffffff';
    w.highlight(hl);
    // with a finger you tap on it instead (pickAt), so the middle of the screen means nothing
    const tapped = ui.device === 'touch' && this.editing;
    if (q && !tapped)
      lab.push({
        t: this.hover ? this.surf(this.hover).label + (this.advWear?.(this.hover) || '') : 'nothing here',
        x: 0.5,
        y: 0.5 + 0.045,
      });
    if (me.st === 'fly' && me.call?.spin && !me.did.spin) {
      const u = P.project(V(me.a.pos.x, me.a.pos.y + 2.05, me.a.pos.z)),
        n = Math.min(99, Math.round((Math.abs(this.turned || 0) / 5.6) * 100));
      if (u.z > 0)
        lab.push({ t: n < 5 ? 'Run in a circle' : `Spin ${n}%`, x: u.x, y: clamp(u.y, 0.06, 0.94), c: 'way on' });
    }
    if (at?.next) lab.push({ t: `X: ${this.surf(at.next).label}`, x: 0.5, y: 0.5 - 0.062, c: 'alt' });
    if (c && !this.editing && !air && this.charge < 0)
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
            c: 'n' + (hl[s] === MINT ? ' done' : ''),
          });
      });
    ui.call(this.editing || (c && play && !air) ? c : null, this.phys.surf, {
      edit: this.editing,
      match: !!m,
      exact: !this.net,
      who: m && !m.pl?.human ? m.cur.name + ':' : this.run ? 'Dare:' : '',
      done: me.st === 'fly' && me.judge && me.call && me.judge.ready,
    });
    // off-screen ball
    let ar = null;
    const bs =
      m && !m.pl?.human && m.cur.st === 'fly' ? m.cur.ball : me.st !== 'hand' && me.st !== 'none' ? me.ball : null;
    if (play && bs && !this.tfx) {
      const u = P.project(bs.position);
      if (u.z < 0 || u.x < 0.02 || u.x > 0.98 || u.y < 0.02 || u.y > 0.98) {
        let x = (u.x - 0.5) * u.z,
          y = (u.y - 0.5) * u.z;
        const a = Math.atan2(y * this.ui.H, x * this.ui.W);
        ar = ui.edge(a);
      }
    }
    const gd = this.guide();
    // online, and nothing has been heard from the others for a while: they are being looked for
    const N = this.net?.session && !this.net.room.hosting && this.net.session.quality(this.net.room.boss),
      cut = N && N.quiet > 2500;
    ui.task(cut ? 'Connection lost. Trying again' : gd ? gd.t : '', !cut && this.editing);
    let to = gd?.at ? { p: gd.at, n: gd.n } : null;
    if (!to && c && !this.editing && play && me.st === 'hand' && (!m || m.pl?.human)) {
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
          a = Math.atan2(y * this.ui.H, x * this.ui.W);
        ar = ui.edge(a);
        lab.push({ t: to.n, x: clamp(ar.x, 0.1, 0.9), y: ar.y + (ar.y > 0.5 ? -0.05 : 0.05), c: 'way' });
      } else if (!to.off) lab.push({ t: to.n, x: u.x, y: u.y - 0.04, c: 'way on' });
    }
    if (this.found && play && !this.editing && me.st === 'hand' && this.charge < 0) {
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
    if (!this.net) {
      const see = (p, t, c, far = 0.98) => {
        const u = P.project(p);
        if (u.z > 0 && u.x > 1 - far && u.x < far) lab.push({ t, x: u.x, y: clamp(u.y, 0.06, 0.94), c });
      };
      const free = play && !this.editing && this.charge < 0,
        chalk = free && this.markLabel(),
        waits = free && this.waitNear(),
        L = me.look;
      if (chalk) see(chalk.p, chalk.t, 'alt');
      if (waits) see(V(waits.p.x, waits.p.y + 0.3, waits.p.z), waits.d.name, 'way on');
      /* somebody points: who it is, and the ball itself. Or you asked for an arrow in the settings */
      if (play && me.sim && this.searching(me) && (L?.point > 0 || this.auto('point'))) {
        if (L?.point > 0) see(V(L.who.pos.x, L.who.pos.y + 2.05, L.who.pos.z), `${L.who.name} saw it`, 'way on');
        see(V(me.sim.x, me.sim.y + 0.25, me.sim.z), me.data.name, 'way on');
        const u = P.project(me.ball.position);
        if (u.z < 0 || u.x < 0.02 || u.x > 0.98 || u.y < 0.02 || u.y > 0.98) {
          const c = P.cam,
            q = me.ball.position.clone().sub(c.position).applyQuaternion(c.quaternion.clone().invert());
          ar = ui.edge(Math.atan2(-q.y, q.x));
        }
      }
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
            ? `<kbd>E</kbd> Grab ${esc(me.data.name)}`
            : `${esc(me.data.name)} is in ${this.cf.sea}! ${d < 26 && (this.cf.reach?.(s) ?? true) ? this.cf.dash : ''} ${Math.max(0, Math.ceil(this.seaT))}`,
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
    if (!m && play && !this.net)
      for (const k of [this.juno, this.teo])
        if (
          k.a.pos.distanceTo(me.a.pos) < (this.found?.k === k ? 3.2 : 2.4) &&
          !(this.near && this.near === this.found?.k)
        )
          this.near = k;
    // one hint: what matters now, until you have done it a few times. H shows them all, and so does a touch screen, where a hint is a button
    const h = [],
      H = hints,
      list = H.list || ui.device === 'touch',
      offer = this.near && this.near === this.found?.k && !this.taken && !(this.nearDisp() && !m);
    H.near = !!(this.near || this.nearDisp());
    H.tick(dt, this, me, ui.device === 'pad');
    if (play && !this.editing && !(gd && !list)) {
      if (m && m.cur !== me) {
        if (list) h.push(`${esc(m.cur.name)}'s turn`);
      } else if (this.nearDisp() && !m && me.st !== 'fly' && !offer) {
        if (this.net) this.net.canSwap && h.push('<kbd>E</kbd>Pick a ball');
        else if (this.save.free) H.want('use') && h.push('<kbd>E</kbd>Pick a ball');
        else if (H.want('use') || this.save.tokens?.length)
          h.push(
            `<kbd>E</kbd>${this.save.tokens?.length ? 'Golden token' : this.save.coins > 0 ? 'Ball: 1 coin' : 'Ball: no coin'}`,
          );
      } else if (this.nearStand?.() && !m && !this.run && !this.advModeActive?.() && me.st !== 'fly') {
        h.push(`<kbd>E</kbd>Open ${esc(this.nearStand().name)}`);
      } else if (
        this.nearChallenger?.() &&
        !m &&
        !this.run &&
        !this.advModeActive?.() &&
        me.st === 'hand' &&
        this.charge < 0
      ) {
        const nc = this.nearChallenger();
        h.push(`<kbd>E</kbd>${nc.kind === 'boss' ? `Boss: ${esc(nc.data.name)}` : `Talk to ${esc(nc.data.name)}`}`);
      } else if (this.near && me.data && me.st === 'hand' && this.charge < 0 && !this.run) {
        if (offer) h.push(`<kbd>E</kbd>Try ${this.near.name}'s shot`);
        else if (H.want('use')) h.push(`<kbd>E</kbd>Play ${this.near.name}`);
      } else if (this.dogs?.hand)
        h.push(this.dogs.hand.ball ? '<kbd>E</kbd>Ask for it' : `<kbd>E</kbd>Hold: pet ${esc(this.dogs.hand.name)}`);
      if (holding(me.p)) {
        // hanging from an edge both hands are busy: nothing about throwing or catching
        h.length = 0;
        if (canUp(this.sim, me.p)) h.push('<kbd>Shift</kbd>Up');
        h.push('<kbd>Slide</kbd>Let go');
      } else if (me.st === 'hand' && me.data && !(m && m.cur !== me)) {
        // the signature move: with a full meter, and the same button takes it back (Freeplay/Online only)
        if (this.rules.sigs && me.p.sig && (me.p.sigOn || me.p.meter >= 1) && H.want('sig'))
          h.unshift(`<kbd>Sig</kbd>${me.p.sigOn ? 'Cancel' : esc(SIGS[me.p.sig].name)}`);
        if (
          !m &&
          !this.run &&
          !this.advModeActive?.() &&
          this.rules.story &&
          pendingLevel(me.data) > 0 &&
          this.charge < 0
        )
          h.unshift(`<kbd>L</kbd>Level up ${esc(me.data.name)}`);
        if (this.charge >= 0)
          h.push(
            ...(this.hadLine
              ? H.want('green')
                ? ['Let go in <b class="g">green</b>']
                : []
              : H.want('cancel', 'noline' + ((this.t / 60) | 0))
                ? ['<kbd>X</kbd>No line. Cancel']
                : []),
            ...(H.want('back') ? ['<kbd>F</kbd>Behind the back'] : []),
            ...(this.hadLine && ui.device !== 'touch' && H.want('cancel') ? ['<kbd>X</kbd>Cancel'] : []),
          );
        else {
          const pocket = this.save.balls.filter((b) => b.state === 'pocket').length,
            mine = m && m.phase !== 'copy',
            i = h.length,
            call =
              (mine || (!m && !this.run)) &&
              H.want('call', mine && !this.call ? 'turn' : 'free') &&
              `<kbd>C</kbd>${this.call ? 'Change call' : 'Call shot'}`;
          if (call && mine && !this.call) h.push(call); // nothing else counts before that
          if (H.want('wind')) h.push('<kbd>Space</kbd>Throw');
          if (this.run) h.push('<kbd>G</kbd>Stop');
          else if (!m && !this._adv && !this.transit && !this.terminal && H.want('dare', this.place.name))
            h.push('<kbd>G</kbd>Dare');
          if (call && !h.includes(call)) h.push(call);
          if (pocket > 1 && H.want('switch', String(pocket))) h.push('<kbd>B</kbd>Switch ball');
          if (ui.device !== 'touch') {
            if (H.want('sprint')) h.push('<kbd>Sprint</kbd>Sprint');
            if (H.want('slide')) h.push('<kbd>Slide</kbd>Slide');
          }
          if (!m && !this.run && H.want('bounce')) h.push('<kbd>Bounce</kbd>Bounce it');
          if (H.want('arc')) h.push(`<kbd>X</kbd>${this.lob ? 'High arc' : 'Flat arc'}`);
          if (H.want('bag', String(this.save.balls.length))) h.push('<kbd>J</kbd>Scrotum');
          if (H.all <= 0 && H.mode() === 'learn') h.length = Math.min(h.length, i + 3);
          if (h.length === 0 && H.lost()) h.push('<kbd>H</kbd>Help');
        }
      } else if (me.st === 'fly' && (list || !me.call?.spin || me.did.spin)) {
        if (H.want('catch', 'drops' + (H.drops || 0))) h.push('<kbd>Space</kbd>Catch');
        if (this.rules.sigs && me.b.sigR && H.want('sig')) h.push(`<kbd>Sig</kbd>${esc(SIGS[me.b.sigR].name)}`);
        const trick = ABILITIES[me.spec().kind || 0];
        if (/^(Press|Hold)|Press to/.test(trick?.say || '') && H.want('trick', trick.id))
          h.push(`<kbd>F</kbd>${trick.name}`);
        if (H.want('jump')) h.push('<kbd>Shift</kbd>Jump');
      } else if (me.st === 'dribble') {
        h.length = 0;
        if (H.want('bounce')) h.push('<kbd>Bounce</kbd>Tap as it comes up');
      } else if (this.searching(me))
        h.push(
          `<kbd>E</kbd>${['Who saw it?', 'Ask them to point', 'Ask them for it'][Math.min(2, me.look?.asked || 0)]}`,
          '<kbd>J</kbd>Stop looking',
        );
      else if (me.st === 'loose' && !me.tossed && H.want('ask')) h.push('<kbd>E</kbd>Ask for it');
      /* these are about something right next to you, so they come first, known or not */
      if (this.rules.search) {
        const drain = this.drainHint();
        if (this.netCan()) h.unshift('<kbd>E</kbd>Hold: bug net');
        else if (drain) h.unshift(drain);
      }
      if (this.transit || this.terminal) h.unshift(...(this.transit || this.terminal).hints());
    }
    const say = this.net ? this.net.hints(h, list) : h,
      gate = this.gateHint(),
      icicle =
        play && !this.editing && !m && !this.run && !this.advModeActive?.() && me.st !== 'fly'
          ? this.nearIcicle?.()
          : null;
    if (icicle) say.unshift(`<kbd>E</kbd>${esc(icicle.say)}`);
    if (gate) say.unshift(gate);
    if (F.party) say.unshift(...F.party.hints());
    this.gateShow();
    ui.hint(
      (list ? say : say.slice(0, 1)).map((x) => `<div>${x}</div>`).join(''),
      this.charge >= 0 || me.a.speed > 0.6,
    );
    ui.ball(me.data, this.rules.coins ? `${this.save.coins} coin${this.save.coins === 1 ? '' : 's'}` : '');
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
