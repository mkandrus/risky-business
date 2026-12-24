// Local preview server: serves ./game with caching off.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(process.env.ROOT || 'game');
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.mp3':'audio/mpeg'};
http.createServer((q, r) => {
  // the review sheets (assets-src/review.js) save themselves here; only this computer can reach it
  if (q.method === 'POST' && q.url.startsWith('/shot/')) { const n = q.url.slice(6).replace(/[^\w-]/g, ''), b = []; q.on('data', d => b.push(d)); q.on('end', () => { fs.mkdirSync('previews/review', { recursive: true }); fs.writeFileSync(`previews/review/${n}.jpg`, Buffer.concat(b)); r.end('ok'); }); return; }
  const f = q.url.split('?')[0] === '/autoplay.js' ? path.resolve('assets-src/autoplay.js') : /^.(review|review-boot|town-survey|town-shots|walk-page|moves-check).js$/.test(q.url.split('?')[0]) ? path.resolve('assets-src' + q.url.split('?')[0]) : path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  // no places of your own? Then an empty list, so that the page doesn't ask for something that isn't there
  if (q.url.split('?')[0] === '/local/index.js' && !fs.existsSync(f)) { r.writeHead(200, {'content-type': 'text/javascript', 'cache-control': 'no-store'}); return r.end('export default [];'); }
  if (!(f.startsWith(root) || /assets-src\/(autoplay|review|review-boot|town-survey|town-shots|walk-page|moves-check)\.js$/.test(f)) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store'});
  fs.createReadStream(f).pipe(r);
}).listen(+process.env.PORT || 5188, '127.0.0.1');
