// Every other place still loads, and you can walk and throw in it.  TOWNS=snowhouse for only that one
export default async ({ page, shot, log }) => {
  await page.play();
  for (const t of (process.env.TOWNS || 'bangkok,perugia,chapel').split(',')) {
    await page.eval(`(async()=>{ await game.travel('${t}'); await loaded(40000); game.persist=()=>{}; run(.5) })()`);
    log(t + ': ' + JSON.stringify(await page.eval(`(()=>{ if(!game.you.data) game.you.equip(game.save.balls.at(-1)); const a=game.you.a.pos.toArray(); run(.8,()=>{game.keys={KeyW:1}}); game.keys={}; run(.4); const b=game.you.a.pos.toArray(); game.press({code:'Act'}); run(.5); game.unpress({code:'Act'}); run(.4); return { moved:+Math.hypot(b[0]-a[0],b[2]-a[2]).toFixed(1), y:+b[1].toFixed(2), st:game.you.st, hits:game.you.judge?.events.length } })()`)));
    await shot('town-' + t);
  }
};
