// Interface: stickers and tape. All plain DOM over the canvas.
import { sentence, risk, riskWord, FLAIR } from './shots.js';
import { inked } from './pads.js';
import { relation, sides } from './bond.js';
const $ = (s) => document.querySelector(s);
export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const LEVELS = [
  [0, 'Just met'],
  [10, 'Getting to know each other'],
  [30, 'Travel buddies'],
  [70, 'Best friends'],
  [140, 'Family'],
];
export const level = (b) => LEVELS.reduce((a, l, i) => (b >= l[0] ? i : a), 0);
export class UI {
  constructor() {
    $('#ui').innerHTML =
      `<div id="hud" hidden><b id="arrow">➤</b><div id="labels"></div><div id="score"></div><div id="call"></div><canvas id="meter" width="360" height="360"></canvas><div id="power"><i></i></div><div id="danger"></div><div id="grip"><i></i></div><div id="runbox"></div><div id="pops"></div><div id="say" aria-live="polite"></div><div id="stamp" aria-live="assertive"></div><div id="spec" hidden></div><div id="ball"></div><div id="hint"></div><div id="chase"></div><div id="task"></div></div><div id="tape" hidden><span id="rec">PLAY ▶</span><span id="tc"></span><span id="skip">Click to skip</span></div><div id="sheet" hidden></div><div id="load"><h1>Risky<br>Business</h1><div class="bar"><i></i></div><p id="lt">Flying to Valparaíso</p></div>`;
    this.sayT = 0;
    this.stampT = 0;
  }
  hud(on) {
    $('#hud').hidden = !on;
  }
  progress(k, t) {
    $('#load .bar i').style.width = k * 100 + '%';
    if (t) $('#lt').textContent = t;
    $('#load').classList.toggle('gone', k >= 1);
    this.gate?.progress(k, t);
  }
  /** people wait for each other to finish, within reason */
  say(who, text, s = 3.6) {
    if (this.sayT > 0.3 && this.sayA < 1.8 && this.lastSaid !== text) {
      this.q = [...(this.q || []), [who, text, s]].slice(-2);
      return;
    }
    this.lastSaid = text;
    this.sayA = 0;
    $('#say').innerHTML =
      `<b class="${who === 'Juno' ? 'ju' : who === 'Teo' ? 'te' : 'me'}">${esc(who)}</b> ${esc(text)}`;
    $('#say').className = 'on';
    this.sayT = s;
  }
  stamp(t, sub = '', kind = 'good', s = 2) {
    const e = $('#stamp');
    e.innerHTML = `<b>${esc(t)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`;
    e.className = '';
    void e.offsetWidth;
    e.className = 'on ' + kind;
    this.stampT = s;
  }
  /** gate: the airport, while you are in it (transit/airport.js) */
  get el() {
    return this.gate?.el || $('#sheet');
  }
  /** show controller buttons in the hints, or keys, whichever was touched last */
  usePad(on) {
    if (this.pad === on) return;
    this.pad = on;
    document.body.classList.toggle('pad', on);
    if (this.ch0) this.chase(this.ch0);
  }
  ink(h, call) {
    return this.pad && h ? inked(h, call) : h;
  }
  hint(h) {
    h = this.ink(h);
    if (this.hh !== h) $('#hint').innerHTML = this.hh = h;
  }
  chase(h) {
    this.ch0 = h;
    h = this.ink(h);
    if (this.ch !== h) {
      $('#chase').innerHTML = this.ch = h;
      $('#chase').className = h ? 'on' : '';
    }
  }
  bar(k) {
    this.power(k, 0);
  }
  grip(k) {
    const e = $('#grip');
    if (!e) return;
    if (k < 0) {
      if (this.grOn) {
        e.className = '';
        this.grOn = false;
      }
      return;
    }
    this.grOn = true;
    e.className = k < 0.28 ? 'on low' : 'on';
    e.firstChild.style.width = Math.max(0, Math.min(1, k)) * 100 + '%';
  }
  bump() {
    const e = $('#call');
    e.style.animation = 'none';
    void e.offsetWidth;
    e.style.animation = 'st2 .26s cubic-bezier(.2,1.7,.4,1)';
  }
  run(r, streak) {
    const k = r ? `${r.score}|${r.lives}|${streak}` : streak > 1 ? 's' + streak : '';
    if (k === this.rk) return;
    const grew = this.rk !== undefined && k;
    this.rk = k;
    const e = $('#runbox');
    e.innerHTML = r
      ? `<b>${r.score}</b><span>${'●'.repeat(Math.max(0, r.lives))}<i>${'●'.repeat(3 - Math.max(0, r.lives))}</i></span>${streak > 1 ? `<em>${streak} in a row</em>` : ''}`
      : streak > 1
        ? `<em>${streak} in a row</em>`
        : '';
    if (grew) {
      e.style.animation = 'none';
      void e.offsetWidth;
      e.style.animation = 'st3 .25s ease-out';
    }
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
        x.font = '700 25px "Zen Kaku Gothic New",sans-serif';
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
    const e = $('#danger');
    if (this.dg === word) return;
    this.dg = word;
    e.className = word ? `on risk r${step}` : '';
    if (word) e.textContent = word;
  }
  power(k, spin) {
    const p = $('#power');
    p.className = k > 0 ? 'on' : '';
    p.firstChild.style.width = k * 100 + '%';
    p.dataset.spin = spin ? (spin > 0 ? 'topspin' : 'backspin') : '';
  }
  ball(d, extra = '') {
    const e = $('#ball'),
      k = d ? d.name + d.bond.toFixed(1) + extra : 'x' + extra;
    if (k === this.bk) return;
    this.bk = k;
    if (!d) {
      e.innerHTML = `<div><b>No ball</b><small>${extra}</small></div>`;
      return;
    }
    const l = level(d.bond),
      a = LEVELS[l][0],
      b = LEVELS[l + 1]?.[0] ?? a,
      full = b > a ? ((d.bond - a) / (b - a)) * 100 : 100,
      dare = d.bond > 0 ? sides(d).risk / d.bond : 0.5;
    e.innerHTML = `${d.thumb ? `<img src="${d.thumb}" alt="">` : ''}<div><b>${esc(d.name)}</b><small>${relation(d)}</small><span class="bar two"><i style="width:${full * dare}%"></i><i class="known" style="width:${full * (1 - dare)}%"></i></span><small>${extra}</small></div>`;
  }
  score(m) {
    const e = $('#score');
    if (!m) {
      e.innerHTML = '';
      return;
    }
    e.className = m.players.length > 4 ? 'many' : '';
    e.innerHTML = m.players
      .map(
        (p, i) =>
          `<div class="${m.cur === p ? 'now' : ''} ${p.letters >= (m.word || 'RISKY').length ? 'out' : ''}"><b>${esc(p.name)}</b><span>${[...(m.word || 'RISKY')].map((c, i) => `<i class="${i < p.letters ? 'x' : ''}">${c}</i>`).join('')}</span></div>`,
      )
      .join('');
    if (m.clock) e.innerHTML += `<div class="clock"><b>Last call</b><span>${m.clock}</span></div>`;
  }
  call(c, surf, o = {}) {
    const e = $('#call');
    if (!c) {
      if (e.className) {
        e.className = '';
      }
      return;
    }
    const empty = !c.hits.length && !c.into && !c.back && !c.spin && !c.air && !c.jump && !c.sac,
      r = risk(c, surf);
    e.className = 'on' + (o.edit ? ' edit' : '') + (o.done ? ' ok' : '');
    const s = empty ? (o.edit ? 'Point at something and tap Space' : '') : sentence(c, surf);
    const html = `<p>${o.who ? `<em>${esc(o.who)}</em> ` : ''}${esc(s.charAt(0).toUpperCase() + s.slice(1))}</p>${empty ? '' : `<span class="risk r${Math.min(4, r < 3 ? 0 : r < 5 ? 1 : r < 8 ? 2 : r < 12 ? 3 : 4)}">${riskWord(r)}</span>`}${o.edit ? `<div class="keys"><span><kbd>1</kbd>${c.back ? '✓ ' : ''}Behind the back</span><span><kbd>2</kbd>${c.spin ? '✓ ' : ''}Spin</span><span><kbd>3</kbd>${c.air ? '✓ ' : ''}Catch in the air</span><span><kbd>4</kbd>${c.jump ? '✓ ' : ''}Jump to catch</span><span><kbd>5</kbd>${c.sac ? '✓ ' : ''}No catch (let it go)</span>${o.match ? `<span><kbd>6</kbd>${c.free ? '✓ ' : ''}Nobody else has to try this</span>` : ''}<span><kbd>X</kbd>Part or whole</span><span><kbd>⌫</kbd>Undo</span><span class="go"><kbd>C</kbd>That's the shot</span></div>` : ''}`;
    e.innerHTML = this.ink(html, true);
  }
  labels(l) {
    const e = $('#labels');
    while (e.children.length < l.length) e.append(document.createElement('div'));
    [...e.children].forEach((d, i) => {
      const q = l[i];
      d.hidden = !q;
      if (q) {
        if (d.textContent !== q.t) d.textContent = q.t;
        d.className = q.c || '';
        d.style.transform = `translate(${q.x * innerWidth}px,${q.y * innerHeight}px) translate(-50%,-50%)`;
      }
    });
  }
  arrow(p) {
    const a = $('#arrow');
    if (!p) {
      a.className = '';
      return;
    }
    a.className = 'on';
    a.style.transform = `translate(${p.x * innerWidth}px,${p.y * innerHeight}px) translate(-50%,-50%) rotate(${p.a}rad)`;
  }
  tape(on, tc = '') {
    $('#tape').hidden = !on;
    $('#tc').textContent = tc;
    if (on) $('#hud').classList.add('dim');
    else $('#hud').classList.remove('dim');
  }
  sheet(html) {
    const e = $('#sheet');
    e.hidden = !html;
    e.className = '';
    if (html) {
      e.innerHTML = html;
      const f = e.querySelector('[autofocus]') || e.querySelector('button');
      f?.focus({ preventScroll: true });
      f?.select?.();
      e.scrollTop = 0;
    }
    return e;
  }
  get open() {
    return !!this.gate || !$('#sheet').hidden;
  }
  spec(info, onReact) {
    const e = $('#spec');
    if (!e) return;
    if (!info) {
      e.hidden = true;
      e.innerHTML = '';
      return;
    }
    e.hidden = false;
    e.innerHTML = `<div class="sp-who"><b>Watching ${esc(info.who)}</b><span>${esc(info.phase)}</span></div><div class="sp-rx">${info.reacts
      .map(
        ([em, lbl], i) =>
          `<button type="button" data-rx="${em}" title="${esc(lbl)} (${i + 1})">${em}<kbd>${i + 1}</kbd></button>`,
      )
      .join('')}</div>`;
    e.querySelectorAll('[data-rx]').forEach((b) => (b.onclick = () => onReact?.(b.dataset.rx)));
  }
  task(h, call) {
    h = this.ink(h, call);
    if (this.th !== h) {
      $('#task').innerHTML = this.th = h;
      $('#task').className = h ? 'on' : '';
    }
  }
  tick(dt) {
    this.sayA = (this.sayA || 0) + dt;
    if (this.sayT > 0 && (this.sayT -= dt) <= 0) $('#say').className = '';
    if (this.q?.length && (this.sayT <= 0 || this.sayA > 2.6)) {
      const n = this.q.shift();
      this.sayT = 0;
      this.say(...n);
    }
    if (this.stampT > 0 && (this.stampT -= dt) <= 0) $('#stamp').className = '';
  }
}
