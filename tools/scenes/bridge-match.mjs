// A match against Juno, and moving about: everybody finishes their turns, nobody sinks or sticks.
export default async ({ page, shot, log }) => {
  await page.play();
  const j = async (n, c) => log(n + ': ' + JSON.stringify(await page.eval(c)));
  await j('run and jump', `(()=>{ game.you.a.pos.set(0,0,1); game.yaw=0; run(.2); let top=0,v=0; run(1.2,i=>{game.keys={KeyW:1}; if(i===30) game.press({code:'ShiftLeft'}); top=Math.max(top,game.you.a.pos.y); v=Math.max(v,game.you.a.speed)}); game.keys={}; run(.6); return {top:+top.toFixed(2), v:+v.toFixed(2), pos:game.you.a.pos.toArray().map(v=>+v.toFixed(2))} })()`);
  await j('match', `(()=>{ game.you.a.pos.set(0,0,1); game.startMatch([game.juno]); run(3); return playMatch(4,[2]) })()`);
  await shot('bridge-match');
};
