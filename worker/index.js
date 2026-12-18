/* NEON REDLINE – Cloudflare Worker: liefert das Spiel aus (statische Assets) und betreibt die
   Multiplayer-Räume. Jeder Raum ist ein Durable Object, das die WebSockets seiner Fahrer hält. */
const MAX_PLAYERS = 16;
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const ADMIN_NAME = 'avocado3seb';
const sameKey = (a, b) => { a = String(a || ''); b = String(b || ''); if (!a || !b || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const roomName = r => (String(r || 'lobby').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24)) || 'lobby';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket erwartet', { status: 426 });
      const stub = env.ROOMS.get(env.ROOMS.idFromName(roomName(url.searchParams.get('room'))));
      return stub.fetch(request);
    }
    if (url.pathname === '/api/health') return Response.json({ ok: true });
    return env.ASSETS.fetch(request);
  },
};

export class Room {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.race = null; }

  async fetch() {
    const pair = new WebSocketPair(); const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    if (this.ctx.getWebSockets().length > MAX_PLAYERS) { server.send(JSON.stringify({ t: 'full' })); server.close(1013, 'Raum voll'); return new Response(null, { status: 101, webSocket: client }); }
    server.serializeAttachment({ id: crypto.randomUUID().slice(0, 8), name: 'Fahrer', car: null, joined: false });
    return new Response(null, { status: 101, webSocket: client });
  }

  others(except) { return this.ctx.getWebSockets().filter(w => w !== except); }
  broadcast(obj, except) { const s = typeof obj === 'string' ? obj : JSON.stringify(obj); for (const w of this.others(except)) { try { w.send(s); } catch (e) { } } }

  async webSocketMessage(ws, data) {
    if (typeof data !== 'string' || data.length > 6000) return;
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    const me = ws.deserializeAttachment(); if (!me) return;
    switch (m.t) {
      case 'hello': {
        me.name = clean(m.name, 18) || 'Fahrer'; me.admin = false;
        if (me.name.toLowerCase() === ADMIN_NAME) { if (sameKey(m.key, this.env.ADMIN_KEY)) me.admin = true; else { me.name = 'Fahrer-' + me.id.slice(0, 4); ws.send(JSON.stringify({ t: 'notice', m: 'Der Name Avocado3seb ist reserviert. Falsches oder fehlendes Admin-Passwort.' })); } }
        me.car = m.car && typeof m.car === 'object' ? m.car : null; me.joined = true; ws.serializeAttachment(me);
        const players = this.others(ws).map(w => w.deserializeAttachment()).filter(p => p && p.joined).map(p => ({ id: p.id, name: p.name, car: p.car, admin: !!p.admin }));
        ws.send(JSON.stringify({ t: 'welcome', id: me.id, name: me.name, admin: me.admin, players }));
        this.broadcast({ t: 'join', id: me.id, name: me.name, car: me.car, admin: me.admin }, ws); break;
      }
      case 'car': if (!me.joined) return; me.car = m.car && typeof m.car === 'object' ? m.car : null; ws.serializeAttachment(me); this.broadcast({ t: 'car', id: me.id, car: me.car }, ws); break;
      case 's': {
        if (!me.joined || !Array.isArray(m.p) || !Array.isArray(m.q)) return;
        this.broadcast({ t: 's', id: me.id, p: m.p.slice(0, 3).map(Number), q: m.q.slice(0, 4).map(Number), sp: +m.sp || 0, st: +m.st || 0, b: !!m.b, n: !!m.n, h: !!m.h }, ws); break;
      }
      case 'chat': { if (!me.joined) return; const text = clean(m.m, 200); if (text) this.broadcast({ t: 'chat', id: me.id, name: me.name, m: text }); break; }
      case 'race': {
        if (!me.joined) return; const now = Date.now(); if (this.race && now < this.race.at + 5000) return;
        this.race = { ev: clean(m.ev, 8), at: now + 6000 }; this.broadcast({ t: 'race', ev: this.race.ev, at: this.race.at, by: me.name }); break;
      }
      case 'fin': if (!me.joined) return; this.broadcast({ t: 'fin', id: me.id, name: me.name, ev: clean(m.ev, 8), time: Math.max(0, +m.time || 0), status: clean(m.status, 8) }); break;
      case 'kick': {
        if (!me.admin) return; for (const w of this.others(ws)) { const p = w.deserializeAttachment(); if (p && p.id === m.id) { try { w.send(JSON.stringify({ t: 'notice', m: 'Du wurdest vom Admin aus dem Raum entfernt.' })); w.close(4001, 'kick'); } catch (e) { } this.broadcast({ t: 'leave', id: p.id }, w); } } break;
      }
      case 'env': if (!me.admin) return; this.broadcast({ t: 'env', weather: clean(m.weather, 8), hour: Math.min(24, Math.max(0, +m.hour || 0)) }); break;
      case 'announce': { if (!me.admin) return; const text = clean(m.m, 160); if (text) this.broadcast({ t: 'announce', m: text }); break; }
      case 'ping': ws.send(JSON.stringify({ t: 'pong', c: +m.c || 0 })); break;
    }
  }

  async webSocketClose(ws) { const me = ws.deserializeAttachment(); if (me && me.joined) this.broadcast({ t: 'leave', id: me.id }, ws); }
  async webSocketError(ws) { await this.webSocketClose(ws); }
}
