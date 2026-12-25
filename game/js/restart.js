// A phone has no room for two towns, not even for the moment between them: an iPhone 12 dropped the page each time a room took it from
// Valparaiso to the snow house. So there the page loads again and starts in the other town. A guest finds the room again by itself (net/lobby.js)
import { D } from './detail.js';
const KEY = 'risky-start';
/** start again in this town. false: not on this device, or it has just been tried and we are still somewhere else */
export function restartIn(id) {
  if (!D.light) return false;
  try {
    if (sessionStorage.getItem(KEY + '-tried') === id) return false;
    sessionStorage.setItem(KEY, id);
    sessionStorage.setItem(KEY + '-tried', id);
    if (sessionStorage.getItem(KEY) !== id) return false;
  } catch {
    return false; // a browser that keeps nothing would come back in the same place, for ever
  }
  location.reload();
  return true;
}
/** the town this page was told to start in, once */
export function startIn() {
  try {
    const id = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return id;
  } catch {
    return null;
  }
}
/** we got there: the next time it may be done again */
export function arrived() {
  try {
    sessionStorage.removeItem(KEY + '-tried');
  } catch {}
}
