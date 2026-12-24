// The screens that wait for other people's code: playing online, dressing up, and the editor's panels, over the real street.
//   node tools/look.mjs tools/scenes/ui-rooms.mjs --size 1280x720 --out previews/look/rooms
export default async ({ page, shot, wait, log }) => {
  const snap = async (n, ms = 380) => (await wait(ms), await shot(n));
  await page.until('!!window.game && document.querySelector("#load")?.classList.contains("gone")');
  await page.eval(`(async()=>{ await import('/autoplay.js'); game.persist=()=>{}; game.quietUnlock=1; document.querySelector('#go').click(); game.save.tut=1; game.tut=0; run(1);
    window.LB = await import('/js/ui/lobby.js'); window.WD = await import('/js/ui/wardrobe.js'); window.CT = await import('/js/ui/controls.js');
    const ST = await import('/js/ui/stage.js'), C = await import('/js/net/cast.js');
    window.said=[]; const say=(n)=>(...a)=>said.push([n,...a]);
    const act=Object.fromEntries('host invite reply paste ready start leave close name person add drop kick mode place size desk cancel'.split(' ').map((k)=>[k,say(k)])); act.copy=async()=>false;
    window.P=LB.rooms({act,join:say('join'),lastCode:()=>'CATS',forget:say('forget'),pickFor:say('pickFor'),pictures:(ids,got)=>ST.faces(game,[...new Set(ids.map((i)=>C.find(i)))],(p,make)=>got(p.id,make))});
    window.Q=(o)=>P.draw(game.ui,(window.st={...window.st,...o})); Q({...LB.sampleRoom(),screen:'home',code:'',seats:[]}) })()`);
  await snap('30-online');
  await page.eval(`document.querySelector('.code input').focus()`);
  await page.eval(`(()=>{ const i=document.querySelector('.code input'); i.value='ca'; i.oninput() })()`);
  await snap('31-code');
  await page.eval(`Q({error:'No table with that code.'})`);
  await snap('32-wrong-code');
  await page.eval(`Q({error:'',busy:'Joining'})`);
  await snap('33-joining', 7600);
  await page.eval(`Q(LB.sampleRoom())`);
  await page.until(`document.querySelectorAll('.lobby .face.drawn').length === 6`, 60000).catch(() => log('BAD faces'));
  await snap('34-room-host');
  await page.eval(`document.querySelector('[data-k=copy]').click()`);
  await snap('35-link-by-hand');
  await page.eval(
    `(()=>{ const r=LB.sampleRoom(); Q({...r,hosting:false,here:r.here.slice(0,1),notes:['Uncle Bo lost connection'],seats:r.seats.map((p,i)=>({...p,people:[{}],me:i===2,host:i===0,ping:41}))}) })()`,
  );
  await snap('36-room-guest');
  await page.eval(`Q({screen:'home',code:'',seats:[],error:'The connection to the host was lost.'})`);
  await snap('37-lost');
  // on a phone nothing may stick out
  await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: false }); // prettier-ignore
  await page.eval(`Q(LB.sampleRoom())`);
  await wait(700);
  const wide = await page.eval(`[...document.querySelectorAll('.lobby :is(button, input, select, b, small, .face)')].filter((e) => e.offsetParent && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < 0)).map((e) => e.outerHTML.slice(0, 80))`); // prettier-ignore
  log(wide.length ? 'BAD  sticks out on a phone: ' + wide.join('\n') : 'ok   a phone holds the waiting room');
  await snap('38-room-phone');
  await page.eval(`document.querySelector('#sheet').scrollTop = 9999`);
  await snap('38-room-phone-2');
  await page.send('Emulation.clearDeviceMetricsOverride');
  await wait(500);
  await page.eval(`(()=>{ const p=game.you.a.pos, y=1.0; game.cf.title_=[[p.x+.1,1.35,p.z+3.7],[p.x+.1,.92,p.z]]; game.mode='title';
    window.W = WD.openWardrobe(game.ui,{onTurn:(r)=>said.push(['turn',r]),onChange:(l,d)=>said.push(['look',d]),onSave:()=>said.push(['save'])}) ; run(.6)})()`);
  await snap('40-you', 900);
  await page.eval(
    `(()=>{ [...document.querySelectorAll('.rail button')].find(b=>/Top/.test(b.textContent)).click(); [...document.querySelectorAll('.pegs button')][2].click(); document.querySelectorAll('.saves button')[0].click(); document.querySelectorAll('.r .row button')[0].click(); document.querySelectorAll('.pegs button')[0].click(); })()`,
  );
  await snap('41-you-top', 500);
  await page.eval(`[...document.querySelectorAll('.rail button')].find(b=>/Build/.test(b.textContent)).click()`);
  await snap('42-you-build', 500);
  await page.eval(`(async()=>{ game.ui.sheet(''); game.mode='play'; const T=await import('/js/tuning.js');
    if(!T.GROUPS.move) T.define('move','Movement',{run:[6.2,2,14,'Run speed','m/s'],jump:[4.6,1,9,'Jump','m/s'],air:[.35,0,1,'Steering in the air'],wall:[true,'bool','Run on walls']},{sim:true,note:'What your feet can do.'});
    document.body.append(CT.tuning(T,{side:'right',open:3,onclose(){}}));
    const I=CT.ICON, b=CT.toolbar([{id:'a',label:'Pick',icon:I.pick,key:'V'},{id:'b',label:'Move',icon:I.move,key:'G'},{id:'c',label:'Turn',icon:I.turn,key:'R'},'|',{id:'d',label:'Undo',icon:I.undo},{id:'e',label:'Play here',icon:I.play,words:true}],{pick:true,value:'b'});
    b.classList.add('tool'); b.style.cssText='position:fixed;left:50%;top:.8rem;transform:translateX(-50%);z-index:5'; document.body.append(b);
    document.body.append(CT.panel('Things',[CT.tree([{id:'s',label:'Street',icon:I.box,kids:[{id:'m',label:'The mural',icon:I.box},{id:'l',label:'Lamp post',icon:I.light}]},{id:'g',label:'Green things',icon:I.tree}],{value:'m',onsee(){}}),CT.group('The mural',[CT.field('Place',CT.vector({value:[0,1.2,-4.5]})),CT.field('Paint',CT.colour({value:'#f2552c'})),CT.field('Bounces',CT.toggle({value:true}))])],{side:'left'}));
    document.querySelector('.pnl.left .chip').click(); run(.4) })()`);
  await snap('43-editor', 500);
  log(await page.eval('JSON.stringify(said)'));
};
