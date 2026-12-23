// One kid per town goes looking for a hard shot, tries it, then waits by an X for you to do it. Land it and they go and find another.
import { solve, risk, same } from './shots.js';
import * as Snd from './audio.js';
import { clamp, pick } from './util.js';
import { parent } from './parts.js';
const SAY = {
  juno: {
    look: ['There is something here. I can smell it.', 'Hold on. That angle.', 'I am going for a walk. A work walk.'],
    try: ['Nobody look. Okay, look.', 'Theory says yes.', 'Doctor Bounce, this is your moment.'],
    again: ['I felt that. It was close.', 'Again. The wall blinked.'],
    got: ['It works. Come and see. From the X.', 'Did you see? Come here. Your turn.'],
    cant: ['I can not do it. You try. Double pay.', 'It is possible. Just not for me, today.'],
    take: ['From the X. No pressure. Some pressure.', 'Same shot. Same spot.'],
    land: ['Fine. FINE. I will find a worse one.', 'You made it look easy. I hate that.', 'Okay. Next one hurts.'],
    miss: ['It is still there. Go again.', 'The X does not judge.'],
    bored: ['This spot is cold. Moving on.'],
  },
  teo: {
    look: ['Kevin has a feeling about this corner.', 'I am scouting. Like a professional.', 'Where would a shot live?'],
    try: ['Science, please.', 'Kevin. Do the thing.', 'For the noodles.'],
    again: ['Kevin was only checking.', 'Once more, with feeling.'],
    got: ['It is real! Come here, stand on the X.', 'I found one. It is beautiful. Your turn.'],
    cant: ['Beyond me. Maybe not beyond you. Double pay.', 'Kevin says no. What does yours say?'],
    take: ['On the X, please. Traditions matter.', 'Breathe. Then do not breathe.'],
    land: [
      'My shot! You took my shot. Good. I have more.',
      'Kevin would like your autograph.',
      'Okay. Now I look for a cruel one.',
    ],
    miss: ['So nearly art.', 'Again! I have all day.'],
    bored: ['Nobody appreciates this corner. I go.'],
  },
};
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const Scouts = {
  /** the kid whose job it is here, if it is a good time for it */
  scouting(k) {
    return (
      !!this.cf.scout &&
      k.id === this.cf.scout &&
      !this.match &&
      !this.run &&
      !this.dare &&
      !this.sneak &&
      !this.tut &&
      this.mode === 'play' &&
      !!this.you.data
    );
  },
  /** the shot that is waiting to be tried */
  get found() {
    const s = this.scout;
    return s?.st === 'hold' && this.scouting(s.k) ? s : null;
  },
  scoutSay(k, w, t = 3.2) {
    this.ui.say(k.name, pick(SAY[k.id][w]), t);
  },
  scoutLevel() {
    return (this.save.scouted ||= {})[this.place.name] || 0;
  },
  /** somewhere open and level to stand, away from the last place */
  scoutSpot(from, stuck = false) {
    const p = this.cf.playAt?.(from) || this.cf.play,
      ph = this.phys,
      y0 = ph.ground(from.x, from.y + 0.75, from.z, ph.now, 'crew');
    for (let i = 0; i < 40; i++) {
      const x = p[0] + 1 + Math.random() * (p[1] - p[0] - 2),
        z = p[2] + 1 + Math.random() * (p[3] - p[2] - 2),
        g = ph.ground(x, y0 + 1.2, z, ph.now, 'crew');
      if (Math.abs(g - y0) > 0.12 || flat({ x, z }, from) < (i < 25 ? 3.5 : 1.5)) continue;
      if ([0.62, 1.2, 1.8].some((h) => ph.near(x, g + h, z, ph.now, this.scout.k.id).d < 0.55)) continue;
      const dx = x - from.x,
        dz = z - from.z,
        l = Math.hypot(dx, dz);
      /* a straight walk, with nothing to get stuck on. Leaning on something blocks every way, so then just set off */ if (
        !stuck &&
        ph.ray(from.x, g + 0.5, from.z, dx / l, 0, dz / l, l, ph.now, 0.2, 'crew') < l - 0.1
      )
        continue;
      return { x, y: g, z };
    }
    return null;
  },
  /** called every frame for the scout. Gives back where to walk, or nothing to stand still */
  scoutStep(k, dt) {
    const a = k.a,
      S = (this.scout ||= { k, st: 'look', spot: null, t: 0, wait: 2.5 }),
      me = this.you,
      face = (yaw) => {
        a.vel.set(0, 0, 0);
        a.yaw += Math.atan2(Math.sin(yaw - a.yaw), Math.cos(yaw - a.yaw)) * Math.min(1, dt * 7);
      };
    S.t += dt;
    k.winding = false;
    if (k.st !== 'hand' || k.pend || k.join) return null;
    if (S.st === 'look') {
      if ((S.wait -= dt) > 0) {
        a.vel.set(0, 0, 0);
        return null;
      }
      if (!S.spot) {
        S.spot = this.scoutSpot(a.pos, S.fails > 3);
        S.fails = S.spot ? 0 : (S.fails || 0) + 1;
        S.t = 0;
        S.gen = S.list = S.rate = null;
        S.res = [];
        if (!S.spot) S.wait = 0.5;
        return null;
      }
      const d = flat(a.pos, S.spot);
      if (!S.gen) {
        if (d > 0.25 && S.t < 9) return S.spot;
        if (d > 0.25) {
          S.spot = null;
          return null;
        }
        S.spot = { x: a.pos.x, y: a.gy ?? a.pos.y, z: a.pos.z };
        S.lookYaw = a.yaw;
        S.t = 0;
        S.gen = solve(
          this.phys,
          this.place,
          this.movers,
          S.spot,
          { x: S.spot.x, y: S.spot.y + 1.52, z: S.spot.z },
          me.spec(),
          { tries: 1600, enough: 120, parts: 0.55 },
        );
      }
      face(S.lookYaw + Math.sin(S.t * 0.9) * 1.3);
      const lv = this.scoutLevel(),
        n = lv + 6,
        minR = 6.5 + Math.min(2.5, lv * 0.4),
        want = 7.5 + Math.min(5, lv * 0.75);
      if (!S.list) {
        const r = S.gen.next();
        if (!r.done) return null;
        const seen = (this.scoutSeen ||= []),
          mv = this.cf.moving,
          pickFor = (floor) => {
            const by = new Map();
            for (const q of r.value.sort((x, y) => Math.abs(x.r - want) - Math.abs(y.r - want))) {
              const h = q.call.hits,
                id = h.join(),
                real = new Set(h.map(parent).filter((s) => s !== 'ground')).size;
              if (
                h[0] === 'ground' ||
                h.length < 2 ||
                h.length > 4 ||
                real < 2 ||
                q.r < floor ||
                h.some((s) => mv.includes(parent(s)) || ['juno', 'teo', 'you'].includes(s)) ||
                seen.includes(id)
              )
                continue;
              const L = by.get(id) || [];
              if (L.length < 2) {
                L.push(q);
                by.set(id, L);
              }
            }
            return [...by.values()].flat().slice(0, 14);
          };
        S.list = pickFor(minR);
        if (!S.list.length) S.list = pickFor(5.5);
        return null;
      }
      if (S.rate) {
        for (let i = 0; i < 2; i++) {
          const r = S.rate.next();
          if (r.done) {
            S.res.push(r.value);
            S.rate = null;
            break;
          }
        }
        return null;
      }
      if (S.list.length) {
        S.rate = this.rating(S.list.shift(), S.spot, n, want);
        return null;
      }
      const best = S.res.filter((q) => q.s > -4).sort((x, y) => y.s - x.s)[0];
      if (!best) {
        S.spot = null;
        S.wait = 0.4;
        if (Math.random() < 0.3 && this.ui.sayT <= 0) this.scoutSay(k, 'look');
        return null;
      }
      S.q = best.q;
      S.open = best.open;
      S.call = {
        hits: [...best.q.call.hits],
        back: false,
        spin: false,
        air: false,
        jump: false,
        into: null,
        sac: false,
        free: false,
      };
      S.r = risk(S.call, this.phys.surf);
      this.scoutSeen.push(S.call.hits.join());
      if (this.scoutSeen.length > 9) this.scoutSeen.shift();
      S.st = 'try';
      S.n = 0;
      S.t = 0;
      S.did = false;
      this.scoutSay(k, 'try');
      return null;
    }
    const b = S.q.b,
      yaw = Math.atan2(b.vx, b.vz);
    if (S.st === 'try') {
      if (S.did || S.n >= 3) {
        S.st = 'hold';
        S.t = 0;
        this.scoutSay(k, S.did ? 'got' : 'cant', 4.5);
        Snd.sfx.dare();
        k.call = null;
        return null;
      }
      if (flat(a.pos, S.spot) > 0.22 && S.t < 7) return S.spot;
      if (!S.w) {
        S.w = 0.001;
      }
      S.w += dt;
      k.winding = S.w > 0.5;
      face(yaw);
      if (S.w > 1.7) {
        S.w = 0;
        S.t = 0;
        S.n++;
        const e = k.skill * (Math.random() < 0.35 ? 5 : 1),
          n = () => 1 + (Math.random() + Math.random() - 1) * e,
          q = {
            ...b,
            vx: b.vx * n(),
            vy: b.vy * n(),
            vz: b.vz * n(),
            r: k.spec().r,
            e: k.spec().e,
            ex: k.spec().ex,
            skip: k.id,
          };
        k.call = S.call;
        k.goal = 'chase';
        k.tt = 0;
        k.re = 0;
        k.spun = false;
        this.throwSoon(k, q, false);
      }
      return null;
    }
    // hold: beside the X, out of the way of the throw
    if (!S.side) {
      const c = Math.cos(yaw),
        s = Math.sin(yaw);
      for (const [u, v] of [
        [1.35, -0.25],
        [-1.35, -0.25],
        [1.35, -1],
        [-1.35, -1],
        [0, -1.6],
      ]) {
        const x = S.spot.x + c * u + s * v,
          z = S.spot.z - s * u + c * v;
        if (this.phys.near(x, S.spot.y + 1, z, this.phys.now, k.id).d > 0.4) {
          S.side = { x, z };
          break;
        }
      }
      S.side ||= { x: S.spot.x, z: S.spot.z };
    }
    if (flat(me.a.pos, S.spot) < 5 || this.taken) S.t = Math.min(S.t, 20);
    if (S.t > 100) {
      this.scoutSay(k, 'bored');
      this.scoutNext(0.5);
      return null;
    }
    if (flat(a.pos, S.side) > 0.3) return S.side;
    face(Math.atan2(me.a.pos.x - a.pos.x, me.a.pos.z - a.pos.z));
    return null;
  },
  scoutNext(wait = 2) {
    const S = this.scout;
    if (!S) return;
    this.scout = { k: S.k, st: 'look', spot: null, t: 0, wait };
  },
  /** the kid's own go, after it has been caught or dropped */
  scoutTried(k, ok) {
    const S = this.scout;
    if (S?.k !== k || S.st !== 'try') return;
    k.call = null;
    if (ok) {
      S.did = true;
      k.a.emote('pump', 1.2);
    } else {
      k.a.emote('bail', 1);
      if (S.n < 3) this.scoutSay(k, 'again', 2.2);
    }
  },
  get taken() {
    const S = this.found;
    return !!(S && this.you.call && same(this.you.call, S.call));
  },
  scoutTake() {
    const S = this.found;
    if (!S) return;
    this.call = this.you.call = { ...S.call, hits: [...S.call.hits] };
    this.editing = false;
    this.ui.bump?.();
    Snd.sfx.tick();
    this.scoutSay(S.k, 'take', 2.6);
  },
  /** you had a go at it. True if the shot was theirs */
  scoutPlayed(k, called, ok) {
    const S = this.found;
    if (!S || k !== this.you || !called || !same(called, S.call) || !k.from || flat(k.from, S.spot) > 1.5) return false;
    if (!ok) {
      if (Math.random() < 0.6) setTimeout(() => this.scoutSay(S.k, 'miss', 2.2), 700);
      return true;
    }
    const pay = clamp(Math.ceil(S.r / 3), 1, 5) * (S.did ? 1 : 2);
    this.coins(pay);
    this.save.scouted[this.place.name] = this.scoutLevel() + 1;
    this.persist();
    this.call = this.you.call = null;
    S.k.a.emote('clap', 1.4);
    setTimeout(() => {
      Snd.sfx.coin();
      this.ui.say(S.k.name, `${pick(SAY[S.k.id].land)} +${pay} coin${pay > 1 ? 's' : ''}`, 4);
    }, 1500);
    this.scoutNext(5);
    return true;
  },
};
