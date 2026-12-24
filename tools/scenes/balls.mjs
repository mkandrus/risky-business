// Every ball, close up and at play distance, through the game's own final picture. No town is loaded, so it is quick.
//   node tools/look.mjs tools/scenes/balls.mjs --url none --size 1440x900 --out previews/look/balls
//   ONLY=koi,whale to look at a few, big. SHEET=play for the distance sheet only
export const boot = async (page) => {
  await page.goto('/dev/balls.html');
  await page.until('window.ready');
};
export default async ({ page, shot, log }) => {
  await boot(page);
  const only = (process.env.ONLY || '').split(',').filter(Boolean);
  const sheet = async (name, ids, cols, o = {}) => {
    log(
      JSON.stringify(
        await page.eval(
          async (ids, cols, o) => {
            const { R, THREE, L, K, O } = window;
            for (const c of [...R.scene.children]) if (![R.sun, R.sun.target, R.cubeCam].includes(c)) R.scene.remove(c);
            const all = ids.map((q) => {
              const [id, v] = q.split(':');
              return id.startsWith('old-')
                ? {
                    kind: id.slice(4),
                    trait: 'true',
                    seed: 41,
                    col: ['#ff3d6e', '#ffd23f', '#e8fbff'],
                    scuffs: [],
                    bond: 0,
                  }
                : {
                    ...O.makeBall(id, {
                      seed: o.seed ?? 137,
                      col: K.BY[id].look.cols[(+v || 0) % K.BY[id].look.cols.length],
                    }),
                  };
            });
            const rows = Math.ceil(all.length / cols),
              W = innerWidth,
              H = innerHeight,
              asp = W / H;
            R.scene.background =
              new THREE.Color(o.bg || '#5b6b52').convertSRGBToLinear?.() || new THREE.Color(o.bg || '#5b6b52');
            const fov = 12,
              D = 20,
              h = 2 * D * Math.tan((fov * Math.PI) / 360),
              cell = Math.min((h * asp) / cols, h / rows);
            R.setLens(fov, 0);
            R.cam.position.set(0, 0, D);
            R.cam.lookAt(0, 0, 0);
            R.cam.updateMatrixWorld();
            R.cam.updateProjectionMatrix();
            const t0 = performance.now(),
              lab = document.querySelector('#lab');
            lab.innerHTML = '';
            const ms = all.map((d, i) => {
              const m = new L.BallMesh(R, d),
                c = i % cols,
                r = Math.floor(i / cols);
              m.noGrow = true;
              const row = Math.min(cols, all.length - r * cols);
              m.position.set(
                (c - (row - 1) / 2) * cell * ((h * asp) / cols / cell),
                -(r - (rows - 1) / 2) * (h / rows) + cell * 0.05,
                0,
              );
              m.scale.setScalar(cell * (o.k || 0.36));
              m.rotation.set(o.rx ?? 0.1, o.ry ?? -0.25, 0.04);
              m.t0 = o.t ?? 2.2;
              if (o.scuff) {
                d.scuffs = Array.from({ length: 14 }, (_, i) => ({
                  p: [Math.sin(i * 2.4) * 0.7, Math.cos(i * 1.7) * 0.7, 0.7].map(
                    (v) => v / Math.hypot(Math.sin(i * 2.4) * 0.7, Math.cos(i * 1.7) * 0.7, 0.7),
                  ),
                  r: 0.16 + (i % 4) * 0.05,
                  s: 'x',
                }));
                m.scars();
              }
              m.uniforms.uVis.value = o.vis ?? 1;
              R.scene.add(m);
              if (!o.bare) {
                R.cam.updateMatrixWorld();
                R.cam.matrixWorldInverse.copy(R.cam.matrixWorld).invert();
                const p = m.position
                    .clone()
                    .add(new THREE.Vector3(0, -cell * 0.46, 0))
                    .project(R.cam),
                  e = document.createElement('div');
                e.textContent = d.trait === 'own' ? K.BY[d.kind].name : d.kind;
                e.style.cssText =
                  'position:fixed;transform:translate(-50%,-50%);font:700 13px Zen Kaku Gothic New,sans-serif;color:#fff1d6;white-space:nowrap;left:' +
                  (p.x * 0.5 + 0.5) * W +
                  'px;top:' +
                  (0.5 - p.y * 0.5) * H +
                  'px';
                lab.append(e);
              }
              return m;
            });
            for (let i = 0; i < 2; i++) {
              for (const m of ms) m.frame(1 / 60, R.cam, R.H);
              R.render(1 / 60, null);
            }
            const gl = R.r.getContext();
            gl.finish();
            return { n: ms.length, ms: Math.round(performance.now() - t0) };
          },
          ids,
          cols,
          o,
        ),
      ),
      name,
    );
    await shot(name);
  };
  if (only.length) {
    const cols = only.length > 4 ? Math.ceil(only.length / 2) : only.length;
    await sheet('only-a', only, cols, { k: 0.42 });
    if (!process.env.ONE) await sheet('only-b', only, cols, { k: 0.42, t: 7.9, ry: 0.9, rx: -0.3, vis: 0 });
    return;
  }
  const by = await page.eval(
    'Object.fromEntries(K.RARITIES.map((r) => [r.id, K.BALLS.filter((b) => b.rarity === r.id).map((b) => b.id)]))',
  );
  await sheet('balls-common', by.common, 5);
  await sheet('balls-uncommon', by.uncommon, 5);
  await sheet('balls-rare', by.rare, 4);
  await sheet('balls-epic', by.epic, 3);
  await sheet('balls-legendary', by.legendary, 3);
  if (process.env.MORE) {
    await sheet(
      'balls-old',
      [
        'old-swirl',
        'old-cloud',
        'old-glitter',
        'old-confetti',
        'old-cateye',
        'old-planet',
        'old-half',
        'old-eyeball',
        'old-galaxy',
      ],
      5,
    );
    await sheet(
      'balls-worn',
      ['jawbreaker', 'halfhalf', 'denim', 'monday', 'cateye', 'mended', 'eyeball', 'rosewindow', 'koi', 'planet'],
      5,
      { scuff: 1 },
    );
    await sheet('balls-shade', Object.values(by).flat(), 9, { vis: 0 });
  }
  if (process.env.SHEET) await sheet('balls-all', Object.values(by).flat(), 9);
};
