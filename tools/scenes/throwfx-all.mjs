// Several scenes in one browser, so they wait in the queue once.   SCENES=throwfx-aim,throwfx-tiers node tools/look.mjs tools/scenes/throwfx-all.mjs
export default async (o) => {
  const play = o.page.play;
  let started = false;
  // the game is loaded once. Every scene stands and aims for itself
  o.page.play = async () => {
    if (!started) await play.call(o.page);
    started = true;
  };
  for (const s of (process.env.SCENES || 'throwfx-aim').split(',')) {
    const t = Date.now();
    o.log('== ' + s);
    await (await import(`./${s}.mjs`)).default({ ...o, shot: (n) => o.shot(`${s}--${n}`) }).catch((e) => o.log('FAILED ' + s + ': ' + e.message)); // prettier-ignore
    o.log(`   ${((Date.now() - t) / 1000) | 0} s`);
  }
};
