// What people, cars and thaw have done to the snow on the ground: footprints and tyre tracks pressed into it, bare wet ground with a soft snow edge.
// A place draws them once, when it loads (see dress() of a place in ../local/index.js). They are painted as heights, not as colours: the snow material in render.js
// turns them into slopes that catch the low sun, blue hollows and wet concrete, and adds the fine grain itself.
import * as THREE from 'three';
import { G } from './render.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export class Tracks {
  /** rect [x0, x1, z0, z1] in metres, px dots a metre, ground: colour of the bare ground */
  constructor(rect, px, ground = [0.2, 0.195, 0.185], seed = 41, size = 1) {
    Object.assign(this, {
      rect: rect.map((v) => v * size),
      ground,
      px,
      foot: 1 / size,
    }); /* size: how much bigger the place is than the numbers it is drawn with */
    let s = seed;
    this.r = () => ((s = (s * 16807) % 2147483647), s / 2147483647);
    const [x0, x1, z0, z1] = rect,
      ctx = (fill) => {
        const c = document.createElement('canvas');
        c.width = Math.round((x1 - x0) * px);
        c.height = Math.round((z1 - z0) * px);
        const x = c.getContext('2d', { willReadFrequently: true });
        x.fillStyle = fill;
        x.fillRect(0, 0, c.width, c.height);
        x.scale(px, px);
        x.translate(-x0, -z0);
        return x;
      };
    this.h = ctx('#a0a0a0'); /* height: 160 is untouched snow, one step is about 1.2 mm */
    this.b = ctx('#000'); /* bare ground */
    this.tab = Array.from({ length: 4096 }, this.r);
  }
  n(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      f = x - i,
      h = y - j,
      u = f * f * (3 - 2 * f),
      v = h * h * (3 - 2 * h),
      q = (a, b) => this.tab[((a & 63) << 6) | (b & 63)];
    return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v;
  }
  fbm(x, y) {
    return (
      this.n(x, y) * 0.5 +
      this.n(x * 2.1 + 7, y * 2.1) * 0.27 +
      this.n(x * 4.3, y * 4.3 + 3) * 0.15 +
      this.n(x * 9, y * 9) * 0.08
    );
  }
  /** ground where the snow has melted or been swept off, in streaks along the direction a. how: 1 is about half of it */
  bare(cx, cz, rx, rz, how = 1, a = 0, streak = 2.2) {
    const { b, px } = this,
      R = Math.max(rx, rz) * 1.3,
      k = Math.min(px, 40),
      n = Math.ceil(R * 2 * k),
      c = document.createElement('canvas');
    c.width = c.height = n;
    const q = c.getContext('2d'),
      im = q.createImageData(n, n),
      D = im.data,
      ca = Math.cos(a),
      sa = Math.sin(a),
      so = cx * 3.7 + cz;
    for (let j = 0, i4 = 0; j < n; j++)
      for (let i = 0; i < n; i++, i4 += 4) {
        const wx = i / k - R,
          wz = j / k - R,
          u = wx * ca + wz * sa,
          v = -wx * sa + wz * ca,
          e = Math.hypot(u / rx, v / rz);
        if (e > 1.3) continue;
        const g =
          (1 - e) * 1.2 +
          (this.fbm(u * 0.7 + so, v * 0.5 + 9) - 0.5) * 1.8 +
          (this.fbm(u * 3.2 + 20, v * 0.55 + so) - 0.5) * streak +
          (how - 1) * 0.6;
        D[i4] = D[i4 + 1] = D[i4 + 2] = 255;
        D[i4 + 3] = 255 * clamp(0.34 + g * 0.72);
      }
    q.putImageData(im, 0, 0);
    b.globalAlpha = 1;
    b.globalCompositeOperation = 'lighten';
    b.drawImage(c, cx - R, cz - R, R * 2, R * 2);
    b.globalCompositeOperation = 'source-over';
  }
  /** a pair of wheel tracks along points [x, z] */
  tyre(pts, deep = 1, bare = 0) {
    const { h, b } = this,
      cr = (a, b_, c, d, t) =>
        0.5 * (2 * b_ + (c - a) * t + (2 * a - 5 * b_ + 4 * c - d) * t * t + (3 * b_ - a - 3 * c + d) * t ** 3),
      P = [];
    for (let i = 0; i < pts.length - 1; i++)
      for (let k = 0; k < 24; k++) {
        const q = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
        P.push([cr(...q.map((v) => v[0]), k / 24), cr(...q.map((v) => v[1]), k / 24)]);
      }
    for (const off of [-0.78, 0.78]) {
      const S = P.map((p, i) => {
          const a = P[Math.max(0, i - 1)],
            c = P[Math.min(P.length - 1, i + 1)],
            l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
          return [p[0] - ((c[1] - a[1]) / l) * off, p[1] + ((c[0] - a[0]) / l) * off];
        }),
        line = (x, w, col, al, dash = [], shift = 0) => {
          x.lineWidth = w;
          x.strokeStyle = col;
          x.globalAlpha = al;
          x.setLineDash(dash);
          x.lineDashOffset = shift;
          x.beginPath();
          S.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
          x.stroke();
          x.setLineDash([]);
        };
      line(h, 0.36, '#c8c8c8', 0.55 * deep); /* the snow squeezed up at both sides */
      line(h, 0.24, '#6e6e6e', 0.8 * deep);
      line(h, 0.2, '#a0a0a0', 0.75 * deep, [0.03, 0.05]);
      line(h, 0.045, '#5a5a5a', 0.7 * deep);
      if (bare) line(b, 0.2, '#fff', bare);
    }
    h.globalAlpha = b.globalAlpha = 1;
  }
  /** somebody walked from a to b */
  feet(a, b_, wild = 0.08, deep = 1, size = this.foot) {
    const { h, b, r } = this,
      l = Math.hypot(b_[0] - a[0], b_[1] - a[1]),
      n = Math.round(l / (0.36 * size)),
      an = Math.atan2(b_[1] - a[1], b_[0] - a[0]);
    for (let i = 0; i < n; i++) {
      const s = (i % 2 ? 0.1 : -0.1) * size,
        t = an + (r() - 0.5) * 0.4 + (i % 2 ? 0.1 : -0.1),
        x = a[0] + ((b_[0] - a[0]) * i) / n - Math.sin(an) * s + (r() - 0.5) * wild,
        z = a[1] + ((b_[1] - a[1]) * i) / n + Math.cos(an) * s + (r() - 0.5) * wild,
        put = (q, col, al, g) => {
          q.fillStyle = col;
          q.globalAlpha = al;
          q.beginPath();
          q.ellipse(
            x + Math.cos(t) * 0.055 * size,
            z + Math.sin(t) * 0.055 * size,
            0.088 * size + g,
            0.05 * size + g,
            t,
            0,
            7,
          );
          q.fill();
          q.beginPath();
          q.ellipse(
            x - Math.cos(t) * 0.085 * size,
            z - Math.sin(t) * 0.085 * size,
            0.056 * size + g,
            0.042 * size + g,
            t,
            0,
            7,
          );
          q.fill();
        };
      put(h, '#cacaca', 0.5 * deep, 0.035);
      put(h, '#404040', 0.85 * deep, 0);
      if (r() < 0.12) put(b, '#fff', 0.5, -0.01);
    }
    h.globalAlpha = b.globalAlpha = 1;
  }
  /** trodden all over: n footprints anywhere in a circle */
  trample(cx, cz, R, n, deep = 0.7) {
    for (let i = 0; i < n; i++) {
      const a = this.r() * 6.283,
        q = Math.sqrt(this.r()) * R,
        t = this.r() * 6.283,
        x = cx + Math.cos(a) * q,
        z = cz + Math.sin(a) * q;
      this.feet([x, z], [x + Math.cos(t) * 0.8, z + Math.sin(t) * 0.8], 0.1, deep);
    }
  }
  /** a line of kicked-up snow, or a hollow if the height is below 0 */
  ridge(pts, w, up) {
    const { h } = this;
    h.lineCap = 'round';
    h.strokeStyle = up > 0 ? '#fff' : '#000';
    for (const k of [1, 0.6, 0.3]) {
      h.lineWidth = w * k;
      h.globalAlpha = Math.abs(up) * 0.4;
      h.beginPath();
      pts.forEach((p, i) => (i ? h.lineTo(...p) : h.moveTo(...p)));
      h.stroke();
    }
    h.globalAlpha = 1;
  }
  /** hand it to the snow. slot 0 or 1 */
  done(slot = 0) {
    const c = this.h.canvas,
      W = c.width,
      H = c.height,
      A = this.h.getImageData(0, 0, W, H).data,
      B = this.b.getImageData(0, 0, W, H).data,
      o = new Uint8Array(W * H * 4),
      ht = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) ht[i] = A[i * 4] - clamp((B[i * 4] - 90) / 90) * 46;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x,
          k = i * 4,
          l = ht[y * W + Math.max(0, x - 1)],
          r = ht[y * W + Math.min(W - 1, x + 1)],
          u = ht[Math.max(0, y - 1) * W + x],
          d = ht[Math.min(H - 1, y + 1) * W + x];
        o[k] = clamp(128 + (r - l) * 0.9, 0, 255);
        o[k + 1] = clamp(128 + (d - u) * 0.9, 0, 255);
        o[k + 2] = clamp(A[k], 0, 255);
        o[k + 3] = B[k];
      }
    const t = new THREE.DataTexture(o, W, H);
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    G.track[slot].value?.dispose();
    G.track[slot].value = t;
    G.trackAt[slot].value.set(
      this.rect[0],
      this.rect[2],
      1 / (this.rect[1] - this.rect[0]),
      1 / (this.rect[3] - this.rect[2]),
    );
    G.trackOf[slot].value.set(...this.ground);
  }
}
/** on a cold clear day the frost in the air glitters: fine points round the camera that flash as they turn, brightest towards the sun */
export function glitter(scene, n = 700) {
  const p = new Float32Array(n * 3),
    g = new THREE.BufferGeometry();
  for (let i = 0; i < p.length; i++) p[i] = Math.random();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uT: G.time, uSun: G.sun },
    vertexShader: `uniform float uT; uniform vec3 uSun; varying float a;
      void main(){ vec3 box=vec3(15.,6.,15.), q=position*box+vec3(sin(uT*.21+position.y*40.)*.4+uT*.10,-uT*(.10+.10*position.x),cos(uT*.17+position.x*50.)*.4+uT*.06);
        vec3 w=cameraPosition+mod(q-cameraPosition,box)-box*.5; vec4 v=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*v; float d=-v.z;
        float f=pow(max(0.,sin(uT*(1.5+position.z*3.)+position.x*90.)),14.); vec3 e=normalize(w-cameraPosition);
        a=f*smoothstep(.6,1.6,d)*smoothstep(8.,4.5,d)*(.25+1.6*pow(max(dot(e,uSun),0.),3.)); gl_PointSize=clamp(16./max(d,.5),1.5,9.); }`,
    fragmentShader: `varying float a; void main(){ float r=length(gl_PointCoord-.5)*2.; float k=pow(max(0.,1.-r),2.5); if(k*a<.004) discard; gl_FragColor=vec4(vec3(2.6,2.5,2.3)*k*a,1.); }`,
  });
  const o = new THREE.Points(g, m);
  o.frustumCulled = false;
  o.renderOrder = 5;
  scene.add(o);
  return o;
}
