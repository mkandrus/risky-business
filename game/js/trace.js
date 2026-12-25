// On the home network a phone tells the computer that serves the game how far it got: every step of loading, and then how fast it runs
// (speed.js). A page that dies can't say so any more, but the last line it sent shows where. serve.mjs keeps it in speed.log. Nowhere else
const phone = matchMedia('(pointer:coarse)').matches,
  home = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)\d/.test(location.hostname),
  page = Math.random().toString(36).slice(2, 6); // tells one visit from the next
/** does this page report? */
export const reports = phone && home;
export function send(text) {
  if (!reports) return;
  fetch('/speed', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      on: navigator.userAgent,
      size: `${innerWidth}x${innerHeight}`,
      text: `page ${page} ${text}`,
    }),
    keepalive: true,
  }).catch(() => {});
}
/** one step, with how long the page has been open */
export const trace = (what) => send(`${(performance.now() / 1000).toFixed(1)} s: ${what}`);
if (reports) {
  trace(`start, ${navigator.deviceMemory || '?'} GB, ${devicePixelRatio}x`);
  addEventListener('pagehide', () => trace('left'));
  document.addEventListener('visibilitychange', () => trace(document.hidden ? 'hidden' : 'shown'));
  addEventListener('error', (e) => trace('error: ' + e.message));
  addEventListener('unhandledrejection', (e) => trace('error: ' + (e.reason?.message || e.reason)));
  document.getElementById('c')?.addEventListener('webglcontextlost', () => trace('the graphics chip gave up'));
}
