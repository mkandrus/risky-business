// Big letters that slam in, the prompt, and the coin counter. Everything moves on the pull's own clock, so a paused or slow game
// keeps picture and music together.
//
//   const l = new Letters()
//   l.slam('Lucky Cat', rarity, { gap, high })   one letter every `gap` seconds. l.onLetter(i) for the thump
//   l.word(rarity, k)    the rarity, on a swipe of paint     l.ask(html) l.cents(n, k) l.frame(dt) l.clear()
const css = new URL('./pull.css', import.meta.url).href;
export const STAR =
  '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 .8l2.7 6 6.5.7-4.9 4.4 1.4 6.4L10 15l-5.7 3.3 1.4-6.4L.8 7.5l6.5-.7z"/></svg>';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** lines of about the same length, never more than three */
export function wrap(name) {
  const w = name.split(' '),
    n = name.length > 21 && w.length > 3 ? 3 : name.length > 11 && w.length > 1 ? 2 : 1;
  if (n === 1) return [name];
  let best = null;
  const cut = (i, out) => {
    if (out.length === n - 1) {
      const l = [...out, w.slice(i).join(' ')],
        m = Math.max(...l.map((q) => q.length));
      if (l.every((q) => q) && (!best || m < best.m)) best = { m, l };
      return;
    }
    for (let j = i + 1; j < w.length; j++) cut(j, [...out, w.slice(i, j).join(' ')]);
  };
  cut(0, []);
  return best.l;
}
export class Letters {
  constructor() {
    if (!document.querySelector('link[data-pull]')) {
      const k = document.createElement('link');
      k.rel = 'stylesheet';
      k.href = css;
      k.dataset.pull = 1;
      document.head.append(k);
    }
    document.querySelector('#pull')?.remove();
    const e = (this.e = document.createElement('div'));
    e.id = 'pull';
    e.innerHTML =
      '<div class="cents" aria-live="polite"></div><div class="name" aria-live="assertive"></div><div class="word" hidden></div><div class="ask" role="status"></div>';
    const ui = document.querySelector('#ui') || document.body;
    ui.insertBefore(e, ui.querySelector('#tape') || null);
    this.n = e.querySelector('.name');
    this.w = e.querySelector('.word');
    this.a = e.querySelector('.ask');
    this.c = e.querySelector('.cents');
    this.l = [];
    this.wt = -1;
  }
  colors(r) {
    this.e.style.setProperty('--c', r.color);
    this.e.style.setProperty('--d', r.deep);
  }
  slam(name, r, o = {}) {
    this.colors(r);
    const lines = wrap(name),
      m = Math.max(...lines.map((q) => q.length)),
      size =
        Math.min(
          innerWidth / (m * 0.78 + 1.2),
          innerHeight * (lines.length > 2 ? 0.088 : lines.length > 1 ? 0.125 : 0.175),
        ) * (o.size ?? 1);
    this.n.className = 'name' + (o.high ? ' high' : '');
    this.n.style.fontSize = size + 'px';
    this.n.style.opacity = 1;
    this.n.setAttribute('aria-label', name);
    this.n.innerHTML = lines
      .map((q) => `<div>${[...q].map((c) => (c === ' ' ? '<i>&nbsp;</i>' : `<i>${esc(c)}</i>`)).join('')}</div>`)
      .join('');
    this.t = 0;
    this.gap = o.gap ?? 0.06;
    this.out = 0;
    this.said = 0;
    this.big = o.from ?? 2.4;
    this.l = [...this.n.querySelectorAll('i')].filter((q) => q.textContent.trim() || (q.remove, false));
    this.l.forEach((q, i) => {
      q.r = (((i * 37) % 11) - 5) * 1.15;
      q.dy = (((i * 53) % 7) - 3) * 0.012;
      q.style.opacity = 0;
    });
  }
  word(r, step) {
    this.colors(r);
    this.w.innerHTML = (step ? STAR.repeat(step) : '') + `<span>${esc(r.name)}</span>`;
    this.w.hidden = false;
    this.wt = 0;
    this.wo = 0;
  }
  ask(h, small = '') {
    const k = h + small;
    if (k === this.ak) return;
    this.ak = k;
    if (h) this.a.innerHTML = h + (small ? `<small>${small}</small>` : '');
    this.a.classList.toggle('on', !!h);
  }
  cents(n, k = 1, sub = '') {
    this.c.style.opacity = n ? 1 : 0;
    if (!n) return;
    const t = `${n}¢`;
    if (this.ct !== t + sub) {
      this.ct = t + sub;
      this.c.innerHTML = `${t}<small>${esc(sub)}</small>`;
    }
    this.c.style.transform = `scale(${k}) rotate(${(k - 1) * -12}deg)`;
  }
  /** get out of the way */
  leave() {
    this.out = 0.001;
    this.wo = 0.001;
  }
  /** all of it there, now */
  finish() {
    this.t = 99;
    if (this.wt >= 0) this.wt = 9;
    this.said = 999;
  }
  frame(dt) {
    if (this.l.length) {
      this.t += dt;
      if (this.out) this.out += dt * 5;
      for (let i = 0; i < this.l.length; i++) {
        const q = this.l[i],
          a = (this.t - i * this.gap) / 0.13;
        if (a < 0) continue;
        if (i >= this.said) {
          this.said = i + 1;
          this.onLetter?.(i);
        }
        // comes from close to your nose, hits, squashes, settles
        const k = Math.min(1, a),
          b = Math.max(0, a - 1),
          s = 1 + (this.big - 1) * (1 - k) ** 2 + (b ? -0.17 * Math.exp(-b * 0.9) * Math.cos(b * 2.1) : 0),
          y = q.dy + Math.sin(this.t * 2.2 + i * 0.7) * 0.012;
        q.style.opacity = 1; // solid from its first frame: a see-through letter this big is a coloured square over everything
        q.style.transform = `translateY(${y + this.out * this.out * 1.4}em) scale(${(s * 1).toFixed(3)},${(s * (b ? 2 - s : 1)).toFixed(3)}) rotate(${(q.r * (1 + (1 - k) * 5)).toFixed(2)}deg)`;
      }
      if (this.out > 1.4) this.clearName();
    }
    if (this.wt >= 0) {
      this.wt += dt;
      if (this.wo) this.wo += dt * 6;
      const k = Math.min(1, this.wt / 0.16),
        n = this.n.getBoundingClientRect(),
        top = this.l.length ? n.top - 26 : innerHeight * 0.7;
      this.w.style.top = top + 'px';
      this.w.style.opacity = this.wo ? Math.max(0, 1 - this.wo) : 1;
      this.w.style.transform = `translate(-50%,-50%) rotate(-3deg) scaleX(${(k * (1 + 0.12 * Math.sin(Math.min(1, this.wt * 3) * 3.14))).toFixed(3)})`;
      if (this.wo > 1.2) {
        this.wt = -1;
        this.w.hidden = true;
      }
    }
  }
  clearName() {
    this.l = [];
    this.n.innerHTML = '';
    this.out = 0;
  }
  clear() {
    this.clearName();
    this.wt = -1;
    this.w.hidden = true;
    this.ask('');
    this.cents(0);
  }
}
