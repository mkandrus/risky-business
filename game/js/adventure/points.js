// The three games for points. All of them use the one score in score.js; what differs is what a throw costs you.
//   jam   a minute, everything adds up, targets wear out, one last throw for double
//   best  five throws, only the best one counts, nothing wears out
//   box   eight throws with your feet in a chalk box, everything adds up, targets wear out
// Losing a ball ends none of them: the next one from your pocket goes on.
// Mixed into Game.prototype by game.js, so `this` is the game.
import { THREE } from '../render.js';
import { FLOOR } from '../shots.js';
import { Tally, Wear, times, hardWord, medalOf, coinsFor, MEDALS, PAY, RISK } from '../score.js';
import { dangerStep } from '../danger.js';
import { parent } from '../parts.js';
import { newCall } from '../loop.js';
import { sameAs } from '../places.js';
import { esc } from '../ui/el.js';
import { clamp } from '../util.js';
import { isDone } from './roster.js';
import { medalsOf, boxOf } from './medals.js';
import {
  PARKOUR_MODES,
  mmss,
  townAdv,
  partialSnapshot,
  rewardChallengeBalls,
  formatBondSummary,
  teleportKid,
  ensurePlayerBall,
  celebrateWin,
  drawHud,
  trackBall,
} from './modes.js';
import * as Snd from '../audio.js';

export const GAMES = {
  jam: {
    name: 'Jam',
    says: 'One minute. Everything adds up, but a target pays less each time you use it. Then one last throw for double.',
  },
  best: { name: 'Best Shot', says: 'Five throws. Only your best one counts.' },
  box: {
    name: 'The Box',
    says: 'Eight throws with your feet in the chalk box. Everything adds up, and targets wear out.',
  },
};
const THROWS = { jam: Infinity, best: 5, box: 8 },
  TIME = 60,
  PAUSE = 4, // seconds the clock waits while you call, once for each throw
  LAST = 12, // seconds for the last throw
  HALF = 1.25; // the box, from its middle to its edge, in metres
const crewLike = (S, id) => S[id]?.shy || ['juno', 'teo', 'you'].includes(id);
const x2 = (n) => '×' + n;

/** the medals of one game in this town, what you have there, and its key in the save */
export function record(g, ch, kind) {
  const { t } = townAdv(g),
    id =
      (ch.id || `${kind === 'catch' ? kind : 'jam'}_${sameAs(g.place.name)}`) +
      (kind === 'best' || kind === 'box' ? '_' + kind : ''),
    was = t.challenges[id],
    list = medalsOf(g.place.name, sameAs(g.place.name), kind);
  // from before there were medals: it was paid in full, which is what silver is worth now. Its points were another kind of point
  if (was?.v !== 2) return { t, id, list, best: 0, medal: 0, paid: isDone(was) ? 2 : 0, done: isDone(was) };
  return { t, id, list, best: was.best || 0, medal: was.medal || 0, paid: was.paid || 0, done: !!was.done };
}
/** the four medals in a row, with those you have filled in */
export const medalRow = (list, medal, host) =>
  `<span class="adv-medals">${list
    .map((n, i) => `<i class="m${i + 1}${medal > i ? ' got' : ''}"><b>${esc(MEDALS[i] || host)}</b> ${n}</i>`)
    .join('')}</span>`;

/** chalk lines round the box, lying on whatever the ground is like there. Gives back how to wipe them off */
function drawBox(g, [x, y, z]) {
  const group = new THREE.Group(),
    mat = new THREE.MeshBasicMaterial({
      color: '#fff8ea',
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -6,
    }),
    geo = new THREE.PlaneGeometry(0.24, 0.07).rotateX(-Math.PI / 2),
    N = 11;
  for (let side = 0; side < 4; side++)
    for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) / N) * 2 * HALF - HALF,
        [dx, dz] = [
          [u, -HALF],
          [u, HALF],
          [-HALF, u],
          [HALF, u],
        ][side],
        m = new THREE.Mesh(geo, mat);
      m.position.set(x + dx, g.phys.ground(x + dx, y + 0.6, z + dz, 0, 'crew') + 0.018, z + dz);
      m.rotation.y = (side > 1 ? Math.PI / 2 : 0) + Math.sin(i * 7 + side) * 0.05; // nobody draws a straight line
      group.add(m);
    }
  g.world.g.add(group);
  return () => {
    g.world.g.remove(group);
    geo.dispose();
    mat.dispose();
  };
}

export const Points = {
  startPoints(ch, kind = 'jam') {
    if (!ensurePlayerBall(this)) {
      this.ui.say(this.voices()[0]?.name || 'Crew', 'Grab a ball from the machine first.', 3.2);
      return false;
    }
    const at = kind === 'box' ? boxOf(this.place.name, sameAs(this.place.name)) : null;
    if (kind === 'box' && !at) return false;
    this.call = this.you.call = null;
    this.editing = false;
    const rec = record(this, ch, kind),
      title = kind === 'jam' ? ch.title || 'Jam' : GAMES[kind].name;
    this._adv = {
      kind,
      ch,
      title,
      challenger: ch.name || '',
      medals: rec.list,
      target: rec.list[0],
      score: 0,
      landed: 0,
      left: kind === 'jam' ? TIME : 0,
      last: null, // the last throw for double: 'wait', then 'thrown'
      lastT: LAST,
      pause: PAUSE,
      throws: THROWS[kind],
      wear: kind === 'best' ? null : new Wear(),
      now: null, // the throw in the air
      jobs: [], // caught, still being worked out
      box: at,
      chalk: null,
      parkour: false,
      trick: false,
      usedBalls: new Map(),
      lastBall: null,
      ticker: null,
      endT: 1.1,
      _hudKey: '',
    };
    const s = this._adv;
    if (at) {
      const h = ch.at || [0, 0, 0],
        yaw = Math.atan2(h[0] - at[0], h[h.length > 2 ? 2 : 1] - at[2]); // towards the host
      teleportKid(this, this.you, at, yaw);
      this.yaw = yaw;
      s.chalk = drawBox(this, at);
    }
    trackBall(s, this.you.data);
    Snd.sfx.tape();
    this.ui.stamp(title, kind === 'jam' ? 'One minute' : kind === 'best' ? 'Five throws, the best one counts' : 'Eight throws from the box', 'good', 2.2); // prettier-ignore
    return true;
  },
  /** are your feet in it? */
  inBox(p) {
    const b = this._adv?.box;
    return !b || (Math.abs(p.x - b[0]) <= HALF + 0.08 && Math.abs(p.z - b[2]) <= HALF + 0.08);
  },
  /** what a target is still worth, for the word under the reticle */
  advWear(id) {
    const s = this._adv;
    if (!s?.wear || !id || FLOOR(parent(id))) return '';
    const left = s.wear.left(id);
    return left === 1 ? '' : left ? `: ${left * 100}%` : ': used up';
  },
  /** a ball leaves your hand */
  advModeThrown(k) {
    const s = this._adv;
    if (!s?.medals || k !== this.you || !k.from) return;
    s.now = new Tally(this.phys, this.place, k.from.sim, k.from, k.call);
    s.now.out = !this.inBox(k.from);
    s.pause = PAUSE;
    if (s.last === 'wait') {
      s.last = 'thrown';
      s.now.double = true;
    }
  },
  /** that throw is over: caught, dropped or gone. hits: everything it really touched */
  pointsResult(s, k, ok, hits, did) {
    const q = s.now,
      S = this.phys.surf;
    s.now = null;
    if (!q) return;
    const skill = [k.rel === 'pure', k.grade === 2, s.parkour || s.trick].filter(Boolean).length * PAY.skill;
    s.parkour = s.trick = false;
    if (q.out) return void (s.ticker = { text: 'Your feet were outside the box. That one is not counted', t: 2.6 });
    s.throws--;
    const caught = k.st === 'hand' || !!did?.into,
      real = caught && {
        ...newCall(),
        hits: hits.filter((h) => !crewLike(S, parent(h))).slice(0, 5),
        back: !!k.did.back,
        jump: !!k.did.jump,
        into: (ok && did?.into) || null,
      };
    q.settle(real || null, ok && !k.call?.sac, {
      extra: k.judge?.extra || 0,
      skill,
      risk: RISK[dangerStep(k.danger || 0)],
    });
    if (!caught) {
      q.called = q.free = null;
      s.ticker = { text: k.call?.exact ? 'Not exactly. Nothing' : 'Dropped', t: 2 };
    }
    s.jobs.push(q);
  },
  /** the sum is done: write it up */
  pointsPay(s, q) {
    const p = q.points(this.phys.surf, s.wear);
    if (!p) {
      if (!s.ticker) s.ticker = { text: 'Hit something on the way, then catch it', t: 2.4 };
      return;
    }
    const pts = p.pts * (q.double ? 2 : 1),
      words = [`${hardWord(p.hard)} ${p.hard}`];
    if (p.how === 'none') words.push(q.call ? 'not what you called ' + x2(PAY.none) : 'not called ' + x2(PAY.none));
    else words.push(`${p.how === 'exact' ? 'exactly' : 'called'} ${x2(times(p.how, p.extra))}`);
    if (p.extra) words.push(p.extra === 1 ? '1 extra bounce' : `${p.extra} extra bounces`);
    if (q.skill) words.push(`skill +${q.skill}`);
    if (q.risk) words.push(`risk +${q.risk}`);
    if (p.fresh < 1) words.push(p.fresh ? `used before ${Math.round(p.fresh * 100)}%` : 'used up');
    if (q.double) words.push('last throw ×2');
    s.wear?.use(p.ids);
    s.landed++;
    const was = s.score;
    s.score = s.kind === 'best' ? Math.max(was, pts) : was + pts;
    const m = medalOf(s.score, s.medals);
    s.ticker = { big: `+${pts}`, text: words.join(' · '), t: 3.4 };
    if (s.kind === 'best') s.ticker.big = pts > was ? `${pts}, your best` : `${pts}`;
    if (m > medalOf(was, s.medals)) {
      Snd.sfx.pure();
      this.ui.stamp(m > 3 ? `You beat ${s.challenger || 'the host'}!` : `${MEDALS[m - 1]}!`, '', 'yes', 1.6);
    }
  },
  pointsTick(s, dt) {
    const me = this.you,
      flying = me.st === 'fly' || !!me.pend || this.charge >= 0;
    if (me.st === 'fly') {
      if (PARKOUR_MODES.has(me.p.mode)) s.parkour = true;
      if (me.b.kind > 0 && (me.b.charge > 0 || me.b.held > 0)) s.trick = true;
    }
    // the sum: a repeat a frame while it flies, more once you hold it again
    if (s.now) s.now.think(1);
    if (s.jobs.length && s.jobs[0].think(3)) this.pointsPay(s, s.jobs.shift());
    if (s.ticker && (s.ticker.t -= dt) <= 0) s.ticker = null;

    let paused = false;
    if (this.editing && s.pause > 0 && s.kind === 'jam') {
      s.pause -= dt;
      paused = true;
    }
    if (s.kind === 'jam') {
      if (!s.last && !paused && (s.left = Math.max(0, s.left - dt)) <= 0 && !flying) {
        s.last = 'wait';
        this.ui.stamp('One last throw', 'For double. Go anywhere you like', 'good', 2);
        Snd.sfx.tape();
      }
      if (s.last === 'wait' && me.st === 'hand' && !flying && !paused && (s.lastT -= dt) <= 0)
        return this.pointsOver(s);
      if (s.last === 'thrown' && !s.now && !s.jobs.length && (s.endT -= dt) <= 0) return this.pointsOver(s);
    } else if (s.throws <= 0 && !s.now && !s.jobs.length && (s.endT -= dt) <= 0) return this.pointsOver(s);

    const m = medalOf(s.score, s.medals),
      from = m ? s.medals[m - 1] : 0,
      to = s.medals[m],
      goal = to ? `${MEDALS[m] || s.challenger} ${to}` : `Better than ${s.challenger}`,
      clock =
        s.kind !== 'jam'
          ? `${Math.max(0, s.throws)} throw${s.throws === 1 ? '' : 's'} left`
          : s.last
            ? s.last === 'wait'
              ? `LAST THROW ×2 · ${Math.ceil(s.lastT)}`
              : 'LAST THROW ×2'
            : mmss(s.left) + (paused ? ' ⏸' : ''),
      out = s.box && me.st === 'hand' && !this.inBox(me.a.pos),
      hot = s.last || (s.kind === 'jam' && s.left <= 10) || (s.kind !== 'jam' && s.throws <= 1),
      sub = s.ticker
        ? `<div class="adv-ticker">${s.ticker.big ? `<b>${esc(s.ticker.big)}</b> ` : ''}${esc(s.ticker.text)}</div>`
        : out
          ? '<div class="adv-sub">Step into the chalk box to throw</div>'
          : '';
    drawHud(
      this,
      s,
      `<div class="adv-bar"><span class="adv-tag">${esc(s.title)}</span><span class="adv-stat">${s.score}</span><span class="adv-prog${m ? ' won' : ''}"><i style="width:${(to ? clamp((s.score - from) / (to - from)) * 100 : 100).toFixed(1)}%"></i></span><span class="adv-stat">${esc(goal)}</span><span class="adv-clock${hot ? ' hot' : ''}">${clock}</span><button class="adv-quit" data-adv-quit>${s.score ? 'Stop here' : 'Quit'}</button></div>${sub}`,
    );
  },
  pointsOver(s) {
    // whatever is still being worked out counts
    for (const q of s.jobs.splice(0)) {
      while (!q.think(4));
      this.pointsPay(s, q);
    }
    const ch = s.ch,
      kind = s.kind,
      rec = record(this, ch, kind),
      score = s.score,
      medal = medalOf(score, s.medals),
      won = medal > 0,
      best = Math.max(rec.best, score),
      top = Math.max(rec.medal, medal),
      coins = Math.ceil((ch.coins || 6) * (kind === 'jam' ? 1 : 0.5)),
      due = coinsFor(rec.paid, top, coins);
    rec.t.challenges[rec.id] = { v: 2, done: rec.done || won, best, medal: top, paid: Math.max(rec.paid, top), at: Date.now() }; // prettier-ignore
    // any of the three will do for whoever hosts them
    const host = record(this, ch, 'jam');
    if (won && !host.done)
      rec.t.challenges[host.id] = { v: 2, done: true, best: host.best, medal: host.medal, paid: host.paid, at: Date.now() }; // prettier-ignore
    const snap = partialSnapshot(this, s),
      bond = formatBondSummary(
        rewardChallengeBalls(this, s, {
          won,
          partial: !won && snap.ok,
          detail: `${score} points${won ? `, ${MEDALS[medal - 1] || `better than ${ch.name}`}` : ''}`,
          progressFrac: snap.frac,
        }),
      );
    this.advModeCleanup();
    const paid = due ? this.pay(due) || `+${due} coins` : '';
    if (won) celebrateWin(this);
    else Snd.sfx.bail();
    this.persist();
    this.advRefreshWorld?.();
    const next = s.medals[medal],
      title =
        medal > 3 ? `You beat ${esc(ch.name || 'the host')}!` : won ? `${MEDALS[medal - 1]}!` : 'So close to bronze',
      line = [
        `<b>${score}</b> points`,
        score < rec.best ? `your best is ${rec.best}` : rec.best ? 'your best so far' : '',
        next ? `${next - score} more for ${esc(MEDALS[medal] || ch.name)}` : '',
      ].filter(Boolean);
    this.openSheet(
      `<div><h2>${won || score >= s.medals[0] / 2 ? title : esc(s.title)}</h2><p>${line.join(' · ')}</p><p>${medalRow(s.medals, top, ch.name || 'Host')}</p>${paid || bond ? `<p><b>${esc([paid, bond].filter(Boolean).join(' · '))}</b></p>` : ''}<div class="row"><button class="hot" data-a="again" autofocus>Again</button><button data-a="games">Other games</button><button data-a="close">Done</button></div></div>`,
      { again: () => this.startPoints(ch, kind), games: () => this.openChallengerCard(ch) },
    );
  },
};
