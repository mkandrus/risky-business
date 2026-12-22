// Local preview server: serves ./game with caching off.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(process.env.ROOT || 'game');
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.mp3':'audio/mpeg'};
http.createServer((q, r) => {
  const f = q.url.split('?')[0] === '/autoplay.js' ? path.resolve('assets-src/autoplay.js') : path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!(f.startsWith(root) || f.endsWith('assets-src/autoplay.js')) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, {'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store'});
  fs.createReadStream(f).pipe(r);
}).listen(+process.env.PORT || 5188, '127.0.0.1');
