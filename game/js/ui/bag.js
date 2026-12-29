// The bag: balls, places, dares, settings and controls, one page each. hud.js opens it and connects the buttons.
// Same words and the same data-* hooks as before (data-b play with a ball, data-t travel, data-r Rome, data-look art style).
import { soundIs } from '../audio.js';
import { mixer } from './mixer.js';
import { D } from '../detail.js';
import { esc, level, LEVELS } from '../ui.js';
import { brief } from './el.js';
import { PLACES, TOWNS, inSeason, nameOf, seasonName, seasonOf, versionsOf } from '../places.js';
import { fareOf, isOpen } from '../fares.js';
import { canConnect, remembers, status } from '../pads.js';
import { ACTIONS, keyName, padName, setKey, setButton, reset, changed, ask, choosing } from '../remap.js';
import { capsule, coin } from './shapes.js';
import { draw } from './glyphs.js';
import { POSTER } from './posters.js';
import { hints, MODES } from './hints.js';
import { dreamOf } from '../secrets.js';
import { relation, sides, untold } from '../bond.js';
import { isRelic, knows } from '../story.js';
import { whereabouts } from '../passport.js';
import { sticker } from './stickers.js';
import { infoOf, badge, bars, pod, bond, ABILITY } from './balls.js';
import { townTabHtml, trajectoryHtml } from '../adventure/ui.js';
import { ROSTER, townProgress } from '../adventure/roster.js';
import { PERK_BY, pendingLevel } from '../balls/perks.js';
const some = (n, w, many = w + 's') => `${n} ${n === 1 ? w : many}`;
/** a place's art style: [file ending, name] */
export const lookOf = (save, id) => PLACES[id].looks.find((q) => q[0] === save.looks?.[id]) || PLACES[id].looks[0];
/** not with you, but not lost either: these say themselves where they are */
const ELSEWHERE = new Set(['left', 'relic', 'chapel', 'claimed', 'abandoned']);
let side = 'does'; // the page you were reading stays open when you look at another ball
export const turnSide = (k) => (side = k);
/** one ball: its name, how rare, what it does, and its numbers */
export function about(g, b) {
  if (!b.thumb && g?.thumb) b.thumb = g.thumb(b);
  const i = infoOf(b),
    l = level(b.bond),
    here = b.state === 'pocket',
    busy = g.sneak || g.match || g.run || !g.rules.story,
    D = dreamOf(b),
    lying = g.you.data === b && g.searching(),
    side = sides(b),
    lvlUp = here && !b.house && g.rules.story ? pendingLevel(b) : 0,
    perksList = (b.perks || []).map((id) => PERK_BY[id]?.name).filter(Boolean),
    half = (t, v, c) =>
      `<div><b>${t}</b><span class="bar"><i class="${c}" style="width:${Math.min(100, (v / 70) * 100)}%"></i></span></div>`;
  return `<div class="big">${pod(b, i.rarity)}<div>${badge(i.rarity)}</div></div><h2>${b.id === g.save.fav ? '★ ' : ''}${esc(b.name)}</h2>${b.house ? `<p>${b.copy ? 'A copy. Yours is safe at home' : "The family's"}</p>` : `${bond(l, relation(b))}<div class="sides">${half('Risk', side.risk, '')}${half('Familiarity', side.known, 'known')}</div>`}${
    here
      ? lying
        ? '<p>Lying around somewhere</p>'
        : ''
      : `<p>${ELSEWHERE.has(b.state) ? '' : 'Lost. '}${whereabouts(b)}.</p>`
  }<div class="row">${lvlUp ? `<button class="hot" data-lvlup="${b.id}">Level Up (Lv.${lvlUp})</button>` : ''}${here && g.you.data !== b && !g.sneak ? `<button class="${lvlUp ? '' : 'hot'}" data-b="${b.id}">Play</button>` : ''}${b.house ? '' : `<button data-p="${b.id}">Passport</button>`}${lying ? '<button data-stop>Stop looking</button>' : ''}${here && D?.cost === 'chapel' && !b.dreamed && l >= 2 && !busy ? `<button data-r="${b.id}">To Rome</button>` : ''}${b.state === 'left' && !busy ? `<button data-x="${b.id}">Abandon</button>` : ''}</div>${here ? bars(i.stats) : ''}${perksList.length ? `<div class="power"><b>Setup</b><br>${perksList.map(esc).join(' · ')}</div>` : ''}${here && ABILITY[i.ability] ? `<div class="power"><b>${ABILITY[i.ability][0]}</b><br>${ABILITY[i.ability][1]}</div>` : here && ABILITY[i.later] ? `<div class="power later"><b>${ABILITY[i.later][0]}</b><br>${D ? `Dream first: ${esc(D.t)}` : knows(b) && untold(b).length ? 'It has a dream it has not told you' : 'Needs a dream first'}</div>` : ''}${
    b.landed ? `<p class="tally"><b>${b.landed}</b> landed${b.bestT ? `<br>Best: ${esc(brief(b.bestT))}` : ''}</p>` : ''
  }`;
}
export const SIZES = [
  [1, 'Normal'],
  [1.18, 'Large'],
  [1.36, 'Largest'],
];
/** screens other people add. where: 'title' or 'bag'. { where, label, go, when? } */
export const DOORS = [];
export const door = (d) => (DOORS.push(d), d);
export const doors = (where) =>
  DOORS.map((d, i) =>
    d.where === where && (!d.when || d.when()) ? `<button data-door="${i}">${esc(d.label)}</button>` : '',
  ).join('');

/** what you can set. hud.js: bindSettings(e) makes the buttons work */
export const settingsHtml = (g) => {
  const S = g.save;
  return `${g.match?.pl.set ? `<h3>${esc(g.match.pl.name)}</h3>` : ''}${g.setRows()}<ul class="sets"><li><div><b>Sound</b></div><button data-mute aria-label="Sound">${soundIs()}</button></li>${mixer()}<li><div><b>Text size</b></div><button data-size aria-label="Text size">${(SIZES.find((q) => q[0] === S.text) || SIZES[0])[1]}</button></li><li><div><b>Key hints</b></div><button data-hints aria-label="Key hints">${MODES.find((q) => q[0] === hints.mode())[1]}</button></li><li><div><b>Picture</b></div><button data-picture aria-label="Picture: ${D.light ? 'light' : 'full'}. Changing it loads the game again">${D.light ? 'Light' : 'Full'}</button></li></ul>`;
};
/** every action with its key and its button. A click on one waits for another. bindControls() makes it work */
export const controlsHtml = () =>
  `<div class="remap"><p>Click a key or a button, then press the one you want.</p><table class="controls"><thead><tr><th></th><th>Keyboard</th><th>Controller</th></tr></thead><tbody><tr><td>Look</td><td>Mouse or arrows</td><td>Right stick</td></tr>${ACTIONS.map(
    ([t, k, p], i) =>
      `<tr><td>${t}</td><td>${k ? `<button data-key="${i}" aria-label="${t}, key">${draw(`<kbd>${esc(keyName(k))}</kbd>`, 'keys')}</button>` : ''}</td><td>${p ? `<button data-btn="${i}" aria-label="${t}, controller">${padName(p) ? draw(`<kbd>${padName(p)}</kbd>`, 'pad') : 'None'}</button>` : /^Run/.test(t) ? 'Left stick' : /^Bounce/.test(t) ? draw(`<kbd>${padName('KeyF')}</kbd>`, 'pad') : ''}</td></tr>`,
  ).join(
    '',
  )}</tbody></table>${changed() ? '<button class="txt" data-usual>Put everything back</button>' : ''}</div><h3>Switch 2</h3>${
    canConnect()
      ? `<div class="row"><button data-pad>Connect controller</button></div><p class="padsay" role="status">${status()}</p>${remembers() ? '' : '<p>To remember it, enable <b>chrome://flags/#enable-web-bluetooth-new-permissions-backend</b></p>'}`
      : '<p>Needs Chrome or Edge</p>'
  }`;
export function bindControls(e) {
  const root = e.querySelector('.remap');
  if (!root) return;
  let stop = null; // what is being waited for
  const again = (sel) => {
      stop?.();
      const at = root.closest('section')?.scrollTop;
      const box = document.createElement('div');
      box.innerHTML = controlsHtml();
      root.replaceChildren(...box.firstChild.childNodes);
      wire();
      const s = root.closest('section');
      if (s && at) s.scrollTop = at;
      root.querySelector(sel)?.focus({ preventScroll: true });
    },
    wait = (b, text) => {
      stop?.();
      b.textContent = text;
      b.classList.add('hot');
      const key = (ev) => {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        const sel = b.dataset.key ? `[data-key="${b.dataset.key}"]` : `[data-btn="${b.dataset.btn}"]`;
        if (ev.code !== 'Escape' && b.dataset.key && !setKey(ACTIONS[+b.dataset.key][1], ev.code))
          return void (b.textContent = 'Not that one');
        if (ev.code === 'Escape' || b.dataset.key) again(sel);
      };
      // before everybody else, or the key would also do what it did until now
      addEventListener('keydown', key, true);
      choosing.on = true;
      if (b.dataset.btn)
        ask((n) => {
          setButton(ACTIONS[+b.dataset.btn][2], n);
          again(`[data-btn="${b.dataset.btn}"]`);
        });
      const gone = setInterval(() => !b.isConnected && stop?.(), 300);
      stop = () => {
        stop = null;
        clearInterval(gone);
        ask(null);
        removeEventListener('keydown', key, true);
        choosing.on = false;
      };
    },
    wire = () => {
      root.querySelectorAll('[data-key]').forEach((b) => (b.onclick = () => wait(b, 'Press a key')));
      root.querySelectorAll('[data-btn]').forEach((b) => (b.onclick = () => wait(b, 'Press a button')));
      const u = root.querySelector('[data-usual]');
      if (u) u.onclick = () => (reset(), again('[data-key]'));
    };
  wire();
}

/** a town you can't go to yet, and somebody in the bag who dreams of it */
const wanted = (S, id) => {
  const b = S.balls.find((q) => q.state === 'pocket' && q.dream && !q.dreamed && dreamOf(q)?.place === id);
  return b ? `<p>${esc(b.name)} dreams of it</p>` : '';
};
/** which season of a town its card shows, chosen on this visit. Otherwise the one you are in, or were in last */
let shown = null;
export const showSeason = (g, id) => (shown = g._shownSeason = { id, from: g.place.name });
const seasonHere = (g, id) => {
  const l = versionsOf(id),
    now = seasonOf(g.place.name);
  if (!l.length || (g.rules.fares && !isOpen(g.save, id))) return id; // first the place itself
  if (shown?.from === g.place.name && l.includes(shown.id)) return shown.id;
  return l.includes(now) ? now : inSeason(id, g.save.season);
};
/** one card on the page of places. A town with several seasons is one card, with a small button for each */
function trip(g, town, free) {
  const S = g.save,
    id = seasonHere(g, town),
    all = versionsOf(town),
    P = PLACES[id],
    name = nameOf(id),
    shut = g.rules.fares && !isOpen(S, id),
    pay = fareOf(id);
  let go = '';
  if (id === g.place.name) go = '<span class="here slab">Here</span>';
  else if (!free) go = '';
  else if (id === 'chapel' && !g.you.data && !S.balls.some(isRelic)) go = '<span class="no">Needs a ball</span>';
  else if (shut && S.coins >= pay)
    go = `<button data-open="${id}" aria-label="Open ${name} for ${pay} coins">Open for <span class="money">${coin()}${pay}</span></button>`;
  else if (shut) go = `<span class="no"><span class="money">${coin()}${pay}</span> to open. You have ${S.coins}</span>`;
  else
    go = `<button class="hot" data-t="${id}" aria-label="Go to ${name}">Go${id === 'chapel' && g.you.data ? ` with ${esc(g.you.data.name)}` : ''}</button>`;
  return `<li${shut ? ' class="shut"' : ''}><span class="poster">${POSTER[id] || ''}</span><b class="slab">${PLACES[town].title}</b>${shut && id === town ? wanted(S, id) : ''}${all.length && !(g.rules.fares && !isOpen(S, town)) ? seasons(town, id) : ''}<div class="row">${go}${P.looks && free && !shut ? `<button data-look="${id}">Look: ${lookOf(S, id)[1]}</button>` : ''}</div></li>`;
}
/** the small buttons for the seasons of a town. now: the one that is chosen */
export const seasons = (town, now) =>
  `<div class="seasons" role="group" aria-label="${esc(PLACES[town].title)}">${versionsOf(town)
    .map((v) => `<button data-season="${v}" aria-pressed="${v === now}">${esc(seasonName(v))}</button>`)
    .join('')}</div>`;
export function bagHtml(g) {
  const S = g.save,
    rank = (b) => (b.state === 'pocket' ? (b.id === S.fav ? 0 : 1) : b.state === 'left' ? 2 : isRelic(b) ? 3 : 4),
    balls = S.balls
      .filter((b) => rank(b) < 4 || knows(b))
      .reverse()
      .sort((a, b) => rank(a) - rank(b)),
    have = balls.filter((b) => rank(b) < 4),
    lost = balls.filter((b) => rank(b) === 4),
    free = !g.match && !g.run && !g.advModeActive?.(),
    done = g.cf.dares.filter(([id]) => S.dares[id]).length,
    hasTown = !g.sneak && !S.free && !!ROSTER[g.placeId],
    tp = hasTown ? townProgress(S, g.placeId) : null;
  const machine = g.cf.where ? ` Machine: ${g.cf.where[0].toLowerCase()}${g.cf.where.slice(1)}` : '';
  const shelf = (b) => {
    if (!b.thumb && g?.thumb) b.thumb = g.thumb(b);
    const i = infoOf(b),
      up = b.state === 'pocket' && !b.house && g.rules.story && pendingLevel(b) > 0;
    return `<li><button class="ballb ${b.state === 'pocket' ? '' : isRelic(b) ? 'relic' : b.state === 'left' ? 'left' : 'gone'}" data-look-at="${b.id}" aria-pressed="false">${pod(b, i.rarity)}<span class="nm">${esc(b.name)}</span>${up ? '<span class="now slab">Level up!</span>' : g.you.data === b ? '<span class="now slab">In hand</span>' : b.state === 'left' ? '<span class="now slab waits">Waiting</span>' : isRelic(b) ? '<span class="now slab">Relic</span>' : ''}</button></li>`;
  };
  const tab = (id, t, n) => `<button role="tab" data-tab="${id}">${t}${n ? `<small>${n}</small>` : ''}</button>`;
  return `<div class="bag"><div class="side"><h2 class="top">Scrotum</h2><div class="tabs" role="tablist">${tab('balls', 'Balls', have.length)}${hasTown ? tab('town', 'Town', `${tp.totalDone}/${tp.totalAll}`) : ''}${g.sneak ? '' : tab('places', g.rules.fares ? 'Map' : 'Places')}${tab('dares', 'Dares', `${done}/${g.cf.dares.length}`)}${tab('settings', 'Settings')}${tab('controls', 'Controls')}</div><div class="out"><p class="purse">${S.free ? '<span>Freeplay</span>' : `<span class="money">${coin()}${S.coins}</span>`}<span>${S.stats.landed} landed</span><span>${S.stats.wins} won</span></p>${g.match || g.run || g.sneak || g.advModeActive?.() ? '' : '<button data-a="tapes">Tapes</button>'}${free && !g.sneak ? doors('bag') : ''}${g.match ? '<button data-a="quit">Leave match</button>' : ''}${!g.match && g.advModeActive?.() ? '<button data-a="quitAdv">Leave challenge</button>' : ''}${g.sneak ? '<button data-a="home">Leave</button>' : ''}${free && !g.sneak ? '<button data-a="menu">Main menu</button>' : ''}<button class="hot" data-a="close" autofocus>Back</button></div><div class="legend"><span><kbd>Q</kbd><kbd>E</kbd>Pages</span><span><kbd>J</kbd>Close</span></div></div>
<div class="page"><section data-panel="balls">${
    balls.length
      ? `<div class="tray"><div>${have.length ? `<ul>${have.map(shelf).join('')}${`<li class="room" aria-hidden="true">${capsule('lilac', { open: true })}</li>`.repeat(Math.max(have.length % 2, (lost.length ? 4 : 8) - have.length))}</ul>` : `<p>No ball with you.${machine}</p>`}${lost.length ? `<h3>Lost balls</h3><ul>${lost.map(shelf).join('')}</ul>` : ''}</div><div class="about" aria-live="polite"></div></div>`
      : `<p>No balls yet.${machine}</p>`
  }</section>${hasTown ? `<section data-panel="town">${townTabHtml(g)}</section>` : ''}${
    g.sneak
      ? ''
      : `<section data-panel="places">${
          g.rules.fares
            ? trajectoryHtml(g)
            : `<ul class="trips">${[...TOWNS, 'chapel']
                .filter((id) => id !== 'chapel' || g.rules.story)
                .filter((id) => !PLACES[id].wip || id === g.place.name || location.search.includes('wip'))
                .map((id) => trip(g, id, free))
                .join('')}</ul>`
        }</section>`
  }<section data-panel="dares"><ul class="dares">${g.cf.dares
    .map(([id, t, d, pay]) =>
      `<li class="${S.dares[id] ? 'y' : ''}">${sticker(d, S.dares[id])}<span>${t}</span>${S.dares[id] ? '<b class="got slab">Done</b>' : `<span class="money" role="img" aria-label="${some(pay, 'coin')}">${coin()}${pay}</span>`}</li>`.replace(
        g.rules.coins ? '' : /<span class="money".*<\/span>/,
        '',
      ),
    )
    .join(
      '',
    )}</ul></section><section data-panel="settings">${settingsHtml(g)}</section><section data-panel="controls">${controlsHtml()}</section></div></div>`;
}
/** text size, from the save. Called once at the start and when it changes */
export const textSize = (S) => {
  document.documentElement.style.setProperty('--z', S.text || 1);
  document.documentElement.classList.toggle('bigtext', S.text > 1);
};
