// How long a place takes to load and how fast it runs, and what the time goes to. Use a quiet computer.
//   node tools/look.mjs tools/scenes/speed.mjs --size 1920x1080 --url none      PLACE=snowhouse: another place as well
const top = (p, n = 14) => {
  const by = new Map(p.nodes.map((q) => [q.id, q])),
    self = new Map(),
    all = new Map();
  const up = new Map();
  for (const q of p.nodes) for (const c of q.children || []) up.set(c, q.id);
  let sum = 0;
  p.samples.forEach((id, i) => {
    const d = (p.timeDeltas[i + 1] || 0) / 1000,
      seen = new Set();
    const name = (q) =>
      `${q.callFrame.functionName || '(anonymous)'} ${q.callFrame.url.split('/').pop()}:${q.callFrame.lineNumber + 1}`;
    self.set(name(by.get(id)), (self.get(name(by.get(id))) || 0) + d);
    sum += d;
    for (let q = id; q; q = up.get(q)) {
      const k = name(by.get(q));
      if (!seen.has(k)) all.set(k, (all.get(k) || 0) + d);
      seen.add(k);
    }
  });
  const rows = (m) =>
    [...m]
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([k, v]) => `     ${v.toFixed(0).padStart(6)} ms  ${k}`)
      .join('\n');
  return `  by itself, of ${sum.toFixed(0)} ms\n${rows(self)}\n  with everything it calls\n${rows(all)}`;
};
export default async ({ page, log, shot }) => {
  await page.send('Profiler.enable');
  await page.send('Profiler.setSamplingInterval', { interval: 1000 });
  const film = async (f) => {
    await page.send('Profiler.start');
    await f();
    return top((await page.send('Profiler.stop')).profile);
  };
  const run = (s) =>
    page.eval(`new Promise((ok) => { const d = []; let a = performance.now(), end = a + ${s * 1000};
      const f = (t) => { const n = performance.now(); d.push(n - a); a = n; if (n < end) requestAnimationFrame(f);
        else { d.sort((p, q) => p - q); const at = (k) => +d[Math.floor(d.length * k)].toFixed(1);
          ok('frame ' + at(.5) + ' ms, 95%: ' + at(.95) + ', worst ' + at(.999) + ', ' + Math.round(d.length / ${s}) + ' a second, picture size ' + game.R.scale) } };
      requestAnimationFrame(f) })`);
  let t = Date.now();
  const load = await film(async () => {
    await page.goto('/');
    await page.until('!!window.game && document.querySelector("#load")?.classList.contains("gone")');
  });
  log(`first load, nothing kept from before: ${((Date.now() - t) / 1000).toFixed(1)} s\n${load}`);
  await page.play();
  log('standing: ' + (await run(6)));
  await page.eval(`game.keys = { KeyW: 1 }`);
  log('running: ' + (await run(6)));
  await page.eval(`game.keys = {}`);
  const play = await film(async () => log('standing, filmed: ' + (await run(5))));
  log(play);
  await shot('speed');
  if (process.env.PLACE) {
    t = Date.now();
    const trip = await film(() => page.eval(`game.travel('${process.env.PLACE}').then(() => 1)`));
    log(`to ${process.env.PLACE}: ${((Date.now() - t) / 1000).toFixed(1)} s\n${trip}`);
    log('there: ' + (await run(6)));
    t = Date.now();
    const back = await film(() => page.eval(`game.travel('valparaiso').then(() => 1)`));
    log(`back to valparaiso: ${((Date.now() - t) / 1000).toFixed(1)} s\n${back}`);
  }
};
