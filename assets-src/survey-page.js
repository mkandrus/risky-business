// Pictures for a survey, taken in the running game. Start `node assets-src/survey.mjs serve 5296`, then in the page's console:
//   const m = await import('/review-boot.js'); await m.go('valparaiso', []);
//   await import('http://127.0.0.1:5296/s.js');
//   await pano('before-1', [[0, 0, 1], [6, 0, 5]])      one row per point, turning all the way round. Points are [x, y of the floor, z]
//   await shots('spots', [[x, y, z, tx, ty, tz], ...])  one picture per camera, looking at the second point
//   await cost()                                        how long a frame takes, from 5 fixed views
// Pictures go to previews/review/<name>.jpg in the worktree that serves the page.
const V = window.game.you.a.pos.constructor,
  R = () => window.game.R;
const send = async (c, name) => {
  const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82));
  await fetch('/shot/' + name, { method: 'POST', body: b });
  return name + ' ' + Math.round(b.size / 1024) + ' KB';
};
function sheet(n, cols, w, h, shoot) {
  const c = document.createElement('canvas');
  c.width = w * cols;
  c.height = h * Math.ceil(n / cols);
  const x = c.getContext('2d'),
    r = R(),
    keep = [r.cam.position.clone(), r.cam.quaternion.clone(), r.lens.fov, r.lens.fish];
  for (let i = 0; i < n; i++) {
    const label = shoot(i, r);
    r.render(0, null);
    const s = r.r.domElement,
      a = w / h,
      sw = Math.min(s.width, s.height * a),
      sh = sw / a,
      X = (i % cols) * w,
      Y = Math.floor(i / cols) * h;
    x.drawImage(s, (s.width - sw) / 2, (s.height - sh) / 2, sw, sh, X, Y, w, h);
    x.font = '12px sans-serif';
    x.fillStyle = '#000';
    x.fillRect(X, Y, 6 + label.length * 6.6, 16);
    x.fillStyle = '#fff';
    x.fillText(label, X + 3, Y + 12);
  }
  r.cam.position.copy(keep[0]);
  r.cam.quaternion.copy(keep[1]);
  r.setLens(keep[2], keep[3]);
  return c;
}
const sun = (x, z) => {
  const g = window.game;
  for (const k of g.kids) k.a.pos.y = -60; /* kids out of the pictures */
  g.R.sun.target.position.set(x, 0, z);
};
window.pano = (name, pts, { dirs = 6, w = 300, h = 200, fov = 62 } = {}) =>
  send(
    sheet(pts.length * dirs, dirs, w, h, (i, r) => {
      const p = pts[Math.floor(i / dirs)],
        a = ((i % dirs) / dirs) * Math.PI * 2;
      r.setLens(fov, 0);
      r.cam.position.set(p[0], p[1] + 1.6, p[2]);
      r.cam.lookAt(new V(p[0] + Math.sin(a), p[1] + 1.55, p[2] - Math.cos(a)));
      return i % dirs ? ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((i % dirs) / dirs) * 8)] : p.map((v) => +v.toFixed(1)).join(', ') + ' N';
    }),
    name,
  );
window.shots = (name, L, { cols = 3, w = 480, h = 300, fov = 60 } = {}) =>
  send(
    sheet(L.length, cols, w, h, (i, r) => {
      const q = L[i];
      r.setLens(q[6] || fov, 0);
      r.cam.position.set(q[0], q[1], q[2]);
      r.cam.lookAt(new V(q[3], q[4], q[5]));
      return String(i + 1);
    }),
    name,
  );
window.cost = (L = [[0, 1.6, 6, 0, 1.6, -7], [0, 1.6, -5, 0, 0, 20], [-8, 1.6, 0, 9, 1.6, 0], [8, 1.6, 0, -9, 1.6, 0], [7.6, 1, 8, 7.6, -5, 20]]) => {
  const r = R(),
    gl = r.r.getContext(),
    px = new Uint8Array(4),
    out = [];
  for (const q of L) {
    r.setLens(60, 0);
    r.cam.position.set(q[0], q[1], q[2]);
    r.cam.lookAt(new V(q[3], q[4], q[5]));
    const T = [];
    for (let i = 0; i < 24; i++) {
      const t = performance.now();
      r.render(0, null);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); /* wait for the graphics card */
      T.push(performance.now() - t);
    }
    out.push(+T.sort((a, b) => a - b)[12].toFixed(1));
  }
  return { ms: out, size: [r.r.domElement.width, r.r.domElement.height], tris: r.r.info.render.triangles };
};
export default 1;
