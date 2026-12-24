// Grounded urban parkour & climbing: momentum-powered jumps & wall-runs, speed vaults,
// mantles, real protruding handhold grabs (window sills, lintels, cornices, awnings, roofs),
// ballistic dyno lunges between handholds, and slow climbing ONLY on clear handhold structures
// (fences, scaffolding, poles, lamp posts, trunks) — never spider-monkeying on flat walls or glass.
// Mixed into Game.prototype by game.js, so `this` is the game.
import * as Snd from './audio.js';
import { clamp, lerp, damp, smooth, angleDiff } from './util.js';

class V3 {
  constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }
  set(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
  copy(v) {
    this.x = v.x;
    this.y = v.y;
    this.z = v.z;
    return this;
  }
  clone() {
    return new V3(this.x, this.y, this.z);
  }
  lerpVectors(a, b, t) {
    this.x = a.x + (b.x - a.x) * t;
    this.y = a.y + (b.y - a.y) * t;
    this.z = a.z + (b.z - a.z) * t;
    return this;
  }
  distanceTo(v) {
    return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z);
  }
}
const V = (x = 0, y = 0, z = 0) => new V3(x, y, z);

const BODY_R = 0.27;
const WALL_OFF = 0.34;
const HANG_DROP = 1.56;
const PLACE_MAX_Y = { perugia: 8.4, chapel: 5.5, bangkok: 7.5, valparaiso: 9.5 };
const COYOTE_T = 0.14;
const JUMP_BUF_T = 0.12;
const JUMP_V_MIN = 4.1;
const JUMP_V_MAX = 4.95;
const GRAV = 12.5;

/* Surfaces that cannot be grabbed, vaulted, or climbed */
const NO_CLIMB = new Set([
  'wire',
  'wires',
  'washing',
  'sheet',
  'linen',
  'lantern',
  'umbrella',
  'parasol',
  'tree',
  'tree.crown',
  'palm.leaves',
  'olive',
  'olive.leaves',
  'dustsheet',
  'tapestry',
  'rope',
  'chime',
  'hoop',
]);

/* Clear vertical climbable structures with obvious physical rungs/mesh/grips (slow climb allowed) */
const SLOW_CLIMB = new Set(['fence', 'scaffold', 'pole', 'lamp', 'palm', 'palm.trunk']);

const easeIO = (t) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};

export const Climb = {
  // ---------- SDF environment probes ----------

  /** True if surface `s` or part `p` is glass (windows, lenses, lamp bulbs — never grabbable/climbable). */
  isGlass(s, p = null) {
    return this.phys.surf[s]?.mat === 'glass' || (p ? this.phys.surf[p]?.mat === 'glass' : false);
  },

  /** True if surface `s` (or part `p`) is a clear physical vertical climbable (fence, scaffold, pole, lamp, trunk). */
  isSlowClimbable(s, p = null) {
    if (NO_CLIMB.has(s) || (p && NO_CLIMB.has(p)) || this.isGlass(s, p)) return false;
    return SLOW_CLIMB.has(s) || (p ? SLOW_CLIMB.has(p) : false);
  },

  /** Maximum climb height for the current place so players stay inside room/scene bounds. */
  maxClimbY() {
    const name = this.place?.name || this.cf?.name;
    return PLACE_MAX_Y[name] ?? this.cf?.maxClimb ?? 9.5;
  },

  /** True if `p` stays inside playable horizontal bounds (cf.walk won't snap it away). */
  inWalkBounds(x, y, z) {
    if (y > this.maxClimbY()) return false;
    if (!this.cf?.walk) return true;
    const t = V(x, y, z);
    this.cf.walk(t);
    return Math.hypot(t.x - x, t.z - z) < 0.14;
  },

  /** True if a standing player fits above (x, topY, z) without hitting solid geometry. */
  hasHeadroom(x, topY, z, tall = 1.52, r = 0.22) {
    const t = this.phys.now;
    for (const h of [0.36, 0.85, 1.32, tall]) {
      const n = this.phys.near(x, topY + h, z, t, 'crew');
      if (n.d < r) return false;
    }
    return true;
  },

  /** True if hanging/bracing on a handhold at (hangX, topY, hangZ) is above shoulder height (>=1.48m above ground). */
  canHangAt(hangX, topY, hangZ) {
    const t = this.phys.now;
    const gy = this.phys.ground(hangX, topY - 0.1, hangZ, t, 'crew');
    if (topY - gy < 1.48) return false;
    const hangY = Math.max(gy + 0.04, topY - HANG_DROP);
    if (this.phys.near(hangX, hangY + 0.95, hangZ, t, 'crew').d < 0.19) return false;
    return this.inWalkBounds(hangX, hangY, hangZ);
  },

  /** Probe a static vertical wall in front of (px, py, pz) along horizontal unit dir (dx, dz). */
  findWall(px, py, pz, dx, dz, maxDist = 0.88, h0 = 0.6, h1 = 1.48, slowOnly = false) {
    const t = this.phys.now;
    let best = null;
    const mid = (h0 + h1) * 0.5;
    for (const h of [h0, mid, h1]) {
      const d = this.phys.ray(px, py + h, pz, dx, 0, dz, maxDist, t, 0.04, 'crew');
      if (d >= maxDist - 0.01) continue;
      const hx = px + dx * (d + 0.03),
        hy = py + h,
        hz = pz + dz * (d + 0.03);
      const n = this.phys.near(hx, hy, hz, t, 'crew');
      const ns = n.s,
        np = n.p,
        nny = n.ny,
        nnx = n.nx,
        nnz = n.nz,
        nm = n.m;
      if (nm || NO_CLIMB.has(ns) || (np && NO_CLIMB.has(np)) || Math.abs(nny) > 0.36) continue;
      if (slowOnly && !this.isSlowClimbable(ns, np)) continue;
      const hl = Math.hypot(nnx, nnz);
      if (hl < 0.5) continue;
      const nx = nnx / hl,
        nz = nnz / hl;
      if (nx * dx + nz * dz > -0.25) continue;
      const wx = px + dx * d,
        wz = pz + dz * d;
      if (!best || d < best.dist) best = { dist: d, x: wx, y: hy, z: wz, nx, ny: nny, nz, s: ns, p: np };
    }
    return best;
  },

  /**
   * Scan vertically for a REAL physical protruding handhold (window sill, lintel, cornice,
   * awning edge, shutter hood, balcony lip, AC unit, or standable roof/ledge top).
   * Flat walls and glass have zero lip protrusion and return null!
   * `excludeY`: optional previous hold Y to ignore during a lunge so we don't re-grab the same sill.
   */
  findHandhold(px, py, pz, dx, dz, minY, maxY, reach = 1.02, excludeY = null) {
    const t = this.phys.now;
    const topCap = Math.min(maxY, this.maxClimbY());
    if (topCap < minY) return null;

    let best = null;
    const fan = [0, 0.24, -0.24];
    for (const ang of fan) {
      const ca = Math.cos(ang),
        sa = Math.sin(ang);
      const rdx = dx * ca - dz * sa,
        rdz = dx * sa + dz * ca;

      let prevD = null;
      /* Sweep upward from slightly below minY to slightly above topCap looking for a >= 3.5cm horizontal step-in */
      for (let y = minY - 0.08; y <= topCap + 0.08; y += 0.05) {
        const d = this.phys.ray(px, y, pz, rdx, 0, rdz, reach + 0.22, t, 0, 'crew');
        if (prevD !== null && prevD < reach && d - prevD >= 0.035) {
          /* Found a physical horizontal lip between y - 0.05 and y! */
          const lipDepth = d - prevD;
          const wallFaceX = px + rdx * prevD,
            wallFaceZ = pz + rdz * prevD;
          const probeIns = Math.min(0.14, Math.max(0.035, lipDepth * 0.5));
          const sx = wallFaceX + rdx * probeIns,
            sz = wallFaceZ + rdz * probeIns;
          const topDist = this.phys.ray(sx, y + 0.04, sz, 0, -1, 0, 0.22, t, 0, 'crew');
          if (topDist > 0.005 && topDist < 0.21) {
            const topY = y + 0.04 - topDist;
            if (topY >= minY && topY <= topCap && (excludeY === null || Math.abs(topY - excludeY) > 0.28)) {
              const sn = this.phys.near(sx, topY + 0.015, sz, t, 'crew');
              const topS = sn.s,
                topP = sn.p,
                topM = sn.m,
                topNy = sn.ny;
              const isGlass = this.isGlass(topS, topP);
              if (!topM && !isGlass && !NO_CLIMB.has(topS) && !(topP && NO_CLIMB.has(topP)) && topNy > 0.55) {
                /* Measure outward wall normal just below the lip front face */
                const wn = this.phys.near(wallFaceX - rdx * 0.02, topY - 0.035, wallFaceZ - rdz * 0.02, t, 'crew');
                const ws = wn.s,
                  wp = wn.p,
                  wm = wn.m,
                  wnx = wn.nx,
                  wnz = wn.nz;
                const hl = Math.hypot(wnx, wnz);
                const nx = hl >= 0.4 ? wnx / hl : -rdx,
                  nz = hl >= 0.4 ? wnz / hl : -rdz;
                if (
                  !wm &&
                  !this.isGlass(ws, wp) &&
                  !NO_CLIMB.has(ws) &&
                  !(wp && NO_CLIMB.has(wp)) &&
                  nx * dx + nz * dz < -0.22
                ) {
                  const inX = -nx,
                    inZ = -nz;
                  const lipFrontClear =
                    this.phys.near(wallFaceX + nx * 0.24, topY + 0.3, wallFaceZ + nz * 0.24, t, 'crew').d > 0.15;
                  if (lipFrontClear) {
                    const standX = wallFaceX + inX * 0.36,
                      standZ = wallFaceZ + inZ * 0.36;
                    const standG = this.phys.ground(standX, topY + 0.45, standZ, t, 'crew');
                    const solidTop = Math.abs(standG - topY) < 0.34;
                    const standY = solidTop ? Math.max(topY, standG) : topY;
                    const standInBounds = this.inWalkBounds(standX, standY, standZ);
                    const clear = solidTop && standInBounds && this.hasHeadroom(standX, standY, standZ, 1.48, 0.23);
                    const hangX = wallFaceX + nx * WALL_OFF,
                      hangZ = wallFaceZ + nz * WALL_OFF;
                    const hangOk = this.inWalkBounds(hangX, topY - HANG_DROP, hangZ);
                    if (clear || hangOk) {
                      const cand = {
                        topY,
                        standY,
                        lipX: wallFaceX + inX * Math.min(0.04, probeIns),
                        lipZ: wallFaceZ + inZ * Math.min(0.04, probeIns),
                        standX,
                        standZ,
                        nx,
                        nz,
                        rise: topY - py,
                        depth: lipDepth,
                        clear,
                        inBounds: clear || hangOk,
                        thin: !solidTop,
                        dist: prevD,
                        s: topS || ws,
                        p: topP || wp,
                      };
                      if (
                        !best ||
                        (cand.clear && !best.clear && cand.topY >= best.topY - 0.35) ||
                        cand.topY > best.topY
                      ) {
                        best = cand;
                      }
                    }
                  }
                }
              }
            }
          }
        }
        prevD = d;
      }
      if (best && ang === 0) break;
    }
    return best;
  },

  /**
   * Probe a standable horizontal ledge ahead of player (for ground mantles / step-ups).
   * Returns { topY, lipX, lipZ, standX, standZ, nx, nz, rise, clear, inBounds, thin, dist, s } or null.
   */
  findLedge(px, py, pz, dx, dz, minRise = 0.38, maxRise = 2.45, reach = 1.08) {
    const t = this.phys.now;
    let w = null;
    const heights = [0.38, 0.78, 1.24, 1.68, 2.08, 2.38].filter((h) => h <= maxRise + 0.15);
    const fan = [0, 0.3, -0.3];
    for (const ang of fan) {
      const ca = Math.cos(ang),
        sa = Math.sin(ang);
      const rdx = dx * ca - dz * sa,
        rdz = dx * sa + dz * ca;
      for (const h of heights) {
        const d = this.phys.ray(px, py + h, pz, rdx, 0, rdz, reach, t, 0.03, 'crew');
        if (d >= reach - 0.01) continue;
        const hx = px + rdx * (d + 0.03),
          hz = pz + rdz * (d + 0.03);
        const n = this.phys.near(hx, py + h, hz, t, 'crew');
        const ns = n.s,
          np = n.p,
          nm = n.m,
          nny = n.ny,
          nnx = n.nx,
          nnz = n.nz;
        if (nm || this.isGlass(ns, np) || NO_CLIMB.has(ns) || (np && NO_CLIMB.has(np)) || Math.abs(nny) > 0.45)
          continue;
        const hl = Math.hypot(nnx, nnz);
        if (hl < 0.5) continue;
        const nx = nnx / hl,
          nz = nnz / hl;
        if (nx * dx + nz * dz > -0.22) continue;
        if (!w || d < w.dist) w = { dist: d, x: px + rdx * d, z: pz + rdz * d, nx, nz, s: ns };
      }
      if (w && ang === 0) break;
    }
    if (!w) return null;
    const inX = -w.nx,
      inZ = -w.nz;
    const topProbes = [Math.min(py + maxRise + 0.38, this.maxClimbY() + 0.45)];
    if (maxRise > 1.55 && minRise < 1.35) topProbes.push(py + 1.45);
    let best = null;
    for (const probeTopY of topProbes) {
      for (const inset of [0.05, 0.14, 0.26, 0.4, 0.58]) {
        const sx = w.x + inX * inset,
          sz = w.z + inZ * inset;
        const scanSpan = Math.max(0.6, probeTopY - (py + minRise) + 0.3);
        const topDist = this.phys.ray(sx, probeTopY, sz, 0, -1, 0, scanSpan, t, 0, 'crew');
        if (topDist <= 0.02 || topDist >= scanSpan - 0.01) continue;
        const topY = probeTopY - topDist;
        if (topY > this.maxClimbY()) continue;
        const rise = topY - py;
        if (rise < minRise || rise > maxRise) continue;
        const sn = this.phys.near(sx, topY + 0.02, sz, t, 'crew');
        const topS = sn.s,
          topP = sn.p,
          topM = sn.m,
          topNy = sn.ny;
        if (topM || this.isGlass(topS, topP) || NO_CLIMB.has(topS) || (topP && NO_CLIMB.has(topP)) || topNy < 0.52)
          continue;
        const standX = w.x + inX * Math.max(inset, 0.36),
          standZ = w.z + inZ * Math.max(inset, 0.36);
        const standG = this.phys.ground(standX, topY + 0.25, standZ, t, 'crew');
        const solidTop = Math.abs(standG - topY) < 0.28;
        const inBounds = this.inWalkBounds(standX, topY, standZ);
        const clear = solidTop && inBounds && this.hasHeadroom(standX, topY, standZ, 1.48, 0.23);
        const lipFrontClear = this.phys.near(w.x + w.nx * 0.24, topY + 0.38, w.z + w.nz * 0.24, t, 'crew').d > 0.16;
        if (!lipFrontClear) continue;
        const lipX = w.x + inX * Math.min(0.04, inset),
          lipZ = w.z + inZ * Math.min(0.04, inset);
        best = {
          topY,
          lipX,
          lipZ,
          standX,
          standZ,
          nx: w.nx,
          nz: w.nz,
          rise,
          clear,
          inBounds: inBounds || this.inWalkBounds(w.x + w.nx * WALL_OFF, topY - HANG_DROP, w.z + w.nz * WALL_OFF),
          thin: !solidTop,
          dist: w.dist,
          s: topS || w.s,
        };
        if (clear) break;
      }
      if (best?.clear) break;
    }
    return best;
  },

  /**
   * Probe a speed-vaultable obstacle (low bench, barrier, railing, crate, low wall, fountain rim).
   * Must be 0.34–1.06m high, <= 1.25m deep, with clear landing beyond and safe drop-off.
   */
  findVault(px, py, pz, dx, dz, reach = 1.15) {
    const t = this.phys.now;
    let w = null;
    for (const ang of [0, 0.28, -0.28]) {
      const ca = Math.cos(ang),
        sa = Math.sin(ang);
      w = this.findWall(px, py, pz, dx * ca - dz * sa, dx * sa + dz * ca, reach, 0.36, 0.92);
      if (w) break;
    }
    if (!w) return null;
    const inX = -w.nx,
      inZ = -w.nz;
    if (inX * dx + inZ * dz < 0.36) return null;
    let topY = null,
      plantIns = 0.1;
    for (const ins of [0.03, 0.08, 0.16, 0.26]) {
      const midX = w.x + inX * ins,
        midZ = w.z + inZ * ins;
      const down = this.phys.ray(midX, py + 1.48, midZ, 0, -1, 0, 1.32, t, 0, 'crew');
      if (down <= 0.02 || down >= 1.3) continue;
      const y = py + 1.48 - down;
      const rise = y - py;
      if (rise < 0.34 || rise > 1.06) continue;
      const topN = this.phys.near(midX, y + 0.02, midZ, t, 'crew');
      if (
        topN.m ||
        this.isGlass(topN.s, topN.p) ||
        NO_CLIMB.has(topN.s) ||
        (topN.p && NO_CLIMB.has(topN.p)) ||
        topN.ny < 0.45
      )
        continue;
      if (topY === null || y > topY) {
        topY = y;
        plantIns = ins;
      }
    }
    if (topY === null) return null;
    const rise = topY - py;
    let depth = null;
    for (const d of [0.28, 0.48, 0.72, 0.96, 1.24]) {
      const fx = w.x + inX * d,
        fz = w.z + inZ * d;
      const c = this.phys.near(fx, topY - 0.14, fz, t, 'crew');
      if (c.d > 0.2) {
        depth = d;
        break;
      }
    }
    if (depth === null) return null;
    const apexX = w.x + inX * (depth * 0.5),
      apexZ = w.z + inZ * (depth * 0.5);
    if (!this.hasHeadroom(apexX, topY + 0.12, apexZ, 1.25, 0.24)) return null;
    const endX = w.x + inX * (depth + 0.36),
      endZ = w.z + inZ * (depth + 0.36);
    const landG = this.phys.ground(endX, topY + 0.35, endZ, t, 'crew');
    if (landG < (this.cf?.seaY ?? -50) + 0.4 || landG < py - 2.1) return null;
    const endY = Math.max(landG, py - 0.8);
    if (!this.inWalkBounds(endX, endY, endZ)) return null;
    if (!this.hasHeadroom(endX, Math.max(landG, topY - 0.45), endZ, 1.45, 0.28)) return null;
    const runoutFree = this.phys.ray(endX, endY + 0.75, endZ, inX, 0, inZ, 0.85, t, 0.18, 'crew') > 0.72;
    return {
      topY,
      rise,
      depth,
      nx: w.nx,
      nz: w.nz,
      runoutFree,
      plant: V(w.x + inX * Math.min(plantIns, depth * 0.5), topY + 0.01, w.z + inZ * Math.min(plantIns, depth * 0.5)),
      apex: V(apexX, topY + 0.08, apexZ),
      end: V(endX, endY, endZ),
      landY: landG,
      s: w.s,
    };
  },

  /** Desired horizontal move direction from current keyboard/pad input, or facing if neutral. */
  moveDir(k) {
    const K = this.keys,
      ax = this.pad || { x: 0, z: 0 };
    let x = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0) + ax.x,
      z = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0) + ax.z;
    const m = Math.hypot(x, z);
    if (m > 0.18) {
      const s = Math.sin(this.yaw),
        c = Math.cos(this.yaw);
      const wx = (s * z - c * x) / m,
        wz = (c * z + s * x) / m;
      const l = Math.hypot(wx, wz) || 1;
      return { x: wx / l, z: wz / l, rawX: x / m, rawZ: z / m, active: true };
    }
    const y = k.a.yaw;
    return { x: Math.sin(y), z: Math.cos(y), rawX: 0, rawZ: 0, active: false };
  },

  /** Snap a candidate world point horizontally onto the climbable surface at exact height `p.y` (never pulled down onto curbs!). */
  snapHold(p, nx, nz, off = 0.085) {
    const t = this.phys.now;
    const ox = p.x + nx * 0.18,
      oz = p.z + nz * 0.18;
    const d = this.phys.ray(ox, p.y, oz, -nx, 0, -nz, 0.8, t, 0.015, 'crew');
    if (d < 0.78) {
      return V(ox - nx * (d - off), p.y, oz - nz * (d - off));
    }
    return p.clone();
  },

  /** Initialize 4-limb world-space holds on a clear slow-climbable structure (fence, scaffold, pole). */
  initClimbHolds(pk, pos) {
    const nx = pk.nx,
      nz = pk.nz,
      tx = -nz,
      tz = nx;
    const mk = (side, yOff, off) => {
      const pt = this.snapHold(
        V(pos.x - nx * (WALL_OFF - 0.04) + tx * side, pos.y + yOff, pos.z - nz * (WALL_OFF - 0.04) + tz * side),
        nx,
        nz,
        off,
      );
      return { p: pt, a: pt.clone(), b: pt.clone(), t: 1, dur: 0.16 };
    };
    pk.holds = {
      LH: mk(0.24, 1.72, 0.085),
      RH: mk(-0.24, 1.5, 0.085),
      LF: mk(0.16, 0.2, 0.06),
      RF: mk(-0.16, 0.42, 0.06),
    };
  },

  /** Update contra-lateral world-space holds during slow climbing on clear climbables. */
  updateClimbHolds(pk, pos, dt, moving) {
    const nx = pk.nx,
      nz = pk.nz,
      tx = -nz,
      tz = nx;
    const H = pk.holds;
    if (!H) return this.initClimbHolds(pk, pos);
    const vx = pk.vx || 0,
      vy = pk.vy || 0;
    const leadT = moving ? 0.14 : 0;
    const ideals = {
      LH: [0.25, 1.7, 1.38, 0.62],
      RH: [-0.25, 1.7, 1.38, 0.62],
      LF: [0.16, 0.36, 0.95, 0.88],
      RF: [-0.16, 0.36, 0.95, 0.88],
    };
    const keys = ['LH', 'RF', 'RH', 'LF'];
    const trigger = (id, fast = false) => {
      const h = H[id],
        [sx, sy] = ideals[id],
        off = id === 'LH' || id === 'RH' ? 0.085 : 0.06;
      h.a.copy(h.p);
      const lt = fast ? 0.06 : leadT + 0.05;
      h.b.copy(
        this.snapHold(
          V(
            pos.x - nx * (WALL_OFF - 0.04) + tx * (sx + vx * lt),
            pos.y + sy + vy * lt,
            pos.z - nz * (WALL_OFF - 0.04) + tz * (sx + vx * lt),
          ),
          nx,
          nz,
          off,
        ),
      );
      h.t = 0;
      h.dur = fast ? 0.085 : 0.16;
    };

    let anyMoving = false;
    for (const id of keys) {
      const h = H[id];
      if (h.t < 1) {
        anyMoving = true;
        h.t = Math.min(1, h.t + dt / (h.dur || 0.16));
        const u = easeIO(h.t),
          lift = Math.sin(u * Math.PI) * 0.09;
        h.p.lerpVectors(h.a, h.b, u);
        h.p.x += nx * lift;
        h.p.z += nz * lift;
        if (h.t >= 1) {
          h.p.copy(h.b);
          if (id === 'LH' || id === 'RH') {
            Snd.sfx.grab?.(0.38);
            this.fx.puff(h.p, V(nx, 0.2, nz), 1, 0.08, '#d9d2c4', 0.16);
          } else Snd.sfx.step?.(0.45);
        }
      }
    }

    for (const id of keys) {
      const h = H[id],
        [sx, sy, rootY, maxR] = ideals[id];
      const rootX = pos.x + tx * (sx * 0.6),
        rootZ = pos.z + tz * (sx * 0.6);
      const distRoot = Math.hypot(h.p.x - rootX, h.p.y - (pos.y + rootY), h.p.z - rootZ);
      if (distRoot > maxR) {
        if (h.t >= 1) trigger(id, true);
        const hardMax = maxR + 0.05;
        if (distRoot > hardMax) {
          const s = hardMax / distRoot;
          h.p.set(
            rootX + (h.p.x - rootX) * s,
            pos.y + rootY + (h.p.y - (pos.y + rootY)) * s,
            rootZ + (h.p.z - rootZ) * s,
          );
        }
      }
      const off = id === 'LH' || id === 'RH' ? 0.085 : 0.06;
      const cn = this.phys.near(h.p.x, h.p.y, h.p.z, this.phys.now, 'crew');
      if (!cn.m && cn.d < off) {
        h.p.x += cn.nx * (off - cn.d);
        h.p.y += cn.ny * (off - cn.d);
        h.p.z += cn.nz * (off - cn.d);
      }
    }

    if (!anyMoving) {
      let bestId = null,
        bestD = 0.25;
      for (const id of keys) {
        const h = H[id],
          [sx, sy] = ideals[id];
        const target = V(
          pos.x - nx * (WALL_OFF - 0.02) + tx * (sx + vx * leadT),
          pos.y + sy + vy * leadT,
          pos.z - nz * (WALL_OFF - 0.02) + tz * (sx + vx * leadT),
        );
        const d = h.p.distanceTo(target);
        if (d > bestD) {
          bestD = d;
          bestId = id;
        }
      }
      if (bestId) {
        trigger(bestId, false);
        const pair = { LH: 'RF', RF: 'LH', RH: 'LF', LF: 'RH' }[bestId];
        const ph = H[pair],
          [psx, psy] = ideals[pair];
        const pt = V(pos.x - nx * (WALL_OFF - 0.02) + tx * psx, pos.y + psy, pos.z - nz * (WALL_OFF - 0.02) + tz * psx);
        if (ph.p.distanceTo(pt) > 0.22) trigger(pair, false);
      }
    }
  },

  // ---------- Transitions ----------

  startVault(k, v) {
    this.cancel();
    const a = k.a,
      p = a.pos;
    const face = Math.atan2(-v.nx, -v.nz);
    const side = Math.sin(a.yaw - face) >= 0 ? 1 : -1;
    /* Offset plant slightly toward the planting shoulder if the rail extends there */
    const tx = -v.nz,
      tz = v.nx;
    const pl = v.plant.clone();
    const candX = pl.x + tx * side * 0.13,
      candZ = pl.z + tz * side * 0.13;
    if (this.phys.ray(candX, v.topY + 0.22, candZ, 0, -1, 0, 0.34, this.phys.now, 0, 'crew') < 0.3) {
      pl.x = candX;
      pl.z = candZ;
    }
    /* Vault preserves and slightly rewards sprint momentum */
    const exitSp = v.runoutFree ? clamp(Math.max(4.8, a.speed * 1.04), 4.8, 7.0) : 0.4;
    k.pk = {
      mode: 'vault',
      t: 0,
      dur: clamp(0.3 + v.depth * 0.08, 0.3, 0.38),
      start: p.clone(),
      apex: v.apex.clone(),
      end: v.end.clone(),
      plant: pl,
      topY: v.topY,
      nx: v.nx,
      nz: v.nz,
      face,
      side,
      exitSpeed: exitSp,
      s: v.s,
    };
    k.jv = 0;
    k.grip = 1;
    a.pk = k.pk;
    Snd.sfx.vault?.();
    this.fx.puff(v.plant, V(0, 1, 0), 3, 0.24, '#e2dac8', 0.28);
    this.fx.kick(0, 0.25, side * 0.7, 9, 0.2);
    this.fx.rumble(0.22, 0.15, 55);
  },

  startMantle(k, L, fromHang = false) {
    this.cancel();
    const a = k.a,
      p = a.pos;
    const rise = L.topY - p.y;
    const low = !fromHang && rise < 1.08;
    const tx = -L.nz,
      tz = L.nx;
    const handL = V(L.lipX + tx * 0.21 + L.nx * 0.045, L.topY + 0.035, L.lipZ + tz * 0.21 + L.nz * 0.045);
    const handR = V(L.lipX - tx * 0.21 + L.nx * 0.045, L.topY + 0.035, L.lipZ - tz * 0.21 + L.nz * 0.045);
    const face = Math.atan2(-L.nx, -L.nz);
    /* High mantles take slightly more heave/effort so climbing feels earned */
    const effort = low ? 0.32 : fromHang ? 0.52 : 0.56;
    k.pk = {
      mode: 'mantle',
      t: 0,
      dur: effort,
      low,
      fromHang,
      topY: L.topY,
      start: p.clone(),
      mid: V(L.lipX + L.nx * 0.28, L.topY - 0.24, L.lipZ + L.nz * 0.28),
      end: V(L.standX, L.standY ?? L.topY, L.standZ),
      handL,
      handR,
      nx: L.nx,
      nz: L.nz,
      face,
      s: L.s,
    };
    k.jv = 0;
    k.grip = 1;
    a.pk = k.pk;
    Snd.sfx.grab?.(0.85);
    this.fx.puff(V(L.lipX, L.topY, L.lipZ), V(L.nx, 0.6, L.nz), 3, 0.22, '#e2dac8', 0.26);
    this.fx.kick(0, 0.22, 0, 7, 0.18);
    this.fx.rumble(0.24, 0.18, 60);
  },

  startHang(k, L, fromLunge = false) {
    const hangX = L.lipX + L.nx * WALL_OFF,
      hangZ = L.lipZ + L.nz * WALL_OFF;
    if (!this.canHangAt(hangX, L.topY, hangZ)) return false;
    const gy = this.phys.ground(hangX, L.topY - 0.1, hangZ, this.phys.now, 'crew');
    const hangY = Math.max(gy + 0.04, L.topY - HANG_DROP);
    this.cancel();
    const a = k.a;
    const face = Math.atan2(-L.nx, -L.nz);
    const tx = -L.nz,
      tz = L.nx;
    k.pk = {
      mode: 'hang',
      t: 0,
      lipX: L.lipX,
      lipZ: L.lipZ,
      topY: L.topY,
      standY: L.standY ?? L.topY,
      standX: L.standX,
      standZ: L.standZ,
      clear: L.clear,
      depth: L.depth || 0.12,
      nx: L.nx,
      nz: L.nz,
      face,
      handL: V(L.lipX + tx * 0.22 + L.nx * 0.055, L.topY + 0.02, L.lipZ + tz * 0.22 + L.nz * 0.055),
      handR: V(L.lipX - tx * 0.22 + L.nx * 0.055, L.topY + 0.02, L.lipZ - tz * 0.22 + L.nz * 0.055),
      shimmy: 0,
      shimmyPhase: 0,
      downT: 0,
      /* Struggle dip on snatching a ledge after a big lunge or wall-run! */
      struggleT: fromLunge ? 0.24 : 0.12,
      s: L.s,
    };
    /* Ease into hang position instead of teleporting 30cm in 1 frame (avoids cloth jerk & waist gap!) */
    const dHang = Math.hypot(a.pos.x - hangX, a.pos.y - hangY, a.pos.z - hangZ);
    if (dHang > 0.42) {
      const f = 0.42 / dHang;
      a.pos.set(hangX + (a.pos.x - hangX) * f, hangY + (a.pos.y - hangY) * f, hangZ + (a.pos.z - hangZ) * f);
    }
    a.vel.set(0, 0, 0);
    k.jv = 0;
    /* Standable tops refill grip; narrow sills give a small recovery on fresh catch */
    k.grip = L.clear ? 1 : clamp((k.grip ?? 1) + (fromLunge ? 0.12 : 0.25), 0.35, 1);
    a.pk = k.pk;
    Snd.sfx.grab?.(fromLunge ? 1.15 : 0.9);
    this.fx.puff(V(L.lipX, L.topY, L.lipZ), V(L.nx, 0.5, L.nz), fromLunge ? 5 : 3, 0.24, '#e2dac8', 0.3);
    this.fx.kick(0, fromLunge ? -0.55 : -0.32, 0, fromLunge ? 11 : 7, 0.22);
    this.fx.rumble(fromLunge ? 0.36 : 0.24, 0.22, 70);
    return true;
  },

  /**
   * Momentum-powered vertical Wall-Run up a smooth/brick/painted wall.
   * Height & speed scale directly with approach momentum — from a standstill you barely
   * scramble up 1 step (~0.65m); at full sprint you scramble ~1.55m to reach awnings & sills!
   */
  startWallRun(k, w, momentum) {
    const a = k.a,
      p = a.pos;
    const cx = w.x + w.nx * WALL_OFF,
      cz = w.z + w.nz * WALL_OFF;
    if (!this.inWalkBounds(cx, p.y, cz)) return false;
    this.cancel();
    const face = Math.atan2(-w.nx, -w.nz);
    const mFrac = clamp(momentum / 6.2, 0, 1);
    /* Standstill: vy=3.2 (~0.42m climb); Full sprint: vy=6.1 (~1.50m climb!) */
    const startVy = lerp(3.25, 6.15, Math.pow(mFrac, 0.85));
    const dur = lerp(0.24, 0.48, mFrac);
    p.x = lerp(p.x, cx, 0.35);
    p.z = lerp(p.z, cz, 0.35);
    k.pk = {
      mode: 'wallrun',
      t: 0,
      dur,
      vy: startVy,
      momentum: mFrac,
      stepPhase: 0,
      nx: w.nx,
      nz: w.nz,
      face,
      s: w.s,
    };
    k.jv = 0;
    a.vel.set(0, 0, 0);
    a.pk = k.pk;
    Snd.sfx.scrape?.(0.7 + mFrac * 0.5);
    this.fx.puff(V(w.x, p.y + 0.5, w.z), V(w.nx, 0.35, w.nz), 4, 0.24, '#e2dac8', 0.28);
    this.fx.kick(0, 0.22 + mFrac * 0.16, 0, 7 + mFrac * 5, 0.18);
    this.fx.rumble(0.24, 0.16, 55);
    return true;
  },

  /**
   * Ballistic Dyno Lunge from a handhold toward a higher or adjacent handhold (window sill -> lintel -> cornice).
   * Features a brief 0.11s anticipation coil before launching upward/diagonally and reaching for the next hold.
   */
  startLunge(k, pk, latSign, upIntent) {
    const a = k.a,
      p = a.pos;
    if ((k.grip ?? 1) < 0.14) return false;
    k.grip = Math.max(0, (k.grip ?? 1) - 0.18);
    const nx = pk.nx,
      nz = pk.nz;
    /* Upward dyno reaches ~1.98m higher; diagonal reaches up+side; pure side lunge uses a flatter arc to snatch adjacent same-height sills! */
    const vy = upIntent ? (latSign ? 5.65 : 6.45) : 3.05;
    const vLat = latSign * (upIntent ? 3.2 : 3.75);
    k.pk = {
      mode: 'lunge',
      t: 0,
      coilT: 0.11,
      launched: false,
      dur: 0.72,
      fromTopY: pk.topY,
      fromLipX: pk.lipX,
      fromLipZ: pk.lipZ,
      vy,
      vLat,
      latSign,
      nx,
      nz,
      face: pk.face,
      handL: pk.handL.clone(),
      handR: pk.handR.clone(),
      s: pk.s,
    };
    a.vel.set(0, 0, 0);
    k.jv = 0;
    a.pk = k.pk;
    Snd.sfx.lunge?.();
    this.fx.kick(0, -0.2, 0, 5, 0.1);
    return true;
  },

  /** Deliberate slow climb ONLY for clear physical climbables (chainlink fences, scaffolds, poles, lamp posts). */
  startSlowClimb(k, w) {
    const a = k.a,
      p = a.pos;
    const cx = w.x + w.nx * WALL_OFF,
      cz = w.z + w.nz * WALL_OFF;
    if (!this.inWalkBounds(cx, p.y, cz)) return false;
    this.cancel();
    const face = Math.atan2(-w.nx, -w.nz);
    p.x = lerp(p.x, cx, 0.4);
    p.z = lerp(p.z, cz, 0.4);
    const pk = {
      mode: 'climb',
      t: 0,
      nx: w.nx,
      nz: w.nz,
      face,
      vx: 0,
      vy: 0,
      s: w.s,
    };
    this.initClimbHolds(pk, p);
    k.pk = pk;
    k.jv = 0;
    k.wallKickChain = 0;
    a.vel.set(0, 0, 0);
    a.pk = pk;
    Snd.sfx.grab?.(0.85);
    this.fx.puff(V(w.x, p.y + 1.2, w.z), V(w.nx, 0.2, w.nz), 3, 0.2, '#e2dac8', 0.25);
    this.fx.kick(0, 0.16, 0, 5, 0.14);
    this.fx.rumble(0.2, 0.14, 50);
    return true;
  },

  releaseParkour(k, cd = 0.28, pushOut = 0) {
    const pk = k.pk;
    if (!pk) return;
    if (pushOut > 0 && pk.nx !== undefined) {
      k.a.vel.x = pk.nx * pushOut;
      k.a.vel.z = pk.nz * pushOut;
    }
    k.pk = null;
    k.a.pk = null;
    k.grabCd = Math.max(k.grabCd || 0, cd);
  },

  doWallKick(k, dir, momBonus = 0) {
    const pk = k.pk;
    if (!pk) return;
    const a = k.a,
      nx = pk.nx,
      nz = pk.nz,
      tx = -nz,
      tz = nx;
    let lat = 0;
    if (dir?.active) lat = clamp(dir.x * tx + dir.z * tz, -0.75, 0.75);
    let kx = nx + tx * lat * 0.65,
      kz = nz + tz * lat * 0.65;
    const kl = Math.hypot(kx, kz) || 1;
    kx /= kl;
    kz /= kl;
    k.wallKickChain = Math.min(4, (k.wallKickChain || 0) + 1);
    const chainBonus = Math.min(0.55, (k.wallKickChain - 1) * 0.18) + momBonus * 0.55;
    a.vel.x = kx * (4.7 + momBonus * 0.75);
    a.vel.z = kz * (4.7 + momBonus * 0.75);
    k.jv = 4.65 + chainBonus;
    a.yaw = Math.atan2(kx, kz);
    k.lastWallN = { x: nx, z: nz, t: 0.42 };
    k.wallKickT = 0.38;
    k.pk = null;
    a.pk = null;
    k.grabCd = 0.12;
    a.pkKick = 0.36;
    Snd.sfx.wallkick?.(k.wallKickChain);
    this.fx.puff(V(a.pos.x - nx * 0.22, a.pos.y + 0.65, a.pos.z - nz * 0.22), V(nx, 0.4, nz), 5, 0.32, '#e8e0cf', 0.36);
    this.fx.kick(0, 0.38, -lat * 0.85, 13, 0.26);
    this.fx.rumble(0.34, 0.24, 75);
  },

  // ---------- Contextual Action Trigger (Shift / V / RB) ----------

  /** Smart contextual parkour & jump trigger. Replaces old hop(). */
  parkourPress() {
    const k = this.me,
      a = k.a,
      p = a.pos;
    if (this.mode !== 'play' || this.editing || this.ui.open || this.cine) return;
    const dir = this.moveDir(k);

    /* 1. Currently in a parkour state */
    if (k.pk) {
      const m = k.pk.mode;
      if (m === 'wallrun') {
        /* Kicking off during a momentum wall-run gives big bounce! */
        this.doWallKick(k, dir, 0.45 + (k.pk.momentum || 0) * 0.55);
        return;
      }
      if (m === 'hang') {
        const K = this.keys,
          ax = this.pad || { x: 0, z: 0 };
        const inX = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0) + ax.x;
        const inZ = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0) + ax.z;
        const tx = -k.pk.nz,
          tz = k.pk.nx;
        const camRx = -Math.cos(this.yaw),
          camRz = Math.sin(this.yaw);
        const flip = camRx * tx + camRz * tz >= 0 ? 1 : -1;
        const pushingBack = inZ < -0.45 || (dir.active && dir.x * k.pk.nx + dir.z * k.pk.nz > 0.52);

        if (pushingBack) {
          this.doWallKick(k, dir, 0.2);
          return;
        }
        /* Holding W or A/D + Shift on a narrow sill (or W+Shift when a higher sill exists) -> DYNO LUNGE! */
        const latSign = Math.abs(inX) > 0.3 ? Math.sign(inX) * flip : 0;
        if (k.pk.clear && inZ >= 0 && !latSign) {
          /* Standable roof/awning/ledge -> pull up cleanly! */
          this.startMantle(
            k,
            {
              topY: k.pk.topY,
              standY: k.pk.standY ?? k.pk.topY,
              lipX: k.pk.lipX,
              lipZ: k.pk.lipZ,
              standX: k.pk.standX,
              standZ: k.pk.standZ,
              nx: k.pk.nx,
              nz: k.pk.nz,
              s: k.pk.s,
            },
            true,
          );
          return;
        }
        if (inZ > 0.3 || latSign !== 0) {
          if (this.startLunge(k, k.pk, latSign, inZ > 0.25 || latSign === 0)) return;
        }
        /* Neutral Shift on a narrow sill: if a higher handhold is right above, lunge up; else wall-kick! */
        const above = this.findHandhold(
          p.x,
          p.y,
          p.z,
          -k.pk.nx,
          -k.pk.nz,
          k.pk.topY + 0.35,
          k.pk.topY + 2.15,
          0.95,
          k.pk.topY,
        );
        if (above && this.startLunge(k, k.pk, 0, true)) return;
        this.doWallKick(k, dir, 0.2);
        return;
      }
      if (m === 'climb') {
        /* On clear slow-climbables (fences, scaffolds, poles), Shift kicks off cleanly */
        this.doWallKick(k, dir, 0.25);
        return;
      }
      /* Ignore during vault/mantle/lunge */
      return;
    }

    /* 2. Don't hijack when winding up a throw */
    if (this.charge >= 0) return;

    const gy = a.gy ?? 0;
    const grounded = p.y <= gy + 0.06;
    const canCoyote = grounded || (k.coyote || 0) > 0;
    const approachSp = Math.max(a.speed || 0, Math.hypot(a.vel.x, a.vel.z));
    const runReach = clamp(0.95 + approachSp * 0.075, 0.95, 1.38);
    const catchJump = k.st === 'fly' && (k.call?.jump || !this.catchDist || this.catchDist(k) < 4.2);

    /* 3. Speed Vault over low shallow obstacles (railings, benches, barriers) */
    if (!catchJump && p.y - gy < 0.55 && (dir.active || approachSp > 1.0) && (k.grabCd || 0) <= 0) {
      const v = this.findVault(p.x, p.y, p.z, dir.x, dir.z, runReach);
      if (v) {
        this.startVault(k, v);
        return;
      }
    }

    /* 3b. Prioritize clear vertical climbables (chainlink fences, scaffolds, poles) over low curbs right below them */
    if (k.st !== 'fly' && (k.grabCd || 0) <= 0 && (k.grip ?? 1) > 0.14) {
      const wSlow = this.findWall(p.x, p.y, p.z, dir.x, dir.z, 0.94, 0.95, 1.72, true);
      if (wSlow && (!grounded || dir.active || wSlow.dist < 0.72)) {
        const sameWallLock =
          k.lastWallN && k.lastWallN.t > 0 && wSlow.nx * k.lastWallN.x + wSlow.nz * k.lastWallN.z > 0.78;
        if (!sameWallLock && this.startSlowClimb(k, wSlow)) return;
      }
    }

    /* 4. Direct Mantle onto standable low/medium ledges (0.38–1.85m), or grab a real protruding handhold within reach */
    if (k.st !== 'fly' && (k.grabCd || 0) <= 0) {
      const L = this.findLedge(p.x, p.y, p.z, dir.x, dir.z, 0.38, 1.88, runReach);
      if (L && L.clear) {
        this.startMantle(k, L, false);
        return;
      }
      /* Check real protruding handhold directly overhead/in-reach (window sill, shutter, cornice, awning 1.50–2.38m) */
      const H = this.findHandhold(p.x, p.y, p.z, dir.x, dir.z, p.y + 1.5, p.y + (grounded ? 2.22 : 2.38), runReach);
      if (H) {
        if (H.clear && H.rise <= 1.85) {
          this.startMantle(k, H, false);
          return;
        }
        if (this.startHang(k, H, !grounded)) return;
      }
    }

    /* 5. Facing a static vertical structure:
     *    - Clear physical climbable (fence, scaffold, pole, lamp, trunk) -> deliberate Slow Climb!
     *    - Smooth/brick/painted wall -> Momentum Vertical Wall-Run (or airborne Wall-Kick!), NEVER spider-monkeying!
     */
    if (k.st !== 'fly' && (k.grabCd || 0) <= 0) {
      const w = this.findWall(p.x, p.y, p.z, dir.x, dir.z, grounded ? 0.88 : 0.84, 0.65, 1.48);
      if (w) {
        const hasUpper =
          this.phys.ray(p.x, p.y + 1.38, p.z, -w.nx, 0, -w.nz, 0.94, this.phys.now, 0.04, 'crew') < 0.9 ||
          this.phys.ray(p.x, p.y + 2.02, p.z, -w.nx, 0, -w.nz, 0.94, this.phys.now, 0.04, 'crew') < 0.9;
        const sameWallLock = k.lastWallN && k.lastWallN.t > 0 && w.nx * k.lastWallN.x + w.nz * k.lastWallN.z > 0.78;
        if (hasUpper && !sameWallLock) {
          /* 5a. Clear slow-climbable (fence, scaffold, pole, lamp, trunk) */
          if (this.isSlowClimbable(w.s, w.p) && (k.grip ?? 1) > 0.14 && (!grounded || dir.active)) {
            if (this.startSlowClimb(k, w)) return;
          }
          /* 5b. Airborne next to a regular wall -> instant Momentum Wall-Kick (or brief wall-run if rising fast!) */
          if (!grounded) {
            const wallDot = -(dir.x * w.nx + dir.z * w.nz);
            if ((k.wallKickT || 0) > 0 || wallDot < 0.55 || (k.jv ?? 0) < 1.2) {
              /* Springboard wall-kick off the wall! */
              k.pk = { mode: 'wallrun', nx: w.nx, nz: w.nz };
              this.doWallKick(k, dir, clamp(approachSp / 6.0, 0.15, 0.95));
              return;
            }
          }
          /* 5c. Grounded (or fast-rising) pushing into a regular wall -> Momentum Vertical Wall-Run! */
          if (dir.active && (k.wallRunCd || 0) <= 0) {
            const mom = Math.max(approachSp, k.runMom || 0);
            if (this.startWallRun(k, w, mom)) return;
          }
        }
      }
    }

    /* 6. Normal / Momentum / Coyote Jump, or buffer jump right before landing */
    if (canCoyote) {
      this.doJump(k);
    } else {
      k.jumpBuf = JUMP_BUF_T;
    }
  },

  doJump(k) {
    const a = k.a;
    const sp = Math.max(a.speed || 0, Math.hypot(a.vel.x, a.vel.z));
    const mFrac = clamp(sp / 6.2, 0, 1);
    /* Momentum gives you more bounce! Plus rebound pop right after a vault or wall-kick landing */
    const rebound = (k.reboundT || 0) > 0 && sp > 2.8 ? 0.38 : 0;
    k.jv = lerp(JUMP_V_MIN, JUMP_V_MAX, mFrac) + rebound;
    if (mFrac > 0.45) {
      const dir = this.moveDir(k);
      if (dir.active) {
        a.vel.x += dir.x * (0.45 + rebound * 0.9);
        a.vel.z += dir.z * (0.45 + rebound * 0.9);
      }
    }
    k.coyote = 0;
    k.jumpBuf = 0;
    k.reboundT = 0;
    k.pkGrace = 0.24;
    Snd.sfx.step(1.0 + mFrac * 0.45 + rebound);
    this.fx.puff(a.pos, V(0, 1, 0), rebound > 0 ? 5 : 3, 0.24 + mFrac * 0.08, '#d9d2c4', 0.28);
  },

  // ---------- Per-frame Parkour Step ----------

  /** Called from game.js walk() for the player. Returns true if parkour handled body movement. */
  climbWalk(k, dt) {
    const a = k.a,
      p = a.pos;
    if (k.grip === undefined) k.grip = 1;
    a.pkGrip = k.grip;
    /* Track recent peak run speed (~0.22s memory) so braking a split-second before wall impact keeps momentum */
    const curSp = Math.hypot(a.vel.x, a.vel.z);
    if (curSp > (k.runMom || 0)) k.runMom = curSp;
    else k.runMom = damp(k.runMom || 0, curSp, 4.5, dt);

    if (k.grabCd > 0) k.grabCd = Math.max(0, k.grabCd - dt);
    if (k.wallRunCd > 0) k.wallRunCd = Math.max(0, k.wallRunCd - dt);
    if (k.jumpBuf > 0) k.jumpBuf = Math.max(0, k.jumpBuf - dt);
    if (k.pkGrace > 0) k.pkGrace = Math.max(0, k.pkGrace - dt);
    if (k.reboundT > 0) k.reboundT = Math.max(0, k.reboundT - dt);
    if (k.wallKickT > 0) k.wallKickT = Math.max(0, k.wallKickT - dt);
    if (k.lastWallN?.t > 0) k.lastWallN.t = Math.max(0, k.lastWallN.t - dt);
    if (a.pkKick > 0) a.pkKick = Math.max(0, a.pkKick - dt);

    if (k.pk && (this.mode !== 'play' || this.editing || this.ui.open || this.cine)) {
      this.releaseParkour(k, 0.2, 0);
    }

    /* Airborne auto-snatch ONLY for real physical handholds (or clear climbables when holding Shift) */
    if (!k.pk && this.mode === 'play' && !this.editing && this.charge < 0 && (k.grabCd || 0) <= 0 && k.st !== 'fly') {
      const gy = a.gy ?? 0;
      const airH = p.y - gy;
      const dir = this.moveDir(k);
      const holdingShift = !!(this.keys.ShiftLeft || this.keys.ShiftRight || this.keys.KeyV);

      /* Early-Shift sprint forgiveness: convert early jump before a rail/ledge into vault/mantle */
      if (dir.active && (k.pkGrace || 0) > 0) {
        const v = this.findVault(p.x, p.y, p.z, dir.x, dir.z, 0.96);
        if (v) {
          k.pkGrace = 0;
          this.startVault(k, v);
          return true;
        }
        const L0 = this.findLedge(p.x, p.y, p.z, dir.x, dir.z, 0.24, 1.85, 0.92);
        if (L0 && L0.clear) {
          k.pkGrace = 0;
          this.startMantle(k, L0, false);
          return true;
        }
      }

      if (airH > 0.22 && dir.active) {
        /* Reaching real protruding handhold (window sill, cornice, awning, roof lip) near hand height */
        if ((k.jv ?? 0) < 2.6) {
          const H = this.findHandhold(p.x, p.y, p.z, dir.x, dir.z, p.y + 1.25, p.y + 2.02, 0.8);
          if (H) {
            if (H.clear && holdingShift) {
              this.startMantle(k, H, false);
              return true;
            }
            if (this.startHang(k, H, (k.jv ?? 0) < -1.5 || (k.wallKickT || 0) > 0)) return true;
          }
        }
        /* Holding Shift midair into a clear climbable (fence/scaffold/pole) -> catch slow climb */
        if (holdingShift && (k.grip ?? 1) > 0.16) {
          const w = this.findWall(p.x, p.y, p.z, dir.x, dir.z, 0.65, 0.85, 1.48);
          const sameWall = w && k.lastWallN && k.lastWallN.t > 0 && w.nx * k.lastWallN.x + w.nz * k.lastWallN.z > 0.78;
          if (w && !sameWall && this.isSlowClimbable(w.s, w.p) && this.startSlowClimb(k, w)) return true;
        }
      }
    }

    const pk = k.pk;
    if (!pk) {
      this.updateParkourPrompt(k);
      return false;
    }

    this.pkPrompt = null;
    a.pk = pk;
    pk.t += dt;

    if (pk.mode === 'vault') return this.stepVault(k, pk, dt);
    if (pk.mode === 'mantle') return this.stepMantle(k, pk, dt);
    if (pk.mode === 'wallrun') return this.stepWallRun(k, pk, dt);
    if (pk.mode === 'hang') return this.stepHang(k, pk, dt);
    if (pk.mode === 'lunge') return this.stepLunge(k, pk, dt);
    if (pk.mode === 'climb') return this.stepClimb(k, pk, dt);
    return false;
  },

  stepVault(k, pk, dt) {
    const a = k.a,
      p = a.pos;
    const u = clamp(pk.t / pk.dur);
    const iu = 1 - u;
    const nx = iu * iu * pk.start.x + 2 * iu * u * pk.apex.x + u * u * pk.end.x;
    const ny = iu * iu * pk.start.y + 2 * iu * u * pk.apex.y + u * u * pk.end.y;
    const nz = iu * iu * pk.start.z + 2 * iu * u * pk.apex.z + u * u * pk.end.z;
    a.vel.set((nx - p.x) / Math.max(dt, 1e-3), 0, (nz - p.z) / Math.max(dt, 1e-3));
    p.set(nx, ny, nz);
    this.cf.walk(p);
    a.yaw += angleDiff(a.yaw, pk.face) * Math.min(1, dt * 18);
    a.gy = this.phys.ground(p.x, p.y + 0.42, p.z, this.phys.now, 'crew');
    if (u >= 1) {
      for (const h of [0.55, 1.15]) {
        const n = this.phys.near(p.x, p.y + h, p.z, this.phys.now, 'crew');
        if (n.d < BODY_R && Math.abs(n.ny) < 0.7) {
          const l = Math.hypot(n.nx, n.nz) || 1;
          p.x += (n.nx / l) * (BODY_R - n.d);
          p.z += (n.nz / l) * (BODY_R - n.d);
        }
      }
      this.cf.walk(p);
      const fx = Math.sin(pk.face),
        fz = Math.cos(pk.face);
      a.vel.set(fx * pk.exitSpeed, 0, fz * pk.exitSpeed);
      k.reboundT = 0.22;
      if (p.y > a.gy + 0.12) k.jv = -1.2;
      else {
        p.y = a.gy;
        k.jv = 0;
        Snd.sfx.step(1.1);
        this.fx.puff(p, V(0, 1, 0), 2, 0.22, '#cfc6b4', 0.22);
      }
      k.pk = null;
      a.pk = null;
      k.grabCd = 0.16;
    }
    return true;
  },

  stepMantle(k, pk, dt) {
    const a = k.a,
      p = a.pos;
    const u = clamp(pk.t / pk.dur);
    if (u < 0.48) {
      const q = easeIO(u / 0.48);
      p.lerpVectors(pk.start, pk.mid, q);
    } else {
      const q = easeIO((u - 0.48) / 0.52);
      p.lerpVectors(pk.mid, pk.end, q);
      /* Arc slightly over the lip vertically so feet never slice through the roof fascia */
      p.y += Math.sin(q * Math.PI) * 0.14;
    }
    this.cf.walk(p);
    a.vel.set(0, 0, 0);
    a.yaw += angleDiff(a.yaw, pk.face) * Math.min(1, dt * 18);
    a.gy = pk.end.y;
    if (u >= 1) {
      p.copy(pk.end);
      this.cf.walk(p);
      const g = this.phys.ground(p.x, p.y + 0.42, p.z, this.phys.now, 'crew');
      if (Math.abs(g - p.y) < 0.35) p.y = g;
      a.gy = p.y;
      k.jv = 0;
      k.grip = 1;
      k.pk = null;
      a.pk = null;
      k.grabCd = 0.16;
      Snd.sfx.step(0.95);
      this.fx.puff(p, V(0, 1, 0), 2, 0.2, '#d9d2c4', 0.22);
    }
    return true;
  },

  /** Momentum vertical wall-run: rapid upward scramble reaching for a real handhold, then gravity wins. */
  stepWallRun(k, pk, dt) {
    const a = k.a,
      p = a.pos,
      t = this.phys.now;
    const K = this.keys,
      ax = this.pad || { x: 0, z: 0 };
    const holdingUp = !!(K.KeyW || ax.z > 0.35);

    /* Decelerate upward under strong gravity */
    pk.vy -= GRAV * 1.05 * dt;
    const nextY = clamp(p.y + Math.max(0, pk.vy) * dt, -50, this.maxClimbY() - 1.5);

    /* Ceiling bonk: only abort on real overhangs/roofs, step around shallow <=25cm door frames/lintels! */
    const headHit = this.phys.near(p.x, nextY + 1.66, p.z, t, 'crew');
    if (headHit.d < 0.2 && headHit.ny < -0.45) {
      const outFree = this.phys.near(p.x + pk.nx * 0.28, nextY + 1.72, p.z + pk.nz * 0.28, t, 'crew').d > 0.2;
      if (outFree) {
        p.x += pk.nx * Math.min(0.14, dt * 2.2);
        p.z += pk.nz * Math.min(0.14, dt * 2.2);
        p.y = nextY;
      } else {
        pk.vy = 0;
        pk.t = pk.dur;
      }
    } else {
      p.y = nextY;
    }

    /* Wall-run footstep cadence + dust + boot scrape sound */
    const prevStep = Math.floor(pk.stepPhase);
    pk.stepPhase += dt * 7.8;
    if (Math.floor(pk.stepPhase) > prevStep && pk.vy > 0.6) {
      Snd.sfx.scrape?.(0.55);
      this.fx.puff(
        V(p.x - pk.nx * 0.25, p.y + 0.45, p.z - pk.nz * 0.25),
        V(pk.nx, 0.2, pk.nz),
        2,
        0.16,
        '#e2dac8',
        0.24,
      );
    }

    /* Continuously reach for a REAL protruding handhold (window sill, cornice, awning, roof lip) */
    const H = this.findHandhold(p.x, p.y, p.z, -pk.nx, -pk.nz, p.y + 1.25, p.y + 2.04, 0.88);
    if (H) {
      if (H.clear && holdingUp) {
        this.startMantle(k, H, true);
        return true;
      }
      if (this.startHang(k, H, true)) return true;
    }

    /* Keep pressed cleanly against wall while running up */
    const w = this.findWall(p.x, p.y, p.z, -pk.nx, -pk.nz, 0.78, 0.65, 1.48);
    if (w) {
      const tx = w.x + w.nx * WALL_OFF,
        tz = w.z + w.nz * WALL_OFF;
      if (this.inWalkBounds(tx, p.y, tz)) {
        p.x = damp(p.x, tx, 20, dt);
        p.z = damp(p.z, tz, 20, dt);
      }
    }
    this.cf.walk(p);
    a.vel.set(0, 0, 0);
    a.yaw += angleDiff(a.yaw, pk.face) * Math.min(1, dt * 18);
    a.gy = this.phys.ground(p.x, p.y + 0.42, p.z, t, 'crew');

    /* Momentum spent or wall vanished -> peel off and let gravity pull you back down! */
    if (!w || pk.t >= pk.dur || pk.vy <= 0.15) {
      k.jv = Math.max(0, pk.vy * 0.6);
      k.wallRunCd = 0.5;
      k.lastWallN = { x: pk.nx, z: pk.nz, t: 0.45 };
      this.releaseParkour(k, 0.24, 1.15);
      return false;
    }
    return true;
  },

  /** Ballistic dyno lunge from a handhold toward a higher or adjacent handhold. */
  stepLunge(k, pk, dt) {
    const a = k.a,
      p = a.pos,
      t = this.phys.now;

    /* Phase 1: Brief anticipation coil on the current hold before explosive launch */
    if (pk.t < pk.coilT) {
      a.vel.set(0, 0, 0);
      a.yaw += angleDiff(a.yaw, pk.face) * Math.min(1, dt * 16);
      return true;
    }
    if (!pk.launched) {
      pk.launched = true;
      this.fx.puff(
        V(p.x - pk.nx * 0.22, p.y + 0.5, p.z - pk.nz * 0.22),
        V(pk.nx, 0.3, pk.nz),
        4,
        0.22,
        '#e2dac8',
        0.28,
      );
      this.fx.kick(0, 0.28, -pk.latSign * 0.45, 9, 0.18);
      this.fx.rumble(0.24, 0.16, 60);
    }

    const tx = -pk.nz,
      tz = pk.nx;
    pk.vy -= GRAV * dt;
    const nextX = p.x + tx * pk.vLat * dt;
    const nextZ = p.z + tz * pk.vLat * dt;
    let nextY = clamp(p.y + pk.vy * dt, -50, this.maxClimbY() - 1.4);

    /* Ceiling bonk: bump smoothly around shallow wall moldings/door frames, stop only on deep ceilings */
    let moldOut = 0;
    if (pk.vy > 0) {
      const ceil = this.phys.near(nextX, nextY + 1.66, nextZ, t, 'crew');
      const cd = ceil.d,
        cny = ceil.ny;
      if (cd < 0.2 && cny < -0.45) {
        const outFree = this.phys.near(nextX + pk.nx * 0.28, nextY + 1.72, nextZ + pk.nz * 0.28, t, 'crew').d > 0.2;
        if (outFree) {
          moldOut = 0.14;
        } else {
          pk.vy = 0;
          nextY = p.y;
        }
      }
    }

    /* Stop lateral travel if hitting a perpendicular wall */
    let useX = nextX + pk.nx * moldOut,
      useZ = nextZ + pk.nz * moldOut;
    if (this.phys.near(useX, nextY + 1.0, useZ, t, 'crew').d < 0.22) {
      useX = p.x;
      useZ = p.z;
      pk.vLat = 0;
    }

    /* Track wall surface loosely during the lunge so we stay lined up with facade sills */
    const w = this.findWall(useX, nextY, useZ, -pk.nx, -pk.nz, 0.92, 0.65, 1.48);
    if (w) {
      const wx = w.x + w.nx * (WALL_OFF + 0.04),
        wz = w.z + w.nz * (WALL_OFF + 0.04);
      if (this.inWalkBounds(wx, nextY, wz)) {
        useX = damp(useX, wx, 12, dt);
        useZ = damp(useZ, wz, 12, dt);
      }
    }

    p.set(useX, nextY, useZ);
    this.cf.walk(p);
    a.vel.set(tx * pk.vLat, 0, tz * pk.vLat);
    a.yaw += angleDiff(a.yaw, pk.face) * Math.min(1, dt * 16);
    a.gy = this.phys.ground(p.x, p.y + 0.42, p.z, t, 'crew');

    /* Search for a NEW real physical handhold to snatch! */
    const airT = pk.t - pk.coilT;
    if (airT > 0.08) {
      const exclude = pk.latSign !== 0 ? null : pk.fromTopY;
      const H = this.findHandhold(p.x, p.y, p.z, -pk.nx, -pk.nz, p.y + 1.15, p.y + 2.02, 0.92, exclude);
      if (
        H &&
        (Math.abs(H.topY - pk.fromTopY) > 0.28 || Math.hypot(H.lipX - pk.fromLipX, H.lipZ - pk.fromLipZ) > 0.72)
      ) {
        const holdingUp = !!(this.keys.KeyW || (this.pad?.z || 0) > 0.35);
        if (H.clear && holdingUp) {
          this.startMantle(k, H, true);
          return true;
        }
        if (this.startHang(k, H, true)) return true;
      }
      /* Or catch a clear slow-climbable (fence/pole/scaffold) if lunging sideways onto one! */
      if (w && this.isSlowClimbable(w.s, w.p) && airT > 0.14 && this.startSlowClimb(k, w)) return true;
    }

    /* Missed / reached end of lunge arc -> drop cleanly to gravity */
    if (pk.t >= pk.dur || pk.vy < -3.4 || p.y <= a.gy + 0.06) {
      k.jv = Math.min(0, pk.vy);
      k.wallRunCd = 0.35;
      this.releaseParkour(k, 0.25, 0.9);
      return false;
    }
    return true;
  },

  stepHang(k, pk, dt) {
    const a = k.a,
      p = a.pos,
      t = this.phys.now;
    if (pk.struggleT > 0) pk.struggleT = Math.max(0, pk.struggleT - dt);

    /* Standable ledges refill grip; hanging on narrow sills slowly drains grip so you feel the tension! */
    if (pk.clear) {
      k.grip = damp(k.grip ?? 1, 1, 8, dt);
    } else {
      const shimDrain = Math.abs(pk.shimmy || 0) > 0.2 ? 0.065 : 0.036;
      k.grip = Math.max(0, (k.grip ?? 1) - shimDrain * dt);
      if (k.grip <= 0) {
        Snd.sfx.grab?.(0.5);
        this.fx.puff(V(pk.lipX, pk.topY, pk.lipZ), V(pk.nx, 0.2, pk.nz), 4, 0.22, '#e2dac8', 0.28);
        this.releaseParkour(k, 0.45, 1.2);
        return false;
      }
    }

    const tx = -pk.nz,
      tz = pk.nx;
    const camRx = -Math.cos(this.yaw),
      camRz = Math.sin(this.yaw);
    const flip = camRx * tx + camRz * tz >= 0 ? 1 : -1;
    const K = this.keys,
      ax = this.pad || { x: 0, z: 0 };
    const inX = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0) + ax.x;
    const inZ = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0) + ax.z;

    /* Hold W on a standable roof/awning/ledge -> pull up smoothly */
    if (inZ > 0.55 && pk.t > 0.16 && pk.clear) {
      this.startMantle(
        k,
        {
          topY: pk.topY,
          standY: pk.standY ?? pk.topY,
          lipX: pk.lipX,
          lipZ: pk.lipZ,
          standX: pk.standX,
          standZ: pk.standZ,
          nx: pk.nx,
          nz: pk.nz,
          s: pk.s,
        },
        true,
      );
      return true;
    }

    /* Hold S briefly -> drop down cleanly */
    if (inZ < -0.55) {
      pk.downT += dt;
      if (pk.downT > 0.22) {
        this.releaseParkour(k, 0.3, 0.8);
        return false;
      }
    } else pk.downT = 0;

    /* Deliberate shimmy left / right along the real sill/cornice/ledge */
    const shim = Math.abs(inX) > 0.2 ? clamp(inX, -1, 1) * flip : 0;
    pk.shimmy = damp(pk.shimmy || 0, shim, 14, dt);
    if (Math.abs(shim) > 0.1) {
      const step = shim * 1.75 * dt;
      const candLipX = pk.lipX + tx * step,
        candLipZ = pk.lipZ + tz * step;
      const candX = candLipX + pk.nx * WALL_OFF,
        candZ = candLipZ + pk.nz * WALL_OFF;
      const bodyClear =
        this.phys.near(candX, pk.topY - 0.75, candZ, t, 'crew').d > 0.2 &&
        this.phys.near(
          candX + tx * Math.sign(shim) * 0.26,
          pk.topY - 0.12,
          candZ + tz * Math.sign(shim) * 0.26,
          t,
          'crew',
        ).d > 0.14;
      const lipCheck = this.findHandhold(
        candX,
        pk.topY - HANG_DROP,
        candZ,
        -pk.nx,
        -pk.nz,
        pk.topY - 0.22,
        pk.topY + 0.22,
        0.78,
      );
      if (
        bodyClear &&
        lipCheck &&
        Math.abs(lipCheck.topY - pk.topY) < 0.22 &&
        this.canHangAt(candX, lipCheck.topY, candZ)
      ) {
        pk.lipX = lipCheck.lipX;
        pk.lipZ = lipCheck.lipZ;
        pk.topY = damp(pk.topY, lipCheck.topY, 16, dt);
        pk.nx = damp(pk.nx, lipCheck.nx, 14, dt);
        pk.nz = damp(pk.nz, lipCheck.nz, 14, dt);
        const nl = Math.hypot(pk.nx, pk.nz) || 1;
        pk.nx /= nl;
        pk.nz /= nl;
        pk.standX = lipCheck.standX;
        pk.standY = lipCheck.standY ?? lipCheck.topY;
        pk.standZ = lipCheck.standZ;
        pk.clear = lipCheck.clear;
        pk.face = Math.atan2(-pk.nx, -pk.nz);
        const prevP = pk.shimmyPhase;
        pk.shimmyPhase += Math.abs(step) * 3.4;
        if (Math.floor(pk.shimmyPhase) > Math.floor(prevP)) {
          Snd.sfx.grab?.(0.35);
          this.fx.puff(V(pk.lipX, pk.topY, pk.lipZ), V(pk.nx, 0.3, pk.nz), 1, 0.08, '#d9d2c4', 0.16);
        }
      } else {
        pk.shimmy = 0;
      }
    }

    const ntx = -pk.nz,
      ntz = pk.nx;
    const hangX = pk.lipX + pk.nx * WALL_OFF,
      hangZ = pk.lipZ + pk.nz * WALL_OFF;
    const gy = this.phys.ground(hangX, pk.topY - 0.1, hangZ, t, 'crew');
    if (pk.topY - gy < 1.44) {
      p.set(hangX, gy, hangZ);
      this.cf.walk(p);
      a.gy = gy;
      this.releaseParkour(k, 0.22, 0);
      return false;
    }
    const hangY = Math.max(gy + 0.04, pk.topY - HANG_DROP);
    /* Smoothly settle root into hang anchor on entry so cloth never sees a 1-frame teleport impulse */
    if (pk.t < 0.18) {
      p.x = damp(p.x, hangX, 20, dt);
      p.y = damp(p.y, hangY, 18, dt);
      p.z = damp(p.z, hangZ, 20, dt);
    } else {
      p.set(hangX, hangY, hangZ);
    }
    this.cf.walk(p);
    a.vel.set(0, 0, 0);
    a.yaw += angleDiff(a.yaw, pk.face) * Math.min(1, dt * 16);
    a.gy = gy;
    const shOff = Math.sin(pk.shimmyPhase * Math.PI) * 0.06 * Math.sign(pk.shimmy || 1);
    const lClear =
      this.phys.near(
        pk.lipX + ntx * 0.24 + pk.nx * 0.08,
        pk.topY + 0.06,
        pk.lipZ + ntz * 0.24 + pk.nz * 0.08,
        t,
        'crew',
      ).d > 0.12;
    const rClear =
      this.phys.near(
        pk.lipX - ntx * 0.24 + pk.nx * 0.08,
        pk.topY + 0.06,
        pk.lipZ - ntz * 0.24 + pk.nz * 0.08,
        t,
        'crew',
      ).d > 0.12;
    const lSp = lClear ? 0.22 + shOff : 0.11;
    const rSp = rClear ? 0.22 - shOff : 0.11;
    pk.handL.set(pk.lipX + ntx * lSp + pk.nx * 0.055, pk.topY + 0.02, pk.lipZ + ntz * lSp + pk.nz * 0.055);
    pk.handR.set(pk.lipX - ntx * rSp + pk.nx * 0.055, pk.topY + 0.02, pk.lipZ - ntz * rSp + pk.nz * 0.055);
    pk.wallFoot = this.phys.near(p.x - pk.nx * 0.36, p.y + 0.38, p.z - pk.nz * 0.36, t, 'crew').d < 0.22;
    return true;
  },

  /** Deliberate slow climb strictly for clear handhold structures (fences, scaffolds, poles, lamp posts). */
  stepClimb(k, pk, dt) {
    const a = k.a,
      p = a.pos,
      t = this.phys.now;
    const K = this.keys,
      ax = this.pad || { x: 0, z: 0 };
    const inX = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0) + ax.x;
    const inZ = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0) + ax.z;

    const tx = -pk.nz,
      tz = pk.nx;
    const camRx = -Math.cos(this.yaw),
      camRz = Math.sin(this.yaw);
    const flip = camRx * tx + camRz * tz >= 0 ? 1 : -1;

    /* Deliberate slow climb speed (feels tactile & grounded on fences/poles/scaffolds) */
    const wantLat = Math.abs(inX) > 0.18 ? clamp(inX, -1, 1) * flip * 1.55 : 0;
    const wantUp = Math.abs(inZ) > 0.18 ? clamp(inZ, -1, 1) * (inZ > 0 ? 1.68 : 2.1) : 0;

    pk.vx = damp(pk.vx || 0, wantLat, 14, dt);
    pk.vy = damp(pk.vy || 0, wantUp, 14, dt);
    const moving = Math.hypot(pk.vx, pk.vy) > 0.2;

    const drain = moving ? 0.075 : 0.022;
    k.grip = Math.max(0, (k.grip ?? 1) - drain * dt);
    if (k.grip <= 0) {
      Snd.sfx.grab?.(0.5);
      this.fx.puff(V(p.x - pk.nx * 0.2, p.y + 1.3, p.z - pk.nz * 0.2), V(pk.nx, 0.2, pk.nz), 4, 0.24, '#e2dac8', 0.3);
      this.releaseParkour(k, 0.45, 1.2);
      return false;
    }

    const handWallDist = this.phys.ray(p.x, p.y + 1.54, p.z, -pk.nx, 0, -pk.nz, 0.68, t, 0.03, 'crew');
    const aboveWallDist = this.phys.ray(p.x, p.y + 1.92, p.z, -pk.nx, 0, -pk.nz, 0.72, t, 0.03, 'crew');
    const reachedTop = handWallDist >= 0.66;
    const approachingTop = reachedTop || aboveWallDist >= 0.7;

    if (pk.vy > 0.05 || inZ > 0.25 || reachedTop) {
      const L = this.findLedge(p.x, p.y, p.z, -pk.nx, -pk.nz, 0.95, 2.05, 0.78);
      if (L && L.topY <= p.y + 1.88) {
        if (L.clear) {
          if (inZ > 0.35) {
            this.startMantle(k, L, true);
            return true;
          }
          if (this.startHang(k, L)) return true;
        }
        /* Top of a chainlink fence: vault over if safe landing on far side */
        if (L.thin && approachingTop && inZ > 0.45) {
          const v = this.findVault(p.x, L.topY - 0.85, p.z, -pk.nx, -pk.nz, 0.85);
          if (v) {
            this.startVault(k, v);
            return true;
          }
        }
        if (!L.clear && approachingTop && L.inBounds) {
          const hx = L.lipX + L.nx * WALL_OFF,
            hz = L.lipZ + L.nz * WALL_OFF;
          const wallEnds =
            this.phys.ray(hx, L.topY + 0.35, hz, -L.nx, 0, -L.nz, 1.05, t, 0.03, 'crew') >= 0.98 &&
            this.phys.ray(hx, L.topY + 0.78, hz, -L.nx, 0, -L.nz, 1.05, t, 0.03, 'crew') >= 0.98;
          if (wallEnds && this.startHang(k, L)) return true;
        }
      }
      if (reachedTop && pk.vy > 0) pk.vy = 0;
    }

    const maxY = this.maxClimbY() - 1.5;
    const nextX = p.x + tx * pk.vx * dt;
    const nextZ = p.z + tz * pk.vx * dt;
    let nextY = clamp(p.y + pk.vy * dt, -50, maxY);

    if (nextY > p.y) {
      const nextHandDist = this.phys.ray(nextX, nextY + 1.52, nextZ, -pk.nx, 0, -pk.nz, 0.66, t, 0.03, 'crew');
      if (nextHandDist >= 0.64) {
        nextY = p.y;
        pk.vy = 0;
      }
    }

    if (pk.vy > 0.05) {
      const headHit = this.phys.near(nextX, nextY + 1.66, nextZ, t, 'crew');
      if (headHit.d < 0.2 && headHit.ny < -0.45) {
        pk.vy = 0;
        nextY = p.y;
      }
    }

    const sideCheck = this.phys.near(nextX, nextY + 1.05, nextZ, t, 'crew');
    let useX = nextX,
      useZ = nextZ;
    if (sideCheck.d < 0.21 && sideCheck.nx * pk.nx + sideCheck.nz * pk.nz < 0.5) {
      useX = p.x;
      useZ = p.z;
      pk.vx = 0;
    }

    /* Ensure we stay on a clear slow-climbable structure (3-ray fan keeps round poles/fence posts rock-solid!) */
    let w = this.findWall(useX, nextY, useZ, -pk.nx, -pk.nz, 0.84, 0.82, 1.52, true);
    if (!w) {
      for (const ang of [0.35, -0.35]) {
        const ca = Math.cos(ang),
          sa = Math.sin(ang);
        w = this.findWall(
          useX,
          nextY,
          useZ,
          -pk.nx * ca + pk.nz * sa,
          -pk.nx * sa - pk.nz * ca,
          0.84,
          0.82,
          1.52,
          true,
        );
        if (w) break;
      }
    }
    if (!w) {
      if (Math.abs(pk.vx) > 0.2) {
        useX = p.x;
        useZ = p.z;
        pk.vx = 0;
      } else {
        this.releaseParkour(k, 0.22, 0.6);
        return false;
      }
    } else {
      const targetX = w.x + w.nx * WALL_OFF,
        targetZ = w.z + w.nz * WALL_OFF;
      if (this.inWalkBounds(targetX, nextY, targetZ)) {
        pk.nx = damp(pk.nx, w.nx, 16, dt);
        pk.nz = damp(pk.nz, w.nz, 16, dt);
        const nl = Math.hypot(pk.nx, pk.nz) || 1;
        pk.nx /= nl;
        pk.nz /= nl;
        pk.face = Math.atan2(-pk.nx, -pk.nz);
        useX = damp(useX, targetX, 22, dt);
        useZ = damp(useZ, targetZ, 22, dt);
      } else {
        useX = p.x;
        useZ = p.z;
        pk.vx = 0;
      }
    }

    const prevX = p.x,
      prevY = p.y,
      prevZ = p.z;
    p.set(useX, nextY, useZ);
    this.cf.walk(p);
    if (this.phys.ray(p.x, p.y + 1.48, p.z, -pk.nx, 0, -pk.nz, 0.76, t, 0.03, 'crew') >= 0.74) {
      p.set(prevX, prevY, prevZ);
      pk.vx = 0;
      pk.vy = Math.min(0, pk.vy);
      if (this.phys.ray(p.x, p.y + 1.48, p.z, -pk.nx, 0, -pk.nz, 0.8, t, 0.03, 'crew') >= 0.78) {
        this.releaseParkour(k, 0.24, 0.6);
        return false;
      }
    }

    a.vel.set(0, 0, 0);
    a.yaw += angleDiff(a.yaw, pk.face) * Math.min(1, dt * 16);

    const gy = this.phys.ground(p.x, p.y + 0.42, p.z, t, 'crew');
    a.gy = gy;
    if (p.y <= gy + 0.08 && pk.vy < -0.1 && pk.t > 0.15) {
      p.y = gy;
      k.jv = 0;
      k.grip = 1;
      this.releaseParkour(k, 0.22, 0);
      Snd.sfx.step(0.8);
      return false;
    }

    this.updateClimbHolds(pk, p, dt, moving);
    return true;
  },

  /** Lightweight contextual probe for bottom-right HUD hint when approaching parkour affordances. */
  updateParkourPrompt(k) {
    this.pkPrompt = null;
    if (this.mode !== 'play' || this.editing || this.charge >= 0 || k.st === 'fly') return;
    const a = k.a,
      p = a.pos;
    if (p.y > (a.gy ?? 0) + 0.35) return;
    const dir = this.moveDir(k);
    const runReach = clamp(0.95 + a.speed * 0.075, 0.95, 1.32);

    if ((dir.active || a.speed >= 0.8) && this.findVault(p.x, p.y, p.z, dir.x, dir.z, runReach)) {
      this.pkPrompt = 'vault';
      return;
    }
    const wSlow = this.findWall(p.x, p.y, p.z, dir.x, dir.z, 0.94, 0.95, 1.72, true);
    if (wSlow && (dir.active || wSlow.dist < 0.72)) {
      this.pkPrompt = 'slowclimb';
      return;
    }
    if (!dir.active && a.speed < 0.8) return;
    const L = this.findLedge(p.x, p.y, p.z, dir.x, dir.z, 0.38, 1.88, runReach);
    if (L && L.clear) {
      this.pkPrompt = 'climb';
      return;
    }
    const H = this.findHandhold(p.x, p.y, p.z, dir.x, dir.z, p.y + 1.5, p.y + 2.22, runReach);
    if (H && (H.clear || this.canHangAt(H.lipX + H.nx * WALL_OFF, H.topY, H.lipZ + H.nz * WALL_OFF))) {
      this.pkPrompt = 'grab';
      return;
    }
    const w = this.findWall(p.x, p.y, p.z, dir.x, dir.z, 0.88, 0.65, 1.48);
    if (w) {
      const hasUpper =
        this.phys.ray(p.x, p.y + 1.38, p.z, -w.nx, 0, -w.nz, 0.94, this.phys.now, 0.04, 'crew') < 0.9 ||
        this.phys.ray(p.x, p.y + 2.02, p.z, -w.nx, 0, -w.nz, 0.94, this.phys.now, 0.04, 'crew') < 0.9;
      if (hasUpper) {
        if (this.isSlowClimbable(w.s, w.p)) this.pkPrompt = 'slowclimb';
        else if (dir.active && (k.wallRunCd || 0) <= 0) this.pkPrompt = 'wallrun';
      }
    }
  },
};
