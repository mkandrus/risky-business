// The shelf of tapes: every shot that set off a replay is kept in this browser, and can be watched again.
// Mixed into Game.prototype by game.js, so `this` is the game. Recording and playing are in camera.js.
import { sentence, riskWord } from './shots.js';
import { esc } from './ui.js';
import { PLACES } from './places.js';
import * as Snd from './audio.js';
export const MOST_TAPES = 40;
// two drawers: `labels` is small and read all at once, `films` holds the frames of one tape each
let db;
const open = () =>
  (db ||= new Promise((ok, no) => {
    const q = indexedDB.open('risky-tapes', 1);
    q.onupgradeneeded = () => ['labels', 'films'].forEach((s) => q.result.createObjectStore(s, { keyPath: 'id' }));
    q.onsuccess = () => ok(q.result);
    q.onerror = () => ((db = null), no(q.error));
  }));
const run = async (mode, f) => {
  const t = (await open()).transaction(['labels', 'films'], mode),
    r = f(t.objectStore('labels'), t.objectStore('films'));
  return new Promise((ok, no) => {
    t.oncomplete = () => ok(r?.result);
    t.onerror = t.onabort = () => no(t.error);
  });
};
const BALL = 8,
  day = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
/** frames -> one flat list of numbers, and back */
const pack = (R) => {
  const n = R[0].b.length,
    s = R[0].a[0].length,
    w = 6 + n * (BALL + s),
    d = new Float32Array(R.length * w);
  R.forEach((f, i) => {
    let o = i * w;
    d.set([f.t - R[0].t, f.wt, f.hit ? 1 : 0, ...(f.hit || [0, 0, 0])], o);
    o += 6;
    for (let k = 0; k < n; k++) {
      d.set(f.b[k], o);
      d.set(f.a[k], o + BALL);
      o += BALL + s;
    }
  });
  return { n, s, d };
};
const unpack = ({ n, s, d }) => {
  const w = 6 + n * (BALL + s),
    R = [];
  for (let o = 0; o < d.length; o += w) {
    const b = [],
      a = [];
    for (let k = 0, q = o + 6; k < n; k++, q += BALL + s) {
      b.push(d.subarray(q, q + BALL));
      a.push(d.subarray(q + BALL, q + BALL + s));
    }
    R.push({ t: d[o], wt: d[o + 1], hit: d[o + 2] ? [...d.subarray(o + 3, o + 6)] : null, b, a });
  }
  return R;
};
export const Tapes = {
  /** what to write on the label, asked for at the moment the shot lands */
  tapeLabel(k, r) {
    const { name, col, kind, trait, seed, scuffs, bond } = k.data;
    return {
      title: sentence(k.shown, this.phys.surf),
      risk: r,
      place: this.place.name,
      who: this.match?.pl?.name || '',
      k: this.kids.indexOf(k),
      ball: { name, col, kind, trait, seed, bond, scuffs: scuffs.map((s) => ({ ...s })) },
    };
  },
  /** put the shot that is about to be replayed on the shelf */
  async keepTape(label, pic) {
    if (this.cf.through) return; /* there would be no way to go and watch it */
    const id = Date.now(),
      tape = { ...label, id, pic },
      film = { id, ...pack(this.rec) };
    if (!pic && this.rp) this.rp.tape = tape;
    try {
      await run('readwrite', (L, F) => (L.put(tape), F.put(film), null));
      const all = (await run('readonly', (L) => L.getAllKeys())).sort((a, b) => a - b);
      for (const old of all.slice(0, Math.max(0, all.length - MOST_TAPES))) await this.eraseTape(old);
    } catch (e) {
      console.warn('could not keep the tape', e);
    }
  },
  /** In a match nobody waits for a replay. A great shot is kept while the game goes on: a still soon after the catch, the film a moment later */
  tapeStep(dt) {
    const q = this.matchTape;
    if (!q) return;
    q.t += dt;
    if (q.t > 0.4 && !q.pic) q.want = true; // taken by tapePicture, once this frame is drawn
    if (q.t < 1.1) return;
    this.matchTape = null;
    if (this.rec.length < 40) return;
    const a = this.kids[q.label.k].a.pos;
    this.keepTape(q.label, q.pic);
    this.fx.pop({ x: a.x, y: a.y + 2.2, z: a.z }, 'On tape', 'gold');
    Snd.sfx.tape();
  },
  /** a picture of right now, from where the replay camera would stand. The player never sees it */
  still(who) {
    const R = this.R,
      c = R.cam,
      f = { a: this.kids.map((k) => k.a.snapshot()), b: this.kids.map(() => 1) },
      A = f.a[who],
      was = [c.position.clone(), c.quaternion.clone(), R.lens.fov, R.lens.fish, R.u.uTape.value],
      y = A[3] + this.clearSide({}, f, who, 0.35, 1.35);
    c.position.set(A[0] + Math.sin(y) * 1.35, A[1] + 0.32, A[2] + Math.cos(y) * 1.35);
    c.lookAt(A[0], A[1] + 1.2, A[2]);
    R.setLens(88, 0.96);
    R.u.uTape.value = 1;
    R.render(0, this.focusBall);
    const pic = this.grab();
    c.position.copy(was[0]);
    c.quaternion.copy(was[1]);
    R.setLens(was[2], was[3]);
    R.u.uTape.value = was[4];
    R.render(0, this.focusBall);
    return pic;
  },
  grab() {
    const s = this.R.r.domElement,
      c = document.createElement('canvas'),
      h = Math.min(s.height, (s.width * 9) / 16),
      w = (h * 16) / 9;
    c.width = 480;
    c.height = 270;
    c.getContext('2d').drawImage(s, (s.width - w) / 2, (s.height - h) / 2, w, h, 0, 0, 480, 270);
    return c.toDataURL('image/jpeg', 0.8);
  },
  eraseTape: (id) => run('readwrite', (L, F) => (L.delete(id), F.delete(id), null)),
  /** called right after a frame is drawn: takes the picture for the label when the moment comes */
  tapePicture() {
    const q = this.matchTape;
    if (q?.want && !q.pic) q.pic = this.still(q.label.k);
    const p = this.rp,
      t = p?.tape;
    if (this.mode !== 'replay' || !t || t.pic || p.old || p.f < p.shotAt) return;
    t.pic = this.grab();
    run('readwrite', (L) => (L.put(t), null)).catch(() => {});
  },
  /** the shelf itself */
  async shelf() {
    let all = [];
    try {
      all = (await run('readonly', (L) => L.getAll())).sort((a, b) => b.id - a.id);
    } catch {}
    const e = this.openSheet(
      `<div class="shelf"><h2>Your tapes</h2><p>${all.length ? `Every shot that earned a replay. The newest ${MOST_TAPES} are kept, in this browser.` : 'Nothing yet. Call something ridiculous and land it: a shot worth a replay goes on the shelf by itself.'}</p><div class="row"><button class="hot" data-a="bag">Back to the scrotum</button></div><ul>${all
        .map((t) => {
          const far = t.place !== this.place.name,
            stuck = far && t.place === 'chapel' && !this.you.data;
          return `<li data-id="${t.id}">${t.pic ? `<img src="${t.pic}" alt="">` : '<span class="blank"></span>'}<div><b>${esc(t.title[0].toUpperCase() + t.title.slice(1))}</b><p>${t.who && t.who !== 'You' ? `${esc(t.who)} with ` : ''}${esc(t.ball.name)}. ${riskWord(t.risk)}. ${PLACES[t.place]?.title || ''}, ${day(t.id)}.</p><div class="row">${stuck ? '<span>Bring a ball to Rome to watch this one</span>' : `<button data-watch>${far ? `Watch in ${PLACES[t.place]?.title}` : 'Watch'}</button>`}<button class="txt" data-erase>Erase</button></div></div></li>`;
        })
        .join('')}</ul></div>`,
      { bag: () => this.journal() },
    );
    e.querySelectorAll('li[data-id]').forEach((li) => {
      const t = all.find((q) => q.id === +li.dataset.id),
        w = li.querySelector('[data-watch]'),
        x = li.querySelector('[data-erase]');
      if (w) w.onclick = () => this.watchTape(t);
      // asks once, on the button itself
      x.onclick = async () => {
        if (!x.dataset.sure) {
          x.dataset.sure = 1;
          x.textContent = 'Erase for good?';
          return;
        }
        await this.eraseTape(t.id);
        Snd.sfx.tick();
        this.shelf();
      };
    });
  },
  async watchTape(t) {
    const film = await run('readonly', (_, F) => F.get(t.id));
    if (!film) return;
    this.closeSheet();
    let g = this;
    if (t.place !== this.place.name) {
      this.persist();
      if (this.strangers(t.place).length)
        return this.setOff(t.place, async () => (await this.travel(t.place, { tape: true }), window.game.watchTape(t)));
      await this.travel(t.place, { tape: true });
      g = window.game;
      if (g.place.name !== t.place) return;
      await new Promise((r) => setTimeout(r, 700));
    }
    g.showTape(t, film);
  },
  showTape(t, film) {
    if (film.s !== 16 + this.you.a.bones.length * 4 || film.n !== this.kids.length)
      return this.ui.say('Juno', 'This tape is from an older version of us. It will not play.', 4);
    const k = this.kids[t.k];
    this.rec = unpack(film);
    this.recK = k;
    k.ball.dress(t.ball);
    this.replay();
    if (this.mode === 'replay') Object.assign(this.rp, { old: true, tape: t });
    else this.tapeOver(k);
  },
  /** give the ball in your hand its own colours back */
  tapeOver(k) {
    this.rec = [];
    this.recK = null;
    if (k.data) k.ball.dress(k.data);
  },
};
