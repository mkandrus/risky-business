// The shader text behind paint(): how a surface decides, per pixel, which of a few flat colours it is.
// Rules it keeps: a colour is a flat patch, never a gradient; every border between two patches is cut by the same brush strokes;
// strokes live on the object (in metres, in its rest pose), so they never slide; all borders are antialiased against the pixel.

import { D } from '../detail.js';
export const VERT_PARS = /* glsl */ `
attribute float ao;
varying vec3 rbVp, rbVn, rbVw; varying float rbVo;
#ifdef K_SKIN
varying float rbTurn;
#endif
`;
/** goes at the very end of main(): by then the position is final, whatever else changed it */
export const VERT = /* glsl */ `
{
  vec3 rk = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
  vec4 rw = vec4(transformed, 1.);
  vec3 ro = vec3(0.);
  #ifdef USE_BATCHING
    rw = batchingMatrix * rw;
  #endif
  #ifdef USE_INSTANCING
    rw = instanceMatrix * rw;
    rk *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    ro = vec3(float(gl_InstanceID) * 1.37, float(gl_InstanceID) * .73, float(gl_InstanceID) * 2.11);
  #endif
  rbVw = (modelMatrix * rw).xyz;
  rbVp = position * rk + ro;
  rbVn = normal;
  rbVo = ao;
  #ifdef K_SKIN
    // how much a head and its neck face the camera: 1 from the front, 0 from the side. Everything else on a body counts as the front
    rbTurn = 1.;
    #if defined(USE_SKINNING) && defined(TURN)
      vec4 rq = step(abs(skinIndex - TURN.x), vec4(.5)) + step(abs(skinIndex - TURN.y), vec4(.5)) + step(abs(skinIndex - TURN.z), vec4(.5));
      vec2 rf = (modelMatrix * (skinMatrix * vec4(0., 0., 1., 0.))).xz, rc = cameraPosition.xz - rbVw.xz;
      if (dot(rq, skinWeight) > .5) rbTurn = dot(rf, rc) / max(length(rf) * length(rc), 1e-4);
    #endif
  #endif
}
`;
/** everything a surface can ask the light for. Shared by paint(), the leaves and anything else that wants to match */
export const LIGHT = /* glsl */ `
uniform sampler2D uStroke; uniform sampler3D uShade; uniform sampler2DShadow uNear, uFar, uOver;
uniform mat4 uNearM, uFarM, uOverM;
uniform vec3 uSunDir, uLit, uHalf, uRimC, uBounce, uHazeA, uHazeB, uHazeSun, uSkyHi, uSkyMid, uSkyLo, uDim, uLampC, uRoomA, uRoomB, uRoomC, uRoomL; uniform vec4 uThrow;
uniform vec4 uEdge;   // terminator place, terminator wobble, shadow wobble (m), contact strength
uniform vec4 uBrush;  // stroke size, smallest stroke on screen, colour drift, highlight size
uniform vec4 uFog;    // start (m), quiet distance, far distance, most
uniform vec4 uShBox;  // near texel (m), far texel (m), soft radius (m), overhead span (m)
uniform float uClock;
vec3 rbShade(vec3 c) { return texture(uShade, sqrt(clamp(c, 0., 1.)) * (float(LUT_N) - 1.) / float(LUT_N) + .5 / float(LUT_N)).rgb; }
// A wide, perfectly smooth shadow filter (seven texels, sixteen taps, after Castano's one for The Witness). Cut at the middle it gives a
// clean outline with every hole, wire and splinter smaller than the filter rounded away
float rbPcf(sampler2DShadow t, vec3 c, float n) {
  vec2 uv = c.xy * n, b = floor(uv + .5), f = uv + .5 - b; b = (b - .5) / n;
  vec4 wx = vec4(5. * f.x - 6., 11. * f.x - 28., -(11. * f.x + 17.), -(5. * f.x + 1.)), wy = vec4(5. * f.y - 6., 11. * f.y - 28., -(11. * f.y + 17.), -(5. * f.y + 1.));
  vec4 ox = (vec4(4. * f.x - 5., 4. * f.x - 16., -(7. * f.x + 5.), -f.x) / wx + vec4(-3., -1., 1., 3.)) / n, oy = (vec4(4. * f.y - 5., 4. * f.y - 16., -(7. * f.y + 5.), -f.y) / wy + vec4(-3., -1., 1., 3.)) / n;
  float o = 0.;
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) o += wx[x] * wy[y] * texture(t, vec3(b + vec2(ox[x], oy[y]), c.z));
  return o / 2704.;
}
// the same idea with four taps, for what is far away or soft anyway. Only a phone uses it
float rbPcf4(sampler2DShadow t, vec3 c, float n) {
  float h = .9 / n; return .25 * (texture(t, vec3(c.xy + vec2(-h, -h), c.z)) + texture(t, vec3(c.xy + vec2(h, -h), c.z)) + texture(t, vec3(c.xy + vec2(-h, h), c.z)) + texture(t, vec3(c.xy + vec2(h, h), c.z)));
}
#if ${D.light ? 1 : 0}
  #define rbPcfSoft rbPcf4
#else
  #define rbPcfSoft rbPcf
#endif
// 0 in shadow .. 1 in the sun. Near you the outline is precise; further off it comes from a coarser picture, so it gets simpler, not finer
float rbSun(vec3 p, vec3 n) {
  float s = sqrt(max(0., 1. - pow(dot(n, uSunDir), 2.))), d = length(p - cameraPosition);
  vec3 c = (uNearM * vec4(p + n * (.012 + uShBox.x * 4.2 * s), 1.)).xyz, e = abs(c - .5) * 2.;
  float k = (1. - smoothstep(.86, .97, max(e.x, e.y))) * (1. - smoothstep(11., 17., d)), v = 1.;
  if (k < 1.) {
    vec3 f = (uFarM * vec4(p + n * (.02 + uShBox.y * 4.2 * s), 1.)).xyz, g = abs(f - .5) * 2.; float m = max(max(g.x, g.y), g.z);
    if (m < .99) v = mix(rbPcfSoft(uFar, vec3(f.xy, f.z - .1 / 420.), float(FAR_N)), 1., smoothstep(.9, .99, m));
  }
  if (k > 0. && e.z < 1.) v = mix(v, rbPcf(uNear, vec3(c.xy, c.z - .03 / 120.), float(NEAR_N)), k);
  return v;
}
// how much of the sky right above is taken by something within reach: what is under a car, a bench, a foot
float rbOver(vec3 p, vec3 n) {
  vec4 c = uOverM * vec4(p, 1.); vec2 e = abs(c.xy - .5) * 2.; float m = max(e.x, e.y);
  if (m > .96 || c.z > 1. || c.z < 0.) return 0.;
  float o = rbPcfSoft(uOver, vec3(c.xy, c.z - .9 / OVER_FAR), float(OVER_N)) - rbPcfSoft(uOver, vec3(c.xy, c.z - .07 / OVER_FAR), float(OVER_N));
  return clamp(o, 0., 1.) * (1. - smoothstep(.8, .96, m));
}
// distance: first a colour loses its voice, then it becomes air
vec3 rbHaze(vec3 c, vec3 p) {
  vec3 v = p - cameraPosition; float d = length(v), q = 1. - exp(-max(0., d - uFog.x) / uFog.y), f = 1. - exp(-pow(max(0., d - uFog.x) / uFog.z, 1.4));
  float l = dot(c, vec3(.3, .55, .15));
  c = mix(c, mix(vec3(l), uHazeA, .6) * (.42 + .6 * l), q * .62);
  float s = pow(max(dot(v / max(d, .01), uSunDir), 0.), 5.);
  return mix(c, mix(uHazeB, uHazeSun, s * .7), f * uFog.w);
}
`;
/** the part that only works per pixel */
export const BRUSH = /* glsl */ `
// a slab of light: a leaning, square-ended patch around the sun's reflection. k: size
float rbSlab(vec3 r, float k, float j) {
  vec3 u = normalize(vec3(uSunDir.z, .12, -uSunDir.x)), v = cross(uSunDir, u);
  float a = dot(r, u) / k, b = dot(r, v) / k + a * .22;
  return dot(r, uSunDir) > .3 ? 1. - max(abs(a) * .62, abs(b) * 1.75) + j : -1.;
}
// every border in the game: one clean step, one pixel wide
float rbAA(float k) { return clamp(k / max(fwidth(k), 1e-5) + .5, 0., 1.); }
// is a line this many pixels wide worth drawing? Below two it goes, by fading
float rbThin(float w) { return smoothstep(1.3, 2.6, w); }
float rbHash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
// very large soft-cornered patches, 0..1
float rbBlob(vec2 p) {
  vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(rbHash(i), rbHash(i + vec2(1., 0.)), f.x), mix(rbHash(i + vec2(0., 1.)), rbHash(i + 1.), f.x), f.y);
}
// what a shiny thing mirrors, as three flat bands: sky, a pale strip along the horizon, dark ground
vec3 rbMirror(vec3 r, float j) {
  float y = r.y + j + .16 * sin(atan(r.x, r.z) * 3. + 1.) + .07 * sin(atan(r.x, r.z) * 7.);
  vec3 c = mix(vec3(.030, .012, .045), uHazeSun * vec3(.42, .20, .22), rbAA(-.42 - y));
  c = mix(c, min(uSkyLo * 1.12 + .05, 1.), rbAA(y - .03));
  c = mix(c, uSkyMid, rbAA(y - .24));
  return mix(c, uSkyHi, rbAA(y - .66));
}
`;
export const FRAG_PARS = /* glsl */ `
#ifdef K_THIN
varying float rbFade;
#endif
varying vec3 rbVp, rbVn, rbVw; varying float rbVo; uniform vec4 uKind; uniform vec4 uKind2;
#ifdef K_SKIN
varying float rbTurn;
#endif
uniform vec2 uLamp;
uniform vec3 uSkinA, uSkinB, uSkinC, uTouch, uButter; uniform float uSkinSun;
// skin out of the sun is hot pink to coral, never brown. Only what is skin-coloured: eyes and teeth in the same picture are left alone
vec3 rbSkin(vec3 b) {
  float l = sqrt(dot(b, vec3(.3, .55, .15))), m = max(b.r, max(b.g, b.b));
  vec3 s = mix(uSkinC * min(l * l / .1, 1.), mix(uSkinB, uSkinA, clamp((l - .63) / .21, 0., 1.)), clamp((l - .32) / .31, 0., 1.));
  return mix(rbShade(b), s, smoothstep(.12, .35, (b.r - b.b) / max(m, .001)) * step(b.g, b.r) * smoothstep(.1, .22, l));
}
#ifdef K_STUCCO
// Plaster put on with a trowel, the way it is painted by hand: the wall stays one colour, and over it lie swipes of the trowel, each a flat tone with
// one crisp edge that runs out on the other side. They overlap, and come in groups with calm wall between. x: tone, -1 cool and dark to 1 warm
// and light. y: the lip along the crisp edge, lit where it looks at the light
vec2 rbSwipes(vec2 q, vec2 lit, vec2 cell, float seed, float many, float px, vec2 o) {
  vec2 i = floor(q / cell);
  // row by row, so two swipes lie over each other the same way whichever pixel asks
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = i + vec2(x, y); float g = rbHash(c + seed), h = rbHash(c.yx + seed * 1.7 + 5.3), k = rbHash(c + seed * 2.3 + 17.1);
    // in groups, and more at the foot of the wall; asked at the middle of a swipe, so that none is cut in half
    vec2 at = (c + .5) * cell; float most = many * (.24 + .52 * smoothstep(.36, .56, rbBlob(at * vec2(.5, .75) + 3.)) + .24 * (1. - smoothstep(.2, 1.1, at.y)));
    if (g > most) continue;
    float a = (h - .5) * 1.15, L = cell.x * (.5 + .26 * k), W = cell.y * (.42 + .26 * h), s = sin(a), z = cos(a);
    vec2 f = q - (c + .5 + (vec2(k, h) - .5) * .7) * cell; f = vec2(z * f.x + s * f.y, z * f.y - s * f.x);
    float t = f.x / L; if (abs(t) > 1.) continue;
    float up = k > .35 ? 1. : -1., e = max(px * .7, .003);
    // the hand is not a ruler: the edge bows and wavers a little
    float v = up * f.y + (h - .5) * .5 * f.x * f.x / L + (rbBlob(vec2(f.x * 13., g * 40.)) - .5) * .03, d = W * sqrt(1. - pow(abs(t), 3.6)) * .5 - v;
    if (d < -e || d > W) continue;
    float on = smoothstep(-e, e, d) * (1. - smoothstep(W * .45, W, d)) * (1. - smoothstep(.45, 1., -t * (fract(g * 57.) > .5 ? 1. : -1.)));
    o.x = mix(o.x, k > .55 ? .55 + .45 * h : -.5 - .5 * h, on);
    float lip = smoothstep(-e, e, d) * (1. - smoothstep(.007, .007 + 2. * e + .006, d)) * on, face = dot(vec2(-s, z) * up, lit);
    o.y = mix(o.y * (1. - on), face > 0. ? .35 + .65 * face : -.35 + .65 * face, lip);
  }
  return o;
}
vec2 rbStucco(vec3 p, vec3 n, float px) {
  // the posts and beams of the porch are smooth
  if (p.z < -8.12 && p.y < 5.8 || abs(n.y) > .5) return vec2(0.);
  bool side = abs(n.x) > abs(n.z);
  vec2 q = side ? vec2(p.z * sign(n.x) + 3.1, p.y) : vec2(p.x * sign(n.z), p.y);
  vec2 lit = normalize(vec2(side ? uSunDir.z * sign(n.x) : uSunDir.x * sign(n.z), uSunDir.y + .25));
  vec2 o = rbSwipes(q, lit, vec2(.92, .46), .0, 1., px, vec2(0.)); // a whole arm
  if (px < .02) o = mix(o, rbSwipes(q + .31, lit, vec2(.5, .25), 31., .55, px, o), 1. - smoothstep(.01, .02, px)); // the wrist, only from close by
  // where the lips are too thin to draw, the tones say it a little louder
  return o * vec2((1. + .7 * smoothstep(.007, .02, px)) * (1. - smoothstep(.045, .12, px)), 1. - smoothstep(.008, .024, px));
}
#endif
float rbDark = 0.; // how much of this pixel is out of the sun, for the last pass
vec3 rbPaint(inout vec4 dc, vec3 N, vec3 glow, float faceDir) {
  vec3 base = clamp(dc.rgb, 0., 1.), P = rbVw, V = cameraPosition - P; float dist = length(V); V /= dist;
  float ndv = max(dot(N, V), 0.);
  float px = length(fwidth(P)) + 1e-6, turn = length(fwidth(N)), bend = turn / px; // how fast the surface turns: per pixel, and per metre
  // a form only a few pixels across gets no tones of its own: they would be specks
#ifdef K_PEOPLE
  float calm = 1. - smoothstep(.03, .11, turn);
#else
  float calm = 1. - smoothstep(.05, .16, turn);
#endif
#ifdef K_WATER
  { // its own scope: water is finished here, and the rest of this function has names of its own
  float ws = 1. + dist * .05, fr = pow(1. - max(V.y, 0.), 4.), quiet = 1. - smoothstep(.12, .4, length(fwidth(rbVw.xz)) / 1.6);
  float a = rbBlob(rbVw.xz * vec2(.16, .42) + uClock * vec2(.05, .03)), b = rbBlob(rbVw.zx * vec2(.36, .13) + 7. - uClock * vec2(.04, .02));
  vec3 c = mix(base, rbShade(base), rbAA(.30 - a) * quiet * .7);
  c = mix(c, mix(base, uSkyMid, .55), mix(fr, rbAA(b * .8 + fr * .6 - .74), quiet));
  c = mix(c, mix(uSkyLo, uHazeSun, .3), mix(fr * .5, rbAA(a * .6 + b * .4 + fr * .5 - .98), quiet));
  float gl = dot(reflect(-V, normalize(vec3((a - .5) * .4, 1., (b - .5) * .4))), uSunDir);
  c = mix(c, uRimC * 1.25, rbAA(gl - .975) * quiet);
  return rbHaze(c, P);
  }
#endif
  vec3 tone = vec3(1.);
  // walls and floors: at most one second value, very close to the first, in patches metres wide. Eyes rest there
  if (uKind.z > 0.) {
    vec3 w = abs(rbVn); vec2 q = (w.y > w.x && w.y > w.z ? rbVp.xz : w.x > w.z ? rbVp.zy * vec2(1., 1.4) : rbVp.xy * vec2(1., 1.4)) / uKind.x;
    float b = smoothstep(.0, .07, rbBlob(q) * .72 + rbBlob(q * 2.1 + 19.) * .28 - .56);
    tone = mix(tone, vec3(1.075, .985, .90), b * uKind.z * uBrush.z * (1. - smoothstep(.05, .25, length(fwidth(q)))));
  }
#ifdef K_STUCCO
  vec2 st = rbStucco(P, rbVn, px); tone *= st.x > 0. ? mix(vec3(1.), vec3(1.13, 1.085, .98), st.x) : mix(vec3(1.), vec3(.885, .88, .955), -st.x); // light swipes warm, dark ones towards lilac
#endif
#ifdef K_SKIN
  vec3 S = rbSkin(base);
#else
  vec3 S = rbShade(base) * tone; // the shade of the plain colour: looked up with its tint, a faint patch in the sun is a hot pink one in the shade
#endif
  base *= tone;
#ifdef K_STUCCO
  base *= 1. + st.y * (st.y > 0. ? .16 : .24);
#endif
  float ndl = dot(N, uSunDir);
#ifdef K_LEAF
  ndl = ndl * .75 + .18;
#endif
  // sun from behind wraps a little way round, so silhouettes get their slab of light
  float back = 1. - smoothstep(-.35, .25, dot(V, uSunDir)), ed = 1. - ndv, wrap = back * smoothstep(.45, .95, ed) * uKind2.w * .5;
  vec3 Q = P + N * wrap * .13;
#ifdef K_PEOPLE
  Q += N * .085; // folds do not shade each other: that only makes islands
#endif
#ifdef K_ALONE
  Q = P + uSunDir * .45; // past its own head and back: on something this small the edge of a shadow is as wide as the shadow
#endif
  float sun = ndl + wrap > -.12 ? rbSun(Q, N) : 0.;
#ifdef USE_LIGHTMAP
  vec3 lm = texture(lightMap, vLightMapUv, 3.5).rgb * lightMapIntensity; float ll = dot(lm, vec3(.3, .5, .2));
  float occ = 1. - smoothstep(uLamp.y * .25, uLamp.y, ll / (.55 + .45 * max(N.y, 0.)));
#else
  float occ = 0.;
#endif
  occ = max(occ, 1. - rbVo);
#if defined(K_OWN) || defined(K_ALONE)
  float over = 0.; // a chin over a belly is not a roof: it left a dark stain on every apron
#else
  float over = N.y > .05 ? rbOver(P, N) * uEdge.w * smoothstep(.05, .5, N.y) : 0.; occ = max(occ, over);
#endif
#ifdef K_SKIN
  ndl -= uSkinSun; // the sun only takes the planes that really face it: a slab along the arm, not half the arm
#endif
  float t = ndl + wrap - uEdge.x;
  // far off the outline of a shadow softens, so what is too small to be a shape becomes a tint and not a speck
  float ws = mix(.03, .42, smoothstep(12., 55., dist)), lit = min(mix(clamp(t * 1.4 + .5, 0., 1.), rbAA(t), calm), clamp((sun - .5) / max(fwidth(sun), ws) + .5, 0., 1.));
#if defined(K_PEOPLE) && !defined(K_SKIN)
  lit = min(clamp(t / max(mix(.02, .07, smoothstep(.8, 4., dist)), fwidth(t)) + .5, 0., 1.), clamp((sun - .5) / max(fwidth(sun), .08) + .5, 0., 1.));
#endif
#ifdef K_SKIN
  // the border on a face is one curve: the small relief next to it is drowned in a few pixels of softness instead of leaving islands
  float sw = mix(.025, .10, smoothstep(.8, 4., dist)); lit = min(clamp(t / max(sw, fwidth(t)) + .5, 0., 1.), clamp((sun - .5) / max(fwidth(sun), .1) + .5, 0., 1.));
#endif
#ifdef K_PALE
  lit = min(clamp(t / max(.12, fwidth(t)) + .5, 0., 1.), clamp((sun - .5) / max(fwidth(sun), .1) + .5, 0., 1.)); // wool has no hard edge
#endif
  lit *= 1. - smoothstep(.42, .58, over);
#ifdef K_SNOW
  return rbHaze(rbSnow(base, P, N, ndl, clamp((sun - .5) / max(fwidth(sun), ws) + .5, 0., 1.), sun, occ, over, calm, rbDark) + glow, P);
#endif
  // in the light: full on, or glancing (richer, a step towards the shade)
  vec3 L = base * uLit, G = mix(L, S, .24) * uHalf;
#ifdef K_PALE
  L = base * mix(uLit, vec3(dot(uLit, vec3(.3, .55, .15))), .55); L = mix(vec3(dot(L, vec3(.3, .55, .15))), L, .8); L *= 1. - .22 * smoothstep(.12, .5, 1. - rbVo); G = L * vec3(.9, .85, .86); // a low sun makes every tan orange: fur keeps its own colour
#endif
#ifdef K_PALE
  L = mix(G, L, smoothstep(.36, .56, ndl));
#elif !defined(K_SKIN)
  L = mix(G, L, mix(.6, rbAA(ndl - .46), calm));
#endif
  // planes: what faces the sun goes warm, what faces the sky borrows its colour
  float mx = max(base.r, max(base.g, base.b)), sky = mix(smoothstep(.4, 1., N.y), rbAA(N.y - .72), calm), turns = smoothstep(.3, 1.2, bend); // turns: a rounded form, which gets flat tones and no ramps
#ifdef K_PEOPLE
  sky = 0.; // on a body one long curve does the work: light, a glancing tone, shade
#endif
  L += mx * vec3(.035, .045, .0) * smoothstep(.62, .95, ndl) * (1. - sky) * (1. - turns);
  L = mix(L, L * vec3(.96, .90, .97) + uSkyMid * mx * .085, sky);
  L = mix(L, L * vec3(1., .74, 1.) + vec3(.02, .0, .13) * mx, sky * min(uKind2.x * 1.3, 1.)); // a shiny top goes pink: a bonnet is never the colour of its door
  // out of the light: planes still differ, by the sky above and the warm ground below
  float up = N.y * .5 + .5, side = dot(N, normalize(vec3(-uSunDir.z, .3, uSunDir.x)));
#ifdef K_SKIN
  vec3 D = S * vec3(.80, .60, .76);
#else
  vec3 D = rbShade(S);
#endif
  S *= .92 + .13 * side * (1. - turns);
  // even out of the sun there are two values: what sees the bright half of the sky, and what does not
  float sk = dot(N, normalize(vec3(uSunDir.x * .55 - uSunDir.z * .35, .62, uSunDir.z * .55 + uSunDir.x * .35)));
#ifdef K_PEOPLE
  float half2 = clamp((sk - .02) * 3. + .5, 0., 1.); // two tones, melting into each other: a hard border here turns folds into spots
#else
  float half2 = mix(.6, rbAA(sk - .06), calm);
#endif
#ifdef K_SKIN
  S = mix(mix(S, D, .0), S, half2);
#else
  S = mix(mix(S, D, .42), S, half2);
#endif
  S = mix(S, S * vec3(.92, .99, 1.12) + uSkyHi * mx * .075, sky);
  float bo = mix(smoothstep(0., .6, -N.y), rbAA(-N.y - .22), calm) * uKind2.w;
#ifdef K_SKIN
  bo *= .3;
#endif
  S = mix(S, S * (1. + uBounce * .9) + uBounce * base * .16, bo * .6 * (1. - occ));
  S = mix(S, D, smoothstep(.38, .62, occ) * .85 * (1. - bo * .5));
#ifdef K_SKIN
  // blood under the skin: the edge of the light is its reddest part
#ifdef K_OWN
  vec3 coral = vec3(1., .98, .94); // brown stays brown in the sun too
#else
  vec3 coral = vec3(1.12, .90, .86);
#endif
  float band = (1. - rbAA(ndl - uEdge.x - .13));
  L = mix(mix(L, uButter * min(1., mx * 1.02), .26), mix(L, S, .45) * coral, band); // butter, with a coral border
#endif
  S *= uDim;
#if !defined(K_SKIN) && !defined(K_PEOPLE)
  // snow all round throws light back up: what is out of the sun keeps its own colour, in the same two or three flat tones
  if (uThrow.w > 0.) S = mix(S, base * uThrow.rgb * (1.5 - .5 * min(mx * 1.6, 1.)) * (.9 + .16 * side * (1. - turns)) * mix(.84, 1., half2) * mix(1., .5, smoothstep(.38, .62, occ)) * (1. + .25 * max(-N.y, 0.)), uThrow.w);
#endif
#ifdef K_PALE
  { // fur out of the sun: cream goes a warm grey-mauve, white a shade cooler, brown stays brown
  float hi = max(base.r, max(base.g, base.b)), sat = (hi - min(base.r, min(base.g, base.b))) / max(hi, .001);
  S = mix(S, base * mix(vec3(.60, .53, .68), vec3(.56, .47, .50), smoothstep(.02, .45, sat)) * (.94 + .1 * side * (1. - turns)) * mix(.8, 1., half2) * mix(1., .72, smoothstep(.38, .62, occ)), .86); }
#endif
#ifdef K_PEOPLE
  if (uLamp.x > 0.) S = mix(S, base * uLampC, .42 + .2 * mix(.5, rbAA(N.y * .6 + dot(N, V) * .5 - .45), calm)); // the street's own lamps find people
#endif
#if defined(USE_LIGHTMAP)
  if (uLamp.x > 0.) { vec3 lc = lm / max(max(lm.r, max(lm.g, lm.b)), 1e-4); float lk = smoothstep(uLamp.x * .45, uLamp.x * 1.6, ll), lh = smoothstep(uLamp.x * 1.5, uLamp.x * 3.4, ll); // pools of lamp light are soft: the baked picture is too coarse to cut
    S = mix(S, mix(rbShade(base), base, .5) * mix(vec3(1.), lc, .75), lk); S = mix(S, base * mix(vec3(1.), lc, .45) * 1.05, lh); }
#endif
#if defined(USE_COLOR_ALPHA) || defined(K_THIN) || defined(K_TRIM)
  // the shaded side of thin trim is a darker shade of the trim itself. Violet belongs to large shadows
  #if defined(K_THIN) || defined(K_TRIM)
  float trim = 1.;
  #else
  float trim = clamp((1. - vColor.a) * 2., 0., 1.);
  #endif
  vec3 own = base * vec3(.62, .54, .50) * uDim; own *= dot(S, vec3(.3, .55, .15)) / max(dot(own, vec3(.3, .55, .15)), 1e-4); S = mix(S, own, trim * .8);
#endif
#ifdef K_OWN
  { // the people of a town are known by their colours: out of the sun, yellow stays yellow and brown skin stays brown. White still goes violet
  float hi = max(base.r, max(base.g, base.b)), sat = (hi - min(base.r, min(base.g, base.b))) / max(hi, .001);
  #ifdef K_SKIN
  S = mix(S, base * vec3(.80, .75, .68) * uDim, .75);
  #else
  vec3 mine = base * mix(vec3(.62, .52, .48), vec3(.66, .64, .40), smoothstep(.45, .65, base.g / max(base.r, .001)) * step(base.b, base.g)) * uDim; mine *= mix(1., dot(S, vec3(.3, .55, .15)) / max(dot(mine, vec3(.3, .55, .15)), 1e-4), .5); S = mix(S, mine, .8 * smoothstep(.45, .8, sat));
  S = mix(S, base * vec3(.74, .66, .86) * uDim, .55 * (1. - smoothstep(.38, .55, sat)) * smoothstep(.3, .7, hi));
  #endif
  }
#endif
#if !defined(K_METAL) && !defined(K_GLASS)
  rbDark = 1. - lit;
#endif
  { // one room with a lamp in it: inside that box, what the sun does not reach is lit warm, in two flat tones
  vec3 in3 = step(uRoomA, P) * step(P, uRoomB); float room = in3.x * in3.y * in3.z;
#ifdef K_SKIN
  float dusk = .84; // a face under a lamp keeps its own colour
#else
  float dusk = .62;
#endif
  S = mix(S, base * uRoomC * mix(dusk, 1., smoothstep(-.06, .06, dot(N, normalize(uRoomL - P)) - .1)), room * .85); rbDark *= 1. - room * .8;
  }
  vec3 c = mix(S, L, lit);
  // slabs of light on anything with a skin to it
  vec3 R = reflect(-V, N);
#ifdef K_METAL
  vec3 m = rbMirror(R, 0.); m = mix(uSkyMid * .5, m, calm); float ml = max(base.r, max(base.g, base.b));
  c = mix(c, m * mix(vec3(1.), base / max(ml, .05), .8) * (.35 + .75 * ml), uKind2.y);
#endif
#ifdef K_HAIR
  vec3 T = normalize(vec3(0., 1., 0.) - N * N.y + vec3(1e-4)), H = normalize(uSunDir * .6 + V + vec3(0., .5, 0.));
  float ring = 1. - abs(dot(T, H) + .12) * 7.;
  c = mix(c, mix(base * 2.2 + .10, uRimC, .28), rbAA(ring - .35) * calm * uKind2.x * mix(.45, 1., lit) * step(-.1, N.y + .3));
#else
  // lines along an edge are drawn only where they are wide enough to be lines
  float gs = uKind2.x; // gloss
  c = mix(c, uRimC * 1.06, rbAA(rbSlab(R, .34 * uBrush.w * uKind2.z, 0.)) * gs * lit * smoothstep(-.4, 1.2, bend * 2.) * calm);
#endif
  // sun from behind draws a thin warm line along the silhouette; out of the sun, a quiet cool one
  c = mix(c, mix(uRimC, base, .25), rbAA(ed - .70) * rbThin(.05 / turn) * lit * back * uKind2.w * .85);
#if defined(K_PEOPLE) && !defined(K_SKIN) && !defined(K_HAIR) && !defined(K_OWN)
  c = mix(c, mix(base * 1.25, uButter, .5), rbAA(ed - .72) * rbThin(.04 / turn) * lit * rbAA(ndl - .3)); // the sunward outline is one thin slab of butter
#endif
#if defined(K_PEOPLE) && (!defined(K_OWN) || defined(K_SKIN))
  c = mix(c, mix(S * 1.35, uSkyMid * (.25 + S), .25), rbAA(ed - .80) * rbThin(.02 / turn) * (1. - lit) * .5);
#endif
#ifdef K_CREASE
  // where two planes meet, the edge catches the sun: one thin warm line
  c = mix(c, mix(uRimC, base * 1.4, .35), rbAA(bend - 13.) * rbThin(1. / turn) * lit * .85);
#endif
#ifdef K_GLASS
  // two flat tones cut on a slant, like a card: the sky side and the dark inside
  float gy = dot(rbVp, vec3(.62, 1., .62)) / uKind.x * 1.1 + .15; float st = mix(.5, rbAA(.5 - abs(fract(gy) - .5) * 2.), 1. - smoothstep(.02, .07, fwidth(gy)));
  vec3 gl2 = base * mix(uDim, uLit, sun * .5);
  c = mix(gl2, mix(gl2, uSkyMid * .62, .5), st); st *= 1. - uKind.y; // clear: a fainter stripe, where somebody sits behind it
  dc.a = mix(dc.a, 1., max(st * .25, pow(ed, 3.) * .7));
  float gg = rbAA(rbSlab(R, .2, 0.)); c = mix(c, uRimC * 1.15, gg); dc.a = max(dc.a, gg);
#endif
#ifdef K_WET
  // a skin of water: the ground goes dark and rich, and the sky lies on it in long flat shapes
  float pn = .5 + .25 * (sin(rbVw.x * 1.1 + 1.7 * sin(rbVw.z * .7)) + sin(rbVw.z * 1.3 + 1.3 * sin(rbVw.x * .6)));
  float pud = mix(uKind2.y, rbAA(uKind2.y - pn), 1. - smoothstep(.1, .4, px));
  vec3 wr2 = reflect(-V, N);
  vec3 wc = mix(D, S, .45), wm2 = rbMirror(vec3(wr2.x, max(wr2.y, 0.) + .28, wr2.z), 0.);
  wc = mix(wc, wm2, clamp(.2 + pow(ed, 2.) * .65, 0., .8));
  wc = mix(wc, uRimC * 1.2, rbAA(dot(wr2, uSunDir) - .985));
  c = mix(c, wc, pud);
#endif
#ifdef K_SKIN
  c = mix(c, uTouch, rbAA(.22 - rbVo)); // a short dark red line where the geometry says two forms touch (ao close to 0)
#endif
  c += glow;
  return rbHaze(c, P);
}
`;
export const FRAG = /* glsl */ `
#ifdef K_PEOPLE
vec3 rbN = normalize((vec4(nonPerturbedNormal, 0.) * viewMatrix).xyz); // weave and wrinkle bumps would cut hard tones into grids: people are shaded by their form
#else
vec3 rbN = normalize((vec4(normal, 0.) * viewMatrix).xyz);
#endif
#ifdef K_THIN
diffuseColor.a *= rbFade;
#endif
vec3 outgoingLight = rbPaint(diffuseColor, rbN, totalEmissiveRadiance, faceDirection);
`;
