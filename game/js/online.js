// Multi-device hot-seat multiplayer: room lobby, hybrid local+remote seats, host-authoritative R-I-S-K-Y
// match state, zero-lag local controls for the active thrower, live 15Hz 3D spectating, and crowd reactions.
// Mixed into Game.prototype by game.js, so `this` is the game.
import { THREE } from './render.js';
import { connectRoom, makeRoomCode, cleanRoomCode } from './net.js';
import { PRESETS, presetOf, normalizeLook } from './wardrobe.js';
import { INSPO_BALLS, makeInspoBall, traitOf } from './ball.js';
import { PLACES, TOWNS } from './places.js';
import { newCall } from './loop.js';
import { clamp, damp, angleDiff } from './util.js';
import * as Snd from './audio.js';
import { esc } from './ui.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const AIM = ['Slow', 'Normal', 'Fast'];
const SETS = [
  ['run', 'Run for me'],
  ['cam', 'Follow my ball'],
];
const REACTS = [
  ['🔥', 'Fire!'],
  ['👏', 'Nice!'],
  ['😱', 'Whoa!'],
  ['😂', 'Haha!'],
];

const serializeBall = (b) => ({
  id: b.id,
  name: b.name,
  kind: b.kind,
  col: [...b.col],
  trait: b.trait,
  seed: b.seed,
  from: b.from || '2015 Collection',
  bond: b.bond ?? 40,
  scuffs: (b.scuffs || []).slice(-12),
  house: !!b.house,
});

const hydrateBall = (g, spec) => {
  if (!spec) return null;
  // If it's a real pocket ball owned by this save, reuse the live reference so scuffs/bond stay linked
  if (!spec.house) {
    const own = g.save.balls.find((b) => b.state === 'pocket' && b.id === spec.id);
    if (own) return own;
  }
  const b = {
    ...spec,
    col: [...spec.col],
    scuffs: (spec.scuffs || []).map((s) => ({ ...s })),
    log: [],
    best: 0,
    landed: 0,
    dropped: 0,
    dream: null,
    state: 'pocket',
    house: true,
  };
  b.thumb = g.thumb(b, 128);
  return b;
};

export const Online = {
  isOnline() {
    return !!(this.net?.inMatch && this.match);
  },
  isSpectating() {
    return !!(this.net?.inMatch && this.net.spectating);
  },
  isLocalSeat(p) {
    if (!p || !this.net?.room) return true;
    return p.human ? p.owner === this.net.room.selfId : this.net.isHost;
  },
  localSeatCount() {
    if (!this.net?.room || !this.match) return 1;
    return this.match.players.filter((p) => p.human && p.owner === this.net.room.selfId).length;
  },

  /** Entry screen for Online multi-device hot-seat (Host a room or Join with 4-letter code). */
  openOnlineMenu(prefill = '', errMsg = '') {
    if (this.net?.room && !this.net.inMatch) return this.showOnlineLobby();
    const code = cleanRoomCode(prefill);
    const e = this.openSheet(
      `<div class="online">
        <div class="chips mp-mode">
          <button type="button" data-mode="local">Same screen</button>
          <button type="button" data-mode="online" aria-pressed="true">Online room</button>
        </div>
        <h2>Play across devices</h2>
        <p>Hot-seat R-I-S-K-Y across laptops. Your living room can share one screen while a sibling joins from anywhere — everyone watches each shot live in 3D.</p>
        ${errMsg ? `<p class="on-err">${esc(errMsg)}</p>` : ''}
        <div class="on-cards">
          <div class="on-card">
            <h3>Start a room</h3>
            <p>Pick the street, add everyone on your screen, and share a 4-letter invite link.</p>
            <button type="button" class="hot" data-host>Host online room</button>
          </div>
          <div class="on-card">
            <h3>Join a room</h3>
            <p>Enter the 4-letter code from the host.</p>
            <form class="join-form">
              <input id="room-code" maxlength="8" value="${esc(code)}" placeholder="e.g. CATS" autocomplete="off" spellcheck="false" aria-label="Room code">
              <button type="submit" class="hot">Join room</button>
            </form>
          </div>
        </div>
        <div class="row"><button type="button" class="txt" data-back>Back to title</button></div>
      </div>`,
    );
    e.querySelector('[data-mode="local"]').onclick = () => {
      Snd.sfx.tick();
      this.openQuickMp?.();
    };
    e.querySelector('[data-host]').onclick = () => {
      Snd.sfx.tick();
      this.connectOnlineRoom(makeRoomCode(), true);
    };
    e.querySelector('.join-form').onsubmit = (ev) => {
      ev.preventDefault();
      const c = cleanRoomCode(e.querySelector('#room-code').value);
      if (c.length < 2) return e.querySelector('#room-code').focus();
      Snd.sfx.tick();
      this.connectOnlineRoom(c, false);
    };
    e.querySelector('[data-back]').onclick = () => {
      Snd.sfx.tick();
      this.showTitle?.();
    };
  },

  /** Connect to a room (as host or guest) and open the live shared lobby. */
  async connectOnlineRoom(code, isHost) {
    this.leaveOnlineRoom(false);
    const clean = cleanRoomCode(code);
    const baseLook = normalizeLook(this.save.look);
    const net = {
      game: this,
      room: null,
      code: clean,
      isHost,
      hostId: isHost ? null : null,
      status: 'Connecting...',
      mode: 'connecting',
      town: TOWNS.includes(this.save.at) ? this.save.at : 'valparaiso',
      kids: [],
      localSeats: [
        {
          seatId: 's' + Math.random().toString(36).slice(2, 7),
          name: baseLook.name || 'You',
          lookId: 'mine',
          ballId: this.you.data?.id || INSPO_BALLS[isHost ? 0 : 1].id,
          set: {},
        },
      ],
      remoteSeats: new Map(),
      peers: new Set(),
      inMatch: false,
      spectating: false,
      remote: null,
      remoteCall: null,
      tickT: 0,
      lastCallStr: '',
      seq: 0,
      specYaw: 0.45,
      specPitch: 0.18,
      rebind(g) {
        this.game = g;
      },
    };
    this.net = net;
    this.showOnlineLobby();

    try {
      const room = await connectRoom(clean, {
        onStatus: (text, mode) => {
          net.status = text;
          net.mode = mode;
          if (!net.inMatch && net.game.ui.el.querySelector('.lobby')) net.game.showOnlineLobby();
        },
        onPeerJoin: (peerId) => {
          net.peers.add(peerId);
          net.game.onlineOnPeerJoin(peerId);
        },
        onPeerLeave: (peerId) => {
          net.peers.delete(peerId);
          net.remoteSeats.delete(peerId);
          net.game.onlineOnPeerLeave(peerId);
        },
        onMsg: (type, payload, from) => {
          net.game.onlineHandleMsg(type, payload, from);
        },
      });
      if (this.net !== net) {
        room.close();
        return;
      }
      net.room = room;
      if (isHost) net.hostId = room.selfId;
      for (const pid of room.peers) net.peers.add(pid);
      this.onlineSendSeats();
      if (isHost) this.onlineSendLobby();
      else room.send('hello', { seats: this.onlinePackLocalSeats() });
      if (!net.inMatch) this.showOnlineLobby();
    } catch (err) {
      console.error('Online room connect failed:', err);
      this.net = null;
      this.openOnlineMenu(clean, err.message || 'Could not connect to room.');
    }
  },

  leaveOnlineRoom(goTitle = true) {
    const net = this.net;
    if (!net) return;
    if (net.room) {
      try {
        net.room.close();
      } catch {}
    }
    this.net = null;
    this.ui.spec?.(null);
    if (this.match) this.dropMatch();
    if (goTitle && this.toTitle) this.toTitle();
  },

  onlinePackLocalSeats() {
    const net = this.net;
    if (!net) return [];
    const selfId = net.room?.selfId || 'local';
    return net.localSeats.map((s, i) => {
      const b = this.resolvePlayerBall({ ball: s.ballId }, i);
      const look = !s.lookId || s.lookId === 'mine' ? normalizeLook(this.save.look) : presetOf(s.lookId);
      return {
        seatId: s.seatId,
        owner: selfId,
        name: (s.name || '').trim() || `Player ${i + 1}`,
        look,
        ballSpec: serializeBall(b),
        set: { ...(s.set || {}) },
      };
    });
  },

  onlineSendSeats(to = null) {
    const net = this.net;
    if (!net?.room) return;
    net.room.send('seats', { seats: this.onlinePackLocalSeats() }, to);
  },

  onlineSendLobby(to = null) {
    const net = this.net;
    if (!net?.room || !net.isHost) return;
    net.room.send(
      'lobby',
      {
        hostId: net.room.selfId,
        town: net.town,
        kids: net.kids,
        seats: this.onlinePackLocalSeats(),
      },
      to,
    );
  },

  onlineOnPeerJoin(peerId) {
    const net = this.net;
    if (!net?.room) return;
    this.onlineSendSeats(peerId);
    if (net.isHost) {
      this.onlineSendLobby(peerId);
      // If a match is already running, immediately resync the reconnecting peer!
      if (net.inMatch && this.match) this.onlineBroadcastState(null, peerId);
    }
    if (!net.inMatch && this.ui.el.querySelector('.lobby')) this.showOnlineLobby();
  },

  onlineOnPeerLeave(peerId) {
    const net = this.net;
    if (!net) return;
    if (!net.inMatch && this.ui.el.querySelector('.lobby')) {
      this.showOnlineLobby();
      return;
    }
    if (net.inMatch && this.match) {
      const gone = this.match.players.filter((p) => p.owner === peerId).map((p) => p.name);
      if (gone.length) this.ui.say('Teo', `${gone.join(', ')} disconnected. Rejoin room ${net.code} anytime!`, 4.5);
    }
  },

  /** Render the shared Online Room Lobby sheet. */
  showOnlineLobby() {
    const net = this.net;
    if (!net) return this.openOnlineMenu();
    const lookChoices = ['mine', ...PRESETS.map((q) => q.id)],
      lookLabel = (id) => (!id || id === 'mine' ? normalizeLook(this.save.look).name + ' (Yours)' : presetOf(id).name);
    const localRows = net.localSeats
      .map((s, i) => {
        const b = this.resolvePlayerBall({ ball: s.ballId }, i),
          icon = b?.thumb ? `<img class="bico" src="${b.thumb}" alt="">` : '';
        return `<li data-i="${i}">
          <div class="top">
            <input maxlength="12" value="${esc(s.name)}" placeholder="Player ${i + 1}" aria-label="Name" autocomplete="off">
            ${net.localSeats.length > 1 ? `<button type="button" data-out>Remove</button>` : ''}
          </div>
          <div class="chips">
            <button type="button" data-look>Look: ${esc(lookLabel(s.lookId))}</button>
            <button type="button" class="ball-btn" data-ball>${icon}Ball: ${esc(b?.name || 'Pick')}</button>
            <button type="button" data-speed>Aim: ${AIM[s.set.aim ?? 1]}</button>
            ${SETS.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${!!s.set[k]}">${t}: ${s.set[k] ? 'On' : 'Off'}</button>`).join('')}
          </div>
        </li>`;
      })
      .join('');

    const remoteList = [];
    for (const [devId, seats] of net.remoteSeats.entries()) {
      for (const rs of seats || []) remoteList.push({ ...rs, devId });
    }
    const remoteRows = remoteList.length
      ? remoteList
          .map((rs) => {
            const L = normalizeLook(rs.look),
              thumb = rs.ballSpec ? this.thumb(hydrateBall(this, rs.ballSpec), 72) : '';
            return `<li class="rseat">
              <span class="dots"><i style="background:${L.skin}"></i><i style="background:${L.teeCol}"></i><i style="background:${L.teeAcc}"></i><i style="background:${L.pantsCol}"></i></span>
              <b>${esc(rs.name)}</b>
              <span class="rball">${thumb ? `<img class="bico" src="${thumb}" alt="">` : ''}${esc(rs.ballSpec?.name || '')}</span>
            </li>`;
          })
          .join('')
      : `<li class="rseat empty">Waiting for someone to join with code <b>${esc(net.code)}</b>…</li>`;

    const totalPlayers = net.localSeats.length + remoteList.length + net.kids.length;
    const deviceCount = 1 + net.peers.size;
    /* shared from this computer (share.mjs)? Then the link leads here, and its key opens the private places too */
    const inviteUrl = net.share?.url
      ? `${net.share.url}/?room=${net.code}&key=${net.share.key}`
      : `${location.origin}${location.pathname}?room=${net.code}`;
    if (net.share === undefined) {
      net.share = null;
      fetch('/invite')
        .then((q) => (q.ok ? q.json() : null))
        .then((q) => {
          if (!q?.url) return;
          net.share = q;
          if (!net.inMatch && this.ui.el.querySelector('.lobby')) this.showOnlineLobby();
        })
        .catch(() => {});
    }

    const e = this.openSheet(
      `<div class="lobby lineup">
        <div class="lob-head">
          <div>
            <h2>Online room <span class="room-code">${esc(net.code)}</span></h2>
            <p class="lob-status">${esc(net.status)} · ${deviceCount} device${deviceCount === 1 ? '' : 's'} · ${totalPlayers} player${totalPlayers === 1 ? '' : 's'}</p>
          </div>
          <button type="button" data-copy>Copy invite link</button>
        </div>
        <div class="mp-town">
          <b>Street</b>
          ${
            net.isHost
              ? `<div class="chips">${TOWNS.map(
                  (id) =>
                    `<button type="button" data-town="${id}" aria-pressed="${net.town === id}">${PLACES[id].title}</button>`,
                ).join('')}</div>`
              : `<span class="sl-town">${esc(PLACES[net.town]?.title || 'A private place. Ask the host for the whole invite link')}</span>`
          }
        </div>
        <h3>On this device</h3>
        <ol>${localRows}</ol>
        <div class="row lob-local-act">
          ${net.localSeats.length < 6 ? `<button type="button" data-add>+ Add person on this device</button>` : ''}
          ${
            net.isHost
              ? ['juno', 'teo']
                  .map(
                    (k) =>
                      `<button type="button" data-kid="${k}" aria-pressed="${net.kids.includes(k)}">${this[k].name}: ${net.kids.includes(k) ? 'In' : 'Out'}</button>`,
                  )
                  .join('')
              : ''
          }
        </div>
        <h3>Other devices</h3>
        <ul class="rlist">${remoteRows}</ul>
        <div class="row">
          ${
            net.isHost
              ? `<button type="button" class="hot" data-start ${totalPlayers < 2 ? 'disabled' : ''}>Start match</button>`
              : `<span class="wait-pill">Waiting for host to start the match…</span>`
          }
          <button type="button" class="txt" data-leave>Leave room</button>
        </div>
      </div>`,
    );

    const copyBtn = e.querySelector('[data-copy]');
    copyBtn.onclick = async () => {
      Snd.sfx.tick();
      try {
        await navigator.clipboard.writeText(inviteUrl);
        copyBtn.textContent = 'Link copied!';
        setTimeout(() => (copyBtn.textContent = 'Copy invite link'), 1800);
      } catch {
        prompt('Share this invite link:', inviteUrl);
      }
    };

    e.querySelectorAll('[data-town]').forEach(
      (b) =>
        (b.onclick = () => {
          net.town = b.dataset.town;
          Snd.sfx.tick();
          this.onlineSendLobby();
          this.showOnlineLobby();
        }),
    );

    e.querySelectorAll('li[data-i]').forEach((li) => {
      const i = +li.dataset.i,
        s = net.localSeats[i];
      li.querySelector('input').oninput = (ev) => {
        s.name = ev.target.value;
        this.onlineSendSeats();
      };
      const out = li.querySelector('[data-out]');
      if (out)
        out.onclick = () => {
          net.localSeats.splice(i, 1);
          Snd.sfx.tick();
          this.onlineSendSeats();
          this.showOnlineLobby();
        };
      li.querySelector('[data-look]').onclick = () => {
        const cur = lookChoices.indexOf(s.lookId || 'mine');
        s.lookId = lookChoices[(cur + 1) % lookChoices.length];
        Snd.sfx.tick();
        this.onlineSendSeats();
        this.showOnlineLobby();
      };
      li.querySelector('[data-speed]').onclick = () => {
        s.set.aim = ((s.set.aim ?? 1) + 1) % 3;
        Snd.sfx.tick();
        this.showOnlineLobby();
      };
      li.querySelector('[data-ball]').onclick = () => {
        Snd.sfx.tick();
        this.pickBallFor(i, [], {
          who: s.name || `Player ${i + 1}`,
          curBallId: s.ballId,
          onPick: (ballId) => {
            s.ballId = ballId;
            this.onlineSendSeats();
            this.showOnlineLobby();
          },
          onBack: () => this.showOnlineLobby(),
        });
      };
      for (const [k] of SETS) {
        const btn = li.querySelector(`[data-k="${k}"]`);
        if (btn)
          btn.onclick = () => {
            s.set[k] = !s.set[k];
            Snd.sfx.tick();
            this.showOnlineLobby();
          };
      }
    });

    const add = e.querySelector('[data-add]');
    if (add)
      add.onclick = () => {
        const idx = net.localSeats.length;
        net.localSeats.push({
          seatId: 's' + Math.random().toString(36).slice(2, 7),
          name: '',
          lookId: PRESETS[idx % PRESETS.length].id,
          ballId: INSPO_BALLS[(idx + 2) % INSPO_BALLS.length].id,
          set: {},
        });
        Snd.sfx.tick();
        this.onlineSendSeats();
        this.showOnlineLobby();
      };

    e.querySelectorAll('[data-kid]').forEach(
      (b) =>
        (b.onclick = () => {
          const k = b.dataset.kid;
          net.kids = net.kids.includes(k) ? net.kids.filter((q) => q !== k) : [...net.kids, k];
          Snd.sfx.tick();
          this.onlineSendLobby();
          this.showOnlineLobby();
        }),
    );

    const start = e.querySelector('[data-start]');
    if (start)
      start.onclick = () => {
        Snd.start();
        Snd.sfx.tick();
        this.onlineHostStartMatch();
      };

    e.querySelector('[data-leave]').onclick = () => {
      Snd.sfx.tick();
      this.leaveOnlineRoom(true);
    };
  },

  /** Host assembles the full multi-device lineup, broadcasts match_state, and launches play! */
  async onlineHostStartMatch() {
    const net = this.net;
    if (!net?.isHost) return;
    const hostSeats = this.onlinePackLocalSeats();
    const remoteDevIds = [...net.remoteSeats.keys()].sort();
    const allHumans = [...hostSeats];
    for (const devId of remoteDevIds) {
      for (const rs of net.remoteSeats.get(devId) || []) allHumans.push(rs);
    }
    const players = [
      ...allHumans.map((p) => ({
        seatId: p.seatId,
        name: p.name,
        owner: p.owner,
        human: true,
        letters: 0,
        look: p.look,
        ballSpec: p.ballSpec,
        set: p.set || {},
      })),
      ...net.kids.map((kidId) => ({
        seatId: 'ai-' + kidId,
        kidId,
        name: this[kidId]?.name || kidId,
        owner: 'ai',
        human: false,
        letters: 0,
      })),
    ];
    if (players.length < 2) return;
    net.seq++;
    const state = {
      seq: net.seq,
      town: net.town,
      players,
      setIdx: 0,
      curIdx: 0,
      queueIds: [],
      phase: 'set',
      call: null,
      spot: null,
      worldT: this.phys.now,
      stamp: {
        t: 'Risky Business',
        sub: 'Miss a shot someone else made, take a letter. R-I-S-K-Y and you are out.',
        kind: 'big',
        dur: 3.2,
      },
      intro: true,
    };
    net.room?.send('match_state', state);
    await this.onlineApplyState(state);
  },

  /** Host broadcasts the current authoritative match state after any turn start / letter / win. */
  onlineBroadcastState(stamp = null, to = null, winner = null) {
    const net = this.net,
      m = this.match;
    if (!net?.isHost || !net.room || !m) return;
    net.seq++;
    const state = {
      seq: net.seq,
      town: this.place.name,
      players: m.players.map((p) => ({
        seatId: p.seatId,
        kidId: p.human ? null : p.kid.id,
        name: p.name,
        owner: p.owner,
        human: p.human,
        letters: p.letters,
        look: p.look,
        ballSpec: p.ballSpec || (p.ball ? serializeBall(p.ball) : null),
      })),
      setIdx: m.set,
      curIdx: m.players.indexOf(m.pl),
      queueIds: (m.queue || []).map((q) => q.seatId),
      phase: m.phase,
      call: m.call ? { ...m.call, hits: [...(m.call.hits || [])] } : null,
      spot: m.spot ? { ...m.spot } : null,
      worldT: this.phys.now,
      stamp,
      winnerId: winner?.seatId || null,
    };
    net.room.send('match_state', state, to);
  },

  /** Apply an authoritative match_state snapshot (used on match start, turn transitions, and reconnects). */
  async onlineApplyState(st) {
    const net = this.net;
    if (!net) return;
    if (st.town && !PLACES[st.town])
      return this.openOnlineMenu(
        net.code,
        'This is a private place. Open the whole invite link from the host to get in.',
      );
    // Travel to host's selected street if needed (preserves `net` across Game rebuild!)
    if (st.town && this.place.name !== st.town && this.travelTown) {
      await this.travelTown(st.town);
      const g = net.game;
      if (g !== this) return g.onlineApplyState(st);
    }
    this.ui.sheet('');
    this.mode = 'play';
    this.juno.home = { x: this.cf.homes[0][0], z: this.cf.homes[0][1] };
    this.teo.home = { x: this.cf.homes[1][0], z: this.cf.homes[1][1] };
    this.you.a.look = null;
    this.ui.hud(true);
    net.inMatch = true;
    net.remote = null;
    net.remoteCall = null;
    net.lastCallStr = '';

    // Rebuild or update `this.match`
    const localSeatMap = new Map(net.localSeats.map((s) => [s.seatId, s]));
    const prevBySeat = new Map((this.match?.players || []).map((p) => [p.seatId, p]));
    const P = st.players.map((sp) => {
      const prev = prevBySeat.get(sp.seatId);
      const loc = localSeatMap.get(sp.seatId);
      const kid = sp.human ? this.you : this[sp.kidId];
      const ball = sp.human ? prev?.ball || hydrateBall(this, sp.ballSpec) : kid.data;
      return {
        ...sp,
        kid,
        ball,
        set: loc?.set || prev?.set || {},
      };
    });
    for (const p of P) Object.defineProperty(p, 'st', { get: () => p.kid.st });

    const pl = P[st.curIdx] || P[0];
    const queue = (st.queueIds || []).map((id) => P.find((p) => p.seatId === id)).filter(Boolean);
    this.match = {
      players: P,
      pl,
      cur: pl.kid,
      set: st.setIdx ?? 0,
      phase: st.phase || 'set',
      call: st.call || null,
      spot: st.spot || null,
      queue,
      wait: 0,
      next: null,
      n: 0,
      online: true,
    };

    // Sync street clock so buses / cable cars match
    if (typeof st.worldT === 'number') {
      this.phys.now = st.worldT;
      this.world.t = st.worldT;
    }

    // Chalk X
    if (st.spot) {
      this.world.x.position.set(st.spot.x, st.spot.y + 0.015, st.spot.z);
      this.world.x.visible = true;
    } else {
      this.world.x.visible = false;
    }

    // Dress & equip active human player across ALL devices!
    if (pl.human) {
      this.me.name = pl.name;
      if (pl.look) this.applyLook(pl.look, false);
      if (pl.ball && this.you.data !== pl.ball) {
        if (!pl.ball.thumb) pl.ball.thumb = this.thumb(pl.ball);
        this.you.equip(pl.ball);
        this.you.a.hold = 1;
      }
      this.you.st = 'hand';
      this.you.sim = null;
      this.you.join = null;
      this.you.a.meet = null;
      this.you.ball.visible = true;
      this.you.a.hold = 1;
      this.you.call = st.phase === 'copy' && st.call ? { ...st.call } : null;
      this.call = this.you.call;
    }

    this.editing = false;
    this.keys = {};
    this.cancel();
    this.drawScore();

    if (st.winnerId) {
      const w = P.find((p) => p.seatId === st.winnerId) || P[0];
      net.spectating = false;
      this.ui.spec?.(null);
      if (!net.isHost) this.endMatch(w);
      return;
    }

    const mine = this.isLocalSeat(pl);
    net.spectating = !mine;

    if (st.stamp) {
      this.ui.stamp(st.stamp.t, st.stamp.sub || '', st.stamp.kind || 'good', st.stamp.dur || 2.5);
    } else if (!st.intro) {
      this.onlineShowTurnStamp(pl);
    }

    if (st.intro && net.isHost) {
      this.match.wait = 2.4;
      this.match.next = () => this.beginSet(0);
    } else if (!pl.human && net.isHost) {
      this.aiTurn(pl.kid);
    }

    this.onlineUpdateSpecBar();
  },

  /** Update the spectator bar (visible only while watching a remote player's turn). */
  onlineUpdateSpecBar() {
    const net = this.net,
      m = this.match;
    if (!net?.inMatch || !net.spectating || !m) {
      this.ui.spec?.(null);
      return;
    }
    const phaseText = m.phase === 'set' ? 'Setting the shot' : 'Matching from the X';
    this.ui.spec?.({ who: m.pl.name, phase: phaseText, reacts: REACTS }, (emoji) => this.onlineSendReact(emoji));
  },

  onlineSendReact(emoji) {
    const net = this.net;
    if (!net?.room) return;
    const from = net.localSeats[0]?.name || 'Friend';
    this.onlineShowReact(emoji, from);
    net.room.send('evt', { k: 'react', emoji, from });
  },

  onlineShowReact(emoji, from) {
    const k = this.match?.cur || this.you,
      a = k.a;
    Snd.sfx.tick();
    this.fx.pop(V(a.pos.x + (Math.random() - 0.5) * 0.7, a.pos.y + 2.25, a.pos.z), `${emoji} ${from}`, 'gold');
  },

  /** Compute a personalized turn banner for this device (Your call / Pass controls / Watching...). */
  onlineShowTurnStamp(p) {
    const m = this.match;
    if (!m || !p) return;
    const mine = this.isLocalSeat(p),
      multiLocal = this.localSeatCount() > 1;
    if (p.human) {
      const title = mine
        ? m.phase === 'set'
          ? multiLocal
            ? `${p.name}'s call`
            : 'Your call'
          : multiLocal
            ? `${p.name}'s turn`
            : 'Your turn'
        : `${p.name} is up`;
      const sub =
        m.phase === 'set'
          ? mine
            ? multiLocal
              ? `Pass controls to ${p.name} · Press C to call`
              : 'Press C and say what you are going to do'
            : `Watching ${p.name} call a shot`
          : mine
            ? multiLocal
              ? `Pass controls to ${p.name} · Match it from the X`
              : 'Match it from the X'
            : `Watching ${p.name} try to match it`;
      this.ui.stamp(title, sub, mine ? 'good' : 'big', 2.5);
    } else {
      this.ui.stamp(`${p.name}'s turn`, m.phase === 'set' ? 'Scouting a shot' : 'Trying to match it', 'good', 2.0);
    }
  },

  /** Called by match.js turn(p) when running in an online match. */
  onlineOnTurn(p) {
    const net = this.net,
      m = this.match;
    if (!net?.inMatch || !m) return;
    const mine = this.isLocalSeat(p);
    net.spectating = !mine;
    net.remote = null;
    net.remoteCall = null;
    net.lastCallStr = '';
    if (p.human) {
      this.me.name = p.name;
      if (p.look) this.applyLook(p.look, false);
      if (p.ball && this.you.data !== p.ball) {
        if (!p.ball.thumb) p.ball.thumb = this.thumb(p.ball);
        this.you.equip(p.ball);
      }
      this.you.st = 'hand';
      this.you.sim = null;
      this.you.join = null;
      this.you.a.meet = null;
      this.you.ball.visible = !!this.you.data;
      this.you.a.hold = 1;
      m.pass = false;
    }
    this.onlineShowTurnStamp(p);
    this.onlineUpdateSpecBar();
    if (net.isHost) this.onlineBroadcastState(null);
  },

  /** Active thrower broadcasts launch event so spectators see the throw & ball immediately. */
  onlineOnRelease(k, back) {
    const net = this.net;
    if (!net?.inMatch || net.spectating || !net.room || this.match?.cur !== k) return;
    const s = k.sim;
    net.room.send('evt', {
      k: 'throw',
      kid: k.id,
      back: !!back,
      wt: this.phys.now,
      sim: s ? { x: s.x, y: s.y, z: s.z, vx: s.vx, vy: s.vy, vz: s.vz, wx: s.wx, wy: s.wy, wz: s.wz, r: s.r } : null,
    });
  },

  /** Active thrower broadcasts surface bounce events for spectator sound & hit puffs. */
  onlineOnHit(k, e) {
    const net = this.net;
    if (!net?.inMatch || net.spectating || !net.room || this.match?.cur !== k || e.v < 1.0) return;
    net.room.send('evt', {
      k: 'hit',
      x: +e.x.toFixed(3),
      y: +e.y.toFixed(3),
      z: +e.z.toFixed(3),
      v: +e.v.toFixed(2),
      tone: e.tone,
      s: e.p && this.surf(e.p).call ? e.p : e.s,
    });
  },

  /** Called by catching.js result() on the active thrower's device. Returns true if handled remotely (guest). */
  onlineOnResult(k, ok, why, called, did) {
    const net = this.net,
      m = this.match;
    if (!net?.inMatch || !m || m.cur !== k) return false;
    net.room?.send('evt', {
      k: 'outcome',
      ok: !!ok,
      who: m.pl.name,
      why,
      good: !!(called ? ok : false),
    });
    if (!net.isHost) {
      // Guest reports authoritative turn outcome to Host, who advances the match and broadcasts next state
      net.room?.send(
        'turn_result',
        {
          seatId: m.pl.seatId,
          ok: !!ok,
          why,
          call: called ? { ...called, hits: [...(called.hits || [])] } : null,
          spot: k.from ? { x: k.from.x, y: k.from.y, z: k.from.z } : null,
        },
        net.hostId,
      );
      k.call = null;
      if (k.human) this.call = null;
      return true;
    }
    return false;
  },

  onlineOnMatchEnd(winner) {
    const net = this.net;
    if (!net) return;
    net.inMatch = false;
    net.spectating = false;
    this.ui.spec?.(null);
    if (net.isHost && net.room && winner) {
      net.room.send('match_end', { winnerId: winner.seatId, winnerName: winner.name });
    }
  },

  /** Handle every incoming network message (lobby + live match). */
  onlineHandleMsg(type, p, from) {
    const net = this.net;
    if (!net) return;
    if (type === 'hello' || type === 'seats') {
      if (Array.isArray(p?.seats)) net.remoteSeats.set(from, p.seats);
      if (net.isHost && type === 'hello') {
        this.onlineSendLobby(from);
        if (net.inMatch && this.match) this.onlineBroadcastState(null, from);
      }
      if (!net.inMatch && this.ui.el.querySelector('.lobby')) this.showOnlineLobby();
      return;
    }
    if (type === 'lobby' && !net.isHost) {
      net.hostId = p.hostId || from;
      if (p.town) net.town = p.town;
      if (Array.isArray(p.kids)) net.kids = p.kids;
      if (Array.isArray(p.seats)) net.remoteSeats.set(from, p.seats);
      if (!net.inMatch && this.ui.el.querySelector('.lobby')) this.showOnlineLobby();
      return;
    }
    if (type === 'match_state' && !net.isHost) {
      if (p.seq && p.seq <= (net.lastSeq || 0)) return;
      net.lastSeq = p.seq || 0;
      net.hostId = from;
      this.onlineApplyState(p);
      return;
    }
    if (type === 'match_end' && !net.isHost) {
      if (this.match) {
        const w = this.match.players.find((q) => q.seatId === p.winnerId) || { name: p.winnerName, human: true };
        net.inMatch = false;
        net.spectating = false;
        this.ui.spec?.(null);
        this.endMatch(w);
      }
      return;
    }
    if (type === 'turn_result' && net.isHost && net.inMatch && this.match) {
      const m = this.match;
      if (m.pl?.seatId !== p.seatId) return;
      const k = m.cur;
      if (p.call) m.call = p.call;
      if (p.spot) k.from = { ...p.spot, sim: null };
      k.call = null;
      this.call = null;
      m.wait = p.ok ? 1.6 : 1.8;
      m.next = () => {
        this.turnOver(k, !!p.ok, p.call);
        // Broadcast updated letter count / next turn / winner if turnOver didn't already call turn()
        if (this.match && this.match.wait > 0 && !this.match.pl) return;
        if (this.match && !p.ok && m.phase === 'copy') {
          this.onlineBroadcastState({
            t: 'RISKY'.slice(0, m.pl.letters),
            sub: `${m.pl.name} takes a letter`,
            kind: 'bad',
            dur: 2.2,
          });
        }
      };
      return;
    }
    if (type === 'call_sync' && net.inMatch && net.spectating) {
      net.remoteCall = { editing: !!p.editing, call: p.call || null };
      if (p.call && this.match) this.match.call = p.call;
      return;
    }
    if (type === 'tick' && net.inMatch && net.spectating) {
      net.remote = p;
      return;
    }
    if (type === 'evt' && net.inMatch) {
      if (p.k === 'react') {
        this.onlineShowReact(p.emoji, p.from);
        return;
      }
      if (!net.spectating) return;
      const k = this.match?.cur;
      if (!k) return;
      if (p.k === 'throw') {
        k.a.back = p.back ? 1 : 0;
        k.a.throwNow();
        k.st = 'fly';
        k.a.hold = 0;
        k.ball.visible = true;
        if (p.sim) {
          k.sim = { ...p.sim, spec: k.spec?.() };
          k.ball.position.set(p.sim.x, p.sim.y, p.sim.z);
          Snd.sfx.throw(clamp(Math.hypot(p.sim.vx, p.sim.vy, p.sim.vz) / 17));
        }
      } else if (p.k === 'hit') {
        Snd.bounce(p.tone || 'stone', p.v || 4, 0.032, 4, 0);
        const pos = V(p.x, p.y, p.z);
        this.fx.puff(pos, V(0, 1, 0), 4, 0.3, '#ffffff', 0.25);
        if (p.s && p.s !== 'ground') {
          const lbl = this.surf(p.s).label;
          if (lbl && lbl !== 'something') this.fx.pop(V(p.x, p.y + 0.25, p.z), lbl, p.s.includes('.') ? 'part' : '');
        }
      } else if (p.k === 'outcome') {
        if (p.ok) {
          k.a.emote('big', 1.4);
          Snd.sfx.land(6);
          this.ui.stamp(`${p.who} landed it!`, '', 'good', 1.7);
        } else {
          k.a.emote('bail', 1.2);
          Snd.sfx.bail();
          this.ui.stamp(`${p.who} missed!`, '', 'bad', 1.7);
        }
      }
    }
  },

  /** Per-frame networking pump: streams active turn at ~15Hz OR smoothly interpolates spectated player at 60Hz. */
  onlineStep(dt, rdt) {
    const net = this.net,
      m = this.match;
    if (!net?.inMatch || !m || !net.room) return;
    const k = m.cur;
    if (!k) return;

    if (!net.spectating) {
      // Broadcast call edits immediately whenever the call changes
      const callStr = JSON.stringify([!!this.editing, this.call]);
      if (callStr !== net.lastCallStr) {
        net.lastCallStr = callStr;
        net.room.send('call_sync', { editing: !!this.editing, call: this.call });
      }
      // Stream compact 15 Hz pose + ball state
      net.tickT += rdt;
      if (net.tickT >= 0.065) {
        net.tickT = 0;
        const a = k.a,
          b = k.ball.position,
          s = k.sim;
        net.room.send('tick', {
          wt: +this.phys.now.toFixed(2),
          x: +a.pos.x.toFixed(3),
          y: +a.pos.y.toFixed(3),
          z: +a.pos.z.toFixed(3),
          vx: +a.vel.x.toFixed(2),
          vy: +(k.jv || 0).toFixed(2),
          vz: +a.vel.z.toFixed(2),
          yaw: +a.yaw.toFixed(3),
          face: +a.face.toFixed(3),
          w: +a.wind.toFixed(2),
          bk: +a.back.toFixed(2),
          h: +a.hold.toFixed(2),
          cr: +a.crouch.toFixed(2),
          st: k.st,
          b:
            k.st === 'fly' || k.st === 'loose'
              ? [
                  +b.x.toFixed(3),
                  +b.y.toFixed(3),
                  +b.z.toFixed(3),
                  +(s?.vx || 0).toFixed(2),
                  +(s?.vy || 0).toFixed(2),
                  +(s?.vz || 0).toFixed(2),
                ]
              : null,
        });
      }
    } else {
      // Spectating a remote player: smoothly interpolate their Actor & Ball locally at 60 FPS!
      const r = net.remote;
      if (r) {
        const a = k.a,
          g = 1 - Math.exp(-14 * dt);
        if (Math.hypot(r.x - a.pos.x, r.z - a.pos.z) > 4) a.pos.set(r.x, r.y, r.z);
        else {
          a.pos.x += (r.x - a.pos.x) * g;
          a.pos.y += (r.y - a.pos.y) * g;
          a.pos.z += (r.z - a.pos.z) * g;
        }
        a.vel.set(r.vx, 0, r.vz);
        a.yaw += angleDiff(a.yaw, r.yaw) * g;
        a.face += angleDiff(a.face, r.face) * g;
        a.heading = a.face;
        a.wind = damp(a.wind, r.w, 16, dt);
        a.back = damp(a.back, r.bk, 16, dt);
        a.hold = r.h;
        a.crouch = damp(a.crouch, r.cr, 14, dt);
        a.gy = this.phys.ground(a.pos.x, a.pos.y + 0.5, a.pos.z, this.phys.now, 'crew');
        k.st = r.st || 'hand';
        if (r.b && (k.st === 'fly' || k.st === 'loose')) {
          k.ball.visible = true;
          const bp = k.ball.position;
          if (Math.hypot(r.b[0] - bp.x, r.b[2] - bp.z) > 4) bp.set(r.b[0], r.b[1], r.b[2]);
          else {
            bp.x += (r.b[0] - bp.x) * (1 - Math.exp(-20 * dt)) + r.b[3] * dt * 0.35;
            bp.y += (r.b[1] - bp.y) * (1 - Math.exp(-20 * dt)) + r.b[4] * dt * 0.35;
            bp.z += (r.b[2] - bp.z) * (1 - Math.exp(-20 * dt)) + r.b[5] * dt * 0.35;
          }
          a.look = bp;
        } else if (k.st === 'hand') {
          k.ball.visible = !!k.data;
          k.ball.position.copy(a.hand);
          a.look = null;
        }
        // Gently keep world clock aligned to thrower's street props
        if (typeof r.wt === 'number' && Math.abs(r.wt - this.phys.now) < 3) {
          this.phys.now += (r.wt - this.phys.now) * Math.min(1, dt * 1.5);
        }
      }
      // Show live remote call card
      const rc = net.remoteCall;
      if (rc?.call && (rc.call.hits?.length || rc.call.into || rc.editing)) {
        this.ui.call(rc.call, this.phys.surf, { who: m.pl.name, edit: false, match: true });
      } else if (m.call && m.phase === 'copy') {
        this.ui.call(m.call, this.phys.surf, { who: m.pl.name, edit: false, match: true });
      } else {
        this.ui.call(null);
      }
    }
  },
};
