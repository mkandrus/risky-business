// Things that run on rails but wait for people. Each has a clock of its own, which slows down and stops while somebody is in the way.
//
//   const w = new Waits((players, t) => is somebody in the way at t, when everybody stands like this?)      a number: brake that much harder
//   phys.clocks.push(w)          the simulation steps it, and keeps late and go in its state, so online it is the same for everybody
//   w.at(t)                      its own time at t. Ahead of now it assumes that nobody moves, so that a throw can be worked out in advance
//
// The idea is patience.js of the other half of the team, whose clocks were kept by the drawing.
export class Waits {
  constructor(blocked, o = {}) {
    Object.assign(this, { blocked, brake: o.brake || 4.5, start: o.start || 0.7 });
    this.set(0, 1, 0);
  }
  /** late: how far its time is behind ours. go: how fast it runs, 0 to 1 */
  set(late, go, now) {
    Object.assign(this, { late, go, now });
    this.log ||= []; // [our time, how late]. A part that turned out different is forgotten
    while (this.log.length && this.log[this.log.length - 1][0] > now) this.log.pop();
  }
  at(t) {
    const d = t - this.now;
    // replays look back further than one tick. That is only for the eye: nothing in the simulation asks for the past
    if (d < -0.1 && this.log.length) {
      let i = this.log.length - 1;
      while (i > 0 && this.log[i][0] > t) i--;
      return t - this.log[i][1];
    }
    return this.now - this.late + d * this.go;
  }
  step(players, t, dt) {
    this.late += dt * (1 - this.go);
    this.now = t;
    if (this.go < 1 || !this.log.length) this.log.push([t, this.late]);
    if (this.log.length > 3000) this.log.splice(0, 1000);
    this.held = +this.blocked(players, this.at(t), t); // only for who draws it: the state does not keep this
    const g = this.held ? this.go - dt * this.brake * this.held : this.go + dt * this.start;
    this.go = g < 0 ? 0 : g > 1 ? 1 : g;
  }
}
