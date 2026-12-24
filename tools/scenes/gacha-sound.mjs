// The pull's music, written to wav files so it can be heard without playing, with a check on peaks and loudness. No town is loaded.
//   node tools/look.mjs tools/scenes/gacha-sound.mjs --url none
// Peak: the highest point, which must stay under 1 or it crackles. Loudness: how loud it sounds to an ear, in LUFS (the measure
// broadcasters use: ITU-R BS.1770), over the part that plays. The five songs should be within 1.5 of each other.
import fs from 'node:fs';
const RATE = 48000;
export default async ({ page, log }) => {
  await page.goto('/dev/balls.html');
  await page.until('window.ready');
  await page.eval(
    `(async()=>{ await import('/js/ceremony/beats.js'); window.PS=(await import('/js/ceremony/sound.js')).PullSound; })()`,
  );
  const out = process.env.OUT || 'previews/swarm/gacha/sounds';
  fs.mkdirSync(out, { recursive: true });
  let bad = 0;
  // the same road to the speakers as start() in audio.js, echo included
  const one = async (name, secs, code) => {
    const r = await page.eval(
      `(async()=>{ const rate=${RATE}, off=new OfflineAudioContext(1, rate*${secs}, rate); Object.defineProperty(off,'state',{value:'running'});
      const g=off.createGain(); g.gain.value=.9; const c=off.createDynamicsCompressor(); c.threshold.value=-14; c.ratio.value=5; g.connect(c).connect(off.destination);
      const n=off.createBuffer(1,rate*2,rate), d=n.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
      const ir=off.createBuffer(1,rate*1.1,rate), q=ir.getChannelData(0); for(let i=0;i<q.length;i++){ const t=i/rate; q[i]=(Math.random()*2-1)*Math.exp(-t*6.5)*(t<.012?0:1)+(Math.abs(t-.031)<.0004?.7:0)+(Math.abs(t-.067)<.0004?.45:0); }
      const wet=off.createConvolver(); wet.buffer=ir; const wg=off.createGain(); wg.gain.value=.3; wet.connect(wg).connect(g);
      const s=new PS(()=>({A:off,out:g,wet,noise:n})); s.start(); const B=60/126; ${code}
      const b=await off.startRendering(), x=b.getChannelData(0); let pk=0; for(const v of x) pk=Math.max(pk,Math.abs(v));
      // loudness: tilt it the way an ear hears it, then average the blocks that are not silence
      const o2=new OfflineAudioContext(1,x.length,rate), src=o2.createBufferSource(); src.buffer=b;
      const k1=o2.createIIRFilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585]), k2=o2.createIIRFilter([1,-2,1],[1,-1.99004745483398,.99007225036621]);
      src.connect(k1).connect(k2).connect(o2.destination); src.start(); const y=(await o2.startRendering()).getChannelData(0);
      const bl=[], w=rate*.4, st=rate*.1; for(let i=0;i+w<=y.length;i+=st){ let e=0; for(let j=i;j<i+w;j++) e+=y[j]*y[j]; bl.push(e/w); }
      const L=(e)=>-.691+10*Math.log10(e), mean=(a)=>a.reduce((p,v)=>p+v,0)/a.length; let on=bl.filter(e=>L(e)>-70); const gate=L(mean(on))-10; on=on.filter(e=>L(e)>gate);
      let bin=''; const pcm=new Int16Array(x.length); for(let i=0;i<x.length;i++) pcm[i]=Math.max(-1,Math.min(1,x[i]))*32767; const u=new Uint8Array(pcm.buffer); for(let i=0;i<u.length;i+=8192) bin+=String.fromCharCode(...u.subarray(i,i+8192));
      return {pk:+pk.toFixed(3), lufs:+L(mean(on)).toFixed(1), top:+L(Math.max(...bl)).toFixed(1), pcm:btoa(bin)}; })()`,
    );
    const pcm = Buffer.from(r.pcm, 'base64'),
      h = Buffer.alloc(44);
    h.write('RIFF', 0);
    h.writeUInt32LE(36 + pcm.length, 4);
    h.write('WAVEfmt ', 8);
    h.writeUInt32LE(16, 16);
    h.writeUInt16LE(1, 20);
    h.writeUInt16LE(1, 22);
    h.writeUInt32LE(RATE, 24);
    h.writeUInt32LE(RATE * 2, 28);
    h.writeUInt16LE(2, 32);
    h.writeUInt16LE(16, 34);
    h.write('data', 36);
    h.writeUInt32LE(pcm.length, 40);
    fs.writeFileSync(`${out}/${name}.wav`, Buffer.concat([h, pcm]));
    if (r.pk >= 1) bad++;
    log(name.padEnd(16), 'peak', r.pk, r.pk >= 1 ? 'TOO HIGH' : 'ok', ' loudness', r.lufs, ' loudest moment', r.top);
    return r.lufs;
  };
  const all = [];
  for (const [i, n, s] of [
    [0, 'common', 3],
    [1, 'uncommon', 4],
    [2, 'rare', 5],
    [3, 'epic', 7],
    [4, 'legendary', 10],
  ])
    all.push(await one('song-' + n, s, `s.fanfare(${i}, B);`));
  for (let i = 0; i < 4; i++) await one('step-' + (i + 1), 2, `s.hit(${i});`);
  await one('boom', 3, 's.boom();');
  await one('dark', 2, 's.dark(1.43);');
  await one('coin', 2, 's.coin(0);');
  await one('pop', 1, 's.pop(4);');
  const gap = Math.max(...all) - Math.min(...all);
  if (gap > 1.5) bad++;
  log('songs apart by', gap.toFixed(1), gap > 1.5 ? 'TOO MUCH' : 'ok', bad ? 'NOT GOOD' : 'ALL GOOD');
};
