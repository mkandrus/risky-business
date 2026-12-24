// Everybody in a room picks at the same time, on the select screen. This stands between the room (net/lobby.js) and the screen (stage.js):
// it sends where you are looking, shows where the others are, and takes care of who you are when the game starts.
// Two people may pick the same person.
//
//   const t = new Table(lobby)      also puts the pages of ui/lobby.js in the place of lobby.draw
//   t.draw(state)     whenever something changed in the room. Opens the screen if it is not there
//   t.close()         put it away, still in the room
//   t.take()          the game starts: you are whoever you were looking at
//   t.end()           the room is gone
import { openSelect, openMaker, faces } from './stage.js';
import { rooms } from './lobby.js';
import { find } from '../net/cast.js';
const EVERY = 110; // ms. Flicking through the list is faster than anybody can follow, and a room only takes so many messages
export class Table {
  constructor(lobby) {
    this.lobby = lobby;
    this.S = null;
    this.was = null; // who you were before the room. Looking at somebody is not picking them
    this.mate = 0; // whose character is being picked: 0 is you, the others sit beside you
    this.asked = ''; // the code we are joining with, for "Join again"
    const s = () => lobby.s;
    // built when it is first shown: lobby.act is not there yet
    this.pages = () =>
      rooms({
        act: lobby.act,
        join: (code) => ((this.asked = code), lobby.act.join(code)),
        lastCode: () => this.asked,
        forget: () => ((s().error = ''), lobby.redraw()),
        pickFor: (i) => {
          if (!i) return lobby.act.desk(false);
          this.mate = i;
          lobby.redraw();
        },
        pictures: (ids, got) => {
          this.stop?.();
          const l = ids.map((id) => [id, find(id)]).filter(([, p]) => p?.look?.wear);
          this.stop = faces(lobby.game(), [...new Set(l.map(([, p]) => p))], (p, make) => l.forEach(([id, q]) => q === p && got(id, make))); // prettier-ignore
        },
      });
    lobby.draw = (state) => this.show(state);
  }
  /** whatever the room looks like now */
  show(s) {
    // a room takes as many as there can be
    const all = s.sizes?.at(-1)?.id;
    if (s.hosting && s.size !== all && this.grown !== this.lobby.room) {
      this.grown = this.lobby.room;
      this.lobby.act.size(all);
      s = this.lobby.state();
    }
    if (s.code && s.screen === 'table') this.asked = s.code;
    const waiting = s.can && s.screen === 'table' && s.phase === 'lobby';
    if (!waiting || !s.here[this.mate]) this.mate = 0;
    if (this.mate) return this.other(s.here[this.mate]);
    this.away?.close();
    this.away = null;
    if (waiting && !this.lobby.desk) return this.stop?.(), this.draw(s);
    this.close();
    const g = this.lobby.game();
    if (!g.ui.open && g.mode === 'play') {
      document.exitPointerLock?.();
      g.keys = {};
      g.cancel();
    }
    (this.page ||= this.pages()).draw(g.ui, s);
  }
  /** the same screen for somebody who sits beside you. Nobody online sees them looking around */
  other({ i, pick }) {
    if (this.away || this.opening) return;
    this.stop?.();
    this.close();
    this.opening = true;
    const done = () => {
      this.mate = 0;
      this.lobby.redraw();
    };
    this.away = openSelect(this.lobby.game(), {
      table: {
        who: pick,
        onLook() {},
        onPick: (p) => {
          this.lobby.act.person(i, { pick: p.id });
          setTimeout(done, 1500);
        },
        onBack: done,
      },
    });
    this.opening = false;
  }
  draw(s) {
    const g = this.lobby.game(),
      act = this.lobby.act,
      room = this.view(s);
    if (this.opening || this.making) return; // the new screen already tells us who it shows
    if (!this.S) {
      this.opening = true;
      this.was ??= { who: g.save.who };
      this.S = openSelect(g, {
        table: {
          room,
          onLook: (p) => this.look(p.id),
          onPick: (p) => {
            this.look(p.id, true);
            act.lock(true);
          },
          onChange: () => act.lock(false),
          onStart: () => act.start(),
          onRoom: () => act.desk(true),
          onCopy: () => act.copy(),
          onMake: () => this.make(),
        },
      });
      this.opening = false;
      this.look(this.S.person.id, true);
    }
    this.S?.set({ room: this.view(this.lobby.state()) });
  }
  /** somebody of your own, while the others look around. Back on the list you stand there as them */
  make() {
    const g = this.lobby.game();
    this.S = null;
    this.making = openMaker(g, {
      room: true,
      done: (p) => {
        this.making = null;
        if (p) g.save.who = p.id;
        this.lobby.redraw();
      },
    });
  }
  view(s) {
    return {
      code: s.code,
      hosting: s.hosting,
      ready: s.ready,
      note: s.error || (s.busy && s.busy + '...') || this.news(s.notes.at(-1)),
      people: s.seats.map(({ slot, name, color, pick, ready, here, me }) => ({ slot, name, color, who: pick, ready, here, me })), // prettier-ignore
    };
  }
  /** who came and who left, for a few seconds */
  news(t = '') {
    if (t !== this.heard) {
      this.heard = t;
      this.until = performance.now() + 4000;
      if (t) setTimeout(() => this.lobby.redraw(), 4100);
    }
    return performance.now() < this.until ? t : '';
  }
  /** tell the room, at most once every EVERY ms, and always the last one */
  look(id, now) {
    this.next = id;
    if (!now && this.timer) return;
    const wait = now ? 0 : EVERY - (performance.now() - (this.sent || 0));
    clearTimeout(this.timer);
    this.timer = 0;
    if (wait <= 0) return this.send();
    this.timer = setTimeout(() => {
      this.timer = 0;
      this.send();
    }, wait);
  }
  send() {
    if (!this.next || !this.lobby.room || this.opening) return;
    this.sent = performance.now();
    const id = this.next;
    this.next = null;
    this.lobby.act.pick(id);
  }
  close() {
    this.stop?.();
    this.away?.close();
    this.away = null;
    this.making?.close();
    this.making = null;
    const S = this.S;
    if (!S) return;
    this.S = null;
    S.close();
  }
  take() {
    if (this.next) this.look(this.next, true);
    this.close();
    this.lobby.game().youAre();
    this.was = null;
  }
  end() {
    clearTimeout(this.timer);
    this.timer = 0;
    this.next = null;
    this.close();
    if (!this.was) return;
    const g = this.lobby.game();
    g.save.who = this.was.who;
    if (!g.net) g.youAre();
    g.persist();
    this.was = null;
  }
}
