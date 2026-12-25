// Twenty forced quality changes: is any frame black at the moment it would be shown?
export default async ({ page, log }) => {
  await page.play();
  log(
    await page.eval(`(async () => {
      const R = game.R, f = (R.real ||= R.render.bind(R)), c = document.createElement('canvas'); c.width = 64; c.height = 36; R.render = () => {};
      const x = c.getContext('2d', { willReadFrequently: true }), seen = [], sizes = new Set(); let changes = 0, was = R.scale;
      for (let i = 0; i < 400 && changes < 20; i++) {
        R.settled = false; R.fps = R.scale > 0.75 ? 20 : R.scale < 0.6 ? 90 : R.fps; R.adapt = 9; f(0.02, game.focusBall);
        if (R.scale !== was) { changes++; was = R.scale; }
        x.drawImage(R.r.domElement, 0, 0, 64, 36); const d = x.getImageData(0, 0, 64, 36).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += d[k] + d[k + 1] + d[k + 2];
        seen.push(s / (64 * 36 * 3)); sizes.add(R.W + 'x' + R.H); await new Promise((r) => setTimeout(r, 5));
      }
      R.render = f; return changes + ' quality changes, ' + seen.length + ' frames, ' + sizes.size + ' sizes, black frames: ' + seen.filter((v) => v < 4).length + ', darkest frame ' + Math.min(...seen).toFixed(1); })()`),
  );
};
