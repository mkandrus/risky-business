// The people on board, as you deal with them. One rule, for everybody, always: bounce near somebody and they notice, then they say something, then they
// crack, each in their own way. Leave them alone and they calm down. What they are called, how far along they are and what they say floats over their head.
//   heat 0..3: 1 looks at you, 2 speaks up, 3 cracks. The first bounce gets a look. After that a quiet one (Q) beside them is a half, a throw that lands there 1, a hit 1.5
import { THREE } from '../render.js';
import { esc } from '../ui.js';
import * as Snd from '../audio.js';
import { custom } from './lines.js';
import { SAY, VOICE } from './guard.js';
const COOL = 0.12 /* heat lost a second, after */,
  PEACE = 4 /* seconds of peace */,
  CLOSE = 3 /* metres from which you can read a name */,
  WAKE = 2;
const pick = (l) => l[Math.floor(Math.random() * l.length)],
  has = (l, t) => l.p?.tags.includes(t),
  asleep = (l) => has(l, 'asleep');
/** halfway. What they say when they crack is their own line, in cities.js */
const SAYS = {
    phone: ['Hold on. There is a noise here.', 'No, that isn’t me. It’s a ball.'],
    music: ['Off the beat.', 'Do you take requests?'],
    child: ['Can I? Can I?', 'I’m good at that.'],
    joins: ['Is that a ball?', 'Go on. Higher.', 'I used to be good at that.'],
    mad: ['Stop that.', 'I will count to three.', 'Do that once more.'],
    annoyed: ['Excuse me.', 'Must you?', 'Really.'],
    still: ['…', '(slowly puts down everything)'],
  },
  GIVES = { joins: ['Catch!', 'Nice one. Again!'], mad: ['Hold on to it.', 'Last time.'], annoyed: ['Yours, presumably.', 'You dropped this.'], still: ['…here.'], child: ['Can I throw it?'] },
  /* a face in two dots and a line: how they feel about you */
  FACE = { calm: 'M5 11h6', look: 'M6 11.5a2 1.6 0 104 0 2 1.6 0 10-4 0', cross: 'M5 12.2q3-2.6 6 0', glad: 'M4.6 10.2q3.4 4 6.8 0' };
const temper = (l) => (has(l, 'child') ? 'child' : l.p.temper),
  playful = (l) => ['joins', 'child', 'taken'].includes(temper(l));

export class Crowd {
  constructor(on) {
    this.on = on;
    this.g = on.g;
    document.querySelector('#heads')?.remove();
    this.el = document.createElement('div');
    this.el.id = 'heads';
    document.querySelector('#hud').prepend(this.el);
    this.v = new THREE.Vector3();
    for (const l of on.folk) Object.assign(l, { heat: 0, at: -9 });
    this.tags = new Map();
    const c = custom(on.city);
    /* a guard without a body is the loudspeaker in the ceiling */
    this.voice = on.guard ? null : { toy: 1, voice: 1, name: on.ride.guard.name, pos: on.seat() };
    this.toy = { toy: 1, name: c.label.replace(/^the (little )?/, ''), pos: { x: c.c[0], y: c.c[1], z: c.c[2] } };
  }
  // ---------- being a nuisance ----------
  /** your ball touched something beside these people, nearest first. thrown: loud enough for sleepers */
  near(l, n, thrown) {
    l.forEach((q, i) => (!asleep(q) || thrown) && this.nudge(q, i ? n / 2 : n));
  }
  hit(l) {
    this.nudge(l, asleep(l) ? WAKE : 1.5);
    if (!this.busy(l)) this.speak(l, pick(['Ow!', 'Hey!', 'Oi.']), 1.4);
    if (has(l, 'hat')) this.on.reached('hat', l);
  }
  busy(l) {
    return (l.saysT || 0) > this.on.t && l.heat < 0.01;
  }
  nudge(l, n) {
    const O = this.on,
      was = Math.floor(l.heat);
    if (l.away || O.held?.l === l || O.t < (l.spent || 0)) return;
    /* the very first bounce already gets a look */
    l.heat = Math.min(3, !asleep(l) && l.heat < 1 && n >= 0.5 ? Math.max(1, l.heat + n) : l.heat + n);
    l.calmAt = O.t + PEACE;
    if (asleep(l)) {
      if (l.heat >= WAKE) {
        O.wake(l);
        l.heat = 1;
        this.speak(l, pick(['Wha—', 'Is this my stop?', 'I was awake.']));
      } else this.speak(l, 'zzz… hm… zzz', 1.5);
      return;
    }
    const now = Math.floor(l.heat);
    l.notice(this.g.you.a, 0.05);
    if (now === was) return;
    if (now >= 3) return this.cracks(l);
    if (now === 2) {
      const T = l.p.tags;
      this.speak(l, pick(SAYS[['phone', 'music'].find((t) => T.includes(t)) || temper(l)] || SAYS.still));
      l.act(playful(l) ? 'l_head' : 'l_no', { t: 1.3, in: 0.15 });
      l.mood(playful(l) ? 'happy' : 'stern', 4);
      Snd.sfx.tick();
    } else {
      l.act('l_head', { t: 0.7, in: 0.12 });
      l.mood('shock', 0.7);
    }
    if (O.aboard().filter((q) => q.heat >= 1 && !asleep(q)).length >= 3) O.reached('crowd');
  }
  /** that was one bounce too many, or exactly enough */
  cracks(l) {
    const O = this.on,
      t = temper(l),
      k = this.g.you;
    l.heat = 1.4;
    l.spent = O.t + 2.5;
    this.speak(l, l.p.line, 4.5);
    if (playful(l)) {
      l.clap(true);
      l.mood('joy', 4);
      O.reached('play', l);
      O.join(l);
      return;
    }
    l.act(t === 'still' ? 'l_no' : 'l_arms', { t: 2, in: 0.1 });
    l.mood('stern', 5);
    O.reached('annoy', l);
    O.bother(l, true, k);
    if (t === 'mad') O.glance(true, l);
  }
  /** the fuss next to them got to them too */
  stir(l) {
    if (l.heat < 1) l.heat = 1;
    l.calmAt = this.on.t + PEACE;
    if ((l.saysT || 0) < this.on.t) this.speak(l, '!', 1.4);
  }
  gives(l) {
    this.speak(l, pick(GIVES[temper(l)] || GIVES.annoyed), 2.2);
  }
  speak(l, t, secs = 2.6) {
    l.says_ = t;
    l.saysT = this.on.t + secs;
  }
  // ---------- over their heads ----------
  frame(dt) {
    const O = this.on,
      g = this.g,
      me = g.you.a.pos,
      open = O.live(),
      goal = new Map(open.filter((o) => o.q.a).map((o) => [o.q.a, o])),
      all = O.aboard();
    let next = null,
      best = 2.4;
    for (const l of all) {
      if (O.t > (l.calmAt || 0) && l.heat > 0) l.heat = Math.max(0, l.heat - COOL * dt);
      const d = Math.hypot(l.pos.x - me.x, l.pos.z - me.z);
      l.d_ = d;
      if (d < best) (best = d), (next = l);
    }
    if (next !== this.next) (this.next = next), O.drawPanel();
    const show = new Set();
    for (const l of all) if (goal.has(l.p) || l === next || l.heat > 0.4 || l.saysT > O.t || l.d_ < CLOSE) show.add(l);
    show.add(O.guard || this.voice);
    if (open.some((o) => o.q.rule.id === 'custom')) show.add(this.toy);
    for (const [l, e] of this.tags) if (!show.has(l)) e.remove(), this.tags.delete(l);
    const here = O.inside(me, 0.8),
      W = g.ui.W || innerWidth,
      Q = g.ui.H || innerHeight,
      box = O.el?.getBoundingClientRect(),
      taken = box ? [[box.left, box.top, box.right, box.bottom]] : [],
      rank = (l) => (l.saysT > O.t ? 0 : goal.has(l.p) || l === this.toy || (l === O.guard && O.watch.eye !== 'back') ? 1 : l === next ? 2 : l === O.guard || l.voice ? 3 : 4 + (l.d_ || 0));
    /* whoever matters most is placed first. The others make room, or wait */
    for (const l of [...show].sort((a, b) => rank(a) - rank(b))) {
      const guard = l === O.guard || l === this.voice,
        star = l === this.toy || goal.has(l.p) || (guard && open.some((o) => o.q.rule.id === 'service'));
      let e = this.tags.get(l);
      if (!e) this.tags.set(l, (e = document.createElement('div'))), this.el.append(e);
      const h = l.toy ? 0.25 : (l.d.sits ? 1.42 : (l.d.wear?.body?.height || 1.7) + 0.14) + 0.1,
        p = this.v.set(l.pos.x, l.pos.y + h, l.pos.z),
        u = g.R.project(p),
        off = u.behind || u.x < 0.04 || u.x > 0.96 || u.y < 0.02 || u.y > 0.98,
        says = l.saysT > O.t ? l.says_ : '';
      /* somebody on the list is never lost: at the edge of the screen, an arrow and their name */
      if ((off && !star) || (!here && !l.toy && l.d_ > 7)) {
        e.style.display = 'none';
        continue;
      }
      let x = u.x,
        y = u.y,
        side = '';
      if (off) {
        const right = u.behind ? u.x < 0.5 : u.x > 0.5;
        side = right ? 'r' : 'l';
        x = right ? 0.985 : 0.015;
        y = Math.min(0.8, Math.max(0.45, u.behind ? 0.55 : u.y));
      }
      const w = Math.min(230, Math.max(l.name.length * 7.6 + 44, Math.min(says.length, 26) * 8)),
        tall = says ? 66 + (says.length > 26 ? 18 : 0) : 32,
        room = () => {
          const X = x * W + (side === 'l' ? w / 2 : side === 'r' ? -w / 2 : 0),
            Y = y * Q + (side ? 14 : 0);
          return !taken.some((q) => X + w / 2 > q[0] && X - w / 2 < q[2] && Y > q[1] && Y - tall < q[3]) && [X - w / 2, Y - tall, X + w / 2, Y];
        };
      let at = room();
      for (let i = 1; !at && (star || says) && i < 14; i++) (y += ((i % 2 ? 1 : -1) * i * 17) / Q), (at = room());
      if (!at) {
        e.style.display = 'none';
        continue;
      }
      taken.push(at);
      const heat = Math.min(3, Math.floor((l.heat || 0) + 0.01)),
        sleeps = l.p && asleep(l),
        face = l.p && !sleeps ? (heat < 1 ? 'calm' : heat < 2 ? 'look' : playful(l) ? 'glad' : 'cross') : '',
        look = guard ? O.watch.eye : '',
        key = [l.name, star, heat, says, side, sleeps, face, look].join('|');
      if (e.key !== key) {
        e.key = key;
        e.className = `head ${star ? 'star' : ''} ${side} ${look} ${heat > 1 ? 'hot' : ''}`;
        e.innerHTML = `${says ? `<q>${esc(says)}</q>` : ''}<b>${side === 'l' ? '‹ ' : ''}${face ? `<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7.5"/><path d="M5.6 5.8v1M10.4 5.8v1M0 0"/><path d="${FACE[face]}"/></svg>` : ''}${esc(l.name)}${sleeps ? ' <small>zzz</small>' : ''}${guard ? ` <small>${(l.voice ? VOICE : SAY)[look][1]}</small>` : ''}${side === 'r' ? ' ›' : ''}</b>${l.p && !sleeps && !side ? `<i>${[1, 2, 3].map((n) => `<s class="${heat >= n || (says && says === l.p.line) ? 'x' : ''}"></s>`).join('')}</i>` : ''}`;
      }
      e.style.display = '';
      e.style.zIndex = says ? 3 : star ? 2 : 1;
      e.style.left = x * 100 + '%';
      e.style.top = y * 100 + '%';
      e.style.opacity = star || guard || says || l === next ? 1 : Math.min(1, Math.max(0.35, 1.6 - l.d_ / CLOSE));
    }
  }
}
