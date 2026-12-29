// How sharp a phone draws. It starts in the middle and tries: a step up when it is fast, a step down when it is slow. A step only stays if it was
// worth it. Measured in speed.log (28 December): 35 times a slow phone was given a blurrier picture, and it was not one picture a second faster.
//
//   const s = new Sharp(3)     for a screen with 3 of its own pixels to one of the page's
//   s.step                     [scene, canvas]: pixels to one of the page's that the town is drawn with, and that the last pass fills
//   s.tick(dt)                 after every picture. True when the step has changed
//   s.again()                  another town: try everything once more
const STEPS = [
    [1.2, 2],
    [1.5, 2],
    [2, 2],
    [2, 3],
  ],
  START = 1,
  LOOK = 3 /* seconds one measurement takes */,
  SETTLE = 0.7 /* and after a change, before it starts: making new pictures costs a moment */,
  FAST = 57,
  SLOW = 48,
  WORTH = 3; /* pictures a second a blurrier step has to bring, and a sharper one may cost */
export class Sharp {
  constructor(screen = 1) {
    this.steps = STEPS.map((s) => s.map((v) => Math.min(v, screen))).filter(
      (s, i, all) => !i || s[0] !== all[i - 1][0] || s[1] !== all[i - 1][1],
    );
    this.at = Math.min(START, this.steps.length - 1);
    this.again();
  }
  get step() {
    return this.steps[this.at];
  }
  again() {
    this.low = 0;
    this.high = this.steps.length - 1;
    this.was = null;
    this.good = 0;
    this.look();
  }
  look(wait = SETTLE) {
    this.wait = wait;
    this.t = this.n = 0;
  }
  go(to) {
    this.at = to;
    this.look();
    return true;
  }
  tick(dt) {
    if (this.wait > 0) return void (this.wait -= dt);
    this.t += dt;
    this.n++;
    if (this.t < LOOK) return false;
    const fps = this.n / this.t,
      was = this.was;
    this.look(0);
    this.was = null;
    if (was && this.at > was.at && fps < was.fps - WORTH) {
      this.high = was.at; // too much for it
      return this.go(was.at);
    }
    if (was && this.at < was.at) {
      if (fps < was.fps + WORTH) {
        this.low = was.at; // blurrier and no faster: never again
        return this.go(was.at);
      }
      this.high = this.at;
    }
    if (fps < SLOW && this.at > this.low) {
      this.was = { at: this.at, fps };
      return this.go(this.at - 1);
    }
    this.good = fps >= FAST ? this.good + 1 : 0;
    if (this.good > 1 && this.at < this.high) {
      this.good = 0;
      this.was = { at: this.at, fps };
      return this.go(this.at + 1);
    }
    return false;
  }
}
