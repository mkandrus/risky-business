// The name of the game, cut in our own letters: two halves that slide together along the seam, and a ball that lands on the i.
import { ROLE } from './shapes.js';
const [H, H2] = ROLE.hot,
  [, , I] = ROLE.hot,
  C = '#fff1d6';
/** a wide brush stroke with a dry right end */
const stroke = (y, w, c, c2, x = -60) =>
  `<path d="M${x} ${y + 6}L${w * 0.4} ${y - 3}L${w - 90} ${y + 2}L${w + 26} ${y + 13}L${w - 34} ${y + 22}L${w + 58} ${y + 38}L${w - 8} ${y + 50}L${w + 34} ${y + 69}L${w - 46} ${y + 80}L${w + 14} ${y + 104}L${w - 60} ${y + 118}L${w - 22} ${y + 141}L${w - 96} ${y + 152}L${w * 0.45} ${y + 158}L${x} ${y + 151}Z" fill="${c}"/><path d="M${x} ${y + 112}L${w * 0.5} ${y + 104}L${w - 30} ${y + 92}L${w + 14} ${y + 104}L${w - 60} ${y + 118}L${w - 22} ${y + 141}L${w - 96} ${y + 152}L${w * 0.45} ${y + 158}L${x} ${y + 151}Z" fill="${c2}"/>`;
export const logo = () => `<svg class="logo" viewBox="0 0 1000 430" role="img" aria-label="Risky Business">
<g transform="translate(0 74) rotate(-4.6)">
${stroke(4, 640, H, H2)}${stroke(166, 905, I, '#141133')}
<g font-family="Risky Split" font-size="160" fill="${C}">
<clipPath id="lu"><path d="M-99 -99H1200V83.7H-99ZM-99 160H1200V249.7H-99Z"/></clipPath><clipPath id="ld"><path d="M-99 83.7H1200V160H-99ZM-99 249.7H1200V400H-99Z"/></clipPath>
<g class="up"><g clip-path="url(#lu)"><text x="84" y="140">Risky</text><text x="84" y="306">Business</text></g></g>
<g class="dn"><g clip-path="url(#ld)"><text x="84" y="140">Risky</text><text x="84" y="306">Business</text></g></g>
</g>
<g class="hop"><g transform="translate(700 72)"><circle r="54" fill="#ffd56b"/><path d="M54 0A54 54 0 0 1 -34 42C6 44 34 26 37 -39A54 54 0 0 1 54 0Z" fill="#f29334"/><path d="M-37 -14C-34 -29 -24 -38 -9 -41L-7 -32C-18 -29 -25 -23 -27 -11Z" fill="#fff"/><path d="M-53 8 53 -4 53 5 -51 18Z" fill="${I}"/></g></g>
</g></svg>`;
