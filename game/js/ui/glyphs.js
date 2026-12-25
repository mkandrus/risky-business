// The right button for what is in your hands. Everybody writes <kbd>Space</kbd> in their text; this draws it as a key,
// a controller button or a finger.
//
//   draw(html, device)     device: 'keys' | 'pad' | 'touch'.  For a pad, run pads.js inked() first: it knows which button is which
//   key('Space')           one key as a string
import { keyName, padName } from '../remap.js';
const svg = (d, o = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${o}>${d}</svg>`,
  I = '#1e1b45',
  P = '#fff1d6',
  O = '#f2552c';
// a cross with one arm painted
const arm = { '▲': 0, '▶': 90, '▼': 180, '◀': 270 },
  cross = (a) =>
    svg(
      `<path d="M8.2 1.6H15.8V8.2H22.4V15.8H15.8V22.4H8.2V15.8H1.6V8.2H8.2Z" fill="${P}" stroke="${I}" stroke-width="1.4"/><g transform="rotate(${a} 12 12)"><path d="M8.9 2.3H15.1V9L12 11.6 8.9 9Z" fill="${O}"/><path d="M12 3.6 14.2 6.6H9.8Z" fill="${I}"/></g>`,
    ),
  stick = (s) =>
    svg(
      `<circle cx="12" cy="13.4" r="9.6" fill="${I}"/><circle cx="12" cy="11.4" r="8" fill="${P}"/><path d="M12 19.4A8 8 0 0 0 20 11.4C17 16 9 17 5.6 16.2A8 8 0 0 0 12 19.4Z" fill="#d9c2df"/><text x="12" y="15" text-anchor="middle" font-family="Risky" font-size="9.6" fill="${I}">${s}</text>`,
    ),
  finger = (hold) =>
    svg(
      `${hold ? `<circle cx="12" cy="8.4" r="7" fill="none" stroke="${O}" stroke-width="2.4"/>` : `<path d="M12 .8V3M4.8 3.4 6.4 5M19.2 3.4 17.6 5" stroke="${O}" stroke-width="2.2"/>`}<path d="M9.8 8.6a2.2 2.2 0 0 1 4.4 0V13l4.3 1.2c1.2.4 1.7 1.3 1.5 2.4L18.9 22.6H9.7L5.7 16.5C5 15.3 6.5 14 7.7 14.8L9.8 16.2Z" fill="${P}" stroke="${I}" stroke-width="1.3"/>`,
    );
const mouse = svg(
  `<rect x="4.6" y="1.4" width="14.8" height="21.2" rx="7.4" fill="${P}" stroke="${I}" stroke-width="1.5"/><path d="M11.4 2V10.4H5.2V8.8A7 7 0 0 1 11.4 2Z" fill="${O}"/><path d="M12 2V10.4M5 10.4H19" stroke="${I}" stroke-width="1.5"/>`,
);
const FACE = new Set(['A', 'B', 'X', 'Y', '+', '−', '✕', '○', '□', '△']),
  SHOULDER = new Set([
    'L',
    'R',
    'ZL',
    'ZR',
    'LB',
    'RB',
    'LT',
    'RT',
    'L1',
    'R1',
    'L2',
    'R2',
    'View',
    'Menu',
    'Create',
    'Options',
  ]),
  // what a finger does, for the keys people know
  TOUCH = { Space: 'tap', Click: 'tap', 'W A S D': 'stick' };
const sr = (t) => `<span class="sr">${t}</span>`;
export function key(k, device = 'keys', hold) {
  if (device === 'touch') {
    if (TOUCH[k] === 'stick') return `<kbd class="pic">${stick('')}${sr('Drag on the left')}</kbd>`;
    return `<kbd class="pic" data-key="${k}">${finger(hold)}${sr(hold ? 'Hold' : 'Tap')}</kbd>`; // the key it stands for
  }
  if (k === 'Click') return `<kbd class="pic">${mouse}${sr('Click')}</kbd>`;
  if (k in arm) return `<kbd class="pic">${cross(arm[k])}${sr(k)}</kbd>`;
  if (k === 'Left stick') return `<kbd class="pic">${stick('L')}${sr('Left stick')}</kbd>`;
  if (k === 'Right stick') return `<kbd class="pic">${stick('R')}${sr('Right stick')}</kbd>`;
  if (device === 'pad' && FACE.has(k)) return `<kbd class="gp face">${k}</kbd>`;
  if (device === 'pad' && SHOULDER.has(k)) return `<kbd class="gp sh">${k}</kbd>`;
  if (/^\S( \S)+$/.test(k))
    return `<kbd class="set">${k
      .split(' ')
      .map((q) => `<kbd class="k">${q}</kbd>`)
      .join('')}</kbd>`;
  if (k === '⌫')
    return `<kbd class="k">${svg('<path d="M8 5H22V19H8L2 12Z" fill="currentColor"/><path d="M11 9 18 15M18 9 11 15" stroke="var(--kb)" stroke-width="2.4"/>', 'style="width:1.5em"')}${sr('Backspace')}</kbd>`;
  return `<kbd class="k">${k}</kbd>`; // with a class, so nobody translates it a second time
}
// sprinting and sliding are written by name. keyed() and inked() know them once swarm/mover is merged; until then this does
const NAMED = {
  Sprint: ['ShiftLeft', 'Sprint'],
  Slide: ['KeyZ', 'Slide'],
  Bounce: ['KeyQ', 'KeyF'],
  Sig: ['KeyR', 'KeyR'],
};
export const draw = (html, device = 'keys') =>
  html
    ? html
        .replace(
          /<kbd>(Sprint|Slide|Bounce|Sig)<\/kbd>/g,
          (m, k) => `<kbd>${device === 'pad' ? padName(NAMED[k][1]) : keyName(NAMED[k][0])}</kbd>`,
        )
        .replace(/<kbd>([^<]*)<\/kbd>(\s*)(Hold)?/g, (m, k, s, h) => key(k, device, !!h) + s + (h || ''))
    : html;
