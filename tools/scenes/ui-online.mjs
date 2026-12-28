// The pages of playing online, without a network: the door, a room with a link, one with only a code, the shared world, the large square.
//   node tools/look.mjs tools/scenes/ui-online.mjs --size 1280x720 --out previews/look/online
//   node tools/look.mjs tools/scenes/ui-online.mjs --size 844x390 --out previews/look/online
export default async ({ page, shot, wait, log, size }) => {
  let bad = 0;
  const at = size.join('x'),
    focus = 'document.activeElement',
    snap = async (n, ms = 420) => (await wait(ms), await shot(`${at}-${n}`)),
    ok = async (what, code) => {
      const y = await page.eval(code);
      if (!y) bad++;
      log(`${y ? 'ok  ' : 'BAD '} ${what}`);
    },
    key = async (k) => {
      await page.eval(
        `(${focus}||document.body).dispatchEvent(new KeyboardEvent('keydown',{key:'${k}',code:'${k}',bubbles:true,cancelable:true}))`,
      );
      await wait(60);
    },
    /** nothing beyond the edge, nothing on top of something else */
    fits = async (what) => {
      const l =
        await page.eval(`(()=>{ const r=(e)=>e.getBoundingClientRect(), all=[...document.querySelectorAll('.lobby :is(button,input:not([name=code]),textarea,p,b,small,h2,h3,.qr,.cap,.code)')].filter((e)=>e.offsetParent&&e.textContent+e.innerHTML!==''),
        name=(e)=>e.tagName+'.'+e.className+' '+e.textContent.slice(0,24);
        const out=all.filter((e)=>r(e).right>Math.min(innerWidth,r(document.querySelector('.lobby')).right)+8||r(e).left<0).map((e)=>'edge: '+name(e));
        const go=document.querySelector('.lobby.room>.go');
        for(const a of all) for(const b of all) if(a!==b&&!a.contains(b)&&!b.contains(a)&&!go?.contains(a)&&!go?.contains(b)&&a.compareDocumentPosition(b)&4){ const p=r(a),q=r(b),
          w=Math.min(p.right,q.right)-Math.max(p.left,q.left),h=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top); if(w>6&&h>6) out.push('over: '+name(a)+' / '+name(b)); }
        return out })()`);
      if (l.length) bad++;
      log(l.length ? `BAD  ${what}:\n     ${l.join('\n     ')}` : `ok   ${what}: everything has its place`);
      const s = await page.eval(
        `(()=>{const e=document.querySelector('#sheet');return [e.scrollHeight,e.clientHeight]})()`,
      );
      log(`     ${s[0]} of ${s[1]} high`);
    };
  await page.until('!!window.game && document.querySelector("#load")?.classList.contains("gone")');
  await page.eval(`(async()=>{ await import('/autoplay.js'); game.persist=()=>{}; game.quietUnlock=1; document.querySelector('#go').click(); game.save.tut=1; game.tut=0; run(1);
    window.LB = await import('/js/ui/lobby.js'); const ST = await import('/js/ui/stage.js'), C = await import('/js/net/cast.js');
    window.said=[]; const say=(n)=>(...a)=>{ said.push([n,...a]) };
    const act=Object.fromEntries('list enter world host invite reply paste ready start leave close name person add drop kick mode place size desk cancel'.split(' ').map((k)=>[k,say(k)])); act.copy=async()=>(said.push(['copy']),true);
    window.P=LB.rooms({act,join:say('join'),lastCode:()=>'CATS',forget:say('forget'),pickFor:say('pickFor'),pictures:(ids,got)=>ST.faces(game,[...new Set(ids.map((i)=>C.find(i)))],(p,make)=>got(p.id,make))});
    window.Q=(o)=>P.draw(game.ui,(window.st={...window.st,...o}));
    window.AWAY={url:'https://lunchboy.github.io/risky-business/?room=CATSY',reach:'away'};
    window.DOOR={...LB.sampleRoom(),screen:'home',code:'',link:null,seats:[],way:'away',letters:5}; Q(DOOR) })()`);
  // ---- the door ----
  await snap('1-door');
  await fits('door');
  await ok('Join server has the focus', `${focus}.dataset.k==='world'`);
  await key('Enter');
  await page.eval(`${focus}.click()`);
  await ok('and joins', `said.at(-1)?.[0]==='world'`);
  // ---- the list of open servers ----
  await page.eval(`document.querySelector('[data-k=list]').click()`);
  await snap('1b-looking');
  await page.eval(`Q({worlds:[]})`);
  await snap('1c-nobody');
  await page.eval(
    `Q({worlds:[{code:'KLMNP',way:'away',name:'Contessa',place:'Tandrus Day',n:5,most:16,same:true},{code:'BBBBB',way:'relays',name:'<b>Rafa</b>',place:'Bangkok',n:2,most:16,same:true},{code:'CCCCC',way:'away',name:'Mia',place:'Valparaíso',n:16,most:16,same:true,full:true},{code:'DDDDD',way:'away',name:'Uncle Bo',place:'The snow house',n:3,most:16,same:false}]})`,
  );
  await snap('1d-list');
  await fits('open servers');
  await page.eval(`document.querySelector('[data-k=inBBBBB]').click()`);
  await ok('Join goes into that one', `said.at(-1)[0]==='enter'&&said.at(-1)[1].code==='BBBBB'`);
  await page.eval(`document.querySelector('.lobby [data-k=back]').click(); Q({worlds:null})`);
  await ok(
    'Back is the door again',
    `!!document.querySelector('.lobby.door')&&said.some((q)=>q[0]==='list'&&q[1]===true)`,
  );
  const type = (t) =>
    page.eval(`(()=>{ const i=document.querySelector('.code input'); i.focus(); i.value='${t}'; i.oninput() })()`);
  await type('cat');
  await ok('three letters: not yet', `document.querySelector('[data-k=join]').disabled`);
  await type('cats');
  await ok('four of five: Join works, typing goes on', `!document.querySelector('[data-k=join]').disabled && ${focus}.name==='code'`); // prettier-ignore
  await snap('2-door-code');
  await key('Enter');
  await ok('Enter joins with four', `said.at(-1)?.[0]==='join' && said.at(-1)[1]==='CATS'`);
  await type('catsy');
  await ok('five: on to Join', `${focus}.dataset.k==='join'`);
  await type('https://lunchboy.github.io/risky-business/?room=dogs');
  await ok('a pasted link: on to Join', `${focus}.dataset.k==='join' && document.querySelector('.code input').value==='DOGS'`); // prettier-ignore
  await ok('a long link fits into the box', `document.querySelector('.code input').maxLength > 200`);
  // from everywhere to everywhere with arrows or a stick
  await page.eval(`document.querySelector('.code input').value=''; document.querySelector('.code input').oninput()`);
  const seen =
    await page.eval(`(async()=>{ const N=await import('/js/ui/nav.js'), root=document.querySelector('#sheet'), all=N.stops(root), seen=new Set([all.find((e)=>e.dataset.k==='world')]);
    for(const e of seen) for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){ e.focus(); const n=N.move(root,x,y); if(n) seen.add(n) }
    return all.filter((e)=>!seen.has(e)).map((e)=>e.dataset.k||e.name) })()`);
  if (seen.length) bad++;
  log(seen.length ? `BAD  arrows never get to: ${seen}` : 'ok   arrows get everywhere');
  await page.eval(`Q({error:'No table with that code.'})`);
  await snap('3-door-wrong');
  await fits('door, wrong code');
  await page.eval(`Q({...DOOR,server:false,way:'',error:''})`);
  await snap('4-door-no-server');
  await ok('no way to find each other: no Join server', `!document.querySelector('[data-k=world]')`);
  // ---- a room with a link anybody can open ----
  await page.eval(`Q({...LB.sampleRoom(),code:'CATSY',link:AWAY,way:'away',letters:5})`);
  await page
    .until(`document.querySelectorAll('.lobby .face.drawn').length === 6`, 60000)
    .catch(() => log('BAD  faces'));
  await snap('5-room-away');
  await fits('room, away');
  await ok('one square', `document.querySelectorAll('.lobby svg[shape-rendering=crispEdges]').length===1`);
  await page.eval(`document.querySelector('[data-k=scan]').click()`);
  await snap('6-large');
  await fits('large square');
  await ok('Back has the focus', `${focus}.dataset.back===''`);
  await page.eval(`Q({notes:['Rafa joined']})`);
  await ok('somebody joins: it stays', `!!document.querySelector('.lobby.scan .qr')`);
  await key('Escape');
  await ok('Escape: the room, at the small square', `!!document.querySelector('.lobby.room') && ${focus}.dataset.k==='scan'`); // prettier-ignore
  await ok('and nothing else was closed', `!said.some((q)=>q[0]==='close')`);
  await page.eval(`Q({code:'CATS',link:{...AWAY,url:AWAY.url.slice(0,-1)}})`);
  await snap('7-room-four');
  // ---- only a code ----
  await page.eval(`Q({code:'CATSY',link:{url:'',reach:'code'},way:'relays'})`);
  await snap('8-room-code');
  await fits('room, code');
  await ok('no square without an address', `!document.querySelector('.lobby svg[shape-rendering=crispEdges]')`);
  // ---- the living room, as it was ----
  await page.eval(`Q({...LB.sampleRoom(),notes:[]})`);
  await snap('9-room-home');
  await ok('living room: still one square', `document.querySelectorAll('.lobby svg[shape-rendering=crispEdges]').length===1 && !!document.querySelector('.sofa')`); // prettier-ignore
  // ---- the shared world ----
  await page.eval(`Q({code:'',link:null,way:'away',shared:true})`);
  await snap('10-shared');
  await fits('shared world');
  await ok('no code, nothing to share, no messages', `!document.querySelector('.share, .sofa, [data-k=text], .text')`);
  log(bad ? `${bad} BAD` : 'ALL OK');
};
