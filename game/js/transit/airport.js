// The airport: one terminal, the same between all towns. For now it is the loading screen, drawn as a gate, in plain HTML over #load.
// What happens to your balls is decided in baggage.js; main.js opens this before it loads the next town and waits for board().
//   const gate = airport(g, to);  await enter(to);  await gate?.board();  ... gate?.arrived(g)
import { esc } from '../ui.js';
import { relation } from '../bond.js';
import { PLACES } from '../places.js';
import { knows, inBag } from '../story.js';
import { looks, whereabouts } from '../passport.js';
import { setOut, comeBack, flights, announcement, stakes, scuffs, memories } from './baggage.js';
import * as Snd from '../audio.js';
const MOST_GREY = 12;
const day = (t) =>
    t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '',
  face = (b) =>
    b.thumb
      ? `<img src="${esc(b.thumb)}" alt="">`
      : `<i class="dot" style="--a:${esc(b.col?.[0] || '#c9c4b8')};--b:${esc(b.col?.[1] || '#8d8a86')}"></i>`,
  list = (l) => (l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
/** a suitcase from the side. n picks what kind */
const suitcase = (n) => {
  const [c, d, w, h] = [
    ['#ff5a1f', '#c9400e', 92, 58],
    ['#2c7d6b', '#1d5a4c', 70, 74],
    ['#ff7fb2', '#d95b90', 84, 52],
    ['#4b6fb5', '#34508a', 96, 66],
    ['#8a5a34', '#63401f', 88, 50],
    ['#ffd23f', '#d9a915', 62, 76],
  ][n % 6];
  return `<svg class="case" width="${w}" height="${h + 12}" viewBox="0 0 ${w} ${h + 12}" aria-hidden="true"><path d="M${w / 2 - 13} 13V6q0-4 4-4h18q4 0 4 4v7" fill="none" stroke="#16151b" stroke-width="4"/><rect y="12" width="${w}" height="${h}" rx="7" fill="${c}"/><path d="M0 ${h}h${w}v5q0 7-7 7H7q-7 0-7-7z" fill="${d}"/>${n % 2 ? `<path d="M${w * 0.22} 12v${h}M${w * 0.78} 12v${h}" stroke="${d}" stroke-width="7"/>` : `<circle cx="${w * 0.7}" cy="${h * 0.55}" r="9" fill="#f7f3ea"/><path d="M${w * 0.2} ${h * 0.5}l18-5 3 12-18 5z" fill="#8fe3cf"/>`}</svg>`;
};
/** somebody, with your ball */
const person = ([, , coat, hair, tall], b) =>
  `<div class="who" style="--tall:${tall}"><svg viewBox="0 0 90 168" aria-hidden="true"><path d="M33 112h11v46H31zM47 112h11l2 46H47z" fill="#2b2a33"/><path d="M27 156h18v8H24q0-7 3-8zM47 156h16q5 1 5 8H47z" fill="#f7f3ea"/><path d="M31 48q14-6 28 0 9 4 10 20l3 52q-27 8-54 0l3-52q1-16 10-20z" fill="${coat}"/><path d="M45 50v70" stroke="#0003" stroke-width="2.5"/><circle cx="45" cy="29" r="16" fill="#e2b48f"/><path d="M28 31q-3-22 17-22t17 22q-5-11-17-11t-17 11z" fill="${hair}"/><path d="M39 32v2M51 32v2" stroke="#16151b" stroke-width="3" stroke-linecap="round"/><path d="M41 39q4 3 8 0" fill="none" stroke="#16151b" stroke-width="2" stroke-linecap="round"/><path d="M24 62q-6 24 14 30M66 62q6 24-14 30" fill="none" stroke="${coat}" stroke-width="11" stroke-linecap="round"/><path d="M24 62q-6 24 14 30M66 62q6 24-14 30" fill="none" stroke="#0002" stroke-width="11" stroke-linecap="round"/></svg><span>${face(b)}</span></div>`;

/** On the way to another town, straight or after a ride (line_bangkok and so on): not Rome or back from it, not to a place you pass through,
 *  not in somebody's online room, not for a tape, and not back to the town you are in. Null means the plain loading screen.
 *  Must be called for every trip: it also puts back what somebody had moved in the town you leave */
export function airport(g, to, { tape } = {}) {
  const S = g.save;
  if (to === 'chapel' || g.place.name === 'chapel' || !PLACES[to] || PLACES[to].through) return null;
  if (to === g.place.name || to === S.at) return null; /* save.at: the last town, also while you are on board */
  if (tape || g.net?.room) {
    comeBack(S);
    return null;
  }
  return new Airport(g, to);
}
class Airport {
  constructor(g, to) {
    this.save = g.save;
    this.to = to;
    this.ui = g.ui;
    this.seen = setOut(g.save, to);
    this.lost = this.seen.claimed[0] || null;
    this.canPlay = !!g.strangerMatch; /* the match is made elsewhere. Without it there is nothing to offer */
    this.bet = null;
    this.told = !this.lost;
    g.persist();
    this.el = document.createElement('div');
    this.el.className = 'airport';
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-label', 'The airport');
    this.el.innerHTML = this.page();
    document.getElementById('ui').append(this.el);
    this.ui.gate = this;
    document.exitPointerLock?.();
    this.btn = this.el.querySelector('.go');
    this.btn.onclick = () => this.go();
    this.el.addEventListener('click', (e) => this.click(e));
    this.key = (e) => this.press(e);
    addEventListener('keydown', this.key, true);
    if (this.lost) this.claimed();
    else this.ball(g.you.data?.state === 'pocket' ? g.you.data : inBag(this.save)[0]);
    this.btn.focus({ preventScroll: true });
  }
  page() {
    const S = this.save,
      now = new Date(),
      bag = inBag(S),
      heap = S.balls.filter((b) => b.state === 'abandoned'),
      grey = Math.min(MOST_GREY, S.strangers || 0),
      /* what goes round: mostly suitcases, sometimes a ball that isn't yours, and whoever happens to pass */
      belt = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => ({ html: suitcase(n + this.to.length) })),
      other = Math.random() < 0.55;
    if (other)
      belt[1].html = `<button data-other aria-label="A ball that isn't yours"><i class="dot" style="--a:#7c8cff;--b:#f7f3ea"></i></button>`;
    this.seen.passing.forEach((b, i) => {
      belt[3 + i * 3].html = `<button data-pass="${esc(b.id)}" aria-label="${esc(b.name)}">${face(b)}</button>`;
    });
    this.rows = flights({ ...S, balls: S.balls.filter((b) => b !== this.lost) }, this.to, Math.random, {
      h: now.getHours(),
      m: now.getMinutes(),
    });
    return `<header><div class="sign"><b>Gate 25</b><h2>${esc(PLACES[this.to].title)}</h2></div><div class="wait"><p class="lt" role="status">Getting the plane ready</p><span class="bar"><i></i></span></div><button class="hot go" data-a="close" aria-disabled="true">Boarding soon</button></header>
<section class="board" aria-label="Departures"><h3>Departures</h3><table><thead><tr><th>Time</th><th>To</th><th>For</th><th>Status</th></tr></thead><tbody>${this.rows.map((r) => `<tr class="${r.kind}"><td>${r.time}</td><td>${esc(r.to)}</td><td>${esc(r.who)}</td><td>${r.status}</td></tr>`).join('')}</tbody></table></section>
<section class="card" aria-live="polite"></section>
<section class="hall" aria-label="Baggage carousel">${this.lost ? `<button class="taker" data-claim aria-label="Somebody has ${esc(this.lost.name)}">${person(this.seen.who, this.lost)}</button>` : ''}<div class="belt">${belt.map((b, i) => `<span style="--i:${i}">${b.html}</span>`).join('')}</div><i class="flap"></i><i class="flap r"></i></section>
<section class="bag"><h3>With you</h3><div>${bag.length ? bag.map((b) => `<button data-b="${esc(b.id)}">${face(b)}<small>${esc(b.name)}</small></button>`).join('') : `<p>Nobody.${PLACES[this.to].disp ? ' There is a machine where you are going.' : ''}</p>`}</div></section>
<section class="office"><h3>Unclaimed baggage</h3><div>${'<i class="dot grey"></i>'.repeat(grey)}${heap.map((b) => `<button data-o="${esc(b.id)}" aria-label="${esc(b.name)}">${face(b)}</button>`).join('')}${heap.length + grey ? '' : '<p>Empty. Nobody has given up on anything.</p>'}</div></section>
<p class="pa"><b>Bing bong.</b> ${esc(announcement(S, this.seen))}</p>`;
  }
  /** the paper in the middle, about whatever you are looking at */
  card(html, on) {
    this.el.querySelector('.card').innerHTML = html;
    this.el.querySelectorAll('[aria-pressed]').forEach((b) => b.removeAttribute('aria-pressed'));
    if (on) this.el.querySelector(on)?.setAttribute('aria-pressed', 'true');
    this.el.querySelector('.card').scrollTop = this.el.scrollTop = 0; /* on a narrow screen the card is at the top */
  }
  /** one of yours: what it looks like, what it is marked by, what you two did */
  ball(b) {
    if (!b)
      return this.card(
        '<div class="say"><h3>Your scrotum is empty</h3><p>It weighs nothing. You keep checking it anyway.</p></div>',
      );
    const m = memories(b);
    this.card(
      `<div class="big">${face(b)}</div><div class="say"><h3>${esc(b.name)}</h3><p>${relation(b)}. ${esc(scuffs(b))}</p>${
        m.length
          ? m
              .map(
                (q) => `<p class="mem">${esc(q.t)} <small>${esc(q.place)}${q.at ? `, ${day(q.at)}` : ''}</small></p>`,
              )
              .join('')
          : `<p>${knows(b) ? 'No stories yet, only bounces.' : 'You two just met. It is looking out of the window.'}</p>`
      }</div>`,
      `[data-b="${CSS.escape(b.id)}"]`,
    );
  }
  click(e) {
    const t = e.target.closest('button');
    if (!t || t === this.btn) return;
    Snd.sfx.tick();
    const of = (id) => this.save.balls.find((b) => b.id === id),
      D = t.dataset;
    if (D.b) this.ball(of(D.b));
    else if (D.o) this.left(of(D.o));
    else if (D.pass) this.passing(of(D.pass));
    else if ('other' in D)
      this.card(
        '<div class="big"><i class="dot" style="--a:#7c8cff;--b:#f7f3ea"></i></div><div class="say"><h3>Not yours</h3><p>Somebody has bounced this one a lot. It has a name, and you will never know it.</p></div>',
      );
    else if ('let' in D) this.letGo();
    else if ('play' in D) this.choose();
    else if ('claim' in D) this.claimed();
    else if (D.stake) this.stake(of(D.stake));
    else if ('sure' in D) {
      this.bet = this.pend;
      this.go();
    }
  }
  /** you gave this one up. You can look. That is all you can do here */
  left(b) {
    this.card(
      `<div class="big">${face(b)}</div><div class="say"><h3>${esc(b.name)}</h3><p>${esc(whereabouts(b))}${b.left ? `, ${day(b.left)}` : ''}.</p><h4>The last day</h4><p>${esc(b.bye || 'Nobody wrote it down.')}</p><p class="fine">Balls given up can be looked at. They can’t be given back.</p></div>`,
      `[data-o="${CSS.escape(b.id)}"]`,
    );
  }
  passing(b) {
    this.card(
      `<div class="big">${b.story?.pic ? `<img class="photo" src="${esc(b.story.pic)}" alt="You and ${esc(b.name)}">` : face(b)}</div><div class="say"><h3>${esc(b.name)}</h3><p>${esc(whereabouts(b))}.</p>${b.bye ? `<p>${esc(b.bye)}</p>` : ''}<p>And now it goes round, once, between two suitcases. It is only changing planes.</p></div>`,
      `[data-pass="${CSS.escape(b.id)}"]`,
    );
  }
  // ---------- somebody takes one of yours ----------
  claimed() {
    const b = this.lost,
      [who, says] = this.seen.who,
      known = stakes(this.save).length;
    this.pend = null;
    this.card(
      `${person(this.seen.who, b)}<div class="say"><h3>That is ${esc(b.name)}</h3><p>You left it in ${esc(PLACES[b.lostAt]?.title || 'a town')}. ${esc(who)} has just picked it up from the carousel. "${says}"</p>${
        this.canPlay && !known
          ? '<p>They would only play you for a ball that knows you, and none of yours does yet.</p>'
          : ''
      }<div class="row">${this.canPlay && known ? '<button data-play>Play them for it</button>' : ''}<button data-let>Let it go</button></div></div>`,
    );
  }
  choose() {
    const bag = inBag(this.save);
    this.card(
      `<div class="say wide"><div class="top"><h3>What do you put up?</h3><button data-claim>Back</button></div><p>HORSE, by the carousel, for keeps. Win and ${esc(this.lost.name)} is yours again. Lose and both are gone.</p><div class="pick">${bag
        .map((b) =>
          knows(b)
            ? `<button data-stake="${esc(b.id)}">${face(b)}<b>${esc(b.name)}</b><small>${relation(b)}</small></button>`
            : `<span>${face(b)}<b>${esc(b.name)}</b><small>"That one? You two just met."</small></span>`,
        )
        .join('')}</div></div>`,
    );
    this.focus('[data-stake]');
  }
  stake(b) {
    this.pend = b;
    this.card(
      `<div class="big two">${face(b)}${face(this.lost)}</div><div class="say"><h3>${esc(b.name)}, for ${esc(this.lost.name)}</h3><p>If you lose, both are gone for good. ${esc(b.name)} heard that.</p><div class="row"><button data-sure>Put up ${esc(b.name)}</button><button data-play>Another one</button><button data-let>Let ${esc(this.lost.name)} go</button></div></div>`,
    );
    this.focus('[data-play]');
  }
  letGo() {
    const b = this.lost;
    this.bet = this.pend = null;
    this.told = true;
    this.el.querySelector('.taker')?.remove();
    this.card(
      `${person(this.seen.who, b)}<div class="say"><h3>Goodbye, ${esc(b.name)}</h3><p>${esc(b.bye)}</p><p>They look like somebody who bounces things carefully. You watch until the doors close.</p></div>`,
    );
    this.btn.focus({ preventScroll: true });
  }
  focus(q) {
    this.el.querySelector(`.card ${q}`)?.focus({ preventScroll: true });
  }
  // ---------- leaving ----------
  /** Enter and Space mean "let's go", unless you are on some other button */
  press(e) {
    if (e.code !== 'Enter' && e.code !== 'NumpadEnter' && e.code !== 'Space') return;
    if (e.repeat) return e.preventDefault();
    const a = document.activeElement;
    if (a && a !== this.btn && a.tagName === 'BUTTON' && this.el.contains(a)) return;
    e.preventDefault();
    e.stopImmediatePropagation(); /* or the street you land in takes it as a throw */
    this.go();
  }
  progress(k, t) {
    this.el.querySelector('.bar i').style.width = Math.min(1, k) * 100 + '%';
    if (t) this.el.querySelector('.lt').textContent = t;
  }
  /** pressed. Too early is fine: then it leaves the moment it can */
  go() {
    if (this.done) return this.done();
    this.eager = true;
    this.btn.textContent = 'First in line';
  }
  /** the town is ready. Resolves when you have pressed the button, with the ball you put up, if you did */
  board() {
    return new Promise((r) => {
      this.done = () => {
        this.done = null;
        this.close();
        r(this.bet);
      };
      if (this.eager) return this.done();
      this.btn.textContent = 'Now boarding';
      this.btn.removeAttribute('aria-disabled');
      this.btn.classList.add('on');
      this.el.querySelector('.lt').textContent = `${PLACES[this.to].title} is ready when you are`;
      const s = this.el.querySelector('tr.real td:last-child');
      s.textContent = 'Now boarding';
      const a = document.activeElement;
      if (!a || a === document.body) this.btn.focus({ preventScroll: true });
    });
  }
  close() {
    if (this.ui.gate !== this) return;
    this.ui.gate = null;
    removeEventListener('keydown', this.key, true);
    this.el.classList.add('gone');
    setTimeout(() => this.el.remove(), 450);
  }
  /** you are there. g: the new game. What is missing gets a word, and a match gets its players */
  arrived(g) {
    const { moved } = this.seen;
    if (moved.length)
      setTimeout(() => {
        const one = moved.length === 1;
        g.ui.say(
          'Juno',
          `${list(moved.map((b) => b.name))} ${one ? "isn't" : "aren't"} where you left ${one ? 'it' : 'them'}. Somebody moved ${one ? 'it' : 'them'}. Next time, maybe.`,
          6,
        );
      }, 800); /* before the hello of the town, which waits its turn */
    if (this.bet) g.strangerMatch(this.bet, this.to, { claimed: this.lost, who: this.seen.who });
    else if (!this.told)
      setTimeout(
        () =>
          g.ui.say('Teo', `Somebody at the airport had ${this.lost.name} with them. They got off somewhere else.`, 6),
        800,
      );
  }
}
