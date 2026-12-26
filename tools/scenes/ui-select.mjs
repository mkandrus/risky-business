// The select screen on the first start, flicked through with real keys, a click and a pick, and the signature meter in the street.
//   node tools/look.mjs tools/scenes/ui-select.mjs --out previews/look/select
export default async ({ page, shot, wait, log }) => {
  const key = async (k, code = k, vk = { Enter: 13, ArrowDown: 40, ArrowUp: 38, Escape: 27 }[k]) => {
    const q = { key: k, code, windowsVirtualKeyCode: vk };
    await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...q, ...(k === 'Enter' && { type: 'keyDown', text: '\r' }) }); // prettier-ignore
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...q });
  };
  let bad = 0;
  const ok = async (name, code) => {
    let v = false;
    for (let i = 0; i < 20 && !(v = await page.eval(code).catch(() => false)); i++) await wait(150);
    if (!v) bad++;
    log(`${v ? 'ok  ' : 'BAD '} ${name}`);
  };
  await page.until('!!window.game && document.querySelector("#load")?.classList.contains("gone")');
  await page.eval(`game.persist=()=>{}; game.save.who=undefined`);
  await key('Enter');
  await ok('Play opens the select screen the first time', `!!document.querySelector('.pick') && !!game.stage`);
  await ok('no way back on the first start', `!document.querySelector('.pick [data-back]')`);
  await ok('by name, starting on the first', `[...document.querySelectorAll('.names button')].map(b=>b.dataset.who.slice(1)).join(' ')==='04 15 16 08 14 02 12 10 09 11 01 07 13 06 05 03' && game.stage.figure?.person.id==='p04'`); // prettier-ignore
  await wait(1800);
  await shot('select-1');
  await key('ArrowDown');
  await ok(
    'everybody has a face',
    `document.querySelectorAll('.face.drawn').length===document.querySelectorAll('.pick .names li').length`,
  );
  await ok('down: the next person, body and page', `game.stage.figure?.person.id==='p08' && document.querySelector('.names [aria-current=true]').dataset.who==='p08'`); // prettier-ignore
  await wait(1100);
  await shot('select-2');
  const t = await page.eval(
    `(()=>{ const L=[]; const r=[...document.querySelectorAll('.names button')]; for(let n=0;n<3;n++) for(const b of r){ const t=performance.now(); b.focus(); game.frame(1/60); L.push(performance.now()-t) } return L.map(v=>+v.toFixed(1)) })()`,
  );
  log('ms for each swap, three times through everybody: ' + t.join(' '));
  await key('ArrowUp');
  await ok(
    'up: back one, body and page',
    `game.stage.figure?.person.id===document.querySelector('.names [aria-current=true]').dataset.who`,
  );
  await page.eval(`document.querySelector('.names [data-who=p05]').focus()`);
  await ok('somebody else by name', `game.stage.figure?.person.id==='p05'`);
  await key('Enter');
  await wait(420);
  await shot('select-picked');
  await ok('Enter picks, and the game starts', `!game.stage && game.mode==='play' && game.save.who==='p05' && game.you.who.id==='p05' && document.querySelector('#sheet').hidden`); // prettier-ignore
  await ok('nobody in the street is you', `!game.kids.slice(1).some(k=>k.who===game.you.who)`);
  await page.eval(`(async()=>{ await import('/autoplay.js'); game.save.tut=1; game.tut=0; })()`);
  await page.eval(`game.ui.signature?.(0.55, 'Zip', '#f7a63f')`);
  await wait(1500);
  await shot('street-meter-half');
  await page.eval(`game.ui.signature?.(1, 'Zip', '#f7a63f')`);
  await wait(500);
  await shot('street-meter-full');
  await page.eval(`game.journal()`);
  await ok(
    'the bag has a door to it',
    `[...document.querySelectorAll('[data-door]')].some(b=>b.textContent==='Character')`,
  );
  await page.eval(`[...document.querySelectorAll('[data-door]')].find(b=>b.textContent==='Character').click()`);
  await ok('from the bag there is a way back', `!!document.querySelector('.pick [data-back]')`);
  await key('ArrowDown');
  await key('Escape');
  await ok('Escape leaves everything as it was', `!game.stage && game.you.who.id==='p05' && game.mode==='play'`);
  log(bad ? `${bad} WRONG` : 'every check passed');
  if (bad) process.exitCode = 1;
};
