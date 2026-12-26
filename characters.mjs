// The characters people made, kept by the server in characters.json next to this file, so that every phone and computer that plays here sees
// the same ones. Never in git: the names are the family's.
//   GET /characters           -> [{ id, me }], the newest first.   me: what cast/mine.js keeps
//   POST /characters {id, me} -> stores it. The same id again is the same person, changed
import fs from 'node:fs';
const MOST = 200,
  BODY = 3000;
export function characters(file) {
  let list = null,
    clean = null;
  const read = () => {
    if (list) return list;
    try {
      const l = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (!Array.isArray(l)) throw new Error('not a list');
      return (list = l);
    } catch (e) {
      if (e.code === 'ENOENT') return (list = []);
      throw new Error(`${file} can't be read, so nothing is written over it: ${e.message}`);
    }
  };
  const write = (l) => {
    // all of it or nothing, also when the computer stops in the middle
    fs.writeFileSync(file + '.new', JSON.stringify(l, null, 1));
    fs.renameSync(file + '.new', file);
    list = l;
  };
  const send = (r, n, o) => {
    r.writeHead(n, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    r.end(JSON.stringify(o));
  };
  const store = async (text) => {
    // the game's own rules for what a person can be made of
    clean ||= (await import('./game/js/cast/mine.js')).clean;
    const { id, me } = JSON.parse(text),
      p = clean(me);
    if (typeof id !== 'string' || !/^[\w-]{8,40}$/.test(id) || !p?.name) return 400;
    const was = read(),
      old = was.find((q) => q.id === id);
    if (old && JSON.stringify(old.me) === JSON.stringify(p)) return 200;
    if (!old && was.length >= MOST) return 507;
    write([{ id, me: p, at: new Date().toISOString() }, ...was.filter((q) => q !== old)]);
    return 200;
  };
  return (q, r) => {
    const oops = (e) => (console.log(e.message), send(r, 500, {}));
    if (q.method === 'GET') {
      try {
        return send(r, 200, read().map(({ id, me }) => ({ id, me }))); // prettier-ignore
      } catch (e) {
        return oops(e);
      }
    }
    // another website can't send this without asking first, and it is never allowed
    if (q.method !== 'POST' || !/^application\/json/.test(q.headers['content-type'] || '')) return send(r, 415, {});
    let b = '';
    q.setEncoding('utf8');
    q.on('data', (d) => {
      b += d;
      if (b.length > BODY) q.destroy();
    });
    q.on('end', () =>
      store(b).then(
        (n) => send(r, n, {}),
        (e) => (e instanceof SyntaxError ? send(r, 400, {}) : oops(e)),
      ),
    );
  };
}
