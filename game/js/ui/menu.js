// The opening menu, over the living town: Play, Freeplay, Hotseat RISKY, Online, Controller, Saves, Settings. Picks up a save's best loved ball and shows it everywhere.
//   openMenu(M)       M: { game(), saves, go(), free(pick), local(), online(), swap(slot), erase(slot) }     draws the first page. main.js gives it these
//   swap(slot)        play that save from now on: main.js builds the street again and comes back here
import { soundIs } from '../audio.js';
import { logo } from './logo.js';
import { el, esc } from './el.js';
import { thumbs, full, can, go, STEPS } from '../fullscreen.js';
import { pod, infoOf } from './balls.js';
import { capsule } from './shapes.js';
import { settingsHtml, controlsHtml, seasons } from './bag.js';
import { tabs } from './nav.js';
import { openSelect } from './stage.js';
import { POSTER } from './posters.js';
import { PLACES, TOWNS, homeOf, inSeason, nameOf, sameAs, versionsOf } from '../places.js';
import { personOf } from '../cast/index.js';
import { familyBall, family } from '../balls/family.js';
import { SLOTS, best, started } from '../saves.js';
import { canConnect, remembers, status } from '../pads.js';
/** the ball itself, in its half of the capsule. A shut capsule: nobody has turned the handle yet */
const ballOf = (b, g) => {
  if (!b) return `<span class="pod shut">${capsule('hot')}</span>`;
  if (!b.thumb && g?.thumb) b.thumb = g.thumb(b);
  return pod(b, infoOf(b).rarity);
};
/** the people in the street step out of the picture, or are back as they were */
let away = null;
const alone = (g, on) => {
  if (away?.g === g && !on) away.was.forEach(([o, v]) => (o.visible = v));
  if (!on) away = null;
  else if (away?.g !== g) {
    away = { g, was: g.kids.flatMap((k) => [k.a.root, k.ball]).map((o) => [o, o.visible]) };
    for (const [o] of away.was) o.visible = false;
  }
};
/** a page of the menu. Escape and B go back */
const page = (M, cls, html, back) => {
  const e = M.game().ui.sheet(html);
  alone(M.game(), cls === 'three');
  e.className = `title ${cls}`;
  e.onkeydown = (k) => {
    if (!back || k.code !== 'Escape' || k.repeat) return;
    k.stopPropagation();
    back();
  };
  for (const b of e.querySelectorAll('[data-a="close"]')) b.onclick = back;
  return e;
};
export function openMenu(M, at = 'go') {
  const g = M.game(),
    b = best(M.saves.save),
    e = page(
      M,
      'front',
      `<div>${logo()}<div class="menu"><button class="hot big" id="go">Play${b ? `<span class="yours">${ballOf(b, g)}<span class="nm slab">${esc(b.name)}</span></span>` : ''}</button><button data-free>Freeplay</button><button data-local>Hotseat RISKY</button><button data-net>Online</button>${thumbs() ? (full() ? '' : '<button data-full>Full screen</button>') : '<button data-pads>Controller</button>'}<button data-saves>Saves</button><button data-sets>Settings</button></div><button class="sound" data-mute="Sound">${soundIs('Sound')}</button></div>`,
    );
  e.querySelector('#go').onclick = M.go;
  e.querySelector('[data-free]').onclick = () => freePage(M);
  e.querySelector('[data-local]').onclick = M.local;
  e.querySelector('[data-net]').onclick = M.online;
  const wide = e.querySelector('[data-full]'),
    pads = e.querySelector('[data-pads]');
  if (pads) pads.onclick = () => padsPage(M);
  if (wide) wide.onclick = () => (can() ? go().then(() => openMenu(M)) : fullPage(M));
  e.querySelector('[data-saves]').onclick = () => savesPage(M);
  e.querySelector('[data-sets]').onclick = () => settingsPage(M);
  (e.querySelector(at === 'go' ? '#go' : at) || e.querySelector('#go')).focus({ preventScroll: true });
}
/** Freeplay: where, who, with which ball. It remembers what you picked last, and none of it changes your own story */
function freePage(M, at = '.hot', down = null) {
  const g = M.game(),
    S = M.saves.save,
    F = (S.freeplay ||= {}),
    towns = TOWNS.filter((id) => !PLACES[id].wip);
  if (!towns.includes(F.at)) F.at = towns.includes(S.at) ? S.at : towns[0];
  const ball =
      S.balls.find((b) => b.id === F.ball && b.state === 'pocket') || familyBall(F.ball) || best(S) || family()[0],
    own = S.balls.includes(ball) && ball.state !== 'pocket' ? family()[0] : ball,
    who = personOf(F.who || S.who),
    back = () => openMenu(M, '[data-free]');
  if (own && !own.thumb) own.thumb = g.thumb(own);
  const e = page(
    M,
    '',
    `<div class="free"><h2 class="top">Freeplay</h2><p>Nothing gets lost, nothing counts</p><ul class="trips">${towns
      .map(
        (id) =>
          `<li><button class="town" data-town="${id}" aria-pressed="${id === F.at}"><span class="poster">${POSTER[inSeason(id, F.season)] || ''}</span><b class="slab">${esc(PLACES[id].title)}</b></button>${versionsOf(id).length ? seasons(id, inSeason(id, F.season)) : ''}</li>`,
      )
      .join(
        '',
      )}</ul><div class="foot"><div class="chips"><button data-who>Character: ${esc(who.name)}</button><button data-ball>${own?.thumb ? `<img src="${own.thumb}" alt="">` : ''}Ball: ${esc(own.name)}</button></div><div class="row"><button class="hot" data-play>Play</button></div><button class="txt" data-a="close">Back</button></div></div>`,
    back,
  );
  e.className = 'wide';
  // the list stays where it was, and opens at the town picked last
  const list = e.querySelector('.trips'),
    mine = list.querySelector('[aria-pressed=true]')?.closest('li');
  if (down === null)
    list.scrollTop = mine ? mine.offsetTop - list.offsetTop - list.clientHeight / 2 + mine.offsetHeight / 2 : 0;
  else list.scrollTop = down;
  F.ball = own.id;
  F.who = who.id;
  for (const b of e.querySelectorAll('[data-town]'))
    b.onclick = () => ((F.at = b.dataset.town), g.persist(), freePage(M, `[data-town="${F.at}"]`, list.scrollTop));
  // another season of a place, and with it the place
  for (const b of e.querySelectorAll('[data-season]'))
    b.onclick = () => {
      F.season = b.dataset.season;
      F.at = sameAs(F.season);
      g.persist();
      freePage(M, `[data-season="${F.season}"]`, list.scrollTop);
    };
  e.querySelector('[data-who]').onclick = () => {
    /* the page of characters changes who you are. In your own story you stay who you were */
    const was = S.who;
    S.who = F.who;
    openSelect(g, {
      done: (p) => {
        S.who = was;
        g.youAre();
        if (p) F.who = p.id;
        g.persist();
        freePage(M, '[data-who]');
      },
    });
  };
  e.querySelector('[data-ball]').onclick = () =>
    g.pickBall({
      title: 'Pick a ball',
      now: own,
      back: (b) => {
        if (b) F.ball = b.id;
        g.persist();
        freePage(M, '[data-ball]');
      },
    });
  e.querySelector('[data-play]').onclick = () => M.free({ ...F });
  e.querySelector(at).focus({ preventScroll: true });
}
/** three capsules in a row. sure: the slot whose Erase was pressed once */
function savesPage(M, sure = -1, on = M.saves.active) {
  const S = M.saves,
    g = M.game(),
    card = (_, i) => {
      const s = S.slots[i],
        b = best(s);
      if (S.unread[i])
        return `<li class="slot"><span class="pic">${ballOf()}</span><b class="nm slab">Can't be read</b></li>`;
      if (!started(s))
        return `<li class="slot new"><button class="pic" data-play="${i}" aria-label="Save ${i + 1}: new">${`<span class="pod away">${capsule('lilac', { open: true })}</span>`}</button><b class="nm slab">New</b></li>`;
      const have = s.balls.filter((q) => q.state === 'pocket').length;
      return `<li class="slot ${i === S.active ? 'on' : ''}"><button class="pic" data-play="${i}" aria-label="Save ${i + 1}: ${esc(b?.name || 'no ball')}">${ballOf(b, g)}</button><b class="nm slab">${esc(b?.name || 'No ball')}</b><p>${nameOf(homeOf(s))}<br>${have} ${have === 1 ? 'ball' : 'balls'}</p>${
        sure === i
          ? `<div class="sure"><button class="hot" data-gone="${i}">Erase for good</button><button data-keep="${i}">Keep</button></div>`
          : `<button class="txt" data-erase="${i}" aria-label="Erase save ${i + 1}">Erase</button>`
      }</li>`;
    },
    e = page(
      M,
      'three',
      `<div><h2 class="top">Saves</h2><ol class="trio">${SLOTS.map(card).join('')}</ol>${S.waiting ? '<p class="wait">An older save is waiting. Erase one to make room.</p>' : ''}<button data-a="close">Back</button></div>`,
      () => openMenu(M, '[data-saves]'),
    ),
    on1 = (k, f) => e.querySelectorAll(`[data-${k}]`).forEach((b) => (b.onclick = () => f(+b.dataset[k])));
  on1('play', (i) => M.swap(i));
  on1('erase', (i) => savesPage(M, i, i));
  on1('keep', (i) => savesPage(M, -1, i));
  on1('gone', (i) => M.erase(i));
  // the safe one has the focus: pressing twice in a hurry erases nothing
  (e.querySelector(sure >= 0 ? `[data-keep="${sure}"]` : `[data-play="${on}"]`) || e.querySelector('[data-a]')).focus({ preventScroll: true }); // prettier-ignore
}
/** an iPhone only drops the bars for a page on the Home Screen */
function fullPage(M) {
  const e = page(
    M,
    '',
    `<div><h2 class="top">Full screen</h2><p>An iPhone hides the bars when the game is on your Home Screen. It starts from nothing there: your balls and your character stay in this browser. A character you made is under Additional characters.</p><ol class="steps">${STEPS.map((t) => `<li>${t}</li>`).join('')}</ol><button class="txt" data-a="close">Back</button></div>`,
    () => openMenu(M, '[data-full]'),
  );
  e.className = '';
}
/** how to play with a controller. The button with data-pad is connected in main.js, wherever it is */
function padsPage(M) {
  const e = page(
      M,
      '',
      `<div><h2 class="top">Controller</h2><div class="row"><button data-remap>Change the buttons</button></div><h3>Switch 2 Joy-Cons and Pro Controller</h3>${
        canConnect()
          ? `<p>Hold the small sync button until the lights run, press Connect, and pick it from the list.</p><div class="row"><button class="hot" data-pad>Connect</button></div><p class="padsay" role="status">${status()}</p>${remembers() ? '' : '<p>To remember it after a reload, enable <b>chrome://flags/#enable-web-bluetooth-new-permissions-backend</b></p>'}`
          : '<p>These need Chrome or Edge.</p>'
      }<h3>Any other controller</h3><p>Plug it in, or pair it in your computer\'s Bluetooth settings. Then press any button on it.</p><p class="padseen" role="status"></p><button class="txt" data-a="close">Back</button></div>`,
      () => openMenu(M, '[data-pads]'),
    ),
    seen = e.querySelector('.padseen'),
    look = () => {
      if (!seen.isConnected) return clearInterval(clock);
      const l = [...(navigator.getGamepads?.() || [])].filter((p) => p?.connected),
        t = l.length ? `Ready: ${l.map((p) => p.id.replace(/\s*\(.*$/, '')).join(', ')}` : 'None found yet';
      if (seen.textContent !== t) seen.textContent = t;
    },
    clock = setInterval(look, 400);
  e.className = ''; // on paper, like the settings
  look();
  e.querySelector('[data-remap]').onclick = () => settingsPage(M, 'controls');
  (e.querySelector('[data-pad]') || e.querySelector('[data-a="close"]')).focus({ preventScroll: true });
}
function settingsPage(M, first) {
  const g = M.game(),
    tab = (id, t) => `<button role="tab" data-tab="${id}">${t}</button>`,
    e = page(
      M,
      '',
      `<div class="bag"><div class="side"><h2 class="top">Settings</h2><div class="tabs" role="tablist">${tab('settings', 'Game')}${tab('controls', 'Controls')}</div><div class="out"><button class="hot" data-a="close" autofocus>Back</button></div></div><div class="page"><section data-panel="settings">${settingsHtml(g)}</section><section data-panel="controls">${controlsHtml()}</section></div></div>`,
      () => openMenu(M, '[data-sets]'),
    );
  e.className = 'wide';
  tabs(e, 'settings', first);
  g.bindSettings(e);
}
export { savesPage };
