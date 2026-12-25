// Everybody on the select screen, one picture each.   ONLY=1,7 for some of them; PICKED=1 for the throw after picking
//   node tools/look.mjs tools/scenes/ui-people.mjs --out previews/look/people [--size 390x844]
export default async ({ page, shot, wait, log }) => {
  await page.until('!!window.game && document.querySelector("#load")?.classList.contains("gone")');
  await page.eval(`game.persist=()=>{}; game.save.who=undefined; document.querySelector('#go').click()`);
  await page.until('document.querySelectorAll(".face.drawn").length===document.querySelectorAll(".pick .names li").length && document.querySelectorAll(".face.drawn").length>0', 60000);
  const only = process.env.ONLY?.split(',').map(Number);
  for (let i = 1; i <= 14; i++) {
    if (!only || only.includes(i)) {
      await wait(900);
      await shot('p' + String(i).padStart(2, '0'));
    }
    if (i < 14) await page.eval(`document.querySelector('.pick').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true}))`); // prettier-ignore
  }
  if (!process.env.PICKED) return;
  await page.eval(`document.querySelector('.pickme').click()`);
  await wait(250);
  await shot('wind');
  await wait(400);
  await shot('throw');
  await wait(2500);
  await shot('street');
  log(await page.eval(`game.you.who.id + ' ' + game.mode`));
};
