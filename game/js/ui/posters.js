// A travel poster for each place: two to four flat planes, one light, and a ball on its way through. Drawn here, not photographed.
import { CARDS, CW, CH } from '../rip/tour/cards.js';
const P = (d, f, o = '') => `<path d="${d}" fill="${f}" ${o}/>`,
  R = (x, y, w, h, f) => `<path d="M${x} ${y}h${w}v${h}h${-w}z" fill="${f}"/>`,
  ball = (x, y, r = 9) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd56b"/><path d="M${x + r} ${y}A${r} ${r} 0 0 1 ${x - r * 0.6} ${y + r * 0.8}Q${x + r * 0.7} ${y + r * 0.6} ${x + r} ${y}Z" fill="#f29334"/>`,
  // a house in light: a lit wall, a shadow wall, a roof line and some windows
  house = (x, y, w, h, c, c2, n = 2) => {
    let s =
      R(x, y, w * 0.62, h, c) +
      R(x + w * 0.62, y, w * 0.38, h, c2) +
      P(`M${x - 3} ${y}h${w + 6}l-4 -7h${-w + 2}z`, '#4a2747');
    for (let i = 0; i < n; i++)
      s +=
        R(x + w * 0.1 + i * w * 0.26, y + h * 0.16, w * 0.14, h * 0.24, '#1e1b45') +
        R(x + w * 0.7, y + h * 0.16, w * 0.14, h * 0.24, '#1e1b45');
    return s;
  };
const svg = (g) => `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${g}</svg>`;
export const POSTER = {
  valparaiso: svg(
    R(0, 0, 320, 180, '#ffb066') +
      P('M0 0H320V44L190 58 0 40Z', '#ffd56b') +
      `<circle cx="250" cy="46" r="21" fill="#fff1d6"/>` +
      P('M0 96H140L128 126H0Z', '#3f4bd1') +
      P('M0 108 128 104 124 126H0Z', '#2f2c9c') +
      P('M92 180 128 92 178 62 236 50 320 40V180Z', '#a8456a') +
      P('M92 180 120 118 200 128 320 96V180Z', '#7a2f63') +
      house(236, 58, 40, 36, '#8fe3cf', '#3f8fb0') +
      house(280, 48, 44, 44, '#ff8a5c', '#c9304f') +
      house(190, 72, 38, 40, '#ffd56b', '#ef8f3d') +
      house(146, 92, 46, 44, '#f2552c', '#a92352') +
      house(204, 104, 52, 50, '#5f8fe8', '#2f2c9c') +
      house(262, 98, 58, 56, '#fff1d6', '#c9a9d8') +
      house(118, 128, 50, 54, '#ee5a8b', '#a02a72') +
      house(176, 146, 60, 40, '#ffd56b', '#ef8f3d', 3) +
      P('M20 180 214 62 218 67 34 180Z', '#1e1b45') +
      P('M84 128 108 113 112 130 88 145Z', '#f2552c') +
      P('M100 118 108 113 112 130 104 135Z', '#c62f4c') +
      P('M0 180V146L56 132 78 180Z', '#4a2747') +
      ball(58, 78),
  ),
  bangkok: svg(
    R(0, 0, 320, 180, '#1e1b45') +
      P('M0 0H320V60L160 76 0 52Z', '#33256b') +
      P('M224 118V70L236 62 242 26 246 8 250 26 256 62 268 70V118Z', '#f7a63f') +
      P('M246 8 250 26 256 62 268 70V118H250Z', '#c2496a') +
      R(0, 30, 74, 96, '#4a2747') +
      R(74, 48, 52, 78, '#351a3d') +
      R(12, 40, 16, 60, '#ee5a8b') +
      R(36, 52, 26, 11, '#ffd56b') +
      R(36, 70, 26, 11, '#8fe3cf') +
      R(84, 58, 12, 50, '#f2552c') +
      R(102, 66, 16, 16, '#8fd0ee') +
      P('M0 124H320V180H0Z', '#16405a') +
      P('M0 124H320V136L160 142 0 138Z', '#0f2c4c') +
      P('M10 146H34L28 180H16ZM84 144H98L95 172H88Z', '#ee5a8b') +
      P('M38 150H66L60 158H42ZM230 142H264L256 164H238Z', '#f7a63f') +
      P('M118 128Q168 84 218 128L210 134Q168 100 126 134Z', '#f2552c') +
      P('M126 134Q168 100 210 134L206 138Q168 108 130 138Z', '#a92352') +
      ball(168, 62),
  ),
  perugia: svg(
    R(0, 0, 320, 180, '#b9a5e8') +
      P('M0 0H320V50L120 74 0 60Z', '#fff1d6') +
      P('M130 180V84L200 70V180Z', '#8a74cf') +
      R(140, 92, 12, 16, '#ffd56b') +
      R(166, 86, 12, 16, '#4a2747') +
      P('M0 0H128V24L96 60 84 98V180H0Z', '#e9a86a') +
      P('M84 0H128V24L96 60 84 98V180H58V90Z', '#a8456a') +
      P('M320 0H196V20L232 58 242 98V180H320Z', '#c4668a') +
      P('M196 20 232 58 242 98V180H262V92L246 46 218 10Z', '#7a2f63') +
      P('M128 0H196V22Q164 -2 128 26Z', '#e9a86a') +
      P('M84 180 118 128H214L242 180Z', '#f6dcb4') +
      P('M104 150 112 138H220L226 150ZM88 174 96 162H232L240 174Z', '#c98a8f') +
      P('M208 128Q204 112 214 108L212 98 220 103 228 98 228 110Q236 118 232 128Z', '#1e1b45') +
      P('M232 126Q246 122 240 106L245 106Q254 128 234 132Z', '#1e1b45') +
      ball(150, 60),
  ),
  snowhouse: svg(
    R(0, 0, 320, 180, '#8fd0ee') +
      P('M0 0H320V60L200 78 0 64Z', '#ffd9b0') +
      `<circle cx="62" cy="44" r="17" fill="#fff1d6"/>` +
      P('M0 104 60 70 110 92 170 66 250 96 320 74V130H0Z', '#7f8fd0') +
      P('M60 70 78 78 66 84 54 80ZM170 66 194 75 176 82 158 76Z', '#fff1d6') +
      P('M0 124 320 112V180H0Z', '#f2f0ff') +
      // the house: gable, garage, snow on both roofs
      R(150, 74, 58, 56, '#d9b98a') +
      R(208, 92, 82, 38, '#c39c74') +
      P('M142 78 179 40 216 78 208 78 179 50 150 78Z', '#fffaf0') +
      P('M150 78 179 50 208 78Z', '#c9a578') +
      P('M202 92 214 72H286L300 92Z', '#fffaf0') +
      P('M260 72H286L300 92H272Z', '#b9a5e8') +
      R(219, 100, 60, 30, '#3f4a8c') +
      R(219, 109, 60, 2, '#2b3168') +
      R(219, 119, 60, 2, '#2b3168') +
      R(172, 60, 13, 12, '#1e1b45') +
      R(158, 90, 14, 14, '#1e1b45') +
      R(184, 92, 14, 38, '#7a2f3f') +
      `<circle cx="191" cy="103" r="4.5" fill="none" stroke="#3f8f5c" stroke-width="3"/>` +
      // the drive, the snowbanks, the big fir
      P('M214 130H284L320 180H190Z', '#8d86a8') +
      P('M0 146 90 126 214 130 190 180H0Z', '#fffaf0') +
      P('M0 160 80 146 200 156 190 180H0Z', '#b9c4f2') +
      P('M284 130 320 124V168Z', '#fffaf0') +
      P('M112 58 136 98H124L144 126H80L100 98H88Z', '#1f5a4c') +
      P('M112 58 136 98H124L144 126H116Z', '#143a3a') +
      P('M112 58 121 73 112 78 103 73Z', '#fffaf0') +
      R(108, 126, 8, 9, '#4a2747') +
      // the snowman watches
      `<circle cx="46" cy="140" r="15" fill="#fffaf0"/><circle cx="46" cy="118" r="10" fill="#fffaf0"/>` +
      P('M56 112A10 10 0 0 1 52 127L48 126 61 137A15 15 0 0 1 50 154Z', '#b9a5e8') +
      R(37, 104, 18, 5, '#1e1b45') +
      R(40, 94, 12, 11, '#1e1b45') +
      P('M46 118 34 121 46 122Z', '#f2552c') +
      ball(244, 48),
  ),
  // the same house on Tandrus Day: green lawn, a line of coloured cards between the two trees, sari pennants, the mushroom tent
  wedding: svg(
    R(0, 0, 320, 180, '#ffd56b') +
      P('M0 0H320V46L190 62 0 40Z', '#8fd0ee') +
      `<circle cx="284" cy="50" r="17" fill="#fff1d6"/>` +
      P('M0 104 60 74 110 94 170 70 250 98 320 78V130H0Z', '#8a74cf') +
      R(150, 74, 58, 56, '#f0cd92') +
      R(208, 92, 82, 38, '#d9a877') +
      P('M142 78 179 40 216 78 208 78 179 50 150 78Z', '#7a4a5e') +
      P('M150 78 179 50 208 78Z', '#dcb27c') +
      P('M202 92 214 72H286L300 92Z', '#a8606a') +
      P('M260 72H286L300 92H272Z', '#7a4a5e') +
      R(172, 60, 13, 12, '#4a2747') +
      R(158, 90, 14, 14, '#4a2747') +
      R(184, 92, 14, 38, '#7a2f3f') +
      // the pergola over the dancers
      R(214, 104, 72, 4, '#7a3f34') +
      R(218, 108, 4, 26, '#7a3f34') +
      R(278, 108, 4, 26, '#7a3f34') +
      P('M0 126 320 116V180H0Z', '#7fb04e') +
      P('M0 142 120 128 320 146V180H0Z', '#5f9440') +
      P('M0 166 160 152 320 170V180H0Z', '#3f7a3f') +
      // two trees, and what hangs between them
      R(26, 74, 9, 66, '#6b4438') +
      R(128, 78, 8, 58, '#6b4438') +
      P('M30 34 58 46 66 70 50 88 14 88 0 70 4 46Z', '#4f8f45') +
      P('M30 34 58 46 66 70 50 88 34 88Z', '#2f6a42') +
      P('M132 48 154 58 158 78 146 90 118 90 106 76 112 56Z', '#f7c43f') +
      P('M132 48 154 58 158 78 146 90 134 90Z', '#e08f2f') +
      P('M34 96Q82 112 130 98L130 100Q82 114 34 98Z', '#fff1d6') +
      ['#ee5a8b', '#ffd56b', '#3ddbd9', '#f2552c', '#fff1d6', '#8a74cf', '#ee5a8b', '#ffd56b']
        .map((c, i) => R(39 + i * 11.2, 99 + 6 * Math.sin((i + 0.6) * 0.38), 8, 11, c))
        .join('') +
      P('M136 88Q230 108 320 74L320 76Q230 110 136 90Z', '#fff1d6') +
      ['#c9304f', '#f7a63f', '#5f8fe8', '#ee5a8b', '#3f9f7f', '#a8456a', '#ffd56b', '#3f4bd1']
        .map((c, i) => {
          const x = 150 + i * 21,
            y = 91 + 7 * Math.sin((i + 0.6) * 0.42) - i * 0.9;
          return P(`M${x} ${y.toFixed(1)}h15l-7.5 17z`, c);
        })
        .join('') +
      // the quiet tent: a big red cap with white spots
      R(62, 136, 8, 26, '#fff1d6') +
      P('M20 142Q26 108 66 106 106 108 112 142 66 152 20 142Z', '#e2402f') +
      P('M66 106Q106 108 112 142 90 147 66 147 84 128 66 106Z', '#b02a3a') +
      `<g fill="#fff1d6"><ellipse cx="46" cy="124" rx="7" ry="5"/><ellipse cx="72" cy="117" rx="6" ry="4"/><ellipse cx="34" cy="138" rx="5" ry="3.4"/><ellipse cx="64" cy="138" rx="7" ry="4.6"/><ellipse cx="94" cy="134" rx="6" ry="4.4"/></g>` +
      // blankets on the grass
      P('M176 150 214 146 228 160 186 166Z', '#ee5a8b') +
      P('M186 149 194 148 205 163 196 164.500Z', '#ffd56b') +
      P('M246 156 282 152 300 166 260 172Z', '#3f4bd1') +
      P('M130 164 158 160 168 172 136 177Z', '#3ddbd9') +
      ball(244, 48),
  ),
  chapel: svg(
    R(0, 0, 320, 180, '#4a2747') +
      P('M0 180V70Q160 -76 320 70V180Z', '#8fd0ee') +
      P('M0 180V96Q160 -40 320 96V180Z', '#f6dcb4') +
      P('M44 62 92 34 116 72 72 96ZM204 72 228 34 276 62 248 96Z', '#f29a8f') +
      P('M106 27 150 17V62L126 68ZM170 17 214 27 194 68 170 62Z', '#8fd0ee') +
      P('M106 27 150 17V28L112 38ZM170 17 214 27 208 38 170 28Z', '#5f8fe8') +
      P('M0 180V112L70 100 112 88H208L250 100 320 112V180Z', '#a8456a') +
      P('M112 88H208V150H112Z', '#3f4bd1') +
      P('M160 88H208V150H160Z', '#2f2c9c') +
      P('M146 150V118Q160 100 174 118V150Z', '#ffd56b') +
      P('M20 122Q34 100 48 118V150H20ZM272 118Q286 100 300 122V150H272Z', '#fff1d6') +
      P('M0 180V160L112 150H208L320 160V180Z', '#1e1b45') +
      ball(92, 158, 7),
  ),
};
// the towns that came from Lil Rippers bring their postcards along
for (const [id, k] of Object.entries({
  mexico: 'mexico',
  orem: 'orem',
  malibu: 'malibu',
  anatolia: 'anatolia',
  alley: 'home',
}))
  POSTER[id] =
    `<svg viewBox="0 0 ${CW} ${CH}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[CARDS[k]()].flat(9).join('')}</svg>`;
