// Places made in code (lines.js, hall.js) are lists of plain shapes: { s: surface, p: part, c: centre, h: half sizes, yaw } or { cyl, r, h }.
/** one shape as a ball feels it */
export const solid = (b) =>
  b.cyl
    ? { t: 'cyl', s: b.s, p: b.p, c: b.c, r: b.r, h: b.h }
    : { t: 'box', s: b.s, p: b.p, c: b.c, h: b.h, r: [0, b.yaw || 0, 0] };
