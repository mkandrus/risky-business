// The biggest Text size with "reduce motion" on: does anything run off the screen or into something else?
export default async ({ page, shot, wait, log }) => {
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page.play();
  const over = async (n) => {
    await wait(300);
    await shot(n);
    // text that is cut off sideways, or buttons past the edge of the screen with no way to scroll to them
    const r = await page.eval(
      `[...document.querySelectorAll('#ui button,#ui p,#ui b,#ui h2,#ui h3,#ui label,#ui dt')].filter(e=>e.offsetParent&&getComputedStyle(e).opacity!=='0').filter(e=>{const q=e.getBoundingClientRect(); return q.width&&(q.right>innerWidth+2||q.left<-2||(e.scrollWidth>e.clientWidth+3&&getComputedStyle(e).overflow==='hidden'))}).map(e=>e.textContent.trim().slice(0,40))`,
    );
    log(`${r.length ? 'LOOK' : 'ok  '} ${n} ${r.join(' | ')}`);
  };
  await page.eval(
    `(async()=>{ const B=await import('/js/ui/bag.js'); game.quietUnlock=1; game.save.text=B.SIZES.at(-1)[0]; B.textSize(game.save); run(1) })()`,
  );
  log('motion: ' + (await page.eval(`getComputedStyle(document.querySelector('#say')).transitionDuration`)));
  await over('50-play');
  await page.eval(`game.press({code:'KeyC'}); game.call.hits.push('mural','lamp'); game.call.back=true; run(.2)`);
  await over('51-call');
  await page.eval(`game.press({code:'KeyC'}); game.call=game.you.call=null; run(.2); game.press({code:'KeyJ'})`);
  for (const p of ['balls', 'places', 'dares', 'settings', 'controls']) {
    await page.eval(`document.querySelector('[data-tab=${p}]').click()`);
    await over('52-bag-' + p);
  }
  await page.eval(
    `(async()=>{ const LB=await import('/js/ui/lobby.js'); LB.rooms({act:{}}).draw(game.ui, LB.sampleRoom()) })()`,
  );
  await over('53-room');
  await page.eval(`(async()=>{ const WD=await import('/js/ui/wardrobe.js'); WD.openWardrobe(game.ui,{}) })()`);
  await over('54-you');
};
