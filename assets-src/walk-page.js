// Tests for towns with several rooms or heights, in the running game. Run `node assets-src/survey.mjs serve 5296`, then in the
// page's console, after review-boot has loaded the town:
//   await import('http://127.0.0.1:5296/walk.js');
//   walkTo([[0, 0], [0, -14], ...])      the player walks the corners with the real keys. Says where they get stuck, and if the camera is ever inside a wall
//   recall([[x, floor, z], ...])         ball lying at every point, player at every other: does calling for it (R) bring it back, and how long does it take?
//   scoutAt([[x, floor, z], ...])        does the scout find a shot while the player stands there?
//   matchAt([x, floor, z], hits)         you set a shot at that X; can the kids get there and copy it?
const G = window.game,
  wait = async () => {
    await new Promise((r) => setTimeout(r));
    if (G.ui.open) G.closeSheet(); // the hidden test pane opens the bag by itself, and that pauses the game
  };
const put = (k, [x, y, z]) => {
  k.a.pos.set(x, G.phys.ground(x, y + 0.75, z), z);
  k.a.vel.set(0, 0, 0);
  k.jv = 0;
};
const inHand = async (k) => {
  await wait();
  if (!k.data) await demoBall({ name: 'Spare', bond: 32 });
  Object.assign(k, { st: 'hand', sim: null, gift: null, tossed: false });
  k.a.hold = 1;
};
window.walkTo = (L, max = 14) => {
  const p = G.you.a.pos,
    out = [];
  put(G.you, [L[0][0], L[0][2] ?? 0, L[0][1]]);
  for (const [x, z] of L.slice(1)) {
    let t = 0,
      cam = 9,
      at = null;
    run(max, () => {
      const dx = x - p.x,
        dz = z - p.z;
      if (Math.hypot(dx, dz) < 0.4) return false;
      G.yaw = Math.atan2(dx, dz);
      G.keys = { KeyW: 1 };
      t += 1 / 60;
      const c = G.R.cam.position,
        d = G.phys.near(c.x, c.y, c.z).d;
      if (t > 0.5 && d < cam) {
        cam = d;
        at = [c.x, c.y, c.z].map((v) => +v.toFixed(1));
      }
    });
    G.keys = {};
    const ok = Math.hypot(x - p.x, z - p.z) < 0.5;
    out.push(`${x},${z}: ${ok ? t.toFixed(1) + ' s' : 'STUCK at ' + [p.x, p.y, p.z].map((v) => v.toFixed(1))} floor ${p.y.toFixed(1)}${cam < 0.02 ? ` camera ${(cam * 100).toFixed(0)} cm into something at ${at}` : ''}`);
    if (!ok) put(G.you, [x, p.y, z]);
  }
  return out;
};
window.recall = async (P, press = true) => {
  const k = G.you,
    out = [];
  for (const a of P)
    for (const b of P) {
      if (a === b) continue;
      put(k, a);
      G.keys = {};
      await inHand(k);
      run(0.2);
      const q = { ...k.spec(), x: b[0], y: b[1] + 0.05, z: b[2], vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, t: G.phys.now, skip: 'you' };
      Object.assign(k, { st: 'loose', sim: q, stuck: 0, tossed: false, lastS: null, acc: 0, tt: 1, judge: null, steps: new Set() });
      if (press) G.press({ code: 'KeyR' });
      let t = 0,
        near = 99;
      run(9, () => {
        t += 1 / 60;
        if (k.st !== 'loose') return false;
        const r = G.reachOf(k);
        near = Math.min(near, Math.hypot(k.sim.x - r.x, k.sim.y - r.y, k.sim.z - r.z));
        if (near < 0.9) return false; // close enough to catch
      });
      const lost = !k.data;
      out.push({ you: a.join(), ball: b.join(), ok: !lost && (near < 0.9 || k.st === 'hand'), lost: lost && k.lastS, s: +t.toFixed(1), near: +near.toFixed(1), st: k.st });
      await inHand(k);
      await wait();
    }
  return out;
};
window.scoutAt = async (P, max = 60) => {
  const out = [];
  G.tut = 0;
  for (const a of P) {
    put(G.you, a);
    await inHand(G.you);
    if (G.scout) G.scoutNext(0.2);
    const kid = G.scout?.k || G[G.cf.scout];
    put(kid, [G.cf.spots[0][0], 0, G.cf.spots[0][1]]);
    let t = 0;
    for (; t < max && !G.found; t += 0.5) {
      run(0.5);
      put(G.you, a);
      if (t % 2 === 0) await wait();
    }
    const S = G.scout;
    out.push(G.found ? `${a}: ${t} s, ${S.call.hits.join('>')} at ${S.spot.x.toFixed(1)},${S.spot.y.toFixed(1)},${S.spot.z.toFixed(1)}` : `${a}: nothing in ${max} s (${S?.st}, kid at ${S?.k.a.pos.toArray().map((v) => v.toFixed(1))})`);
  }
  return out;
};
window.matchAt = async (at, hits) => {
  const k = G.you,
    out = [];
  if (G.match) G.dropMatch();
  put(k, at);
  await inHand(k);
  G.startMatch([G.juno, G.teo]);
  run(3);
  for (let i = 0; i < 40 && G.match && !(G.match.pl.human && G.match.phase === 'set'); i++) {
    run(1);
    await wait();
  }
  for (let n = 0; n < 6 && G.match?.phase === 'set'; n++) {
    put(k, at);
    const r = toss1({ hits });
    fly(8);
    run(1, () => G.match.phase === 'set');
    if (G.match?.phase !== 'set') out.push('you set it, risk ' + r);
    else run(6, () => !(G.match.pl.human && k.st === 'hand' && !(G.match.wait > 0)));
  }
  if (G.match?.phase !== 'copy') return [...out, 'never landed it'];
  for (let i = 0; i < 2 && G.match?.phase === 'copy' && !G.match.pl.human; i++) {
    const c = G.match.cur;
    let from = null,
      t = 0;
    for (let s = 0; s < 30 && G.match?.cur === c && G.match.phase === 'copy'; s++) {
      run(1, () => {
        t += 1 / 60;
        if (!from && (c.pend || c.st === 'fly')) from = c.a.pos.toArray().map((v) => +v.toFixed(1));
      });
      await wait();
    }
    out.push(`${c.name} threw from ${from} after ${t.toFixed(0)} s, X at ${at}: ${document.querySelector('#stamp').innerText.replace(/\n/g, ' / ')}`);
  }
  G.dropMatch();
  return out;
};
export default 1;
