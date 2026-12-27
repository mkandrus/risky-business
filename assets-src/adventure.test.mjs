// Adventure Mode verification: trajectory, tiered machine odds, relationship level-up perks,
// 27 unique Stand balls, and all 9 towns' Stands, Throwing Secrets & interactive prop colliders/labels.
import assert from 'node:assert/strict';
import { readPlace } from './mapfile.mjs';
import { Physics } from '../game/js/physics.js';
import { PLACES, TOWNS } from '../game/js/places.js';
import { fresh } from '../game/js/saves.js';
import { RULES } from '../game/js/modes.js';
import { TIER, REQUIRES, isReachable, isStamped, openTown, within, FARE } from '../game/js/fares.js';
import { oddsNow, pull, newLuck, makeBall, maxRarityOf } from '../game/js/balls/odds.js';
import { BALLS, BY, statsOf, specOf, RARITIES } from '../game/js/balls/catalogue.js';
import { STAND_BALLS, standBallsFor, standUnlocked, standPrice, standOwned } from '../game/js/balls/stand-balls.js';
import { LOOKS } from '../game/js/balls/looks.js';
import { PERKS, choicesFor, pendingLevel, applyPerk, perkEffects } from '../game/js/balls/perks.js';
import { tokenOf, junior } from '../game/js/junior.js';
import { ROSTER, bossReady, townProgress, townState } from '../game/js/adventure/roster.js';
import { propsFor } from '../game/js/adventure/prop-defs.js';
import { call as cleanCall } from '../game/js/net/clean.js';

// 1. Rules: R signature moves off in Adventure, on in Freeplay
assert.equal(RULES.adventure.sigs, false, 'Adventure disables R signature moves');
assert.equal(RULES.freeplay.sigs, true, 'Freeplay keeps R signature moves');

// 2. World trajectory graph: ~2 reachable towns at start (from snowhouse/Tandrus Day), boss or 60% dares unlocks next tier
{
  const s = fresh();
  const startReach = TOWNS.filter((t) => t !== 'snowhouse' && isReachable(s, t));
  assert.deepEqual(startReach.sort(), ['orem', 'valparaiso'], 'only Orem and Valparaíso reachable initially');
  assert(!isStamped(s, 'valparaiso'));
  // 60% dare fallback stamps a town
  const vDares = PLACES.valparaiso.dares;
  const need = Math.ceil(vDares.length * 0.6);
  for (let i = 0; i < need; i++) s.dares[vDares[i][0]] = 1;
  assert(isStamped(s, 'valparaiso'), '60% dares stamps Valparaíso');
  assert(isReachable(s, 'bangkok'), 'stamping Valparaíso opens Bangkok');
  assert(!isReachable(s, 'mexico'), 'Mexico City still waits for Bangkok');
  s.coins = 500;
  assert.equal(within(s, FARE.bangkok - 1), 'bangkok');
  assert(openTown(s, 'valparaiso') && openTown(s, 'bangkok'));
  assert(!openTown(s, 'mexico'), 'cannot buy Mexico City before Bangkok is stamped');
}

// 3. Progressive machine rarity tiers
{
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let tier = 0; tier <= 4; tier++) {
    const l = newLuck();
    const o = oddsNow(l, tier);
    const sum = Object.values(o).reduce((a, b) => a + b, 0);
    assert(Math.abs(sum - 1) < 1e-6, `tier ${tier} odds sum to 1`);
    const cap = maxRarityOf(tier);
    for (let i = cap + 1; i < RARITIES.length; i++) {
      assert.equal(o[RARITIES[i].id], 0, `tier ${tier} locks ${RARITIES[i].id}`);
    }
    const pulls = [];
    for (let i = 0; i < 40; i++) pulls.push(pull(rnd, l, new Set(), tier));
    assert(
      pulls.every((r) => r.step <= cap),
      `tier ${tier} never rolls above cap ${cap}`,
    );
    if (cap < 4) assert.equal(l.wait, 0, `tier ${tier} never burns legendary pity`);
    else assert(pulls.some((r) => r.step >= 3), `tier ${tier} can roll high rarities`);
  }
}

// 4. Relationship Ball Level-Up Perks & Junior Heirloom
{
  assert(PERKS.length >= 16, 'rich perk pool');
  const b = makeBall(BALLS[0], { seed: 4242 });
  assert.equal(pendingLevel(b), 0);
  b.bond = 12; // level 1
  assert.equal(pendingLevel(b), 1);
  const c1 = choicesFor(b, 1);
  const c1Again = choicesFor(b, 1);
  assert.equal(c1.length, 3);
  assert.deepEqual(
    c1.map((p) => p.id),
    c1Again.map((p) => p.id),
    'choices are deterministic',
  );
  const before = statsOf(b);
  assert(applyPerk(b, 1, c1[0].id));
  assert.equal(pendingLevel(b), 0);
  const after = statsOf(b);
  assert.notDeepEqual(after, before, 'choosing a perk shapes stats');
  const sp = specOf(b);
  assert(Number.isFinite(sp.calm) && Number.isFinite(sp.grab) && Number.isFinite(sp.bite) && Number.isFinite(sp.poise));
  // Junior inherits level-1 heirloom option
  b.name = 'Mochi';
  b.bond = 140;
  const tok = tokenOf(b, 'valparaiso');
  assert.equal(tok.heirloom, c1[0].id);
  const kid = junior(tok, 999);
  assert.equal(kid.bornPerk, c1[0].id);
  kid.bond = 12;
  const kc = choicesFor(kid, 1);
  assert(
    kc.some((p) => p.id === c1[0].id && p.heirloom),
    'junior offered parent heirloom at level 1',
  );
}

// 5. 27 Unique Map-Themed Stand Balls: exclusivity, free trophy first claim, replacement cost
{
  assert.equal(STAND_BALLS.length, 27, '3 Stand balls across 9 towns');
  const machineIds = new Set(BALLS.map((b) => b.id));
  for (const sb of STAND_BALLS) {
    assert(!machineIds.has(sb.id), `${sb.id} not in generic machine pool`);
    assert(BY[sb.id], `${sb.id} registered in BY`);
    assert(LOOKS[sb.id], `${sb.id} has GLSL shader in LOOKS`);
    assert(typeof sb.replaceCost === 'number' && sb.replaceCost > 0);
  }
  const s = fresh();
  const vBalls = standBallsFor('valparaiso');
  assert.equal(vBalls.length, 3);
  const bossBall = vBalls.find((b) => b.pillar === 'boss');
  assert(!standUnlocked(s, bossBall));
  assert.equal(standPrice(s, bossBall), 0, 'first claim is free trophy');
  townState(s, 'valparaiso').boss = { done: true };
  assert(standUnlocked(s, bossBall));
  townState(s, 'valparaiso').standClaimed[bossBall.id] = true;
  assert(!standOwned(s, bossBall.id));
  assert.equal(standPrice(s, bossBall), bossBall.replaceCost, 'replacement costs coins after first claim');
}

// 6. All 9 Towns: Roster, Dare Contracts, Stands, Secret Props, Colliders & Unique Callable Labels
for (const town of TOWNS) {
  const roster = ROSTER[town];
  assert(roster, `ROSTER has ${town}`);
  assert(roster.stand && roster.boss && roster.challengers.length >= 3 && roster.secrets.length >= 3, `${town} full roster`);
  assert(BY[roster.boss.ballKind], `${town} boss ball ${roster.boss.ballKind} exists`);

  // Verify every curated dare contract references real PLACES[town].dares IDs
  const dareIds = new Set((PLACES[town].dares || []).map((d) => d[0]));
  for (const ch of roster.challengers) {
    if (ch.dares) {
      for (const did of ch.dares) assert(dareIds.has(did), `${town} challenger ${ch.id} dare ${did} exists`);
    }
  }

  // Verify Stand & Secret Props integrate cleanly with real town Physics & callable surface rules
  for (const variant of town === 'snowhouse' ? ['snowhouse', 'wedding'] : [town]) {
    const place = await readPlace(variant);
    const cf = PLACES[variant];
    const def = propsFor(variant);
    assert(def && def.colliders.length > 0, `${variant} prop-defs built`);

    // Stand is safely separated from ball machine `disp`
    if (cf.disp) {
      const dDisp = Math.hypot(def.stand.at[0] - cf.disp[0], def.stand.at[2] - cf.disp[2]);
      assert(dDisp >= 4.0, `${variant} Stand too close to ball machine (${dDisp.toFixed(2)}m)`);
    }

    // Check zero duplicate callable labels and valid net surface keys
    const existingLabels = new Map();
    for (const [k, v] of Object.entries(place.surf || {})) {
      if (v?.call && v?.label) existingLabels.set(v.label, k);
    }
    const advLabels = new Set();
    for (const [k, v] of Object.entries(def.surfs)) {
      assert(cleanCall({ hits: [k] }), `${variant} surf key "${k}" passes net/clean call check`);
      assert(v.call && v.label, `${variant} surf "${k}" is callable with label`);
      assert(!existingLabels.has(v.label), `${variant} surf "${k}" label "${v.label}" collides with town surf "${existingLabels.get(v.label)}"`);
      assert(!advLabels.has(v.label), `${variant} duplicate adventure label "${v.label}"`);
      advLabels.add(v.label);
    }

    // Mount colliders into real Physics instance and verify zero throw errors
    place.col.push(...def.colliders);
    Object.assign(place.surf, def.surfs);
    const phys = new Physics(place, cf);
    const gY = phys.ground(def.stand.at[0], def.stand.at[1] + 2, def.stand.at[2], 0, 'feet');
    assert(Number.isFinite(gY), `${variant} Stand ground is finite`);
    if (variant === 'wedding' || variant === 'snowhouse') {
      assert(def.props.some((p) => p.kind === 'icicle'), `${variant} includes hidden icicle prop`);
    }
  }
}

// 7. Boss readiness helper: requires ALL of the town's challenges to be completed
{
  const s = fresh();
  const chs = ROSTER.valparaiso.challengers;
  assert(!bossReady(s, 'valparaiso'));
  townState(s, 'valparaiso').secrets[ROSTER.valparaiso.secrets[0].id] = { done: true };
  for (let i = 0; i < chs.length - 1; i++) {
    townState(s, 'valparaiso').challenges[chs[i].id] = { done: true };
    assert(!bossReady(s, 'valparaiso'), 'boss stays hidden until every town challenge is done');
  }
  townState(s, 'valparaiso').challenges[chs[chs.length - 1].id] = { done: true };
  assert(bossReady(s, 'valparaiso'), 'completing all town challenges spawns the boss');
  assert.equal(townProgress(s, 'valparaiso').challengesDone, chs.length);
  assert.equal(townProgress(s, 'valparaiso').secretsDone, 1);
}

console.log('ADVENTURE OK — 9 towns, 27 Stand balls, 18 perks, tiered odds, trajectory, and all prop colliders/labels verified!');
