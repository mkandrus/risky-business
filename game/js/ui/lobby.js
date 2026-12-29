// The pages of playing online: open a room or type a code, joining, the waiting room, and "Connection lost". No networking in here.
//
//   const page = rooms({ act, pictures(list, got), pickFor(i), lost: { code, again(), back() } })
//   page.draw(ui, state)       whenever anything changed. `state` and `act` are the ones of net/lobby.js
//
// Names and codes come from other people: they only ever go in as text (el.js), never as markup.
// Somebody's `pick` can be a whole person they made themselves, as one long id: ask find(), and compare it, nothing else.
import { soundIs } from '../audio.js';
import { mixer } from './mixer.js';
import { el, from } from './el.js';
import { capsule } from './shapes.js';
import { deep } from './shout.js';
import { find } from '../net/cast.js';
import { qrSvg } from '../qr.js';
/** bars, and the number only when it is bad: a colour alone would not say it */
export const pingBars = (ms, gone, far) => {
  if (gone || ms === undefined || ms === null) return from('<span class="ping"></span>');
  const n = ms < 70 ? 3 : ms <= 120 ? 2 : 1,
    says = `${Math.round(ms)} milliseconds${far ? ', through the server' : ''}`;
  return from(
    `<span class="ping ${n === 1 ? 'bad' : ''}" role="img" aria-label="${says}" title="${says}">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}${n === 1 ? `<span>${Math.round(ms)} ms</span>` : ''}</span>`,
  );
};
/** one hidden text box under a row of capsules, so typing, pasting and phones all just work. len: how many letters a code
 *  from here has. Codes with four and with five both exist */
export function codeEntry({ len = 4, most = 5, onfull, onchange } = {}) {
  const cells = Array.from({ length: most }, () => el('i')),
    inp = el('input', {
      type: 'text',
      name: 'code',
      maxLength: 600, // a pasted link must fit
      autocomplete: 'off',
      spellcheck: false,
      'aria-label': 'Room code',
      autocapitalize: 'characters',
    }),
    w = el('span.code', {}, cells, inp);
  const draw = () => {
    cells.forEach((c, i) => {
      c.textContent = inp.value[i] || '';
      c.className = inp.value[i] ? 'on' : i === inp.value.length ? 'next' : '';
      c.hidden = i >= len && !inp.value[i];
    });
    onchange?.(inp.value);
  };
  inp.oninput = () => {
    // a whole link may be pasted too
    const link = /[?&](?:room|table)=([a-z]{4,5})\b/i.exec(inp.value);
    inp.value = (link ? link[1] : inp.value).toUpperCase().replace(/[^A-Z]/g, '').slice(0, most); // prettier-ignore
    draw();
    if (inp.value.length === len || (link && inp.value)) onfull?.(inp.value);
  };
  draw();
  w.input = inp;
  Object.defineProperty(w, 'value', { get: () => inp.value });
  return w;
}
/** where the link works. 'away': only when the rooms are out there too can anybody promise that it gets through */
const REACH = { here: 'Works on this computer', home: 'Works on this Wi-Fi', away: '' },
  reachOf = (S) => (S.link?.reach === 'away' && S.way === 'away' ? 'Works from anywhere' : REACH[S.link?.reach] || '');
/** the square with the link in it, as an element. null: the link is too long for one */
let square = {};
const qrOf = (url, label) => {
  const k = label + ' ' + url;
  if (square.k !== k) {
    square = { k, svg: '' };
    try {
      square.svg = qrSvg(url, label);
    } catch {}
  }
  return square.svg ? from(`<div class="qr">${square.svg}</div>`) : null;
};
/** the big town, the snow house, then the others as they come */
const inOrder = (l) =>
  [...l].sort((a, b) => ['snowhouse', 'valparaiso'].indexOf(b.id) - ['snowhouse', 'valparaiso'].indexOf(a.id));
const LOST = /connection to the host was lost/i;
const LATE = 7000; // ms of joining until we say that it takes a while
export function rooms(o) {
  const { act } = o,
    root = el('div.lobby');
  let was = '',
    shown = '',
    entry = null,
    since = 0,
    slow = 0,
    told = '',
    byHand = false, // the browser would not copy: the link stands there to be selected
    text = false, // the way without a code, by message
    list = false, // looking at the open worlds
    large = false, // the square with the link, on a page of its own
    S = null;
  const back = (t, f) => el('button.txt', { type: 'button', data: { back: '', a: 'close', k: 'back' }, onclick: f }, t),
    button = (k, t, f, p = {}) => el('button' + (p.hot ? '.hot' : '') + (p.big ? '.big' : ''), { type: 'button', data: { k }, disabled: p.off, autofocus: p.first, onclick: f }, t), // prettier-ignore
    why = () => S.error && el('p.why', { role: 'alert' }, S.error.replace(/\btable\b/, 'room')),
    chip = (k, on, f) => (q) =>
      el('button', { type: 'button', data: { k: k + q.id }, 'aria-pressed': String(q.id === on), onclick: () => f(q.id) }, q.name), // prettier-ignore
    chips = (k, name, list, on, f) =>
      el('div.chips', { role: 'group', 'aria-label': name }, list.map(chip(k, on, f))),
    /** places. One with several seasons stands there once, with a button for each. not: where everybody is already */
    placeChips = (k, name, on, f, not) =>
      el('div.chips', { role: 'group', 'aria-label': name }, inOrder(S.places).map((q) => {
        const l = (q.versions?.length ? q.versions : [q]).filter((v) => v.id !== not);
        return q.versions?.length
          ? el('span.seasons', { role: 'group', 'aria-label': q.name }, el('b', {}, q.name), l.map(chip(k, on, f)))
          : l.map(chip(k, on, f));
      }).flat()); // prettier-ignore
  const nameBox = (k, v, label, f) => {
    const i = el('input', { type: 'text', maxLength: 16, value: v, placeholder: label, 'aria-label': label, autocomplete: 'off', spellcheck: false, data: { k } }); // prettier-ignore
    // when the box is left too: after a redraw the browser no longer knows that something was typed
    let sent = v || '';
    i.onchange = i.onblur = () => {
      const t = i.value.trim();
      if (t !== sent) f((sent = t));
    };
    return i;
  };
  const said = (t) => {
    told = t;
    const e = root.querySelector('.told');
    if (e) e.textContent = t;
  };
  const copyBox = (k, value, copy = 'Copy') => {
    const t = el('textarea', { readOnly: true, rows: 3, value, 'aria-label': 'Invite', data: { k } });
    return [
      t,
      button(k + 'c', copy, async (e) => {
        t.select();
        const ok = await navigator.clipboard?.writeText(value).then(() => 1, () => 0); // prettier-ignore
        e.target.textContent = ok ? 'Copied' : 'Select it to copy';
      }),
    ];
  };
  const pasteBox = (k, label, t, f) => {
    const i = el('textarea', { rows: 3, placeholder: label, 'aria-label': label, data: { k } });
    return [i, button(k + 'g', t, () => i.value.trim() && f(i.value.trim()))];
  };
  // ---- open a room, or join one ----
  const door = () => {
    const go = button('join', 'Join', () => o.join(entry.value), { hot: 1, off: 1 });
    entry = codeEntry({ len: S.letters || 4, onchange: (v) => (go.disabled = v.length < 4), onfull: () => go.focus() });
    entry.input.dataset.k = 'code';
    // braces: a handler that returns false swallows the key
    entry.input.onkeydown = (e) => {
      if (e.key === 'Enter' && !go.disabled) go.click();
    };
    const byText = text || !S.server,
      world = S.server && [
        from(capsule('butter', { open: true })),
        el(
          'div',
          {},
          el(
            'div.row',
            {},
            button('world', 'Join server', () => act.world(), { hot: 1, big: 1, first: 1 }),
            seeAll('See all'),
          ),
          el('p', {}, 'Play with everybody who is online'),
        ),
      ];
    return [
      el('h2', {}, 'Online'),
      why(),
      nameBox('name', S.name, 'Your name', (v) => act.name(v)),
      chips('kind', 'What to play', [{ id: 'adventure', name: 'Adventure' }, { id: 'free', name: 'Freeplay' }], S.kind, (id) => act.kind(id)), // prettier-ignore
      el('p', {}, S.kind === 'adventure' ? 'Your own save and your own balls. Friends in the same town are there with you.' : 'One street for everybody. Nothing you do there counts.'), // prettier-ignore
      world && el('div.world', {}, world),
      el(
        'div.how',
        {},
        el('div', {}, from(capsule('hot', { open: true })), el('h3', {}, 'New room'), button('host', 'Host', () => act.host(), { hot: !world, first: !world })), // prettier-ignore
        el(
          'div',
          {},
          from(capsule('cobalt')),
          el('h3', {}, byText ? 'By message' : 'Room code'),
          byText
            ? S.invite
              ? [el('p', {}, 'Send this back'), copyBox('out', S.invite)]
              : pasteBox('in', 'Paste the invite', 'Join', (v) => act.paste(v))
            : [entry, el('div.row', {}, go)],
        ),
      ),
      el(
        'div.go',
        {},
        S.server && button('text', byText ? 'I have a code' : 'I have a message', () => ((text = !text), redraw())),
        back('Back', () => act.close()),
      ),
    ];
  };
  // ---- every open world ----
  const seeAll = (t) => button('list', t, () => ((list = true), redraw()));
  const worldRow = (w) =>
    el(
      'li' + (w.same ? '' : '.away'),
      {},
      el(
        'div',
        {},
        el('b', {}, `With ${w.name}`),
        el('small', {}, [w.place, w.here && 'You are here', !w.same && 'Another version of the game'].filter(Boolean).join(' · ')), // prettier-ignore
      ),
      el('span.many', {}, w.most ? `${w.n} of ${w.most}` : `${w.n}`),
      w.here || !w.same
        ? el('span')
        : button('in' + w.code, w.full ? 'Full' : 'Join', () => act.enter(w), { off: w.full }),
    );
  const worlds = () => {
    const l = S.worlds;
    return [
      el('h2', {}, 'Open servers'),
      why(),
      !l
        ? el('p', { role: 'status' }, 'Looking around...')
        : !l.length
          ? el('p', { role: 'status' }, 'Nobody is on right now. Press Join server and you open the first one.')
          : el('ul.slots.worlds', {}, l.map(worldRow)),
      l?.some((w) => !w.same) && el('p', {}, 'Can’t get in with your friends? Everybody needs the newest game. Update it, then load the page again.'), // prettier-ignore
      el('div.go', {}, S.screen === 'home' && button('world', 'Join server', () => act.world(), { hot: 1 }), el('button.txt', { type: 'button', autofocus: true, data: { back: '', a: 'close', k: 'back' }, onclick: () => ((list = false), redraw()) }, 'Back')), // prettier-ignore
    ];
  };
  const joining = () => [
    el('h2', {}, 'Joining'),
    from(capsule('hot')),
    el('p.told', { role: 'status' }, slow ? 'Still trying' : ''),
    act.cancel && button('cancel', 'Cancel', () => act.cancel(), { first: 1 }),
  ];
  const lost = () => [
    el('h2', {}, 'Connection lost'),
    from(capsule('lilac', { open: true })),
    el('p', {}, 'Your balls are safe.'),
    el(
      'div.go',
      {},
      o.lastCode() && button('again', 'Join again', () => o.join(o.lastCode()), { hot: 1, big: 1, first: 1 }),
      back('Back', () => o.forget()),
    ),
  ];
  // ---- the waiting room ----
  const face = (id, color) =>
    el('span.face', { 'aria-hidden': 'true', data: { face: id }, style: { '--c': color, '--d': deep(color) } });
  const nameOf = (id) => find(id)?.name || '';
  const seat = (p) => {
    const crew = p.people?.length > 1 ? p.people : null,
      playing = S.phase === 'play';
    return el(
      'li' + (p.here ? '' : '.away'),
      { data: { slot: p.slot } },
      face(p.pick, p.color),
      el(
        'div',
        {},
        el('b', {}, crew ? crew.map((q) => q.name).join(' + ') : p.name),
        el(
          'small' + (p.here && p.ready && !playing ? '.ok' : ''),
          {},
          [
            p.me && 'You',
            p.host && 'Host',
            !p.here ? 'Connection lost' : playing ? '' : p.ready ? '✓ Ready' : p.host ? '' : 'Picking',
            !crew && nameOf(p.pick),
          ]
            .filter(Boolean)
            .join(' · '),
        ),
      ),
      p.me || p.host ? el('span') : pingBars(p.ping, !p.here, p.far),
      S.hosting && !p.me && el('button.x', { type: 'button', 'aria-label': `Remove ${p.name}`, data: { k: 'kick' + p.slot }, onclick: () => act.kick(p.slot) }, '×'), // prettier-ignore
    );
  };
  const mate = (p) =>
    el(
      'li',
      {},
      el(
        'button.pickface',
        { type: 'button', data: { k: 'face' + p.i }, 'aria-label': `Change character: ${nameOf(p.pick)}`, onclick: () => o.pickFor(p.i) }, // prettier-ignore
        face(p.pick, S.seats.find((q) => q.me)?.color || '#f2552c'),
      ),
      nameBox('mate' + p.i, p.name, 'Name', (v) => act.person(p.i, { name: v })),
      p.i || S.phase !== 'play'
        ? el('button.ballof', { type: 'button', data: { k: 'ball' + p.i }, 'aria-label': `Change ball: ${p.ballName}`, onclick: () => act.pickBall(p.i) }, p.ballName) // prettier-ignore
        : el('span.ballof', {}, p.ballName),
      p.i ? el('button.x', { type: 'button', 'aria-label': `Remove ${p.name}`, data: { k: 'drop' + p.i }, onclick: () => act.drop(p.i) }, '×') : el('span'), // prettier-ignore
    );
  /** for a small square beside the code. The living room has its large one there already */
  const scannable = () => S.code && S.link?.url && ['home', 'away'].includes(S.link.reach);
  const share = () => {
    const only = S.link?.reach === 'code', // nowhere to send a friend: the code is all there is
      small = scannable() && !(S.hosting && S.link.reach === 'home') && qrOf(S.link.url, 'QR code to this room');
    const copy = async () => {
      const ok = await act.copy();
      byHand = !ok && !only;
      said(ok ? (only ? 'Code copied' : 'Link copied') : only ? 'Tell them the letters' : 'Copy it yourself');
      if (byHand) redraw();
      else setTimeout(() => said(''), 1800);
    };
    return el(
      'div.share',
      {},
      el('button.code', { type: 'button', data: { k: 'code' }, 'aria-label': `Copy ${only ? 'the code' : 'invite link. Code'} ${[...S.code].join(' ')}`, onclick: copy }, [...S.code].map((c) => el('i.on', {}, c))), // prettier-ignore
      small && el('button.scanme', { type: 'button', 'aria-label': 'QR code to this room. Make it larger', data: { k: 'scan' }, onclick: () => ((large = true), redraw()) }, small), // prettier-ignore
      S.link && button('copy', only ? 'Copy code' : 'Copy link', copy, { hot: S.seats.length < 2 }),
      el('p.told', { role: 'status' }, told || reachOf(S)),
      only && el('p.bycode', {}, 'Friends open their own copy of the game, press Online and type the code.'),
      byHand && S.link && el('input.url', { readOnly: true, value: S.link.url, 'aria-label': 'Invite link', data: { k: 'url' }, onfocus: (e) => e.target.select() }), // prettier-ignore
    );
  };
  /** the square, large enough for a phone across the table */
  const scan = () => [
    qrOf(S.link.url, 'QR code to this room'),
    el(
      'div',
      {},
      el('h2', {}, 'Scan to join'),
      el('p', {}, 'Point a phone’s camera at it, or send a screenshot.'),
      el('span.code', { role: 'img', 'aria-label': `Code ${[...S.code].join(' ')}` }, [...S.code].map((c) => el('i.on', {}, c))), // prettier-ignore
      reachOf(S) && el('p', {}, reachOf(S)),
      el('div.go', {}, el('button.hot', { type: 'button', autofocus: true, data: { back: '', a: 'close', k: 'back' }, onclick: () => ((large = false), redraw()) }, 'Back')), // prettier-ignore
    ),
  ];
  /** the host's screen in a living room: a square to point a phone at, or why phones can't come */
  const sofa = () => {
    if (!S.hosting || !S.code) return null;
    const own = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(globalThis.location?.hostname || ''); // prettier-ignore
    if (S.link?.reach !== 'home') {
      if (!own || ['away', 'code'].includes(S.link?.reach)) return null;
      return el('p.why', {}, S.open ? 'This computer is on no Wi-Fi network, so phones can’t join.' : 'Phones can’t reach this computer yet. Stop the game’s server, then double-click “Living room” in the game folder.'); // prettier-ignore
    }
    const short = (a) => a.replace(/^https?:\/\//, ''),
      at = S.lan?.length ? S.lan.map(short) : [short(new URL(S.link.url).origin)];
    return el(
      'div.sofa',
      {},
      qrOf(S.link.url, 'Point a phone camera here to join'),
      el(
        'div',
        {},
        el('p', {}, 'On the same Wi-Fi, point a phone’s camera at the square.'),
        el('p', {}, 'If an iPhone warns you: Show Details, then “visit this website”.'),
        el('p', {}, 'Or open this on the phone, press Online and type the code:'),
        el('b.at', {}, at[0]),
        at.length > 1 && el('small', {}, 'If that doesn’t load: ' + at.slice(1).join(' or ')),
      ),
      away(),
    );
  };
  /** and for the others, who are not in the house */
  const away = () => {
    if (!S.farLink)
      return el('p.away', {}, 'Somebody somewhere else? Double-click “Invite far away” in the game folder. Their link then appears here.'); // prettier-ignore
    const b = button('far', 'Copy link for far away', async () => {
      const ok = await navigator.clipboard.writeText(S.farLink).then(() => true, () => false); // prettier-ignore
      if (ok) b.textContent = 'Copied. Send it to them';
      else field.hidden = false;
      setTimeout(() => (b.textContent = 'Copy link for far away'), 2500);
    });
    const field = el('input.url', { readOnly: true, hidden: true, value: S.farLink, 'aria-label': 'Link for far away', onfocus: (e) => e.target.select() }); // prettier-ignore
    return el(
      'div.away',
      {},
      b,
      el('p', {}, 'For anyone who isn’t on this Wi-Fi. They end up in this same room.'),
      field,
    );
  };
  const room = () => {
    const playing = S.phase === 'play',
      late = S.seats.filter((p) => !p.ready && !p.host && p.here).length,
      free = S.seats.length < S.size ? 1 : 0,
      set = [S.modes.find((q) => q.id === S.mode)?.name, S.placeName].filter(Boolean);
    return [
      el(
        'div.two',
        {},
        el(
          'div',
          {},
          el('h2', {}, playing ? 'Playing' : 'Room'),
          S.shared ? [el('p', {}, 'This is the shared world. Everybody who presses Join server lands here.'), seeAll('See all servers')] : S.code && share(), // prettier-ignore
          sofa(),
          why(),
          el(
            'ul.slots',
            {},
            S.seats.map(seat),
            !playing && Array.from({ length: free }, () => el('li.none', {}, from(capsule('lilac', { open: true })), el('b', {}, 'Free'))), // prettier-ignore
          ),
          S.shared
            ? null
            : S.hosting && !playing && (text || !S.code)
            ? el('div.text', {}, el('h3', {}, 'By message'), S.invite ? [copyBox('out', S.invite), pasteBox('back', 'Paste their answer', 'Let them in', (v) => act.reply(v))] : button('invite', 'New invite', () => act.invite())) // prettier-ignore
            : S.hosting && !playing && el('button.txt', { type: 'button', data: { k: 'text' }, onclick: () => ((text = true), redraw()) }, 'Invite by message'), // prettier-ignore
        ),
        el(
          'div',
          {},
          !playing && [
            el('h3', {}, 'On this device'),
            el('ul.mates', {}, S.here.map(mate)),
            S.canAdd && button('add', '+ Player', () => act.add()),
          ],
          playing && [
            el('h3', {}, 'You'),
            S.mode === 'horse' && el('p', {}, 'Somebody new plays from the next game on.'),
            button('dress', `Change character: ${nameOf(S.here[0]?.pick) || 'nobody yet'}`, () => act.dress()),
          ],
          el('h3', {}, 'Game'),
          S.hosting ? chips('mode', 'Game', S.modes, S.mode, (id) => act.mode(id)) : el('p.set', {}, set.join(' · ')),
          S.mode === 'top' && S.seats.some((p) => p.people.length > 1) && el('p', {}, 'Only the first player at each device plays this one.'), // prettier-ignore
          playing && S.mode === 'free' && [el('h3', {}, 'Travel together'), el('p', {}, 'Everybody is asked first.'), placeChips('travel', 'Travel together', '', (id) => act.travel(id), S.place)], // prettier-ignore
          playing && [el('h3', {}, 'Sound'), from(`<ul class="sets">${mixer()}</ul>`)],
          S.hosting && !playing && [el('h3', {}, 'Place'), placeChips('place', 'Place', S.place, (id) => act.place(id))], // prettier-ignore
        ),
      ),
      el(
        'div.go',
        {},
        playing
          ? [
              button('close', 'Back to game', () => act.close(), { hot: 1, big: 1, first: 1 }),
              S.hosting && button('deal', 'Start over', () => act.deal()),
              S.hosting && !S.shared && button('stop', 'End game', () => act.stop()),
            ]
          : S.hosting
            ? button('start', late ? `Start, ${late} not ready` : 'Start', () => act.start(), { hot: 1, big: 1, first: 1 }) // prettier-ignore
            : button('ready', S.ready ? 'Not ready' : 'Ready', () => act.ready(), { hot: !S.ready, big: 1, first: 1 }),
        !playing && el('button', { type: 'button', data: { k: 'people' }, onclick: () => act.desk(false) }, 'Characters'), // prettier-ignore
        el('p', { role: 'status' }, note()),
        el('button.txt', { type: 'button', data: { k: 'leave' }, onclick: () => act.leave() }, 'Leave'),
        el('button.txt', { type: 'button', data: { k: 'mute', mute: 'Sound' } }, soundIs('Sound')),
        playing ? el('span', { hidden: true }) : back('Hide', () => act.close()),
      ),
    ];
  };
  const note = () => (S.busy ? S.busy : S.phase !== 'play' && !S.hosting && S.ready ? 'Waiting for host' : S.notes.at(-1) || ''); // prettier-ignore
  const which = () =>
    !S.can ? 'none' : list && S.server && S.busy !== 'Joining' ? 'worlds' : S.screen !== 'home' ? (large && scannable() ? 'scan' : 'room') : S.busy === 'Joining' ? 'joining' : LOST.test(S.error) ? 'lost' : 'door'; // prettier-ignore
  const none = () => [el('h2', {}, 'Online'), el('p', {}, 'This browser cannot play online.'), back('Back', () => act.close())]; // prettier-ignore
  /** the pings change all the time: nothing else is touched for them */
  const pings = () => {
    for (const p of S.seats) {
      const e = root.querySelector(`[data-slot="${p.slot}"] .ping`);
      if (e && !p.me && !p.host) e.replaceWith(pingBars(p.ping, !p.here, p.far));
    }
  };
  function redraw() {
    const w = which(),
      now = JSON.stringify([w, S, text, byHand, slow, !!act.cancel], (k, v) => (['ping', 'far', 'grade', 'session'].includes(k) ? undefined : v)); // prettier-ignore
    if (now === was && root.isConnected) return pings();
    was = now;
    if (w !== 'worlds') list = false;
    act.list?.(w === 'worlds');
    if (w === 'joining' && shown !== w) {
      since = Date.now();
      slow = 0;
      setTimeout(() => S.busy === 'Joining' && Date.now() - since >= LATE - 50 && ((slow = 1), redraw()), LATE);
    }
    if (w !== shown) (told = ''), (byHand = false);
    if (w !== 'scan') large = false;
    if (w === 'joining') byHand = false;
    // what somebody is typing, and where they are, stays through every change from outside
    const a = root.contains(document.activeElement) ? document.activeElement : null,
      at = a?.dataset.k,
      typed = Object.fromEntries([...root.querySelectorAll('input:not([readonly]), textarea:not([readonly])')].filter((i) => i === a || i.name === 'code' || i.tagName === 'TEXTAREA').map((i) => [i.dataset.k, i.value])), // prettier-ignore
      sel = a?.tagName === 'INPUT' && [a.selectionStart, a.selectionEnd],
      same = shown === w,
      top = root.parentNode?.scrollTop || 0;
    if (a) a.onchange = a.onblur = null; // taking it out of the page counts as leaving it
    root.className = 'lobby ' + w;
    root.replaceChildren(...{ door, joining, lost, room, scan, worlds, none }[w]().flat(9).filter(Boolean));
    if (same) {
      for (const [k, v] of Object.entries(typed)) {
        const i = root.querySelector(`[data-k="${k}"]`);
        if (!i || i.readOnly) continue;
        i.value = v;
        i.oninput?.();
      }
    }
    const from = same ? at : shown === 'scan' && 'scan', // back from the large square to the small one
      to = (from && root.querySelector(`[data-k="${from}"]:not(:disabled)`)) || root.querySelector('[autofocus], .go button'); // prettier-ignore
    if (!same || a) to?.focus({ preventScroll: true });
    if (same && sel && to?.tagName === 'INPUT') to.setSelectionRange(...sel);
    if (same && root.parentNode) root.parentNode.scrollTop = top;
    shown = w;
    const want = [...root.querySelectorAll('.face')];
    o.pictures?.([...new Set(want.map((e) => e.dataset.face))], (id, canvas) => {
      for (const e of root.querySelectorAll('.face')) if (e.dataset.face === id && !e.firstChild) (e.classList.add('drawn'), e.append(canvas())); // prettier-ignore
    });
  }
  return {
    root,
    draw(ui, state) {
      S = state;
      // a closed sheet keeps what was on it: still there does not mean that anybody sees it
      if (!root.isConnected || !ui.open) {
        const e = ui.sheet('<div></div>');
        e.className = '';
        was = shown = '';
        large = list = false;
        e.replaceChildren(root);
      }
      redraw();
    },
  };
}
/** a room full of people, to look at without a network */
export const sampleRoom = () => ({
  can: true, screen: 'table', busy: '', error: '', notes: [], code: 'CATS', link: { url: 'http://127.0.0.1/?room=CATS', reach: 'home' }, invite: '', server: true, way: 'own', shared: false, letters: 4,
  name: 'Dee', hosting: true, ready: false, phase: 'lobby', place: 'valparaiso', placeName: 'Valparaíso', places: [{ id: 'valparaiso', name: 'Valparaíso' }, { id: 'bangkok', name: 'Bangkok' }, { id: 'perugia', name: 'Perugia' }, { id: 'snowhouse', name: 'The snow house' }],
  size: 8, mode: 'horse', modes: [{ id: 'free', name: 'Free play' }, { id: 'catch', name: 'Catch' }, { id: 'horse', name: 'R-I-S-K-Y' }],
  balls: [{ id: 'b1', name: 'Pickle' }, { id: 'b2', name: 'Plum' }], canAdd: true,
  here: [{ i: 0, name: 'Dee', pick: 'p01', ball: 'b1', ballName: 'Pickle' }, { i: 1, name: 'Mia', pick: 'p09', ball: 'b2', ballName: 'Plum' }],
  seats: [
    { slot: 0, name: 'Dee', color: '#f2552c', pick: 'p01', people: [{ name: 'Dee', pick: 'p01' }, { name: 'Mia', pick: 'p09' }], ready: true, here: true, host: true, me: true },
    { slot: 1, name: 'Contessa', color: '#2f55d4', pick: 'p04', people: [{}], ready: true, here: true, ping: 34 },
    { slot: 2, name: 'Rafa', color: '#f2b632', pick: 'p13', people: [{}], ready: false, here: true, ping: 96, far: true },
    { slot: 3, name: 'Uncle Bo', color: '#1f8f68', pick: 'p02', people: [{}], ready: true, here: false, ping: 212 },
  ],
}); // prettier-ignore
