// The key hints. Each one stays until you have done the thing a few times. After that it only comes back when it is newly useful:
// a new town, a new ball in the bag, your turn to call, a ball you just dropped.
//   hints.set(save, keep)   the save it remembers in (save.hints), and what to run to store it
//   hints.did('catch')      you did it. `watch()` works most of these out by itself
//   hints.want('call', why) show it now? `why` names the occasion: when it changes, the hint returns for a moment
//   hints.recall()          show everything for a while: the H key, a tap on the chip, or standing still with a controller
//   hints.mode()            'learn' | 'all' | 'off'. The bag has the switch
import { T } from '../tuning.js';
import { meant } from '../remap.js';
/** how often you do a thing before we take it as known */
const KNOWN = { wind: 4, green: 4, back: 2, cancel: 2, call: 3, dare: 2, arc: 2, switch: 2, bag: 3, catch: 4, jump: 4, ask: 2, sprint: 3, slide: 3, bounce: 4, trick: 3, sig: 3, use: 4, help: 2 }; // prettier-ignore
const BACK = 7, // seconds a known hint stays when it returns
  ALL = 12; // seconds they all stay after H
export const MODES = [
  ['learn', 'Until learned'],
  ['all', 'Always'],
  ['off', 'Never'],
];
class Hints {
  s = {};
  keep = () => {};
  all = 0;
  still = 0;
  till = {};
  was = null;
  near = false; // something E works on
  set(save, keep) {
    this.s = save.hints ||= {};
    this.s.n ||= {};
    this.s.saw ||= {};
    if (keep) this.keep = keep;
  }
  mode(m) {
    if (m) {
      this.s.mode = m;
      if (m === 'learn') this.s.n = {}; // choosing it again starts the lessons over
      this.keep();
    }
    return this.s.mode || 'learn';
  }
  did(id) {
    const n = this.s.n || (this.s.n = {});
    this.till[id] = 0;
    if ((n[id] || 0) >= KNOWN[id]) return;
    n[id] = (n[id] || 0) + 1;
    if (n[id] === KNOWN[id]) this.keep();
  }
  known(id) {
    return (this.s.n?.[id] || 0) >= KNOWN[id];
  }
  want(id, why = '') {
    const m = this.mode(),
      saw = (this.s.saw ||= {});
    if (why && saw[id] !== why) {
      saw[id] = why;
      this.till[id] = BACK;
    }
    return this.all > 0 || m === 'all' || (m === 'learn' && (!this.known(id) || this.till[id] > 0));
  }
  /** the whole list, or only the one that matters now */
  get list() {
    return this.all > 0 || this.mode() === 'all';
  }
  recall(s = ALL) {
    this.all = s;
  }
  /** a chip for when nothing is on show and the player has stopped */
  lost() {
    return this.mode() === 'learn' && this.still > 8 && !this.known('help');
  }
  /** once a frame. g: the game, me: the player, pad: a controller is in their hands */
  tick(dt, g, me, pad) {
    if (this.all > 0) this.all -= dt;
    for (const k in this.till) if (this.till[k] > 0) this.till[k] -= dt;
    this.still = me.st === 'hand' && g.charge < 0 && me.a.speed < 0.3 ? this.still + dt : 0;
    if (pad && this.lost()) this.all = Math.max(this.all, 0.5);
    const w = this.was,
      n = (this.was ||= {});
    if (w && w.me === me) {
      if (w.charge < 0 && g.charge >= 0) this.did('wind');
      if (!w.sig && me.p?.sigOn) this.did('sig');
      if (w.charge >= 0 && g.charge < 0 && me.st === 'hand' && w.st === 'hand') this.did('cancel');
      if (w.st === 'hand' && me.st === 'fly') this.did(g.back || w.back ? 'back' : 'green');
      if ((w.st === 'fly' || w.st === 'loose') && me.st === 'hand') this.did('catch');
      if (w.st === 'fly' && me.st === 'loose') this.drops = (this.drops || 0) + 1;
      if (!w.edit && g.editing) this.did('call');
      if (!w.run && g.run) this.did('dare');
      if (w.lob !== g.lob && g.charge < 0) this.did('arc');
      if (w.data && me.data && w.data !== me.data && w.st === 'hand' && me.st === 'hand') this.did('switch');
      if (!w.tossed && me.tossed) this.did('ask');
    }
    n.me = me;
    n.st = me.st;
    n.data = me.data;
    n.tossed = me.tossed;
    n.charge = g.charge;
    n.sig = me.p?.sigOn;
    n.back = g.back;
    n.edit = g.editing;
    n.run = g.run;
    n.lob = g.lob;
  }
  /** real key presses, for the moves the game does not report. busy(): a page is open */
  listen(busy) {
    addEventListener('keydown', (e) => {
      if (e.repeat || busy() || /^(INPUT|TEXTAREA)$/.test(e.target?.tagName)) return;
      const code = meant(e.code);
      if (code === 'KeyH') return this.did('help'), this.recall(this.all > 0 ? 0 : ALL);
      if (code === 'KeyE' && this.near) this.did('use');
      const now = T.look?.space === 'jump';
      if (code === (now ? 'Space' : 'ShiftLeft')) this.did('jump');
      if (now && code === 'ShiftLeft') this.did('sprint');
      if (now && code === 'KeyZ') this.did('slide');
      if (now && code === 'KeyQ' && (this.was?.st === 'dribble' || this.was?.me?.nb)) this.did('bounce');
      if (code === 'KeyF' && this.was?.st === 'fly') this.did('trick');
    });
  }
}
export const hints = new Hints();
