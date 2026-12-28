// Who is playing, and how each of them likes it: settings per person, and games for up to 16 people on one computer.
// Mixed into Game.prototype by game.js, so `this` is the game.
import * as Snd from './audio.js';
import { esc } from './ui.js';
import { traitOf } from './ball.js';
import { infoOf, badge, bars, pod, ABILITY } from './ui/balls.js';
import { relation } from './bond.js';
import { family, familyBall } from './balls/family.js';
import { CAST, LINE, personOf, others } from './cast/index.js';
import { known } from './net/cast.js';
export const MOST = 16;
const AIM = ['Slow', 'Normal', 'Fast'],
  AIMS = [0.6, 1, 1.6];
// every helper starts switched off: the player does it themselves
const SETS = [
  ['run', 'Auto-run', 'Moves you under the ball'],
  ['point', 'Point to my ball', 'An arrow when it is lost'],
  ['cam', 'Follow ball', 'The camera turns to it'],
  ['watch', 'Watch others', 'The camera follows their throws'],
];
/** the line-up: how somebody likes to play, in a little page of its own behind one button. The button says how much is not as usual */
const changed = (p) => SETS.filter(([k]) => p.set[k]).length + ((p.set.aim ?? 1) !== 1),
  MORE = (p) => `Options${changed(p) ? ` (${changed(p)})` : ''}`,
  options = (p, i) =>
    `<div class="more" role="group" aria-label="Options for player ${i + 1}" hidden><ul class="sets"><li><div><b>Aim speed</b></div><button data-speed aria-label="Aim speed">${AIM[p.set.aim ?? 1]}</button></li>${SETS.map(([k, t, d]) => `<li><div><b>${t}</b><p>${d}</p></div><button data-k="${k}" role="switch" aria-checked="${!!p.set[k]}" aria-label="${t}">${p.set[k] ? 'On' : 'Off'}</button></li>`).join('')}</ul></div>`;
/* your own. In Freeplay the family's are in the save as well, and they have a shelf of their own */
const pockets = (g) => g.save.balls.filter((b) => b.state === 'pocket' && !familyBall(b.id));
export const Players = {
  /** the settings of whoever is playing right now */
  prefs() {
    const p = this.match?.pl;
    return (p?.human && p.set) || (this.save.auto ||= {});
  },
  auto(k) {
    return this.isOn(this.prefs(), k);
  },
  /** is a helper on? None is until somebody asks, except the camera that follows the ball on a phone: the thumb that would turn it is catching */
  isOn(s, k) {
    return s[k] ?? (k === 'cam' && this.ui.device === 'touch');
  },
  aimSpeed() {
    return AIMS[this.prefs().aim ?? 1];
  },
  setRows() {
    const s = this.prefs();
    return `<ul class="sets">${SETS.map(
      ([k, t, d]) =>
        `<li><div><b>${t}</b>${d ? `<p>${d}</p>` : ''}</div><button data-s="${k}" role="switch" aria-checked="${!!this.isOn(s, k)}" aria-label="${t}">${this.isOn(s, k) ? 'On' : 'Off'}</button></li>`,
    ).join(
      '',
    )}<li><div><b>Aim speed</b></div><button data-aim aria-label="Aim speed">${AIM[s.aim ?? 1]}</button></li></ul>`;
  },
  bindRows(e) {
    const s = this.prefs(),
      done = () => (this.persist(), Snd.sfx.tick());
    e.querySelectorAll('[data-s]').forEach(
      (b) =>
        (b.onclick = () => {
          const on = (s[b.dataset.s] = !this.isOn(s, b.dataset.s));
          b.textContent = on ? 'On' : 'Off';
          b.setAttribute('aria-checked', on);
          done();
        }),
    );
    const a = e.querySelector('[data-aim]');
    if (a)
      a.onclick = () => {
        s.aim = ((s.aim ?? 1) + 1) % 3;
        a.textContent = AIM[s.aim];
        done();
      };
  },
  /** you are this person now. Whoever is playing cannot also be standing in the street */
  youAre(who = personOf(this.save.who), playing = []) {
    const street = [this.juno, this.teo],
      ids = [who.id, personOf(this.save.who).id, ...playing];
    this.you.be(who);
    for (const k of street)
      if (ids.includes(k.who.id)) {
        const p = CAST.find((q) => !ids.includes(q.id) && !street.some((s) => s.who === q));
        if (p) k.be(p);
      }
  },
  /** the line-up: names, balls and settings, remembered for next time */
  lineUp(kids = [], focus) {
    const S = this.save,
      P = (S.people ||= []);
    while (P.length < 2) P.push({ name: '', set: {} });
    const bag = pockets(this),
      whoOf = (p, i) => personOf(known(p.who) || (i ? others(this.save.who, i).at(-1).id : this.save.who)),
      picked = (p) => bag.find((b) => b.id === p.ball) || familyBall(p.ball),
      /* who hasn't picked one gets a ball nobody else has: one of your own, or one of the family's when those run out */
      free = bag
        .filter((b) => !P.some((p) => picked(p) === b))
        .sort((a, b) => (b === this.you.data) - (a === this.you.data))
        .concat(family().filter((b) => !P.some((p) => picked(p) === b))),
      dealt = new Map(P.filter((p) => !picked(p)).map((p, n) => [p, free[n]])),
      ballOf = (p) => {
        const b = picked(p) || dealt.get(p);
        if (b && !b.thumb) b.thumb = this.thumb(b);
        return b;
      },
      room = MOST - P.length,
      ks = kids.slice(0, Math.max(0, room));
    const e = this.openSheet(
      `<div class="lineup"><h2>Players</h2>${this.rules.lose ? '<p>Lost balls stay lost</p>' : ''}<ol>${P.map(
        (p, i) =>
          `<li data-i="${i}"><div class="top"><input maxlength="12" value="${esc(p.name)}" placeholder="Player ${i + 1}" aria-label="Name of player ${i + 1}" autocomplete="off">${P.length > 2 ? `<button data-out aria-label="Remove player ${i + 1}">Remove</button>` : ''}</div><div class="chips"><button data-who aria-label="Character">Character: ${esc(whoOf(p, i).name)}</button><button data-ball>${ballOf(p)?.thumb ? `<img src="${ballOf(p).thumb}" alt="">` : ''}Ball: ${esc(ballOf(p)?.name || 'none')}</button><button data-more aria-expanded="false">${MORE(p)}</button></div>${options(p, i)}</li>`,
      ).join(
        '',
      )}</ol><div class="row">${P.length + ks.length < MOST ? '<button data-add>Add player</button>' : ''}${['juno', 'teo'].map((k) => (ks.includes(k) || P.length + ks.length < MOST ? `<button data-kid="${k}" aria-pressed="${ks.includes(k)}">${this[k].name}: ${ks.includes(k) ? 'In' : 'Out'}</button>` : '')).join('')}</div><div class="row"><button class="hot" data-go>Play</button></div><button class="txt" data-a="close">Back</button></div>`,
      { close: () => this.lineBack?.() },
    );
    const redo = (to, kk = ks) => (this.persist(), Snd.sfx.tick(), this.lineUp(kk, to));
    const shut = () => {
      const o = e.querySelector('[data-more][aria-expanded="true"]');
      if (!o) return false;
      o.setAttribute('aria-expanded', false);
      o.closest('li').querySelector('.more').hidden = true;
      return o;
    };
    /* a click anywhere else closes the options, and so does Escape, before it closes the page */
    const page = e.querySelector('.lineup');
    page.addEventListener('click', (ev) => !ev.target.closest('.more, [data-more]') && shut());
    page.addEventListener('keydown', (ev) => {
      const o = ev.code === 'Escape' && shut();
      if (o) ev.stopPropagation(), ev.preventDefault(), o.focus();
    });
    e.querySelectorAll('li[data-i]').forEach((li) => {
      const i = +li.dataset.i,
        p = P[i],
        on = (q, f) => {
          const b = li.querySelector(q);
          if (b) b.onclick = () => (f(b), redo([i, q]));
        };
      li.querySelector('input').oninput = (ev) => (p.name = ev.target.value.trim());
      on('[data-out]', () => P.splice(i, 1));
      on('[data-who]', () => (p.who = LINE[(LINE.indexOf(whoOf(p, i)) + 1) % LINE.length].id));
      li.querySelector('[data-ball]').onclick = () => {
        this.pickBall({
          name: p.name || `Player ${i + 1}`,
          now: ballOf(p),
          has: (b) => P.flatMap((q, n) => (q !== p && ballOf(q) === b ? [q.name || `Player ${n + 1}`] : [])),
          back: (b) => {
            if (b) p.ball = b.id;
            redo([i, '[data-ball]']);
          },
        });
      };
      /* these change where they are: the little page stays open */
      const more = li.querySelector('[data-more]'),
        box = li.querySelector('.more'),
        say = (b, t, v) => {
          b.textContent = t;
          if (v !== undefined) b.setAttribute('aria-checked', v);
          more.textContent = MORE(p);
          this.persist();
          Snd.sfx.tick();
        };
      more.onclick = () => {
        const was = box.hidden;
        shut();
        box.hidden = !was;
        more.setAttribute('aria-expanded', was);
        Snd.sfx.tick();
        if (was) box.scrollIntoView({ block: 'nearest' });
      };
      const aim = box.querySelector('[data-speed]');
      aim.onclick = () => ((p.set.aim = ((p.set.aim ?? 1) + 1) % 3), say(aim, AIM[p.set.aim]));
      box.querySelectorAll('[data-k]').forEach((b) => {
        const k = b.dataset.k;
        b.onclick = () => ((p.set[k] = !p.set[k]), say(b, p.set[k] ? 'On' : 'Off', p.set[k]));
      });
    });
    const add = e.querySelector('[data-add]');
    if (add) add.onclick = () => (P.push({ name: '', set: {} }), redo([P.length - 1, 'input']));
    e.querySelectorAll('[data-kid]').forEach(
      (b) =>
        (b.onclick = () => {
          const k = b.dataset.kid;
          redo([-1, `[data-kid="${k}"]`], ks.includes(k) ? ks.filter((q) => q !== k) : [...ks, k]);
        }),
    );
    e.querySelector('[data-go]').onclick = () => {
      this.lineBack = null;
      this.persist();
      this.startMatch(
        ks.map((k) => this[k]),
        P.map((p, i) => ({ name: p.name || `Player ${i + 1}`, set: p.set, ball: ballOf(p), who: whoOf(p, i).id })),
      );
    };
    if (focus) {
      const box = focus[0] < 0 ? e : e.querySelector(`li[data-i="${focus[0]}"]`);
      (box?.querySelector(focus[1]) || e.querySelector('[data-go]')).focus();
    }
  },
  /** a ball of the family is never lost: it turns up in your hand again. True if this was one */
  familyHome(k) {
    const d = k.data;
    if (!k.human || !d || (this.rules.lose && !d.house)) return false;
    this.luck = null;
    this.seaT = 0;
    this.ui.chase('');
    k.look = k.rest = null;
    k.equip(d);
    k.a.hold = 1;
    Snd.sfx.catch();
    this.ui.stamp(d.name, d.house ? 'Came home. Family balls always do' : 'Came home', 'good', 2.6);
    return true;
  },
  /** the match is over: the family has its ball back, and you have your own */
  familyBack() {
    const k = this.you;
    if (
      this.save.free ||
      !k.data?.house ||
      this.match ||
      this.net ||
      !['hand', 'none'].includes(k.st) ||
      k.pend ||
      k.join
    )
      return;
    k.data = null;
    k.st = 'none';
    k.ball.visible = false;
    k.a.hold = 0;
    const b = this.ownBall?.state === 'pocket' ? this.ownBall : null;
    if (b) k.equip(b), (k.a.hold = 1);
    else this.nextBall();
    this.persist();
  },
  /** every ball in the bag and the family's, for one player to pick from. title: instead of their name. has(ball): the names of the others who have it. back(ball), or back() for none */
  pickBall({ name, title = `${name}'s ball`, now, has = () => [], back }) {
    const own = pockets(this),
      bag = [...own, ...family()],
      shelf = (title, list) =>
        list.length
          ? `<h3>${title}</h3><ul>${list
              .map((b) => {
                const o = has(b);
                b.thumb ||= this.thumb(b);
                return `<li><button class="ballb" data-pick="${bag.indexOf(b)}" aria-pressed="${b === now}">${o.length ? `<span class="now slab">${esc(o[0])}${o.length > 1 ? ` +${o.length - 1}` : ''}</span>` : ''}${pod(b, infoOf(b).rarity)}<span class="nm">${esc(b.name)}</span></button></li>`;
              })
              .join('')}</ul>`
          : '',
      e = this.openSheet(
        `<div class="pickball"><h2>${esc(title)}</h2><div class="tray"><div>${shelf('Your balls', own)}${shelf('Family balls', family())}</div><div class="about" aria-live="polite"></div></div><button class="txt" data-a="close">Back</button></div>`,
      ),
      side = e.querySelector('.about'),
      show = (b) => {
        const q = infoOf(b),
          a = ABILITY[q.ability];
        side.innerHTML = `${badge(q.rarity)}<h2>${esc(b.name)}</h2><p>${b.copy ? 'A copy. Yours is safe at home' : b.house ? "The family's. It can't be lost" : relation(b)}</p>${bars(q.stats)}${a ? `<div class="power"><b>${a[0]}</b><br>${a[1]}</div>` : ''}`;
      };
    e.querySelectorAll('[data-pick]').forEach((q) => {
      const b = bag[+q.dataset.pick];
      q.onclick = () => back(b);
      q.onmouseenter = q.onfocus = () => show(b);
    });
    e.querySelector('[data-a="close"]').onclick = () => back();
    show(now || bag[0]);
    (e.querySelector('[aria-pressed="true"]') || e.querySelector('[data-pick]')).focus();
  },
  /** Freeplay: any ball, whenever you like. Also in the middle of a match, when it is your turn */
  freeBall() {
    const k = this.you;
    if (k.st !== 'hand' || k.pend || k.join || this.charge >= 0 || this.editing) return;
    this.pickBall({
      title: 'Pick a ball',
      now: k.data,
      back: (b) => {
        if (b && b !== k.data) {
          k.equip(b);
          k.a.hold = 1;
          this.zone = null;
          if (this.match?.pl.human) this.match.pl.ball = b;
          this.persist();
        }
        this.closeSheet();
      },
    });
  },
  /** give the next player their own body, move and ball, once the last one is safely back in a hand */
  handOver() {
    const m = this.match,
      p = m?.pl,
      k = this.you;
    if (!m?.pass || !p?.human || m.cur !== k || this.ui.open || k.pend || k.gift || this.charge >= 0) return;
    if (k.st !== 'hand' && !(k.st === 'none' && !k.data)) return;
    const bag = pockets(this),
      b = p.ball?.house || bag.includes(p.ball) ? p.ball : k.data || bag[0];
    if (!b) {
      this.dropMatch();
      this.ui.say(this.teo.name, 'No balls left.', 5);
      return;
    }
    m.pass = false;
    if (p.who && m.on !== p) {
      if (m.on) m.on.meter = k.p.meter; // everybody fills their own
      this.youAre(
        personOf(p.who),
        m.players.map((q) => q.who),
      );
      if (m.on) k.p.meter = p.meter || 0;
      m.on = p;
    }
    if (p.ball && p.ball !== b) p.ball = b;
    if (k.data === b) return;
    k.equip(b);
    k.a.hold = 1;
    this.zone = null;
    this.ui.say(p.name, `${b.name}. Let's go.`, 2.2);
  },
};
