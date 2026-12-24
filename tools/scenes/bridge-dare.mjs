// A dare run by the buttons, and a scout who finds a shot.
export default async ({ page, log }) => {
  await page.play();
  const j = async (n, c) => log(n + ': ' + JSON.stringify(await page.eval(c)).slice(0, 900));
  await j('dare run', `(()=>{ game.you.a.pos.set(0,0,1); run(.5); return dareRun({max:3}) })()`);
};
