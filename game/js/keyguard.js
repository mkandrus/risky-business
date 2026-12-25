// Which keys are really down. A browser doesn't always say.
//
// 1. When frames drop, a late "still held" repeat can arrive after the key was let go. Believing it left the player running.
// 2. In some browsers (McKane's, on a Mac: recorded on 24 December) a click silences every key that is down: no more repeats, and no release.
//    You let go of W and walked on by yourself. So after a click a key has to show that it is still there.
//
// Only the key pressed last repeats itself. It gets the time to do so: if it speaks, all of them are believed. If it doesn't, or if the last key was
// let go already and nothing can be heard of the others either, they were let go. Better to stop once too often than to walk on.
// Shift never repeats, and pressing it doesn't stop another key from repeating, so it is never "the key pressed last". Every mouse and key event says
// whether it is down: see `shift`.
//
// A browser where releases do arrive after a click proves it by itself, four times, and is left alone from then on. One lost release, ever, and it isn't.
//
//   key(code, repeat, now)   a keydown. False: ignore it        up(code)        a keyup       click(now)     mouse button down or up
//   shift(on)                what an event says about Shift     tick(now)       every frame   clear()        the page lost the keyboard      busy(now)
//   letGo(code)              given by whoever makes it: this key is up now
const MOD = /^(Shift|Control|Alt|Meta|Caps|Fn)/;
export class KeyGuard {
  constructor(letGo, store) {
    Object.assign(this, { letGo, store, down: new Set(), heard: 0, log: [], clickT: -9999 });
    try {
      this.mute = store?.getItem('risky-keys') === 'mute'; // a click has swallowed a release here before
    } catch {
      this.mute = false;
    }
    this.last = { code: '', t: 0, n: 0, wait: 500 };
    this.clear();
  }
  clear() {
    this.down.clear();
    this.clicked = new Set(); // held during a click, and not heard of since
    this.gone = new Set(); // what we let go of ourselves. If it speaks after all, it is back
    this.due = 0;
    this.last.n = 0;
    this.last.code = '';
  }
  /** is somebody in the middle of doing something? A key is down, or there was a click a moment ago */
  busy(now) {
    return [...this.down].some((c) => !/^(Escape|Meta|Control|Alt)/.test(c)) || now - this.clickT < 600;
  }
  note(what, now) {
    this.log.push(`${Math.round(now)} ${what} [${[...this.down].join(' ')}]`);
    if (this.log.length > 400) this.log.shift();
  }
  get trusted() {
    return !this.mute && this.heard > 3;
  }
  key(code, repeat, now) {
    const L = this.last;
    if (repeat) {
      if (this.gone.delete(code)) this.down.add(code);
      if (!this.down.has(code)) return false;
      if (L.code === code) {
        if (!L.n++) L.wait = Math.min(2000, Math.max(250, now - L.t));
        L.t = now;
      }
      if (this.clicked.has(code)) {
        /* it can still be heard, so the others would be too */
        this.clicked.clear();
        this.due = 0;
      }
      return true;
    }
    if (this.clicked.delete(code) && !this.mute) {
      /* pressed anew, and we never heard it go */
      this.mute = true;
      try {
        this.store?.setItem('risky-keys', 'mute');
      } catch {}
    }
    this.gone.delete(code);
    this.down.add(code);
    if (!MOD.test(code)) Object.assign(L, { code, t: now, n: 0 });
    this.note('down ' + code, now);
    return true;
  }
  up(code, now = 0) {
    if (this.clicked.has(code)) {
      this.heard++;
      this.clicked.clear();
      this.due = 0;
    }
    this.down.delete(code);
    this.gone.delete(code);
    if (!MOD.test(code)) this.last.n = 0; // letting go of one key can stop another from repeating
    this.note('up ' + code, now);
  }
  click(now) {
    const held = [...this.down].filter((c) => !MOD.test(c)),
      L = this.last;
    this.note('click', now);
    this.clickT = now;
    if (!held.length) return;
    for (const c of held) this.clicked.add(c);
    if (this.trusted) return;
    /* the last one gets the time until its next repeat. Its first one takes longer */
    this.due = Math.max(now + 200, this.down.has(L.code) && !L.n ? L.t + L.wait + 150 : 0);
  }
  shift(on, now = 0) {
    if (!on) for (const c of [...this.down]) if (c.startsWith('Shift')) this.drop(c, now);
  }
  drop(code, now) {
    this.down.delete(code);
    this.note('let go ' + code, now);
    this.letGo(code);
  }
  tick(now) {
    const L = this.last;
    if (this.due && now > this.due) {
      this.due = 0;
      for (const c of this.clicked) if (this.down.has(c)) this.gone.add(c), this.drop(c, now);
    } else if (L.n > 2 && now - L.t > 700 && this.down.has(L.code)) {
      /* it was repeating and fell silent, without any click */
      L.n = 0;
      this.gone.add(L.code);
      this.drop(L.code, now);
    }
  }
}
