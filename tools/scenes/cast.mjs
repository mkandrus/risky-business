// All fourteen in the street, in the game's own light: does everybody load and stand right, and how many triangles are they?
//   node tools/look.mjs tools/scenes/cast.mjs --size 1600x900 --out previews/look
import { POSES } from '../body/poses.js';
const ids = Array.from({ length: 14 }, (_, i) => 'p' + String(i + 1).padStart(2, '0')),
  GROUPS = { a: ids.slice(0, 5), b: ids.slice(5, 10), c: ids.slice(10), big: ['p09', 'p06', 'p12', 'p07', 'p14'] };
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(`(async () => {
    const B = await import('/js/body/body.js'), R = game.R, P = ${JSON.stringify(POSES)};
    await B.bodyReady;
    R.real ||= R.render.bind(R); R.render = () => {}; R.scale = 1; R.size(); document.querySelector('#ui').style.display = 'none';
    for (const k of game.kids) k.a.pos.set(60, 0, 60), (k.a.root || k.a.group || {}).visible = false;
    window.cast = {};
    for (const id of ${JSON.stringify(ids)}) {
      const b = (cast[id] = B.makeBody((await import('/js/cast/' + id + '.js')).default.look)), at = b.bones.by.hips.position.clone(), p = P.stand;
      for (const o of b.bones.list) o.quaternion.set(...(p[o.name] || [0, 0, 0, 1]));
      if (p.at) b.bones.by.hips.position.set(at.x + p.at[0], at.y + p.at[1] * (at.y / .97), at.z + p.at[2]);
    }
    window.line = (names, yaw) => {
      for (const id in cast) R.scene.remove(cast[id].root);
      names.forEach((id, i) => { const r = cast[id].root; r.position.set((i - (names.length - 1) / 2) * .92, 0, -1.6); r.rotation.y = yaw; R.scene.add(r); });
      R.setLens(34, 0); R.cam.position.set(0, 1.3, 2.6); R.cam.lookAt(0, .98, -1.6);
      for (let i = 0; i < 4; i++) R.real(.016, null);
    };
  })()`);
  for (const g in GROUPS) {
    await page.eval(`line(${JSON.stringify(GROUPS[g])}, ${g === 'big' ? -0.45 : 0})`);
    await shot('cast-' + g);
  }
  log(
    await page.eval(
      `Object.entries(cast).map(([id, b]) => { let n = 0; b.root.traverse((m) => { if (m.isSkinnedMesh && m.geometry.index) n += m.geometry.index.count / 3; }); return id + ' ' + n; }).join(', ')`,
    ),
  );
};
