// Play the game in words, to find out how a relationship with a ball feels: await import('/diary.js'), then `play.help()`.
// It uses the real game and its real rules; only the thumbs are pretend. Nothing is saved, so several tabs can play at once.
for (let i = 0; i < 200 && !window.game; i++) await new Promise((r) => setTimeout(r, 200));
await import('/autoplay.js');
const { Danger, dangerWord } = await import('/js/danger.js'),
  { sides, relation, natureOf, countries, untold } = await import('/js/bond.js'),
  { solve } = await import('/js/shots.js'),
  { traitOf, kindOf } = await import('/js/ball.js');
const log = [],
  nap = (ms) => new Promise((r) => setTimeout(r, ms)),
  $ = (q) => document.querySelector(q);
let read = 0,
  secs = 0;
const note = (t) => log.push(t);
const go = (s, f) => {
  secs += s;
  run(s, f);
};
/** hear everything the game tells the player. Every town is a new game, so this is done again after a trip */
const listen = () => {
  const u = game.ui;
  if (!u.heard) {
    u.heard = 1;
    const say = u.say.bind(u),
      stamp = u.stamp.bind(u),
      sheet = u.sheet.bind(u);
    u.say = (w, t, s) => (note(`${w}: "${t}"`), say(w, t, s));
    u.stamp = (a, b, ...r) => (note(`[big words] ${a}${b ? ` / ${b}` : ''}`), stamp(a, b, ...r));
    u.sheet = (h) => {
      const el = sheet(h);
      if (h && !/<h2>The scrotum|class="pass"/.test(h)) note(`[page] ${$('#sheet').innerText.replace(/\n+/g, ' / ')}`);
      return el;
    };
  }
  game.noReplay = 1; /* these throws don't wait for a replay to end */
  /* nothing is saved, but the game still has to know which ball is in your hand */
  game.persist = () => void (game.save.cur = game.you.data?.id ?? null);
  game.flush = () => {};
};
const news = () => {
  const l = log.slice(read);
  read = log.length;
  return l;
};
const ready = () => {
  const k = game.you;
  if (game.ui.open) return `A page is open. play.click(label) with one of: ${labels().join(' | ')}`;
  if (!k.data) return 'You have no ball. play.buy({ taps, name })';
  if (k.st !== 'hand') return `Your ball is not in your hand (${k.st}). play.wait(5)`;
};
const labels = () => [...document.querySelectorAll('#sheet button')].map((b) => b.textContent.trim());
const ballOf = (d) => {
  const q = sides(d);
  return `${d.name}: ${relation(d)} (risk ${q.risk.toFixed(1)}, familiar ${q.known.toFixed(1)}), ${d.state}${game.you.data === d ? ', in your hand' : ''}`;
};
const answer = async (x) => {
  await nap(60);
  return {
    ...x,
    heard: news(),
    balls: game.save.balls.map(ballOf),
    coins: game.save.coins,
    tokens: (game.save.tokens || []).map((t) => t.name),
    minutesPlayed: +(secs / 60).toFixed(1),
    page: game.ui.open ? labels() : undefined,
  };
};
const safely = () => {
  const s = game.you;
  if (s.st === 'loose' || s.st === 'fly' || s.join)
    go(14, () => (s.st !== 'hand' || !!s.join) && !(s.rest && s.rest === s.sim));
  /* nobody throws it back: walk there. The way is not walked in full, but it takes as long */
  if (game.searching(s)) {
    const p = s.sim,
      a = s.a.pos,
      d = Math.hypot(p.x - a.x, p.z - a.z),
      slow = 1 + Math.random() * 1.5;
    note(`(${s.data.name} rolled off. You go looking: ${Math.round(d)} m away)`);
    go((d / 4) * slow + 1);
    if (game.searching(s)) {
      a.set(s.sim.x - 0.4, s.sim.y, s.sim.z);
      a.y = game.phys.ground(a.x, a.y + 1, a.z, 0, 'crew');
      go(2);
    }
  }
};
window.play = {
  help: () =>
    `play.start() a new player, one coin, no ball
play.buy({ taps: 0-20, name }) go to the machine; taps = how hard you mash because you like it. { token: 'Pickle' } uses a golden token
play.look() the ball in your hand: what it looks like, how it bounces
play.places() where you can stand in this town, and how exposed each spot is.  play.stand(i)
play.targets() things you can throw at.  play.throwAt('mural', { hard: 'soft'|'medium'|'hard', called: true, flair: 'back'|'air'|'jump', skill: 0-1, peek: true, times: 1 }) peek only tells you the risk
play.bounce(seconds, { skill, still }) tap it along as you walk
play.dares(n) a dare run of up to n shots: how coins are earned
play.bag()  play.passport('Pickle')  play.click('label on the page')
play.play('Pickle') take another ball in your hand
play.town('valparaiso'|'bangkok'|'perugia'|'chapel')  play.wait(seconds)  play.nextDay() come back tomorrow
play.relic() in the chapel: go to the shelf and press E
play.diary() everything so far`,
  async start() {
    for (let i = 0; i < 200 && !window.game; i++) await nap(200);
    await loaded(40000);
    $('#go')?.click();
    await nap(400);
    listen();
    const S = game.save;
    Object.assign(S, {
      balls: [],
      tokens: [],
      coins: 1,
      tut: 1,
      cur: null,
      dares: {},
      fav: null,
      stats: { landed: 0, bails: 0, wins: 0 },
    });
    game.tut = 0;
    game.mode = 'play';
    game.ui.sheet('');
    const k = game.you;
    Object.assign(k, { data: null, st: 'none', sim: null });
    k.ball.visible = false;
    k.a.hold = 0;
    go(1);
    log.length = read = secs = 0;
    return answer({ town: game.cf.title });
  },
  async buy({ taps = 0, name, token } = {}) {
    if (game.ui.open) return { no: ready() };
    const D = game.world.disp;
    if (!D) return { no: 'No ball machine here' };
    const k = game.you,
      f = D.rotation.y;
    k.a.pos.set(D.position.x + Math.sin(f) * 1.2, D.position.y, D.position.z + Math.cos(f) * 1.2);
    go(0.4);
    game.press({ code: 'KeyE' });
    if (game.ui.open) {
      const b = [...document.querySelectorAll('#sheet button')].find((q) =>
        q.textContent.includes(token ? `${token}'s token` : 'Use a coin'),
      );
      if (!b || b.disabled) return answer({ no: 'That does not work' });
      b.click();
    }
    if (game.mode !== 'crank') return answer({ no: 'The machine gave nothing' });
    go(1.6, () => void (game.keys = { KeyE: 1 }));
    game.keys = {};
    go(0.8);
    const d = game.newB,
      saw = `${kindOf(d).name}, colors ${d.col.join(' ')}, ${traitOf(d).label}`;
    if (taps === 'look') return answer({ saw, now: 'play.like(taps, name)' });
    return this.like(taps, name, saw);
  },
  async like(taps, name, saw) {
    let n = 0;
    go(5.8, (i) => {
      if (n < taps && i % 7 === 0) game.press({ code: 'Act' }), n++;
      return !game.ui.open;
    });
    const i = $('#nm');
    if (!i) return answer({ no: 'No name page' });
    if (name) i.value = name;
    i.value ||= 'Nameless';
    $('#sheet form').requestSubmit();
    go(1.5);
    return answer({ saw });
  },
  look: () => {
    const d = game.you.data;
    return d
      ? {
          name: d.name,
          looks: `${kindOf(d).name} ${d.col.join(' ')}`,
          bounce: traitOf(d).label,
          nature: natureOf(d).t,
          countries: countries(d),
          beforeItTellsItsDream: d.dream ? 'told' : untold(d),
        }
      : 'no ball';
  },
  places: () =>
    [...game.cf.spots, ...(game.cf.posts || [])].map(([x, z, f = 0], i) => {
      const y = game.phys.ground(x, f + 1.5, z);
      return `${i}: (${x}, ${z}), ${y > 2 ? `up high, ${y.toFixed(0)} m` : y < -2 ? `lower down, ${y.toFixed(0)} m` : 'street level'}`;
    }),
  async stand(i) {
    const [x, z, f = 0] = [...game.cf.spots, ...(game.cf.posts || [])][i] || [];
    if (x === undefined) return { no: 'No such place' };
    game.you.a.pos.set(x, game.phys.ground(x, f + 1.5, z), z);
    go(1.2);
    const s = game.spotRisk?.value ?? 0;
    return answer({
      exposed: s < 0.05 ? 'safe spot' : s < 0.2 ? 'a bit exposed' : 'a ball could easily be lost from here',
    });
  },
  targets: () => {
    const p = game.you.a.pos;
    return Object.keys(game.phys.surf).filter((s) => {
      const v = game.phys.surf[s];
      return (
        v.call &&
        !v.shy &&
        !s.includes('.') &&
        !['juno', 'teo', 'you', 'ground', 'road'].includes(s) &&
        game.place.col.some((c) => c.s === s && Math.hypot(c.c[0] - p.x, c.c[2] - p.z) < 14)
      );
    });
  },
  async throwAt(what, { hard = 'medium', called = true, flair, skill = 0.7, peek = false, times = 1 } = {}) {
    const out = [];
    for (let n = 0; n < Math.min(times, 12); n++) {
      safely();
      const no = ready();
      if (no) {
        out.push(no);
        break;
      }
      const k = game.you,
        c = {
          hits: [].concat(what),
          back: flair === 'back',
          spin: false,
          air: flair === 'air',
          jump: flair === 'jump',
          into: null,
          sac: false,
          free: false,
        },
        gen = solve(game.phys, game.place, game.movers, k.a.pos, game.handFrom(k, c.back), k.spec(), {
          call: c,
          tries: 1400,
          enough: 14,
        });
      let r;
      do r = gen.next();
      while (!r.done);
      const L = r.value.sort((a, b) => a.v - b.v);
      if (!L.length) {
        out.push(`There is no way to do that from here`);
        break;
      }
      const q = L[hard === 'soft' ? 0 : hard === 'hard' ? L.length - 1 : L.length >> 1],
        b = { ...q.b, skip: 'you', t: game.phys.now },
        d = new Danger(game.phys, game.cf, b, game.spotRisk?.value).finish();
      if (peek) return answer({ risk: dangerWord(d), number: d });
      const w = (1 - skill) * 0.09,
        off = () => 1 + (Math.random() - 0.5) * 2 * w;
      for (const v of ['vx', 'vy', 'vz']) b[v] *= off();
      k.call = game.call = called ? c : null;
      k.sim = b;
      k.a.yaw = Math.atan2(b.vx, b.vz);
      game.yaw = k.a.yaw;
      const name = k.data.name,
        landed = k.data.landed;
      game.release(k, c.back);
      /* people miss catches */
      const slip = Math.random() < (1 - skill) * 0.35;
      secs += 5;
      fly(8, (kk, dd) => slip && dd < 1.1);
      const D = game.save.balls.find((x) => x.name === name);
      if (k.st === 'sea') {
        note(`(${name} is in the water)`);
        go(14, () => {
          if (game.canGrab) game.press({ code: 'KeyE' });
          else if (k.st === 'sea') {
            game.yaw = Math.atan2(k.sim.x - k.a.pos.x, k.sim.z - k.a.pos.z);
            game.keys = { KeyW: 1 };
          }
          return k.st === 'sea';
        });
        game.keys = {};
      }
      go(2.5);
      safely();
      out.push(
        `${name}, ${dangerWord(d)} (${d}): ${D?.landed > landed ? 'landed it' : 'missed'}${D && D.state !== 'pocket' ? `, and lost it (${D.state})` : ''}`,
      );
    }
    return answer({ throws: out });
  },
  async bounce(s = 20, { skill = 0.7, still = false } = {}) {
    safely();
    const no = ready();
    if (no) return { no };
    const k = game.you,
      runs = [],
      /* look where you are going: the way with the most room, near the way you already go */
      room = (y) => {
        const p = k.a.pos;
        return (
          Math.min(
            ...[0.35, 1].map((h) =>
              game.phys.ray(p.x, p.y + h, p.z, Math.sin(y), 0, Math.cos(y), 7, game.phys.now, 0.25, 'you'),
            ),
          ) -
          4 * Math.abs(p.y - game.phys.ground(p.x + Math.sin(y) * 2, p.y + 1, p.z + Math.cos(y) * 2, 0, 'crew'))
        );
      },
      best = (y0, keep) =>
        Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12).sort(
          (a, b) => room(b) + keep * Math.cos(b - y0) - room(a) - keep * Math.cos(a - y0),
        )[0];
    let yaw = best(0, 0),
      n = 0,
      tap = 0,
      sent = 0,
      T = 0;
    go(Math.min(s, 120), (i) => {
      T = i / 60;
      if (i % 20 === 0 && room(yaw) < 3) yaw = best(yaw, 2.5);
      game.yaw += Math.atan2(Math.sin(yaw - game.yaw), Math.cos(yaw - game.yaw)) * 0.06;
      game.keys = still ? {} : { KeyW: 1 };
      if (k.st === 'hand' && !k.join) {
        if (n) runs.push(n);
        n = 0;
        game.press({ code: 'KeyQ' });
      } else if (k.st === 'dribble') {
        if (k.dr.n > n) (n = k.dr.n), (tap = sent = 0);
        if (k.dr.hit && !tap && k.sim.vy < 1.4) tap = T + 0.1 + (Math.random() - 0.5) * (1 - skill) * 0.5;
        if (tap && T >= tap && !sent) (sent = 1), game.press({ code: 'KeyQ' });
      } else if (n) runs.push(`${n} and it got away`), (n = 0);
    });
    game.keys = {};
    if (n) runs.push(n);
    go(2);
    safely();
    return answer({ inARow: runs });
  },
  async dares(n = 6) {
    const no = ready();
    if (no) return { no };
    const a = secs,
      r = dareRun({ max: n, wobble: 0.05 });
    secs = a + (r.secs || 0);
    if (game.run) game.endRun();
    go(3);
    safely();
    return answer({ run: r.out, score: r.score });
  },
  async bag() {
    const no = game.ui.open ? null : game.you.data && ready();
    if (no) return { no };
    game.journal();
    const t = $('#sheet').innerText.split('\nControls')[0];
    return answer({ text: t });
  },
  async passport(name) {
    const d = game.save.balls.find((b) => b.name === name);
    if (!d) return { no: 'Nobody by that name' };
    game.passport(d);
    return answer({ text: $('#sheet').innerText, photo: !!d.story?.pic });
  },
  async click(t) {
    const b = [...document.querySelectorAll('#sheet button')].find((q) => q.textContent.includes(t));
    if (!b) return { no: `Not on this page. There is: ${labels().join(' | ')}` };
    const was = game;
    b.click();
    await nap(300);
    if (!game.ui.open && !game.rising)
      for (let i = 0; i < 60 && game === was && $('#load:not(.gone)'); i++) await nap(250);
    if (game !== was) await this.landed();
    else go(game.rising ? 6 : 0.5);
    return answer({ text: game.ui.open ? $('#sheet').innerText.split('\nControls')[0] : '' });
  },
  async play(name) {
    const d = game.save.balls.find((b) => b.name === name && b.state === 'pocket');
    if (!d) return { no: 'Not with you' };
    game.ui.sheet('');
    game.you.equip(d);
    game.you.a.hold = 1;
    go(0.5);
    return answer({});
  },
  async landed() {
    for (let i = 0; i < 100 && $('#load:not(.gone)'); i++) await nap(250);
    await loaded(40000).catch(() => {});
    listen();
    game.mode = 'play';
    go(1.5);
  },
  async town(id) {
    if (game.ui.open) game.ui.sheet('');
    const was = game;
    game.setOff(id);
    if (game.ui.open) return answer({ text: $('#sheet').innerText });
    for (let i = 0; i < 200 && game === was; i++) await nap(200);
    await this.landed();
    return answer({ town: game.cf.title });
  },
  async wait(s = 5) {
    go(Math.min(s, 60));
    return answer({});
  },
  async nextDay() {
    for (const b of game.save.balls) if (b.story?.day) b.story.day = 'yesterday';
    return answer({ now: 'the next day' });
  },
  async relic() {
    const q = game.relics?.[0];
    if (!q) return { no: 'No relics here' };
    game.you.a.pos.set(q.p.x - 1, 0, q.p.z);
    go(0.6);
    game.press({ code: 'KeyE' });
    go(1);
    return answer({});
  },
  diary: () => log.slice(),
};
export const play = window.play;
