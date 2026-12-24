// Pluggable room transport for multi-device hot-seat multiplayer.
// Automatically uses:
//   1. Custom WebSocket relay (?relay=wss://...) or local serve.mjs /ws relay when available, OR
//   2. Trystero serverless WebRTC P2P (Nostr relays with MQTT fallback) on GitHub Pages / static hosts.
// Zero backend accounts or build step required.

const APP_ID = 'risky-business-hotseat-v1';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Generate a short, friendly 4-character room code without confusing O/0/I/1 characters. */
export function makeRoomCode() {
  let out = '';
  for (let i = 0; i < 4; i++) out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return out;
}

export function cleanRoomCode(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
}

/** Persistent per-tab device ID so refreshing the page preserves your seat in the room. */
export function getDeviceId() {
  try {
    let id = sessionStorage.getItem('rb-device-id');
    if (!id) {
      id = 'd' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
      sessionStorage.setItem('rb-device-id', id);
    }
    return id;
  } catch {
    return 'd' + Math.random().toString(36).slice(2, 10);
  }
}

/** Try opening a WebSocket room relay (returns null quickly if server has no /ws endpoint). */
function tryWebSocket(wsUrl, code, selfId, handlers) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    let ws;
    try {
      const u = new URL(wsUrl, location.href);
      u.searchParams.set('room', code);
      u.searchParams.set('id', selfId);
      ws = new WebSocket(u.toString());
    } catch {
      return finish(null);
    }
    const timer = setTimeout(() => {
      try {
        ws.close();
      } catch {}
      finish(null);
    }, 1800);

    const peers = new Set();
    let closed = false;

    ws.onopen = () => {
      clearTimeout(timer);
      handlers.onStatus?.('Connected (Relay)', 'ws');
      const api = {
        mode: 'ws',
        code,
        selfId,
        get peers() {
          return [...peers];
        },
        send(type, payload = {}, to = null) {
          if (closed || ws.readyState !== 1) return;
          try {
            ws.send(JSON.stringify({ t: type, p: payload, from: selfId, to }));
          } catch {}
        },
        close() {
          closed = true;
          try {
            ws.close();
          } catch {}
        },
      };
      finish(api);
    };

    ws.onmessage = (ev) => {
      let m;
      try {
        m = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (m.t === '__peers') {
        for (const id of m.list || []) {
          if (id !== selfId && !peers.has(id)) {
            peers.add(id);
            handlers.onPeerJoin?.(id);
          }
        }
        return;
      }
      if (m.t === '__join') {
        if (m.id && m.id !== selfId && !peers.has(m.id)) {
          peers.add(m.id);
          handlers.onPeerJoin?.(m.id);
        }
        return;
      }
      if (m.t === '__leave') {
        if (m.id && peers.delete(m.id)) handlers.onPeerLeave?.(m.id);
        return;
      }
      if (m.from && m.from !== selfId) {
        if (!peers.has(m.from)) {
          peers.add(m.from);
          handlers.onPeerJoin?.(m.from);
        }
        if (!m.to || m.to === selfId) handlers.onMsg?.(m.t, m.p, m.from);
      }
    };

    ws.onerror = () => {
      clearTimeout(timer);
      finish(null);
    };
    ws.onclose = () => {
      clearTimeout(timer);
      if (!settled) return finish(null);
      if (!closed) handlers.onStatus?.('Disconnected', 'error');
    };
  });
}

/** Serverless WebRTC P2P via Trystero CDN (works on GitHub Pages with zero backend!). */
async function connectTrystero(code, selfId, handlers) {
  const strategies = [
    ['trystero-nostr', 'https://esm.run/trystero/nostr'],
    ['trystero-mqtt', 'https://esm.run/trystero/mqtt'],
  ];
  let mod = null,
    mode = '';
  for (const [name, url] of strategies) {
    try {
      handlers.onStatus?.(`Connecting (${name === 'trystero-nostr' ? 'P2P' : 'MQTT P2P'})...`, 'connecting');
      mod = await import(url);
      if (mod?.joinRoom) {
        mode = name;
        break;
      }
    } catch (err) {
      console.warn('Trystero load failed for', name, err);
    }
  }
  if (!mod) throw new Error('Could not load P2P networking. Check your internet connection.');

  const room = mod.joinRoom({ appId: APP_ID }, `rb-${code}`);
  const [sendRaw, getRaw] = room.makeAction('rbmsg');
  const peerToDev = new Map();
  const devToPeer = new Map();

  // Announce our stable selfId on join so peer IDs map cleanly across reconnects
  const hello = (peerId) => {
    try {
      sendRaw({ t: '__hello', from: selfId }, peerId);
    } catch {}
  };

  room.onPeerJoin((peerId) => {
    hello(peerId);
  });

  room.onPeerLeave((peerId) => {
    const devId = peerToDev.get(peerId);
    peerToDev.delete(peerId);
    if (devId && devToPeer.get(devId) === peerId) {
      devToPeer.delete(devId);
      handlers.onPeerLeave?.(devId);
    }
  });

  getRaw((m, peerId) => {
    if (!m || !m.from || m.from === selfId) return;
    const isNew = !devToPeer.has(m.from);
    peerToDev.set(peerId, m.from);
    devToPeer.set(m.from, peerId);
    if (isNew) {
      hello(peerId);
      handlers.onPeerJoin?.(m.from);
    }
    if (m.t === '__hello') return;
    if (!m.to || m.to === selfId) handlers.onMsg?.(m.t, m.p, m.from);
  });

  handlers.onStatus?.('Connected (P2P)', mode);
  return {
    mode,
    code,
    selfId,
    get peers() {
      return [...devToPeer.keys()];
    },
    send(type, payload = {}, to = null) {
      try {
        if (to) {
          const pid = devToPeer.get(to);
          if (pid) sendRaw({ t: type, p: payload, from: selfId, to }, pid);
        } else {
          sendRaw({ t: type, p: payload, from: selfId });
        }
      } catch {}
    },
    close() {
      try {
        room.leave();
      } catch {}
    },
  };
}

/**
 * Connect to a multi-device room by 4-letter code.
 * Automatically picks:
 *  - Explicit `?relay=wss://...` WebSocket relay if present
 *  - Same-origin `/ws` relay (built into `serve.mjs` for local dev / quick tunnels) unless `?net=trystero`
 *  - Trystero serverless WebRTC P2P (for GitHub Pages and any static HTTPS host)
 */
export async function connectRoom(code, handlers = {}) {
  const clean = cleanRoomCode(code);
  if (!clean) throw new Error('Enter a room code.');
  const selfId = getDeviceId();
  const params = new URLSearchParams(location.search);
  const forceNet = params.get('net');
  const customRelay = params.get('relay');

  if (customRelay && forceNet !== 'trystero') {
    handlers.onStatus?.('Connecting to relay...', 'connecting');
    const wsRoom = await tryWebSocket(customRelay, clean, selfId, handlers);
    if (wsRoom) return wsRoom;
  }

  // On localhost / 127.0.0.1 or any server exposing /ws (like serve.mjs + tunnel), try same-origin WS first
  if (forceNet !== 'trystero' && !/\.github\.io$/i.test(location.hostname)) {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const localWs = await tryWebSocket(`${proto}//${location.host}/ws`, clean, selfId, handlers);
    if (localWs) return localWs;
  }

  return connectTrystero(clean, selfId, handlers);
}
