// The game with real people in it: puts everybody from a Room into a Game, draws them from session.view(), and turns events into sound,
// sparks and words. While it is attached, game.net is this object; game.js asks it a few questions and leaves the rest alone.
import { THREE } from '../render.js';
import { Sim } from '../sim/sim.js';
import { BALL, MAXP } from '../sim/state.js';
import { BTN, pack } from '../sim/input.js';
import { wakeDogs } from '../sim/dogs.js';
import { READY as DOGS } from '../dogs/index.js';
import { SIGS } from '../sim/signature.js';
import { STATS } from '../cast/index.js';
import { ABILITIES } from '../sim/abilities.js';
import { newActor } from '../anim/pick.js';
import { standIn } from '../cast/index.js';
import { find } from './cast.js';
import { BallMesh, kindOf, traitOf, specOf } from '../ball.js';
import { Judge, sentence, risk, riskWord } from '../shots.js';
import { TOP_NAME } from './clean.js';
import { TOP, worth, ranked } from './top.js';
import { newCall } from '../loop.js';
import { catchDist } from '../sim/throw.js';
import { esc } from '../ui.js';
import { T } from '../tuning.js';
import * as Snd from '../audio.js';
import { clamp, damp } from '../util.js';
import { Rules } from './rules.js';
import { digest } from './digest.js';
import { spotFor } from './land.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const IDS = Array.from({ length: MAXP }, (_, i) => 'p' + i),
  CREW = ['you', 'juno', 'teo'],
  // the last one is not 'sea': that is the offline swim, with a ball that drifts. Online the sea just keeps it until the rules bring it back
  MODES = ['none', 'hand', 'fly', 'loose', 'held', 'mouth'];
export const looks = CREW;
const WAITS = new Set([
  'release',
  'throw',
  'hit',
  'catch',
  'steal',
  'fumble',
  'spun',
  'ability',
  'whiff',
  'sigthrow',
  'sig',
  'sigend',
  'sigturn',
]);
/** a colour for every seat: on the name above the head, and in the lobby */
export const COLORS = [
  '#ff7a3d',
  '#7fe3c8',
  '#ffd23f',
  '#ff8fc0',
  '#7cc4ff',
  '#c6f04d',
  '#c9a6ff',
  '#ffffff',
  '#ff5d73',
  '#4de698',
  '#ffaa4c',
  '#6ee7ff',
  '#f79eff',
  '#e8ff6b',
  '#8ca6ff',
  '#ffc9b5',
];
/** something BallMesh can draw, whatever the other side sent */
export const drawable = (b) => ({
  bond: 0,
  ...b,
  kind: kindOf(b) ? b.kind : 'swirl',
  trait: traitOf(b) ? b.trait : 'true',
  seed: Number.isFinite(b.seed) ? b.seed : 7,
  scuffs: [],
});
export const scrap = (o) => {
  o.removeFromParent();
  o.traverse((q) => {
    for (const m of [].concat(q.material || [])) m.dispose?.();
    q.skeleton?.dispose?.();
  });
};
/** a body nobody needs any more. The new ones share outfits and count who wears them, so they put themselves away */
export const bury = (a) => {
  if (a.body?.dispose) return a.body.dispose();
  a.root.traverse((o) => o.geometry?.dispose());
  a.face_?.tex.dispose();
  scrap(a.root);
};
/** what somebody was lent for this turn, in words */
const gets = (l) =>
  [
    l.sig && SIGS[l.sig].name,
    l.kind && ABILITIES[l.kind].name,
    ...STATS.filter(([k]) => k in l).map(([, name]) => name),
  ].filter(Boolean);
/** a real person, with the same face as Kid in game.js: st, sim and pend can be read, but nobody can write to the simulation online */
class NetKid {
  constructor(net, slot, seat) {
    const g = net.game,
      me = slot === net.room.slot;
    Object.assign(this, { game: g, net, slot, id: IDS[slot], name: seat.name, human: me, person: true, letters: 0 });
    Object.assign(this, {
      put: {},
      judge: null,
      did: {},
      tt: 0,
      jy: 0,
      goal: null,
      call: null,
      far: 0,
      stuck: 0,
      steps: new Set(),
    });
    // what belongs to this person. `data` and `ball` below are what they are playing with, which may be a friend's
    this.owned = me && !seat.person ? net.ball : drawable(seat.ball);
    this.embody(seat);
    this.mesh = new BallMesh(g.R, this.owned);
    g.R.scene.add(this.mesh);
    this.wear = JSON.stringify([seat.look, seat.ball]);
    this.off = V();
    this.offT = 0;
  }
  get p() {
    return this.net.session.sim.players[this.slot];
  }
  get b() {
    return this.net.session.sim.balls[this.slot];
  }
  /** the person whose ball this one holds or has thrown */
  get lender() {
    return (this.b.own && this.net.kids[this.b.own - 1]) || this;
  }
  get ball() {
    return this.lender.mesh;
  }
  get data() {
    return this.lender.owned;
  }
  get st() {
    return MODES[this.b.mode];
  }
  set st(v) {}
  get sim() {
    const m = this.b.mode;
    return m === BALL.FLY || m === BALL.LOOSE ? this.b : null;
  }
  set sim(v) {}
  get pend() {
    return this.p.thr > 0 ? this.p : null;
  }
  set pend(v) {}
  spec() {
    const t = this.b;
    return {
      r: t.r,
      e: t.e,
      ex: t.ex,
      lop: t.lop,
      curve: t.curve,
      grav: t.grav,
      drag: t.drag,
      kind: t.kind,
      lvl: t.lvl,
      skip: this.id,
    };
  }
  /** they changed their ball or their clothes */
  /** the body they play with: the look, the way of moving and the throwing hand of seat.pick (an id from cast/) */
  embody(seat) {
    const g = this.net.game,
      was = this.a;
    this.pick = seat.pick;
    const who = seat.pick && find(seat.pick); // also somebody made in the game
    if (who) this.crew = standIn(who);
    else this.crew = CREW.includes(seat.look?.crew) ? seat.look.crew : CREW[this.slot % 3];
    this.a = newActor(g.crew[this.crew], this.crew, g.phys, who);
    g.lit?.(this.a.root);
    if (was) {
      this.a.pos.copy(was.pos);
      Object.assign(this.a, { yaw: was.yaw, face: was.yaw, gy: was.gy, hold: was.hold, look: was.look });
      this.a.root.position.copy(was.root.position);
      this.a.root.quaternion.copy(was.root.quaternion);
      bury(was);
    }
    g.R.scene.add(this.a.root);
  }
  update(seat) {
    this.name = seat.name;
    if (seat.pick !== this.pick) this.embody(seat);
    const w = JSON.stringify([seat.look, seat.ball]);
    if (w === this.wear) return;
    this.wear = w;
    this.owned = this.human && !seat.person ? this.net.ball : drawable(seat.ball);
    this.mesh.dress(this.owned);
  }
  dispose() {
    this.tag?.remove();
    bury(this.a);
    scrap(this.mesh);
  }
}
/** where people stand who have come in by a door together: in it, beside it and behind, wherever the floor goes on and nothing is in the way */
const byDoor = (phys, { at: [x, y, z], yaw }, slot) => {
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    free = [];
  for (const out of [0, 0.75, 1.5, 2.25, 3])
    for (const side of [0, -0.7, 0.7, -1.4, 1.4]) {
      const X = x + s * out + c * side,
        Z = z + c * out - s * side,
        Y = phys.ground(X, y + 1.2, Z, 0, 'crew');
      if (Math.abs(Y - y) < 0.3 && [0.5, 1, 1.6].every((h) => phys.near(X, Y + h, Z, 0, 'feet').d > 0.3))
        free.push({ x: X, y: Y, z: Z, yaw });
    }
  return free.length ? free[slot % free.length] : { x, y, z, yaw };
};
export class Online {
  constructor(game, room) {
    Object.assign(this, { game, room, session: null, kids: [], rule: { mode: room.mode, turn: -1, phase: '' } });
    const { phys, cf, place } = game;
    // the same town, but with up to MAXP places for people instead of the three kids
    this.movers = phys.movers;
    phys.movers = phys.movers.filter((m) => !m.crew);
    for (const i of IDS) phys.surf[i] = { label: 'somebody', mat: 'body', call: false, risk: 2 };
    this.sim = new Sim(phys, { ids: IDS, clamp: cf.walk, respawn: cf.respawn, floorY: Math.max(-14, cf.seaY - 2) });
    if (DOGS) wakeDogs(this.sim, cf.dogs); // before the fingerprint: whoever has another yard does not get in
    this.ball =
      game.you.data ||
      drawable({ name: 'Loaner', kind: 'swirl', trait: 'true', col: ['#ff5a1f', '#ffd23f', '#fff1d6'] });
    this.world = {
      sim: this.sim,
      rules: new Rules({ surf: phys.surf, place, cf, phys }),
      digest: digest(this.sim, place.name),
      safe: cf.safe,
      callable: (id) => !!phys.surf[id]?.call,
      spawn: (slot) => {
        const G = cf.gates?.[room.gate];
        if (G) return byDoor(phys, G, slot);
        const [x, z, yaw] = cf.start[slot % cf.start.length],
          k = Math.floor(slot / cf.start.length),
          y0 = phys.ground(x, 1.5, z, 0, 'crew');
        if (!k) return { x, y: y0, z, yaw };
        const at = spotFor(this.sim, x, y0, z, yaw, k);
        return { x: at.x, y: at.y, z: at.z, yaw };
      },
    };
  }
  /** the session has the host's state: step in */
  attach(session) {
    const g = this.game;
    this.session = session;
    this.kept = { sim: g.sim, session: g.session, kids: g.kids, you: g.you, me: g.me, match: g.match, st: g.you.st };
    for (const k of g.kids) k.a.root.visible = k.ball.visible = false;
    Object.assign(g, {
      net: this,
      sim: session.sim,
      session,
      kids: [],
      match: null,
      run: null,
      dare: null,
      call: null,
      editing: false,
    });
    this.soon = [];
    session.on((e) => this.hear(e));
    this.unroom = this.room.on((w) => w === 'change' && this.seats());
    this.shown = false;
    // when the page is hidden browsers stop drawing it, but the others still need us
    this.beat = this.heart(() => document.hidden && this.session && session.advance(0, this.say(true)));
    this.seats();
    this.score();
  }
  heart(f) {
    try {
      const u = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),15)'], { type: 'text/javascript' })),
        w = new Worker(u);
      w.onmessage = f;
      return () => (w.terminate(), URL.revokeObjectURL(u));
    } catch {
      const t = setInterval(f, 15);
      return () => clearInterval(t);
    }
  }
  /** a name above every head but our own. Words on the page, not in the picture: sharp at any quality */
  names(cam) {
    if (!this.tags) {
      this.tags = document.createElement('div');
      this.tags.className = 'tags';
      this.game.R.r.domElement.after(this.tags); // over the picture, under everything the game says
    }
    const at = V(),
      g = this.game,
      quiet = g.ui.open || g.mode !== 'play' || !!g.cine;
    for (const k of g.kids) {
      if (k.human) continue;
      const seat = this.room.seats[k.slot];
      let e = k.tag;
      if (!e) {
        e = k.tag = document.createElement('b');
        e.style.setProperty('--c', COLORS[k.slot]);
        this.tags.append(e);
      }
      const words = seat?.here === false ? `${k.name} (away)` : k.name;
      if (e.textContent !== words) e.textContent = words; // never as HTML: other people chose it
      const p = k.a.pos,
        far = cam.position.distanceTo(p);
      at.set(p.x, p.y + 2.02, p.z).project(cam);
      const seen = !quiet && at.z < 1 && Math.abs(at.x) < 1.1 && Math.abs(at.y) < 1.1;
      e.style.display = seen ? '' : 'none';
      if (!seen) continue;
      const x = (at.x * 0.5 + 0.5) * innerWidth,
        y = (0.5 - at.y * 0.5) * innerHeight,
        s = clamp(9 / far, 0.72, 1.15);
      e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${s.toFixed(2)})`;
      e.classList.toggle('turn', this.rule.mode === 'horse' && this.rule.turn === k.slot);
    }
  }
  /** everything as it was */
  detach() {
    const g = this.game;
    if (g.run) g.run = g.dare = g.spot = null;
    this.tags?.remove();
    this.tags = null;
    this.beat?.();
    this.unroom?.();
    for (const k of this.kids) k?.dispose();
    g.phys.movers = this.movers;
    if (!this.kept) return;
    const { st, ...was } = this.kept; // eslint-disable-line no-unused-vars
    Object.assign(g, was, { net: null, call: null, editing: false, zone: null });
    g.youAre(); // perhaps somebody else than before: picks change while playing
    for (const k of g.kids) {
      k.a.root.visible = true;
      k.ball.visible = k.st !== 'none';
    }
    g.world.x.visible = false;
    g.ui.score(null);
    g.phys.now = g.sim.t;
    this.session = null;
  }
  /** one body for everybody who is in the simulation */
  seats() {
    const g = this.game;
    if (!this.session) return;
    for (let s = 0; s < MAXP; s++) {
      const on = !!this.session.sim.players[s].on,
        seat = this.room.player(s); // whoever has the turn, if several people sit there
      if (!on && this.kids[s]) {
        this.kids[s].dispose();
        this.kids[s] = null;
      } else if (on && !this.kids[s] && seat) {
        const k = (this.kids[s] = new NetKid(this, s, seat)),
          p = this.session.sim.players[s];
        g.phys.surf[IDS[s]] = { label: k.name, mat: 'body', call: false, risk: 2 };
        k.a.pos.set(p.x, p.y, p.z);
        k.a.yaw = k.a.face = p.yaw;
      } else if (this.kids[s] && seat) this.kids[s].update(seat);
    }
    g.kids = this.kids.filter(Boolean);
    const me = this.kids[this.room.slot];
    if (me) {
      g.you = g.me = me;
      if (!this.shown) {
        this.shown = true;
        g.yaw = me.p.yaw;
        g.ct.set(me.a.pos.x, me.a.pos.y + 1.4, me.a.pos.z);
        g.cp.copy(g.ct);
      }
    }
  }
  get ready() {
    return this.kids[this.room.slot] ? true : false;
  }
  // ---------- questions from game.js ----------
  /** our input for this frame */
  say(idle) {
    const g = this.game,
      l = [];
    l[this.room.slot] = idle || !this.ready ? pack({ yaw: g.yaw }) : g.inputOf(g.me);
    return l;
  }
  /** before everything else in a frame */
  frame() {
    const s = this.session,
      q = this.world.rules.s,
      R = this.rule;
    // back after losing the connection: whatever the rules said in the meantime, this is where the match is now
    if (R.mode !== q.mode || R.turn !== q.turn || R.phase !== q.phase || (R.turn >= 0 && R.person !== q.person)) {
      R.mode = q.mode;
      if (q.turn < 0) Object.assign(R, { turn: q.turn, phase: q.phase });
      else this.ruled({ what: 'turn', slot: q.turn, person: q.person, phase: q.phase, call: q.call, spot: q.spot, loan: q.phase === 'copy' ? q.shot : null }); // prettier-ignore
    }
    if (this.on_ !== (this.on_ = s.sim.players.reduce((a, p) => a * 2 + p.on, 1))) this.seats();
    this.topFrame();
    const c = this.game.me.call;
    if (!this.game.editing && this.ready && c !== this.sent) {
      const run = this.game.run;
      if (run && c) (c.dare = run.begun ? 2 : 1), (run.begun = true);
      this.sent = c;
      const theirs = this.topTrying || (this.rule.phase === 'copy' && this.rule.turn === this.room.slot);
      if (!theirs) s.ask({ type: 'call', call: c });
    }
  }
  /** a key was pressed. true: it is dealt with, or means nothing online */
  press(c) {
    const g = this.game,
      R = this.rule,
      me = this.room.slot;
    if (g.editing) return false;
    if (this.topPress(c)) return true;
    if (c === 'KeyC') {
      if (R.mode === 'horse' && R.turn >= 0 && (R.turn !== me || R.phase === 'copy')) {
        g.ui.say(this.who(R.turn), R.turn === me ? 'You have to match it.' : 'Not your turn yet.', 2.2);
        return true;
      }
      return false;
    }
    if (c === 'KeyR') {
      // the signature move, also in flight. A ball that lies about, or has been away for long, comes back instead
      const b = g.me.b,
        away =
          b.mode === BALL.LOOSE || b.mode === BALL.MOUTH || (b.mode === BALL.FLY && b.tt > 2.5 && !b.sig && !b.sigR);
      g.pulse |= away ? BTN.RECALL : BTN.SIG;
      return true;
    }
    if (c === 'KeyE' && g.nearDisp() && this.canSwap) this.swap();
    if (c === 'KeyG') {
      if (g.run) this.stopRun();
      else this.startRun();
    }
    return ['KeyG', 'KeyE', 'KeyB', 'KeyT'].includes(c);
  }
  // ---------- dare runs ----------
  // Everybody has their own, all at the same time. The dares are thought up here, by the same sums as when you play alone; whether they
  // were done, and what for, the rules say on every computer (net/rules.js)
  startRun() {
    const g = this.game,
      k = g.me;
    if (this.rule.mode !== 'free' || !this.ready || k.st !== 'hand' || k.b.own || k.p.wind || k.p.thr) return;
    this.setCall(null);
    g.streak = 0;
    g.run = { score: 0, lives: 3, n: 0, begun: false };
    g.ui.stamp('Dare run', 'Three misses', 'good', 1.5);
    Snd.sfx.tape();
    g.nextDare(0.7);
  }
  /** over for us. told: the rules know already */
  stopRun(told) {
    const g = this.game,
      begun = g.run?.begun;
    g.run = g.dare = g.spot = null;
    g.streak = 0;
    this.setCall(null);
    if (begun && !told) this.session.ask({ type: 'call', call: null });
  }
  dared(e, me) {
    const g = this.game,
      k = this.kids[e.slot],
      r = this.world.rules.s.runs[e.slot];
    if (k && e.ok) {
      g.fx.pop(V(k.a.pos.x, k.a.pos.y + 2.2, k.a.pos.z), `+${e.pts}`, me ? 'gold' : 'mint');
      k.a.emote(e.pts >= 90 ? 'big' : 'pump', 1.05);
    }
    if (!me || !g.run) return;
    Object.assign(g.run, { score: r.score, lives: r.lives, n: r.n });
    g.streak = r.streak;
    if (e.ok) {
      Snd.sfx.land(e.pts / 10);
      g.ui.stamp('Landed it', sentence(e.call, g.phys.surf), 'yes', 1);
      this.setCall(null);
      g.nextDare(0.75);
    } else {
      Snd.sfx.bail();
      g.ui.stamp('Bail', r.lives > 0 ? 'Same one again' : '', 'bad', 1.3);
      // a new one, or it would not be told to the others
      const c = { ...newCall(), ...e.call };
      this.setCall(null);
      if (r.lives > 0) g.call = g.me.call = c;
    }
  }
  ranOut(e, me) {
    const g = this.game,
      n = this.who(e.slot),
      runs = Object.entries(this.world.rules.s.runs),
      first = e.score > 0 && runs.every(([s, r]) => +s === e.slot || r.best < e.score);
    if (!me) return e.score > 0 && g.ui.say(n, `${e.score} points in a dare run.${first ? ' Beat that.' : ''}`, 3);
    if (!g.run) return;
    this.stopRun(true);
    g.ui.stamp(
      first && runs.length > 1
        ? `${e.score}. You lead!`
        : e.best && e.score
          ? `${e.score}. New best!`
          : `${e.score} points`,
      `${e.n} landed. Press G to go again`,
      first || e.best ? 'yes' : 'good',
      3,
    );
    Snd.sfx.land(first ? 14 : 4);
  }
  /** may we take another ball now? Not in the middle of a match for letters, nor when everybody plays with the same one */
  get canSwap() {
    const k = this.game.me,
      R = this.rule;
    return (
      this.ready &&
      R.mode !== 'catch' &&
      !(R.mode === 'horse' && R.turn >= 0) &&
      k.st === 'hand' &&
      !k.b.own &&
      !k.p.wind &&
      !k.p.thr
    );
  }
  /** the ball machine: every ball of the family, and your own. The simulation hands it over, so everybody sees the same one */
  swap() {
    const g = this.game;
    g.pickBall({
      title: 'Pick a ball',
      now: this.ball,
      back: (b) => {
        g.closeSheet();
        if (!b || b === this.ball || !this.canSwap) return;
        const { r, e, ex, lop, curve, grav, drag, kind, lvl } = specOf(b);
        this.ball = b;
        g.save.netBall = b.house ? b.id : null;
        g.zone = null;
        this.room.set({
          ball: { kind: b.kind, col: b.col, trait: b.trait, seed: b.seed, name: b.name },
          spec: { r: r * T.ball.size, e, ex, lop, curve, grav, drag, kind, lvl },
        });
        g.persist();
      },
    });
  }
  /** the hints on screen, without those for things that only exist when you play alone */
  hints(h, list) {
    const R = this.rule,
      me = this.room.slot,
      wait = R.mode === 'horse' && R.turn >= 0 && (R.turn !== me || R.phase === 'copy');
    const l = h.filter(
      (x) =>
        !/<kbd>(E<\/kbd>(?!Hold: pet |Ask for it|Pick a ball)|G<\/kbd>(?!Dare|Stop)|[BJ]<\/kbd>)/.test(x) &&
        !((wait || this.topTrying) && x.includes('<kbd>C</kbd>')),
    );
    if (R.mode === 'horse' && R.turn >= 0 && R.turn !== me) l.unshift(`${esc(this.who(R.turn))}'s turn`);
    if (this.mate()) l.push('<kbd>Space</kbd>Catch');
    if (R.mode === 'top') this.topHints(l);
    if (list || !l.length) l.push('<kbd>Tab</kbd>Room');
    return l;
  }
  /** somebody else's ball is coming our way and we may catch it */
  mate() {
    const s = this.session?.sim,
      p = s?.players[this.room.slot];
    if (!p?.share || p.wind || p.thr || s.balls[p.slot].mode > BALL.HAND) return false;
    // with empty hands the button can only mean this. With a ball in your hand it has to be about to hit you
    const near = s.balls[p.slot].mode === BALL.NONE ? 8 : 2.4;
    return s.balls.some(
      (b) =>
        b.slot !== p.slot &&
        (b.mode === BALL.FLY || b.mode === BALL.LOOSE) &&
        catchDist(p, b) < near &&
        (near > 3 || (p.x - b.x) * b.vx + (p.z - b.z) * b.vz > 0),
    );
  }
  menu() {
    this.onmenu?.();
  }
  who(slot, person) {
    return this.room.player(slot, person)?.name || 'Somebody';
  }
  /** more than one person at our computer: then "you" is not enough */
  get many() {
    return this.world.rules.s.n.filter((q) => q.slot === this.room.slot).length > 1;
  }
  /** what everybody's body shows, beyond where it is. Ours is done by control() in loop.js */
  body(k, dt) {
    const p = k.p,
      a = k.a;
    a.hold = !this.game.showBounce(k, dt) && k.b.mode === BALL.HAND ? 1 : 0;
    // somewhere else at once: planted feet and loose cloth start again there
    if (k.hops !== (k.hops = this.session.view(k.slot).leaps)) a.an?.reset();
    if (k.human) return;
    const fly = !!k.sim;
    a.wantReady = fly;
    a.wind = damp(a.wind, p.wind ? 0.72 + 0.28 * p.power : 0, p.wind ? 17 : 24, dt);
    a.full = p.wind ? p.power : 0;
    a.back = p.wind || p.thr ? p.back : a.swing > 0.4 ? 0 : a.back;
    a.look = fly ? k.ball.position : p.wind ? V(p.aimx, p.aimy, p.aimz) : null;
    if (fly) {
      const b = k.b,
        d = Math.hypot(b.x - p.x, b.y - p.y - 1.2, b.z - p.z);
      a.reach = d < 2.3 && b.tt > 0.25 ? V(b.x, b.y, b.z) : null;
      a.two = b.y - p.y < 1.55;
    } else a.reach = null;
  }
  /** a ball that is being played with, drawn with the look of whoever it belongs to */
  drawBall(k, dt) {
    this.due();
    // friends' balls are drawn a moment behind, so ask the session what to show and not the simulation
    let s = -1;
    for (const h of this.kids) {
      const v = h && this.session.view(h.slot);
      if (v?.mode && ((v.own && this.kids[v.own - 1]) || h) === k) s = h.slot;
    }
    k.drawn = s; // for dogs/index.js: a dog may have it
    const m = k.mesh,
      h = this.kids[s],
      b = h && this.session.sim.balls[s],
      v = h && this.session.view(s);
    m.visible = !!b && v.mode !== BALL.HELD;
    if (b) m.scale.setScalar(b.r);
    if (!m.visible) return void (k.was = 0);
    if (v.mode === BALL.HAND) {
      m.position.copy(h.a.hand);
      if (h.nb) m.position.lerp(h.nb.at, h.nb.mix);
      m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), dt * 0.5));
      k.was = 1;
      return;
    }
    if (k.was === 1) {
      // from where the hand was drawn to where the ball really is
      k.off.set(m.position.x - v.bx, m.position.y - v.by, m.position.z - v.bz);
      if (k.off.length() > 1.5) k.off.set(0, 0, 0);
      k.offT = 0.1;
    }
    k.was = 2;
    if (k.leaps !== (k.leaps = v.leaps)) k.offT = 0; // it is somewhere else at once: nothing to smooth
    m.position.set(v.bx, v.by, v.bz);
    if (k.offT > 0) {
      const q = 1 - k.offT / 0.1;
      m.position.addScaledVector(k.off, 1 - q * q * (3 - 2 * q));
      k.offT -= dt;
    }
    m.spin(b, dt);
    if (k.human) k.tt = b.tt;
  }
  // ---------- events ----------
  /** what a friend did with a ball waits until their ball is drawn doing it. If it is taken back before that, nobody ever knew */
  hear(e) {
    if (e.type === 'undo') this.soon = this.soon.filter((q) => q.key !== e.key);
    const v =
      e.first && e.slot !== this.room.slot && WAITS.has(e.type) && this.kids[e.slot] && this.session.view(e.slot);
    if (v && v.at < e.tick + 0.5) this.soon.push({ ...e });
    else this.happened(e);
  }
  due() {
    if (!this.soon.length) return;
    const now = this.soon.filter((e) => !this.kids[e.slot] || this.session.view(e.slot).at >= e.tick + 0.5);
    if (!now.length) return;
    this.soon = this.soon.filter((e) => !now.includes(e));
    for (const e of now) this.happened(e);
  }
  happened(e) {
    const g = this.game,
      k = this.kids[e.slot],
      me = !!k?.human;
    if (e.type === 'rule') return this.ruled(e);
    if (e.type === 'undo') {
      const [slot, type, tick] = e.key.split(/[:#]/); // the tick it had when it was first shown
      g.tfx?.undo(+slot, type, +tick);
    }
    // each thing is shown once, the moment we first believe it. If it turns out wrong, the spark was a small lie nobody minds
    if (!k || !e.first || e.type === 'undo') return;
    if (this.session.cur - e.tick > 24) return; // news from long ago, after a bad moment in the connection
    g.tfx?.begin({ ...e, tick: +e.key.split(/[:#]/)[2] }, false);
    const at = k.a.pos,
      f = g.fx,
      t = e.type;
    if (t === 'hit') {
      // the ball may be in a hand again by now, and onHit wants one in the air
      const was = Object.getOwnPropertyDescriptor(k, 'sim');
      if (!k.sim) Object.defineProperty(k, 'sim', { value: k.b, configurable: true });
      try {
        g.onHit(k, e.e);
      } finally {
        if (!was) delete k.sim;
      }
    } else if (t === 'wind') me && g.windUp();
    else if (t === 'cancel') me && Snd.tension(-1);
    else if (t === 'release') {
      if (me) g.letGo(k, e);
      else {
        k.a.wind = 1;
        k.a.back = e.back ? 1 : 0;
        k.a.throwNow();
      }
    } else if (t === 'throw') {
      k.judge = new Judge((me && k.call) || newCall(), this.rule.mode === 'top');
      k.did = { back: !!e.back, spin: false, jump: false };
      k.done = false;
      k.from = { x: at.x, y: at.y, z: at.z, sim: { ...k.b } };
      k.steps.clear();
      const hard = clamp(Math.hypot(k.b.vx, k.b.vy, k.b.vz) / 17);
      if (me) Snd.sfx.throw(hard);
      else Snd.from(...g.earshot(k.b), () => Snd.sfx.throw(hard));
      if (me) g.thrown(k);
    } else if (t === 'catch') this.grabbed(k, e, me, e.loose);
    else if (t === 'steal') {
      this.grabbed(k, e, me, false);
      f.pop(V(e.x, e.y + 0.3, e.z), e.keep ? 'Got it!' : 'Knocked back!', e.keep ? 'gold' : '');
    } else if (t === 'fumble') me && g.bobble(k, e);
    else if (t === 'spun') {
      k.did.spin = true;
      f.pop(V(at.x, at.y + 2, at.z), 'Spun!', 'mint');
      if (me) Snd.sfx.throw(0.5);
    } else if (t === 'jump' || (t === 'land' && e.v > 3)) {
      if (me) Snd.sfx.step(1);
      f.puff(at, V(0, 1, 0), 2, 0.25);
    }
  }
  /** something to hear about somebody: your own as it is, the others' from where they stand, as a whisper */
  near(slot, f) {
    const k = this.kids[slot];
    if (slot === this.room.slot || !k) f();
    else Snd.from(...this.game.earshot(k.a.pos), f);
  }
  grabbed(k, e, me, loose) {
    const v = V(e.vx, e.vy, e.vz),
      g = this.game;
    k.a.catchNow(v);
    k.a.reach = null;
    k.grade = e.grade === 'perfect' ? 2 : e.grade === 'snatched' ? 0 : 1; // the sound and the spark go by it
    if (me) Snd.sfx.catch();
    else Snd.from(...g.earshot(e), () => Snd.sfx.catch());
    if (me && !loose) g.juiceCatch(k, e.d, v, V(e.x, e.y, e.z));
  }
  /** the rules said something. It is final, and everybody hears the same */
  ruled(e) {
    const g = this.game,
      ui = g.ui,
      R = this.rule,
      me = e.slot === this.room.slot,
      n = this.who(e.slot, e.person),
      w = e.what,
      surf = g.phys.surf,
      mine = this.kids[this.room.slot];
    if (w === 'start') {
      if (g.run) this.stopRun(true);
      Object.assign(R, { mode: e.mode, turn: -1, person: 0, phase: '' });
      this.seats();
      this.setCall(null);
      g.world.x.visible = false;
      ui.stamp(
        { free: 'Free play', catch: 'Catch', horse: 'Risky Business', top: TOP_NAME }[e.mode],
        {
          free: '',
          catch: 'One ball for everybody',
          horse: 'Miss their shot, take a letter',
          top: `${TOP.rounds} rounds. Make the best shot, or match it`,
        }[e.mode],
        'big',
        3,
      );
    } else if (w === 'turn') {
      Object.assign(R, { turn: e.slot, person: e.person || 0, phase: e.phase });
      this.seats();
      g.world.x.visible = !!e.spot;
      if (e.spot) g.world.x.position.set(e.spot[0], e.spot[1] + 0.015, e.spot[2]);
      this.setCall(me && e.phase === 'copy' ? { ...newCall(), ...e.call } : null);
      if (e.phase === 'set') ui.stamp(me && !this.many ? 'Your call' : `${n}'s call`, '', 'good', 1.6);
      else
        ui.stamp(
          me ? (this.many ? `${n}'s turn` : 'Your turn') : n,
          me
            ? e.loan && gets(e.loan).length
              ? `You get: ${gets(e.loan).join(', ')}`
              : 'From the X'
            : 'has to match it',
          'good',
          2.2,
        );
    } else if (this.topRuled(e, me, n)) {
      // Top Shot says its own
    } else if (w === 'dare') this.dared(e, me);
    else if (w === 'run') this.ranOut(e, me);
    else if (['called', 'made', 'missed'].includes(w) && e.call?.dare) {
      // with everybody at it at once that would be a lot of shouting: see dared()
    } else if (w === 'called') {
      if (e.call && !me) ui.say(n, sentence(e.call, surf), 3);
    } else if (w === 'made') {
      ui.stamp(
        me ? (e.risk >= 8 ? 'Unreal!' : 'Landed it') : `${n} made it`,
        sentence(e.call, surf, 'they'),
        e.risk >= 8 ? 'big' : 'good',
        1.9,
      );
      this.near(e.slot, () => Snd.sfx.land(e.risk));
      this.kids[e.slot]?.a.emote(e.risk >= 7 ? 'big' : 'pump', 1.2);
      if (me) this.setCall(null);
    } else if (w === 'missed') {
      ui.stamp(
        me ? 'Bail' : `${n} missed`,
        {
          air: 'Touched the ground',
          flair: 'Forgot a trick',
          early: 'Caught before it was done',
          stolen: 'Somebody took it',
          twice: 'Two bounces on the ground',
        }[e.why] || '',
        'bad',
        1.6,
      );
      if (me) {
        Snd.sfx.bail();
        this.setCall(null);
      }
      this.kids[e.slot]?.a.emote('bail', 1.2);
    } else if (w === 'letter') {
      Snd.sfx.letter();
      ui.say(n, e.out ? 'I am out.' : `${'RISKY'.slice(0, e.n)}. Fine.`, 2.6);
    } else if (w === 'win') {
      Object.assign(R, { turn: -1, phase: 'over' });
      g.world.x.visible = false;
      this.setCall(null);
      if (e.slot >= 0)
        ui.stamp(
          me && !this.many ? 'You win' : `${n} wins`,
          this.room.hosting ? 'Press Tab to play again' : '',
          me ? 'win' : 'lose',
          3,
        );
      if (e.slot >= 0 && this.kids[e.slot]) this.kids[e.slot].a.cheer = 2;
      this.onwin?.(e.slot);
    } else if (w === 'rally') {
      if (mine && e.n > 1) g.fx.pop(V(mine.a.pos.x, mine.a.pos.y + 2.2, mine.a.pos.z), `${e.n} in a row`, 'gold');
    } else if (w === 'dropped') ui.stamp(`${e.n} in a row`, 'Again', 'good', 2);
    else if (w === 'notfrom' && me) ui.say(g.juno.name, 'From the X.', 2.4);
    else if (w === 'warmup' && me) ui.say(g.juno.name, 'Press C to call it.', 2.4);
    else if (w === 'slow') ui.say(n, 'Too slow. Next!', 2);
    this.score();
  }
  setCall(c) {
    const k = this.kids[this.room.slot];
    this.game.call = c;
    this.game.editing = false;
    if (k) k.call = c;
    this.sent = c;
  }
  /** letters on top of the screen */
  score() {
    const s = this.world.rules.s;
    if (s.mode === 'top') return; // topFrame() keeps its own board
    if (s.mode === 'free')
      return this.game.ui.board(
        Object.entries(s.runs)
          .map(([slot, r]) => ({ ...r, name: this.who(+slot), me: +slot === this.room.slot }))
          .sort((a, b) => Math.max(b.best, b.score) - Math.max(a.best, a.score)),
      );
    if (s.mode !== 'horse' || !s.n.length) return this.game.ui.score(null);
    const l = s.n.map((q) => ({
      name: this.who(q.slot, q.person),
      letters: q.letters,
      slot: q.slot,
      person: q.person,
    }));
    this.game.ui.score({ players: l, cur: l.find((q) => q.slot === s.turn && q.person === s.person) });
  }
  // ---------- Top Shot ----------
  // The rules are in top.js. Everything on screen is worked out from their state, so whoever comes late or comes back sees it too
  get top() {
    const s = this.world.rules.s;
    return s.mode === 'top' ? s.top : null;
  }
  /** have we a set shot still to do? Then its call is ours and C does nothing */
  get topTrying() {
    const q = this.top,
      p = this.world.rules.s.phase;
    return !!q && (p === 'show' || p === 'copy') && !q.done[this.room.slot];
  }
  /** where the X lies, or null */
  mark() {
    const s = this.world.rules.s,
      q = this.top,
      at = q ? (s.phase === 'show' || s.phase === 'copy') && q.spot : s.mode === 'horse' && s.turn >= 0 && s.spot;
    return at ? { x: at[0], y: at[1], z: at[2] } : null;
  }
  shotWords(call) {
    const t = sentence(call, this.game.phys.surf, 'they');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  topFrame() {
    const q = this.top,
      g = this.game;
    if (!q || !this.ready) {
      if (this.topKey) {
        this.topKey = this.cutFor = null;
        this.topTime = 0;
        g.ui.topshot(null);
        this.setCall(null);
        this.score();
      }
      return;
    }
    const s = this.world.rules.s,
      me = this.room.slot,
      phase = s.phase,
      trying = this.topTrying,
      key = `${q.round} ${phase} ${trying}`;
    // the call on screen: the set shot while we have it to do. While we set one, our own
    if (key !== this.topKey) {
      this.topKey = key;
      this.setCall(null);
    }
    if (trying && !g.me.call) this.setCall({ ...newCall(), ...q.best.call });
    // taken somewhere: look the way the setter did, and cut there
    const at = q.moved[me];
    if (at && at !== this.cutFor && this.session.cur > at) {
      this.cutFor = at;
      const p = g.me.p;
      if (q.spot && Math.hypot(p.x - q.spot[0], p.z - q.spot[2]) < 3) {
        g.yaw = q.yaw;
        g.rigOff = 'cut';
      }
    }
    const now = this.world.rules.t || this.session.sure,
      timed = phase === 'set' || phase === 'copy',
      secs = Math.max(0, Math.ceil((q.till - now) / 60));
    if (secs !== this.topTime) {
      if (timed && secs <= 5 && secs > 0 && this.topTime) Snd.sfx.tick();
      this.topTime = secs;
    }
    const name = (k) => (k === me ? 'You' : this.who(k)),
      b = q.best,
      shot = b && `${this.shotWords(b.call)}. ${riskWord(b.style)}, ${worth(b.style)}`,
      whose = b && (b.slot === me ? 'Your shot' : `${this.who(b.slot)}'s shot`);
    let line;
    if (phase === 'set')
      line = b ? `${name(b.slot)} ${b.slot === me ? 'lead' : 'leads'}: ${shot}` : 'No shot yet. Call one, or bounce one off something and catch it.'; // prettier-ignore
    else if (phase === 'show' || phase === 'copy') line = `${whose}: ${shot}`;
    else if (phase === 'result') {
      const got = Object.entries(q.result.got || {}).sort((a, c) => c[1] - a[1]);
      line = q.result.none ? 'Nobody made a shot.' : got.length ? got.map(([k, n]) => `${name(+k)} +${n}`).join(', ') : 'Nobody did it.'; // prettier-ignore
    } else {
      const w = ranked(q)[0];
      line = w === undefined || !q.pts[w] ? 'Nobody scored.' : w === me ? 'You win.' : `${this.who(w)} wins.`;
    }
    g.ui.topshot({
      phase,
      title: phase === 'over' ? 'Final' : `Round ${q.round} of ${TOP.rounds}`,
      what: { set: q.again ? 'Once more' : 'Set a shot', show: 'Here it is', copy: 'Do it', result: 'Result' }[phase] || '', // prettier-ignore
      clock: timed ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` : '',
      late: timed && secs <= 5,
      line,
      list: ranked(q).map((k) => ({
        name: this.who(k),
        pts: q.pts[k],
        done: !!q.done?.[k] && phase !== 'set',
        me: k === me,
        away: !!s.away[k],
      })),
      again: phase === 'over' && this.room.hosting,
    });
  }
  topPress(c) {
    const q = this.top;
    if (!q) return false;
    const g = this.game,
      s = this.world.rules.s;
    if (c === 'Enter' && s.phase === 'over') {
      if (this.room.hosting) this.room.deal('top');
      return true;
    }
    if (c === 'KeyC' && this.topTrying) {
      g.ui.say(TOP_NAME, 'You have to match it.', 2.2);
      return true;
    }
    if (c === 'KeyT' && (s.phase === 'show' || s.phase === 'copy') && this.ready) {
      const k = g.me;
      if (k.p.wind || k.p.thr) return true;
      if (k.b.mode === BALL.FLY) g.ui.say(TOP_NAME, 'Wait for your ball.', 2);
      else this.session.ask({ type: 'spot' });
      return true;
    }
    return false;
  }
  topHints(l) {
    const q = this.top,
      s = this.world.rules.s;
    if (!q || !this.ready) return;
    if (this.topTrying) for (let i = l.length; i--; ) if (l[i].includes('<kbd>C</kbd>')) l.splice(i, 1);
    for (let i = l.length; i--; ) if (l[i].includes('<kbd>G</kbd>')) l.splice(i, 1);
    if (s.phase === 'over') return void (this.room.hosting && l.unshift('<kbd>Enter</kbd>Again'));
    const at = this.mark(),
      p = this.game.me.p;
    if (at && (Math.hypot(p.x - at.x, p.z - at.z) > 4 || Math.abs(p.gy - at.y) > 2))
      l.unshift('<kbd>T</kbd>Back to the spot');
  }
  topRuled(e, me, n) {
    const s = this.world.rules.s,
      ui = this.game.ui,
      w = e.what;
    if (s.mode !== 'top') return false;
    // other people's calls and misses would be a lot of shouting
    if (w === 'called') return true;
    if ((w === 'made' || w === 'missed') && !me) return true;
    if (w === 'top') {
      if (e.phase === 'set') ui.stamp('Set a shot', 'One minute. The best one counts', 'good', 2.4);
      else if (e.phase === 'again') ui.stamp('Once more', 'Nobody has made one', 'bad', 2.4);
      else if (e.phase === 'show') {
        const b = s.top.best,
          lent = b && gets(b.use);
        ui.stamp('Here it is', `${b.slot === this.room.slot ? 'Your' : `${this.who(b.slot)}'s`} shot${lent.length ? `. You get: ${lent.join(', ')}` : ''}`, 'big', 3); // prettier-ignore
      } else if (e.phase === 'copy') ui.stamp('Go', 'Two minutes, from the X', 'good', 1.6);
      else if (e.phase === 'over') {
        this.setCall(null);
        const won = e.winner === this.room.slot;
        if (e.winner >= 0) {
          ui.stamp(won ? 'You win' : `${this.who(e.winner)} wins`, this.room.hosting ? 'Press Enter to play again' : '', won ? 'win' : 'lose', 3); // prettier-ignore
          if (this.kids[e.winner]) this.kids[e.winner].a.cheer = 2;
        }
        this.onwin?.(e.winner);
      }
      if (e.phase === 'show' || e.phase === 'copy') Snd.sfx.tape();
      else if (e.phase !== 'over') Snd.sfx.dare();
      else Snd.sfx.land(14);
      return true;
    }
    if (w === 'shot') {
      const said = `${this.shotWords(e.call)}. ${riskWord(e.style)}, ${worth(e.style)}`;
      if (me) {
        ui.stamp(e.lead ? 'You lead' : 'Made it', said, e.lead ? 'yes' : 'good', 2.2);
        Snd.sfx.land(e.style);
        this.setCall(null);
      } else if (e.lead) {
        ui.say(n, said, 3);
        this.near(e.slot, () => Snd.sfx.green());
      }
      if (e.lead) this.kids[e.slot]?.a.emote('pump', 1.2);
      return true;
    }
    if (w === 'did') {
      if (me) {
        ui.stamp(e.first ? 'First!' : 'Did it', `+${e.pts}`, 'yes', 2.2);
        Snd.sfx.land(e.style);
      } else {
        ui.say(n, `Did it. +${e.pts}`, 2.4);
        this.near(e.slot, () => Snd.sfx.green());
      }
      this.kids[e.slot]?.a.emote(e.style >= 7 ? 'big' : 'pump', 1.2);
      return true;
    }
    if (w === 'twice') {
      if (me) ui.say(TOP_NAME, 'Two bounces on the ground. That one is dead.', 2.4);
      return true;
    }
    if (w === 'moving') {
      if (me) ui.say(TOP_NAME, 'Not from something that moves. Nobody could follow.', 3);
      return true;
    }
    return false; // made, missed, notfrom: the ordinary words
  }
  /** how risky somebody's call is, for the interface */
  risk(c) {
    return risk(c, this.game.phys.surf);
  }
}
