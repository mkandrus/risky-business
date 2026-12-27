// Throwing Secrets Engine: tracks per-throw chains, ring pass-throughs, sweep target tags, perch throws, and cup sinks.
// Mixed into Game.prototype by game.js, so `this` is the game.
import * as Snd from '../audio.js';
import { standBallsFor, standUnlocked } from '../balls/stand-balls.js';
import { ROSTER, townState, bossReady } from './roster.js';

function orderedMatch(chain, want) {
  if (!want?.length || !chain?.length) return false;
  let wi = 0;
  for (let i = 0; i < chain.length; i++) {
    if (chain[i] === want[wi]) {
      wi++;
      if (wi >= want.length) return true;
    }
  }
  return false;
}

export const AdventureSecrets = {
  /** called when a ball leaves a hand */
  advSecretThrow(k) {
    if (!k) return;
    const p = k.a?.pos;
    k.advFrom = p ? { x: p.x, y: p.y, z: p.z } : { x: 0, y: 0, z: 0 };
    k.advChain = [];
    k.advRings = new Set();
    k.advPrevPos = null;
  },

  /** called every sim/frame step while a ball is in flight */
  advSecretStep(k) {
    if (!k || k.st !== 'fly' || !k.sim) return;
    const props = this.world?.adventureProps;
    const rings = props?.rings;
    const s = k.sim;
    if (!rings?.length) {
      k.advPrevPos = { x: s.x, y: s.y, z: s.z };
      return;
    }
    const prev = k.advPrevPos;
    if (prev) {
      k.advRings ||= new Set();
      for (const ring of rings) {
        if (k.advRings.has(ring.surf)) continue;
        const cx = ring.center.x,
          cy = ring.center.y,
          cz = ring.center.z;
        const nx = ring.normal.x,
          ny = ring.normal.y,
          nz = ring.normal.z;
        const d0 = (prev.x - cx) * nx + (prev.y - cy) * ny + (prev.z - cz) * nz;
        const d1 = (s.x - cx) * nx + (s.y - cy) * ny + (s.z - cz) * nz;
        if ((d0 <= 0 && d1 >= 0) || (d0 >= 0 && d1 <= 0)) {
          const denom = d0 - d1;
          const u = Math.abs(denom) > 1e-6 ? d0 / denom : 0.5;
          const ix = prev.x + (s.x - prev.x) * u;
          const iy = prev.y + (s.y - prev.y) * u;
          const iz = prev.z + (s.z - prev.z) * u;
          const dist = Math.hypot(ix - cx, iy - cy, iz - cz);
          if (dist < ring.radius * 0.96) {
            k.advRings.add(ring.surf);
            props.onRingPass(ring.surf);
            if (k.human && this.rules?.story) this._advCheckRingSecrets(k, ring.surf);
          }
        }
      }
    }
    k.advPrevPos = { x: s.x, y: s.y, z: s.z };
  },

  /** called whenever a ball hits a surface `e` */
  advSecretHit(k, e) {
    if (!e?.s) return;
    this.world?.adventureProps?.onHit(e, this.world);
    if (
      e.s === 'adv_snowhouse_icicle' &&
      k?.human &&
      !this.net &&
      !this.match &&
      !this.run &&
      !this.sneak &&
      !this.advModeActive?.()
    ) {
      this.triggerIcicle?.();
      return;
    }
    if (!k?.human || !this.save || !this.rules?.story) return;

    const townId = this.placeId;
    const roster = ROSTER[townId];
    if (!roster?.secrets?.length) return;
    const st = townState(this.save, townId);

    k.advChain ||= [];
    if (k.advChain[k.advChain.length - 1] !== e.s) k.advChain.push(e.s);

    const callable = !!this.phys?.surf?.[e.s]?.call;

    for (const sec of roster.secrets) {
      if (st.secrets[sec.id]) continue;

      if (sec.kind === 'sweep' && sec.targets?.includes(e.s)) {
        st.secretsTagged ||= {};
        const wasNew = !st.secretsTagged[e.s];
        st.secretsTagged[e.s] = true;
        this.world?.adventureProps?.markTagged(e.s);
        const done = sec.targets.filter((t) => st.secretsTagged[t]).length;
        if (done >= sec.targets.length) {
          this.advCompleteSecret(townId, sec);
        } else if (wasNew) {
          this.persist?.();
          this.ui?.stamp?.(`${sec.title} (${done}/${sec.targets.length})`, '', 'good', 1.6);
        }
      } else if (sec.kind === 'chain' && sec.chain?.length) {
        if (orderedMatch(k.advChain, sec.chain)) {
          this.advCompleteSecret(townId, sec);
        }
      } else if (sec.kind === 'ring' && sec.ring && k.advRings?.has(sec.ring)) {
        if (!sec.hitAny || (e.s !== sec.ring && callable)) {
          this.advCompleteSecret(townId, sec);
        }
      } else if (sec.kind === 'perch' && sec.perch && k.advFrom) {
        const yOk = k.advFrom.y >= (sec.perch.minY ?? -999) && k.advFrom.y <= (sec.perch.maxY ?? 999);
        const hitOk = !sec.hitAny || callable;
        if (yOk && hitOk) {
          this.advCompleteSecret(townId, sec);
        }
      }
    }
  },

  /** called when a ball settles inside a cup collider `cupSurf` */
  advSecretCup(k, cupSurf) {
    if (!cupSurf) return;
    this.world?.adventureProps?.onCupSink(cupSurf);
    if (!k?.human || !this.save || !this.rules?.story) return;

    const townId = this.placeId;
    const roster = ROSTER[townId];
    if (!roster?.secrets?.length) return;
    const st = townState(this.save, townId);

    for (const sec of roster.secrets) {
      if (st.secrets[sec.id]) continue;
      if (sec.kind === 'sink' && sec.cup === cupSurf) {
        this.advCompleteSecret(townId, sec);
      }
    }
  },

  _advCheckRingSecrets(k, ringSurf) {
    const townId = this.placeId;
    const roster = ROSTER[townId];
    if (!roster?.secrets?.length) return;
    const st = townState(this.save, townId);
    for (const sec of roster.secrets) {
      if (st.secrets[sec.id]) continue;
      if (sec.kind === 'ring' && sec.ring === ringSurf) {
        const hasPriorHit = (k.advChain || []).some((s) => s !== ringSurf && this.phys?.surf?.[s]?.call);
        if (!sec.hitAny || hasPriorHit) this.advCompleteSecret(townId, sec);
      }
    }
  },

  advCompleteSecret(townId, sec) {
    const st = townState(this.save, townId);
    if (st.secrets[sec.id]) return false;

    const roster = ROSTER[townId];
    const secretBall = standBallsFor(townId).find((b) => b.pillar === 'secret');
    const hadStandBall = secretBall ? standUnlocked(this.save, secretBall) : true;
    const hadBossReady = bossReady(this.save, townId);

    st.secrets[sec.id] = true;
    const pay = sec.coins || 3;
    const paid = this.pay ? this.pay(pay) : ((this.save.coins = (this.save.coins || 0) + pay), `+${pay} coins`);
    Snd.sfx.land?.(8);
    this.ui?.stamp?.('Secret Found!', `${sec.title}${paid ? ` · ${paid}` : ''}`, 'yes', 2.6);

    if (!hadStandBall && secretBall && standUnlocked(this.save, secretBall)) {
      const standName = roster?.stand?.name || 'the Ball Stand';
      setTimeout(() => {
        this.ui?.say?.(standName, `New ball at ${standName}! Come claim ${secretBall.name}.`, 4.5);
        this.advMarkers?.say?.('stand', `New ball: ${secretBall.name}!`, 5);
      }, 1600);
    }

    if (!hadBossReady && bossReady(this.save, townId) && roster?.boss && !st.boss?.done) {
      const boss = roster.boss;
      setTimeout(() => {
        this.ui?.say?.(boss.name, boss.line, 4.2);
        this.advMarkers?.say?.('boss', 'Ready for letters.', 5);
      }, 3200);
    }

    this.persist?.();
    this.advRefreshWorld?.();
    return true;
  },
};
