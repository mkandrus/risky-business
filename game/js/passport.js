// The scrotum (the pouch your balls travel in) and each ball's passport. What is in a passport is kept by story.js.
// Mixed into Game.prototype by game.js, so `this` is the game.
import { traitOf, kindOf } from './ball.js';
import { esc, level } from './ui.js';
import { storyOf, sides, relation, natureOf, untold } from './bond.js';
import { dreamOf } from './secrets.js';
import { riskWord } from './shots.js';
import { dangerWord, dangerStep } from './danger.js';
import { PLACES } from './places.js';
import { isOpen } from './fares.js';
import { canAscend } from './relics.js';
import { feeling } from './machine.js';
import { PERK_BY, pendingLevel } from './balls/perks.js';
import { knows, inBag, isRelic, placeName } from './story.js';
import * as Snd from './audio.js';
const day = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
  n1 = (n, w, many = w + 's') => `${n} ${n === 1 ? w : many}`,
  cap = (s) => s[0].toUpperCase() + s.slice(1),
  BALLS = [
    'cloud',
    'glitter',
    'confetti',
    'half',
    'starry',
    'grid',
    'soccer',
    'tennis',
    'heart',
    'mosaic',
    'frosted',
    'marble',
  ];
export const looks = (b) =>
  `${/^[aeiou]/.test(kindOf(b).name) ? 'An' : 'A'} ${kindOf(b).name}${BALLS.includes(b.kind) ? ' ball' : ''} from ${esc(b.from)} that ${traitOf(b).label.replace(/^(big|tiny|slightly|way|a )/, 'is $1')}.`;
/** where a ball is, if it isn't with you */
export const whereabouts = (b) => {
  const P = PLACES[b.lostAt || 'valparaiso'] || PLACES.valparaiso;
  if (b.state === 'relic') return 'It ascended. It has a cushion in the courtyard by the Sistine Chapel';
  if (isRelic(b) && b.state !== 'chapel')
    return `Last seen in ${placeName(b.lostAt)}. Nobody can explain how it got to Rome`;
  if (b.state === 'left' && b.wait?.grate) return `Under a grate in ${placeName(b.wait.at)}`;
  if (b.state === 'left' && b.wait?.office) return `In lost property in ${placeName(b.wait.at)}`;
  if (b.state === 'left' && b.wait?.away) return `Not where you left it in ${placeName(b.wait.at)}. Somebody moved it`;
  if (b.state === 'claimed')
    return b.lostAt === 'airport'
      ? `It travels with ${b.by || 'somebody else'} now`
      : `Somebody else took it home, from the carousel. You had left it in ${placeName(b.lostAt)}`;
  if (b.state === 'left') return `Waiting in ${placeName(b.wait?.at)}`;
  if (b.state === 'abandoned') return `You left it in ${placeName(b.lostAt)} and did not go back`;
  if (b.state === 'chapel')
    return `${b.yard ? 'In the guards’ courtyard, by the Sistine Chapel' : 'Behind a post in the Sistine Chapel'}. Do not tell anyone`;
  return `It ${b.state === 'sea' ? P.lost[0] : (P.ride?.[b.state] || (b.state === 'over' && P.over) || ['is out there somewhere'])[0]}`;
};
/** the two sides, each against what a best friend has */
const meters = (d) => {
  const { risk, known } = sides(d),
    row = (t, v, c, say) =>
      `<div><b>${t}</b><span class="bar"><i class="${c}" style="width:${Math.min(100, (v / 70) * 100)}%"></i></span><small>${say}</small></div>`;
  return `<div class="sides">${row('Risk', risk, '', 'The world gives it back more often')}${row('Familiarity', known, 'known', 'You see further into its bounces')}</div>`;
};
/** what you have noticed about a dream it hasn't told you, and what it is waiting for */
const dreamNote = (d, with_) => {
  const s = d.story,
    heard = (s.secret?.hints || []).slice(0, s.said || 0),
    todo = untold(d);
  if (!knows(d) || !heard.length) return '';
  return `<p>${esc(heard.join(' '))}</p>${with_ && todo.length ? `<p>There is something it hasn't told you. Before it does: ${todo.join(', ')}.</p>` : ''}`;
};
const OUTCOME_LABEL = {
  boss: 'Boss Won',
  won: 'Cleared',
  helped: 'Helped Clear',
  partial: 'Attempted',
};

const challengeLog = (s) => {
  const list = s.challenges || [];
  if (!list.length) return '';
  return `<h3>Challenges &amp; battles</h3><ul class="plain adv-pass-ch">${[...list]
    .reverse()
    .map((q) => {
      const tag = OUTCOME_LABEL[q.outcome] || 'Played';
      const vs = q.who ? ` vs. ${esc(q.who)}` : '';
      const det = q.detail ? ` — ${esc(q.detail)}` : '';
      return `<li><span class="adv-pass-tag o-${esc(q.outcome || 'partial')}">${esc(tag)}</span> <b>${esc(q.title)}</b>${vs}${det}. ${placeName(q.place)}, ${day(q.at)}.</li>`;
    })
    .join('')}</ul>`;
};
/** a button that asks once more, on itself, before it does something you can't take back */
const sure = (b, ask, f) =>
  b &&
  (b.onclick = () => {
    if (b.dataset.sure) return f();
    b.dataset.sure = 1;
    b.textContent = ask;
  });
export const Passport = {
  /** the list of balls inside the scrotum sheet */
  ballList() {
    const S = this.save,
      busy = this.sneak || this.match || this.run || !this.rules.story,
      pocket = inBag(S).reverse(),
      left = S.balls.filter((b) => b.state === 'left').reverse(),
      gone = S.balls.filter((b) => b.state !== 'pocket' && b.state !== 'left').reverse(),
      relics = gone.filter(isRelic),
      lost = gone.filter((b) => !isRelic(b) && knows(b)),
      brief = gone.length - relics.length - lost.length + (S.strangers || 0),
      pic = (b) => {
        if (!b.thumb && this.thumb) b.thumb = this.thumb(b);
        return b.thumb ? `<img src="${b.thumb}" alt="">` : '';
      },
      star = (b) => (b.id === S.fav ? '<span class="fav" title="Your favorite">★</span> ' : ''),
      page = (b) => `<button data-p="${b.id}">Passport</button>`;
    pocket.sort((a, b) => (b.id === S.fav) - (a.id === S.fav));
    const catchLocked = this.advModeActive?.()?.kind === 'catch' && this.advModeActive().phase !== 'handoff';
    const li = (b) =>
      `<li>${pic(b)}<div><b>${star(b)}${esc(b.name)}</b><p>${relation(b)}. ${looks(b)}</p><div class="row">${this.you.data === b ? (this.searching() ? `<span>Lying around somewhere</span><button data-stop>Stop looking</button>` : catchLocked ? `<span>In Catch Gauntlet</span>` : '<span>In your hand</span>') : this.sneak || this.match?.stranger || catchLocked ? '' : `<button data-b="${b.id}">Play with ${esc(b.name)}</button>`}${page(b)}${b.dream === 'chapel' && !busy ? (level(b.bond) >= 2 ? `<button class="hot" data-r="${b.id}">Take ${esc(b.name)} to Rome</button>` : '<span>Rome can wait until you are travel buddies</span>') : ''}</div></div></li>`;
    const wait = (b) =>
      `<li class="left">${pic(b)}<div><b>${esc(b.name)}</b><p>${whereabouts(b)}.</p><div class="row">${page(b)}${busy ? '' : `<button data-x="${b.id}">Abandon</button>`}</div></div></li>`;
    const old = (b) =>
      `<li class="${isRelic(b) ? 'relic' : 'lost'}">${b.story?.pic ? `<img class="photo" src="${b.story.pic}" alt="You and ${esc(b.name)}">` : pic(b)}<div><b>${esc(b.name)}</b><p>${whereabouts(b)}.</p><div class="row">${page(b)}</div></div></li>`;
    return `<h3>Your balls</h3>${pocket.length + left.length ? `<ul class="balls">${pocket.map(li).join('')}${left.map(wait).join('')}</ul>` : `<p>Empty. ${this.cf.where || ''}</p>`}${relics.length ? `<h3>Relics</h3><p>They went where they wanted to go. You can visit them in the courtyard of the Sistine Chapel.</p><ul class="balls">${relics.map(old).join('')}</ul>` : ''}${lost.length || brief ? `<h3>Lost balls</h3>${lost.length ? `<ul class="balls">${lost.map(old).join('')}</ul>` : ''}${brief ? `<p>${lost.length ? 'And ' : ''}${n1(brief, 'ball')} you hardly knew.</p>` : ''}` : ''}`;
  },
  bindBalls(e) {
    sure(e.querySelector('[data-stop]'), 'Leave it where it is?', () => {
      this.stopLooking();
      this.journal();
    });
    const of = (id) => this.save.balls.find((q) => q.id === id);
    e.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => this.passport(of(b.dataset.p))));
    e.querySelectorAll('[data-x]').forEach((b) =>
      sure(b, 'Abandon for good?', () => {
        this.abandon(of(b.dataset.x));
        Snd.sfx.tick();
        this.journal();
      }),
    );
  },
  passport(d) {
    if (!d) return;
    if (!d.thumb && this.thumb) d.thumb = this.thumb(d);
    const s = storyOf(d),
      S = this.save,
      with_ = d.state === 'pocket',
      rolling = this.you.data === d && this.searching(),
      busy = this.sneak || this.match || this.run || !this.rules.story,
      D = dreamOf(d),
      been = Object.entries(s.places).sort((a, b) => a[1].first - b[1].first),
      mins = Math.round(s.secs / 60),
      lvlUp = with_ && !d.house && this.rules.story ? pendingLevel(d) : 0,
      perks = (d.perks || []).map((id) => PERK_BY[id]).filter(Boolean),
      hit = [...new Set(d.scuffs.map((q) => q.s))].filter((q) => q !== 'something').slice(-6);
    const e = this.openSheet(
      `<div class="pass"><h2>${d.id === S.fav ? '<span class="fav">★</span> ' : ''}${esc(d.name)}</h2><p>${relation(d)}${with_ ? '' : `. ${whereabouts(d)}`}.</p><div class="faces">${d.thumb ? `<img src="${d.thumb}" width="132" height="132" alt="${esc(d.name)}">` : ''}${s.pic ? `<figure><img src="${s.pic}" alt="You and ${esc(d.name)}"><figcaption>You two in ${placeName(s.picAt)}</figcaption></figure>` : ''}</div><p>${looks(d)}${d.got ? ` You met on ${day(d.got)}.` : ''}</p>${d.parent ? `<p>The child of ${esc(d.parent.name)}.</p>` : ''}${s.like !== undefined ? `<p>When you first saw it: "${feeling(s.like)}".</p>` : ''}${knows(d) ? `<p>${natureOf(d).t}.</p>` : ''}${meters(d)}${perks.length ? `<h3>Ball setup</h3><ul class="plain">${perks.map((p, i) => `<li><b>Lv.${i + 1} ${esc(p.name)}</b> — ${esc(p.say)}</li>`).join('')}</ul>` : ''}${D ? `<p>Dreams ${esc(D.t)}.${D.why ? ` "${esc(D.why)}"` : ''}${d.dreamed ? ' You two did that.' : ''}${d.dreamed && with_ ? (canAscend(d) ? ' It could go up to Rome now and stay there. You would not carry it any more, and you would always know where it is.' : ' One day, when you are best friends, it can ascend.') : ''}</p>` : dreamNote(d, with_)}<h3>Bounced in</h3>${been.length ? `<ul class="stamps">${been.map(([id, p], i) => `<li style="--tilt:${[-3, 2, -1, 3][i % 4]}deg"><b>${placeName(id)}</b><span>${esc((PLACES[id]?.from || '').split(', ').pop())}</span><small>${day(p.first)}</small><small>${n1(p.bounces, 'bounce')}</small></li>`).join('')}</ul>` : '<p>Nowhere yet. Throw it at something.</p>'}${challengeLog(s)}<h3>Riskiest shots together</h3>${s.shots.length ? `<ol class="shots">${s.shots.map((q) => `<li><span class="risk r${dangerStep(q.danger)}">${dangerWord(q.danger)}</span><p>${esc(cap(q.t))}. ${placeName(q.place)}, ${day(q.at)}.</p></li>`).join('')}</ol>` : '<p>Nothing dangerous yet.</p>'}${d.bestT ? `<h3>Most stylish</h3><p>${esc(cap(d.bestT))}. ${riskWord(d.best)}.</p>` : ''}${
        s.close.length
          ? `<h3>Close calls</h3><ul class="plain">${[...s.close]
              .reverse()
              .map((q) => `<li>${esc(q.t)}. ${placeName(q.place)}, ${day(q.at)}.</li>`)
              .join('')}</ul>`
          : ''
      }${
        s.quiet
          ? `<h3>Quiet things</h3><ul class="plain">${Object.values(s.quiet)
              .map((q) => `<li>${esc(q.t)} ${placeName(q.place)}, ${day(q.at)}.</li>`)
              .join('')}</ul>`
          : ''
      }${d.bye ? `<h3>The last day</h3><p>${esc(d.bye)}</p>` : ''}<h3>Together</h3><p>${n1(d.landed, 'shot')} landed, ${n1(d.dropped, 'called shot')} missed${s.brave ? `, ${n1(s.brave, 'brave miss', 'brave misses')}` : ''}. ${n1(s.bounces, 'bounce')}${mins ? ` in ${n1(mins, 'minute')}` : ''}${s.days > 1 ? `, on ${s.days} different days` : ''}.${s.rhythm > 9 ? ` Longest walk: ${s.rhythm} bounces in a row.` : ''}${hit.length ? ` Scuffed by ${esc(hit.join(', '))}.` : ''}</p><div class="row"><button class="hot" data-a="bag" autofocus>Back to the scrotum</button>${lvlUp && !busy ? `<button class="hot" data-lvlup>Level Up (Lv.${lvlUp})</button>` : ''}${canAscend(d) && !busy && !rolling ? '<button data-up>Let it ascend</button>' : ''}${with_ && !busy ? `<button data-fav>${d.id === S.fav ? 'Not my favorite any more' : 'Make it my favorite'}</button>${knows(d) ? '<button data-a="photo">Take a new photo</button>' : ''}${rolling ? '' : '<button data-leave>Leave it here</button>'}` : ''}</div></div>`,
      {
        bag: () => this.journal(),
        photo: () => {
          s.pic = null;
        },
      },
    );
    const lv = e.querySelector('[data-lvlup]');
    if (lv) lv.onclick = () => this.openLevelUp?.(d);
    sure(e.querySelector('[data-up]'), 'Let it go for good?', () => {
      this.closeSheet();
      this.ascend(d);
    });
    const f = e.querySelector('[data-fav]');
    if (f)
      f.onclick = () => {
        S.fav = d.id === S.fav ? null : d.id;
        this.persist();
        Snd.sfx.tick();
        this.passport(d);
      };
    sure(e.querySelector('[data-leave]'), 'Really leave it here?', () => {
      this.leaveBall(d);
      if (this.waitFor === this.save) this.waitSet(d);
      if (S.fav === d.id) S.fav = null;
      this.persist();
      this.journal();
    });
  },
  /** go somewhere, after saying who can't come. f does the going */
  /** f(pack): how you go. pack() leaves behind who isn't coming, and f calls it when you really go: until then you may still stay */
  setOff(to, f = (pack) => this.depart(to, pack)) {
    if (this.rules.fares && !isOpen(this.save, to)) return this.journal('places');
    if (this.searching())
      return void (this.openSheet(
        `<div><h2>${esc(this.you.data.name)} is still out there</h2><p>You haven't found it yet. If you go now it stays where it lies, somewhere in ${placeName(this.save.at)}. Most likely it will be there when you come back.</p><div class="row"><button class="hot" data-a="close" autofocus>Keep looking</button><button data-go>Leave it</button></div></div>`,
      ).querySelector('[data-go]').onclick = () => {
        this.stopLooking();
        this.ui.sheet('');
        this.setOff(to, f);
      });
    const who = this.strangers(to),
      go = () => {
        this.ui.sheet('');
        return f(() => {
          who.forEach((d) => this.leaveBall(d));
          this.persist();
        });
      };
    if (this.rules.shy && to === 'chapel' && this.you.data && !knows(this.you.data))
      return this.openSheet(
        `<div><h2>${esc(this.you.data.name)} hardly knows you</h2><p>Nobody goes to Rome with a stranger. Bounce it around first, or do one really risky thing together.</p><div class="row"><button class="hot" data-a="close" autofocus>Back to the street</button></div></div>`,
      );
    if (!who.length) return go();
    const names = who.map((d) => esc(d.name)),
      list = names.length < 2 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`,
      one = who.length === 1,
      none = who.length === inBag(this.save).length;
    if (none && !PLACES[to].disp)
      return this.openSheet(
        `<div><h2>You need a friend first</h2><p>${list} hardly ${one ? 'knows' : 'know'} you, and there is no ball machine in ${PLACES[to].title}. Get to know a ball here, then bring it along.</p><div class="row"><button class="hot" data-a="close" autofocus>Back to the street</button></div></div>`,
      );
    for (const d of who) if (!d.thumb && this.thumb) d.thumb = this.thumb(d);
    this.openSheet(
      `<div><h2>${list} ${one ? "isn't" : "aren't"} coming</h2><div class="row">${who.map((d) => (d.thumb ? `<img src="${d.thumb}" width="110" height="110" alt="">` : '')).join('')}</div><p>You don't know each other well enough yet for ${one ? 'it' : 'them'} to come along, and that's all right. Bounce ${one ? 'it' : 'them'} around for a while, or dare one really risky thing together.</p><p>If you go now, ${one ? 'it waits' : 'they wait'} in ${placeName(this.save.at)}, and most likely ${one ? "it's" : "they're"} there when you come back. Coming back is a good start.${none ? ' There is a machine where you are going.' : ''}</p><div class="row"><button class="hot" data-a="stay" autofocus>Stay a bit longer</button><button data-go>Go without ${one ? 'it' : 'them'}</button></div></div>`,
      { stay: null },
    ).querySelector('[data-go]').onclick = go;
  },
};
