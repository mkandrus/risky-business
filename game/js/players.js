// Who is playing, and how each of them likes it: settings per person, and games for up to 8 people on one computer.
// Mixed into Game.prototype by game.js, so `this` is the game.
import * as Snd from './audio.js';
import { esc } from './ui.js';
import { traitOf } from './ball.js';
import { PRESETS, presetOf, normalizeLook } from './wardrobe.js';
export const MOST = 8;
const AIM = ['Slow', 'Normal', 'Fast'],
  AIMS = [0.6, 1, 1.6];
// every helper starts switched off: the player does it themselves
const SETS = [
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
  /** the line-up: names, balls and settings, remembered for next time */
  lineUp(kids = [], focus) {
    const S = this.save,
      P = (S.people ||= []);
    while (P.length < 2) P.push({ name: '', set: {} });
    const bag = pockets(this),
      ballOf = (p) => bag.find((b) => b.id === p.ball) || this.you.data || bag[0],
      lookChoices = ['mine', ...PRESETS.map((q) => q.id)],
      lookLabel = (id) => (!id || id === 'mine' ? normalizeLook(S.look).name + ' (Yours)' : presetOf(id).name),
      room = MOST - P.length,
      ks = kids.slice(0, Math.max(0, room));
    const e = this.openSheet(
      `<div class="lineup"><h2>Who's playing?</h2><p>Up to ${MOST}, passing the controls around. Everyone gets their own look, ball and settings. A ball you lose is lost for real.</p><ol>${P.map(
        (p, i) =>
          `<li data-i="${i}"><div class="top"><input maxlength="12" value="${esc(p.name)}" placeholder="Player ${i + 1}" aria-label="Name of player ${i + 1}" autocomplete="off">${P.length > 2 ? `<button data-out aria-label="Remove player ${i + 1}">Remove</button>` : ''}</div><div class="chips"><button data-look aria-label="Character">Look: ${esc(lookLabel(p.look))}</button><button data-ball aria-label="Ball">Ball: ${esc(ballOf(p)?.name || 'none')}</button><button data-speed>Aim: ${AIM[p.set.aim ?? 1]}</button>${SETS.map(([k, , , t]) => `<button data-k="${k}" aria-pressed="${!!p.set[k]}">${t}: ${p.set[k] ? 'On' : 'Off'}</button>`).join('')}</div></li>`,
      ).join(
        '',
      )}</ol><div class="row">${P.length + ks.length < MOST ? '<button data-add>Add a player</button>' : ''}${['juno', 'teo'].map((k) => (ks.includes(k) || P.length + ks.length < MOST ? `<button data-kid="${k}" aria-pressed="${ks.includes(k)}">${this[k].name}: ${ks.includes(k) ? 'In' : 'Out'}</button>` : '')).join('')}</div><div class="row"><button class="hot" data-go>Play for letters</button></div><button class="txt" data-a="close">Not now</button></div>`,
    );
    const redo = (to, kk = ks) => (this.persist(), Snd.sfx.tick(), this.lineUp(kk, to));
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
      on('[data-ball]', () => bag.length && (p.ball = bag[(bag.indexOf(ballOf(p)) + 1) % bag.length].id));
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
    e.querySelector('[data-go]').onclick = () => {
      this.persist();
      this.startMatch(
        ks.map((k) => this[k]),
        P.map((p, i) => ({
          name: p.name || `Player ${i + 1}`,
          set: p.set,
          ball: ballOf(p),
          look: !p.look || p.look === 'mine' ? normalizeLook(S.look) : presetOf(p.look),
        })),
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
      b = bag.includes(p.ball) ? p.ball : k.data || bag[0];
    if (!b) {
      this.dropMatch();
      this.ui.say('Teo', 'No balls left. Then nobody wins. Very philosophical.', 5);
      return;
    }
    m.pass = false;
    if (p.look) this.applyLook(p.look, false);
    if (p.ball && p.ball !== b) p.ball = b;
    if (k.data === b) return;
    k.equip(b);
    k.a.hold = 1;
    this.zone = null;
    this.ui.say(p.name, `${b.name}, ${traitOf(b).label}. Let's go.`, 2.2);
  },
};
