// The smallest helper that makes building screens pleasant.
//   el('button.hot', { onclick: go, disabled: false, data: { a: 'close' } }, 'Go', otherElement)
export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export function el(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.'),
    e = document.createElement(name || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'html') e.innerHTML = v;
    else if (k === 'data') Object.assign(e.dataset, v);
    else if (k === 'style') for (const [p, q] of Object.entries(v)) e.style.setProperty(p, q);
    else if (k.startsWith('on')) e[k] = v;
    else if (k in e && !k.startsWith('aria') && k !== 'list' && k !== 'role') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  add(e, kids);
  return e;
}
const add = (e, kids) => {
  for (const k of kids.flat(9)) if (k !== null && k !== undefined && k !== false) e.append(k);
};
/** an SVG or HTML string as an element */
export const from = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html;
  return t.content.firstElementChild;
};
/** a called shot in as few words as it needs: catching it goes without saying */
export const brief = (s) =>
  String(s)
    .replace(/,? and catch it$/i, '')
    .replace(/throw it behind (my|the) back/i, 'behind the back');
