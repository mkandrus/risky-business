// Doors into another place, such as the front and the back door of the snow house: E takes you through, behind a loading screen.
// A place lists them in places.js (LOCAL): gates: { front: { at: [x, y, z], yaw, r, to: 'house', gate: 'front', say: 'Go inside' } }
//   at, r   where you have to stand, and how near      yaw   how you stand when you come out of it      to, gate   the place behind it, and its door there
// With friends online nobody goes alone: everybody has to agree first. The asking is in net/room.js (ask, answer). Mixed into Game.prototype.
import { PLACES, inSeason, nameOf, seasonOf } from './places.js';
import { isOpen } from './fares.js';
import { esc } from './ui.js';
import * as Snd from './audio.js';
/** what is behind a door, or null. Everybody asks this, the host of an online room too: only doors that are listed lead anywhere.
 *  season: the version of the snow house they were in last (places.js). A door back to a place with versions leads to that one: the mall has one
 *  door for both. Whoever stands in a place with a season of its own goes by that */
export const behind = (place, gate, season) => {
  // not a door but the map: 'map:perugia', asked for in the menu of the room
  const id = /^map:(\w+)$/.exec(gate)?.[1],
    P = id && Object.hasOwn(PLACES, id) && PLACES[id];
  if (id) return P && id !== place && id !== 'chapel' && !P.wip && !P.through && !P.inside ? { to: id, gate: '', say: `Go to ${nameOf(id)}` } : null; // prettier-ignore
  const G = PLACES[place]?.gates,
    g = G && Object.hasOwn(G, gate) ? G[gate] : null;
  if (!g) return null;
  const to = inSeason(g.to, seasonOf(place) || season);
  return PLACES[to]?.gates?.[g.gate] ? { to, gate: g.gate, say: g.say } : null;
};
export const Gates = {
  /** the door you stand at. Not in the middle of a match or a run, and not while your ball is still out there */
  gateNear() {
    const L = this.cf.gates;
    if (!L || this.match || this.run || this.sneak || this.charge >= 0 || this.mode !== 'play') return null;
    if (this.net && this.net.rule.mode !== 'free') return null;
    const k = this.me,
      p = k.a.pos;
    if (k.st !== 'hand' && k.st !== 'none' && k.data) return null;
    for (const id in L) {
      const { at, r } = L[id];
      if (Math.hypot(p.x - at[0], p.z - at[2]) < r && Math.abs(p.y - at[1]) < 0.9) return id;
    }
    return null;
  },
  /** what the others are being asked right now: { by, yes, of, mine, say, left }, or null */
  gateVote() {
    const R = this.net?.room,
      d = R?.door;
    if (!d) return null;
    return { ...d, mine: d.yes.includes(R.slot), say: behind(this.place.name, d.from, R.season)?.say || 'Go through' };
  },
  gateHint() {
    if (this.gateVote()) return '';
    const id = this.gateNear();
    return id ? `<kbd>E</kbd>${this.cf.gates[id].say}` : '';
  },
  /** E and X. True: the button was for a door */
  gatePress(c) {
    if (c !== 'KeyE' && c !== 'KeyX') return false;
    const v = this.gateVote(),
      R = this.net?.room;
    if (v) {
      if (c === 'KeyE' && v.mine) return true;
      R.answer(c === 'KeyE');
      return true;
    }
    const id = c === 'KeyE' && this.gateNear();
    if (!id) {
      if (c === 'KeyE' && this.nearIcicle?.()) return !!this.triggerIcicle?.();
      return false;
    }
    if (R) R.ask(id);
    else this.gateGo(id);
    return true;
  },
  gateGo(id) {
    const g = behind(this.place.name, id, this.save.season);
    if (!g) return;
    if (this.rules.fares && !isOpen(this.save, g.to)) {
      this.ui.say(this.juno.name, `${nameOf(g.to)} isn't open yet. Check the Map in your scrotum.`, 3.4);
      return this.journal('places');
    }
    Snd.sfx.click?.();
    this.travel(g.to, { direct: true, gate: g.gate });
  },
  /** you have just come in by this door */
  gateArrive(id) {
    const g = this.cf.gates?.[id];
    if (!g) return;
    const k = this.you,
      [x, y, z] = g.at;
    Object.assign(k.p, { x, y, z, gy: y, vx: 0, vy: 0, vz: 0, yaw: g.yaw });
    k.a.pos.set(x, y, z);
    k.a.yaw = k.a.face = this.yaw = g.yaw;
    const [a, b] = this.cf.homes[1];
    this.teo.a.pos.set(a, this.phys.ground(a, 1.5, b, 0, 'crew'), b);
  },
  /** the question on the screen, while somebody waits for an answer */
  gateShow() {
    const v = this.gateVote();
    let h = '';
    if (v) {
      const who = this.net.room.seats[v.by]?.name || 'Somebody',
        n = `<b>${v.yes.length} of ${v.of}</b>`,
        what = v.say[0].toLowerCase() + v.say.slice(1);
      h = v.mine
        ? `<p>${v.by === this.net.room.slot ? `You asked everybody to ${esc(what)}` : `You said yes`}. ${n} ready</p><div data-k="KeyX"><kbd>X</kbd>${v.by === this.net.room.slot ? 'Never mind' : 'Stay here'}</div>`
        : `<p>${esc(who)} wants everybody to ${esc(what)}. ${n} ready</p><div data-k="KeyE"><kbd>E</kbd>${esc(v.say)}</div><div data-k="KeyX"><kbd>X</kbd>Stay here</div>`;
    }
    this.ui.ask(h);
  },
};
