'use strict';
/* ---------- Multijugador en la misma red wifi: el anfitrión manda sobre el mundo ---------- */
const Net = {
  role: null, conns: new Map(), found: new Map(), state: '', acc: 0, ip: '', bc: null, my: 'n' + Math.random().toString(36).slice(2, 8),
  /* transporte: puente nativo (TCP) o BroadcastChannel para probar en el navegador */
  raw(id, s) { if (NB) NB.send(String(id), s); else this.bc.postMessage({ f: this.my, to: id, k: 'msg', d: s }); },
  channel() { if (NB || this.bc) return; this.bc = new BroadcastChannel('mm_net'); this.bc.onmessage = e => { const m = e.data; if (m.k === 'who' && this.role === 'host') this.bc.postMessage({ f: this.my, k: 'found', d: JSON.stringify({ name: G.wname + ' (' + PROF.name + ')', ip: this.my }) }); if (m.k === 'found') window.onNative('found', '', m.d); if (m.to === this.my) window.onNative(m.k, m.f, m.d); }; },
  startHost() { this.role = 'host'; this.conns.clear(); if (NB) { this.ip = NB.host(G.wname + ' (' + PROF.name + ')'); } else { this.channel(); this.ip = this.my; } },
  scan(on) { this.found.clear(); if (NB) NB.scan(on); else { this.channel(); if (on) this.bc.postMessage({ f: this.my, k: 'who' }); } },
  connect(ip) { this.role = 'client'; this.state = 'Conectando...'; if (NB) { NB.scan(false); NB.connect(ip); } else { this.channel(); this.hostId = ip; this.bc.postMessage({ f: this.my, to: ip, k: 'open' }); setTimeout(() => window.onNative('open', ip, ''), 50); } },
  stop() { if (this.role) { if (NB) NB.close(); else if (this.role === 'client') this.bc.postMessage({ f: this.my, to: this.hostId, k: 'close' }); else for (const c of this.conns.keys()) this.bc.postMessage({ f: this.my, to: c, k: 'close' }); } this.role = null; this.conns.clear(); this.state = ''; },
  up(m) { if (this.role === 'client') this.raw(NB ? 'h' : this.hostId, JSON.stringify(m)); },
  all(m, _, except) { if (this.role !== 'host' || !this.conns.size) return; const s = JSON.stringify(m); for (const [c, q] of this.conns) if (q.pid && q.pid !== except) this.raw(c, s); },
  to(pid, m) { for (const [c, q] of this.conns) if (q.pid === pid) this.raw(c, JSON.stringify(m)); },
  event(type, id, data) {
    if (type === 'found') { try { const f = JSON.parse(data); this.found.set(f.ip, { name: String(f.name).slice(0, 40), ip: String(f.ip), at: performance.now() }); } catch (e) { } return; }
    if (this.role === 'host') { if (type === 'open') this.conns.set(id, { pid: null }); else if (type === 'close') { const c = this.conns.get(id); this.conns.delete(id); if (c && c.pid) { const p = G.players.get(c.pid); G.players.delete(c.pid); if (p) G.sys(p.name + ' se ha ido.'); } } else if (type === 'msg') { let m; try { m = JSON.parse(data); } catch (e) { return; } this.fromClient(id, m); } }
    else if (this.role === 'client') { if (type === 'open') { this.state = 'Recibiendo el mundo...'; if (!NB) this.hostId = id; this.up({ t: 'hi', name: PROF.name, shirt: PROF.shirt, pid: PROF.pid }); } else if (type === 'close' || type === 'fail') { const was = UI.scr === 'juego'; this.role = null; this.state = type === 'fail' ? 'No se pudo conectar. ¿Estáis en el mismo wifi?' : 'La partida se ha cerrado.'; if (was) { G.world = null; } UI.go('multi'); } else if (type === 'msg') { let m; try { m = JSON.parse(data); } catch (e) { return; } this.fromHost(m); } }
  },
  fromClient(c, m) {
    const q = this.conns.get(c); if (!q || !G.world) return; const n = (v, a = -1e5, b = 1e5) => { v = Number(v); return Number.isFinite(v) ? clamp(v, a, b) : 0; }, s = (v, l) => String(v ?? '').slice(0, l);
    if (m.t === 'hi') { let pid = s(m.pid, 16) || 'j' + c; if (G.players.has(pid)) pid += irnd(100, 999); q.pid = pid; const [sx, sy] = G.world.spawn, p = G.newPlayer(pid, s(m.name, 14) || 'Jugador', n(m.shirt, 0, 7) | 0, sx * TS + 8, sy * TS); G.players.set(pid, p); this.raw(c, JSON.stringify({ t: 'w', pid, world: Object.assign(G.world.save(), { cofres: undefined, brotes: undefined }), mods: ACTIVE.mods.map(x => x.builtin ? { id: x.id } : x), h: G.time, we: G.weather, mode: G.mode, name: G.wname })); G.sys(p.name + ' se ha unido.'); return; }
    const p = G.players.get(q.pid); if (!p) return; const near = (x, y, d = 260) => Math.hypot(x - p.x, y - p.y) < d;
    switch (m.t) {
      case 'P': p.x = n(m.x); p.y = n(m.y); p.vx = n(m.vx); p.face = m.f < 0 ? -1 : 1; p.an = ANIM[m.an] ? m.an : 'quieto'; p.af = n(m.af, 0, 7) | 0; p.sw = n(m.sw, -1, 6); p.hk = ITEMS[m.hk] ? m.hk : null; p.hp = n(m.hp, 0, 20); if (m.hu && p.hurt <= 0) p.hurt = .6; break;
      case 'k': if (near(n(m.x) * TS, n(m.y) * TS)) { const id = G.world.get(m.x | 0, m.y | 0); G.fxLocal('romper', m.x * TS + 8, m.y * TS + 8, m.l ? G.world.gbg(m.x | 0, m.y | 0) : id); G.breakAt(m.x | 0, m.y | 0, m.l ? 1 : 0, p.id, !!m.d); } break;
      case 'p': if (near(n(m.x) * TS, n(m.y) * TS) && BID[m.k]) { const x = m.x | 0, y = m.y | 0, b = BLOCKS[m.l ? G.world.gbg(x, y) : G.world.get(x, y)]; if (!b || b.liquid || b.plant) G.placeAt(x, y, m.l ? 1 : 0, m.k, p.id); else G.setBlock(x, y, m.l ? G.world.gbg(x, y) : G.world.get(x, y), m.l ? 1 : 0); } break;
      case 'h': G.hitMob(n(m.id), n(m.d, 0, 60), m.f < 0 ? -1 : 1, p.id); break; case 'bh': bossGolpe(p, n(m.d, 0, 60)); break; case 'bo': if (near(n(m.x), n(m.y))) G.addProj({ k: 'bomba', x: n(m.x), y: n(m.y), vx: n(m.vx, -700, 700), vy: n(m.vy, -900, 700), by: p.id }); break;
      case 'a': G.addProj({ k: 'flecha', x: n(m.x), y: n(m.y), vx: n(m.vx, -400, 400), vy: n(m.vy, -400, 400), dmg: n(m.dmg, 1, 50), by: p.id }); break; case 'pr': { const r = G.projs.get(m.id); if (r && r.foe) { r.vx = -r.vx; r.vy = -r.vy; r.foe = 0; } break; }
      case 'd': G.addDrop(s(m.k, 40), n(m.n, 1, 99) | 0, n(m.x), n(m.y), (m.f < 0 ? -1 : 1) * 120, -90, 1.4); break; case 'tg': { const b = BLOCKS[G.world.get(m.x | 0, m.y | 0)]; if (b && (b.door || b.key === 'puerta_abierta')) G.toggle(m.x | 0, m.y | 0); break; } case 'ig': if (G.world.get(m.x | 0, m.y | 0) === BID.dinamita) G.ignite(m.x | 0, m.y | 0); break;
      case 'co': case 'cp': case 'ct': { const x = m.x | 0, y = m.y | 0, k = s(m.k, 40); if (near(x * TS, y * TS)) G.cofreDo({ t: m.t, x, y, k, n: n(m.n, 1, 99) | 0, i: n(m.i, 0, 26) | 0 }, p.id); else if (m.t === 'cp') G.giveTo(p.id, k, n(m.n, 1, 99) | 0); break; }
      case 'er': if (G.mode === 'crea') G.envRequest({ h: m.h === undefined ? undefined : n(m.h, 0, .999), w: m.w === undefined ? undefined : n(m.w, 0, 2) | 0 }); break; case 'r': if (m.w === 2 || m.w === 4) G.rule(m.w, s(m.k, 40), n(m.x), n(m.y), p.id); break;
      case 'c': { const t = s(m.m, 120); G.say(t, p.name); this.all({ t: 'c', m: t, who: p.name }, null, p.id); break; }
    }
  },
  fromHost(m) {
    if (m.t === 'w') { applyMods(m.mods.map(cleanMod).filter(Boolean)); const mods = ACTIVE.mods; G.begin({ world: World.load(m.world), mods, host: false, mode: m.mode === 'crea' ? 'crea' : 'surv', time: m.h, weather: m.we, name: String(m.name || ''), pid: m.pid }); this.state = ''; UI.go('juego'); return; }
    if (!G.world || UI.scr !== 'juego') return; const W = G.world;
    switch (m.t) {
      case 'b': W.set(m.x, m.y, m.k ? BID[m.k] || 0 : 0, m.l, m.v); break; case 'g': G.gotItem(m.k, m.n); break; case 'cf': if (G.cofre && G.cofre.x === m.x && G.cofre.y === m.y && Array.isArray(m.s)) G.verCofre(m); break; case 'c': G.say(String(m.m).slice(0, 160), m.who, m.who ? null : '#ffc845'); break; case 'e': G.time = m.h; G.weather = m.w; break; case 'fx': if (Array.isArray(m.a)) G.fxLocal(...m.a); break; case 'jm': case 'hl': G.selfMsg(m); break;
      case 'S': {
        if (Math.abs(G.time - m.h) > .003) G.time = m.h; const seen = new Set(); for (const a of m.p) { if (a[0] === G.me.id) continue; seen.add(a[0]); let p = G.players.get(a[0]); if (!p) { p = G.newPlayer(a[0], a[1], a[2], a[3], a[4]); G.players.set(a[0], p); } p.tx = a[3]; p.ty = a[4]; p.face = a[5]; p.an = a[6]; p.af = a[7]; p.sw = a[8]; p.hk = a[9]; p.hp = a[10]; if (a[11] && p.hurt <= 0) p.hurt = .6; } for (const id of [...G.players.keys()]) if (id !== G.me.id && !seen.has(id)) G.players.delete(id);
        const sync = (map, arr, make, upd) => { const s = new Set(); for (const a of arr) { s.add(a[0]); let e = map.get(a[0]); if (!e) { e = make(a); e.id = a[0]; map.set(a[0], e); } upd(e, a); } for (const id of [...map.keys()]) if (!s.has(id)) map.delete(id); };
        sync(G.mobs, m.m, a => ({ k: a[1], x: a[2], y: a[3], vx: 0, vy: 0, w: MOBDEF[a[1]]?.w || 10, h: MOBDEF[a[1]]?.h || 10, an: 0, hurt: 0 }), (e, a) => { if (!MOBDEF[e.k]) return; e.vx = (a[2] - (e.tx ?? a[2])) * 12; e.tx = a[2]; e.ty = a[3]; e.face = a[4]; if (a[5] < e.hp) e.hurt = .25; e.hp = a[5]; e.gan = a[6]; });
        sync(G.drops, m.d, a => ({ k: a[1], n: a[2], x: a[3], y: a[4] }), (e, a) => { e.tx = a[3]; e.ty = a[4]; }); sync(G.projs, m.q, a => ({ k: a[1], x: a[2], y: a[3], t: 0 }), (e, a) => { e.tx = a[2]; e.ty = a[3]; e.vx = a[4]; e.vy = a[5]; e.foe = a[6]; e.dmg = a[7]; });
        if (m.o) { const b = G.boss || (G.boss = newBoss(m.o[0], m.o[1], 1)); b.gx = m.o[0]; b.gy = m.o[1]; b.st = m.o[2]; b.com = m.o[3]; if (m.o[4]) b.flash = .12; if (Math.abs(b.bt - m.o[5]) > .15) b.bt = m.o[5]; b.tr = m.o[6]; b.tx = m.o[7]; b.ty = m.o[8]; b.ca = [m.o[9], m.o[10]]; b.cu = m.o[11]; b.cv = m.o[12]; b.tm = m.o[13]; b.mu = m.o[14]; } else G.boss = null; break; }
    }
  },
  smooth(dt) { const k = 1 - Math.exp(-dt * 14); for (const M of [G.players, G.mobs, G.drops]) for (const e of M.values()) { if (e === G.me || e.tx === undefined) continue; if (Math.abs(e.tx - e.x) > 90) { e.x = e.tx; e.y = e.ty; } e.x = lerp(e.x, e.tx, k); e.y = lerp(e.y, e.ty, k); if (e.gan !== undefined) { e.an = e.gan; e.hurt -= dt; } } for (const q of G.projs.values()) { q.x += q.vx * dt; q.y += q.vy * dt; q.x = lerp(q.x, q.tx += q.vx * dt, k); q.y = lerp(q.y, q.ty += q.vy * dt, k); q.t += dt; } const b = G.boss; if (b && b.gx !== undefined) { b.x = lerp(b.x, b.gx, k * .7); b.y = lerp(b.y, b.gy, k * .7); } },
  tick(dt) {
    if (!this.role || !G.world) return; this.acc += dt; if (this.acc < .075) return; this.acc = 0; const r = Math.round, p = G.me, L = (q) => [q.id, q.name, q.shirt, r(q.x), r(q.y), q.face, q.an, q.af, r(q.sw * 10) / 10, q.hk, q.hp, q.hurt > .4 ? 1 : 0];
    if (this.role === 'client') { this.up({ t: 'P', x: r(p.x), y: r(p.y), vx: r(p.vx), f: p.face, an: p.an, af: p.af, sw: r(p.sw * 10) / 10, hk: p.hk, hp: p.hp, hu: p.hurt > .4 ? 1 : 0 }); return; }
    if (!this.conns.size) return; const b = G.boss; this.all({ t: 'S', h: r(G.time * 1e4) / 1e4, p: [...G.players.values()].map(L), m: [...G.mobs.values()].map(m => [m.id, m.k, r(m.x), r(m.y), m.face, r(m.hp), r(m.an * 10) / 10]), d: [...G.drops.values()].map(d => [d.id, d.k, d.n, r(d.x), r(d.y)]), q: [...G.projs.values()].map(q => [q.id, q.k, r(q.x), r(q.y), r(q.vx), r(q.vy), q.foe ? 1 : 0, q.dmg || 0]), o: b ? [r(b.x), r(b.y), b.st, b.com, b.flash > 0 ? 1 : 0, r(b.bt * 100) / 100, r(b.tr * 10) / 10, r(b.tx), r(b.ty), r(b.ca[0]), r(b.ca[1]), b.cu, r(b.cv * 10) / 10, r(b.tm * 10) / 10, r(b.mu * 10) / 10] : 0 });
  },
};
window.onNative = (t, id, d) => Net.event(t, id, d);
