// Pick who you are. Names on one side, the person big in the painted town, their numbers and their move on the other.
// This file is only the page: standing the person up and moving the camera is stage.js.
//
//   const S = select({
//     cast, who,             the list (cast/index.js) and the id to start on
//     onLook(person)         somebody else is chosen. Swap them at once
//     onTurn(radians)        dragged round
//     onPick(person)         confirmed
//     sketch(person)         their hair, hat and colours for the small figure in the move window (demo.js)
//     onMake()               make your own person, or change them. They are the last in the list, with the id 'me'
//     onMore()               the page with everybody people made
//     onBack()               leave it out on the very first start: then there is no way back
//     room, onChange(), onStart(), onRoom(), onCopy()      online: everybody picks at the same time (table.js). Picking is being ready
//   })
//   S.root  S.set({ room, who })  S.portrait(id, canvas)      a small picture of their face, cut out
//   room: { code, hosting, ready, note, people: [{ slot, name, color, who, ready, here, me }] }      who: the id they are looking at, live
import { el, from } from './el.js';
import { STATS, SIGS } from '../cast/index.js';
import { capsule } from './shapes.js';
import { shout, deep } from './shout.js';
import { heightOf, find } from '../net/cast.js';
import { demo } from './demo.js';
/** a capsule with their first letter, until portrait() brings their face */
const face = (p) =>
  el(
    'span.face',
    { 'aria-hidden': 'true', style: { '--c': p.colour, '--d': deep(p.colour) } },
    from(capsule([p.colour, deep(p.colour)])),
    el('b', {}, p.name[0]),
  );
const copyCanvas = (c) => {
  const d = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height });
  d.getContext('2d').drawImage(c, 0, 0);
  return d;
};
export function select(o) {
  const tabs = o.tabs?.length ? o.tabs : [{ id: 'all', label: 'All', cast: o.cast }];
  let tab = Math.max(
      0,
      tabs.findIndex((t) => t.cast.some((p) => p.id === o.who)),
    ),
    cast = tabs[tab].cast,
    at = Math.max(
      0,
      cast.findIndex((p) => p.id === o.who),
    ),
    rows = [],
    film = null,
    done = false,
    room = o.room || null,
    drawn = '',
    locked = false; // online: picked, and waiting for the others
  const portraits = new Map(),
    names = el('ol.names', { 'aria-label': 'Players' }),
    big = el('div.big', { 'aria-hidden': 'true' }),
    side = el('div.side'),
    pickB = el('button.hot.big.pickme', { type: 'button', onclick: () => pick() }, 'Pick'),
    stage = el('div.stage');
  const tabBar =
    tabs.length > 1
      ? el(
          'div.ftabs',
          { role: 'tablist', 'aria-label': 'Family' },
          ...tabs.map((t, ti) =>
            el(
              'button',
              {
                type: 'button',
                role: 'tab',
                data: { tab: t.id },
                'aria-selected': String(ti === tab),
                onclick: () => switchTab(ti),
              },
              t.label,
            ),
          ),
        )
      : null;
  const tabButtons = tabBar ? [...tabBar.querySelectorAll('[role=tab]')] : [];
  // the last capsule in the machine is still open: whoever you make
  const makeB = o.onMake && el('button', { type: 'button', onclick: () => o.onMake() }, 'Change');
  function paintFace(b, id) {
    const c = portraits.get(id);
    if (!c) return;
    const f = b?.querySelector('.face');
    if (!f) return;
    f.classList.add('drawn');
    f.replaceChildren(copyCanvas(c));
  }
  function buildNames() {
    const blank = o.onMake && !cast.some((p) => p.id === 'me');
    names.style.setProperty('--half', Math.ceil((cast.length + (blank ? 1 : 0) + (o.onMore ? 1 : 0)) / 2));
    names.replaceChildren();
    rows = cast.map((p, i) => {
      const b = el(
        'button',
        { type: 'button', data: { who: p.id } },
        face(p),
        el('span.nm', {}, p.name),
        el('span.seen'),
      );
      paintFace(b, p.id);
      b.onfocus = () => look(i);
      // a click on somebody new shows them, and on the one already standing there picks them
      b.onpointerdown = () => (b.was = at === i);
      b.onclick = (e) => (e.detail && !b.was ? look(i) : pick());
      names.append(el('li', {}, b));
      return b;
    });
    if (blank)
      names.append(
        el(
          'li',
          {},
          el(
            'button.new',
            { type: 'button', data: { make: '' }, onclick: () => locked || o.onMake() },
            el('span.face', { 'aria-hidden': 'true' }, from(capsule('lilac', { open: true }))),
            el('span.nm', {}, 'New'),
          ),
        ),
      );
    if (o.onMore)
      names.append(
        el(
          'li',
          {},
          el(
            'button.more',
            { type: 'button', data: { more: '' }, onclick: () => locked || done || o.onMore() },
            el('span.face', { 'aria-hidden': 'true' }, from(capsule('cobalt')), el('b', {}, '+')),
            el('span.nm', {}, 'Additional characters'),
          ),
        ),
      );
  }
  const bars = STATS.map(([k, t]) => {
    const n = el('b'),
      m = el('span.ten', { 'aria-hidden': 'true' }, el('i'));
    side.append(el('div.st', { data: { k } }, el('span', {}, t), m, n));
    return [k, m, n];
  });
  const hand = el('p.hand'),
    sig = el('h3'),
    canvas = el('canvas', { 'aria-hidden': 'true' });
  side.prepend(big);
  side.append(hand, el('div.mv', {}, sig, canvas));
  // ---- online ----
  const code = el('button.key', { type: 'button', onclick: () => copy() }),
    list = el('ul'),
    said = el('p.said', { role: 'status' }),
    crowd = el('div.crowd', {}, code, list),
    startB = el('button.hot.big', { type: 'button', onclick: () => o.onStart?.() }, 'Start'),
    changeB = el('button', { type: 'button', onclick: () => o.onChange?.() }, 'Change'),
    words = () => room.note || (locked && !room.hosting ? 'Waiting for host' : '');
  const copy = async () => {
    const ok = await o.onCopy?.();
    said.textContent = ok ? (ok === 'code' ? 'Code copied' : 'Link copied') : 'Open Room for the link';
    setTimeout(() => (said.textContent = words()), 1600);
  };
  const off = (e, no) => e.hidden !== no && (e.hidden = no);
  /** where everybody is looking: a tag with their name on that person, in the colour of their seat */
  function seen(force) {
    if (!room) return;
    const now = JSON.stringify(room);
    if (!force && now === drawn) return; // it is called for every ping too
    drawn = now;
    const rest = room.people.filter((q) => !q.me && q.here);
    rows.forEach((b, i) => {
      const atHere = rest.filter((q) => q.who === cast[i].id);
      b.lastChild.replaceChildren(
        ...atHere.map((q) =>
          el(
            q.ready ? 'b.on' : 'b',
            { title: q.name, style: { '--q': q.color } },
            atHere.length > 2 ? q.name[0] : q.name,
          ),
        ),
      );
    });
    off(code, !room.code);
    code.textContent = room.code;
    code.setAttribute('aria-label', `Copy link to room ${[...(room.code || '')].join(' ')}`);
    list.replaceChildren(
      ...room.people.map((q) =>
        el(
          'li' + (q.here ? '' : '.away'),
          { style: { '--q': q.color } },
          from(capsule([q.color, deep(q.color)], { open: !q.ready })),
          el('b', {}, q.me ? 'You' : q.name),
          el('small', {}, !q.here ? 'Away' : (q.ready ? '✓ ' : '') + (find(q.who)?.name || '')),
        ),
      ),
    );
    const late = room.people.filter((q) => !q.ready && !q.me && q.here).length;
    startB.textContent = late ? `Start, ${late} not ready` : 'Start';
    root.classList.toggle('locked', room.ready);
    off(pickB, room.ready);
    off(changeB, !room.ready);
    if (makeB) off(makeB, room.ready || cast[at].id !== 'me');
    off(startB, !room.ready || !room.hosting);
    const turned = room.ready !== locked;
    locked = room.ready;
    said.textContent = words();
    if (turned && root.isConnected)
      (locked ? (room.hosting ? startB : changeB) : rows[at]).focus({ preventScroll: true });
  }
  function switchTab(ti, preferId) {
    if (done || locked || ti === tab || !tabs[ti]) return;
    const keepId = preferId ?? cast[at]?.id;
    tab = ti;
    cast = tabs[tab].cast;
    tabButtons.forEach((b, k) => b.setAttribute('aria-selected', String(k === tab)));
    const next = cast.findIndex((p) => p.id === keepId);
    at = next >= 0 ? next : 0;
    buildNames();
    look(at, true);
    seen(true);
  }
  function look(i, first) {
    i = (i + cast.length) % cast.length;
    if (done || locked || (i === at && !first)) return;
    at = i;
    const p = cast[i];
    root.style.setProperty('--c', p.colour);
    root.style.setProperty('--d', deep(p.colour));
    rows.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
    if (root.isConnected) rows[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    big.innerHTML = shout(p.name, { color: p.colour, deep: deep(p.colour) });
    for (const [k, m, n] of bars) {
      m.style.setProperty('--v', p.stats[k]);
      n.textContent = p.stats[k];
    }
    hand.innerHTML = `<span class="${p.hand}">${HAND}</span>${p.hand === 'left' ? 'Left' : 'Right'} hand<span class="tall">${heightOf(p).toFixed(2)} m</span>`;
    sig.textContent = p.sigName || SIGS[p.sig] || '';
    if (makeB) makeB.hidden = p.id !== 'me';
    if (film) film.show(p.sig, p.colour, o.sketch?.(p));
    o.onLook?.(p);
  }
  function pick() {
    if (done || locked) return;
    root.classList.add('done');
    // online the page comes back after the throw, until everybody has picked
    if (room) setTimeout(() => root.classList.remove('done'), 1500);
    else done = true;
    o.onPick?.(cast[at]);
  }
  const root = el(
    'div.pick' + (tabBar ? '.has-tabs' : ''),
    {},
    tabBar,
    names,
    stage,
    side,
    room && [crowd, said],
    el(
      'div.go',
      {},
      pickB,
      makeB,
      room && [
        startB,
        changeB,
        el('button.txt', { type: 'button', data: { back: '' }, onclick: () => o.onRoom?.() }, 'Room'),
      ],
      o.onBack && el('button.txt', { type: 'button', data: { back: '' }, onclick: o.onBack }, 'Back'),
    ),
  );
  // any arrow flicks through the people, as fast as you like. Left and right go down the list too. Enter picks
  root.addEventListener('keydown', (e) => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!d || done || locked) return;
    e.preventDefault();
    e.stopPropagation();
    const after = [...names.querySelectorAll('.new,.more')],
      k = after.indexOf(document.activeElement);
    if (d > 0 && (k >= 0 || at === cast.length - 1) && after[k + 1]) return after[k + 1].focus({ preventScroll: true });
    if (d < 0 && k >= 0) return (after[k - 1] || rows[at]).focus({ preventScroll: true });
    const i = (at + d + cast.length) % cast.length;
    look(i); // not left to the focus: a window in the background gives none
    rows[i].focus({ preventScroll: true });
  });
  let x = null;
  stage.onpointerdown = (e) => {
    x = e.clientX;
    stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove = (e) => {
    if (x === null) return;
    o.onTurn?.((e.clientX - x) * 0.011);
    x = e.clientX;
  };
  stage.onpointerup = stage.onpointercancel = () => (x = null);
  buildNames();
  look(at, true);
  seen();
  return {
    root,
    /** once it is on the page */
    start() {
      film = demo(canvas, cast[at].sig, cast[at].colour, o.sketch?.(cast[at]));
      rows[at].focus({ preventScroll: true });
    },
    set(q) {
      if (q.room) room = q.room;
      if (q.who) {
        const idx = cast.findIndex((p) => p.id === q.who);
        if (idx >= 0) look(idx);
        else {
          const ti = tabs.findIndex((t) => t.cast.some((p) => p.id === q.who));
          if (ti >= 0) switchTab(ti, q.who);
        }
      }
      seen();
    },
    portrait(id, c) {
      portraits.set(id, c);
      const i = cast.findIndex((p) => p.id === id);
      if (i >= 0) paintFace(rows[i], id);
    },
    get person() {
      return cast[at];
    },
    get visible() {
      return cast;
    },
  };
}
const HAND = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.500 4 9.500C3 8 5 6.700 6.200 8L8 10.200 7.300 4.600C7.100 2.700 9.500 2.400 9.900 4.200L10.900 8.800 11.300 3.200C11.500 1.400 13.900 1.500 13.900 3.300L14 9 15.300 4.300C15.800 2.600 18 3.200 17.700 4.900L17 9.700 18.700 7.300C19.700 5.900 21.500 7 20.800 8.500L18.500 15C17.500 19.500 15.500 22 12 22 8.500 22 7.500 19 6 12.500Z" fill="currentColor"/></svg>`;
