// Real WebRTC without any second game window: an invite sent as text, and three people whose host disappears without a word.
//   node tools/look.mjs tools/scenes/net-links.mjs --size 900x700 --out previews/look/net-links
export default async ({ page, shot, log }) => {
  await page.goto('/');
  await page.until(`!!window.game && document.querySelector('#load')?.classList.contains('gone')`, 90000);
  log(
    'invite ' +
      JSON.stringify(
        await page.eval(`(async () => {
    const { Lobby } = await import('/js/net/lobby.js'), nap = (n) => new Promise((r) => setTimeout(r, n));
    const until = async (f, n = 15000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > n) throw new Error('waited too long: ' + f); await nap(30); } };
    const a = new Lobby(() => game), b = new Lobby(() => game);
    a.name = 'Ada'; b.name = 'Bruno'; b.draw = () => {}; a.s.server = b.s.server = false;
    a.shown = true;
    await a.host();
    a.act.invite();
    await until(() => a.s.invite);
    const there = 'Hi! paste this: ' + a.s.invite.replace(/(.{60})/g, '$1\\n'); // the way a chat program breaks it
    b.act.paste(there);
    await until(() => b.s.invite);
    const length = [a.s.invite.length, b.s.invite.length];
    a.act.reply(b.s.invite);
    await until(() => a.room.people.length === 2 && b.room?.slot === 1);
    window.pair = [a, b];
    const wrong = new Lobby(() => game); wrong.draw = () => {};
    await wrong.paste('RISKY1.nonsense');
    return { people: a.room.people.map((p) => p.name), length, nonsense: wrong.s.error };
  })()`),
      ),
  );
  await shot('1-invited');
  await page.eval(`pair.forEach((l) => l.leave())`);
  log(
    'host gone ' +
      JSON.stringify(
        await page.eval(`(async () => {
    const [{ Room }, { RtcLink }, { Sim }, { Physics }, { PLACES }, { Rules }, { pack, BTN }] = await Promise.all(
      ['net/room', 'net/transport', 'sim/sim', 'physics', 'places', 'net/rules', 'sim/input'].map((f) => import('/js/' + f + '.js')));
    const place = await (await fetch('/data/valparaiso.json')).json(), cf = PLACES.valparaiso, nap = (n) => new Promise((r) => setTimeout(r, n));
    const until = async (f, n = 20000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > n) throw new Error('waited too long: ' + f); await nap(30); } };
    const ids = Array.from({ length: 8 }, (_, i) => 'p' + i), all = [], rtc = [];
    const link = (o) => { const l = new RtcLink(o); rtc.push(l); return l; };
    const person = (host, n) => {
      const r = new Room({ host, me: { name: 'P' + n, spec: { r: 0.065, e: 0.88, ex: 0.6 } }, load: async () => {
          const phys = new Physics(place, cf); for (const i of ids) phys.surf[i] = { label: i, mat: 'body' };
          return { sim: new Sim(phys, { ids, clamp: cf.walk, respawn: cf.respawn, floorY: -14 }), rules: new Rules({ surf: phys.surf, place, cf }), digest: 'x', safe: cf.safe, spawn: (s) => ({ x: s - 2, y: 0, z: 1, yaw: 0 }) };
        },
        spare: (slot, signal, first) => { const l = link({ signal }); if (first) l.call(); return l; } });
      r.hashes = {}; r.said = [];
      r.on((w, d) => { r.said.push(w === 'notice' ? d.what : w); if (w === 'session') d.onCheck = (c) => (r.hashes[c.tick] = c.hash); });
      all.push(r);
      return r;
    };
    const H = person(true, 0);
    for (let i = 1; i < 3; i++) {
      const G = person(false, i);
      let a, b;
      a = link({ signal: (m) => queueMicrotask(() => b.hear(m)) });
      b = link({ signal: (m) => queueMicrotask(() => a.hear(m)) });
      a.onopen = () => H.link(a); b.onopen = () => G.link(b);
      await b.call();
      await until(() => G.slot === i);
    }
    let t = 0, dead = null;
    const beat = setInterval(() => { t++; for (const r of all) { if (r === dead || r.over) continue; if (t % 12 === 0) r.tick(); const s = r.session; if (s?.ready) { const i = []; i[r.slot] = pack({ mz: 1, yaw: t / 60 + r.slot, b: t % 90 < 30 ? BTN.THROW : 0, aim: { x: 0, y: 3, z: -7 } }); s.advance(1 / 60, i); } } }, 16);
    H.start();
    await until(() => all.every((r) => r.session?.ready && r.session.cur > 200));
    await until(() => [...all[2].spares.values()].some((l) => l.open));
    // the host's computer falls over: no goodbye, the wires are simply dead
    dead = H; H.links.forEach((g) => { g.l.onmessage = g.l.onpacket = () => {}; });
    const at = performance.now(), was = all[1].session.cur;
    await until(() => all[1].hosting && all[2].boss === 1 && all[2].up?.open);
    const took = Math.round(performance.now() - at);
    await nap(3500);
    clearInterval(beat);
    const [x, y] = [all[1], all[2]], both = Object.keys(x.hashes).filter((k) => k in y.hashes && k > was);
    const out = { tookMs: took, newHost: x.slot, ticksSince: x.session.cur - was, comparedAfter: both.length, different: both.filter((k) => x.hashes[k] !== y.hashes[k]).length, people: x.people.map((p) => p.name), desync: y.session.stats.desync, said: y.said.filter((w) => w !== 'change') };
    rtc.forEach((l) => l.close());
    return out;
  })()`),
      ),
  );
};
