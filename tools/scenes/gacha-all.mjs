// Every check of the pull in one browser, one after the other. One that breaks does not stop the rest.
//   node tools/look.mjs tools/scenes/gacha-all.mjs --out previews/swarm/gacha/all
// look.mjs stops after 4 minutes, so take it in three: RUN=0,1,2,6,7 then RUN=3 then RUN=4,5
const RUNS = [
  ['smoke'],
  ['gacha-ink'],
  ['gacha-calls'],
  ['gacha', { PART: 'coin,squeeze,show,calm', EVERY: '0.75' }],
  ['gacha', { ONLY: 'onigiri,eyeball,kitsune', MANY: '1', PART: 'ladder,show,calm', EVERY: '0.6' }],
  ['gacha', { ONLY: 'whale', MANY: '', PART: 'show,calm', EVERY: '0.75' }],
  ['gacha-play'],
  ['gacha-sound'],
];
export default async (o) => {
  const only = process.env.RUN?.split(',').map(Number);
  for (const [name, env = {}] of only ? only.map((i) => RUNS[i]) : RUNS) {
    Object.assign(process.env, env);
    o.log(`== ${name} ${Object.values(env).join(' ')}`);
    try {
      await o.page.goto('/');
      const scene = (await import(`./${name}.mjs`)).default;
      await scene({ ...o, shot: (n) => o.shot(`${name}-${n}`) });
    } catch (e) {
      o.log(`FAILED ${name}: ${e.message}`);
      process.exitCode = 1;
    }
  }
};
