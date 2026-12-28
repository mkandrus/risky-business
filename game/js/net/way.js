// The way from one person of the room to another. There may be two: straight from computer to computer, and through the server (relay.js). To the
// room it is one Link, and it does not notice when it goes the other way, not even in the middle of a battle.
//
//   const w = new Way({ first, make, signal, far, calm })
//     first       we are the one who calls. The other side answers
//     make(f)     -> Promise of a new straight link that says f(m) to the other side (transport.js, RtcLink)
//     signal(m)   how that gets there as long as no way is open. What comes back: w.hear(m)
//     far()       -> a link through the server, perhaps still shut, or null. Asked for now and then while there is none. Or: w.add(link, true)
//     calm()      false: a round is about to be decided, nothing is tried or changed that is not broken
//   w.tick()      about twenty times a second. w.far: it goes through the server just now. w.trip: ms there and back
//
// Fast packets may come twice or never, so they simply go the other way, for a second both ways. Sure messages are counted on both sides, which
// costs nothing on the line: "from here on it is number n" is said once for each change, and what the other side has not confirmed is sent again
// there. What came already is dropped, what comes too early waits. Whether a way is alive says a question of 8 bytes that has to be answered.
const PROBE = 0x50, // as KIND in wire.js: nothing of the game begins with it
  WAIT = 12000, // ms for one try
  AGAIN = [6, 15, 40, 90, 180, 300, 600], // seconds until the next one. After the last there is no other
  NEAR = 250, // ms between two questions on a straight way, the other one is asked less often
  FAR = 1000,
  HUSH = 110, // ms in which nothing came although it came steadily before: from there on both ways, just in case
  DUMB = 700, // so long without an answer, while the other way answers, and we go there
  BOTH = 1000, // ms after a change in which fast packets go both ways
  SURE = 4, // answers in a row until a straight way is trusted, and more once it has let us down
  AFTER = 16,
  MOST = 3000; // unconfirmed messages. Nobody is that slow
const num = (n) => Number.isInteger(n) && n >= 0;
export class Way {
  constructor(o) {
    Object.assign(this, { o, first: !!o.first, clock: o.clock || (() => performance.now()), open: false, over: false });
    Object.assign(this, { onopen() {}, onmessage() {}, onpacket() {}, onclose() {} });
    this.paths = new Set();
    this.at = null; // the one we use
    this.out = []; // { n, m }: told, and not confirmed yet
    this.sent = this.got = 0;
    this.held = new Map();
    this.a = 0; // which try
    this.now = null; // { l, late, end }: the try that is on
    this.tries = 0;
    this.born = this.clock();
    this.next = this.first ? this.born : Infinity;
    this.moved = this.pull = -1e9;
    this.moves = 0;
  }
  get far() {
    return !!this.at?.far;
  }
  get trip() {
    return this.at?.trip || 0;
  }
  // ---------- ways come and go ----------
  add(l, far = false) {
    if (this.over) return void l.close();
    const now = this.clock(),
      p = {
        l,
        far,
        next: null,
        trip: 0,
        good: 0,
        last: now,
        gap: 1e3,
        need: this.let ? AFTER : SURE,
        rang: now,
        asked: -1e9,
      };
    for (const q of [...this.paths]) if (q.far === far) this.paths.delete(q), this.mute(q.l), q.l.close(), q === this.at && (this.at = null); // prettier-ignore
    this.paths.add(p);
    l.onmessage = (m) => this.paths.has(p) && this.heard(p, m);
    l.onpacket = (a) => this.paths.has(p) && this.packet(p, a);
    l.onclose = (why) => this.lose(p, why);
    if (!this.at) this.use(p);
    if (this.open) return;
    this.open = true;
    this.onopen();
  }
  mute(l) {
    l.onmessage = l.onpacket = l.onclose = l.onopen = () => {};
  }
  lose(p, why) {
    if (!this.paths.delete(p) || this.over) return;
    if (!p.far) this.let = true;
    if (!p.far && this.first && !this.now) (this.tries = 0), (this.next = this.clock() + 3000);
    if (p !== this.at) return;
    this.at = null;
    const [q] = this.paths;
    if (q) this.use(q);
    else this.finish(why);
  }
  /** from now on this way */
  use(p) {
    this.was = this.at;
    this.at = p;
    this.moved = this.clock();
    this.moves++;
    p.l.tell({ t: 'way', n: this.out.length ? this.out[0].n : this.sent });
    for (const q of [...this.out]) p.l.tell(typeof q.m === 'string' ? JSON.parse(q.m) : q.m);
  }
  finish(why) {
    if (this.over) return;
    this.over = true;
    this.open = false;
    this.paths.clear();
    this.drop();
    if (this.shut) this.mute(this.shut), this.shut.close();
    this.shut = null;
    this.onclose(why);
  }
  close(why = 'left') {
    if (this.over) return;
    const l = [...this.paths].map((p) => p.l);
    for (const q of l) this.mute(q), q.tell({ t: 'way', bye: 1 });
    // a moment, so that it still gets there
    setTimeout(() => l.forEach((q) => q.close()), 150);
    this.finish(why);
  }
  // ---------- what goes over it ----------
  send(a) {
    const { at } = this;
    if (!at) return;
    at.l.send(a);
    if (!this.worry && this.clock() - this.moved > BOTH) return;
    for (const p of this.paths) if (p !== at) p.l.send(a);
  }
  tell(m) {
    if (!this.at) return;
    if (this.out.length >= MOST) return this.close('slow');
    // the room goes on changing its list: what was said is what counts
    this.out.push({ n: this.sent++, m: m instanceof Uint8Array ? m.slice() : JSON.stringify(m) });
    this.at.l.tell(m);
  }
  heard(p, m) {
    if (m.t === 'way') {
      if (m.bye) return this.mute(p.l), p.l.close(), this.lose(p, 'closed');
      if (num(m.a)) return this.hear(m);
      if (!num(m.n)) return;
      // it begins later than anything we have: this is not the one we have talked to
      if (m.n > this.got && !this.got && !this.held.size) return this.mute(p.l), p.l.close(), this.lose(p, 'closed');
      return void (p.next = m.n);
    }
    if (p.next === null) return;
    const n = p.next++;
    if (n < this.got) return;
    if (n > this.got) return void (this.held.size < MOST ? this.held.set(n, m) : this.close('slow'));
    this.got++;
    this.onmessage(m);
    while (this.held.has(this.got) && !this.over) {
      const q = this.held.get(this.got);
      this.held.delete(this.got++);
      this.onmessage(q);
    }
  }
  ask(p, answer = 0, stamp = Math.floor(this.clock()) & 65535) {
    const a = new Uint8Array(8);
    a[0] = PROBE;
    a[1] = answer;
    a[2] = stamp >> 8;
    a[3] = stamp;
    new DataView(a.buffer).setUint32(4, this.got);
    p.l.send(a);
  }
  packet(p, a) {
    const t = this.clock();
    p.gap += (Math.min(1000, t - p.last) - p.gap) * 0.1;
    p.last = t;
    if (a[0] !== PROBE || a.length !== 8) return this.onpacket(a);
    const has = new DataView(a.buffer, a.byteOffset, 8).getUint32(4),
      stamp = (a[2] << 8) | a[3];
    if (has <= this.sent) while (this.out.length && this.out[0].n < has) this.out.shift();
    if (!a[1]) return this.ask(p, 1, stamp);
    const now = this.clock(),
      trip = (Math.floor(now) - stamp) & 65535;
    if (trip > 5000) return;
    p.trip = p.trip ? p.trip * 0.8 + trip * 0.2 : Math.max(1, trip);
    p.rang = now;
    p.good++;
  }
  // ---------- the straight way ----------
  /** something about a try, from the other side: { a, m } */
  hear(q) {
    if (this.over || !num(q?.a) || !q.m || typeof q.m !== 'object') return;
    if (!this.first && q.a > this.a) this.begin(q.a);
    if (!this.now || q.a !== this.a) return;
    if (this.now.l) this.now.l.hear(q.m).catch((e) => console.warn('net:', e.message));
    else if (this.now.late.length < 40) this.now.late.push(q.m);
  }
  drop() {
    const t = this.now;
    this.now = null;
    if (t?.l) this.mute(t.l), t.l.close();
  }
  begin(a) {
    this.drop();
    this.a = a;
    const t = (this.now = { l: null, late: [], end: this.clock() + WAIT }),
      say = (m) => (this.at ? this.at.l.tell({ t: 'way', a, m }) : this.o.signal?.({ a, m })),
      no = () => this.now === t && this.failed();
    this.o
      .make((m) => this.now === t && say(m))
      .then(async (l) => {
        if (this.now !== t) return l.close();
        t.l = l;
        l.onopen = () => {
          if (this.now !== t) return l.close();
          this.now = null;
          this.tries = 0;
          this.add(l);
        };
        l.onclose = no;
        if (this.first) await l.call();
        for (const m of t.late.splice(0)) await l.hear(m);
      })
      .catch(no);
  }
  failed() {
    this.drop();
    if (this.first) this.next = this.tries > AGAIN.length ? Infinity : this.clock() + AGAIN[this.tries - 1] * 1000;
    this.onfail?.();
  }
  // ---------- now and then ----------
  tick() {
    if (this.over) return;
    const now = this.clock(),
      froze = now - (this.ticked ?? now),
      { at } = this;
    this.ticked = now;
    let near = null,
      far = null;
    for (const p of this.paths) {
      // our own page stood still: their answers are only read now
      if (froze > 300) p.rang = Math.min(now, p.rang + froze);
      if (p.far) far = p;
      else near = p;
    }
    if (this.now && now > this.now.end) this.failed();
    if (!this.open && now - this.born > WAIT + 3000) return this.finish('far');
    const calm = !this.o.calm || this.o.calm();
    if (this.first && !near && !this.now && now >= this.next && (calm || !this.open))
      this.tries++, this.begin(this.a + 1);
    if (!far && this.o.far) this.around(now);
    this.worry =
      at === near &&
      !!near &&
      (now - near.rang > NEAR + near.trip + 150 || (near.gap < 50 && now - near.last > HUSH && froze < 100));
    for (const p of this.paths)
      if (now - p.asked >= (p === near ? NEAR : this.worry ? 100 : FAR)) (p.asked = now), this.ask(p);
    if (!near || !far) return;
    if (at === near) {
      if (now - near.rang > DUMB && now - far.rang < 500) (near.good = 0), (near.need = AFTER), this.use(far);
    } else {
      if (now - near.rang > DUMB) near.good = 0;
      if (near.good >= near.need && near.trip <= (far.trip || 1e9) + 10 && calm) this.use(near);
    }
  }
  /** the way through the server, to somebody who has to open it as well */
  around(now) {
    if (this.shut) {
      if (now - this.pull < 9000)
        return void (now - this.knocked > 400 && ((this.knocked = now), this.shut?.knock?.()));
      const l = this.shut;
      this.shut = null;
      this.mute(l);
      l.close();
    }
    if (now - this.pull < 2000) return;
    this.pull = now;
    const l = this.o.far();
    if (!l) return;
    if (l.open) return this.add(l, true);
    this.shut = l;
    this.knocked = -1e9;
    l.onopen = () => ((this.shut = null), this.add(l, true));
    l.onclose = () => this.shut === l && (this.shut = null);
  }
}
