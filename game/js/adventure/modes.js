// Adventure Challenge Modes: Tape Jam, Catch Gauntlet, Offline Top Shot, Dare Contracts, and Town Boss RISKY Battles.
// Mixed into Game.prototype by game.js, so `this` is the game.
// Pure grounded throwing, parkour, and ball abilities (no R signature moves).
import { THREE } from '../render.js';
import { DT } from '../physics.js';
import { Judge, risk, simulate, solve, sentence, FLOOR, sturdiness } from '../shots.js';
import { shortlist, rating, twist, whole } from '../dares.js';
import { handOf, handHigh, launchFrom, speedOf, fit } from '../sim/throw.js';
import { BALL, BF, MOVE } from '../sim/state.js';
import { setPlayer } from '../sim/signature.js';
import { become } from '../net/cast.js';
import { asPerson } from '../transit/strangers.js';
import { LOCALS as LOOKS } from '../cast/locals.js';
import { rollBall } from '../ball.js';
import { BY } from '../balls/catalogue.js';
import { makeBall } from '../balls/odds.js';
import { grow, storyOf, BRAVE } from '../bond.js';
import { swallowed } from '../holes.js';
import { sameAs } from '../places.js';
import { newCall } from '../loop.js';
import { esc, brief } from '../ui/el.js';
import { parent } from '../parts.js';
import { clamp, pick } from '../util.js';
import * as Snd from '../audio.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PARKOUR_MODES = new Set([MOVE.SLIDE, MOVE.WALLRUN, MOVE.VAULT, MOVE.MANTLE, MOVE.ROLL]);
const DECAY = [1.0, 0.65, 0.4, 0.2];
const CONFETTI = ['#ff5a1f', '#ffd23f', '#8fe3cf', '#ff7fb2', '#ffffff'];
const GAUNTLET_LABELS = ['Clean bounce', 'High lob', 'Double ricochet', 'Tricky angle', 'Showstopper'];

const mmss = (sec) => {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const hashSeed = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return (h >>> 0) % 1000000;
};

const hearts = (left, max = 3) => {
  const n = clamp(left | 0, 0, max);
  return `${'♥'.repeat(n)}<span class="adv-dim">${'♥'.repeat(Math.max(0, max - n))}</span>`;
};

const cloneCall = (c) => ({
  ...newCall(),
  ...c,
  hits: [...(c?.hits || [])],
});

/** ensure save.adv.towns[townId] exists */
function townAdv(g) {
  const id = sameAs(g.place.name);
  const adv = (g.save.adv ||= { towns: {} });
  adv.towns ||= {};
  const t = (adv.towns[id] ||= { challenges: {}, boss: null });
  t.challenges ||= {};
  return { id, t };
}

/** record a real pocket ball as participating in the active challenge */
function trackBall(s, ball) {
  if (!s || !ball || ball.house) return;
  s.usedBalls ||= new Map();
  s.usedBalls.set(ball.id, ball);
  s.lastBall = ball;
}

/** compute partial-credit eligibility, summary detail, and completion fraction for a challenge */
function partialSnapshot(g, s) {
  if (!s) return { ok: false, detail: '', frac: 0 };
  if (s.kind === 'jam') {
    const total = s.score || 0;
    const ok = total >= Math.max(40, (s.target || 450) * 0.2) || (s.landed || 0) >= 3;
    return { ok, detail: `${total} / ${s.target} pts`, frac: clamp(total / Math.max(1, s.target), 0.2, 0.95) };
  }
  if (s.kind === 'catch') {
    const cleared = Math.min(s.rounds || 5, Math.max(0, (s.round || 1) - 1));
    return {
      ok: cleared >= 1,
      detail: `Caught ${cleared} of ${s.rounds}`,
      frac: clamp(cleared / Math.max(1, s.rounds), 0.2, 0.95),
    };
  }
  if (s.kind === 'top') {
    const you = s.pts?.you || 0;
    const rival = s.pts?.rival || 0;
    return {
      ok: you > 0,
      detail: `You ${you} · ${s.challenger} ${rival}`,
      frac: clamp(you / Math.max(1, rival, 120), 0.25, 0.9),
    };
  }
  if (s.kind === 'dare') {
    if (s.contract === 'score') {
      const ok = (s.score || 0) >= Math.max(40, (s.target || 500) * 0.25) || (s.done || 0) >= 1;
      return {
        ok,
        detail: `${s.score || 0} / ${s.target} pts`,
        frac: clamp((s.score || 0) / Math.max(1, s.target), 0.2, 0.95),
      };
    }
    const done = s.done || 0;
    return {
      ok: done >= 1,
      detail: `${done} of ${s.need} dares`,
      frac: clamp(done / Math.max(1, s.need), 0.25, 0.95),
    };
  }
  if (s.kind === 'boss') {
    const bossLetters = g.juno?.letters || 0;
    const turns = s.turns || 0;
    const name = s.boss?.name || 'Boss';
    return {
      ok: bossLetters >= 1 || turns >= 2,
      detail:
        bossLetters >= 1 ? `Took ${'RISKY'.slice(0, bossLetters)} off ${name}` : `Went ${turns} turns with ${name}`,
      frac: clamp(bossLetters ? bossLetters / 5 : 0.25, 0.2, 0.9),
    };
  }
  return { ok: false, detail: '', frac: 0 };
}

/** add challenge history entry and a big bond boost to every participating pocket ball */
function rewardChallengeBalls(g, s, { won = false, partial = false, detail = '', progressFrac = 0 } = {}) {
  if (!s || s._rewarded || (!won && !partial)) return [];
  s._rewarded = true;
  const map = new Map(s.usedBalls || []);
  if (s.kind === 'catch') {
    if (s.playerBall && !s.playerBall.house && s.phase !== 'handoff') map.set(s.playerBall.id, s.playerBall);
  } else if (g.you?.data && !g.you.data.house) {
    map.set(g.you.data.id, g.you.data);
  }
  const balls = [...map.values()].filter((d) => d && !d.house);
  if (!balls.length) return [];

  const finisher = (s.kind === 'catch' ? s.playerBall : s.lastBall || g.you?.data) || balls[balls.length - 1];
  const isBoss = s.kind === 'boss';
  const rewards = [];

  for (const d of balls) {
    const isFinisher = d === finisher || balls.length === 1;
    let delta;
    if (won && isBoss) {
      delta = isFinisher ? { risk: 22, known: 18 } : { risk: 12, known: 10 };
    } else if (won) {
      delta = isFinisher ? { risk: 13, known: 11 } : { risk: 8, known: 7 };
    } else {
      const f = clamp(progressFrac, 0.2, 0.95);
      delta = isBoss
        ? { risk: Math.round(6 + 10 * f), known: Math.round(4 + 8 * f) }
        : { risk: Math.round(4 + 7 * f), known: Math.round(4 + 6 * f) };
    }
    const before = d.bond || 0;
    grow(d, delta);
    const gained = Math.max(1, Math.round((d.bond || 0) - before));
    const st = storyOf(d);
    if (won && isBoss && isFinisher) st.top = Math.max(st.top || 0, BRAVE);
    const outcome = won ? (isBoss ? (isFinisher ? 'boss' : 'helped') : isFinisher ? 'won' : 'helped') : 'partial';
    st.challenges = [
      ...(st.challenges || []),
      {
        id: s.ch?.id || `${s.kind}_${g.placeId}`,
        title: s.title || s.ch?.title || 'Challenge',
        who: s.challenger || s.boss?.name || s.ch?.name || '',
        kind: s.kind,
        place: g.placeId,
        outcome,
        detail,
        bond: gained,
        at: Date.now(),
      },
    ].slice(-16);
    if (d.state === 'pocket') g.better?.(d);
    rewards.push({ ball: d, name: d.name, gained, outcome });
  }
  return rewards;
}

/** concise bond reward line for result sheets */
function formatBondSummary(rewards) {
  if (!rewards?.length) return '';
  return rewards.map((r) => `${r.name} +${r.gained} bond`).join(' · ');
}

/** build a safe challenger ball (house: true so it can never corrupt pocket saves) */
function makeChallengerBall(cfg, from) {
  const kind = cfg?.ballKind;
  let d;
  if (kind && BY[kind]) {
    d = makeBall(BY[kind], { from: from || '', seed: hashSeed(cfg.name || kind) });
    d.name = cfg.ballName || BY[kind].name;
  } else {
    d = rollBall(hashSeed(cfg?.name || 'challenger'), from || '');
    d.name = cfg?.ballName || 'House Ball';
  }
  d.bond = 90;
  d.dreamed = !!cfg?.dreamed;
  d.house = true;
  d._advSafe = true;
  return d;
}

/** resolve a challenger look object from config, cast/locals, or an existing local NPC */
function resolveLook(g, cfg, local) {
  if (cfg?.look && typeof cfg.look === 'object') return cfg.look;
  if (typeof cfg?.look === 'string' && LOOKS[cfg.look]) return LOOKS[cfg.look];
  if (local?.d?.wear) {
    if (typeof local.d.wear === 'string' && LOOKS[local.d.wear]) return LOOKS[local.d.wear];
    if (typeof local.d.wear === 'object') return local.d.wear;
  }
  return g.juno.who.look;
}

/** find matching local NPC if the challenger/boss corresponds to a resident */
function findLocal(g, cfg) {
  const list = g.locals?.list || [];
  if (!list.length) return null;
  for (const lid of [cfg?.localId, cfg?.fallbackLocalId]) {
    if (!lid) continue;
    const byId = list.find((p) => p.d.id === lid && !p.away);
    if (byId) return byId;
  }
  if (cfg?.name) {
    const low = cfg.name.toLowerCase();
    return list.find((p) => !p.away && (p.name?.toLowerCase() === low || p.d.id?.toLowerCase() === low)) || null;
  }
  return null;
}

/** temporarily dress `this.juno` as challenger/boss, hide local NPC & optionally `this.teo` */
function useChallenger(g, cfg, { hideTeo = true, ball = null } = {}) {
  const j = g.juno,
    t = g.teo,
    local = findLocal(g, cfg);
  const saved = {
    juno: {
      who: j.who,
      data: j.data,
      pos: j.a.pos.clone(),
      yaw: j.a.yaw,
      home: { ...(j.home || { x: j.a.pos.x, z: j.a.pos.z }) },
      skill: j.skill,
      nerve: j.nerve,
      out: !!j.out,
      stranger: j.stranger,
    },
    teo: {
      out: !!t.out,
      pos: t.a.pos.clone(),
      yaw: t.a.yaw,
      home: { ...(t.home || { x: t.a.pos.x, z: t.a.pos.z }) },
    },
    local: local ? { p: local, away: !!local.away, visible: local.root.visible } : null,
  };
  if (local) {
    local.away = true;
    local.root.visible = false;
  }
  const name = cfg?.name || 'Challenger';
  const look = resolveLook(g, cfg, local);
  const stats = { arm: 6, aim: 6, hands: 6, speed: 6, jump: 6, ...(cfg?.stats || {}) };
  const rawLines = cfg?.lines || cfg?.says;
  const lines = Array.isArray(rawLines)
    ? { call: rawLines, made: ['Got it.'], miss: ['Close.'], you: ['Nice line.'], youmiss: ['Again.'] }
    : rawLines || {
        call: ['Watch this.', 'Try this one.'],
        made: ['Clean.', 'There it is.'],
        miss: ['Too wide.', 'Next one.'],
        you: ['Good bounce.', 'Held it.'],
        youmiss: ['Keep going.', 'Nearly.'],
      };
  const person = (cfg && cfg._advPerson) || asPerson({ name, look, stats, sig: '', lines });
  if (cfg) cfg._advPerson = person;
  if (j.out) {
    j.out = false;
    g.sim.join(j.slot, j.a.pos.x, j.a.pos.y, j.a.pos.z, j.a.yaw);
  }
  j.stranger = name;
  j.be(person);
  setPlayer(g.sim, j.slot, { stats: person.stats, sig: '', height: person.look?.body?.height || 1.72 });
  j.skill = cfg?.skill ?? 0.014;
  j.nerve = cfg?.nerve ?? 0.055;
  j.goal = j.call = j.gen = j.solved = j.pend = j.plan = j.pl = j.trick = null;
  j.a.wind = j.a.back = 0;
  j.a.root.visible = true;
  const cBall = ball || makeChallengerBall(cfg, g.cf.from);
  j.equip(cBall);
  j.a.hold = 1;
  if (hideTeo) t.leave();
  return { saved, ball: cBall, local };
}

/** cleanly restore juno, teo, and local NPC */
function restoreChallenger(g, saved) {
  if (!saved) return;
  if (saved.local) {
    saved.local.p.away = saved.local.away;
    saved.local.p.root.visible = saved.local.visible;
  }
  if (saved.juno) {
    const j = g.juno,
      sj = saved.juno;
    j.stranger = sj.stranger;
    j.goal = j.call = j.gen = j.solved = j.pend = j.plan = j.pl = j.trick = null;
    j.winding = false;
    j.a.wind = j.a.back = 0;
    j.be(sj.who);
    j.skill = sj.skill;
    j.nerve = sj.nerve;
    j.home = { ...sj.home };
    j.a.pos.copy(sj.pos);
    j.a.yaw = j.a.face = sj.yaw;
    if (sj.out) {
      j.leave();
    } else {
      j.out = false;
      g.sim.join(j.slot, sj.pos.x, sj.pos.y, sj.pos.z, sj.yaw);
      become(g.sim, j.slot, j.who.id);
      j.a.root.visible = true;
      if (sj.data) {
        j.equip(sj.data);
        j.a.hold = 1;
      }
      g.place1(j);
    }
  }
  if (saved.teo && !saved.teo.out) {
    const t = g.teo,
      st = saved.teo;
    t.out = false;
    g.sim.join(t.slot, st.pos.x, st.pos.y, st.pos.z, st.yaw);
    become(g.sim, t.slot, t.who.id);
    t.a.pos.copy(st.pos);
    t.a.yaw = t.a.face = st.yaw;
    t.home = { ...st.home };
    t.a.root.visible = true;
    if (t.data) {
      t.equip(t.data);
      t.a.hold = 1;
    }
    g.place1(t);
  }
}

/** place a kid cleanly on walkable ground at [x, z] (or [x, y, z]) */
function teleportKid(g, k, pt, yaw) {
  const x = Array.isArray(pt) ? pt[0] : pt.x;
  const z = Array.isArray(pt) ? (pt.length >= 3 ? pt[2] : pt[1]) : pt.z;
  const hintY = Array.isArray(pt) ? (pt.length >= 3 ? pt[1] : k.a.pos.y) : (pt.y ?? k.a.pos.y);
  const y = g.phys.ground(x, hintY + 1.4, z, g.phys.now, 'crew');
  k.a.pos.set(x, Number.isFinite(y) ? y : hintY, z);
  k.a.vel.set(0, 0, 0);
  if (Number.isFinite(yaw)) k.a.yaw = k.a.face = yaw;
  g.place1(k);
}

/** ensure player has a ball equipped from pocket (unless safeBall mode like Catch Gauntlet) */
function ensurePlayerBall(g) {
  if (g.you.data) {
    if (g.you.st !== 'hand') {
      g.you.equip(g.you.data);
      g.you.a.hold = 1;
    }
    return true;
  }
  const next = g.save.balls.find((b) => b.state === 'pocket');
  if (next) {
    g.you.equip(next);
    g.you.a.hold = 1;
    return true;
  }
  return false;
}

/** keep signature moves off during Adventure modes */
function suppressSigs(g) {
  for (const k of g.kids) {
    if (!k?.p) continue;
    k.p.sigOn = 0;
    k.p.meter = 0;
    if (k.b) k.b.sigR = 0;
  }
}

/** award confetti + crowd celebration */
function celebrateWin(g) {
  g.crowd?.();
  g.you.a.emote?.('big', 1.8);
  const p = g.you.a.pos;
  g.fx?.spray?.(V(p.x, p.y + 2.1, p.z), V(0, 1, 0), 54, 5.0, CONFETTI, 0.026, 1.15, 1.6);
  Snd.sfx.land(14);
}

/** inject crisp HUD styles once */
function ensureHudStyle() {
  if (typeof document === 'undefined' || document.getElementById('adv-hud-css')) return;
  const st = document.createElement('style');
  st.id = 'adv-hud-css';
  st.textContent = `
#adv-hud{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:26;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:6px;font-family:Risky,system-ui,sans-serif;max-width:min(94vw,540px)}
#adv-hud .adv-bar{pointer-events:auto;display:flex;align-items:center;gap:12px;background:#fffaf0ee;color:#1e1b45;border:3px solid #1e1b45;border-radius:14px;padding:7px 14px;box-shadow:0 4px 0 #1e1b45;flex-wrap:wrap;justify-content:center}
#adv-hud .adv-tag{font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;background:#1e1b45;color:#fffaf0;padding:2px 8px;border-radius:7px}
#adv-hud .adv-stat{font-size:15px;font-weight:800;white-space:nowrap}
#adv-hud .adv-clock{font-size:18px;font-weight:900;font-variant-numeric:tabular-nums;color:#1e1b45}
#adv-hud .adv-clock.hot{color:#e2413a}
#adv-hud .adv-prog{width:140px;height:10px;background:#1e1b4522;border:2px solid #1e1b45;border-radius:99px;overflow:hidden}
#adv-hud .adv-prog i{display:block;height:100%;background:linear-gradient(90deg,#ff5a1f,#ffd23f);transition:width .18s ease}
#adv-hud .adv-prog.won i{background:linear-gradient(90deg,#29c98a,#8fe3cf)}
#adv-hud .adv-sub{background:#1e1b45e6;color:#fffaf0;border-radius:10px;padding:5px 12px;font-size:13px;font-weight:700;text-align:center;max-width:90vw}
#adv-hud .adv-ticker{background:#ffd23ff2;color:#1e1b45;border:2.5px solid #1e1b45;border-radius:10px;padding:5px 12px;font-size:13px;font-weight:800;box-shadow:0 3px 0 #1e1b45;text-align:center}
#adv-hud .adv-dim{opacity:.25}
#adv-hud .adv-quit{--s:none;background:#fffaf0;color:#1e1b45;border:2px solid #1e1b45;border-radius:8px;padding:2px 8px;min-height:0;font:inherit;font-size:12px;font-weight:800;cursor:pointer}
#adv-hud .adv-quit::before,#adv-hud .adv-quit::after{display:none!important}
#adv-hud .adv-quit:hover{background:#ff5a1f;color:#fffaf0}
`;
  document.head.append(st);
}

function mountHud(g) {
  if (typeof document === 'undefined') return null;
  ensureHudStyle();
  let el = document.getElementById('adv-hud');
  if (!el) {
    el = document.createElement('div');
    el.id = 'adv-hud';
    const host = document.getElementById('hud') || document.getElementById('ui') || document.body;
    host.append(el);
    el.addEventListener('pointerdown', (ev) => {
      if (ev.target.closest?.('[data-adv-quit]')) {
        ev.preventDefault();
        ev.stopPropagation();
        g.advModeCancel();
      }
    });
  }
  return el;
}

function removeHud() {
  if (typeof document === 'undefined') return;
  document.getElementById('adv-hud')?.remove();
}

function drawHud(g, s, html) {
  if (!s) return;
  if (s._hudKey === html) return;
  s._hudKey = html;
  const el = mountHud(g);
  if (el) el.innerHTML = html;
}

// ============================================================================
// Catch Gauntlet: 60Hz Physically-Verified Throw Solver
// ============================================================================

/** collect callable non-floor surfaces near a point for aiming */
function nearbyTargets(g, origin, radius = 19) {
  const S = g.phys.surf,
    out = [];
  for (const c of g.place.col) {
    const q = S[c.s];
    if (!q?.call || q.shy || FLOOR(c.s) || q.risk === 0 || ['juno', 'teo', 'you', 'railing', 'steps'].includes(c.s))
      continue;
    if (!c.c) continue;
    const d = Math.hypot(c.c[0] - origin.x, c.c[2] - origin.z);
    if (d > radius || c.c[1] - origin.y > 7.5) continue;
    const h = Array.isArray(c.h) ? c.h : [c.r || 0.3, c.h || 0.3, c.r || 0.3];
    const yaw = c.t === 'box' && Array.isArray(c.r) ? c.r[0] : 0;
    out.push({ s: c.s, c: c.c, h, yaw });
  }
  return out;
}

/** line of sight check between thrower and catcher */
function clearSight(phys, a, b, t) {
  const dx = b.x - a.x,
    dy = b.y + 1.45 - (a.y + 1.45),
    dz = b.z - a.z,
    l = Math.hypot(dx, dy, dz);
  if (l < 0.8) return false;
  return phys.ray(a.x, a.y + 1.45, a.z, dx / l, dy / l, dz / l, l, t, 0, 'crew') >= l - 0.35;
}

/** simulate one candidate throw at 60Hz and verify reachability & catch window */
function verifyGauntletThrow(g, T, P, bStart, tier, round) {
  const phys = g.phys,
    cf = g.cf,
    t0 = bStart.t,
    b = { ...bStart };
  const nonFloor = new Set();
  let bounces = 0,
    floorRun = 0,
    dead = false,
    peakY = b.y,
    lastS = null,
    winT = 0,
    bestD = 99,
    minReq = 99,
    maxH = 0,
    firstT = 0,
    catchAt = null;
  const maxSpeed = 4.45;
  const react = 0.55;
  const minWin = [0.32, 0.26, 0.23, 0.21, 0.2][round - 1] ?? 0.2;
  const reqWin = tier >= 2 ? 0.18 : minWin;

  simulate(
    phys,
    b,
    4.2,
    (e) => {
      if (e.v < 0.5) return;
      bounces++;
      lastS = e.s;
      if (FLOOR(e.s)) {
        floorRun++;
        if (floorRun > 2) {
          dead = true;
          return false;
        }
      } else {
        floorRun = 0;
        if (phys.surf[e.s]?.call) nonFloor.add(e.s);
      }
      if (cf.ride?.[e.s]) {
        dead = true;
        return false;
      }
    },
    (q, i) => {
      peakY = Math.max(peakY, q.y);
      const t = (i + 1) * DT;
      if (q.wet || q.y < cf.seaY + 0.3 || Math.abs(q.x) > cf.bounds[0] - 0.5 || Math.abs(q.z) > cf.bounds[1] - 0.5) {
        dead = true;
        return false;
      }
      if (cf.holes?.length && swallowed(cf.holes, q)) {
        dead = true;
        return false;
      }
      if (lastS && cf.ride?.[lastS]) {
        const rd = cf.ride[lastS];
        if (Math.abs(q[rd[2]]) > rd[3] && (!rd[4] || rd[4](q))) {
          dead = true;
          return false;
        }
      }
      if (t < react || bounces < 1) return;
      // ground under the ball right here
      const gy = phys.ground(q.x, q.y + 0.5, q.z, t0, 'crew');
      if (!Number.isFinite(gy) || Math.abs(gy - P.y) > 1.25) return;
      const h = q.y - gy;
      const hiLimit = round === 5 && tier === 0 ? 2.3 : 1.85;
      if (h < 0.45 || h > hiLimit) return;
      const D = Math.hypot(q.x - P.x, q.z - P.z);
      const req = Math.max(0, D - 0.55) / Math.max(0.05, t - react);
      if (req <= maxSpeed && D < 12) {
        if (phys.near(q.x, gy + 0.85, q.z, t0, 'crew').d < 0.3) return;
        winT += DT;
        if (!firstT) firstT = t;
        if (req < minReq) minReq = req;
        if (D < bestD) bestD = D;
        if (h > maxH) maxH = h;
        catchAt = { x: q.x, y: q.y, z: q.z, t };
      }
    },
  );

  if (dead || winT < reqWin || minReq > maxSpeed || !catchAt) return null;

  // round escalation rules (relaxed progressively across tiers 0 -> 1 -> 2)
  if (tier === 0) {
    if (round === 1 && (nonFloor.size < 1 || bestD > 4.0 || minReq > 2.6)) return null;
    if (round === 2 && (nonFloor.size < 1 || (peakY - P.y < 2.6 && bestD < 2.0))) return null;
    if (round === 3 && nonFloor.size < 2) return null;
    if (round === 4 && (bounces < 2 || nonFloor.size < 1 || minReq < 1.2)) return null;
    if (round === 5 && bestD < 2.8 && maxH < 1.65) return null;
  } else if (tier === 1) {
    if (round >= 3 && bounces < 2) return null;
    if (round === 5 && bestD < 1.8 && maxH < 1.55) return null;
  }
  return { T, P, b0: bStart, winT, minReq, bestD, bounces, distinct: nonFloor.size, peakY, maxH, catchAt };
}

/** build a guaranteed gentle 1-ground-bounce fallback if tight geometry resisted all sampled surfaces */
function fallbackGauntletThrow(g, grid, ballSpec, tall) {
  const phys = g.phys,
    t0 = phys.now;
  let pair = null;
  for (let i = 0; i < Math.min(grid.length, 160); i++) {
    const a = grid[i];
    for (let j = i + 1; j < Math.min(grid.length, 160); j += 3) {
      const c = grid[j],
        d = Math.hypot(a.x - c.x, a.z - c.z);
      if (d >= 3.2 && d <= 7.5 && Math.abs(a.y - c.y) < 0.6 && clearSight(phys, a, c, t0)) {
        pair = [a, c];
        break;
      }
    }
    if (pair) break;
  }
  const P = pair ? pair[0] : { x: g.you.a.pos.x, y: g.you.a.pos.y, z: g.you.a.pos.z };
  const T = pair ? pair[1] : { x: g.juno.a.pos.x, y: g.juno.a.pos.y, z: g.juno.a.pos.z };
  const yaw = Math.atan2(P.x - T.x, P.z - T.z);
  const hand = handOf({ x: T.x, y: T.y, z: T.z, tall }, yaw, 0);
  const mid = { x: (T.x + P.x) * 0.5, y: Math.min(T.y, P.y) + 0.04, z: (T.z + P.z) * 0.5 };
  for (const pw of [0.28, 0.38, 0.48, 0.2, 0.58]) {
    const b0 = launchFrom(fit({ ...BF, ...ballSpec, skip: 'you' }), hand, mid, pw, 0, t0);
    const ok = verifyGauntletThrow(g, T, P, b0, 2, 1);
    if (ok) return ok;
  }
  // last-resort soft lob straight toward P's chest height after ground hop
  const b0 = launchFrom(fit({ ...BF, ...ballSpec, skip: 'you' }), hand, mid, 0.34, 0, t0);
  return { T, P, b0, winT: 0.3, minReq: 0.5, bestD: 1.0, bounces: 1, distinct: 0, peakY: hand.y, maxH: 1.2 };
}

/** create incremental solver state for one Catch Gauntlet round */
function makeGauntletSolver(g, s) {
  const origin = s.origin;
  const targets = nearbyTargets(g, origin, 20);
  const t0 = g.phys.now;
  const pairs = [];
  const G = s.grid;
  for (let n = 0; n < 120 && pairs.length < 28; n++) {
    const T = G[Math.floor(Math.random() * G.length)];
    const P = G[Math.floor(Math.random() * G.length)];
    if (!T || !P) break;
    const d = Math.hypot(T.x - P.x, T.z - P.z);
    if (d < 2.8 || d > 11.5 || Math.abs(T.y - P.y) > 2.2) continue;
    if (!clearSight(g.phys, T, P, t0)) continue;
    pairs.push([T, P]);
  }
  if (!pairs.length && G.length >= 2) pairs.push([G[0], G[Math.min(G.length - 1, 8)]]);
  return {
    targets,
    pairs,
    tier: 0,
    tries: 0,
    maxPerTier: 140,
    tall: g.juno.p.tall || 1.72,
    spec: g.juno.spec(),
  };
}

/** run up to `budgetMs` of Gauntlet throw solving; returns solved object or null if still working */
function stepGauntletSolver(g, s, budgetMs = 8) {
  const sv = s.solver;
  if (!sv) return null;
  const end = performance.now() + budgetMs;
  const t0 = g.phys.now;
  while (performance.now() < end) {
    if (sv.tier > 2) return fallbackGauntletThrow(g, s.grid, sv.spec, sv.tall);
    const pair = sv.pairs[Math.floor(Math.random() * sv.pairs.length)];
    if (!pair) return fallbackGauntletThrow(g, s.grid, sv.spec, sv.tall);
    const [T, P] = pair;
    let aim;
    const useWall = sv.targets.length > 0 && (sv.tier < 2 || Math.random() < 0.72);
    if (useWall) {
      const k = sv.targets[Math.floor(Math.random() * sv.targets.length)];
      const c = Math.cos(k.yaw),
        sn = Math.sin(k.yaw);
      const lx = (Math.random() * 2 - 1) * k.h[0],
        lz = (Math.random() * 2 - 1) * k.h[2];
      aim = {
        x: k.c[0] + lx * c + lz * sn,
        y: clamp(k.c[1] + (Math.random() * 2 - 1) * Math.min(k.h[1], 2.5), T.y + 0.3, T.y + 4.8),
        z: k.c[2] - lx * sn + lz * c,
      };
    } else {
      const f = 0.35 + Math.random() * 0.4;
      aim = {
        x: T.x + (P.x - T.x) * f + (Math.random() - 0.5) * 1.4,
        y: Math.min(T.y, P.y) + 0.04,
        z: T.z + (P.z - T.z) * f + (Math.random() - 0.5) * 1.4,
      };
    }
    const yaw = Math.atan2(aim.x - T.x, aim.z - T.z);
    const hand = handOf({ x: T.x, y: T.y, z: T.z, tall: sv.tall }, yaw, 0);
    const lob = s.round === 2 ? Math.random() < 0.55 : Math.random() < 0.25;
    const power = 0.22 + Math.random() * 0.68;
    const b0 = launchFrom(fit({ ...BF, ...sv.spec, skip: 'you' }), hand, aim, power, lob, t0);
    const hit = verifyGauntletThrow(g, T, P, b0, sv.tier, s.round);
    if (hit) return hit;
    if (++sv.tries >= sv.maxPerTier) {
      sv.tier++;
      sv.tries = 0;
    }
  }
  return null;
}

// ============================================================================
// Dare Contract: Fair Procedural Dare Solver (without colliding with `this.run`)
// ============================================================================

function stepContractDare(g, s, dt) {
  const D = s.dareGen,
    k = g.you;
  if (!D || (D.t -= dt) > 0 || k.st !== 'hand') return;
  const at = D.home || k.a.pos;
  const p = { x: at.x, y: at.y, z: at.z, tall: k.p.tall };
  const n = s.done || 0;
  const seen = (s.seen ||= []);
  if (!D.gen) {
    D.gen = solve(g.phys, g.place, g.movers, p, { x: p.x, y: p.y + handHigh(p.tall), z: p.z }, k.spec(), {
      tries: 1000,
      enough: 80,
      parts: n < 1 ? 0 : 0.35,
    });
  }
  for (let i = 0; i < 4; i++) {
    if (!D.cand) {
      const r = D.gen.next();
      if (!r.done) continue;
      D.cand = shortlist(r.value, n, seen);
      D.res = [];
      return;
    }
    if (D.cand.length) {
      D.res.push(whole(rating(g.odds('you'), D.cand.shift(), p, n, undefined)));
      return;
    }
    const best = D.res.filter((q) => q.s > -4).sort((a, b) => b.s - a.s)[0];
    D.cand = null;
    if (!best) {
      s.seen = [];
      D.gen = null;
      if ((D.tries = (D.tries || 0) + 1) > 2) {
        const [x, y, z] = g.cf.respawn;
        D.home = { x, y: g.phys.ground(x, y + 1.5, z, g.phys.now, 'crew'), z };
      }
      return;
    }
    const call = { ...newCall(), ...twist(g.odds('you'), best, p, n) };
    seen.push(call.hits.join());
    if (seen.length > 7) seen.shift();
    s.dareGen = null;
    s.activeCall = call;
    s.activeText = brief(sentence(call, g.phys.surf));
    s.spot = D.home ? { x: p.x, y: p.y, z: p.z } : null;
    g.call = k.call = cloneCall(call);
    Snd.sfx.dare();
    return;
  }
}

// ============================================================================
// Offline Top Shot: Rival AI Solver (Set & Copy)
// ============================================================================

function stepTopRival(g, s, dt) {
  const j = g.juno;
  if (!j || j.out) return;
  j.tossT = 99; // never random idle-toss
  if (s.phase === 'show' || s.phase === 'result') {
    j.goal = null;
    j.a.vel.set(0, 0, 0);
    return;
  }
  if (j.st === 'fly' || j.st === 'loose' || j.pend) return;

  // countdown before rival starts thinking about next shot
  if ((s.aiWait -= dt) > 0) return;

  if (s.phase === 'set') {
    if (!s.aiGen) {
      const spotRaw = pick(g.cf.spots || [[j.a.pos.x, j.a.pos.z]]);
      const sx = spotRaw[0] + (Math.random() - 0.5) * 1.4;
      const sz = spotRaw[1] + (Math.random() - 0.5) * 1.4;
      j.home = { x: sx, z: sz };
      if (Math.hypot(j.a.pos.x - sx, j.a.pos.z - sz) > 1.2) {
        s.aiWait = 0.6;
        return;
      }
      s.aiGen = solve(
        g.phys,
        g.place,
        g.movers,
        j.a.pos,
        { x: j.a.pos.x, y: j.a.pos.y + handHigh(j.p.tall), z: j.a.pos.z },
        j.spec(),
        { tries: 700, enough: 45, parts: 0.25 },
      );
      s.aiSolved = null;
    }
    for (let i = 0; i < 3 && s.aiGen && !s.aiSolved; i++) {
      const r = s.aiGen.next();
      if (r.done) s.aiSolved = r.value;
    }
    if (s.aiSolved) {
      const want = 3.2 + s.round * 1.4 + Math.random() * 2.2;
      const list = s.aiSolved
        .sort((a, b) => Math.abs(a.r - want) - Math.abs(b.r - want))
        .slice(0, 8)
        .map((q) => ({ q, st: sturdiness(g.phys, q, j.a.pos, 6, 0.025) }))
        .sort((a, b) => b.st - a.st)
        .map((x) => x.q);
      s.aiGen = null;
      s.aiSolved = null;
      const pickShot = list[0];
      if (!pickShot) {
        s.aiWait = 2.0;
        return;
      }
      s.aiShot = pickShot;
      j.call = cloneCall(pickShot.call);
      j.a.yaw = Math.atan2(pickShot.b.vx, pickShot.b.vz);
      j.winding = true;
      s.aiWind = 0.9;
    }
  } else if (s.phase === 'copy' && !s.done.rival && s.best) {
    // make sure rival stands near the X
    const [bx, , bz] = s.best.from;
    if (Math.hypot(j.a.pos.x - bx, j.a.pos.z - bz) > 2.2) {
      j.home = { x: bx + 0.9, z: bz };
      s.aiWait = 0.5;
      return;
    }
    if (!s.aiGen) {
      s.aiGen = solve(
        g.phys,
        g.place,
        g.movers,
        j.a.pos,
        { x: j.a.pos.x, y: j.a.pos.y + handHigh(j.p.tall), z: j.a.pos.z },
        j.spec(),
        { call: s.best.call, tries: 1600, enough: 16, parts: 0.3 },
      );
      s.aiSolved = null;
    }
    for (let i = 0; i < 4 && s.aiGen && !s.aiSolved; i++) {
      const r = s.aiGen.next();
      if (r.done) s.aiSolved = r.value;
    }
    if (s.aiSolved) {
      const list = s.aiSolved
        .slice(0, 10)
        .map((q) => ({ q, st: sturdiness(g.phys, q, j.a.pos, 6, 0.025) }))
        .sort((a, b) => b.st - a.st)
        .map((x) => x.q);
      s.aiGen = null;
      s.aiSolved = null;
      const pickShot = list[0] || (s.best.who === 'rival' && s.best.b0 ? { b: s.best.b0, call: s.best.call } : null);
      if (!pickShot) {
        s.aiWait = 3.5;
        return;
      }
      s.aiShot = pickShot;
      j.call = cloneCall(s.best.call);
      j.a.yaw = Math.atan2(pickShot.b.vx, pickShot.b.vz);
      j.winding = true;
      s.aiWind = 0.95;
    }
  }

  // fire after wind-up
  if (s.aiShot && s.aiWind > 0) {
    j.a.vel.set(0, 0, 0);
    if ((s.aiWind -= dt) <= 0) {
      const sh = s.aiShot;
      s.aiShot = null;
      j.winding = false;
      const b = { ...sh.b, t: g.phys.now, skip: j.id };
      const R_ = risk(j.call || newCall(), g.phys.surf);
      const hitChance = clamp(0.92 - R_ * (j.nerve ?? 0.055), 0.25, 0.88);
      const slip = Math.random() > hitChance;
      const err = (j.skill ?? 0.014) * (slip ? 6 + Math.random() * 4 : 1);
      const sp = Math.hypot(b.vx, b.vz);
      const jit = () => 1 + (Math.random() + Math.random() - 1) * err * 1.4;
      b.vx = b.vx * jit() + (Math.random() - 0.5) * err * sp;
      b.vy *= jit();
      b.vz = b.vz * jit() + (Math.random() - 0.5) * err * sp;
      const spd = Math.hypot(b.vx, b.vy, b.vz) || 1;
      const clamped = clamp(spd, speedOf(0, 0, j.b), speedOf(1, 0, j.b)) / spd;
      b.vx *= clamped;
      b.vy *= clamped;
      b.vz *= clamped;
      g.throwSoon(j, b, !!j.call?.back);
      j.goal = 'chase';
      j.tt = 0;
      j.re = 0;
      j.spun = false;
      s.aiWait = s.phase === 'set' ? 9.5 + Math.random() * 3.5 : 8.0 + Math.random() * 3.0;
    }
  }
}

// ============================================================================
// Exported Mixin
// ============================================================================

export const AdventureModes = {
  /** active Adventure mode descriptor, or null */
  advModeActive() {
    return this._adv || null;
  },

  /** optional spot marker for hud.js (`world.x`) during Top Shot or Dare Contracts */
  advSpot() {
    const s = this._adv;
    if (!s) return null;
    if (s.kind === 'top' && (s.phase === 'show' || s.phase === 'copy') && s.best?.from) {
      const [x, y, z] = s.best.from;
      return { x, y, z };
    }
    if (s.kind === 'dare' && s.spot) return s.spot;
    return null;
  },

  /** true when timed/structured challenge should fast auto-toss instead of manual searching() */
  advModeLooseGuard(k) {
    const s = this._adv;
    if (!s || k !== this.you) return false;
    return s.kind === 'jam' || s.kind === 'top' || s.kind === 'dare' || s.kind === 'catch';
  },

  /** dispatch any challenge or town boss by ch.mode */
  startAdventureChallenge(ch) {
    if (!ch || this.net || this.sneak) return false;
    if (this.run) this.endRun();
    if (this.match) this.dropMatch();
    if (this._adv) this.advModeCleanup();
    this.closeSheet();
    suppressSigs(this);
    const mode = ch.mode || (ch.boss ? 'boss' : 'jam');
    if (mode === 'jam') return this.startTapeJam(ch);
    if (mode === 'catch') return this.startCatchGauntlet(ch);
    if (mode === 'top') return this.startOfflineTopShot(ch);
    if (mode === 'dare') return this.startDareContract(ch);
    if (mode === 'boss') return this.startBossBattle(ch);
    return false;
  },

  // --------------------------------------------------------------------------
  // 1. Tape Jam
  // --------------------------------------------------------------------------
  startTapeJam(ch) {
    if (!ensurePlayerBall(this)) {
      this.ui.say(this.voices()[0]?.name || 'Crew', 'Grab a ball from the machine first.', 3.2);
      return false;
    }
    const time = ch.time || 90;
    const target = ch.target || 450;
    this.call = this.you.call = null;
    this.editing = false;
    this._adv = {
      kind: 'jam',
      ch,
      title: ch.title || 'Tape Jam',
      challenger: ch.name || '',
      time,
      left: time,
      target,
      score: 0,
      streak: 0,
      landed: 0,
      overtime: false,
      overtimeT: 0,
      beatTarget: false,
      wasEditing: false,
      callPauseLeft: 0,
      parkourThisThrow: false,
      abilityThisThrow: false,
      seenKeys: new Map(),
      spots: new Set(),
      usedBalls: new Map(),
      lastBall: null,
      ticker: null,
      _hudKey: '',
    };
    trackBall(this._adv, this.you.data);
    Snd.sfx.tape();
    this.ui.stamp(ch.title || 'Tape Jam', `Score ${target} in ${time}s`, 'good', 2.2);
    return true;
  },

  // --------------------------------------------------------------------------
  // 2. Catch Gauntlet (uses your own ball — starts with a physical handoff toss)
  // --------------------------------------------------------------------------
  startCatchGauntlet(ch) {
    if (!ensurePlayerBall(this)) {
      this.ui.say(this.voices()[0]?.name || 'Crew', 'Grab a ball from the machine first.', 3.2);
      return false;
    }
    const playerBall = this.you.data;
    const { saved } = useChallenger(this, ch, { hideTeo: true });
    // challenger starts empty-handed, waiting for your handoff toss
    this.juno.st = 'none';
    this.juno.ball.visible = false;
    this.juno.a.hold = 0;
    this.juno.a.reach = null;
    this.call = this.you.call = null;
    this.editing = false;
    // build walkable BFS grid near arena/challenger
    const startPt = ch.at
      ? (() => {
          const ax = ch.at[0],
            az = ch.at[ch.at.length >= 3 ? 2 : 1],
            ay = this.phys.ground(ax, this.you.a.pos.y + 1.4, az, this.phys.now, 'crew');
          return { x: ax, y: Number.isFinite(ay) ? ay : this.you.a.pos.y, z: az };
        })()
      : { x: this.you.a.pos.x, y: this.you.a.pos.y, z: this.you.a.pos.z };
    const gen = this.waysTo(startPt);
    let grid = [startPt];
    for (let i = 0; i < 32; i++) {
      const r = gen.next();
      if (r.value) grid = r.value;
      if (r.done || grid.length >= 600) break;
    }
    // position challenger at startPt and player ~3.4m away with clear line of sight for the handoff toss
    const me = this.you,
      j = this.juno;
    const curD = Math.hypot(me.a.pos.x - startPt.x, me.a.pos.z - startPt.z);
    const curOk =
      curD >= 2.5 &&
      curD <= 5.5 &&
      Math.abs(me.a.pos.y - startPt.y) < 1.2 &&
      clearSight(this.phys, me.a.pos, startPt, this.phys.now);
    let playerPt = curOk ? { x: me.a.pos.x, y: me.a.pos.y, z: me.a.pos.z } : null;
    if (!playerPt) {
      let best = null,
        bestScore = 999;
      for (const pt of grid) {
        const d = Math.hypot(pt.x - startPt.x, pt.z - startPt.z);
        if (d < 2.6 || d > 5.2 || Math.abs(pt.y - startPt.y) > 1.0) continue;
        if (!clearSight(this.phys, pt, startPt, this.phys.now)) continue;
        const sc = Math.abs(d - 3.5);
        if (sc < bestScore) {
          bestScore = sc;
          best = pt;
        }
      }
      playerPt = best || { x: me.a.pos.x, y: me.a.pos.y, z: me.a.pos.z };
    }
    const yawP = Math.atan2(startPt.x - playerPt.x, startPt.z - playerPt.z);
    const yawJ = Math.atan2(playerPt.x - startPt.x, playerPt.z - startPt.z);
    teleportKid(this, j, startPt, yawJ);
    j.home = { x: startPt.x, z: startPt.z };
    if (!curOk) teleportKid(this, me, playerPt, yawP);
    else me.a.yaw = me.a.face = yawP;
    this.yaw = yawP;
    this.pitch = 0.04;

    this._adv = {
      kind: 'catch',
      ch,
      title: ch.title || 'Catch Gauntlet',
      challenger: ch.name || this.juno.name,
      rounds: ch.rounds || 5,
      round: 1,
      strikes: ch.strikes || 3,
      maxStrikes: ch.strikes || 3,
      phase: 'handoff',
      phaseT: 0,
      roundSettled: false,
      wetPending: false,
      origin: startPt,
      grid,
      saved,
      playerBall,
      usedBalls: new Map(),
      lastBall: playerBall,
      plan: null,
      solver: null,
      _hudKey: '',
    };
    Snd.sfx.tape();
    this.ui.stamp(`Hand off ${playerBall.name}`, `Throw it to ${this._adv.challenger} to begin`, 'good', 2.4);
    this.ui.say(this._adv.challenger, `Toss me ${playerBall.name} to start!`, 3.2);
    return true;
  },

  // --------------------------------------------------------------------------
  // 3. Offline Top Shot
  // --------------------------------------------------------------------------
  startOfflineTopShot(ch) {
    if (!ensurePlayerBall(this)) {
      this.ui.say(this.voices()[0]?.name || 'Crew', 'Grab a ball from the machine first.', 3.2);
      return false;
    }
    const { saved } = useChallenger(this, ch, { hideTeo: true });
    this.call = this.you.call = null;
    this.editing = false;
    this._adv = {
      kind: 'top',
      ch,
      title: ch.title || 'Top Shot',
      challenger: ch.name || this.juno.name,
      rounds: ch.rounds || 3,
      round: 1,
      phase: 'set',
      left: ch.setTime || 40,
      pts: { you: 0, rival: 0 },
      best: null,
      done: { you: false, rival: false },
      firstCopied: false,
      extended: false,
      aiWait: 3.5,
      aiGen: null,
      aiSolved: null,
      aiShot: null,
      aiWind: 0,
      saved,
      usedBalls: new Map(),
      lastBall: null,
      _hudKey: '',
    };
    trackBall(this._adv, this.you.data);
    Snd.sfx.tape();
    this.ui.stamp(ch.title || 'Top Shot', `Round 1 of ${ch.rounds || 3} · Set the best shot`, 'good', 2.2);
    return true;
  },

  // --------------------------------------------------------------------------
  // 4. Dare Contracts
  // --------------------------------------------------------------------------
  startDareContract(ch) {
    if (!ensurePlayerBall(this)) {
      this.ui.say(this.voices()[0]?.name || 'Crew', 'Grab a ball from the machine first.', 3.2);
      return false;
    }
    const contract = ch.contract || (ch.dares?.length ? 'tour' : ch.target ? 'score' : 'streak');
    const lives = ch.lives || 3;
    const s = (this._adv = {
      kind: 'dare',
      ch,
      title: ch.title || 'Dare Contract',
      challenger: ch.name || '',
      contract,
      lives,
      maxLives: lives,
      idx: 0,
      done: 0,
      need: ch.count || 3,
      score: 0,
      target: ch.target || 500,
      streak: 0,
      queue: [],
      seen: [],
      spot: null,
      activeCall: null,
      activeText: '',
      dareGen: null,
      usedBalls: new Map(),
      lastBall: null,
      _hudKey: '',
    });
    trackBall(s, this.you.data);
    if (contract === 'tour') {
      const table = this.cf.dares || [];
      const ids = ch.dares?.length ? ch.dares : table.slice(0, 3).map((d) => d[0]);
      for (const id of ids) {
        const entry = table.find((d) => d[0] === id);
        if (entry) s.queue.push({ id: entry[0], label: entry[1], call: cloneCall(entry[2]) });
      }
      if (!s.queue.length && table.length) {
        for (const entry of table.slice(0, 3))
          s.queue.push({ id: entry[0], label: entry[1], call: cloneCall(entry[2]) });
      }
      s.need = s.queue.length || 3;
      this._advLoadTourDare(s);
    } else {
      s.dareGen = { t: 0.4, gen: null };
      this.call = this.you.call = null;
    }
    Snd.sfx.tape();
    const sub =
      contract === 'tour'
        ? `${s.need} dares · ${lives} lives`
        : contract === 'score'
          ? `Score ${s.target} · ${lives} lives`
          : `Land ${s.need} dares · ${lives} lives`;
    this.ui.stamp(s.title, sub, 'good', 2.0);
    return true;
  },

  _advLoadTourDare(s) {
    const cur = s.queue[s.idx];
    if (!cur) return;
    s.activeCall = cloneCall(cur.call);
    s.activeText = cur.label;
    s.spot = null;
    this.call = this.you.call = cloneCall(cur.call);
    Snd.sfx.dare();
  },

  // --------------------------------------------------------------------------
  // 5. Town Boss RISKY Battle
  // --------------------------------------------------------------------------
  startBossBattle(boss) {
    if (!ensurePlayerBall(this)) {
      this.ui.say(this.voices()[0]?.name || 'Crew', 'Grab a ball from the machine first.', 3.2);
      return false;
    }
    const { saved } = useChallenger(this, boss, {
      hideTeo: true,
    });
    this.juno.skill = boss.skill ?? 0.009;
    this.juno.nerve = boss.nerve ?? 0.042;
    // position at boss arena if provided
    if (boss.arena) {
      const a = boss.arena;
      if (a.you && a.boss) {
        const yawY = a.you[2] ?? Math.atan2(a.boss[0] - a.you[0], a.boss[1] - a.you[1]);
        const yawB = a.boss[2] ?? Math.atan2(a.you[0] - a.boss[0], a.you[1] - a.boss[1]);
        teleportKid(this, this.you, a.you.slice(0, 2), yawY);
        teleportKid(this, this.juno, a.boss.slice(0, 2), yawB);
        this.yaw = yawY;
        this.juno.home = { x: this.juno.a.pos.x, z: this.juno.a.pos.z };
      } else if (Array.isArray(a)) {
        const ax = a[0],
          az = a.length >= 3 ? a[2] : a[1];
        teleportKid(this, this.you, [ax - 1.4, az], Math.PI * 0.5);
        teleportKid(this, this.juno, [ax + 1.4, az], -Math.PI * 0.5);
        this.yaw = Math.PI * 0.5;
        this.juno.home = { x: this.juno.a.pos.x, z: this.juno.a.pos.z };
      }
    }
    // gather nearby townsfolk to watch & cheer
    const center = this.you.a.pos;
    for (const p of this.locals?.list || []) {
      if (p.away || p.d.in) continue;
      if (Math.hypot(p.pos.x - center.x, p.pos.z - center.z) < 22) {
        p.turnTo = Math.atan2(center.x - p.pos.x, center.z - p.pos.z);
        p.clap(true);
      }
    }
    this.startMatch([this.juno], undefined, { word: 'RISKY', title: boss.title || boss.name || 'Town Boss' });
    if (this.match) this.match.boss = boss;
    this._adv = {
      kind: 'boss',
      ch: boss,
      boss,
      challenger: boss.name || 'Boss',
      title: boss.title || boss.name || 'Town Boss',
      turns: 0,
      usedBalls: new Map(),
      lastBall: null,
      saved,
      _hudKey: '',
    };
    trackBall(this._adv, this.you.data);
    if (boss.intro) this.ui.say(boss.name || 'Boss', boss.intro, 4.2);
    return true;
  },

  /** called from match.js:endMatch when `this.match?.boss` finishes */
  advMatchEnded(won) {
    const s = this._adv;
    const boss = s?.boss || this.match?.boss;
    if (!boss) return false;
    const snap = partialSnapshot(this, s);
    // ensure match state is torn down cleanly
    this.match = null;
    this.lendFrame?.(true);
    this.world.x.visible = false;
    this.call = this.you.call = null;
    this.ui.score(null);
    this.you.name = 'You';
    this.youAre?.();
    restoreChallenger(this, s?.saved);
    removeHud();
    this._adv = null;

    if (won) {
      const { id: townId, t } = townAdv(this);
      const coins = clamp(boss.coins || 15, 12, 25);
      const paid = this.pay(coins);
      this.save.stats.wins = (this.save.stats.wins || 0) + 1;
      const rewards = rewardChallengeBalls(this, s, {
        won: true,
        detail: `Beat ${boss.name || 'Boss'} at R-I-S-K-Y`,
      });
      if (this.you.data && !this.you.data.house) this.wishEvent?.(this.you.data, { type: 'win' });
      t.boss = { done: true, byBall: this.you.data?.name || '', at: Date.now() };
      this.persist();
      celebrateWin(this);
      // nearby locals celebrate
      const c = this.you.a.pos;
      for (const p of this.locals?.list || []) {
        if (!p.away && !p.d.in && Math.hypot(p.pos.x - c.x, p.pos.z - c.z) < 22) p.clap(true);
      }
      this.advRefreshWorld?.();
      const bondText = formatBondSummary(rewards);
      this.advCelebrateStamp?.(townId, boss, bondText);
      if (boss.winLine) this.ui.say(boss.name || 'Boss', boss.winLine, 4.5);
      if (!this.ui.open) {
        const ballLine = bondText ? `<p><b>${esc(bondText)}</b></p>` : '';
        this.openSheet(
          `<div><h2>${esc(boss.name || 'Town Boss')} beaten!</h2><p>${esc(boss.winLine || 'The square belongs to you today.')}</p>${ballLine}<p><b>${esc(paid || `+${coins} coins`)}</b></p><div class="row"><button class="hot" data-a="close" autofocus>Continue</button><button data-a="again">Rematch</button></div></div>`,
          { again: () => this.startBossBattle(boss) },
        );
      }
    } else {
      const rewards = snap.ok
        ? rewardChallengeBalls(this, s, { partial: true, detail: snap.detail, progressFrac: snap.frac })
        : [];
      if (rewards.length) this.persist();
      Snd.sfx.bail();
      this.ui.stamp(`${boss.name || 'Boss'} wins`, '', 'lose', 3);
      if (boss.loseLine) this.ui.say(boss.name || 'Boss', boss.loseLine, 4.5);
      const bondText = formatBondSummary(rewards);
      const bondLine = bondText ? `<p><b>${esc(bondText)}</b> (${esc(snap.detail)})</p>` : '';
      this.openSheet(
        `<div><h2>${esc(boss.name || 'Town Boss')} took the set</h2><p>${esc(boss.loseLine || 'Run it back whenever you are ready.')}</p>${bondLine}<div class="row"><button class="hot" data-a="again" autofocus>Rematch</button><button data-a="close">Continue</button></div></div>`,
        { again: () => this.startBossBattle(boss) },
      );
    }
    return true;
  },

  // --------------------------------------------------------------------------
  // Per-Frame Update
  // --------------------------------------------------------------------------
  advModeFrame(dt) {
    const s = this._adv;
    if (!s || this.mode !== 'play') return;
    suppressSigs(this);

    const k = this.you;
    // If the ball handed off in Catch Gauntlet was genuinely lost (sea, bus, drain, grate, over),
    // record partial history/bond immediately and cleanly exit Catch without touching any open farewell sheet.
    if (s.kind === 'catch' && s.playerBall && s.playerBall.state !== 'pocket') {
      const snap = partialSnapshot(this, s);
      const rewards = snap.ok
        ? rewardChallengeBalls(this, s, { partial: true, detail: snap.detail, progressFrac: snap.frac })
        : [];
      if (rewards.length) this.persist();
      this.advModeCleanup({ keepBall: true });
      if (!this.ui.open) {
        const bondText = formatBondSummary(rewards);
        this.ui.stamp('Gauntlet ended', bondText || `${s.playerBall.name} is gone`, 'bad', 2.8);
      }
      return;
    }

    // Pause mode clocks while a modal sheet (farewell, bag, etc.) is open
    if (this.ui.open) return;

    // Track pocket ball swaps mid-challenge (except during Catch handoff before tossing)
    if (k.data && !k.data.house && !(s.kind === 'catch' && s.phase === 'handoff')) {
      trackBall(s, k.data);
    }

    // 1. Check ball loss recovery in non-gauntlet, non-boss modes
    if (s.kind !== 'catch' && s.kind !== 'boss' && !k.data) {
      const next = this.save.balls.find((b) => b.state === 'pocket');
      if (next) {
        k.equip(next);
        k.a.hold = 1;
        trackBall(s, next);
        this.ui.say(this.voices()[0]?.name || 'Crew', `Next ball up: ${next.name}.`, 2.4);
      } else {
        const snap = partialSnapshot(this, s);
        if (snap.ok) {
          rewardChallengeBalls(this, s, { partial: true, detail: snap.detail, progressFrac: snap.frac });
          this.persist();
        }
        this.ui.stamp('Out of balls', 'Visit the machine to get a new one', 'bad', 2.8);
        this.advModeCleanup();
        return;
      }
    }

    // 2. Fast auto-toss on normal loose misses (jam, top, dare, and Catch handoff) — real hazards still resolve first!
    if (
      (s.kind === 'jam' || s.kind === 'top' || s.kind === 'dare' || (s.kind === 'catch' && s.phase === 'handoff')) &&
      k.st === 'loose' &&
      k.sim &&
      !k.tossed &&
      !k.gift
    ) {
      const sim = k.sim;
      const sp = Math.hypot(sim.vx, sim.vy, sim.vz);
      const dist = Math.hypot(sim.x - k.a.pos.x, sim.z - k.a.pos.z);
      const safe = !sim.wet && !this.isOver(sim, sp, k.stuck) && !this.cf.ride?.[k.lastS];
      if (safe && (k.stuck > 2.2 || (sp < 0.7 && dist > 5 && k.stuck > 0.6))) {
        this.toss(k, true);
      }
    }

    // 3. Mode-specific ticks
    if (s.kind === 'jam') this._advTickJam(s, dt);
    else if (s.kind === 'catch') this._advTickCatch(s, dt);
    else if (s.kind === 'top') this._advTickTop(s, dt);
    else if (s.kind === 'dare') this._advTickDare(s, dt);
    else if (s.kind === 'boss') this._advTickBoss(s);
  },

  _advTickJam(s, dt) {
    const me = this.you;
    // track parkour & ball ability use during flight
    if (me.st === 'fly') {
      if (PARKOUR_MODES.has(me.p.mode)) s.parkourThisThrow = true;
      if (me.b.kind > 0 && (me.b.charge > 0 || me.b.held > 0)) s.abilityThisThrow = true;
    } else if (me.st === 'hand' && !me.pend) {
      s.parkourThisThrow = false;
      s.abilityThisThrow = false;
    }
    // ticker fade
    if (s.ticker && (s.ticker.t -= dt) <= 0) s.ticker = null;

    // call pause (up to 4.0s per call)
    if (this.editing && !s.wasEditing) s.callPauseLeft = 4.0;
    s.wasEditing = !!this.editing;
    let paused = false;
    if (this.editing && s.callPauseLeft > 0) {
      s.callPauseLeft = Math.max(0, s.callPauseLeft - dt);
      paused = true;
    }

    if (!paused) {
      if (!s.overtime) {
        s.left -= dt;
        if (s.left <= 0) {
          s.left = 0;
          const busy = me.st === 'fly' || !!me.pend || this.charge >= 0;
          if (busy) {
            s.overtime = true;
            s.overtimeT = 0;
            this.ui.stamp('Last shot!', '', 'good', 1.6);
          } else {
            return this._advFinishJam(s);
          }
        }
      } else {
        s.overtimeT += dt;
        const busy = me.st === 'fly' || !!me.pend || this.charge >= 0;
        if (!busy || s.overtimeT > 12) return this._advFinishJam(s);
      }
    }

    const pct = clamp((s.score / Math.max(1, s.target)) * 100, 0, 100);
    const mult = (1 + 0.25 * Math.min(Math.max(0, s.streak - 1), 8)).toFixed(2);
    const clock = s.overtime ? 'LAST SHOT' : paused ? `${mmss(s.left)} ⏸` : mmss(s.left);
    const hot = s.overtime || s.left <= 10;
    const html = `<div class="adv-bar"><span class="adv-tag">${esc(s.title)}</span><span class="adv-stat">${s.score} / ${s.target}</span><span class="adv-prog${s.score >= s.target ? ' won' : ''}"><i style="width:${pct.toFixed(1)}%"></i></span><span class="adv-clock${hot ? ' hot' : ''}">${clock}</span>${s.streak > 1 ? `<span class="adv-stat">×${mult}</span>` : ''}<span class="adv-stat">${s.spots.size} spot${s.spots.size === 1 ? '' : 's'}</span><button class="adv-quit" data-adv-quit>Quit</button></div>${s.ticker ? `<div class="adv-ticker">${esc(s.ticker.text)}</div>` : ''}`;
    drawHud(this, s, html);
  },

  _advFinishJam(s) {
    const ch = s.ch;
    const unique = s.spots.size;
    const tourPct = unique >= 8 ? 0.2 : unique >= 5 ? 0.1 : 0;
    const tourBonus = Math.round(s.score * tourPct);
    const total = s.score + tourBonus;
    const won = total >= s.target;
    const { t } = townAdv(this);
    const cid = ch.id || `jam_${sameAs(this.place.name)}`;
    const prev = t.challenges[cid];
    const best = Math.max(prev?.best || 0, total);
    t.challenges[cid] = { done: !!(prev?.done || won), best, at: Date.now() };

    const snap = partialSnapshot(this, { ...s, score: total });
    const rewards = rewardChallengeBalls(this, s, {
      won,
      partial: !won && snap.ok,
      detail: `${total} / ${s.target} pts`,
      progressFrac: snap.frac,
    });
    this.advModeCleanup();

    let paid = '';
    if (won) {
      paid = this.pay(ch.coins || 6);
      celebrateWin(this);
    } else {
      Snd.sfx.bail();
    }
    this.persist();
    this.advRefreshWorld?.();

    const bondText = formatBondSummary(rewards);
    const tourLine = tourBonus
      ? `<p>Town Tour bonus (${unique} spots): <b>+${tourBonus} pts</b> (+${Math.round(tourPct * 100)}%)</p>`
      : '';
    const rewardLine = won
      ? `<p><b>${esc(paid || `+${ch.coins || 6} coins`)}</b>${bondText ? ` · <b>${esc(bondText)}</b>` : ''}</p>`
      : `<p>Target was ${s.target} pts. Best: ${best}.${bondText ? ` <b>${esc(bondText)}</b>.` : ''}</p>`;
    this.openSheet(
      `<div><h2>${won ? `${esc(s.title)} cleared!` : 'Time up'}</h2><p>Score: <b>${total}</b> (${s.landed} landed · ${unique} unique spots)</p>${tourLine}${rewardLine}<div class="row"><button class="hot" data-a="again" autofocus>Rematch</button><button data-a="close">Continue</button></div></div>`,
      { again: () => this.startTapeJam(ch) },
    );
  },

  _advTickCatch(s, dt) {
    const j = this.juno,
      me = this.you;
    j.tossT = 99;
    j.goal = null;
    j.a.vel.set(0, 0, 0);

    if (s.phase === 'handoff') {
      j.a.yaw = j.a.face = Math.atan2(me.a.pos.x - j.a.pos.x, me.a.pos.z - j.a.pos.z);
      j.st = 'none';
      j.ball.visible = false;
      j.a.hold = 0;
      // Allow swapping balls with B right up until the handoff toss
      if (me.st === 'hand' && me.data && !me.data.house && me.data !== s.playerBall) {
        s.playerBall = me.data;
        s.lastBall = me.data;
        this.ui.stamp(`Hand off ${s.playerBall.name}`, `Throw it to ${s.challenger} to begin`, 'good', 2.0);
      }
      if ((me.st === 'fly' || me.st === 'loose') && me.sim) {
        const sim = me.sim;
        const reach = this.reachOf(j);
        const dx = reach.x - sim.x,
          dz = reach.z - sim.z;
        const dH = Math.hypot(dx, (sim.y - reach.y) * 0.72, dz);
        const toward = sim.vx * dx + sim.vz * dz > -0.1;
        const hitJuno = me.lastS === 'juno' || me.judge?.events?.some((e) => e.s === 'juno');
        j.a.reach = dH < 4.5 && toward ? V(sim.x, sim.y, sim.z) : null;
        if ((((dH < 1.65 && toward) || dH < 1.05) && me.tt > 0.05) || hitJuno) {
          const ball = me.data || s.playerBall;
          s.playerBall = ball;
          trackBall(s, ball);
          j.a.catchNow(V(sim.vx, sim.vy, sim.vz));
          Snd.sfx.catch(1);
          Snd.sfx.pure();
          this.fx.burst(V(sim.x, sim.y, sim.z), 0.55, '#ffffff', 0.18);
          me.done = true;
          me.judge = null;
          me.call = this.call = null;
          me.st = 'none';
          me.ball.visible = false;
          me.a.hold = 0;
          me.tossed = false;
          j.equip(ball);
          j.st = 'hand';
          j.ball.visible = true;
          j.a.hold = 1;
          j.a.reach = null;
          s.phase = 'handoff_ok';
          s.phaseT = 0.85;
          this.ui.stamp(`${s.challenger} caught ${ball.name}!`, `Get ready for ${s.rounds} throws`, 'yes', 1.6);
        }
      } else {
        j.a.reach = null;
      }
    } else if (s.phase === 'handoff_ok') {
      j.a.yaw = j.a.face = Math.atan2(me.a.pos.x - j.a.pos.x, me.a.pos.z - j.a.pos.z);
      if ((s.phaseT -= dt) <= 0) {
        s.phase = 'solve';
        s.solver = makeGauntletSolver(this, s);
      }
    } else if (s.phase === 'solve') {
      const plan = stepGauntletSolver(this, s, 8);
      if (plan) {
        s.plan = plan;
        s.solver = null;
        s.phase = 'orient';
        s.phaseT = 1.4;
        s.roundSettled = false;
        s.wetPending = false;
        // place thrower and player
        const yawP = Math.atan2(plan.T.x - plan.P.x, plan.T.z - plan.P.z);
        const yawT = Math.atan2(plan.b0.vx, plan.b0.vz);
        teleportKid(this, me, plan.P, yawP);
        teleportKid(this, j, plan.T, yawT);
        j.home = { x: plan.T.x, z: plan.T.z };
        this.yaw = yawP;
        this.pitch = 0.04;
        // player's ball visibly in challenger's hand, hidden from player's hands
        me.st = 'none';
        me.ball.visible = false;
        me.a.hold = 0;
        j.st = 'hand';
        j.ball.visible = true;
        j.a.hold = 1;
        j.winding = false;
        const label = GAUNTLET_LABELS[s.round - 1] || `Round ${s.round}`;
        this.ui.stamp(`Round ${s.round} of ${s.rounds}`, label, 'good', 1.4);
      }
    } else if (s.phase === 'orient') {
      if (s.plan) j.a.yaw = Math.atan2(s.plan.b0.vx, s.plan.b0.vz);
      if ((s.phaseT -= dt) <= 0) {
        s.phase = 'wind';
        s.phaseT = 0.95;
        s.swingFired = false;
        j.winding = true;
      }
    } else if (s.phase === 'wind') {
      if (s.plan) j.a.yaw = Math.atan2(s.plan.b0.vx, s.plan.b0.vz);
      s.phaseT -= dt;
      if (s.phaseT <= 0.08 && !s.swingFired) {
        s.swingFired = true;
        j.a.throwNow();
      }
      if (s.phaseT <= 0) {
        j.winding = false;
        j.ball.visible = false;
        j.a.hold = 0;
        this._advLaunchGauntletBall(s);
        s.phase = 'fly';
        s.phaseT = 0;
      }
    } else if (s.phase === 'fly') {
      s.phaseT += dt;
      if (!s.roundSettled) {
        // If ball entered water, let luck rescue / farewell play out naturally instead of swallowing it
        if (me.st === 'sea') {
          s.wetPending = true;
        } else if (s.wetPending) {
          // Ball survived the water via luck rescue (hurled back & caught or landed safely)
          if (me.st === 'hand' || (me.st === 'loose' && !me.gift && !this.luck)) {
            s.wetPending = false;
            this._advGauntletMiss(s, 'Saved from the water!');
          }
        } else if (me.st === 'loose' || me.st === 'none' || s.phaseT > 7) {
          this._advGauntletMiss(s, 'Dropped');
        }
      }
    } else if (s.phase === 'between') {
      s.phaseT -= dt;
      // after catch beat, hand ball back to challenger for next round (keep in your hand if you just won!)
      if (s.round <= s.rounds && me.st === 'hand' && s.phaseT < 1.05) {
        me.st = 'none';
        me.ball.visible = false;
        me.a.hold = 0;
        j.st = 'hand';
        j.ball.visible = true;
        j.a.hold = 1;
      }
      if (s.phaseT <= 0) {
        if (s.round > s.rounds) return this._advFinishCatch(s, true);
        if (s.strikes <= 0) return this._advFinishCatch(s, false);
        s.phase = 'solve';
        s.solver = makeGauntletSolver(this, s);
      }
    }

    const ballName = s.playerBall?.name || 'your ball';
    const status =
      s.phase === 'handoff'
        ? `Throw ${ballName} to ${s.challenger} to start · Press B to swap`
        : s.phase === 'handoff_ok'
          ? `${s.challenger} has ${ballName}…`
          : s.phase === 'solve'
            ? 'Setting up throw…'
            : s.phase === 'orient'
              ? GAUNTLET_LABELS[s.round - 1] || 'Get ready'
              : s.phase === 'wind'
                ? `${s.challenger} winds up…`
                : s.phase === 'fly'
                  ? s.wetPending
                    ? `${ballName} is in the water!`
                    : `Catch ${ballName}!`
                  : s.lastNote || '';
    const statMid =
      s.phase === 'handoff' || s.phase === 'handoff_ok'
        ? `<span class="adv-stat">Ball: ${esc(ballName)}</span>`
        : `<span class="adv-stat">Round ${Math.min(s.round, s.rounds)} / ${s.rounds}</span><span class="adv-stat">${hearts(s.strikes, s.maxStrikes)}</span>`;
    const html = `<div class="adv-bar"><span class="adv-tag">${esc(s.title)}</span>${statMid}<button class="adv-quit" data-adv-quit>Quit</button></div>${status ? `<div class="adv-sub">${esc(status)}</div>` : ''}`;
    drawHud(this, s, html);
  },

  _advLaunchGauntletBall(s) {
    const me = this.you,
      b0 = s.plan.b0;
    const b = me.b;
    for (const k in BF) if (k in b0 && k !== 'mode') b[k] = +b0[k];
    b.mode = BALL.FLY;
    b.t = this.phys.now;
    b.tt = b.n = b.wet = b.tossed = b.spun = b.sig = b.sigR = b.charge = 0;
    b.skip = 'you';
    me.done = false;
    me.tossed = false;
    me.catchCd = 0;
    me.tt = 0;
    me.stuck = 0;
    me.far = 0;
    me.off = V(0, 0, 0);
    me.offT = 0;
    me.call = null;
    me.did = { back: false, spin: false, jump: false };
    me.judge = new Judge(newCall());
    me.ball.visible = true;
    me.ball.position.set(b.x, b.y, b.z);
    me.ball.scale.setScalar(b.r);
    Snd.sfx.throw(clamp(Math.hypot(b.vx, b.vy, b.vz) / 17));
  },

  _advGauntletCatch(s) {
    if (s.roundSettled) return;
    s.roundSettled = true;
    const g = this.you.grade;
    const word = g === 2 ? 'Perfect!' : g === 1 ? 'Clean!' : 'Snatched!';
    s.lastNote = `${word} Round ${s.round} cleared`;
    s.round++;
    s.phase = 'between';
    s.phaseT = 1.45;
    this.ui.stamp(word, s.round > s.rounds ? `All ${s.rounds} caught!` : `Next: Round ${s.round}`, 'yes', 1.4);
    Snd.sfx.land(8 + s.round);
    this.you.a.emote?.('pump', 1.1);
  },

  _advGauntletMiss(s, reason = 'Missed') {
    if (s.roundSettled) return;
    s.roundSettled = true;
    s.strikes--;
    s.lastNote = s.strikes > 0 ? `${reason} · ${s.strikes} left` : 'Out of strikes';
    // clean up dry ball immediately and return it to challenger for retry
    const me = this.you;
    me.st = 'none';
    me.ball.visible = false;
    me.a.hold = 0;
    this.seaT = 0;
    this.luck = null;
    this.ui.chase('');
    this.juno.st = 'hand';
    this.juno.ball.visible = true;
    this.juno.a.hold = 1;
    s.phase = 'between';
    s.phaseT = 1.45;
    Snd.sfx.bail();
    this.ui.stamp(
      reason === 'Dropped' ? 'Missed' : reason,
      s.strikes > 0 ? `Retry Round ${s.round}` : 'No strikes left',
      'bad',
      1.4,
    );
  },

  _advFinishCatch(s, won) {
    const ch = s.ch;
    const cleared = Math.min(s.rounds, s.round - 1);
    const { t } = townAdv(this);
    const cid = ch.id || `catch_${sameAs(this.place.name)}`;
    const prev = t.challenges[cid];
    const score = won ? s.rounds * 100 + s.strikes * 25 : cleared * 100;
    t.challenges[cid] = { done: !!(prev?.done || won), best: Math.max(prev?.best || 0, score), at: Date.now() };

    const snap = partialSnapshot(this, s);
    const rewards = rewardChallengeBalls(this, s, {
      won,
      partial: !won && snap.ok,
      detail: won ? `Caught all ${s.rounds} from ${s.challenger}` : snap.detail,
      progressFrac: snap.frac,
    });
    this.advModeCleanup();

    let paid = '';
    if (won) {
      paid = this.pay(ch.coins || 6);
      celebrateWin(this);
    } else {
      Snd.sfx.bail();
    }
    this.persist();
    this.advRefreshWorld?.();

    const bondText = formatBondSummary(rewards);
    const reward = won
      ? `<p><b>${esc(paid || `+${ch.coins || 6} coins`)}</b>${bondText ? ` · <b>${esc(bondText)}</b>` : ''}</p>`
      : `<p>Caught ${cleared} of ${s.rounds}.${bondText ? ` <b>${esc(bondText)}</b>.` : ''}</p>`;
    this.openSheet(
      `<div><h2>${won ? `${esc(s.title)} cleared!` : 'Gauntlet over'}</h2>${reward}<div class="row"><button class="hot" data-a="again" autofocus>Rematch</button><button data-a="close">Continue</button></div></div>`,
      { again: () => this.startCatchGauntlet(ch) },
    );
  },

  _advTickTop(s, dt) {
    const me = this.you;
    stepTopRival(this, s, dt);

    // keep world.x visible on the set spot during show & copy
    if ((s.phase === 'show' || s.phase === 'copy') && s.best?.from) {
      const [x, y, z] = s.best.from;
      this.world.x.visible = true;
      this.world.x.position.set(x, y + 0.015, z);
    } else {
      this.world.x.visible = false;
    }

    // keep target call loaded during copy while player hasn't landed it yet
    if (s.phase === 'copy' && s.best && !s.done.you && me.st === 'hand' && !this.editing && !this.call) {
      this.call = me.call = cloneCall(s.best.call);
    }

    const flying = me.st === 'fly' || !!me.pend || this.charge >= 0;
    if (!this.editing) s.left -= dt;

    if (s.phase === 'set') {
      if (s.left <= 0 && !flying) {
        if (s.best) {
          this._advTopStartShow(s);
        } else if (!s.extended) {
          s.extended = true;
          s.left = 15;
          this.ui.stamp('No shot set yet', '+15s', 'good', 1.6);
        } else {
          this._advTopEndRound(s);
        }
      }
    } else if (s.phase === 'show') {
      if (s.left <= 0) {
        s.phase = 'copy';
        s.left = s.ch.copyTime || 50;
        s.aiWait = 2.0;
        s.aiGen = s.aiSolved = s.aiShot = null;
        this.call = me.call = cloneCall(s.best.call);
        this.ui.stamp('Copy it!', 'Throw from within 2.5m of the X', 'good', 1.8);
      }
    } else if (s.phase === 'copy') {
      if ((s.done.you && s.done.rival) || (s.left <= 0 && !flying)) {
        this._advTopEndRound(s);
      }
    } else if (s.phase === 'result') {
      if (s.left <= 0) {
        if (s.round >= s.rounds) return this._advFinishTop(s);
        s.round++;
        s.phase = 'set';
        s.left = s.ch.setTime || 40;
        s.best = null;
        s.done = { you: false, rival: false };
        s.firstCopied = false;
        s.extended = false;
        s.aiWait = 3.2;
        s.aiGen = s.aiSolved = s.aiShot = null;
        this.call = me.call = null;
        this.ui.stamp(`Round ${s.round} of ${s.rounds}`, 'Set the best shot', 'good', 1.8);
      }
    }

    const phaseLabel = { set: 'SET', show: 'SHOW', copy: 'COPY', result: 'ROUND END' }[s.phase] || '';
    const line = s.best
      ? `${s.best.name}: ${brief(sentence(s.best.call, this.phys.surf))} (${s.best.style})`
      : 'Land a shot to set the bar';
    const html = `<div class="adv-bar"><span class="adv-tag">${esc(s.title)} · R${s.round}/${s.rounds}</span><span class="adv-stat">${phaseLabel}</span><span class="adv-clock${s.left <= 8 ? ' hot' : ''}">${mmss(s.left)}</span><span class="adv-stat">You ${s.pts.you}${s.done.you ? ' ✓' : ''} · ${esc(s.challenger)} ${s.pts.rival}${s.done.rival ? ' ✓' : ''}</span><button class="adv-quit" data-adv-quit>Quit</button></div><div class="adv-sub">${esc(line)}</div>`;
    drawHud(this, s, html);
  },

  _advTopStartShow(s) {
    s.phase = 'show';
    s.left = 2.5;
    s.done = { you: false, rival: false };
    s.firstCopied = false;
    const [x, y, z] = s.best.from;
    const yaw = s.best.yaw ?? this.yaw;
    teleportKid(this, this.you, [x, y, z], yaw);
    // stand challenger politely beside the X
    const sx = x + Math.cos(yaw) * 1.15,
      sz = z - Math.sin(yaw) * 1.15;
    teleportKid(this, this.juno, [sx, y, sz], yaw);
    this.juno.home = { x: sx, z: sz };
    this.yaw = yaw;
    this.world.x.visible = true;
    this.world.x.position.set(x, y + 0.015, z);
    this.call = this.you.call = cloneCall(s.best.call);
    Snd.sfx.dare();
    this.ui.stamp(`Beat ${s.best.name}'s shot`, brief(sentence(s.best.call, this.phys.surf)), 'good', 2.4);
  },

  _advTopEndRound(s) {
    if (s.phase === 'copy' && s.best) {
      const setter = s.best.who;
      const other = setter === 'you' ? 'rival' : 'you';
      // solo setter bonus if only setter landed it
      if (s.done[setter] && !s.done[other]) {
        const extra = Math.round(Math.round(s.best.style * 10) * 0.25);
        s.pts[setter] += extra;
      }
    }
    s.phase = 'result';
    s.left = 2.6;
    this.world.x.visible = false;
    this.call = this.you.call = null;
    this.ui.stamp(
      s.round >= s.rounds ? 'Final scores' : `End of Round ${s.round}`,
      `You ${s.pts.you} · ${s.challenger} ${s.pts.rival}`,
      'good',
      2.2,
    );
  },

  _advFinishTop(s) {
    const ch = s.ch;
    const won = s.pts.you > 0 && s.pts.you >= s.pts.rival;
    const { t } = townAdv(this);
    const cid = ch.id || `top_${sameAs(this.place.name)}`;
    const prev = t.challenges[cid];
    t.challenges[cid] = { done: !!(prev?.done || won), best: Math.max(prev?.best || 0, s.pts.you), at: Date.now() };

    const snap = partialSnapshot(this, s);
    const rewards = rewardChallengeBalls(this, s, {
      won,
      partial: !won && snap.ok,
      detail: `You ${s.pts.you} · ${s.challenger} ${s.pts.rival}`,
      progressFrac: snap.frac,
    });
    this.advModeCleanup();

    let paid = '';
    if (won) {
      paid = this.pay(ch.coins || 8);
      celebrateWin(this);
    } else {
      Snd.sfx.bail();
    }
    this.persist();
    this.advRefreshWorld?.();

    const bondText = formatBondSummary(rewards);
    const reward = won
      ? `<p><b>${esc(paid || `+${ch.coins || 8} coins`)}</b>${bondText ? ` · <b>${esc(bondText)}</b>` : ''}</p>`
      : bondText
        ? `<p><b>${esc(bondText)}</b></p>`
        : '';
    this.openSheet(
      `<div><h2>${won ? 'Top Shot winner!' : `${esc(s.challenger)} takes Top Shot`}</h2><p>Final: <b>You ${s.pts.you}</b> · ${esc(s.challenger)} ${s.pts.rival}</p>${reward}<div class="row"><button class="hot" data-a="again" autofocus>Rematch</button><button data-a="close">Continue</button></div></div>`,
      { again: () => this.startOfflineTopShot(ch) },
    );
  },

  _advTickDare(s, dt) {
    if (s.dareGen) stepContractDare(this, s, dt);
    const me = this.you;
    if (s.activeCall && me.st === 'hand' && !this.editing && !this.call) {
      this.call = me.call = cloneCall(s.activeCall);
    }
    if (s.spot) {
      this.world.x.visible = true;
      this.world.x.position.set(s.spot.x, s.spot.y + 0.015, s.spot.z);
    }
    const progress =
      s.contract === 'score'
        ? `${s.score} / ${s.target} pts`
        : s.contract === 'tour'
          ? `Dare ${Math.min(s.idx + 1, s.need)} / ${s.need}`
          : `Streak ${s.done} / ${s.need}`;
    const line = s.activeText || 'Finding a fair dare…';
    const html = `<div class="adv-bar"><span class="adv-tag">${esc(s.title)}</span><span class="adv-stat">${progress}</span><span class="adv-stat">${hearts(s.lives, s.maxLives)}</span><button class="adv-quit" data-adv-quit>Quit</button></div><div class="adv-sub">${esc(line)}</div>`;
    drawHud(this, s, html);
  },

  _advFinishDare(s, won) {
    const ch = s.ch;
    const { t } = townAdv(this);
    const cid = ch.id || `dare_${sameAs(this.place.name)}`;
    const prev = t.challenges[cid];
    const score = s.contract === 'score' ? s.score : s.done * 100 + s.lives * 50;
    t.challenges[cid] = { done: !!(prev?.done || won), best: Math.max(prev?.best || 0, score), at: Date.now() };

    const snap = partialSnapshot(this, s);
    const winDetail = s.contract === 'score' ? `${s.score} / ${s.target} pts` : `Cleared all ${s.need} dares`;
    const rewards = rewardChallengeBalls(this, s, {
      won,
      partial: !won && snap.ok,
      detail: won ? winDetail : snap.detail,
      progressFrac: snap.frac,
    });
    this.advModeCleanup();

    let paid = '';
    if (won) {
      paid = this.pay(ch.coins || 6);
      celebrateWin(this);
    } else {
      Snd.sfx.bail();
    }
    this.persist();
    this.advRefreshWorld?.();

    const bondText = formatBondSummary(rewards);
    const reward = won
      ? `<p><b>${esc(paid || `+${ch.coins || 6} coins`)}</b>${bondText ? ` · <b>${esc(bondText)}</b>` : ''}</p>`
      : `<p>Out of lives.${bondText ? ` <b>${esc(bondText)}</b> (${esc(snap.detail)}).` : ''}</p>`;
    this.openSheet(
      `<div><h2>${won ? `${esc(s.title)} complete!` : 'Contract failed'}</h2>${reward}<div class="row"><button class="hot" data-a="again" autofocus>Rematch</button><button data-a="close">Continue</button></div></div>`,
      { again: () => this.startDareContract(ch) },
    );
  },

  _advTickBoss(s) {
    if (!this.match) return;
    const html = `<div class="adv-bar"><span class="adv-tag">Town Boss · ${esc(s.title)}</span><span class="adv-stat">R-I-S-K-Y · No R moves</span><button class="adv-quit" data-adv-quit>Quit</button></div>`;
    drawHud(this, s, html);
  },

  // --------------------------------------------------------------------------
  // Shot Result Hook (called at end of catching.js:result)
  // --------------------------------------------------------------------------
  advModeResult(k, ok, why, did, r) {
    const s = this._adv;
    if (!s) return;
    if (k === this.you && k.data && !k.data.house && !(s.kind === 'catch' && s.phase === 'handoff')) {
      trackBall(s, k.data);
    }
    if (s.kind === 'boss' && k === this.you) {
      s.turns = (s.turns || 0) + 1;
      return;
    }
    // keep timed/structured challenges brisk: suppress auto slow-mo replays mid-challenge
    if (s.kind !== 'boss' && this.queueReplay > 0) {
      this.queueReplay = 0;
      this.queueTape = null;
    }
    const hits = did?.hits || [];
    const hasTarget = hits.length > 0 || !!did?.into;
    const style = Number.isFinite(r) ? r : risk(did || newCall(), this.phys.surf);

    // ---- Tape Jam ----
    if (s.kind === 'jam' && k === this.you) {
      const called = !!k.call || !!k.judge?.call?.hits?.length || !!k.judge?.call?.into;
      if (!ok || !hasTarget) {
        if (called || !ok) {
          s.streak = 0;
          s.ticker = { text: 'Bail · streak reset', t: 2.0 };
        }
        return;
      }
      s.streak++;
      s.landed++;
      const liveRisk = clamp(k.danger || 0, 0, 10);
      const base = (style + liveRisk * 0.5) * 10;
      const calledMul = called ? 1.5 : 1.0;
      const relMul = k.rel === 'pure' ? 1.2 : 1.0;
      const gradeMul = k.grade === 2 ? 1.25 : 1.0;
      const tags = [];
      if (called) tags.push('Called ×1.5');
      if (k.rel === 'pure') tags.push('Pure ×1.2');
      if (k.grade === 2) tags.push('Perfect ×1.25');
      if (liveRisk >= 2) tags.push(`Risk +${(liveRisk * 0.5).toFixed(1)}`);

      let flairMul = 1.0;
      const pinpoint = hits.some((h) => h.includes('.'));
      if (pinpoint) {
        flairMul += 0.25;
        tags.push('Pinpoint +25%');
      }
      const noFloor = !k.judge?.events?.some((e) => e.v > 0.5 && FLOOR(e.s));
      if (did?.air || (k.st === 'hand' && hasTarget && noFloor)) {
        flairMul += 0.15;
        tags.push('Air +15%');
      }
      if (did?.jump || k.did?.jump) {
        flairMul += 0.15;
        tags.push('Jump +15%');
      }
      if (s.parkourThisThrow) {
        flairMul += 0.15;
        tags.push('Parkour +15%');
      }
      if (s.abilityThisThrow) {
        flairMul += 0.2;
        tags.push('Trick +20%');
      }

      const streakMul = 1 + 0.25 * Math.min(s.streak - 1, 8);
      if (s.streak > 1) tags.push(`Streak ×${streakMul.toFixed(2)}`);

      const key = [...hits, did?.into ? `into:${did.into}` : ''].filter(Boolean).join('>');
      const uses = s.seenKeys.get(key) || 0;
      s.seenKeys.set(key, uses + 1);
      const decay = DECAY[Math.min(uses, DECAY.length - 1)];
      if (decay < 1) tags.push(`Repeat ${Math.round(decay * 100)}%`);

      for (const h of [...hits, did?.into].filter(Boolean)) {
        if (!FLOOR(parent(h))) s.spots.add(h);
      }

      const pts = Math.max(5, Math.round(base * calledMul * relMul * gradeMul * flairMul * streakMul * decay));
      s.score += pts;
      const name = this.shotName ? this.shotName(did) : brief(sentence(did, this.phys.surf));
      s.ticker = {
        text: `${name || 'Shot'} · +${pts} pts${tags.length ? ` (${tags.slice(0, 4).join(' · ')})` : ''}`,
        t: 2.8,
      };

      if (!s.beatTarget && s.score >= s.target) {
        s.beatTarget = true;
        Snd.sfx.pure();
        this.ui.stamp('Target beat!', 'Keep pushing for a high score', 'yes', 1.8);
      }
      return;
    }

    // ---- Catch Gauntlet ----
    if (s.kind === 'catch' && k === this.you) {
      if (s.phase === 'handoff') {
        if (k.st !== 'hand' && why !== 'wet') {
          this.ui.say(s.challenger, `Right to me — toss ${s.playerBall?.name || 'it'} over!`, 2.2);
        }
        return;
      }
      if (s.phase === 'fly') {
        if (why === 'wet') {
          s.wetPending = true;
          return;
        }
        if (k.st === 'hand' && !s.wetPending) this._advGauntletCatch(s);
        else if (!s.wetPending && s.playerBall?.state === 'pocket') this._advGauntletMiss(s, 'Dropped');
      }
      return;
    }

    // ---- Offline Top Shot ----
    if (s.kind === 'top') {
      const who = k === this.you ? 'you' : k === this.juno ? 'rival' : null;
      if (!who) return;
      const name = who === 'you' ? 'You' : s.challenger;

      if (s.phase === 'set') {
        const called = !!(k.call || k.judge?.call?.hits?.length || k.judge?.call?.into);
        if (!ok || !hasTarget) return;
        const shotStyle = called ? style : Math.round(style * 0.75 * 10) / 10;
        if (!s.best || shotStyle > s.best.style) {
          const from = k.from ? [k.from.x, k.from.y, k.from.z] : [k.a.pos.x, k.a.gy ?? k.a.pos.y, k.a.pos.z];
          s.best = {
            who,
            name,
            style: shotStyle,
            call: cloneCall(did),
            from,
            yaw: k.a.yaw,
            b0: k.from?.sim ? { ...k.from.sim } : null,
          };
          Snd.sfx.pure();
          this.ui.stamp(`${name} sets ${shotStyle}!`, brief(sentence(did, this.phys.surf)), 'yes', 1.8);
        }
      } else if (s.phase === 'copy' && s.best && !s.done[who]) {
        // verify throw came from within 2.5m of the X
        const from = k.from || k.a.pos;
        const dx = from.x - s.best.from[0],
          dz = from.z - s.best.from[2];
        if (Math.hypot(dx, dz) > 2.5) {
          if (who === 'you') {
            this.ui.say(s.challenger, 'From the X.', 2.2);
            this.call = this.you.call = cloneCall(s.best.call);
          }
          return;
        }
        if (ok) {
          const base = Math.round(s.best.style * 10);
          const isSetter = who === s.best.who;
          let pts = base;
          if (!isSetter && !s.firstCopied) {
            pts += Math.round(base * 0.5);
            s.firstCopied = true;
          }
          if (isSetter) pts += Math.round(base * 0.25);
          s.done[who] = true;
          s.pts[who] += pts;
          Snd.sfx.land(10);
          this.ui.stamp(`${name} landed it!`, `+${pts} pts`, 'yes', 1.6);
        } else if (who === 'you') {
          // keep target call ready for retry
          this.call = this.you.call = cloneCall(s.best.call);
        }
      }
      return;
    }

    // ---- Dare Contracts ----
    if (s.kind === 'dare' && k === this.you) {
      if (!s.activeCall) return;
      if (ok) {
        s.done++;
        s.streak++;
        if (s.contract === 'tour') {
          s.idx++;
          if (s.idx >= s.queue.length) return this._advFinishDare(s, true);
          this._advLoadTourDare(s);
          this.ui.stamp(`Dare ${s.idx} of ${s.need} done!`, `Next: ${s.activeText}`, 'yes', 1.8);
        } else if (s.contract === 'streak') {
          if (s.done >= s.need) return this._advFinishDare(s, true);
          s.activeCall = null;
          s.activeText = '';
          s.dareGen = { t: 0.65, gen: null };
        } else {
          const m = 1 + 0.25 * Math.min(Math.max(0, s.streak - 1), 6);
          const pts = Math.round(style * 10 * m * (k.rel === 'pure' ? 1.25 : 1) * (k.grade === 2 ? 1.25 : 1));
          s.score += pts;
          if (s.score >= s.target) return this._advFinishDare(s, true);
          s.activeCall = null;
          s.activeText = '';
          s.dareGen = { t: 0.65, gen: null };
        }
      } else {
        s.lives--;
        s.streak = 0;
        if (s.lives <= 0) return this._advFinishDare(s, false);
        // keep current dare active for retry
        this.call = this.you.call = cloneCall(s.activeCall);
      }
    }
  },

  // --------------------------------------------------------------------------
  // Teardown & Cancel
  // --------------------------------------------------------------------------
  advModeCancel(silent = false) {
    const s = this._adv;
    if (!s) return false;
    const title = s.title;
    const snap = partialSnapshot(this, s);
    const rewards =
      !silent && snap.ok
        ? rewardChallengeBalls(this, s, { partial: true, detail: snap.detail, progressFrac: snap.frac })
        : [];
    this.advModeCleanup();
    if (rewards.length) this.persist();
    if (!silent) {
      Snd.sfx.tick();
      const bondText = formatBondSummary(rewards);
      this.ui.stamp('Left challenge', bondText || title || '', 'good', bondText ? 2.2 : 1.5);
    }
    return true;
  },

  advModeCleanup({ keepBall = false } = {}) {
    const s = this._adv;
    if (!s) return;
    this._adv = null;
    removeHud();
    this.editing = false;
    this.call = this.you.call = null;
    this.world.x.visible = false;
    if (this.juno?.a) this.juno.a.reach = null;

    // if a boss match is still running, drop it cleanly
    if (s.kind === 'boss' && this.match?.boss) {
      this.dropMatch();
    }

    // restore juno, teo, and local NPC
    if (s.saved) restoreChallenger(this, s.saved);

    // return player's ball cleanly to hand after Catch Gauntlet (unless it was lost to a hazard)
    if (s.kind === 'catch' && !keepBall) {
      const me = this.you;
      this.seaT = 0;
      this.luck = null;
      this.ui.chase('');
      if (s.playerBall && s.playerBall.state === 'pocket') {
        if (me.data !== s.playerBall || me.st !== 'hand') {
          me.equip(s.playerBall);
          me.a.hold = 1;
        }
      } else {
        const next = this.save.balls.find((b) => b.state === 'pocket');
        if (next) {
          me.equip(next);
          me.a.hold = 1;
        } else {
          me.data = null;
          me.st = 'none';
          me.ball.visible = false;
          me.a.hold = 0;
        }
      }
    }
  },
};
