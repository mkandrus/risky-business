// Moving about a screen without a mouse: to whatever is nearest in the direction you pushed.
//
//   move(root, dx, dy)    dx, dy: -1, 0 or 1. Moves the focus, or changes the slider / choice that has it. Returns the element
//   page(root, step)      the next or previous tab
// Keyboard arrows are connected in ui.js. A controller should call ui.nav(dx, dy) and ui.page(step) from pads.js.
const WANT = 'button, input, select, textarea, [tabindex]:not([tabindex="-1"])';
export const stops = (root) =>
  [...root.querySelectorAll(WANT)].filter(
    (e) => !e.disabled && e.tabIndex >= 0 && e.offsetParent && !e.closest('[inert]'),
  );
export function move(root, dx, dy) {
  const list = stops(root),
    a = document.activeElement;
  if (!list.length) return null;
  if (!list.includes(a)) return go(list.find((e) => e.hasAttribute('autofocus')) || list[0]);
  if (dx && a.type === 'range') {
    a[dx > 0 ? 'stepUp' : 'stepDown'](Math.max(1, Math.round((a.max - a.min) / (a.step || 1) / 20)));
    a.dispatchEvent(new Event('input', { bubbles: true }));
    a.dispatchEvent(new Event('change', { bubbles: true }));
    return a;
  }
  // at the end of its list the next push goes on to whatever stands beside it
  if (dx && a.tagName === 'SELECT' && a.options[a.selectedIndex + dx]) {
    a.selectedIndex += dx;
    a.dispatchEvent(new Event('change', { bubbles: true }));
    return a;
  }
  const r = a.getBoundingClientRect(),
    cx = (r.left + r.right) / 2,
    cy = (r.top + r.bottom) / 2;
  let best = null,
    bs = 1e9;
  for (const e of list) {
    if (e === a) continue;
    const q = e.getBoundingClientRect(),
      // the gap between the boxes along the way you pushed, and how far they are out of line
      along = dx > 0 ? q.left - r.right : dx < 0 ? r.left - q.right : dy > 0 ? q.top - r.bottom : r.top - q.bottom,
      mid = dx ? ((q.left + q.right) / 2 - cx) * dx : ((q.top + q.bottom) / 2 - cy) * dy;
    if (mid <= 2 || along < -Math.min(dx ? r.width : r.height, dx ? q.width : q.height) * 0.6) continue;
    const off = dx ? Math.max(0, q.top - r.bottom, r.top - q.bottom) : Math.max(0, q.left - r.right, r.left - q.right),
      skew = dx ? Math.abs((q.top + q.bottom) / 2 - cy) : Math.abs(q.left - r.left);
    const s = Math.max(0, along) + off * 3 + skew * 0.12;
    if (s < bs) {
      bs = s;
      best = e;
    }
  }
  return best ? go(best) : a;
}
function go(e) {
  e.focus({ preventScroll: true });
  e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  return e;
}
export function page(root, step) {
  const t = [...root.querySelectorAll('[role=tab]')].filter((e) => e.offsetParent);
  if (!t.length) return false;
  const i = t.findIndex((e) => e.getAttribute('aria-selected') === 'true'),
    n = t[(i + step + t.length) % t.length];
  n.click();
  n.focus({ preventScroll: true });
  return true;
}
/**
 * Tabs: makes [role=tab] buttons with data-tab show the matching [data-panel]. Remembers the last one under `key` for this visit.
 */
const last = {};
export function tabs(root, key, first) {
  const t = [...root.querySelectorAll('[role=tab]')],
    show = (id) => {
      last[key] = id;
      for (const b of t) b.setAttribute('aria-selected', b.dataset.tab === id);
      for (const p of root.querySelectorAll('[data-panel]')) p.hidden = p.dataset.panel !== id;
    };
  for (const b of t) b.onclick = () => show(b.dataset.tab);
  show(t.some((b) => b.dataset.tab === (first || last[key])) ? first || last[key] : t[0].dataset.tab);
  return show;
}
