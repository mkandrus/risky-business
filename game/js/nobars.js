// Never call this file fullscreen.js: ad blockers (uBlock's badware list, Crest) refuse that name on github.io, and then nothing of the game starts.
// A phone without the browser's bars. Android goes full screen when asked, from a tap. An iPhone never does for a page, but a page that was
// added to the Home Screen opens without bars (ui/app.webmanifest, and the tags in index.html).
//   thumbs()   is this a phone or a tablet?       full()   are the bars gone already?
//   can()      may a page ask here?               go()     ask. Only works inside a tap
//   STEPS      what to do on an iPhone, for the page behind the button (ui/menu.js)
export const thumbs = () => matchMedia('(pointer:coarse)').matches;
export const full = () =>
  !!(document.fullscreenElement || navigator.standalone) ||
  matchMedia('(display-mode: fullscreen)').matches ||
  matchMedia('(display-mode: standalone)').matches;
export const can = () => !!document.documentElement.requestFullscreen;
export const go = () => document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
export const STEPS = [
  'Tap Share, or the three dots and then Share.',
  'Tap Add to Home Screen, then Add.',
  'Open Risky from your Home Screen.',
  'Press Online and type the room code.',
];
/** the first tap on a phone that can: people come to play, not to look at an address bar. Whoever leaves it again is left alone */
export function firstTap() {
  if (!thumbs() || full() || !can()) return;
  addEventListener('click', () => full() || go(), { once: true, capture: true });
}
