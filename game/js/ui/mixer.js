// How loud the music and the effects are: two sliders, in Settings and on the room page. Remembered on this device (audio.js).
// main.js hears every slider with data-vol, wherever it stands
import { level } from '../audio.js';
const row = (id, name) => {
  const v = Math.round(level(id) * 100);
  return `<li><div><b>${name}</b></div><label class="vol"><input type="range" min="0" max="100" step="5" value="${v}" data-vol="${id}" data-k="vol-${id}" aria-label="${name} volume" style="--p:${v / 100}"><span>${v}</span></label></li>`;
};
export const mixer = () => row('music', 'Music') + row('fx', 'Sound effects');
/** a slider was moved: say so beside it, and on the same one elsewhere */
export function showLevel(id, v) {
  for (const i of document.querySelectorAll(`[data-vol="${id}"]`)) {
    i.value = Math.round(v * 100);
    i.style.setProperty('--p', v);
    if (i.nextElementSibling) i.nextElementSibling.textContent = i.value;
  }
}
