// Every menu with real key presses from the browser itself, not made-up events: can you get everywhere without a mouse?
// Prints one line per check and fails if any is wrong.   node tools/look.mjs tools/scenes/ui-keys.mjs
// PART=game or PART=rooms in the environment does half of it, for a busy computer.
export default async ({ page, shot, wait, log }) => {
  const VK = {
    Enter: 13,
    Escape: 27,
    ' ': 32,
    ArrowLeft: 37,
    ArrowUp: 38,
    ArrowRight: 39,
    ArrowDown: 40,
    Tab: 9,
    Backspace: 8,
    Shift: 16,
  };
  const key = async (k, n = 1) => {
    const code = k === ' ' ? 'Space' : /^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : /^\d$/.test(k) ? 'Digit' + k : k,
      q = { key: k, code, windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0) },
      text = k === 'Enter' ? '\r' : k.length === 1 ? k : undefined;
    while (n--) {
      await page.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', ...q, text });
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...q });
      await wait(40);
    }
  };
  let bad = 0;
  const ok = async (name, code) => {
    let v = false;
    try {
      for (let i = 0; i < 12 && !(v = await page.eval(code)); i++) await wait(150);
    } catch (e) {
      v = false;
      log(String(e).slice(0, 200));
    }
    if (!v) bad++;
    log(
      `${v ? 'ok  ' : 'BAD '} ${name}${v ? '' : '   focus: ' + (await page.eval('document.activeElement?.outerHTML.slice(0,120)'))}`,
    );
    if (!v) await shot('bad-' + name.replace(/\W+/g, '-').slice(0, 40));
  };
  const focus = 'document.activeElement';
  // reach every stop on a screen with arrows alone
  const reach = async (name) => {
    const r =
      await page.eval(`(async()=>{ const N=await import('/js/ui/nav.js'), R=document.querySelector('#sheet'), L=N.stops(R), seen=new Set(), was=document.activeElement;
      const Q=[L[0]]; seen.add(L[0]);
      while(Q.length){ const a=Q.shift(); for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){ if(a.type==='range'&&d[0]) continue; a.focus({preventScroll:true}); const b=N.move(R,...d); if(b&&!seen.has(b)){seen.add(b);Q.push(b)} } }
      was?.focus?.(); return {n:L.length, miss:L.filter(e=>!seen.has(e)).map(e=>(e.getAttribute('aria-label')||e.textContent||e.type).trim().slice(0,30))} })()`);
    if (r.miss.length) bad++;
    log(
      `${r.miss.length ? 'BAD ' : 'ok  '} arrows reach all ${r.n} things on: ${name}${r.miss.length ? '  MISSED ' + r.miss.join(', ') : ''}`,
    );
  };
  await page.until('!!window.game && document.querySelector("#load")?.classList.contains("gone")');
  await page.eval(`(async()=>{ await import('/autoplay.js'); game.persist=()=>{}; game.quietUnlock=1 })()`);
  if (process.env.PART !== 'rooms') {
    await ok('title: start has the focus', `${focus}.id==='go'`);
    await reach('title');
    await key('Enter');
    await ok('title: Enter starts', `game.mode==='play' && !game.ui.open`);
    await page.eval(
      `(()=>{ const D=game.world.disp.position; game.save.coins=3; game.you.a.pos.set(D.x-1.1,0,D.z); run(.2); game.press({code:'KeyE'}); const P=game.pull; game.keys={}; for(let t=0;t<900 && !document.querySelector('#nm');t++){ if(P.phase==='coins') P.push||=.1; game.keys=/crank|squeeze/.test(P.phase)?{KeyE:1}:{}; run(.1) } game.keys={}; run(.5) })()`,
    );
    await ok('machine: the name box is ready to type in', `${focus}.id==='nm'`);
    await reach('naming');
    for (const c of 'plum') await key(c);
    await ok(
      'naming: letters land in the box, not the game',
      `document.querySelector('#nm').value.toLowerCase()==='plum' || document.querySelector('#nm').value`,
    );
    await key('Enter');
    await page.eval(`for(let i=0;i<60 && game.pull.on;i++) run(.1)`);
    await ok('naming: Enter keeps it', `!game.ui.open && /plum/i.test(game.you.data?.name)`);
    await page.eval(`(()=>{ game.save.tut=1; game.tut=0; game.save.coins=5; run(2.5) })()`);
    await key('j');
    await ok('J opens the bag', `!!document.querySelector('.bag')`);
    await reach('bag: balls');
    await ok(
      'ball page: name, bars and no paragraphs over eight words',
      `(()=>{ const a=document.querySelector('.about'); return !!a.querySelector('h2') && [...a.querySelectorAll('.power')].every(p=>p.lastChild.textContent.trim().split(/ +/).length<=8) })()`,
    );
    for (const p of ['places', 'dares', 'settings', 'controls']) {
      await key('e');
      await ok(`E turns to ${p}`, `!document.querySelector('[data-panel=${p}]').hidden`);
      await reach('bag: ' + p);
    }
    await key('q');
    await ok('Q goes back to settings', `!document.querySelector('[data-panel=settings]').hidden`);
    const sw = `document.querySelector('[data-panel=settings] [role=switch]')`;
    const before = await page.eval(`(${sw}.focus(), ${sw}.getAttribute('aria-checked'))`);
    await key(' ');
    await ok('Space flips a switch', `${sw}.getAttribute('aria-checked')!=='${before}'`);
    await key('Enter');
    await ok('Enter flips it back', `${sw}.getAttribute('aria-checked')==='${before}'`);
    // the page must name the keys that really do it: the ball is the mouse button, jump is Space, whatever is in your hands
    const row = (t) =>
      `[...document.querySelectorAll('.controls tr')].find(r=>r.textContent.startsWith('${t}'))?.textContent`;
    await ok('controls: throw says Click', `/Click/.test(${row('Throw')})`);
    await ok(
      'controls: sprint says Shift, slide says Q',
      `/Shift/.test(${row('Sprint')}) && /Q/.test(${row('Slide')})`,
    );
    await ok('controls: jump says Space', `/Space/.test(${row('Jump')}) && !/Click/.test(${row('Jump')})`);
    // the street goes on behind the page
    await ok(
      'the street lives behind the bag',
      `(()=>{ const a=game.sim.t; for(let i=0;i<6;i++) game.frame(1/60); return game.sim.t>a })()`,
    );
    await key('Escape');
    await ok('Esc closes the bag', `!game.ui.open`);
    await key('j');
    await key('j');
    await ok('J closes it too', `!game.ui.open`);
    await key('c');
    await ok('C starts a call', `!!game.editing || document.querySelector('#call').className.includes('on')`);
    await key('1');
    await ok('1 adds behind the back', `!!game.call?.back`);
    await key('c');
    await page.eval(`run(.3)`);
    await ok('C ends the call', `!game.editing`);
    // hints go when you know the thing, and H brings them back
    const has = (t) => `/${t}/.test(document.querySelector('#hint').textContent)`;
    await page.eval(
      `(async()=>{ window.H=(await import('/js/ui/hints.js')).hints; game.call=game.you.call=null; H.s.n={}; H.s.saw={}; H.all=0; game.you.a.pos.set(0,0,1); game.juno.a.pos.set(-5,0,-3); game.teo.a.pos.set(5,0,-5); run(.2) })()`,
    );
    await ok('hints: a beginner sees Throw', has('Throw'));
    await ok('hints: one at a time', `document.querySelectorAll('#hint > div').length===1`);
    await page.eval(
      `for(let i=0;i<4;i++){ game.press({code:'Act'}); run(.1); game.press({code:'KeyX'}); game.unpress({code:'Act'}); run(.1) }`,
    );
    await ok('hints: winding up four times retires it', `!${has('Throw')}`);
    await page.eval(
      `for(const k of Object.keys(H.s.n).concat('wind','green','back','cancel','call','dare','arc','switch','bag','catch','jump','ask','sprint','slide','trick','sig','use').filter((k)=>k!=='help')) for(let i=0;i<5;i++) H.did(k); H.till={}; run(.1)`,
    );
    await ok('hints: nothing left once you know it all', `document.querySelectorAll('#hint > div').length===0`);
    await page.eval(`run(9)`);
    await ok('hints: stand still and a chip offers help', has('Help'));
    await key('h');
    await page.eval(`run(.1)`);
    await ok('hints: H brings them all back', `${has('Throw')} && ${has('Bag')} && ${has('Dare')}`);
    await page.eval(`run(13)`);
    // whatever is touched last decides the pictures, on the very next frame. These are the browser's own touches, not made up ones
    await page.eval(`H.recall(60); run(.05)`);
    const pic = (q) => `(run(.02), !!document.querySelector('#hint .main ${q}'))`;
    await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 500, y: 200 }] });
    await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await ok('hands: a finger gets a finger', `game.ui.device==='touch' && ${pic('kbd.pic path')}`);
    await key('Shift');
    await ok('hands: a key gets the keyboard back', `game.ui.device==='keys'`);
    await page.eval(`H.recall(60); game.ui.usePad(true); run(.02)`);
    await ok(
      'hands: a controller gets its own buttons',
      `${pic('kbd.gp')} && /ZR/.test(document.querySelector('#hint .main').textContent)`,
    );
    await page.eval(`game.ui.usePad(false); H.all=0; H.till={}; run(.1)`);
    await ok('hints: and they leave again', `!${has('Throw')}`);
    await page.eval(`H.s.saw.dare='elsewhere'; run(.1)`);
    await ok('hints: a new town brings the dare back', has('Dare'));
  } else await page.eval(`document.querySelector('#go').click()`);
  if (process.env.PART !== 'game') {
    // the rooms that wait for other people's code
    await page.eval(
      `(async()=>{ game.call=game.you.call=null; const LB=await import('/js/ui/lobby.js'); window.said=[]; const s=(n)=>(...a)=>said.push([n,...a]);
        const act=Object.fromEntries('world host invite reply paste ready start leave close name person add drop kick mode place size desk copy cancel'.split(' ').map((k)=>[k,s(k)]));
        window.P=LB.rooms({act,join:s('join'),lastCode:()=>'CATS',forget:s('forget'),pickFor:s('pickFor')}); window.Q=(o)=>P.draw(game.ui,(window.st={...window.st,...o})); window.LB=LB;
        Q({...LB.sampleRoom(),screen:'home',code:'',seats:[]}) })()`,
    );
    await reach('online');
    await key('Enter');
    await ok('online: Enter joins the server', `said.at(-1)?.[0]==='world'`);
    await page.eval(`document.querySelector('[data-k=host]').focus()`);
    await key('Enter');
    await ok('online: Host opens a room', `said.at(-1)?.[0]==='host'`);
    await page.eval(`document.querySelector('.code input').focus()`);
    for (const c of 'cats') await key(c);
    await ok('online: a full code moves on to Join', `${focus}.textContent==='Join'`);
    await key('Enter');
    await ok('online: joins with the code', `said.at(-1)?.[0]==='join' && said.at(-1)[1]==='CATS'`);
    await page.eval(`Q({busy:'Joining'})`);
    await key('Enter');
    await ok('joining: Enter gives up', `said.at(-1)?.[0]==='cancel'`);
    await page.eval(
      `(()=>{ const r=LB.sampleRoom(); Q({...r,hosting:false,seats:r.seats.map((p,i)=>({...p,me:i===2,host:i===0}))}) })()`,
    );
    await ok('room: the ready button has the focus', `${focus}.dataset.k==='ready'`);
    await reach('waiting room');
    await key('Enter');
    await ok('room: Enter says ready', `said.at(-1)?.[0]==='ready'`);
    await page.eval(`Q({seats:st.seats.map(p=>({...p,ping:50}))})`);
    await ok(
      'room: a new ping does not lose the focus',
      `${focus}.dataset.k==='ready' && document.querySelectorAll('.slots .ping .on').length > 2 && !/ms/.test(document.querySelector('.slots').textContent)`,
    );
    await page.eval(`said.length=0; document.querySelector('[data-k=mate1]').focus()`);
    for (const c of 'zo') await key(c);
    await page.eval(`Q({notes:['Rafa joined']})`);
    await ok(
      'room: typing goes on while somebody joins',
      `${focus}.dataset.k==='mate1' && /zo$/i.test(${focus}.value) && !said.some((q)=>q[0]==='person')`,
    );
    await page.eval(`${focus}.blur()`);
    await ok(
      'room: the name goes out when it is finished',
      `said.at(-1)?.[0]==='person' && said.at(-1)[1]===1 && /zo$/i.test(said.at(-1)[2].name)`,
    );
    await page.eval(`(()=>{ const r=LB.sampleRoom(); Q(r) })()`);
    await reach('waiting room of the host');
    await key('Escape');
    await ok('room: Esc hides it', `said.at(-1)?.[0]==='close'`);
    await page.eval(`Q({screen:'home',code:'',seats:[],error:'The connection to the host was lost.'})`);
    await key('Enter');
    await ok('connection lost: Enter joins again', `said.at(-1)?.[0]==='join' && said.at(-1)[1]==='CATS'`);
    await page.eval(
      `(async()=>{ const WD=await import('/js/ui/wardrobe.js'); window.W=WD.openWardrobe(game.ui,{onDone:()=>said.push(['done']),onTurn:()=>said.push(['turn'])}) })()`,
    );
    await reach('dressing up');
    await key('ArrowRight');
    await key('Enter');
    await ok(
      'you: a thing goes on and the focus stays',
      `document.querySelector('.dress').contains(${focus}) && ${focus}!==document.body`,
    );
    await page.eval(`document.querySelectorAll('.rail button')[2].focus()`);
    await key('Enter');
    await page.eval(`[...document.querySelectorAll('.pegs button')][2].focus()`);
    await key('Enter');
    const top = await page.eval('JSON.stringify(W.look)');
    await page.eval(`W.undo()`);
    await ok('you: undo puts it back', `JSON.stringify(W.look)!==${JSON.stringify(top)}`);
    await page.eval(`W.redo()`);
    await ok('you: redo wears it again', `JSON.stringify(W.look)===${JSON.stringify(top)}`);
    await key('Escape');
    await ok('you: Esc is done', `said.at(-1)?.[0]==='done'`);
    // the editor's panel follows tuning.js
    await page.eval(
      `(async()=>{ game.ui.sheet(''); const CT=await import('/js/ui/controls.js'), T=await import('/js/tuning.js'); window.T=T; if(!T.GROUPS.kt) T.define('kt','Kit test',{a:[1,0,10,'Amount'],b:[true,'bool','Switch']}); window.P=CT.tuning(T,{side:'right',open:99}); document.body.append(P) })()`,
    );
    const f = (n) => `[...P.querySelectorAll('.fld')].find(f=>f.dataset.label==='${n}')`;
    await page.eval(`${f('amount')}.querySelector('input[type=range]').focus()`);
    await key('ArrowRight', 3);
    await ok('tuning: arrows move the number', `T.T.kt.a>1`);
    await page.eval(`T.set('kt.a',7)`);
    await ok('tuning: it follows a change from elsewhere', `${f('amount')}.querySelector('.num').value==='7'`);
    await page.eval(`${f('amount')}.querySelector('.num').focus()`);
    await key('3');
    await key('Enter');
    await ok('tuning: a typed number counts', `T.T.kt.a===3`);
    await page.eval(`${f('amount')}.querySelector('.back').click()`);
    await ok('tuning: the dot puts it back', `T.T.kt.a===1`);
    await page.eval(`(()=>{ const i=P.querySelector('[type=search]'); i.focus() })()`);
    for (const c of 'amou') await key(c);
    await ok('tuning: search hides the rest', `!${f('amount')}.hidden && ${f('switch')}.hidden`);
    await shot('tuning-search');
  }
  log(bad ? `${bad} WRONG` : 'every check passed');
  if (bad) throw new Error(bad + ' checks failed');
};
