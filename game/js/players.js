// Who is playing, and how each of them likes it: settings per person, visual ball picker from the 2015 Collection
// or your bag, and games for up to 8 people on one computer. Mixed into Game.prototype by game.js.
import * as Snd from './audio.js';
import { esc } from './ui.js';
import { traitOf, INSPO_BALLS, makeInspoBall } from './ball.js';
import { PRESETS, presetOf, normalizeLook } from './wardrobe.js';
import { PLACES, TOWNS } from './places.js';
export const MOST = 8;
const AIM = ['Slow', 'Normal', 'Fast'],
  AIMS = [0.6, 1, 1.6];
// every helper starts switched off: the player does it themselves
const SETS = [
  ['point', 'Show me where my ball is', 'An arrow points at it when you have lost sight of it.', 'Point to my ball'],
  ['run', 'Run to the ball for me', 'You drift under it when no keys are held.', 'Run for me'],
  ['cam', 'Turn the camera to my ball', 'The view follows it while it flies.', 'Follow my ball'],
  ['watch', 'Watch the others play', 'The camera turns to whoever is throwing.', 'Watch the others'],
];
const pockets = (g) => g.save.balls.filter((b) => b.state === 'pocket');

export const Players = {
  /** the settings of whoever is playing right now */
  prefs() {
    const p = this.match?.pl;
    return (p?.human && p.set) || (this.save.auto ||= {});
  },
  auto(k) {
    return !!this.prefs()[k];
  },
  aimSpeed() {
    return AIMS[this.prefs().aim ?? 1];
  },
  setRows() {
    const s = this.prefs();
    return `<ul class="sets">${SETS.map(
      ([k, t, d]) =>
        `<li><div><b>${t}</b><p>${d}</p></div><button data-s="${k}" role="switch" aria-checked="${!!s[k]}" aria-label="${t}">${s[k] ? 'On' : 'Off'}</button></li>`,
    ).join(
      '',
    )}<li><div><b>Aim speed</b><p>How fast the view turns.</p></div><button data-aim aria-label="Aim speed">${AIM[s.aim ?? 1]}</button></li></ul>`;
  },
  bindRows(e) {
    const s = this.prefs(),
      done = () => (this.persist(), Snd.sfx.tick());
    e.querySelectorAll('[data-s]').forEach(
      (b) =>
        (b.onclick = () => {
          const on = (s[b.dataset.s] = !s[b.dataset.s]);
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
  /** Cache rendered 3D thumbnails for the 2015 Collection balls so the ball picker opens instantaneously. */
  inspoThumb(spec) {
    const cache = (this._inspoThumbs ||= new Map());
    if (cache.has(spec.id)) return cache.get(spec.id);
    const img = this.thumb(makeInspoBall(spec, { house: true }), 112);
    cache.set(spec.id, img);
    return img;
  },
  /** Resolve a saved player's ball id into a playable ball object (from your bag or the 2015 Collection). */
  resolvePlayerBall(p, idx) {
    const owned = pockets(this);
    if (p.ball) {
      const own = owned.find((b) => b.id === p.ball);
      if (own) return own;
      const spec = INSPO_BALLS.find((q) => q.id === p.ball);
      if (spec) {
        const b = makeInspoBall(spec, { house: true });
        b.thumb = this.inspoThumb(spec);
        return b;
      }
    }
    if (idx === 0 && (this.you.data || owned[0])) return this.you.data || owned[0];
    const spec = INSPO_BALLS[idx % INSPO_BALLS.length];
    const b = makeInspoBall(spec, { house: true });
    b.thumb = this.inspoThumb(spec);
    return b;
  },
  /** Visual ball picker for multiplayer: pick from your bag (real stakes) or any of the 24 2015 Collection balls. */
  pickBallFor(playerIdx, kids, opts = {}) {
    const S = this.save,
      P = (S.people ||= []),
      p = P[playerIdx],
      who = opts.who || p?.name || `Player ${playerIdx + 1}`,
      owned = pockets(this),
      curBall = opts.curBallId
        ? this.resolvePlayerBall({ ball: opts.curBallId }, playerIdx)
        : this.resolvePlayerBall(p, playerIdx);
    const card = (id, img, name, sub, trait, active) =>
      `<button type="button" class="bcard${active ? ' on' : ''}" data-pick="${esc(id)}"><img src="${img}" alt=""><b>${esc(name)}</b><small>${esc(sub)}</small><span>${esc(trait)}</span></button>`;
    const bagHtml = owned.length
      ? `<h3>Your scrotum <small>(real stakes)</small></h3><div class="bgrid">${owned
          .map((b) =>
            card(
              b.id,
              b.thumb || this.thumb(b, 112),
              b.name,
              b.from || 'Pocket',
              traitOf(b).label,
              curBall?.id === b.id,
            ),
          )
          .join('')}</div>`
      : '';
    const inspoHtml = `<h3>2015 Collection <small>(24 real balls)</small></h3><div class="bgrid">${INSPO_BALLS.map(
      (spec) => card(spec.id, this.inspoThumb(spec), spec.name, spec.tag, traitOf(spec).label, curBall?.id === spec.id),
    ).join('')}</div>`;
    const e = this.openSheet(
      `<div class="bpick"><h2>Pick a ball for ${esc(who)}</h2><p>Choose one of your own balls or grab a classic from the 2015 collection.</p>${bagHtml}${inspoHtml}<div class="row"><button type="button" class="txt" data-back>Back to lineup</button></div></div>`,
    );
    e.querySelectorAll('[data-pick]').forEach(
      (b) =>
        (b.onclick = () => {
          Snd.sfx.tick();
          if (opts.onPick) return opts.onPick(b.dataset.pick);
          p.ball = b.dataset.pick;
          this.persist();
          this.lineUp(kids, [playerIdx, '[data-ball]'], opts);
        }),
    );
    e.querySelector('[data-back]').onclick = () => {
      Snd.sfx.tick();
      if (opts.onBack) return opts.onBack();
      this.lineUp(kids, [playerIdx, '[data-ball]'], opts);
    };
  },
  /** the line-up: names, looks, balls and settings, remembered for next time. Supports launching directly from the title menu. */
  lineUp(kids = [], focus, opts = {}) {
    const S = this.save,
      P = (S.people ||= []);
    while (P.length < 2) P.push({ name: '', set: {} });
    const owned = pockets(this),
      lookChoices = ['mine', ...PRESETS.map((q) => q.id)],
      lookLabel = (id) => (!id || id === 'mine' ? normalizeLook(S.look).name + ' (Yours)' : presetOf(id).name),
      town = opts.town || (TOWNS.includes(this.place.name) ? this.place.name : 'valparaiso'),
      room = MOST - P.length,
      ks = kids.slice(0, Math.max(0, room));
    const e = this.openSheet(
      `<div class="lineup">${
        opts.fromTitle
          ? `<div class="chips mp-mode"><button type="button" data-mode="local" aria-pressed="true">Same screen</button><button type="button" data-mode="online">Online room</button></div>`
          : ''
      }<h2>${opts.fromTitle ? 'Multiplayer' : "Who's playing?"}</h2><p>Up to ${MOST}, passing the controls around. Pick everyone's character and ball — choose from the 2015 Collection or risk your own bag.${owned.length ? ' A ball from your bag that gets lost is lost for real.' : ''}</p>${
        opts.fromTitle
          ? `<div class="mp-town"><b>Street</b><div class="chips">${TOWNS.map(
              (id) =>
                `<button type="button" data-town="${id}" aria-pressed="${town === id}">${PLACES[id].title}</button>`,
            ).join('')}</div></div>`
          : ''
      }<ol>${P.map((p, i) => {
        const b = this.resolvePlayerBall(p, i),
          icon = b?.thumb ? `<img class="bico" src="${b.thumb}" alt="">` : '';
        return `<li data-i="${i}"><div class="top"><input maxlength="12" value="${esc(p.name)}" placeholder="Player ${i + 1}" aria-label="Name of player ${i + 1}" autocomplete="off">${P.length > 2 ? `<button data-out aria-label="Remove player ${i + 1}">Remove</button>` : ''}</div><div class="chips"><button data-look aria-label="Character">Look: ${esc(lookLabel(p.look))}</button><button class="ball-btn" data-ball aria-label="Choose ball">${icon}Ball: ${esc(b?.name || 'Pick')}</button><button data-speed>Aim: ${AIM[p.set.aim ?? 1]}</button>${SETS.map(([k, , , t]) => `<button data-k="${k}" aria-pressed="${!!p.set[k]}">${t}: ${p.set[k] ? 'On' : 'Off'}</button>`).join('')}</div></li>`;
      }).join(
        '',
      )}</ol><div class="row">${P.length + ks.length < MOST ? '<button data-add>Add a player</button>' : ''}${['juno', 'teo'].map((k) => (ks.includes(k) || P.length + ks.length < MOST ? `<button data-kid="${k}" aria-pressed="${ks.includes(k)}">${this[k].name}: ${ks.includes(k) ? 'In' : 'Out'}</button>` : '')).join('')}</div><div class="row"><button class="hot" data-go>Play for letters</button><button class="txt" data-back>${opts.fromTitle ? 'Back to title' : 'Not now'}</button></div></div>`,
    );
    const redo = (to, kk = ks, nextOpts = opts) => (this.persist(), Snd.sfx.tick(), this.lineUp(kk, to, nextOpts));
    const onBtn = e.querySelector('[data-mode="online"]');
    if (onBtn)
      onBtn.onclick = () => {
        Snd.sfx.tick();
        this.openOnlineMenu?.();
      };
    e.querySelectorAll('[data-town]').forEach(
      (b) => (b.onclick = () => redo([-1, `[data-town="${b.dataset.town}"]`], ks, { ...opts, town: b.dataset.town })),
    );
    e.querySelectorAll('li[data-i]').forEach((li) => {
      const i = +li.dataset.i,
        p = P[i],
        on = (q, f) => {
          const b = li.querySelector(q);
          if (b) b.onclick = () => (f(b), redo([i, q]));
        };
      li.querySelector('input').oninput = (ev) => (p.name = ev.target.value.trim());
      on('[data-out]', () => P.splice(i, 1));
      on('[data-look]', () => {
        const cur = lookChoices.indexOf(p.look || 'mine');
        p.look = lookChoices[(cur + 1) % lookChoices.length];
      });
      on('[data-speed]', () => (p.set.aim = ((p.set.aim ?? 1) + 1) % 3));
      const ballBtn = li.querySelector('[data-ball]');
      if (ballBtn)
        ballBtn.onclick = () => {
          Snd.sfx.tick();
          this.pickBallFor(i, ks, opts);
        };
      for (const [k] of SETS) on(`[data-k="${k}"]`, () => (p.set[k] = !p.set[k]));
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
    e.querySelector('[data-back]').onclick = () => {
      Snd.sfx.tick();
      if (opts.fromTitle && this.showTitle) this.showTitle();
      else this.closeSheet();
    };
    e.querySelector('[data-go]').onclick = () => {
      this.persist();
      const people = P.map((p, i) => ({
        name: p.name || `Player ${i + 1}`,
        set: p.set,
        ball: this.resolvePlayerBall(p, i),
        look: !p.look || p.look === 'mine' ? normalizeLook(S.look) : presetOf(p.look),
      }));
      if (opts.onStart) opts.onStart({ town, kids: ks, people });
      else
        this.startMatch(
          ks.map((k) => this[k]),
          people,
        );
    };
    if (focus) {
      const box = focus[0] < 0 ? e : e.querySelector(`li[data-i="${focus[0]}"]`);
      (box?.querySelector(focus[1]) || e.querySelector('[data-go]')).focus();
    }
  },
  /** give the next player their own ball, once the last one is safely back in a hand */
  handOver() {
    const m = this.match,
      p = m?.pl,
      k = this.you;
    if (!m?.pass || !p?.human || m.cur !== k || this.ui.open || k.pend || k.gift || this.charge >= 0) return;
    if (k.st !== 'hand' && !(k.st === 'none' && !k.data)) return;
    const bag = pockets(this),
      b = p.ball && (p.ball.house || bag.includes(p.ball)) ? p.ball : k.data || bag[0];
    if (!b) {
      this.dropMatch();
      this.ui.say('Teo', 'No balls left. Then nobody wins. Very philosophical.', 5);
      return;
    }
    m.pass = false;
    if (p.look) this.applyLook(p.look, false);
    if (p.ball && p.ball !== b) p.ball = b;
    if (k.data === b) return;
    if (!b.thumb) b.thumb = this.thumb(b);
    k.equip(b);
    k.a.hold = 1;
    this.zone = null;
    this.ui.say(p.name, `${b.name}, ${traitOf(b).label}. Let's go.`, 2.2);
  },
};
