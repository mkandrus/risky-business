// The balls of 2015: what the other half of the team drew, next to ours. Theirs is read out of git (origin/main), not kept here.
//   node tools/look.mjs tools/scenes/balls-2015.mjs --url none --size 1440x480 --out previews/look/balls-2015
//   ONLY=grid,bear to look at a few. Pictures: old, new, turned (the other side, in the shade), small (13 pixels across)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { boot } from './balls.mjs';
export default async ({ page, shot, log }) => {
  const src = execFileSync('git', ['show', 'origin/main:game/js/ball.js'], { encoding: 'utf8' });
  await boot(page);
  const ids = await page.eval(
    async (src, only) => {
      const { R, THREE, K } = window;
      // their shader leaves the light as it is and lets their renderer finish it. Here it does that itself
      const own = src
        .replace(/'\.\/(\w+)\.js'/g, (m, f) => `'${location.origin}/js/${f}.js'`)
        .replace('o=vec4(c,1.);', 'c=1.-exp(-c*1.15); o=vec4(pow(c,vec3(1./2.2)),1.);');
      const old = await import(URL.createObjectURL(new Blob([own], { type: 'text/javascript' })));
      const env = new THREE.WebGLCubeRenderTarget(128, {
          type: THREE.HalfFloatType,
          generateMipmaps: true,
          minFilter: THREE.LinearMipmapLinearFilter,
        }),
        sky = new THREE.Scene();
      sky.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(50, 32, 24),
          new THREE.ShaderMaterial({
            side: THREE.BackSide,
            vertexShader:
              'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader:
              'varying vec3 v; void main(){ float y=normalize(v).y; vec3 c=mix(vec3(.42,.36,.30),vec3(.55,.68,.85),smoothstep(-.12,.10,y)); gl_FragColor=vec4(mix(c,vec3(.30,.48,.85),smoothstep(.1,.9,y)),1.); }',
          }),
        ),
      );
      new THREE.CubeCamera(0.1, 100, env).update(R.r, sky);
      const has = (n) => K.BALLS.find((b) => b.names?.includes(n)),
        list = old.INSPO_BALLS.map((o) => ({ o, e: has(o.name) })).filter(
          (q) => q.e && (!only || only.includes(q.e.id)),
        );
      window.pair = { old, env, list };
      return list.map((q) => `${q.e.id}: ${q.o.name}`);
    },
    src,
    process.env.ONLY?.split(',') || null,
  );
  log(JSON.stringify(ids));
  const draw = async (what, cols, o = {}) =>
    page.eval(
      (what, cols, o) => {
        const { R, THREE, L, O, G, pair } = window,
          { old, env } = pair,
          list = o.balls ? o.balls.map((b) => ({ b })) : o.ids ? o.ids.map((id) => ({ e: { id } })) : pair.list;
        for (const c of [...R.scene.children]) if (![R.sun, R.sun.target, R.cubeCam].includes(c)) R.scene.remove(c);
        const D = 60,
          fov = 4,
          H = 2 * D * Math.tan((fov * Math.PI) / 360),
          W = (H * innerWidth) / innerHeight,
          rows = Math.ceil(list.length / cols),
          cell = Math.min(W / cols, H / rows);
        R.setLens(fov, 0);
        R.cam.position.set(0, 0, D);
        R.cam.lookAt(0, 0, 0);
        R.cam.updateMatrixWorld();
        const sc = what === 'old' ? new THREE.Scene() : R.scene;
        sc.background = new THREE.Color('#5b6b52');
        if (what === 'old') sc.background = new THREE.Color().setRGB(0.36, 0.42, 0.32);
        const ms = list.map(({ o: d, e, b }, i) => {
          const m =
            what === 'old'
              ? new old.BallMesh({ cube: env }, b || old.makeInspoBall(d))
              : new L.BallMesh(R, b || O.makeBall(e.id, { seed: o.seed ?? 137 }));
          m.noGrow = true;
          m.position.set(
            ((i % cols) - (cols - 1) / 2) * (W / cols),
            -(Math.floor(i / cols) - (rows - 1) / 2) * (H / rows),
            0,
          );
          m.scale.setScalar(o.px ? (o.px / 2 / innerHeight) * H : cell * 0.42);
          m.rotation.set(o.rx ?? 0.1, o.ry ?? -0.25, 0.04);
          m.t0 = 2.2;
          if (what !== 'old') (m.uniforms.uVis.value = o.vis ?? 1), (m.aura.on = false), (m.aura.visible = false);
          sc.add(m);
          return m;
        });
        for (let i = 0; i < 2; i++) {
          for (const m of ms) m.frame(1 / 60, R.cam, R.H || innerHeight);
          if (what !== 'old') R.render(1 / 60, null);
        }
        if (what === 'old') {
          G.sunCol.value.setRGB(1.9, 1.75, 1.5);
          R.r.setRenderTarget(null);
          R.r.setViewport(0, 0, innerWidth, innerHeight);
          R.r.clear();
          R.r.render(sc, R.cam);
          G.sunCol.value.setRGB(1.4, 1.3, 1.15);
        }
        R.r.getContext().finish();
      },
      what,
      cols,
      o,
    );
  // every kind there is, small, on four sides: which two could be taken for each other? ALL=1
  if (process.env.ALL) {
    const all = await page.eval(() => window.K.BALLS.map((b) => b.id));
    log('ALL ' + all.join(','));
    await draw('new', 11, { ids: all });
    await shot('all');
    for (let i = 0; i < 4; i++) {
      await draw('new', 11, { ids: all, px: 13, ry: -0.25 + i * 1.57, rx: 0.1 + i * 0.3 });
      await shot(`all13-${i}`);
    }
    return;
  }
  // a save from their version, opened in ours: every kind, face and colour, theirs next to ours. SAVED=1
  if (process.env.SAVED) {
    const { save } = JSON.parse(readFileSync(new URL('../../assets-src/fixtures/save-9ad840c.json', import.meta.url))),
      seen = new Set(),
      balls = save.balls.filter((b, i) => {
        const k = [
          b.kind,
          b.col,
          i < 24 ? i : (b.seed % 997) / 997 < 0.33 ? 0 : (b.seed % 997) / 997 < 0.6 ? 1 : 2,
        ].join();
        return i < 24 || (!seen.has(b.kind + b.col + k) && i < 96 && seen.add(b.kind + b.col + k));
      });
    for (let i = 0; i * 33 < balls.length; i++) {
      const o = { balls: balls.slice(i * 33, i * 33 + 33) };
      log(i, o.balls.map((b) => b.kind).join(' '));
      await draw('new', 11, o);
      await shot(`saved-ours-${i}`);
      await draw('old', 11, o);
      await shot(`saved-theirs-${i}`);
    }
    await draw('new', 6, { ids: ['melon', 'stitch', 'window', 'slice', 'denim', 'rosewindow'] });
    await shot('kept');
    return;
  }
  const cols = Math.min(6, ids.length);
  await draw('new', cols);
  await shot('new');
  await draw('new', cols, { ry: 2.2, rx: -0.35, vis: 0 });
  await shot('turned');
  await draw('new', cols, { px: 13 });
  await shot('small');
  await draw('old', cols);
  await shot('old');
  // the ones that could be taken for each other: ours, theirs, ours, theirs
  const ids2 = [
    'slice',
    'rind',
    'denim',
    'miniball',
    'fuzz',
    'greentennis',
    'rosewindow',
    'puzzle',
    'coralcore',
    'neonblocks',
    'monday',
    'heart',
  ];
  if (!process.env.ONLY || process.env.TWINS) {
    await draw('new', 6, { ids: ids2 });
    await shot('twins');
    await draw('new', 6, { ids: ids2, px: 13 });
    await shot('twins-small');
    // the plain side of a face, seven steps of one turn: does it still look as if it spins?
    for (let i = 0; i < 7; i++)
      for (const px of [0, 26]) {
        await draw('new', 5, {
          ids: ['pinksmile', 'biggrin', 'bugeyes', 'skull', 'heart'],
          ry: 1.5 + i * 0.5,
          rx: 0.2,
          px,
        });
        await shot(`spin${px}-${i}`);
      }
  }
};
