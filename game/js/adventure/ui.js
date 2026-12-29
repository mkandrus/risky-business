// Adventure UI: Ball Stand counter, 3-card Skate-style Level-Up Picker, Challenger & Boss briefings,
// rubber-stamp Stamping Ceremony, 2-page Town Adventure Journal, and 5-tier World Trajectory Travel Map.
// Exported builders can be used by ui/bag.js; AdventureUI is mixed into Game.prototype.
import { esc } from '../ui/el.js';
import { infoOf, pod, badge, bars, ABILITY } from '../ui/balls.js';
import { POSTER } from '../ui/posters.js';
import { coin, capsule } from '../ui/shapes.js';
import { PLACES, TOWNS, inSeason, nameOf, sameAs, seasonName, seasonOf, versionsOf } from '../places.js';
import { TIER, REQUIRES, fareOf, isOpen, isStamped, isReachable, missingParents } from '../fares.js';
import { makeBall, metOf } from '../balls/odds.js';
import { standBallsFor, standUnlocked, standHint, standOwned, standPrice } from '../balls/stand-balls.js';
import { BUDGET, choicesFor, pendingLevel, applyPerk } from '../balls/perks.js';
import { relation } from '../bond.js';
import { dreamOf } from '../secrets.js';
import { isRelic } from '../story.js';
import { T } from '../tuning.js';
import * as Snd from '../audio.js';
import { GAMES, medalRow, record } from './points.js';
import { boxOf } from './medals.js';
import { ROSTER, rosterFor, townState, townProgress, bossReady, isDone, BOSS_OBJECTIVES } from './roster.js';

const MODE_META = {
  jam: ['Points', 'What a throw pays depends on how hard it really is'],
  catch: ['Catch Gauntlet', 'Toss your ball over and catch every escalating return'],
  top: ['Top Shot', 'Set the best call, then copy from the X'],
  dare: ['Dare Contract', 'Nail the street calls without running out of lives'],
};

const TIER_NAMES = [
  'Tier 0 · Home Yard',
  'Tier 1 · First Stops',
  'Tier 2 · Crossroads',
  'Tier 3 · Old Streets',
  'Tier 4 · High Horizons',
];

const LANE_LABEL = {
  craft: 'Craft',
  known: 'Familiar',
  risk: 'Risk',
  wild: 'Wild',
};

const PILLAR_LABEL = {
  dares: 'Town Challenge / Dares',
  secret: 'Throwing Secrets',
  boss: 'Town Boss Trophy',
};

/** SVG rubber ink stamp used on celebration sheets, town journal, and trajectory postcards */
export function stampSvg(title = 'STAMPED', color = '#f2552c', cls = '') {
  const safe = esc(
    String(title || 'STAMPED')
      .toUpperCase()
      .slice(0, 12),
  );
  return `<svg class="adv-stamp-svg ${cls}" viewBox="0 0 180 86" aria-hidden="true">
    <rect x="6" y="6" width="168" height="74" rx="10" fill="none" stroke="${color}" stroke-width="6" stroke-dasharray="10 3"/>
    <rect x="14" y="14" width="152" height="58" rx="6" fill="none" stroke="${color}" stroke-width="2.5"/>
    <text x="90" y="51" text-anchor="middle" fill="${color}" font-family="'Dela Gothic One',sans-serif" font-size="24" letter-spacing="2">${safe}</text>
    <text x="90" y="67" text-anchor="middle" fill="${color}" font-family="system-ui,sans-serif" font-weight="800" font-size="9" letter-spacing="3">RISKY BUSINESS</text>
  </svg>`;
}

/** exact stat delta badges for a perk at bond level `lvl` (1..4) */
function perkDeltaBadges(perk, lvl) {
  const budget = BUDGET[lvl] || 20;
  const out = [];
  for (const [k, label] of [
    ['bounce', 'Bounce'],
    ['grip', 'Grip'],
    ['curve', 'Curve'],
    ['speed', 'Speed'],
  ]) {
    const v = Math.round(budget * (perk.share?.[k] || 0));
    if (v > 0) out.push(`<span class="adv-delta up">+${v} ${label}</span>`);
  }
  const fx = perk.fx || {};
  if (fx.body?.weight) {
    const w = fx.body.weight;
    out.push(`<span class="adv-delta ${w > 0 ? 'up' : 'dn'}">${w > 0 ? '+' : ''}${w} Weight</span>`);
  }
  if (fx.body?.size) {
    const sz = fx.body.size;
    out.push(`<span class="adv-delta ${sz > 0 ? 'up' : 'dn'}">${sz > 0 ? '+' : ''}${sz} Size</span>`);
  }
  if (fx.calm) out.push(`<span class="adv-delta feel">Cobble Steady</span>`);
  if (fx.grab) out.push(`<span class="adv-delta feel">Soft Catch</span>`);
  if (fx.bite) out.push(`<span class="adv-delta feel">Spin Bite</span>`);
  if (fx.poise) out.push(`<span class="adv-delta feel">Sweet Spot</span>`);
  if (fx.sight) out.push(`<span class="adv-delta feel">+${fx.sight} Bounce Sight</span>`);
  if (fx.grit) out.push(`<span class="adv-delta feel">Edge Luck</span>`);
  if (fx.trickLvl) out.push(`<span class="adv-delta feel">Trick Boost</span>`);
  if (fx.lop) out.push(`<span class="adv-delta feel">Sideways Hop</span>`);
  return out.join('');
}

/** helper matching ui/bag.js without circular import */
const lookOfLocal = (save, id) => PLACES[id]?.looks?.find((q) => q[0] === save.looks?.[id]) || PLACES[id]?.looks?.[0];

const seasonsLocal = (town, now) =>
  `<div class="seasons" role="group" aria-label="${esc(PLACES[town].title)}">${versionsOf(town)
    .map((v) => `<button data-season="${v}" aria-pressed="${v === now}">${esc(seasonName(v))}</button>`)
    .join('')}</div>`;

const wantedByBall = (S, id) => {
  const b = S.balls.find((q) => q.state === 'pocket' && q.dream && !q.dreamed && dreamOf(q)?.place === id);
  return b ? `<p class="adv-dream-note">${esc(b.name)} dreams of it</p>` : '';
};

/** 2-page Town Adventure Journal spread for the Scrotum's `Town` tab */
export function townTabHtml(game) {
  const S = game.save;
  const townId = game.placeId;
  const roster = rosterFor(game.place?.name || townId);
  const place = PLACES[game.place?.name] || PLACES[townId];
  if (!roster || !place) {
    return `<div class="adv-journal-empty"><p>No town journal notes for this stop.</p></div>`;
  }
  const st = townState(S, townId);
  const prog = townProgress(S, townId);
  const stamped = isStamped(S, townId);
  const boss = roster.boss;
  const standBalls = standBallsFor(townId);
  const hasNewStand = standBalls.some((b) => standUnlocked(S, b) && standPrice(S, b) === 0);

  const standStrip = standBalls
    .map((entry) => {
      const unlocked = standUnlocked(S, entry);
      const owned = standOwned(S, entry.id);
      const price = standPrice(S, entry);
      const status = !unlocked ? 'Locked' : owned ? 'Yours' : price === 0 ? 'Free!' : `${price}c`;
      return `<div class="adv-mini-ball ${unlocked ? 'open' : 'locked'}${unlocked && !owned && price === 0 ? ' free' : ''}">
        <span class="adv-mini-dot" style="background:${unlocked ? entry.cols[0][0] : '#2a2438'}">${unlocked ? '' : '?'}</span>
        <div><b>${unlocked ? esc(entry.name) : '???'}</b><small>${esc(status)}</small></div>
      </div>`;
    })
    .join('');

  const challengersHtml = (roster.challengers || [])
    .map((ch) => {
      const done = isDone(st.challenges[ch.id]);
      const [mLabel] = MODE_META[ch.mode] || ['Challenge'];
      return `<li class="${done ? 'done' : ''}">
        <div class="adv-j-main">
          <span class="adv-mode-pill m-${ch.mode}">${esc(mLabel)}</span>
          <b>${esc(ch.title)}</b>
          <small>${esc(ch.name)} · ${esc(ch.desc)}</small>
        </div>
        <div class="adv-j-act">
          ${done ? '<span class="adv-done-tag">Done</span>' : `<span class="money">${coin()}${ch.coins}</span>`}
          <button type="button" class="adv-guide-btn" data-adv-guide="${esc(ch.id)}">Guide</button>
        </div>
      </li>`;
    })
    .join('');

  const secretsHtml = (roster.secrets || [])
    .map((sec) => {
      const done = isDone(st.secrets[sec.id]);
      let sub = done ? sec.foundText : sec.clue;
      if (!done && sec.kind === 'sweep' && sec.targets?.length) {
        const hits = sec.targets.filter((t) => st.secretsTagged?.[t]).length;
        sub += ` (${hits}/${sec.targets.length})`;
      }
      return `<li class="${done ? 'done' : ''}">
        <div class="adv-j-main">
          <span class="adv-sec-icon">${done ? '✦' : '✧'}</span>
          <b>${esc(sec.title)}</b>
          <small>${esc(sub)}</small>
        </div>
        <div class="adv-j-act">
          ${done ? '<span class="adv-done-tag">Found</span>' : `<span class="money">${coin()}${sec.coins || 3}</span>`}
        </div>
      </li>`;
    })
    .join('');

  const bossBanner = boss
    ? `<div class="adv-boss-banner ${prog.bossBeaten ? 'beaten' : prog.bossReady ? 'ready' : 'locked'}">
        <div>
          <span class="adv-boss-kicker">${prog.bossBeaten ? '★ Town Stamped' : prog.bossReady ? '♛ Ready for Letters' : `♛ Waiting · ${prog.challengesDone}/${prog.challengesTotal} Challenges`}</span>
          <h4>${prog.bossReady || prog.bossBeaten ? `${esc(boss.name)} — ${esc(boss.title)}` : 'Town Boss'}</h4>
          <p>${esc(prog.bossBeaten ? boss.winLine : prog.bossReady ? boss.line : `Finish all ${prog.challengesTotal} town challenges for the Boss to show up.`)}</p>
        </div>
        ${prog.bossReady || prog.bossBeaten ? '<button type="button" class="adv-guide-btn" data-adv-guide="boss">Guide</button>' : ''}
      </div>`
    : '';

  return `<div class="adv-journal">
    <div class="adv-j-left">
      <div class="adv-j-postcard">
        <span class="poster">${POSTER[townId] || ''}</span>
        <b class="slab adv-j-city">${esc(place.title)}</b>
        ${stamped ? `<div class="adv-j-stamp">${stampSvg(boss?.stampTitle || place.title, boss?.stampColor || '#f2552c')}</div>` : ''}
      </div>
      <div class="adv-j-summary">
        <span><b>${prog.challengesDone}/${prog.challengesTotal}</b> Challenges</span>
        <span><b>${prog.secretsDone}/${prog.secretsTotal}</b> Secrets</span>
        <span><b>${prog.bossBeaten ? 'Stamped' : prog.bossReady ? 'Boss Ready' : 'Unstamped'}</b></span>
      </div>
      ${bossBanner}
      <div class="adv-stand-strip">
        <div class="adv-stand-head">
          <div>
            <b>${esc(roster.stand.name)}</b>${hasNewStand ? ' <span class="adv-new-badge">NEW</span>' : ''}
            <small>${esc(roster.stand.note)}</small>
          </div>
          <button type="button" class="hot adv-guide-btn" data-adv-guide="stand">Find Stand</button>
        </div>
        <div class="adv-mini-row">${standStrip}</div>
      </div>
    </div>
    <div class="adv-j-right">
      <h3>Town Challengers</h3>
      <ul class="adv-j-list">${challengersHtml}</ul>
      <h3>Throwing Secrets</h3>
      <ul class="adv-j-list adv-j-secrets">${secretsHtml}</ul>
    </div>
  </div>`;
}

/** wire click handlers inside the Town Adventure Journal tab */
export function bindTownTab(game, el) {
  if (!el) return;
  el.querySelectorAll('[data-adv-guide]').forEach((btn) => {
    btn.onclick = () => {
      const target = btn.dataset.advGuide;
      game.closeSheet();
      game.advMarkers?.ping(target, 12);
      Snd.sfx.tick?.();
      const r = rosterFor(game.place?.name || game.placeId);
      const label =
        target === 'stand'
          ? r?.stand?.name || 'Ball Stand'
          : target === 'boss'
            ? r?.boss?.name || 'Town Boss'
            : r?.challengers?.find((c) => c.id === target)?.name || 'Challenger';
      game.ui?.stamp?.('Wayfinder on', `Follow the arrow to ${label}`, 'good', 2.0);
    };
  });
}

/** Braided 5-tier World Trajectory Travel Map for the Scrotum's `Places` tab in Adventure mode */
export function trajectoryHtml(game) {
  const S = game.save;
  const free = !game.match && !game.run;
  const nowSeason = seasonOf(game.place.name);
  const byTier = [[], [], [], [], []];

  for (const town of TOWNS) {
    const P = PLACES[town];
    if (!P || (P.wip && town !== game.place.name && !globalThis.location?.search?.includes('wip'))) continue;
    const t = Math.min(4, Math.max(0, TIER[town] ?? 0));
    byTier[t].push(town);
  }

  const cardFor = (town) => {
    const allV = versionsOf(town);
    const snowSecretLocked = town === 'snowhouse' && !S.free && !S.adv?.snowUnlocked && game.place.name !== 'snowhouse';
    const pickedSeason =
      game._shownSeason?.from === game.place.name && allV.includes(game._shownSeason.id) ? game._shownSeason.id : '';
    const id = snowSecretLocked
      ? 'wedding'
      : allV.length && isOpen(S, town)
        ? pickedSeason ||
          (allV.includes(nowSeason) ? nowSeason : inSeason(town, S.season || (town === 'snowhouse' ? 'wedding' : '')))
        : town;
    const P = PLACES[id] || PLACES[town];
    const open = isOpen(S, id);
    const reachable = isReachable(S, id);
    const stamped = isStamped(S, town);
    const pay = fareOf(id);
    const here = id === game.place.name;
    const roster = rosterFor(id) || ROSTER[town];
    const prog = roster ? townProgress(S, town) : null;

    let action = '';
    if (here) {
      action = '<span class="here slab">Here</span>';
    } else if (!free) {
      action = '';
    } else if (open) {
      action = `<button class="hot" data-t="${id}" aria-label="Go to ${esc(nameOf(id))}">Go</button>`;
    } else if (reachable && S.coins >= pay) {
      action = `<button data-open="${id}" aria-label="Open ${esc(nameOf(id))} for ${pay} coins">Open for <span class="money">${coin()}${pay}</span></button>`;
    } else if (reachable) {
      action = `<span class="no"><span class="money">${coin()}${pay}</span> to open · You have ${S.coins}</span>`;
    } else {
      const parents = missingParents(S, town).map((p) => PLACES[p]?.title || p);
      action = `<span class="adv-lock-req">Stamp ${esc(parents.join(' or '))} first</span>`;
    }

    const reqText = (REQUIRES[town] || []).length
      ? `<span class="adv-from-req">From ${esc(REQUIRES[town].map((p) => PLACES[p]?.title || p).join(' / '))}</span>`
      : '';

    const cls = !open && !reachable ? 'horizon' : !open ? 'frontier shut' : stamped ? 'stamped' : 'open';
    const pips =
      prog && open
        ? `<span class="adv-t-pips">${prog.challengesDone}/${prog.challengesTotal} ◆ · ${prog.secretsDone}/${prog.secretsTotal} ✦</span>`
        : '';

    return `<li class="adv-t-card ${cls}">
      <span class="poster">${POSTER[id] || ''}${stamped ? `<span class="adv-t-stamp">${stampSvg(roster?.boss?.stampTitle || PLACES[town].title, roster?.boss?.stampColor || '#f2552c', 'mini')}</span>` : ''}</span>
      <b class="slab">${esc(snowSecretLocked ? PLACES.wedding.title : PLACES[town].title)}</b>
      ${reqText}
      ${pips}
      ${!open && id === town ? wantedByBall(S, id) : ''}
      ${allV.length && open && !snowSecretLocked ? seasonsLocal(town, id) : ''}
      <div class="row">${action}${P.looks && free && open ? `<button data-look="${id}">Look: ${esc(lookOfLocal(S, id)[1])}</button>` : ''}</div>
    </li>`;
  };

  const tiersHtml = byTier
    .map((list, tier) => {
      if (!list.length) return '';
      return `<div class="adv-tier" data-tier="${tier}">
        <h4 class="adv-tier-head">${esc(TIER_NAMES[tier])}</h4>
        <ul class="trips adv-tier-grid">${list.map(cardFor).join('')}</ul>
      </div>`;
    })
    .join('');

  // Rome pilgrimage spur
  let romeHtml = '';
  if (game.rules.story && PLACES.chapel) {
    const canRome = !!game.you?.data || S.balls.some(isRelic);
    const goRome =
      game.place.name === 'chapel'
        ? '<span class="here slab">Here</span>'
        : !free
          ? ''
          : !canRome
            ? '<span class="no">Needs a ball</span>'
            : `<button class="hot" data-t="chapel">Go${game.you?.data ? ` with ${esc(game.you.data.name)}` : ''}</button>`;
    romeHtml = `<div class="adv-tier adv-rome-spur">
      <h4 class="adv-tier-head">Pilgrimage Spur · Rome</h4>
      <ul class="trips adv-tier-grid">
        <li class="adv-t-card rome">
          <span class="poster">${POSTER.chapel || ''}</span>
          <b class="slab">Rome</b>
          <p class="adv-dream-note">No coin fare. Bring a ball whose dream calls it here.</p>
          <div class="row">${goRome}</div>
        </li>
      </ul>
    </div>`;
  }

  return `<div class="adv-trajectory">${tiersHtml}${romeHtml}</div>`;
}

/** AdventureUI mixin for Game.prototype */
export const AdventureUI = {
  /** returns hidden icicle info if player is standing near the shaded porch icicle, else null */
  nearIcicle() {
    if (this.sneak || this.match || this.run || this.advModeActive?.() || this.gateVote?.()) return null;
    if (this.net && this.net.rule.mode !== 'free') return null;
    if (this.place?.name !== 'wedding' && this.place?.name !== 'snowhouse') return null;
    const ic = this.world?.adventureProps?.iciclePos?.();
    if (!ic) return null;
    const p = this.me?.a?.pos;
    if (!p) return null;
    const d = Math.hypot(p.x - ic.x, p.z - ic.z);
    if (d >= 2.4 || Math.abs(p.y - ic.y) >= 2.0) return null;
    const toWinter = this.place.name === 'wedding';
    return {
      ...ic,
      to: toWinter ? 'snowhouse' : 'wedding',
      say: toWinter ? 'Touch the hidden icicle' : 'Warm the hidden icicle',
    };
  },

  /** switch between Tandrus Day and the snowy snow house via the hidden icicle (votes online, direct offline) */
  triggerIcicle() {
    if (this._icicleBusy || this.sneak || this.match || this.run || this.advModeActive?.()) return false;
    if (this.net && (this.net.rule.mode !== 'free' || this.gateVote?.())) return false;
    if (this.place?.name !== 'wedding' && this.place?.name !== 'snowhouse') return false;
    const toWinter = this.place.name === 'wedding';
    const target = toWinter ? 'snowhouse' : 'wedding';
    const ic = this.world?.adventureProps?.iciclePos?.();
    if (ic) {
      this.fx?.spray?.(
        { x: ic.x, y: ic.y, z: ic.z },
        { x: 0, y: 1, z: 0 },
        34,
        3.2,
        toWinter ? ['#bfefff', '#ffffff', '#7be3ff', '#dbeeff'] : ['#ffd56b', '#fff4d2', '#ff8c42', '#ffffff'],
        0.022,
        0.9,
        1.2,
      );
    }
    Snd.sfx.pure?.();
    Snd.sfx.land?.(9);
    // Online multiplayer: ask the room through the standard unanimous map vote
    if (this.net?.room) {
      this.net.room.ask('map:' + target);
      return true;
    }
    this._icicleBusy = true;
    const adv = (this.save.adv ||= { towns: {} });
    adv.snowUnlocked = true;
    this.persist?.();
    this.ui?.stamp?.(
      toWinter ? 'A sudden chill…' : 'Warm August air…',
      toWinter ? 'The snow house freezes over' : 'Back to Tandrus Day',
      'good',
      2.2,
    );
    setTimeout(() => {
      this._icicleBusy = false;
      if (window.game === this && this.mode === 'play') {
        this.travel?.(target, { direct: true });
      }
    }, 550);
    return true;
  },

  /** returns stand world position if player is standing at the counter, else null */
  nearStand() {
    if (this.net || this.sneak || this.match || this.run || this.advModeActive?.()) return null;
    const sp = this.world?.adventureProps?.standPos?.();
    if (!sp) return null;
    const p = this.me?.a?.pos;
    if (!p) return null;
    const d = Math.hypot(p.x - sp.x, p.z - sp.z);
    return d < 2.8 && Math.abs(p.y - sp.y) < 1.8 ? sp : null;
  },

  /** returns { kind: 'challenger'|'boss', data, dist } if player is near a challenger or town boss */
  nearChallenger() {
    if (this.net || this.sneak || this.match || this.run || this.advModeActive?.() || this.save?.free) return null;
    const roster = rosterFor(this.place?.name || this.placeId);
    if (!roster) return null;
    const p = this.me?.a?.pos;
    if (!p) return null;

    const posOf = (item) => {
      for (const lid of [item.localId, item.fallbackLocalId]) {
        if (!lid) continue;
        const hit = this.locals?.list?.find((q) => q.d?.id === lid && !q.away);
        if (hit) return hit.pos;
      }
      return item.at ? { x: item.at[0], y: item.at[1], z: item.at[2] } : null;
    };

    let best = null;
    for (const ch of roster.challengers || []) {
      const q = posOf(ch);
      if (!q) continue;
      const d = Math.hypot(p.x - q.x, p.z - q.z);
      if (d < 2.6 && Math.abs(p.y - q.y) < 1.8 && (!best || d < best.dist)) {
        best = { kind: 'challenger', data: ch, dist: d };
      }
    }
    const prog = townProgress(this.save, this.placeId);
    if (roster.boss && (prog.bossReady || prog.bossBeaten)) {
      const q = posOf(roster.boss);
      if (q) {
        const d = Math.hypot(p.x - q.x, p.z - q.z);
        if (d < 2.7 && Math.abs(p.y - q.y) < 1.8 && (!best || d < best.dist)) {
          best = { kind: 'boss', data: roster.boss, dist: d };
        }
      }
    }
    return best;
  },

  /** hide the town's Boss NPC in Adventure until every local challenge in this town is finished */
  advSyncBoss(announce = false) {
    if (this.net || this.save?.free) return;
    const boss = rosterFor(this.place?.name || this.placeId)?.boss;
    const lids = [boss?.localId, boss?.fallbackLocalId].filter(Boolean);
    if (!lids.length || !this.locals?.list?.length) return;
    if (this._adv?.kind === 'boss') return; // active Boss match manages the local NPC itself
    const local = lids.map((id) => this.locals.list.find((p) => p.d?.id === id)).find(Boolean);
    if (!local) return;
    const prog = townProgress(this.save, this.placeId);
    const show = prog.bossReady || prog.bossBeaten;
    if (!show) {
      local.away = true;
      local.root.visible = false;
      local._advBossHidden = true;
    } else if (local._advBossHidden) {
      local.away = false;
      local._advBossHidden = false;
      if (announce) {
        this.ui?.stamp?.(`♛ ${boss.name} arrived!`, 'Town Boss is ready for R-I-S-K-Y', 'good', 3.4);
        this.advMarkers?.ping?.('boss', 12);
      }
    }
  },

  /** reactively sync 3D stand shelf, boss presence & overhead markers after any Adventure state change */
  advRefreshWorld() {
    this.world?.adventureProps?.syncProgress?.(this.save);
    this.advSyncBoss(true);
    if (this.advMarkers) this.advMarkers._pipsKey = '';
  },

  /** convenience E-key trigger: opens Icicle, Stand, Challenger, or Boss briefing if nearby */
  advInteract() {
    if (this.nearIcicle()) {
      this.triggerIcicle();
      return true;
    }
    if (this.nearStand()) {
      this.openStand();
      return true;
    }
    const near = this.nearChallenger();
    if (near) {
      if (near.kind === 'boss') this.openBossCard(near.data);
      else this.openChallengerCard(near.data);
      return true;
    }
    return false;
  },

  // ---------- 1. Ball Stand Counter Sheet ----------
  openStand() {
    const townId = this.placeId;
    const roster = rosterFor(this.place?.name || townId);
    if (!roster?.stand) return;
    const S = this.save;
    const [c1, c2] = roster.stand.colors || ['#f2552c', '#ffd56b'];
    const balls = standBallsFor(townId);
    const bagCount = S.balls.filter((b) => b.state === 'pocket').length;
    const bagMax = T.odds?.bag || 12;

    const cards = balls
      .map((entry) => {
        const unlocked = standUnlocked(S, entry);
        const owned = standOwned(S, entry.id);
        const price = standPrice(S, entry);
        const sample = makeBall(entry, { seed: 42 + entry.id.length * 17 });
        const thumb = unlocked ? this.thumb?.(sample) || '' : '';
        if (thumb) sample.thumb = thumb;

        let action = '';
        if (!unlocked) {
          action = `<p class="adv-stand-clue">${esc(standHint(S, entry))}</p>`;
        } else if (owned) {
          const inPocket = S.balls.some((b) => b.kind === entry.id && b.state === 'pocket');
          action = `<span class="adv-owned-pill">${inPocket ? 'In your scrotum' : 'Waiting in town'}</span>`;
        } else if (price === 0) {
          action = `<button class="hot" data-claim="${esc(entry.id)}">Claim Free Trophy</button>`;
        } else if (S.coins >= price) {
          action = `<button class="hot" data-claim="${esc(entry.id)}">Replace for <span class="money">${coin()}${price}</span></button>`;
        } else {
          action = `<span class="no">Replace for <span class="money">${coin()}${price}</span> · You have ${S.coins}</span>`;
        }

        const ab = ABILITY[entry.ability];
        return `<li class="adv-stand-card ${unlocked ? 'open' : 'locked'}">
          <div class="adv-stand-top">
            <span class="adv-pillar-tag">${esc(PILLAR_LABEL[entry.pillar] || 'Stand Trophy')}</span>
            ${badge(entry.rarity)}
          </div>
          <div class="adv-stand-pic">
            ${unlocked ? pod(sample, entry.rarity) : `<span class="adv-sil-pod">${capsule('ink', { open: false })}<b>?</b></span>`}
          </div>
          <h3>${unlocked ? esc(entry.name) : 'Locked Trophy'}</h3>
          ${unlocked ? bars(entry.stats) : ''}
          ${unlocked && ab ? `<p class="adv-stand-ab"><b>${esc(ab[0])}:</b> ${esc(ab[1])}</p>` : ''}
          <div class="adv-stand-act">${action}</div>
        </li>`;
      })
      .join('');

    const html = `<div class="adv-stand-sheet">
      <div class="adv-awning-bar" style="--a1:${c1};--a2:${c2}">
        <h2>${esc(roster.stand.name)}</h2>
        <p>${esc(roster.stand.note)} · Scrotum ${bagCount}/${bagMax} · <span class="money">${coin()}${S.coins}</span></p>
      </div>
      <ul class="adv-stand-grid">${cards}</ul>
      <div class="row"><button data-a="close" autofocus>Back</button></div>
    </div>`;

    const el = this.openSheet(html, {}, 'wide');
    el.querySelectorAll('[data-claim]').forEach((btn) => {
      btn.onclick = () => {
        const entry = balls.find((b) => b.id === btn.dataset.claim);
        if (entry) this._openStandClaim(entry);
      };
    });
  },

  _openStandClaim(entry) {
    const S = this.save;
    const bagCount = S.balls.filter((b) => b.state === 'pocket').length;
    const bagMax = T.odds?.bag || 12;
    if (bagCount >= bagMax) {
      this.ui.say(ROSTER[this.placeId]?.stand?.name || 'Stand', `Your scrotum is full (${bagCount}/${bagMax}).`, 3.2);
      Snd.sfx.bail?.();
      return;
    }
    const price = standPrice(S, entry);
    if (price > 0 && S.coins < price) {
      Snd.sfx.bail?.();
      return;
    }

    const suggest = entry.names?.[0] || entry.name;
    const sample = makeBall(entry, { from: this.cf?.from || '' });
    sample.thumb = this.thumb?.(sample) || '';

    const el = this.openSheet(
      `<div class="adv-claim-box">
        <h2>${price > 0 ? 'Replace trophy ball' : 'Claim your trophy!'}</h2>
        <div class="adv-claim-hero">${pod(sample, entry.rarity)}<div>${badge(entry.rarity)}<h3>${esc(entry.name)}</h3></div></div>
        <label class="adv-name-label">Name it<input type="text" id="adv-ball-name" maxlength="24" value="${esc(suggest)}" autofocus></label>
        <div class="row">
          <button class="hot" data-do="equip">${price > 0 ? `Pay ${price} & Equip` : 'Claim & Equip'}</button>
          <button data-do="bag">${price > 0 ? `Pay ${price} & Pocket` : 'Put in Scrotum'}</button>
          <button class="txt" data-do="back">Back</button>
        </div>
      </div>`,
    );

    const finish = (equipNow) => {
      const raw = el.querySelector('#adv-ball-name')?.value?.trim() || suggest;
      if (price > 0) {
        if (S.coins < price) return;
        S.coins -= price;
      }
      const ball = makeBall(entry, { from: this.cf?.from || '' });
      ball.name = raw.slice(0, 24);
      ball.born = this.placeId;
      ball.thumb = sample.thumb || this.thumb?.(ball) || '';
      S.balls.push(ball);
      S.met = [...new Set([...metOf(S), entry.id])];
      const st = townState(S, entry.stand || this.placeId);
      st.standClaimed[entry.id] = true;

      if (equipNow && this.you) {
        this.stopLooking?.();
        this.you.equip(ball);
        this.you.a.hold = 1;
        this.zone = null;
      }
      this.persist?.();
      this.advRefreshWorld();
      Snd.sfx.land?.(9);
      this.closeSheet();
      this.ui.stamp(`${ball.name} claimed!`, equipNow ? 'Ready in hand' : 'Added to your scrotum', 'yes', 2.4);
    };

    el.querySelector('[data-do="equip"]').onclick = () => finish(true);
    el.querySelector('[data-do="bag"]').onclick = () => finish(false);
    el.querySelector('[data-do="back"]').onclick = () => this.openStand();
  },

  // ---------- 2. 3-Card Skate-Setup Level-Up Picker ----------
  openLevelUp(ball) {
    if (!ball || ball.house) return false;
    const lvl = pendingLevel(ball);
    if (!lvl) return false;
    const picks = choicesFor(ball, lvl);
    if (!picks.length) return false;

    const rel = relation(ball);
    const cardsHtml = picks
      .map(
        (
          p,
          i,
        ) => `<button type="button" class="adv-perk-card lane-${p.lane}${p.heirloom ? ' heirloom' : ''}" data-perk="${esc(p.id)}" ${i === 0 ? 'autofocus' : ''}>
          <div class="adv-perk-top">
            <span class="adv-lane-tag">${esc(LANE_LABEL[p.lane] || p.lane)}</span>
            ${p.heirloom ? '<span class="adv-heirloom-tag">★ Heirloom</span>' : ''}
          </div>
          <h3>${esc(p.name)}</h3>
          <p>${esc(p.line)}</p>
          <div class="adv-deltas">${perkDeltaBadges(p, lvl)}</div>
        </button>`,
      )
      .join('');

    if (!ball.thumb && this.thumb) ball.thumb = this.thumb(ball);
    const html = `<div class="adv-lvlup">
      <div class="adv-lvlup-head">
        ${pod(ball, infoOf(ball).rarity)}
        <div>
          <span class="adv-lvl-kicker">Bond Level ${lvl} · ${esc(rel)}</span>
          <h2>Dial in ${esc(ball.name)}</h2>
          <p>Pick one craft setup to lock into ${esc(ball.name)}’s bounce.</p>
        </div>
      </div>
      <div class="adv-perk-row">${cardsHtml}</div>
      <div class="row"><button class="txt" data-a="close">Decide later</button></div>
    </div>`;

    const el = this.openSheet(html, {}, 'wide');
    el.querySelectorAll('[data-perk]').forEach((btn) => {
      btn.onclick = () => {
        const perkId = btn.dataset.perk;
        const chosen = picks.find((p) => p.id === perkId);
        if (!applyPerk(ball, lvl, perkId)) return;
        this.better?.(ball);
        this.persist?.();
        this.advRefreshWorld();
        Snd.sfx.land?.(9);
        this.closeSheet();
        this.ui.stamp(`${ball.name} levelled up!`, chosen ? chosen.name : '', 'yes', 2.4);
      };
    });
    return true;
  },

  // ---------- 3. Challenger & Boss Briefing Cards ----------
  openChallengerCard(ch) {
    if (!ch) return;
    const st = townState(this.save, this.placeId);
    const done = isDone(st.challenges[ch.id]);
    const [modeName, modeDesc] = MODE_META[ch.mode] || ['Challenge', ''];
    const catchBallNote =
      ch.mode === 'catch'
        ? this.you?.data && !this.you.data.house
          ? `<p class="adv-subnote"><b>Ball in play:</b> ${esc(this.you.data.name)} — toss it to ${esc(ch.name)} to start, or press B to swap.</p>`
          : `<p class="adv-subnote">Grab a ball from the machine first.</p>`
        : '';

    if (ch.mode === 'jam') return this.openPointsCard(ch, done);
    const html = `<div class="adv-brief">
      <div class="adv-brief-top">
        <span class="adv-mode-pill m-${ch.mode}">${esc(modeName)}</span>
        ${done ? '<span class="adv-done-tag">Completed</span>' : `<span class="money">${coin()}${ch.coins}</span>`}
      </div>
      <h2>${esc(ch.title)}</h2>
      <p class="adv-quote">“${esc(ch.line)}” <span>— ${esc(ch.name)}</span></p>
      <p class="adv-goal"><b>Goal:</b> ${esc(ch.desc)}</p>
      <p class="adv-subnote">${esc(modeDesc)}</p>
      ${catchBallNote}
      <div class="row">
        <button class="hot" data-a="go" autofocus>${done ? 'Rematch' : 'Start'}</button>
        <button data-a="close">Not now</button>
      </div>
    </div>`;

    this.openSheet(html, {
      go: () => this.startAdventureChallenge(ch),
    });
  },

  /** whoever hosts the points offers three games */
  openPointsCard(ch, done) {
    const kinds = Object.keys(GAMES).filter((k) => k !== 'box' || boxOf(this.place.name, this.placeId));
    this.openSheet(
      `<div class="adv-brief">
      <div class="adv-brief-top">
        <span class="adv-mode-pill m-jam">Points</span>
        ${done ? '<span class="adv-done-tag">Completed</span>' : `<span class="money">${coin()}${ch.coins}</span>`}
      </div>
      <h2>${esc(ch.title)}</h2>
      <p class="adv-quote">“${esc(ch.line)}” <span>— ${esc(ch.name)}</span></p>
      <div class="adv-games">${kinds
        .map((k, i) => {
          const r = record(this, ch, k);
          return `<button data-a="${k}"${i ? '' : ' autofocus'}><b>${GAMES[k].name}</b><span>${GAMES[k].says}</span>${medalRow(r.list, r.medal, ch.name)}</button>`;
        })
        .join('')}</div>
      <p class="adv-subnote">Hard throws pay more than easy ones. Call your shot first and it pays three times as much. Any medal is enough for ${esc(ch.name)}.</p>
      <div class="row"><button data-a="close">Not now</button></div>
    </div>`,
      Object.fromEntries(kinds.map((k) => [k, () => this.startAdventureChallenge(ch, k)])),
    );
  },

  openBossCard(boss) {
    if (!boss) return;
    const townId = this.placeId;
    const prog = townProgress(this.save, townId);
    const ready = bossReady(this.save, townId) || prog.bossBeaten;
    const bossBall = standBallsFor(townId).find((b) => b.pillar === 'boss');

    const html = `<div class="adv-brief adv-boss-brief">
      <div class="adv-brief-top">
        <span class="adv-boss-pill">♛ Town Boss</span>
        ${prog.bossBeaten ? '<span class="adv-done-tag">Stamped ★</span>' : `<span class="money">${coin()}${boss.coins}</span>`}
      </div>
      <h2>${esc(boss.name)}</h2>
      <p class="adv-boss-sub">${esc(boss.title)} · R-I-S-K-Y (no signature moves)</p>
      <p class="adv-quote">“${esc(ready ? boss.line : boss.lockedLine)}”</p>
      ${
        !ready
          ? `<div class="adv-lock-bar">
              <b>Town Challenges: ${prog.challengesDone} / ${prog.challengesTotal}</b>
              <p>Complete all ${prog.challengesTotal} town challenges in ${esc(PLACES[townId]?.title || 'this town')} for ${esc(boss.name)} to appear.</p>
            </div>`
          : `<p class="adv-goal">Win to earn the <b>${esc(boss.stampTitle)}</b> Town Stamp${bossBall ? ` and unlock <b>${esc(bossBall.name)}</b> at the Stand` : ''}.</p>`
      }
      <div class="row">
        ${ready ? `<button class="hot" data-a="go" autofocus>${prog.bossBeaten ? 'Rematch Boss' : 'Challenge Boss'}</button>` : ''}
        <button data-a="close" ${ready ? '' : 'autofocus'}>Back</button>
      </div>
    </div>`;

    this.openSheet(html, ready ? { go: () => this.startBossBattle(boss) } : {});
  },

  // ---------- 4. Rubber-Stamp Stamping Ceremony ----------
  advCelebrateStamp(townId, boss, bondText = '') {
    const id = sameAs(townId || this.placeId);
    const roster = ROSTER[id];
    const b = boss || roster?.boss;
    const place = PLACES[id];
    const bossBall = standBallsFor(id).find((q) => q.pillar === 'boss');

    // which frontier towns just became reachable by stamping this town
    const openedNext = Object.entries(REQUIRES)
      .filter(([, reqs]) => reqs.includes(id))
      .map(([t]) => PLACES[t]?.title || t);

    const html = `<div class="adv-ceremony">
      <div class="adv-ceremony-stamp">${stampSvg(b?.stampTitle || place?.title || 'STAMPED', b?.stampColor || '#f2552c', 'slam')}</div>
      <h2>${esc(place?.title || id)} Stamped!</h2>
      <p class="adv-quote">“${esc(b?.winLine || 'The town remembers a clean shot.')}” <span>— ${esc(b?.name || 'Boss')}</span></p>
      <ul class="adv-rewards">
        <li><b>Coins earned:</b> <span class="money">${coin()}${b?.coins || 15}</span></li>
        ${bondText ? `<li><b>Ball bond:</b> ${esc(bondText)}</li>` : ''}
        ${bossBall ? `<li><b>Trophy unlocked:</b> ${esc(bossBall.name)} is waiting free at <b>${esc(roster?.stand?.name || 'the Stand')}</b>!</li>` : ''}
        ${openedNext.length ? `<li><b>New frontier open on the map:</b> ${esc(openedNext.join(' & '))}</li>` : ''}
      </ul>
      <div class="row">
        ${bossBall ? '<button class="hot" data-a="stand" autofocus>Find Ball Stand</button>' : ''}
        <button class="${bossBall ? '' : 'hot'}" data-a="close" ${bossBall ? '' : 'autofocus'}>Continue</button>
      </div>
    </div>`;

    this.openSheet(html, {
      stand: () => {
        this.advMarkers?.ping('stand', 14);
        this.ui?.stamp?.('Wayfinder on', `Head to ${roster?.stand?.name || 'the Ball Stand'}`, 'good', 2.2);
      },
    });
  },
};
