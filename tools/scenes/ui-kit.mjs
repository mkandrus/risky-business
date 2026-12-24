// The kit page, top to bottom.  node tools/look.mjs tools/scenes/ui-kit.mjs --url /ui/kit.html
export default async ({ page, shot, wait, size }) => {
  await page.until('window.ready');
  await wait(600);
  const h = await page.eval('document.documentElement.scrollHeight');
  for (let y = 0, i = 0; y < h - 40 && i < 12; y += size[1] - 60, i++) {
    await page.eval(`scrollTo(0,${y})`);
    await wait(120);
    await shot('kit-' + String(i).padStart(2, '0'));
  }
};
