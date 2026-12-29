// Overhead markers, floating <q> speech slips, temporary wayfinder edge-arrows, and top-left Town Progress Pips.
// Independent of transit's #heads overlay. Auto-hides during charging, flight, editing, sheets, transit, or online play.
import { THREE } from '../render.js';
import { esc } from '../ui/el.js';
import { PLACES } from '../places.js';
import { standBallsFor, standUnlocked, standPrice } from '../balls/stand-balls.js';
import { pendingLevel } from '../balls/perks.js';
import { ROSTER, rosterFor, townState, townProgress, isDone, BOSS_OBJECTIVES } from './roster.js';

const MODE_LABEL = {
  jam: 'Tape Jam',
  catch: 'Catch',
  top: 'Top Shot',
  dare: 'Dare',
};

export class AdventureMarkers {
  constructor(game) {
    this.g = game;
    this.v = new THREE.Vector3();
    this.tags = new Map();
    this.slips = new Map();
    this.pingTarget = null;
    this.t = 0;
    this._pipsKey = '';

    document.querySelector('#adv-heads')?.remove();
    document.querySelector('#adv-pips')?.remove();

    const hud = document.querySelector('#hud');
    if (!hud) return;

    this.el = document.createElement('div');
    this.el.id = 'adv-heads';
    hud.prepend(this.el);

    this.pipsEl = document.createElement('button');
    this.pipsEl.id = 'adv-pips';
    this.pipsEl.type = 'button';
    this.pipsEl.setAttribute('aria-label', 'Open Town Journal');
    this.pipsEl.onclick = () => {
      if (this.g.mode === 'play' && !this.g.ui.open) this.g.journal('town');
    };
    hud.append(this.pipsEl);
  }

  destroy() {
    this.el?.remove();
    this.pipsEl?.remove();
    this.tags.clear();
  }

  /** point a temporary 10s wayfinder edge-arrow at 'stand', 'boss', a challenger id, or { id, label, pos } */
  ping(target, sec = 10) {
    if (!target) {
      this.pingTarget = null;
      return;
    }
    const id = typeof target === 'string' ? target : target.id;
    this.pingTarget = {
      id,
      custom: typeof target === 'object' ? target : null,
      until: this.t + sec,
    };
  }

  /** display a floating 1-2 line <q> speech slip over 'stand', 'boss', or a challenger id/localId */
  say(id, text, sec = 3.6) {
    if (!id || !text) return;
    this.slips.set(id, { text: String(text), until: this.t + sec });
  }

  /** resolve world position for a localId / fallbackLocalId (live NPC position if spawned, else fallback [x, y, z]) */
  _posForLocal(localId, fallback, fallbackLocalId) {
    const locals = this.g.locals?.list || [];
    for (const lid of [localId, fallbackLocalId]) {
      if (!lid) continue;
      const hit = locals.find((p) => p.d?.id === lid && !p.away);
      if (hit) {
        const h = (hit.d.sits ? 1.45 : (hit.d.wear?.body?.height || 1.72) + 0.16) + 0.12;
        return { x: hit.pos.x, y: hit.pos.y + h, z: hit.pos.z };
      }
    }
    if (fallback) {
      const y = this.g.phys?.ground
        ? this.g.phys.ground(fallback[0], fallback[1] + 1.5, fallback[2], 0, 'feet')
        : fallback[1];
      const gy = Number.isFinite(y) && Math.abs(y - fallback[1]) < 4 ? y : fallback[1];
      return { x: fallback[0], y: gy + 1.9, z: fallback[2] };
    }
    return null;
  }

  /** collect all active overhead marker entries for the current town */
  _entries() {
    const g = this.g;
    const townId = g.placeId;
    const roster = rosterFor(g.place?.name || townId);
    if (!roster) return [];
    const st = townState(g.save, townId);
    const prog = townProgress(g.save, townId);
    const out = [];

    // 1. Ball Stand
    const sp = g.world?.adventureProps?.standPos?.();
    const standAt =
      sp || (roster.stand ? { x: roster.stand.at[0], y: roster.stand.at[1], z: roster.stand.at[2] } : null);
    if (standAt) {
      const balls = standBallsFor(townId);
      const hasNew = balls.some((b) => standUnlocked(g.save, b) && standPrice(g.save, b) === 0);
      out.push({
        id: 'stand',
        kind: 'stand',
        name: roster.stand.name,
        tag: hasNew ? 'NEW' : 'Stand',
        hot: hasNew,
        pos: { x: standAt.x, y: standAt.y + 2.85, z: standAt.z },
        prio: hasNew ? 1 : 3,
      });
    }

    // 2. Challengers (show unfinished, or pinged/speaking)
    for (const ch of roster.challengers || []) {
      const done = isDone(st.challenges[ch.id]);
      const pinged = this.pingTarget?.id === ch.id && this.pingTarget.until > this.t;
      const speaking =
        (this.slips.get(ch.id)?.until || 0) > this.t || (this.slips.get(ch.localId)?.until || 0) > this.t;
      if (done && !pinged && !speaking) continue;
      const pos = this._posForLocal(ch.localId, ch.at, ch.fallbackLocalId);
      if (!pos) continue;
      out.push({
        id: ch.id,
        localId: ch.localId,
        kind: 'challenger',
        mode: ch.mode,
        name: ch.name,
        tag: done ? 'Done' : MODE_LABEL[ch.mode] || 'Challenge',
        hot: false,
        done,
        pos,
        prio: 2,
      });
    }

    // 3. Town Boss — only appears once all of the location's challenges are completed
    const boss = roster.boss;
    if (boss && (prog.bossReady || prog.bossBeaten)) {
      const pos = this._posForLocal(boss.localId, boss.at, boss.fallbackLocalId);
      if (pos) {
        const beaten = prog.bossBeaten;
        const ready = prog.bossReady && !beaten;
        const tag = beaten ? '★' : '♛ BOSS';
        out.push({
          id: 'boss',
          localId: boss.localId,
          kind: 'boss',
          name: boss.name,
          tag,
          hot: ready,
          beaten,
          locked: false,
          pos,
          prio: ready ? 1 : 4,
        });
      }
    }

    // 4. Optional custom ping target (e.g., a secret prop)
    if (
      this.pingTarget?.custom?.pos &&
      this.pingTarget.until > this.t &&
      !out.some((q) => q.id === this.pingTarget.id)
    ) {
      const c = this.pingTarget.custom;
      out.push({
        id: c.id,
        kind: 'ping',
        name: c.label || 'Target',
        tag: 'Guide',
        hot: true,
        pos: c.pos,
        prio: 0,
      });
    }

    return out;
  }

  _updatePips(hidden) {
    if (!this.pipsEl) return;
    if (hidden) {
      if (this._pipsKey !== 'off') {
        this._pipsKey = 'off';
        this.pipsEl.style.display = 'none';
      }
      return;
    }
    const g = this.g;
    const townId = g.placeId;
    const prog = townProgress(g.save, townId);
    const title = PLACES[g.place?.name]?.title || PLACES[townId]?.title || townId;
    const balls = standBallsFor(townId);
    const hasStandNew = balls.some((b) => standUnlocked(g.save, b) && standPrice(g.save, b) === 0);
    const lvlUp = g.you?.data && pendingLevel(g.you.data) > 0;

    const key = [
      g.place?.name || townId,
      prog.challengesDone,
      prog.challengesTotal,
      prog.secretsDone,
      prog.secretsTotal,
      prog.bossBeaten ? 2 : prog.bossReady ? 1 : 0,
      hasStandNew ? 1 : 0,
      lvlUp ? 1 : 0,
    ].join('|');

    if (this._pipsKey === key) return;
    this._pipsKey = key;
    this.pipsEl.style.display = '';

    const chPips = Array.from(
      { length: prog.challengesTotal },
      (_, i) => `<i class="p-ch${i < prog.challengesDone ? ' on' : ''}">◆</i>`,
    ).join('');
    const secPips = Array.from(
      { length: prog.secretsTotal },
      (_, i) => `<i class="p-sec${i < prog.secretsDone ? ' on' : ''}">✦</i>`,
    ).join('');
    const bossCls = prog.bossBeaten ? ' on' : prog.bossReady ? ' ready' : '';

    this.pipsEl.innerHTML = `<span class="p-town">${esc(title)}</span><span class="p-grp" title="Challenges">${chPips}</span><span class="p-grp" title="Secrets">${secPips}</span><i class="p-boss${bossCls}" title="Town Boss">♛</i>${hasStandNew ? '<b class="p-new">NEW</b>' : ''}${lvlUp ? '<b class="p-lvl">LVL UP</b>' : ''}`;
  }

  update(dt) {
    if (!this.el) return;
    this.t += dt || 0;
    const g = this.g;
    const townId = g.placeId;
    const inTown = !!ROSTER[townId];

    const hideAll =
      !inTown ||
      g.mode !== 'play' ||
      !!g.transit ||
      !!g.terminal ||
      !!g.editing ||
      g.charge >= 0 ||
      !!g.ui?.open ||
      g.me?.st === 'fly' ||
      !!g.net ||
      !!g.sneak ||
      !!g.match ||
      !!g.run ||
      !!g.advModeActive?.() ||
      !!g.save?.free;

    this._updatePips(hideAll);

    if (hideAll) {
      if (this.el.style.display !== 'none') this.el.style.display = 'none';
      return;
    }
    if (this.el.style.display === 'none') this.el.style.display = '';

    if (this.pingTarget && this.pingTarget.until <= this.t) this.pingTarget = null;
    for (const [k, s] of this.slips) if (s.until <= this.t) this.slips.delete(k);

    const entries = this._entries();
    const keepIds = new Set(entries.map((q) => q.id));
    for (const [id, node] of this.tags) {
      if (!keepIds.has(id)) {
        node.remove();
        this.tags.delete(id);
      }
    }

    const me = g.me?.a?.pos || { x: 0, y: 0, z: 0 };
    const W = g.ui.W || innerWidth;
    const H = g.ui.H || innerHeight;

    // compute distances and sort by priority so important markers reserve screen space first
    for (const q of entries) {
      q.dist = Math.hypot(q.pos.x - me.x, q.pos.y - me.y, q.pos.z - me.z);
      const slip = this.slips.get(q.id) || (q.localId && this.slips.get(q.localId));
      q.says = slip && slip.until > this.t ? slip.text : '';
      q.pinged = this.pingTarget?.id === q.id && this.pingTarget.until > this.t;
    }
    entries.sort((a, b) => {
      const ra = a.pinged ? -2 : a.says ? -1 : a.prio;
      const rb = b.pinged ? -2 : b.says ? -1 : b.prio;
      return ra !== rb ? ra - rb : a.dist - b.dist;
    });

    // reserve top-left for #adv-pips. On a phone it is in the second row, under the menu button and the ball (touch.css)
    const taken = [document.body.classList.contains('touch') ? [0, 0, 330, 98] : [12, 10, 320, 56]];

    const cam = g.R.cam.position;
    const isVisible = (pos, skip) => {
      if (!g.phys?.ray) return true;
      const dx = pos.x - cam.x,
        dy = pos.y - 0.35 - cam.y,
        dz = pos.z - cam.z,
        l = Math.hypot(dx, dy, dz);
      if (l < 1.5) return true;
      const hit = g.phys.ray(cam.x, cam.y, cam.z, dx / l, dy / l, dz / l, l, g.phys.now, 0, skip);
      return hit >= l - 0.9;
    };

    for (const q of entries) {
      let node = this.tags.get(q.id);
      if (!node) {
        node = document.createElement('div');
        this.el.append(node);
        this.tags.set(q.id, node);
      }

      const maxDist = q.pinged || q.says ? 999 : q.beaten ? 8 : q.hot ? 16 : q.kind === 'stand' ? 10 : 11;
      if (q.dist > maxDist) {
        node.style.display = 'none';
        continue;
      }

      const u = g.R.project(this.v.set(q.pos.x, q.pos.y, q.pos.z));
      const off = u.behind || u.x < 0.04 || u.x > 0.96 || u.y < 0.05 || u.y > 0.92;
      if (off && !q.pinged) {
        node.style.display = 'none';
        continue;
      }

      // Never show markers through solid walls, buildings, or fences unless explicitly pinged via Guide
      if (!q.pinged && !off) {
        const skip = q.localId ? 'lo_' + q.localId : q.kind === 'stand' ? 'adv_stand' : 'crew';
        if (!isVisible(q.pos, skip)) {
          node.style.display = 'none';
          continue;
        }
      }

      let x = u.x,
        y = u.y,
        side = '';
      if (off && q.pinged) {
        const right = u.behind ? u.x < 0.5 : u.x > 0.5;
        side = right ? 'r' : 'l';
        x = right ? 0.985 : 0.015;
        y = Math.min(0.78, Math.max(0.24, u.behind ? 0.5 : u.y));
      }

      const w = Math.min(240, Math.max((q.name.length + q.tag.length) * 7.5 + 34, Math.min(q.says.length, 28) * 8));
      const tall = q.says ? 68 + (q.says.length > 28 ? 18 : 0) : 34;
      const fits = () => {
        const X = x * W + (side === 'l' ? w / 2 : side === 'r' ? -w / 2 : 0);
        const Y = y * H + (side ? 14 : 0);
        const rect = [X - w / 2, Y - tall, X + w / 2, Y];
        return !taken.some((r) => rect[2] > r[0] && rect[0] < r[2] && rect[3] > r[1] && rect[1] < r[3]) && rect;
      };

      let rect = fits();
      for (let i = 1; !rect && (q.pinged || q.hot || q.says) && i < 10; i++) {
        y += ((i % 2 ? -1 : 1) * i * 18) / H;
        rect = fits();
      }
      if (!rect) {
        node.style.display = 'none';
        continue;
      }
      taken.push(rect);

      const key = [q.kind, q.name, q.tag, q.hot, q.beaten, q.locked, q.pinged, side, q.says].join('|');
      if (node._key !== key) {
        node._key = key;
        node.className = `adv-head adv-${q.kind}${q.hot ? ' hot' : ''}${q.beaten ? ' beaten' : ''}${q.locked ? ' locked' : ''}${q.pinged ? ' ping' : ''}${side ? ' ' + side : ''}`;
        const arrowL = side === 'l' ? '‹ ' : '';
        const arrowR = side === 'r' ? ' ›' : '';
        node.innerHTML = `${q.says ? `<q>${esc(q.says)}</q>` : ''}<b>${arrowL}<span class="adv-nm">${esc(q.name)}</span><em class="adv-chip">${esc(q.tag)}</em>${arrowR}</b>`;
      }

      const fade =
        q.pinged || q.says ? 1 : Math.min(1, Math.max(0.25, 1 - Math.max(0, q.dist - 6) / Math.max(4, maxDist - 5)));
      node.style.display = '';
      node.style.left = x * 100 + '%';
      node.style.top = y * 100 + '%';
      node.style.opacity = String(fade);
      node.style.zIndex = q.pinged ? '4' : q.says ? '3' : q.hot ? '2' : '1';
    }
  }
}
