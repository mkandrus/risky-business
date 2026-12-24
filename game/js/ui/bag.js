// The bag: balls, places, dares, settings and controls, one page each. hud.js opens it and connects the buttons.
// Same words and the same data-* hooks as before (data-b play with a ball, data-t travel, data-r Rome, data-look art style).
import { esc, level, LEVELS } from '../ui.js';
import { brief } from './el.js';
import { PLACES, TOWNS } from '../places.js';
import { canConnect, remembers, status, inked } from '../pads.js';
import { capsule, coin } from './shapes.js';
import { draw } from './glyphs.js';
import { POSTER } from './posters.js';
import { hints, MODES } from './hints.js';
import { keyed } from '../controls.js';
import { dreamOf } from '../secrets.js';
import { relation, sides, untold } from '../bond.js';
import { isRelic, knows } from '../story.js';
import { whereabouts } from '../passport.js';
import { sticker } from './stickers.js';
import { infoOf, badge, bars, pod, bond, ABILITY } from './balls.js';
const some = (n, w, many = w + 's') => `${n} ${n === 1 ? w : many}`;
/** a place's art style: [file ending, name] */
export const lookOf = (save, id) => PLACES[id].looks.find((q) => q[0] === save.looks?.[id]) || PLACES[id].looks[0];
let side = 'does'; // the page you were reading stays open when you look at another ball
export const turnSide = (k) => (side = k);
/** one ball: its name, how rare, what it does, and its numbers */
export function about(g, b) {
  const i = infoOf(b),
    l = level(b.bond),
    here = b.state === 'pocket',
    busy = g.sneak || g.match || g.run || g.net,
    D = dreamOf(b),
    lying = g.you.data === b && !g.net && g.searching(),
    side = sides(b),
    half = (t, v, c) =>
      `<div><b>${t}</b><span class="bar"><i class="${c}" style="width:${Math.min(100, (v / 70) * 100)}%"></i></span></div>`;
  return `<div class="big">${pod(b, i.rarity)}<div>${badge(i.rarity)}</div></div><h2>${b.id === g.save.fav ? '★ ' : ''}${esc(b.name)}</h2>${bond(l, relation(b))}<div class="sides">${half('Risk', side.risk, '')}${half('Familiarity', side.known, 'known')}</div>${
    here ? (lying ? '<p>Lying around somewhere</p>' : '') : `<p>${whereabouts(b)}</p>`
  }<div class="row">${here && g.you.data !== b && !g.sneak ? `<button class="hot" data-b="${b.id}">Play</button>` : ''}<button data-p="${b.id}">Passport</button>${lying ? '<button data-stop>Stop looking</button>' : ''}${here && D?.cost === 'chapel' && !b.dreamed && l >= 2 && !busy ? `<button data-r="${b.id}">To Rome</button>` : ''}${b.state === 'left' && !busy ? `<button data-x="${b.id}">Abandon</button>` : ''}</div>${here ? bars(i.stats) : ''}${here && ABILITY[i.ability] ? `<div class="power"><b>${ABILITY[i.ability][0]}</b><br>${ABILITY[i.ability][1]}</div>` : here && ABILITY[i.later] ? `<div class="power later"><b>${ABILITY[i.later][0]}</b><br>${D ? `Dream first: ${esc(D.t)}` : knows(b) && untold(b).length ? 'It has a dream it has not told you' : 'Needs a dream first'}</div>` : ''}${
    b.landed ? `<p class="tally"><b>${b.landed}</b> landed${b.bestT ? `<br>Best: ${esc(brief(b.bestT))}` : ''}</p>` : ''
  }`;
}
// Written with the old names, as everywhere: Space is the ball, Shift the jump. keyed() and inked() say what the hands do now
const CONTROLS = [
  ['Run', 'W A S D'],
  ['Look', 'Mouse', 'Right stick'],
  ['Throw', 'Space'],
  ['Catch', 'Space'],
  ['Behind the back', 'F'],
  ['Ball trick', 'F'],
  ['Arc, cancel throw', 'X'],
  ['Jump', 'Shift'],
  ['Sprint', 'Sprint'],
  ['Slide', 'Slide'],
  ['Bounce it as you walk', 'Bounce'],
  ['Call shot', 'C'],
  ['Dare', 'G'],
  ['Use, talk', 'E'],
  ['Who saw my ball?', 'R'],
  ['Bug net', 'E'],
  ['Switch ball', 'B'],
  ['Replay', 'T'],
  ['Scrotum', 'J'],
  ['Hints', 'H', ''],
  ['Mute', 'M', ''],
];
const cap = (k) => `<kbd>${k}</kbd>`,
  onKeys = (k) => (k === 'Mouse' ? 'Mouse or arrows' : draw(keyed(cap(k)), 'keys')),
  onPad = (k, p) => (p === '' ? '' : draw(p ? cap(p) : inked(cap(k)), 'pad'));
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
  return `${g.match?.pl.set ? `<h3>${esc(g.match.pl.name)}</h3>` : ''}${g.setRows()}<ul class="sets"><li><div><b>Text size</b></div><button data-size aria-label="Text size">${(SIZES.find((q) => q[0] === S.text) || SIZES[0])[1]}</button></li><li><div><b>Key hints</b></div><button data-hints aria-label="Key hints">${MODES.find((q) => q[0] === hints.mode())[1]}</button></li></ul>`;
};
export const controlsHtml = () =>
  `<table class="controls"><thead><tr><th></th><th>Keyboard</th><th>Controller</th></tr></thead><tbody>${CONTROLS.map(
    ([t, k, p]) => `<tr><td>${t}</td><td>${onKeys(k)}</td><td>${onPad(k, p)}</td></tr>`,
  ).join('')}</tbody></table><h3>Switch 2</h3>${
    canConnect()
      ? `<div class="row"><button data-pad>Connect controller</button></div><p class="padsay" role="status">${status()}</p>${remembers() ? '' : '<p>To remember it, enable <b>chrome://flags/#enable-web-bluetooth-new-permissions-backend</b></p>'}`
      : '<p>Needs Chrome or Edge</p>'
  }`;

export function bagHtml(g) {
  const S = g.save,
    rank = (b) => (b.state === 'pocket' ? (b.id === S.fav ? 0 : 1) : b.state === 'left' ? 2 : isRelic(b) ? 3 : 4),
    balls = S.balls
      .filter((b) => rank(b) < 4 || knows(b))
      .reverse()
      .sort((a, b) => rank(a) - rank(b)),
    free = !g.match && !g.run,
    done = g.cf.dares.filter(([id]) => S.dares[id]).length;
  const tab = (id, t, n) => `<button role="tab" data-tab="${id}">${t}${n ? `<small>${n}</small>` : ''}</button>`;
  return `<div class="bag"><div class="side"><h2 class="top">Scrotum</h2><div class="tabs" role="tablist">${tab('balls', 'Balls', balls.length)}${g.sneak ? '' : tab('places', 'Places')}${tab('dares', 'Dares', `${done}/${g.cf.dares.length}`)}${tab('settings', 'Settings')}${tab('controls', 'Controls')}</div><div class="out"><p class="purse"><span class="money">${coin()}${S.coins}</span><span>${S.stats.landed} landed</span><span>${S.stats.wins} won</span></p>${g.match || g.run || g.sneak ? '' : '<button data-a="tapes">Tapes</button>'}${free && !g.sneak ? doors('bag') : ''}${g.match ? '<button data-a="quit">Leave match</button>' : ''}${g.sneak ? '<button data-a="home">Leave</button>' : ''}<button class="hot" data-a="close" autofocus>Back</button></div><div class="legend"><span><kbd>Q</kbd><kbd>E</kbd>Pages</span><span><kbd>J</kbd>Close</span></div></div>
<div class="page"><section data-panel="balls">${
    balls.length
      ? `<div class="tray"><ul>${balls
          .map((b) => {
            const i = infoOf(b);
            return `<li><button class="ballb ${b.state === 'pocket' ? '' : isRelic(b) ? 'relic' : b.state === 'left' ? 'left' : 'gone'}" data-look-at="${b.id}" aria-pressed="false">${pod(b, i.rarity)}<span class="nm">${esc(b.name)}</span>${g.you.data === b ? '<span class="now slab">In hand</span>' : b.state === 'left' ? '<span class="now slab waits">Waiting</span>' : isRelic(b) ? '<span class="now slab">Relic</span>' : ''}</button></li>`;
          })
          .join(
            '',
          )}${`<li class="room" aria-hidden="true">${capsule('lilac', { open: true })}</li>`.repeat(Math.max(balls.length % 2, 8 - balls.length))}</ul><div class="about" aria-live="polite"></div></div>`
      : `<p>No balls yet.${g.cf.where ? ` Machine: ${g.cf.where[0].toLowerCase()}${g.cf.where.slice(1)}` : ''}</p>`
  }</section>${
    g.sneak
      ? ''
      : `<section data-panel="places"><ul class="trips">${[...TOWNS, 'chapel']
          .filter((id) => !PLACES[id].wip || id === g.place.name || location.search.includes('wip'))
          .map(
            (id) =>
              `<li><span class="poster">${POSTER[id] || ''}</span><b class="slab">${PLACES[id].title}</b><div class="row">${id === g.place.name ? '<span class="here slab">Here</span>' : !free ? '' : id === 'chapel' && !g.you.data && !S.balls.some(isRelic) ? '<span class="no">Needs a ball</span>' : `<button class="hot" data-t="${id}" aria-label="Go to ${PLACES[id].title}">Go${id === 'chapel' && g.you.data ? ` with ${esc(g.you.data.name)}` : ''}</button>`}${PLACES[id].looks && free ? `<button data-look="${id}">Look: ${lookOf(S, id)[1]}</button>` : ''}</div></li>`,
          )
          .join('')}</ul></section>`
  }<section data-panel="dares"><ul class="dares">${g.cf.dares
    .map(
      ([id, t, d, pay]) =>
        `<li class="${S.dares[id] ? 'y' : ''}">${sticker(d, S.dares[id])}<span>${t}</span>${S.dares[id] ? '<b class="got slab">Done</b>' : `<span class="money" role="img" aria-label="${some(pay, 'coin')}">${coin()}${pay}</span>`}</li>`,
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
