// The 25-cent machine, as the rest of the game sees it. The show itself is in ceremony/, the balls in balls/.
// Mixed into Game.prototype by game.js, so `this` is the game.
import { thumbOf, entryOf, abilityOf, TRICKS } from './ball.js';
import { rarityIndex } from './balls/catalogue.js';
import { Pull } from './ceremony/pull.js';
import { T } from './tuning.js';
const FEEL = [
  [0, 'Hm'],
  [0.05, 'It has something'],
  [0.25, 'Ooh'],
  [0.5, 'Oh, I love it'],
  [0.8, 'MINE. MINE. MINE'],
];
/** taps for all your heart */
export const ADORE = 16;
export const feeling = (like) => FEEL.reduce((a, f) => (like >= f[0] ? f[1] : a), '');
export const Machine = {
  /** once per place, when the world is there */
  setMachine() {
    if (this.world.disp) this.pull = new Pull(this);
  },
  nearDisp() {
    const p = this.me.a.pos;
    return this.world.disp && Math.hypot(p.x - this.world.disp.position.x, p.z - this.world.disp.position.z) < 1.9;
  },
  /** token: a golden one, from a ball that is a relic now. 'coin': asked already */
  buy(token) {
    if (!this.pull || this.pull.on) return;
    if (this.save.free) return this.freeBall();
    this.scoutDrop();
    if (!token && this.rules.story && this.save.tokens?.length && !this.save.pending?.length) return this.tokenSheet();
    if (token === 'coin') token = null;
    if (token) {
      if (this.pull.room() < 1) return this.ui.say(this.teo.name, 'Your scrotum is full.');
      this.stopLooking();
      return this.pull.begin(token);
    }
    if (!this.save.pending?.length) {
      if (this.save.coins < T.odds.price) return this.ui.say(this.juno.name, 'No coin. Do a dare.');
      if (this.pull.room() < 1) return this.ui.say(this.teo.name, 'Your scrotum is full.');
    }
    if (this.rules.search) this.stopLooking();
    this.pull.begin();
  },
  crankStep(dt) {
    this.pull.step(dt);
  },
  meetStep(dt) {
    this.pull.step(dt);
  },
  /** a rare one is gone. Somebody tapes its picture to the machine, and it stays there. Returns a line for the goodbye */
  missed(d) {
    const e = entryOf(d),
      n = rarityIndex(e.rarity);
    if (n < 2 || d.state === 'chapel') return '';
    this.pull?.photos();
    this.pull?.sigh();
    return `<p>Its photo goes on the ball machine.</p>`;
  },
  /** closer friends play better: the ball in the hand gets its new numbers as soon as it is there */
  better(d) {
    const k = this.kids.find((q) => q.data === d),
      now = () => {
        if (!k || k.data !== d) return;
        if (k.st !== 'hand' || k.p.lent) return setTimeout(now, 700);
        const { skip, ...q } = k.spec();
        Object.assign(k.b, q);
      };
    now();
  },
  /** its dream came true: now it can do its trick. false: this one has none */
  learnt(d) {
    this.better(d);
    const a = abilityOf(d);
    if (a.id === 'none') return false;
    this.kids.find((q) => q.data === d)?.ball.flash('#fff6e0', 0.9);
    this.ui.stamp(`${d.name}: ${TRICKS[a.id][0]}`, TRICKS[a.id][1], 'yes', 2.4);
    this.crowd();
    return true;
  },
  /** a picture of a ball, for cards and the bag */
  thumb(d) {
    return thumbOf(this.R, d);
  },
};
