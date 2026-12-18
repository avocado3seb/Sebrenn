/* NEON REDLINE – net.js : Multiplayer über WebSocket (Cloudflare Worker + Durable Object pro Raum) */
(function (G) {
'use strict';
const U = G.U, CD = G.CD, CM = G.CM; const V3 = THREE.Vector3, Q = THREE.Quaternion;
const Net = { ws: null, connected: false, connecting: false, id: null, room: 'lobby', name: '', peers: new Map(), sendT: 0, log: [], results: [], ping: 0, RATE: 1 / 12, DELAY: 120 };
G.Net = Net;
const ONLINE_TYPES = ['sprint', 'circuit', 'drag', 'time'];
Net.raceEvents = () => G.Career.events.filter(e => ONLINE_TYPES.includes(e.type));

/* Läuft die Seite auf dem eigenen Worker (http/https, kein Datei- oder Vorschau-Ursprung)? */
Net.available = function () { const h = location.host; return (location.protocol === 'https:' || location.protocol === 'http:') && !!h && !/claude\.ai|claudeusercontent|anthropic/.test(h); };
Net.url = function (room) { return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws?room=' + encodeURIComponent(room); };
const cleanRoom = r => (String(r || 'lobby').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24)) || 'lobby';

Net.connect = function (name, room) {
  if (!Net.available()) { G.UI.toast('Multiplayer geht nur auf der veröffentlichten Webseite', '#ff4d4d', 3); return false; }
  Net.disconnect(true); Net.name = String(name || 'Fahrer').slice(0, 18); Net.room = cleanRoom(room); Net.connecting = true;
  let ws; try { ws = new WebSocket(Net.url(Net.room)); } catch (e) { Net.connecting = false; G.UI.toast('Verbindung fehlgeschlagen', '#ff4d4d', 2); return false; }
  Net.ws = ws;
  ws.onopen = () => { Net.connected = true; Net.connecting = false; Net.send({ t: 'hello', name: Net.name, car: Net.myCar(), key: Net.adminKey || undefined }); Net.pingT = 0; };
  ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } Net.handle(m); };
  ws.onclose = () => { const was = Net.connected; Net.connected = false; Net.connecting = false; Net.clearPeers(); if (was && !Net.leaving) G.UI.toast('Verbindung zum Server getrennt', '#ff4d4d', 2.5); Net.leaving = false; G.UI.netChanged && G.UI.netChanged(); };
  ws.onerror = () => { if (!Net.connected) G.UI.toast('Server nicht erreichbar', '#ff4d4d', 2.5); };
  return true;
};
Net.disconnect = function (silent) { Net.admin = false; if (Net.ws) { Net.leaving = !!silent || true; try { Net.ws.close(); } catch (e) { } } Net.ws = null; Net.connected = false; Net.id = null; Net.clearPeers(); };
Net.send = function (o) { if (Net.ws && Net.ws.readyState === 1) Net.ws.send(JSON.stringify(o)); };
Net.myCar = function () { const c = G.Career.currentCar(); return { id: c.id, cfg: c.cfg }; };
Net.carChanged = function () { if (Net.connected) Net.send({ t: 'car', car: Net.myCar() }); };

/* ------------------------------------------------------------ Nachrichten */
Net.handle = function (m) {
  switch (m.t) {
    case 'welcome': Net.id = m.id; Net.admin = !!m.admin; if (m.name) Net.name = m.name; if (Net.admin) { G.Career.data.flags.admin = true; G.Career.save(true); G.UI.toast('Angemeldet als Admin', '#ffc83d', 3); } for (const p of m.players || []) Net.addPeer(p); G.UI.toast(`Online im Raum „${Net.room}“ · ${Net.peers.size + 1} Fahrer`, '#3dff9a', 2.5); G.UI.netChanged && G.UI.netChanged(); break;
    case 'join': Net.addPeer(m); G.UI.toast(m.name + ' ist beigetreten', '#3dff9a', 2); G.UI.netChanged && G.UI.netChanged(); break;
    case 'leave': { const p = Net.peers.get(m.id); if (p) { G.UI.toast(p.name + ' hat das Spiel verlassen', '#ffc83d', 2); Net.removePeer(m.id); } G.UI.netChanged && G.UI.netChanged(); break; }
    case 'car': { const p = Net.peers.get(m.id); if (p) { const st = p.buf; Net.removePeer(m.id); const np = Net.addPeer({ id: m.id, name: p.name, admin: p.admin, car: m.car }); np.buf = st; } break; }
    case 's': { const p = Net.peers.get(m.id); if (!p) return; p.buf.push({ t: performance.now(), p: m.p, q: m.q, sp: m.sp || 0, st: m.st || 0, b: !!m.b, n: !!m.n, h: !!m.h }); if (p.buf.length > 30) p.buf.shift(); break; }
    case 'chat': Net.log.push({ name: m.name, m: m.m }); if (Net.log.length > 40) Net.log.shift(); G.UI.radio(escapeHtml(m.name), escapeHtml(m.m), 6000); G.UI.netChanged && G.UI.netChanged(); break;
    case 'race': Net.onRace(m); break;
    case 'fin': Net.results.push(m); Net.results.sort((a, b) => (a.time || 1e9) - (b.time || 1e9)); G.UI.toast(`${m.name}: ${m.time ? U.fmtTime(m.time) : 'nicht beendet'}`, '#05d9e8', 3); G.UI.netChanged && G.UI.netChanged(); break;
    case 'pong': Net.ping = Math.round(performance.now() - m.c); G.UI.netChanged && G.UI.netChanged(true); break;
    case 'notice': G.UI.toast(m.m, '#ffc83d', 4); break;
    case 'env': if (m.weather) G.FX.setWeather(m.weather); if (m.hour !== undefined) G.FX.hour = m.hour; G.UI.toast('Admin hat Wetter/Uhrzeit geändert', '#ffc83d', 2); break;
    case 'announce': G.UI.bigToast(escapeHtml(m.m), 'Ansage vom Admin', '#ffc83d'); break;
    case 'full': G.UI.toast('Raum ist voll (max. 16 Fahrer)', '#ff4d4d', 3); break;
  }
};
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
Net.escape = escapeHtml;
Net.kick = id => Net.admin && Net.send({ t: 'kick', id });
Net.setEnv = (weather, hour) => Net.admin && Net.send({ t: 'env', weather, hour });
Net.announce = text => Net.admin && Net.send({ t: 'announce', m: String(text || '').slice(0, 160) });
Net.chat = function (text) { text = String(text || '').trim().slice(0, 200); if (text) Net.send({ t: 'chat', m: text }); };

/* ------------------------------------------------------------ Mitspieler-Fahrzeuge */
function nameTag(name, admin) {
  const c = U.canvas(256, 64); const g = c.getContext('2d'); g.fillStyle = 'rgba(5,6,10,0.72)'; g.fillRect(0, 8, 256, 48); g.fillStyle = admin ? '#ffc83d' : '#3dff9a'; if (admin) name = '★ ' + name; g.fillRect(0, 8, 6, 48); g.fillStyle = '#fff'; g.font = 'bold 28px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 131, 33);
  const t = new THREE.CanvasTexture(c); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, toneMapped: false })); s.scale.set(3.2, 0.8, 1); s.renderOrder = 10; return s;
}
function safeCfg(car) {
  const spec = CD.byId[car && car.id] && !CD.byId[car.id].civil ? CD.byId[car.id] : CD.byId.zephyr_s15; const base = CD.defaultCfg(spec); const c = (car && car.cfg) || {};
  const num = (v, max, d) => Number.isInteger(v) && v >= 0 && v <= max ? v : d; const col = (v, d) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d;
  base.paint.color = col(c.paint && c.paint.color, base.paint.color); base.paint.color2 = col(c.paint && c.paint.color2, base.paint.color2); if (c.paint && CD.FINISH.some(f => f.id === c.paint.finish)) base.paint.finish = c.paint.finish;
  base.livery = num(c.livery, CD.LIVERY.length - 1, 0); base.kit = num(c.kit, 3, 0); base.spoiler = num(c.spoiler, 4, 0); base.hood = num(c.hood, 3, 0); base.underglow = num(c.underglow, CD.UNDERGLOW.length - 1, 0); base.tint = num(c.tint, 3, 1); base.number = num(c.number, 99, 7);
  if (c.wheels) { base.wheels.style = num(c.wheels.style, CD.WHEELS.length - 1, 0); base.wheels.size = num(c.wheels.size, 3, 0); base.wheels.color = num(c.wheels.color, CD.WHEEL_COLORS.length - 1, 0); }
  return { spec, cfg: base };
}
Net.addPeer = function (info) {
  if (!info || !info.id || info.id === Net.id) return null; if (Net.peers.has(info.id)) Net.removePeer(info.id);
  const { spec, cfg } = safeCfg(info.car); const model = CM.build(spec, cfg, { lod: 0, noShadow: true }); G.Game.scene.add(model.group); const tag = nameTag(String(info.name || 'Fahrer').slice(0, 18), !!info.admin); G.Game.scene.add(tag);
  const p = { id: info.id, admin: !!info.admin, name: String(info.name || 'Fahrer').slice(0, 18), spec, model, tag, buf: [], x: 0, z: 0, spin: 0, visible: false };
  model.group.visible = false; tag.visible = false; Net.peers.set(info.id, p); return p;
};
Net.removePeer = function (id) { const p = Net.peers.get(id); if (!p) return; CM.dispose(p.model); if (p.tag.parent) p.tag.parent.remove(p.tag); p.tag.material.map.dispose(); p.tag.material.dispose(); Net.peers.delete(id); };
Net.clearPeers = function () { for (const id of Array.from(Net.peers.keys())) Net.removePeer(id); };

/* ------------------------------------------------------------ Online-Rennen */
Net.startRace = function (evId) { if (!Net.connected) return; Net.send({ t: 'race', ev: evId }); };
Net.onRace = function (m) {
  const e = G.Career.events.find(x => x.id === m.ev && ONLINE_TYPES.includes(x.type)); if (!e) return; Net.results = []; Net.raceEv = e.id;
  const wait = (m.at - Date.now()) / 1000; G.UI.toast(`${m.by} startet „${e.name}“`, '#05d9e8', 3);
  const G_ = G.Game; if (G_.mode === 'garage') G.UI.closeGarage(); if (G_.mode === 'pause' || G_.mode === 'overlay' || G_.mode === 'map') { document.getElementById('overlay').classList.add('hidden'); document.getElementById('fullmap').classList.add('hidden'); G_.mode = 'drive'; }
  if (G_.mode !== 'drive') return; if (G.Career.active) G.Career.endEvent({ status: 'abort' }); G.Career.startEvent(e, { online: true, cd: Math.min(10, Math.max(1.5, wait)) });
};
Net.sendFinish = function (r) { if (!Net.connected || !r) return; Net.send({ t: 'fin', ev: Net.raceEv || '', time: r.status === 'abort' || r.status === 'lose' && !r.time ? 0 : (r.time || 0), status: r.status }); };

/* ------------------------------------------------------------ Takt: senden & interpolieren */
const _q = new Q(), _q2 = new Q(), _v = new V3();
Net.update = function (dt) {
  const G_ = G.Game, v = G_.player, m = G_.model; if (!Net.connected || !v || !m) return;
  Net.sendT -= dt; if (Net.sendT <= 0) { Net.sendT = Net.RATE; const g = m.group; Net.send({ t: 's', p: [+g.position.x.toFixed(2), +g.position.y.toFixed(2), +g.position.z.toFixed(2)], q: [+g.quaternion.x.toFixed(4), +g.quaternion.y.toFixed(4), +g.quaternion.z.toFixed(4), +g.quaternion.w.toFixed(4)], sp: +v.fwdSpeed.toFixed(1), st: +v.steer.toFixed(3), b: v.input.brake > 0.1, n: v.nitroOn, h: !!G_.headOn }); }
  Net.pingT = (Net.pingT || 0) - dt; if (Net.pingT <= 0) { Net.pingT = 3; Net.send({ t: 'ping', c: performance.now() }); }
  const rt = performance.now() - Net.DELAY;
  for (const p of Net.peers.values()) {
    const b = p.buf; if (!b.length) continue; let a = b[0], c = b[b.length - 1];
    for (let i = 0; i < b.length - 1; i++) if (b[i].t <= rt && b[i + 1].t >= rt) { a = b[i]; c = b[i + 1]; break; }
    const span = Math.max(1, c.t - a.t); let k = (rt - a.t) / span; k = U.clamp(k, 0, 1.4); const gp = p.model.group;
    gp.position.set(a.p[0] + (c.p[0] - a.p[0]) * k, a.p[1] + (c.p[1] - a.p[1]) * k, a.p[2] + (c.p[2] - a.p[2]) * k); _q.set(a.q[0], a.q[1], a.q[2], a.q[3]); _q2.set(c.q[0], c.q[1], c.q[2], c.q[3]); gp.quaternion.copy(_q).slerp(_q2, Math.min(1, k));
    const stale = performance.now() - c.t > 4000; gp.visible = !stale; p.tag.visible = !stale; p.tag.position.set(gp.position.x, gp.position.y + p.spec.H + 1.1, gp.position.z); p.x = gp.position.x; p.z = gp.position.z;
    p.spin += (c.sp / (p.spec.wr || 0.33)) * dt; CM.applyWheels(p.model, [p.spin, p.spin, p.spin, p.spin], c.st, null); CM.setLights(p.model, c.h, c.b, false, 0);
    // Weiche Kollision: eigenes Auto wird vom Mitspieler weggedrückt
    if (!stale) { const dx = v.pos.x - gp.position.x, dz = v.pos.z - gp.position.z, d = Math.hypot(dx, dz); if (d < 3.6 && d > 0.01 && Math.abs(v.pos.y - gp.position.y - v.cgY) < 2.5) { const nx = dx / d, nz = dz / d, pen = 3.6 - d; v.pos.x += nx * pen * 0.6; v.pos.z += nz * pen * 0.6; const vn = v.vel.x * nx + v.vel.z * nz; if (vn < 0) { v.vel.x -= 1.4 * vn * nx; v.vel.z -= 1.4 * vn * nz; if (vn < -5) { G.Audio.impact(Math.min(1, -vn / 20), false); G_.shake = Math.max(G_.shake, 0.3); } } } }
  }
};
})(window.G = window.G || {});
