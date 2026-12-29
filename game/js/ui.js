// Interface: painted paper, brush slabs and capsules over the canvas. All plain DOM. Screens and parts are in ui/, looks in css/.
// Rule for everything called every frame: compare first, touch the page only when something changed, never measure it.
import { choosing } from './remap.js';
import { sentence, risk, riskWord } from './shots.js';
import { inked } from './pads.js';
import { install, capsule, coin } from './ui/shapes.js';
import { draw } from './ui/glyphs.js';
import { move, page } from './ui/nav.js';
import { esc, brief } from './ui/el.js';
import { shout, deep } from './ui/shout.js';
export { esc };
import { relation, sides } from './bond.js';
import { keyed } from './controls.js';
const $ = (s) => document.querySelector(s);
export const LEVELS = [
  [0, 'Just met'],
  [10, 'Friendly'],
  [30, 'Buddies'],
  [70, 'Best friends'],
  [140, 'Family'],
];
export const level = (b) => LEVELS.reduce((a, l, i) => (b >= l[0] ? i : a), 0);
// the open half of a capsule, for the ball to lie in
const HALF = `<svg class="half" viewBox="0 0 100 100" aria-hidden="true"><path d="M5 50H95A45 45 0 0 1 5 50Z" fill="var(--hot)"/><path d="M95 50A45 45 0 0 1 28 89C58 88 76 74 79 50Z" fill="var(--hot2)"/><path d="M2 46H98V54H2Z" fill="#fffaf0"/></svg>`,
  ARROW = `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M12 10 52 30 12 50Z" fill="#fffaf0" stroke="#1e1b45" stroke-width="6" stroke-linejoin="round" paint-order="stroke"/></svg>`;
export class UI {
  constructor() {
    install();
    $('#ui').innerHTML =
      `<div id="hud" hidden><b id="arrow">${ARROW}</b><div id="labels"></div><div id="score"></div><div id="call" class="slab"></div><canvas id="meter" width="360" height="360"></canvas><div id="power"><i></i></div><div id="danger"></div><div id="runbox"></div><div id="pops"></div><div id="say" class="slab" aria-live="polite"></div><div id="stamp" aria-live="assertive"></div><div id="ball"></div><div id="hint"></div><div id="chase" class="slab"></div><div id="task" class="slab"></div></div><div id="tape" hidden><span id="rec" class="slab">Play ▶</span><span id="tc"></span><span id="skip" class="slab flip"></span></div><div id="sheet" hidden></div><div id="load" role="status"><div class="lo top"><h1>Risky<br>Business</h1></div><div class="lo low"><p id="lt">Valparaíso</p></div><div class="seam"><i></i></div>${capsule('hot', { cls: 'spin' })}</div>`;
    this.sayT = 0;
    this.stampT = 0;
    this.now = 0;
    this.device = 'keys';
    // how big the window is, kept here so nobody has to ask the page in the middle of a frame
    const size = () => {
      this.W = innerWidth;
      this.H = innerHeight;
    };
    size();
    addEventListener('resize', size);
    addEventListener('keydown', (e) => this.steer(e));
    this.watchHands();
    this.tapHints();
  }
  hud(on) {
    $('#hud').hidden = !on;
  }
  progress(k, t) {
    $('#load .seam i').style.transform = `scaleX(${k})`;
    if (t) $('#lt').textContent = t;
    $('#load').classList.toggle('gone', k >= 1);
  }
  /** arrows move about any open screen, Q and E turn its pages, Esc leaves it */
  steer(e) {
    if (!this.open || choosing.on || e.metaKey || e.ctrlKey || e.altKey) return;
    const typing =
        /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range',
      d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
    if (d && !(typing && d[0])) {
      e.preventDefault();
      this.nav(...d);
    } else if (!typing && (e.code === 'KeyQ' || e.code === 'KeyE')) this.page(e.code === 'KeyE' ? 1 : -1);
    else if (e.code === 'Escape' && !this.el.querySelector('.dares, .shelf'))
      this.el.querySelector('[data-a="close"], [data-back]')?.click();
  }
  /** for a controller: move(1, 0) is right. See ui/nav.js */
  nav(dx, dy) {
    return move(this.el, dx, dy);
  }
  page(step) {
    return page(this.el, step);
  }
  /** small talk: only every other line is said, and never over somebody */
  chat(who, text, s = 2.6) {
    this.talks = (this.talks || 0) + 1;
    if (this.talks % 2 && this.sayT <= 0) this.say(who, text, s);
  }
  /** people wait for each other to finish, within reason */
  say(who, text, s = 3.6) {
    // nobody talks over a word on the screen, or while a ball is in the air
    if (this.air || this.stampT > 0 || (this.sayT > 0.3 && this.sayA < 1.8 && this.lastSaid !== text)) {
      this.q = [...(this.q || []), [who, text, s, this.now]].slice(-2);
      return;
    }
    this.lastSaid = text;
    this.sayA = 0;
    $('#say').innerHTML =
      `<b class="slab ${['ju', 'te'][this.crew?.().indexOf(who)] || 'me'}">${esc(who)}</b> ${this.ink(esc(text).replace(/\b(Press|press) ([A-Z])\b/g, '$1 <kbd>$2</kbd>'))}`;
    $('#say').className = 'slab on';
    this.sayT = s;
  }
  /**
   * A word at the top of the picture, one at a time and not for long. kind: 'good' says it, 'yes' is a success, 'bad' a miss.
   * Only 'win' and 'lose' are big letters. While a ball is in the air it waits
   */
  stamp(t, sub = '', kind = 'good', s = 2) {
    const e = $('#stamp'),
      loud = kind === 'win' || kind === 'lose';
    if (this.loud && this.stampT > 0.4 && !loud) return;
    this.loud = loud;
    if (this.sayT > 0) this.sayT = 0.001; // whoever was talking stops
    e.innerHTML = `${loud ? shout(t, kind === 'win' ? 'big' : 'bad') : `<b>${esc(t)}</b>`}${
      sub ? `<span>${this.ink(esc(sub).replace(/\b(Press|press) ([A-Z])\b/g, '$1 <kbd>$2</kbd>'))}</span>` : ''
    }`;
    e.className = `on ${loud ? 'loud' : { yes: 'yes', big: 'yes', bad: 'bad' }[kind] || ''}`;
    this.stampT = loud ? s : Math.min(s, sub ? 2.4 : 1.6);
  }
  /** a ball is in the air: only the ball card, the score and one hint stay */
  hush(on) {
    if (this.air === on) return;
    this.air = on;
    $('#hud').classList.toggle('air', on);
    if (on && !this.loud) (this.stampT = 0), ($('#stamp').className = '');
  }
  /** the point 40 px from the edge of the window in this direction, for an arrow */
  edge(a) {
    const [c, s] = [Math.cos(a), Math.sin(a)],
      d = Math.min((this.W / 2 - 40) / Math.abs(c || 1e-6), (this.H / 2 - 40) / Math.abs(s || 1e-6));
    return { x: 0.5 + (c * d) / this.W, y: 0.5 + (s * d) / this.H, a };
  }
  get el() {
    return $('#sheet');
  }
  /** whatever was touched last decides the pictures, at once. A finger also sends made-up mouse events, so those do not count */
  watchHands() {
    addEventListener('pointerdown', (e) => this.hold(e.pointerType === 'touch' ? 'touch' : 'keys'), true);
    addEventListener('keydown', (e) => e.isTrusted && this.hold('keys'), true);
    if (matchMedia('(pointer:coarse)').matches) this.hold('touch');
  }
  /** show controller buttons in the hints, or keys, whichever was touched last */
  usePad(on) {
    if (on || this.device !== 'touch') this.hold(on ? 'pad' : 'keys');
  }
  /** what is in the player's hands: 'keys', 'pad' or 'touch' */
  hold(d) {
    if (this.device === d) return;
    this.device = d;
    this.pad = d === 'pad';
    document.body.classList.toggle('pad', this.pad);
    document.body.classList.toggle('touch', d === 'touch');
    if (this.ch0) this.chase(this.ch0);
    this.hh = this.th = null;
  }
  ink(h, call) {
    return h ? draw(this.pad ? inked(h, call) : call ? h : keyed(h), this.device) : h;
  }
  /** h: <div>s, the most useful first. The ones after the second fold away while you are busy */
  hint(h, busy) {
    if (this.busy !== !!busy) $('#hud').classList.toggle('busy', (this.busy = !!busy));
    if (this.hh === h) return;
    this.hh = h;
    this.hintT = 0;
    this.quiet(false);
    let i = 0;
    $('#hint').innerHTML = h.replace(/<div>(<kbd>[^<]*<\/kbd>)?(.*?)<\/div>/g, (m, k = '', t) => {
      const c = i++ ? (i > 2 ? 'more' : '') : 'main';
      return `<div class="${c}"><span>${this.ink(t)}</span>${k && this.ink(k + (/^Hold/.test(t) ? 'Hold' : '')).replace(/Hold$/, '')}</div>`;
    });
  }
  /** stand still for a while and the list folds away too. Any change brings it back */
  quiet(on) {
    if (this.qt !== on) $('#hud').classList.toggle('still', (this.qt = on));
  }
  /** on a touch screen a prompt is also its button */
  tapHints() {
    const code = (e) => {
        const d = e.target.closest?.('#hint > div'),
          k = d && this.hh?.split('<div>')[[...d.parentNode.children].indexOf(d) + 1]?.match(/<kbd>([^<]+)</)?.[1];
        return k && ({ Space: 'Act', Shift: 'ShiftLeft', Tab: 'Tab', Enter: 'Enter', '⌫': 'Backspace' }[k] || (/^[A-Z]$/.test(k) ? 'Key' + k : k)); // prettier-ignore
      },
      g = () => window.game;
    let on = null;
    $('#hint').addEventListener('pointerdown', (e) => {
      if ((on = code(e))) g()?.press({ code: on });
    });
    for (const n of ['pointerup', 'pointercancel'])
      addEventListener(n, () => {
        if (on) g()?.unpress({ code: on });
        on = null;
      });
  }
  /** a question to everybody, with its two buttons: gates.js. Empty: none */
  ask(h) {
    if (this.qs === h + this.device) return;
    this.qs = h + this.device;
    let e = $('#ask');
    if (!e) {
      if (!h) return;
      $('#hud').append((e = Object.assign(document.createElement('div'), { id: 'ask' })));
      e.setAttribute('role', 'status');
      // its choices are buttons too, on a touch screen as with a mouse
      e.addEventListener('pointerdown', (ev) => {
        const code = ev.target.closest?.('[data-k]')?.dataset.k;
        if (!code) return;
        ev.preventDefault();
        globalThis.game?.press({ code });
      });
    }
    if (h) e.innerHTML = this.ink(h);
    e.className = h ? 'slab on' : 'slab';
  }
  chase(h) {
    if (this.ch === h + this.device) return;
    this.ch = h + this.device;
    this.ch0 = h;
    if (h) $('#chase').innerHTML = this.ink(h);
    $('#chase').className = h ? 'slab on' : 'slab';
  }
  bar(k) {
    this.power(k, 0);
  }
  run(r, streak) {
    const k = r ? `${r.score}|${r.lives}|${streak}` : streak > 1 ? 's' + streak : '';
    if (k === this.rk) return;
    const lives = r ? Math.max(0, r.lives) : 0;
    this.rk = k;
    const e = $('#runbox');
    e.innerHTML =
      (r
        ? `<b>${r.score}</b><span role="img" aria-label="${lives} of 3 misses left">${[2, 1, 0].map((i) => capsule('hot', { open: i >= lives, cls: i >= lives ? 'gone' : '' })).join('')}</span>`
        : '') + (streak > 1 ? `<em class="slab flip">${streak} in a row</em>` : '');
  }
  /** reticle and power ring in one. Green is where this exact aim works. */
  meter(o) {
    const c = $('#meter');
    if (!o) {
      if (this.mo) {
        c.style.opacity = 0;
        this.mo = 0;
      }
      return;
    }
    if (!this.mo) {
      c.style.opacity = 1;
      this.mo = 1;
    }
    const x = c.getContext('2d'),
      R = 78,
      A0 = Math.PI * 0.75,
      S = Math.PI * 1.5,
      at = (p) => A0 + S * p;
    x.clearRect(0, 0, 360, 360);
    x.save();
    x.translate(180, 180);
    x.lineCap = 'butt';
    const good = o.line,
      G = '#4dffa6';
    x.fillStyle = good ? G : '#fff';
    x.strokeStyle = '#000a';
    x.lineWidth = 4;
    x.beginPath();
    x.arc(0, 0, 6, 0, 7);
    x.stroke();
    x.fill();
    if (good && !o.on) {
      x.strokeStyle = '#0008';
      x.lineWidth = 8;
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i < 4; i++) {
          x.beginPath();
          x.arc(0, 0, 25, (i * Math.PI) / 2 + 0.45, (i * Math.PI) / 2 + 1.12);
          x.stroke();
        }
        x.strokeStyle = G;
        x.lineWidth = 4.5;
      }
    }
    if (o.on) {
      x.strokeStyle = '#000a';
      x.lineWidth = 24;
      x.beginPath();
      x.arc(0, 0, R, A0 - 0.05, A0 + S + 0.05);
      x.stroke();
      x.strokeStyle = '#fff4';
      x.lineWidth = 15;
      x.beginPath();
      x.arc(0, 0, R, A0, A0 + S);
      x.stroke();
      const z = o.z,
        n = z ? z.length : 0;
      let inG = false;
      for (let i = 0; i < n; i++)
        if (z[i]) {
          let b = i;
          while (z[b + 1]) b++;
          const a0 = i / n,
            b0 = (b + 1) / n;
          x.lineWidth = 15;
          for (let q = i; q <= b; q++) {
            x.strokeStyle = z[q] === 2 ? '#ffc23d' : G;
            x.beginPath();
            x.arc(0, 0, R, at(q / n), at((q + 1) / n) + (q < b ? 0.012 : 0));
            x.stroke();
          }
          const m = (a0 + b0) / 2,
            w = Math.max(0.022, (b0 - a0) * 0.2);
          x.strokeStyle = '#fff';
          x.lineWidth = 15;
          x.beginPath();
          x.arc(0, 0, R, at(m - w * 0.5), at(m + w * 0.5));
          x.stroke();
          if (o.p >= a0 && o.p <= b0) inG = true;
          i = b;
        }
      const a = at(o.p),
        cs = Math.cos(a),
        sn = Math.sin(a);
      x.lineCap = 'round';
      x.strokeStyle = '#16151b';
      x.lineWidth = 15;
      x.beginPath();
      x.moveTo(cs * (R - 19), sn * (R - 19));
      x.lineTo(cs * (R + 21), sn * (R + 21));
      x.stroke();
      x.strokeStyle = inG ? '#fff' : '#ff5a1f';
      x.lineWidth = 8;
      x.beginPath();
      x.moveTo(cs * (R - 19), sn * (R - 19));
      x.lineTo(cs * (R + 21), sn * (R + 21));
      x.stroke();
      if (inG) {
        x.strokeStyle = G;
        x.lineWidth = 5;
        x.beginPath();
        x.arc(0, 0, R + 30, 0, 7);
        x.stroke();
      }
      if (!good) {
        x.font = '25px Risky,sans-serif';
        x.textAlign = 'center';
        x.lineWidth = 7;
        x.strokeStyle = '#000b';
        x.strokeText('No line here', 0, R + 58);
        x.fillStyle = '#fff';
        x.fillText('No line here', 0, R + 58);
      }
    }
    x.restore();
  }
  /** how likely this throw is to lose the ball, in a word */
  danger(word, step = 0) {
    if (this.dg === word) return;
    this.dg = word;
    const e = $('#danger');
    e.className = word ? `on slab risk r${step}` : '';
    if (word) e.textContent = word;
  }
  power(k) {
    if (this.pk === k) return;
    this.pk = k;
    const p = $('#power');
    p.className = k > 0 ? 'on' : '';
    if (k > 0) p.firstChild.style.transform = `scaleX(${k})`;
  }
  /** something changed: the card in the corner says more for a moment */
  news(t = '') {
    this.newsT = 2.5;
    this.nt = t;
    $('#ball').classList.add('news');
  }
  /** the card in the corner: your ball and your coins. extra: '7 coins', or anything short to say instead */
  ball(d, extra = '') {
    const e = $('#ball'),
      k = d ? d.name + d.bond.toFixed(1) + extra + (d.thumb ? 1 : 0) + (this.nt || '') : 'x' + extra;
    if (k === this.bk) return;
    this.bk = k;
    // the meter hangs on to the end of the card, whatever the card says
    queueMicrotask(() => {
      if (this.sg) e.append(this.sg);
      if (this.lt) e.append(this.lt);
    });
    const n = /^(\d+) coins?$/.exec(extra)?.[1],
      up = n !== undefined && this.coinsShown !== undefined && +n > this.coinsShown,
      closer = d && this.bondShown?.[0] === d && d.bond > this.bondShown[1] + 0.4,
      money = n !== undefined ? `<span class="money" role="img" aria-label="${extra}">${coin()}${n}</span>` : '';
    if (n !== undefined) this.coinsShown = +n;
    /* it grows a little all the time you are together: only a jump is news */
    this.bondShown = d && [d, d.bond];
    if (up || closer) this.news(this.nt);
    if (!d) {
      e.innerHTML = `<div class="pot">${HALF}</div><div class="what"><b>No ball</b>${money || `<small class="on">${extra}</small>`}</div>`;
      return;
    }
    const l = level(d.bond),
      a = LEVELS[l][0],
      b = LEVELS[l + 1]?.[0] ?? a,
      full = b > a ? ((d.bond - a) / (b - a)) * 100 : 100,
      dare = d.bond > 0 ? sides(d).risk / d.bond : 0.5;
    e.innerHTML = `<div class="pot">${d.thumb ? `<img src="${d.thumb}" alt="">` : ''}${HALF}</div><div class="what"><b>${esc(d.name)}</b><small${money ? '' : ' class="on"'}>${money ? esc(this.nt || relation(d)) : extra}</small>${money}<span class="bar two" title="Risk and familiarity"><i style="width:${full * dare}%"></i><i class="known" style="width:${full * (1 - dare)}%"></i></span></div>`;
  }
  /**
   * For this turn you have something of whoever set the shot: a move, a ball's trick, an arm. Its name goes up in their colour, and the
   * same name stays by your ball until lend(null). Call it as often as you like
   */
  lend(name, colour) {
    const k = name ? `${name} ${colour}` : '';
    if ((this.lk || '') === k) return;
    this.lk = k;
    this.lt?.remove();
    this.lt = null;
    if (!name) return;
    this.lt = document.createElement('b');
    this.lt.className = 'lent';
    this.lt.textContent = name;
    this.lt.style.setProperty('--c', colour);
    $('#ball').append(this.lt);
    this.stamp(name, 'Yours this turn', 'good', 2);
  }
  /**
   * The signature meter, on the end of the ball card. v: 0 to 1, or null to take it away. armed: the next throw is the one.
   * A capsule that fills with your colour. Its halves stand apart until it is full, then they snap together
   */
  signature(v, name = '', colour = '#f2552c', armed = false) {
    const k = v === null ? '' : `${Math.round(v * 40)} ${name} ${colour} ${armed} ${this.device}`;
    if (this.sk === k) return;
    this.sk = k;
    if (v === null) return this.sg?.remove(), (this.sg = null);
    if (!this.sg) {
      this.sg = document.createElement('div');
      this.sg.innerHTML = `<span class="cp"><i class="up"></i><i class="lo"></i></span>`;
      $('#ball').append(this.sg);
    }
    const s = this.sg,
      full = v >= 1;
    s.className = `sig${full ? ' full' : ''}${armed ? ' armed' : ''}`;
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', `${name} ${full ? 'ready' : Math.round(v * 100) + '%'}`);
    s.style.setProperty('--c', colour);
    s.style.setProperty('--d', deep(colour));
    s.style.setProperty('--v', v);
  }
  score(m) {
    const e = $('#score');
    if (!m) {
      e.innerHTML = e.className = '';
      this.had = null;
      return;
    }
    const had = this.had || [];
    e.className = m.players.length > 4 ? 'many' : '';
    e.innerHTML = m.players
      .map(
        (p, n) =>
          `<div class="${m.cur === p ? 'now' : ''} ${p.letters >= (m.word || 'RISKY').length ? 'out' : ''}"><b>${esc(p.name)}</b><span>${[...(m.word || 'RISKY')].map((c, i) => `<i class="${i < p.letters ? 'x' : ''}${i < p.letters && i >= (had[n] ?? p.letters) ? ' new' : ''}"><em>${c}</em></i>`).join('')}</span></div>`,
      )
      .join('');
    if (m.clock) e.innerHTML += `<div class="clock"><b>Last call</b><span>${m.clock}</span></div>`;
    this.had = m.players.map((p) => p.letters);
  }
  /** Top Shot (net/online.js): the round and clock, the shot in words, and everybody's points. null: gone */
  topshot(m) {
    const e = $('#score'),
      k = m ? JSON.stringify(m) : '';
    if (k === this.tsk && (!m || e.firstChild)) return;
    this.tsk = k;
    this.had = null;
    if (!m) return void (e.innerHTML = e.className = '');
    if (!this.tsOn) {
      this.tsOn = true;
      // the one button on the board: the host's way to another game
      e.addEventListener('pointerdown', (ev) => ev.target.closest?.('button') && window.game?.press({ code: 'Enter' }));
    }
    e.className = `topshot ${m.phase}${m.list.length > 4 ? ' many' : ''}`;
    e.innerHTML = `<p class="ts-head"><span>${esc(m.title)}</span><span>${esc(m.what)}</span>${m.clock ? `<strong class="${m.late ? 'late' : ''}">${m.clock}</strong>` : ''}</p><p class="ts-line">${esc(m.line)}</p><ul>${m.list
      .map(
        (p) =>
          `<li class="${p.me ? 'now' : ''}${p.away ? ' away' : ''}"><b>${esc(p.name)}</b><strong>${p.pts}</strong>${p.done ? '<i aria-label="done">✓</i>' : ''}</li>`,
      )
      .join('')}</ul>${m.again ? '<button type="button">Again</button>' : ''}`;
  }
  /** dare runs of several people at once, the best first: [{ name, score, lives, best, on, me }]. on: they are at it now */
  board(l) {
    const e = $('#score');
    this.had = null;
    e.className = l.length > 4 ? 'many' : '';
    e.innerHTML = l
      .map((r) => {
        const lives = r.on ? Math.max(0, r.lives) : 0;
        return `<div class="${r.me ? 'now' : ''}"><b>${esc(r.name)}</b><strong>${r.on ? r.score : r.best}</strong>${r.on ? `<small role="img" aria-label="${lives} of 3 misses left">${'●'.repeat(lives)}${'○'.repeat(3 - lives)}</small>` : '<small>best</small>'}</div>`;
      })
      .join('');
  }
  call(c, surf, o = {}) {
    const e = $('#call');
    if (!c) {
      if (this.ck) {
        this.ck = '';
        e.className = 'slab';
      }
      return;
    }
    const k = JSON.stringify([c.hits, c.into, c.back, c.spin, c.air, c.jump, c.sac, c.free, c.exact, o, this.device]);
    if (k === this.ck) return;
    this.ck = k;
    const empty = !c.hits.length && !c.into && !c.back && !c.spin && !c.air && !c.jump && !c.sac,
      r = risk(c, surf);
    e.className = 'slab on' + (o.edit ? ' edit' : '') + (o.done ? ' ok' : '');
    const s = empty
        ? o.edit
          ? this.device === 'touch'
            ? 'Tap what you want to hit'
            : 'Point at a target'
          : ''
        : brief(sentence(c, surf)),
      // data-c: on a touch screen each of these is also its button (touch.js)
      key = (n, on, t) =>
        `<span class="${on ? 'yes' : ''}" data-c="Digit${n}"><kbd>${n}</kbd>${on ? '✓ ' : ''}${t}</span>`;
    const html = `<p>${o.who ? `<em>${esc(o.who)}</em> ` : ''}${esc(s.charAt(0).toUpperCase() + s.slice(1))}${empty ? '' : ` <span class="risk">${riskWord(r)}</span>`}</p>${o.edit ? `<div class="keys"><span class="add" data-c="Act"><kbd>Space</kbd>Add</span>${key(1, c.back, 'Behind the back')}${key(2, c.spin, 'Spin')}${key(3, c.air, 'Air catch')}${key(4, c.jump, 'Jump catch')}${key(5, c.sac, 'No catch')}${o.match ? key(6, c.free, 'Just me') : ''}${o.exact ? key(7, c.exact, 'Exactly') : ''}<span data-c="KeyX"><kbd>X</kbd>Exact part</span><span class="twist" data-c="Twist">Twists</span><span class="undo" data-c="Backspace"><kbd>⌫</kbd>Undo</span><span class="go" data-c="KeyC"><kbd>C</kbd>Done</span></div>` : ''}`;
    e.innerHTML = this.ink(html, true);
  }
  labels(l) {
    const e = $('#labels');
    this.lab ||= [];
    while (this.lab.length < l.length) {
      const d = document.createElement('div');
      e.append(d);
      this.lab.push({ d, t: '', c: '', on: true });
    }
    for (let i = 0; i < this.lab.length; i++) {
      const s = this.lab[i],
        q = l[i];
      if (s.on !== !!q) s.d.hidden = !(s.on = !!q);
      if (!q) continue;
      if (s.t !== q.t) s.d.textContent = s.t = q.t;
      if (s.c !== (q.c || '')) s.d.className = s.c = q.c || '';
      s.d.style.transform = `translate(${q.x * this.W}px,${q.y * this.H}px) translate(-50%,-50%)`;
    }
  }
  arrow(p) {
    const a = $('#arrow');
    if (this.ar !== !!p) a.className = (this.ar = !!p) ? 'on' : '';
    if (!p) return;
    a.style.transform = `translate(${p.x * this.W}px,${p.y * this.H}px) translate(-50%,-50%) rotate(${p.a}rad)`;
  }
  tape(on, tc = '') {
    if (this.tp !== on) {
      this.tp = on;
      $('#tape').hidden = !on;
      $('#hud').classList.toggle('dim', on);
      $('#skip').innerHTML = this.device === 'keys' ? 'Click to skip' : this.ink('<kbd>Space</kbd>Skip');
    }
    if (this.tt !== tc) $('#tc').textContent = this.tt = tc;
  }
  sheet(html) {
    const e = $('#sheet');
    e.hidden = !html;
    document.body.classList.toggle('sheeted', !!html);
    e.className = '';
    if (html) {
      e.innerHTML = this.ink(html);
      const f = e.querySelector('[autofocus]') || e.querySelector('button');
      f?.focus({ preventScroll: true });
      f?.select?.();
      e.scrollTop = 0;
    }
    return e;
  }
  get open() {
    return !$('#sheet').hidden;
  }
  task(h, call) {
    const k = h && h + !!call;
    if (this.th === k) return;
    this.th = k;
    if (h) $('#task').innerHTML = this.ink(h, call); // when it goes, the words stay on the slab while it leaves
    $('#task').className = h ? 'slab on' : 'slab';
  }
  tick(dt) {
    if ((this.hintT = (this.hintT || 0) + dt) > 9) this.quiet(true);
    this.sayA = (this.sayA || 0) + dt;
    if (this.sayT > 0 && (this.sayT -= dt) <= 0) $('#say').className = 'slab';
    this.now += dt;
    if (this.q?.length && !this.air && this.stampT <= 0 && (this.sayT <= 0 || this.sayA > 2.6)) {
      const n = this.q.shift();
      this.sayT = 0;
      if (this.now - n[3] < 6) this.say(...n.slice(0, 3)); // later nobody knows what it was about
    }
    if (this.newsT > 0 && (this.newsT -= dt) <= 0) {
      this.nt = '';
      $('#ball').classList.remove('news');
    }
    if (this.air) return;
    if (this.stampT > 0 && (this.stampT -= dt) <= 0) $('#stamp').className = '';
  }
}
