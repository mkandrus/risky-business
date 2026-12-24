// The quickest useful check: does it load, can you walk, wind up and throw, with no errors?
export default async ({ page, shot, log }) => {
  await page.play();
  await shot('smoke-start');
  await page.eval(`game.yaw=2.6; run(1, () => { game.keys = { KeyW: 1 } }); game.keys = {}; run(.3)`);
  await shot('smoke-walk');
  await page.eval(`game.press({ code: 'Act' }); run(.45)`);
  await shot('smoke-aim');
  await page.eval(`game.unpress({ code: 'Act' }); run(.35)`);
  await shot('smoke-fly');
  log(JSON.stringify(await page.eval(`({ st: game.you.st, pos: game.you.a.pos.toArray().map((v) => +v.toFixed(2)), fps: Math.round(game.R.fps) })`)));
};
