'use strict';
/* ---------- Partida: jugador, criaturas, objetos, reglas y dibujado ---------- */
const G = {
  world: null, me: null, players: new Map(), mobs: new Map(), drops: new Map(), projs: new Map(), parts: [], flames: [], boss: null, msgs: [], inv: [], sel: 0, time: .34, weather: 0, wet: 0, mode: 'surv', host: true, eid: 1, shake: 0, flash: 0, cam: { x: 0, y: 0 }, now: 0, layer: 0, slot: null, acc: 0, bossKills: 0,

  /* ----- comienzo y guardado ----- */
  begin(o) {
    applyMods(o.mods); this.world = o.world; this.host = o.host; this.mode = o.mode; this.time = o.time ?? .34; this.weather = o.weather || 0; this.wet = this.weather ? 1 : 0; this.slot = o.slot || null; this.wname = o.name || ''; this.day = o.day || 1;
    for (const m of [this.players, this.mobs, this.drops, this.projs]) m.clear(); this.parts = []; this.boss = null; this.msgs = []; this.eid = 1; this.inv = Array(36).fill(null); this.arm = Array(4).fill(null); if (o.host) this.jug = o.jug || {}; Bot.nada(); this.sel = 0; this.layer = 0; this.mine = null; this.cofre = null; this.sl = 0; this.lastRain = [];
    const [sx, sy] = this.world.spawn; this.me = this.newPlayer(o.pid || 'yo', PROF.name, PROF.shirt, sx * TS + 8, (sy + 1) * TS); this.players.set(this.me.id, this.me);
    const p = o.player; if (p) { this.me.x = p.x; this.me.y = p.y; this.me.hp = p.hp || 20; this.inv = p.inv.map(s => s && ITEMS[s.k] ? s : null); while (this.inv.length < 36) this.inv.push(null); (p.arm || []).forEach((s, i) => { if (s && ITEMS[s.k]?.parte === i) this.arm[i] = s; }); this.giftDone = p.gift; this.me.bed = p.bed || null; if (!o.host) this.desatasca(); }
    else { this.giftDone = false; if (this.mode === 'crea') ['pico_cristal', 'espada_cristal', 'hierba', 'piedra', 'tablas', 'ladrillo', 'vidrio', 'antorcha', 'dinamita'].forEach((k, i) => { this.inv[i] = { k, n: ITEMS[k].max }; }); else { this.give('pico_madera', 1); this.give('espada_madera', 1); this.give('hacha_madera', 1); this.give('antorcha', 5); this.give('manzana', 3); } }
    /* espectador: sin vida, así ni criaturas ni jugadores lo ven */
    if (this.mode === 'espe' || p && p.esp) { this.me.esp = 1; this.me.hp = 0; }
    if (ACTIVE.boss && !this.giftDone) { PIEZAS.forEach(q => this.give(...q)); this.giftDone = true; } if (o.boss && ACTIVE.boss) this.boss = Object.assign(newBoss(o.boss.x, o.boss.y, 1), o.boss, { tr: 2 }); ACTIVE.mods.forEach(m => { if (!p && !m.builtin) { m.blocks.forEach(b => this.give(b.id, 16)); m.items.forEach(b => this.give(b.id, b.kind === 'comida' ? 5 : 1)); } });
    if (ACTIVE.boss && !DIBUJO) { for (const s of [2, 3, 4, 5, 6]) bossBody(s); for (let i = 0; i < 7; i++) infection(i); }
    if (o.host && o.bot) Bot.carga(o.bot); this.snapCam(); this.say(this.host ? '¡Bienvenido a ' + (this.wname || 'tu mundo') + '!' : o.vuelve ? 'Has vuelto a la partida.' : 'Te has unido a la partida.');
  },
  newPlayer(id, name, shirt, x, y) { return { id, name, shirt, x, y, vx: 0, vy: 0, w: 10, h: 27, face: 1, hp: 20, an: 'quieto', af: 0, at: 0, sw: -1, hk: null, hurt: 0, air: 10, reg: 0, off: 0, dead: 0 }; },
  /* por si han construido donde estaba el jugador */
  desatasca() { const p = this.me, W = this.world; while (p.y > 40 && [1, 14, 26].some(d => W.solid(Math.floor(p.x / TS), Math.floor((p.y - d) / TS)))) p.y -= TS; },
  /* lo que se guarda de cada jugador; el invitado se lo envía al anfitrión, que lo escribe con el mundo */
  estado() { const m = this.me, S = m.bed || this.world.spawn, [x, y] = m.dead > 0 ? [S[0] * TS + 8, (S[1] + 1) * TS] : dentro(m) ? m.ex || [S[0] * TS + 8, S[1] * TS] : [m.x, m.y]; return { x: Math.round(x), y: Math.round(y * 10) / 10, hp: m.dead > 0 ? 20 : m.hp, inv: this.inv, arm: this.arm, gift: this.giftDone, bed: m.bed, esp: m.esp || m.dead > 0 && this.mode === 'extr' ? 1 : undefined }; },
  saveGame() { if (!this.host || !this.slot || !this.world) return; const b = this.boss, boss = b && b.st < 7 ? { x: b.x, y: b.y, st: b.st, com: b.com, k: b.k, ca: b.ca, cu: b.cu, tm: b.tm } : null; store.set('w_' + this.slot, { world: this.world.save(), time: this.time, day: this.day, weather: this.weather, boss, player: this.estado(), jug: this.jug, bot: Bot.guarda() }); const L = store.get('worlds') || [], e = L.find(w => w.id === this.slot); if (e) { e.day = this.day; e.last = Date.now(); store.set('worlds', L); } },
  say(t, who, col) { this.msgs.push({ t, who, col, at: performance.now() }); if (this.msgs.length > 60) this.msgs.shift(); if (who) Snd.play('chat'); },
  sys(t) { this.say(t, null, '#ffc845'); if (Net.role === 'host') Net.all({ t: 'c', m: t }); },

  /* ----- acciones con autoridad (sólo anfitrión o partida individual) ----- */
  setBlock(x, y, id, layer = 0, lv = 0) { const old = layer ? 0 : this.world.get(x, y); if (old === BID.cofre && id !== old) this.vaciar(x, y); this.world.set(x, y, id, layer, lv); if (Net.role === 'host') Net.all({ t: 'b', x, y, k: id ? BLOCKS[id].key : '', l: layer, v: lv }); if (id !== old) { if (old === BID.cama && this.world.get(x + 1, y) === BID.cama_pie) this.setBlock(x + 1, y, 0); if (old === BID.cama_pie && this.world.get(x - 1, y) === BID.cama) this.setBlock(x - 1, y, 0); if (id && !layer && this.host) { this.armar(x, y, id); if (BLOCKS[id].brote) this.world.brotes[x + ',' + y] = [rnd(50, 80)]; } } },
  /* la estructura del dibujo: tres calaveras, bloque de comandos entre arena de almas y otra arena debajo */
  armar(x, y, id) {
    if (!ACTIVE.boss || this.boss || ![BID.arena_almas, BID.calavera_umbria, BID.bloque_comandos].includes(id)) return; const A = BID.arena_almas, C = BID.calavera_umbria, T = [[0, 0, BID.bloque_comandos], [-1, 0, A], [1, 0, A], [0, 1, A], [-1, -1, C], [0, -1, C], [1, -1, C]];
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (T.every(([a, c, k]) => this.world.get(x + i + a, y + j + c) === k)) { for (const [a, c] of T) this.setBlock(x + i + a, y + j + c, 0); return this.summon((x + i) * TS + 8, (y + j) * TS + 8); }
  },
  /* árboles plantados: brote, arbolito y, si hay sitio, el tronco sube y se abre la copa.
     brotes['x,y'] = [segundos que faltan, altura, paso]; se guarda con el mundo */
  suelo(x, y) { return ['hierba', 'tierra', 'nieve'].includes(BLOCKS[this.world.get(x, y)]?.key); },
  hueco(x, y) { const b = BLOCKS[this.world.get(x, y)]; return this.world.in(x, y) && (!b || b.plant || b.leaf); },
  sitio(x, y) { let n = 0; while (n < 9 && (!n || this.hueco(x, y - n))) n++; return n; },
  tickBrotes(dt) {
    const W = this.world; for (const k in W.brotes) {
      const q = W.brotes[k]; if ((q[0] -= dt) > 0) continue; const [x, y] = k.split(',').map(Number), b = BLOCKS[W.get(x, y)];
      if (q[1]) { this.subir(k, q, x, y); continue; } if (!b || !b.brote) { delete W.brotes[k]; continue; }
      if (b.brote === 1) { this.setBlock(x, y, b.pino ? BID.arbolito_pino : BID.arbolito); this.fx('hoja', x * TS + 8, y * TS + 6); continue; }
      const n = this.sitio(x, y); if (n < 6) { q[0] = 10; continue; } W.brotes[k] = [0, Math.min(n - 1, irnd(5, 8)), 0, b.pino ? 1 : 0];
    }
  },
  subir(k, q, x, y) {
    const W = this.world, [, h, n, pino] = q, C = World.copa(x, pino), top = y + 1 - h; if (n && !BLOCKS[W.get(x, y)]?.trunk) { delete W.brotes[k]; return; }
    q[0] = .1; q[2]++; if (n < h) { if (n && !this.hueco(x, y - n)) { q[1] = q[2] = n; return; } this.setBlock(x, y - n, BID.arbol); this.fx('hoja', x * TS + 8, (y - n) * TS); return; }
    /* la copa se abre de abajo arriba, sin tapar construcciones ni meterse en casas */
    const f = 3 - (n - h); if (f < -4) { delete W.brotes[k]; return; }
    for (const [dx, dy] of C) { const a = x + dx, c = top + dy, o = BLOCKS[W.get(a, c)]; if (dy !== f || !W.in(a, c) || o && (!o.plant || o.brote) || W.gbg(a, c) && !W.gbg(x, top)) continue; this.setBlock(a, c, pino ? BID.hojas_pino : BID.hojas); } this.fx('hoja', x * TS + rnd(-16, 32), (top + f) * TS + 8);
  },
  /* si no queda ningún árbol cerca de un jugador, al rato brota uno solo */
  hayArbol(cx, r = 40) { const W = this.world; for (let x = Math.max(0, cx - r); x <= Math.min(W.w - 1, cx + r); x++) for (let t = W.topAt(x), y = t; y < t + 16; y++) { const b = BLOCKS[W.get(x, y)]; if (b && (b.trunk || b.brote)) return true; if (b && b.solid) break; } return false; },
  silvestre(cx) {
    const W = this.world; for (let i = 0; i < 24; i++) {
      const x = cx + (Math.random() < .5 ? -1 : 1) * irnd(7, 34); if (x < 5 || x > W.w - 6) continue; let y = W.topAt(x); if (BLOCKS[W.get(x, y)]?.plant) y++; if (!this.suelo(x, y) || !W.solid(x, y + 1) || W.gbg(x, y - 1)) continue;
      let ok = true; for (let a = -4; a <= 4 && ok; a++) for (let c = 1; c <= 11; c++) { const b = BLOCKS[W.get(x + a, y - c)]; if (W.gbg(x + a, y - c) && c > 3 || b && !b.plant && !(c < 4 && ['hierba', 'tierra', 'nieve', 'piedra', 'arena'].includes(b.key))) { ok = false; break; } }
      if (!ok) continue; this.setBlock(x, y - 1, W.get(x, y) === BID.nieve || W.biome(x) === 3 && Math.random() < .3 ? BID.brote_pino : BID.brote); return true;
    } return false;
  },
  tickBosque(dt) {
    this.bq = (this.bq || 0) + dt; if (this.bq < 2) return; const d = this.bq; this.bq = 0; if (this.boss) return;
    for (const p of this.humanos()) { if (dentro(p)) continue; const cx = Math.floor(p.x / TS); if (this.hayArbol(cx)) { p.arb = null; continue; } p.arb = (p.arb ?? rnd(40, 120)) - d; if (p.arb <= 0) p.arb = this.silvestre(cx) ? null : 15; }
  },
  /* cofres: el contenido vive en el mundo del anfitrión; los demás piden cada cambio */
  caja(x, y) { const k = x + ',' + y; return this.world.cofres[k] || (this.world.cofres[k] = Array(27).fill(null)); },
  vaciar(x, y) { const k = x + ',' + y, c = this.world.cofres[k]; delete this.world.cofres[k]; if (c) for (const s of c) if (s) this.addDrop(s.k, s.n, x * TS + 8, y * TS + 8, undefined, undefined, undefined, s.d); },
  cofreDo(m, pid = this.me.id) {
    if (!this.host) return Net.up(m); if (this.world.get(m.x, m.y) !== BID.cofre) { if (m.t === 'cp') this.giveTo(pid, m.k, m.n, m.d); return; } const c = this.caja(m.x, m.y);
    if (m.t === 'cp') { const mx = ITEMS[m.k]?.max; if (!mx) return; let n = m.n; for (const s of c) if (s && s.k === m.k && s.n < mx && n) { const q = Math.min(n, mx - s.n); s.n += q; n -= q; } for (let i = 0; i < 27 && n > 0; i++) if (!c[i]) { const q = Math.min(n, mx); c[i] = m.d ? { k: m.k, n: q, d: m.d } : { k: m.k, n: q }; n -= q; } if (n) this.giveTo(pid, m.k, n, m.d); }
    if (m.t === 'ct') { const s = c[m.i]; if (s && s.k === m.k) { c[m.i] = null; this.giveTo(pid, s.k, s.n, s.d); } }
    const r = { t: 'cf', x: m.x, y: m.y, s: c }; if (m.t === 'co') { if (pid === this.me.id) this.verCofre(r); else Net.to(pid, r); } else if (Net.role === 'host') Net.all(r);
  },
  verCofre(m) { this.cofre = { x: m.x, y: m.y, s: m.s }; }, room(k) { return this.inv.some(s => !s || s.k === k && s.n < ITEMS[k].max); },
  /* camas: ocupan dos casillas, con la almohada a la izquierda */
  huecoCama(x, y) { const W = this.world, ok = a => { const b = BLOCKS[W.get(a, y)], s = BLOCKS[W.get(a, y + 1)]; return (!b || b.plant) && s && (s.solid || s.plat); }; return !ok(x) ? null : ok(x + 1) ? x : ok(x - 1) ? x - 1 : null; },
  esDia() { return this.time > .25 && this.time < .78; },
  dormir(x, y) {
    const p = this.me; if (this.world.get(x, y) === BID.cama_pie) x--; p.bed = [x, y]; if (this.boss) return this.tip('¡No puedes dormir con la tormenta aquí!'); if (this.esDia()) return this.tip('Volverás a aparecer aquí. Se duerme de noche');
    p.zz = { t: 0 }; p.x = (x + 1) * TS; p.y = (y + 1) * TS; p.vx = p.vy = p.fall = 0; p.off = 0; p.face = 1; this.mine = null;
  },
  despertar() { const p = this.me; if (!p.zz) return; p.zz = null; p.an = 'quieto'; },
  amanecer() { if (this.time >= .5) this.day++; this.setTime(.27); this.setWeather(0); this.sys('¡Buenos días! Día ' + this.day); this.despertar(); this.saveGame(); },
  addDrop(k, n, x, y, vx, vy, hold = .4, d = 0) { if (!ITEMS[k] || n < 1) return; const id = this.eid++; this.drops.set(id, { id, k, n, x, y, vx: vx ?? rnd(-40, 40), vy: vy ?? -80, w: 8, h: 8, t: 0, hold, d }); if (this.drops.size > 90) this.drops.delete(this.drops.keys().next().value); },
  addProj(p) { p.id = this.eid++; p.t = 0; this.projs.set(p.id, p); },
  spawnMob(k, x, y) { const d = MOBDEF[k]; if (!d || this.mobs.size > 48) return null; const m = { id: this.eid++, k, x, y, vx: 0, vy: 0, w: d.w, h: d.h, hp: d.hp, face: 1, an: Math.random() * 8, st: 0, th: 0, hurt: 0, cd: 1 }; this.mobs.set(m.id, m); return m; },
  setWeather(w) { this.weather = w; if (Net.role === 'host') this.pushEnv(); }, setTime(t) { this.time = t; if (Net.role === 'host') this.pushEnv(); }, pushEnv() { Net.all({ t: 'e', h: this.time, w: this.weather }); },
  envRequest(o) { if (this.host) { if (o.h !== undefined) this.setTime(o.h); if (o.w !== undefined) this.setWeather(o.w); } else Net.up({ t: 'er', h: o.h, w: o.w }); },
  humanos() { return [...this.players.values()].filter(p => p.id !== BOT); },
  nearest(x, y, r, sinBot) { let b = null, bd = r; for (const p of this.players.values()) { if (p.hp <= 0 || p.id === BOT && (sinBot || Bot.off)) continue; const d = Math.hypot(p.x - x, p.y - 14 - y); if (d < bd) { bd = d; b = p; } } return b; },
  giveTo(pid, k, n, d) { if (pid === BOT) pid = Bot.dueno().id; if (pid === this.me.id) this.gotItem(k, n, d); else Net.to(pid, { t: 'g', k, n, d: d || undefined }); },
  gotItem(k, n, d) { const l = this.give(k, n, d); Snd.play('pick', .7); if (BLOCKS[BID[k]]?.brote && !this.avBrote) { this.avBrote = true; this.tip('Planta el brote sobre tierra y crecerá'); } if (l) this.dropItem(k, l, d); },
  hitMob(id, dmg, kx, by) {
    const m = this.mobs.get(id); if (!m) return; const d = MOBDEF[m.k]; m.hp -= dmg; m.hurt = .25; m.vx = kx * 130; m.vy = -110; m.scare = 3; this.fx('golpe', m.x, m.y - m.h / 2, Math.round(dmg)); if (m.hp > 0) return;
    this.mobs.delete(id); this.fx('puf', m.x, m.y - m.h / 2); d.drop.forEach(([k, a, b]) => { const n = irnd(a, b); if (n) this.addDrop(k, n, m.x, m.y - 10); }); this.rule(3, m.k, m.x, m.y - 8, by);
  },
  explode(x, y, r, dmg = 12) {
    this.fx('boom', x, y, r); const R0 = Math.ceil(r / TS), cx = Math.floor(x / TS), cy = Math.floor(y / TS);
    for (let j = -R0; j <= R0; j++) for (let i = -R0; i <= R0; i++) { if (Math.hypot(i, j) * TS > r + rnd(-6, 6)) continue; const id = this.world.get(cx + i, cy + j), b = BLOCKS[id]; if (!b || b.hard > 5 || b.liquid) continue; this.setBlock(cx + i, cy + j, 0); if (b.key === 'dinamita') this.projs.set(this.eid, { id: this.eid++, k: 'tnt', x: (cx + i) * TS + 8, y: (cy + j) * TS + 8, vx: rnd(-50, 50), vy: -120, t: 0, fuse: rnd(.3, .8) }); else if (b.drop && ITEMS[b.drop] && Math.random() < .35) this.addDrop(b.drop, 1, (cx + i) * TS + 8, (cy + j) * TS + 8); }
    for (const m of [...this.mobs.values()]) if (Math.hypot(m.x - x, m.y - 8 - y) < r * 1.4) this.hitMob(m.id, dmg, Math.sign(m.x - x)); if (this.boss && bossHitTest(this.boss, x, y, r)) bossHurt(this.boss);
  },
  breakAt(x, y, layer, pid, drop) {
    const W = this.world, id = layer ? W.gbg(x, y) : W.get(x, y), b = BLOCKS[id]; if (!b || b.hard > 90 || b.liquid) return; if (!layer) Bot.vio(pid, b.key, x, y); this.setBlock(x, y, 0, layer); const px = x * TS + 8, py = y * TS + 8; if (drop && b.drop && ITEMS[b.drop]) this.addDrop(b.drop, 1, px, py);
    if (!layer && b.trunk) { if (BLOCKS[W.get(x, y - 1)]?.trunk) this.breakAt(x, y - 1, 0, pid, drop); else { let cae = 0, pino = 0; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const q = BLOCKS[W.get(x + i, y + j)]; if (!q || !q.leaf) continue; let keep = false; for (let k = -4; k <= 4 && !keep; k++) for (let l = 0; l < 6; l++) if (BLOCKS[W.get(x + i + k, y + j + l)]?.trunk) { keep = true; break; } if (!keep) { cae++; if (q.key === 'hojas_pino') pino++; this.setBlock(x + i, y + j, 0); this.fx('hoja', (x + i) * TS + 8, (y + j) * TS + 8, W.get(x, y)); if (Math.random() < .07) this.addDrop('manzana', 1, (x + i) * TS + 8, (y + j) * TS + 8); if (Math.random() < .06) this.addDrop('palo', 1, (x + i) * TS + 8, (y + j) * TS + 8); } } if (cae > 7) this.addDrop(pino * 2 > cae ? 'brote_pino' : 'brote', Math.random() < .4 ? 2 : 1, px, py); } }
    if (b.leaf && drop) { const r = Math.random(); if (r < .12) this.addDrop('manzana', 1, px, py); else if (r < .2) this.addDrop(b.key === 'hojas_pino' ? 'brote_pino' : 'brote', 1, px, py); } if (!layer) { if (b.door || b.key === 'puerta_abierta') for (const d of [-1, 1]) { const o = BLOCKS[W.get(x, y + d)]; if (o && (o.door || o.key === 'puerta_abierta')) { this.setBlock(x, y + d, 0); break; } } this.rule(0, b.key, px, py, pid); }
  },
  placeAt(x, y, layer, k, pid) { const id = BID[k], b = BLOCKS[id]; if (!b) return; Bot.puso(pid, k); if (k === 'cama') { const a = this.huecoCama(x, y); if (a === null) { this.giveTo(pid, k, 1); return; } this.setBlock(a, y, id); this.setBlock(a + 1, y, BID.cama_pie); } else if (b.door) { const up = !this.world.get(x, y - 1), dn = !this.world.get(x, y + 1); this.setBlock(x, y, id); if (up) this.setBlock(x, y - 1, id); else if (dn) this.setBlock(x, y + 1, id); } else this.setBlock(x, y, id, layer); if (!layer) this.rule(1, k, x * TS + 8, y * TS + 8, pid); },
  toggle(x, y) { const id = this.world.get(x, y), n = id === BID.puerta ? BID.puerta_abierta : BID.puerta; for (const d of [0, -1, 1]) if (this.world.get(x, y + d) === id) this.setBlock(x, y + d, n); this.fx('sfx', x * TS, y * TS, 'wood'); },
  ignite(x, y) { this.setBlock(x, y, 0); this.addProj({ k: 'tnt', x: x * TS + 8, y: y * TS + 14, vx: 0, vy: -60, fuse: 2 }); },
  summon(x, y) { if (this.boss) return; this.boss = newBoss(x, y, this.humanos().length); this.setWeather(2); if (this.time > .25 && this.time < .75) this.setTime(.8); this.fx('evo', this.boss.x, this.boss.y, 0); this.sys('¡El guardián de huesos ha despertado!'); },
  /* reglas creadas en los mods */
  rule(w, k, x, y, pid) {
    if (!this.host || !ACTIVE.rules.length || this.ruleDepth > 2) return; this.ruleDepth = (this.ruleDepth || 0) + 1;
    for (const r of ACTIVE.rules) { if (r.w !== w || r.a !== k) continue; const p = this.players.get(pid) || this.nearest(x, y, 400);
      switch (r.t) { case 0: this.explode(x, y, 40, 10); break; case 1: this.spawnMob(r.b, x, y); break; case 2: if (p) this.giveTo(p.id, r.b, 1); break; case 3: if (p) this.toP(p.id, { t: 'jm' }); break; case 4: if (p) this.toP(p.id, { t: 'hl', n: 6 }); break; case 5: this.bolt(x, y); break; case 6: this.setWeather((this.weather + 1) % 3); break; case 7: this.sys(r.b); break; } }
    this.ruleDepth--;
  },
  toP(pid, m) { if (pid === BOT) pid = Bot.dueno().id; if (pid === this.me.id) this.selfMsg(m); else Net.to(pid, m); },
  selfMsg(m) { const p = this.me; if (m.t === 'jm') { p.vy = -430; p.fall = 0; p.boost = 1; Snd.play('jump'); } if (m.t === 'hl') { p.hp = Math.min(20, p.hp + m.n); this.fxLocal('cura', p.x, p.y - 14); } },
  bolt(x, y) { const tx = Math.floor(x / TS), ty = Math.min(this.world.topAt(tx) * TS, y + 8); this.fx('rayo', x, ty); for (const m of [...this.mobs.values()]) if (Math.hypot(m.x - x, m.y - ty) < 34) this.hitMob(m.id, 8, 1); },
  fx(...a) { this.fxLocal(...a); if (Net.role === 'host') Net.all({ t: 'fx', a: a.map(v => typeof v === 'number' ? Math.round(v) : v) }); },

  /* ----- efectos visuales y sonido ----- */
  part(x, y, vx, vy, c, l, o) { if (this.parts.length < 420) this.parts.push(Object.assign({ x, y, vx, vy, c, l, m: l, g: 380, s: 2 }, o)); },
  vol(x, y) { return this.me ? clamp(1.15 - Math.hypot(x - this.me.x, y - this.me.y) / 420, 0, 1) : 1; },
  fxLocal(k, x, y, a, b, c) {
    const v = this.vol(x, y), burst = (n, cols, sp, o) => { for (let i = 0; i < n; i++) { const q = Math.random() * 6.283, s = rnd(sp * .3, sp); this.part(x, y, Math.cos(q) * s, Math.sin(q) * s - sp * .3, cols[i % cols.length], rnd(.3, .8), o); } };
    switch (k) {
      case 'sfx': Snd.play(a, v); break;
      case 'romper': { const B = BLOCKS[a]; if (!B) break; for (let i = 0; i < 12; i++) this.part(x + rnd(-6, 6), y + rnd(-6, 6), rnd(-60, 60), rnd(-110, 10), B.cols[i % B.cols.length], rnd(.3, .7), { s: irnd(1, 3) }); Snd.play(B.snd, v); break; }
      case 'hoja': for (let i = 0; i < 4; i++) this.part(x + rnd(-6, 6), y, rnd(-16, 16), rnd(5, 20), R.hierba[irnd(1, 4)], rnd(.8, 1.6), { g: 14 }); Snd.play('soft', v * .6); break;
      case 'golpe': burst(7, ['#ffffff', '#ffc845', '#f5745a'], 110); if (a) this.part(x, y - 8, rnd(-10, 10), -46, '#ffffff', .8, { txt: String(a), g: 40 }); Snd.play('hit', v); break;
      case 'puf': burst(16, ['#ffffff', '#c9c8c8', '#9c98a4'], 70, { g: -30, s: 3 }); Snd.play('muerte', v * .6); break;
      case 'cura': for (let i = 0; i < 8; i++) this.part(x + rnd(-10, 10), y + rnd(-10, 10), 0, -30, '#f5745a', rnd(.5, .9), { g: 0, heart: 1 }); Snd.play('eat', v); break;
      case 'boom': burst(46, ['#fffbe0', '#ffc845', '#e8932a', '#5b5d6c', '#3a3b49'], 230, { g: 60, s: 4 }); this.flames.push({ x, y, r: a * 1.6, t: .35, c: '#ffc870' }); this.shake = Math.max(this.shake, 7 * v); Snd.play('boom', v); if (!this.me.dead) { const p = this.me, d = Math.hypot(p.x - x, p.y - 14 - y); if (d < a * 1.3) { this.damage(Math.round(9 * (1 - d / a / 1.5)), Math.sign(p.x - x)); p.vy = -200; } } break;
      case 'rayo': this.bolts = this.bolts || []; this.bolts.push({ x, y, t: .35, s: Math.random() * 999 | 0 }); this.flash = .5; this.flames.push({ x, y, r: 90, t: .3, c: '#a9c8ff' }); burst(14, ['#ffffff', '#cdf1fb'], 130); Snd.play('trueno', Math.max(.4, v)); if (Math.hypot(this.me.x - x, this.me.y - y) < 26) this.damage(4, 1); break;
      case 'evo': this.shake = 9; this.flash = .3; burst(50, M.slice(2), 260, { g: 0, s: 3 }); this.flames.push({ x, y, r: 150, t: .6, c: '#b26ce2' }); Snd.play('rugido', 1); break;
      case 'muerte': for (let i = 0; i < 4; i++) burst(36, i % 2 ? M.slice(2) : ['#ffffff', '#ffc845', '#e8932a'], 120 + i * 90, { g: 20, s: 4 }); this.flames.push({ x, y, r: 220, t: 1.1, c: '#ffc870' }); this.flash = .9; this.shake = 14; Snd.play('boom', 1); Snd.play('win', 1); this.bossKills++; break;
      case 'cubo': burst(30, ['#ffa300', '#ffffff', '#ffec27'], 190, { s: 3 }); this.part(x, y - 30, 0, -40, '#ffffff', 1, { txt: a + ' DE 4', g: 20 }); this.shake = 8; Snd.play('boom', v * .7); break;
      case 'trozo': burst(12, ['#1f1629', '#2b1240', M[3]], 90, { s: 6, g: 260 }); Snd.play('stone', v * .6); break;
      case 'rip': { const B = BLOCKS[a]; if (B) { this.part(x, y, 0, 0, B.cols[0], 1.5, { g: 0, blk: a, tx: b, ty: c, ox: x, oy: y }); burst(3, B.cols, 60); if (Math.random() < .35) Snd.play('stone', v * .4); } break; }
    }
  },

  /* ----- inventario ----- */
  give(k, n, d) { const mx = ITEMS[k]?.max; if (!mx) return 0; for (const s of this.inv) if (s && s.k === k && s.n < mx) { const q = Math.min(n, mx - s.n); s.n += q; n -= q; if (!n) return 0; } for (let i = 0; i < this.inv.length && n > 0; i++) if (!this.inv[i]) { const q = Math.min(n, mx); this.inv[i] = d ? { k, n: q, d } : { k, n: q }; n -= q; } return n; },
  count(k) { return this.inv.reduce((a, s) => a + (s && s.k === k ? s.n : 0), 0); },
  take(k, n) { for (let i = this.inv.length - 1; i >= 0 && n > 0; i--) { const s = this.inv[i]; if (s && s.k === k) { const q = Math.min(n, s.n); s.n -= q; n -= q; if (!s.n) this.inv[i] = null; } } },
  use1() { if (this.mode === 'crea') return; const s = this.inv[this.sel]; if (s && --s.n <= 0) this.inv[this.sel] = null; },
  /* desgaste: d son los usos gastados de un hueco; al llegar a dur se rompe */
  gasta(s, n = 1) {
    const it = s && ITEMS[s.k]; if (!it || !it.dur || n < 1 || this.mode === 'crea') return; const q = it.dur - (s.d || 0); s.d = (s.d || 0) + n; if (s.d < it.dur) { if (q > it.dur * .1 && it.dur - s.d <= it.dur * .1) this.tip(it.name + ': a punto de romperse'); return; }
    for (const L of [this.inv, this.arm]) { const i = L.indexOf(s); if (i >= 0) L[i] = null; } const p = this.me, c = it.pix.d.filter(v => v >= 0); for (let i = 0; i < 14; i++) this.part(p.x + p.face * 8 + rnd(-5, 5), p.y - 16 + rnd(-5, 5), rnd(-70, 70), rnd(-120, 0), '#' + c[irnd(0, c.length - 1)].toString(16).padStart(6, '0'), .6); Snd.play('romper'); this.tip('Se rompió: ' + it.name);
  },
  /* junta dos piezas iguales gastadas: suma lo que les queda y un 5 % más */
  repara(i, j) { const a = this.inv[i], b = this.inv[j], D = ITEMS[a.k].dur; if (!D || a.k !== b.k || !a.d && !b.d) return false; b.d = Math.max(0, D - Math.floor(D - (a.d || 0) + D - (b.d || 0) + D * .05)); if (!b.d) delete b.d; this.inv[i] = null; Snd.play('craft'); this.tip('Reparado: ' + ITEMS[b.k].name); return true; },
  /* armadura */
  poner(i) { const s = this.inv[i], it = s && ITEMS[s.k]; if (!it || it.kind !== 'armadura') return false; this.inv[i] = this.arm[it.parte]; this.arm[it.parte] = s; Snd.play('place'); return true; },
  quitar(j) { const s = this.arm[j], i = this.inv.indexOf(null); if (!s) return; if (i < 0) return this.tip('No te cabe nada más'); this.inv[i] = s; this.arm[j] = null; Snd.play('ui'); },
  reduce(n, arm) { const [def, ten] = this.defensa(arm); return Math.round(n * (1 - Math.min(20, Math.max(def / 5, def - 4 * n / (ten + 8))) / 25) * 10) / 10; },
  defensa(arm = this.arm) { let def = 0, ten = 0; for (const s of arm) if (s) { def += ITEMS[s.k].def; ten += ITEMS[s.k].ten; } return [def, ten]; },
  held() { const s = this.inv[this.sel]; return s ? ITEMS[s.k] : null; },
  dropItem(k, n, d) { const p = this.me; if (this.host) this.addDrop(k, n, p.x + p.face * 8, p.y - 18, p.face * 120, -90, 1.4, d); else Net.up({ t: 'd', k, n, d: d || undefined, x: p.x + p.face * 8, y: p.y - 18, f: p.face }); },
  nearStation(k) { const p = this.me, cx = Math.floor(p.x / TS), cy = Math.floor((p.y - 14) / TS); for (let j = -3; j <= 3; j++) for (let i = -5; i <= 5; i++) if (this.world.get(cx + i, cy + j) === BID[k]) return true; return false; },
  canCraft(r) { if (this.mode === 'crea') return true; for (const k in r[2]) if (this.count(k) < r[2][k]) return false; return !r[3] || this.nearStation(r[3]); },
  craft(r) { if (!this.canCraft(r)) return false; if (this.mode !== 'crea') for (const k in r[2]) this.take(k, r[2][k]); const l = this.give(r[0], r[1]); if (l) this.dropItem(r[0], l); Snd.play('craft'); return true; },

  /* ----- física común ----- */
  move(e, dt, o = {}) {
    const W = this.world, hw = e.w / 2, col = (x, y0, y1) => { const tx = Math.floor(x / TS); for (let y = Math.floor(y0 / TS); y <= Math.floor((y1 - .01) / TS); y++) if (W.solid(tx, y)) return true; return false; };
    let dx = clamp(e.vx * dt, -7, 7), dy = clamp(e.vy * dt, -9, 9); e.wall = 0;
    if (dx) { const s = Math.sign(dx), f = e.x + dx + s * hw; if (col(f, e.y - e.h, e.y)) { const step = o.step && e.ground && !col(f, e.y - e.h - TS, e.y - TS) && !col(e.x - hw + 1, e.y - e.h - TS, e.y - e.h) && !col(e.x + hw - 1, e.y - e.h - TS, e.y - e.h); if (step) { const ny = Math.floor((e.y - 1) / TS) * TS; e.off = (e.off || 0) + (e.y - ny); e.y = ny; e.x += dx; } else { e.x = s > 0 ? Math.floor(f / TS) * TS - hw - .01 : (Math.floor(f / TS) + 1) * TS + hw + .01; e.vx = 0; e.wall = s; } } else e.x += dx; }
    const was = e.y; e.y += dy; e.ground = false; const l = Math.floor((e.x - hw + .5) / TS), r = Math.floor((e.x + hw - .5) / TS);
    if (dy >= 0) { const ty = Math.floor(e.y / TS); for (let x = l; x <= r; x++) { const b = BLOCKS[W.get(x, ty)]; if (b && (b.solid || b.plat && !o.down && was <= ty * TS + 3)) { e.y = ty * TS; e.ground = true; e.on = b; e.onx = x; e.ony = ty; if (e.vy > 0) { if (b.bounce && !o.down && e.vy > 60) { e.vy = -clamp(e.vy * (.45 + b.bounce * .07), 0, 120 + b.bounce * 45); e.ground = false; } else e.vy = 0; } break; } } }
    else { const ty = Math.floor((e.y - e.h) / TS); for (let x = l; x <= r; x++) if (W.solid(x, ty)) { e.y = (ty + 1) * TS + e.h; e.vy = 0; break; } }
    if (!dentro(e)) e.x = clamp(e.x, 8, W.w * TS - 8); const b = W.at(e.x, e.y - e.h * .4); e.inl = b && b.liquid ? b : null;
  },

  /* ----- jugador propio ----- */
  /* puro: caídas y ahogo, que atraviesan la armadura */
  damage(n, kx, puro) { const p = this.me; if (p.hurt > 0 || p.hp <= 0 || this.mode === 'crea' || n <= 0) return; this.despertar(); n = Math.max(1, Math.round(n * ACTIVE.world.dano / 100 * (this.mode === 'extr' ? 1.5 : 1))); if (!puro) { const [def] = this.defensa(), g = Math.max(1, Math.floor(n / 4)); n = this.reduce(n, this.arm); if (def) Snd.play('metal', .6); kx = (kx || 0) * (1 - this.arm.filter(s => s && ITEMS[s.k].mi === 'u').length * .1); for (const s of this.arm.slice()) this.gasta(s, g); } p.hp = Math.round((p.hp - n) * 10) / 10; p.hurt = .6; p.reg = 0; p.vx = (kx || 0) * 150; if (p.vy > -80) p.vy = -120; this.shake = Math.max(this.shake, 3); Snd.play('hurt'); if (NB) NB.vibrate(30); if (p.hp <= 0) { p.hp = 0; p.dead = 3; this.fxLocal('puf', p.x, p.y - 14); Snd.play('muerte'); this.say(this.mode === 'extr' ? 'Has caído. En Extremo sólo hay una vida.' : 'Has caído. Conservas tus cosas.', null, '#f5745a'); } },
  tickMe(dt, I) {
    const p = this.me, W = this.world, Q = ACTIVE.world; p.ar = this.arm.some(s => s) ? this.arm.map(s => s ? ITEMS[s.k].mi : '-').join('') : ''; p.hurt -= dt; p.off *= Math.exp(-dt * 16); if (p.off < .4) p.off = 0;
    if (p.esp) { p.hp = 0; p.dead = 0; p.hk = null; p.sw = -1; p.fall = 0; p.ground = false; const k = 1 - Math.exp(-dt * 10); p.vx = lerp(p.vx, I.x * 190, k); p.vy = lerp(p.vy, (I.down ? 190 : I.jump || I.up ? -190 : 0), k); if (I.x) p.face = I.x > 0 ? 1 : -1; p.x = clamp(p.x + p.vx * dt, 8, W.w * TS - 8); p.y = clamp(p.y + p.vy * dt, 30, W.h * TS - 4); return; }
    if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) { if (this.mode === 'extr') { p.esp = 1; p.dead = 0; p.hp = 0; this.say('Ahora eres espectador: vuela y mira, pero no puedes tocar nada.', null, '#f5745a'); this.saveGame(); return; } let S = W.spawn; if (p.bed) { if (W.get(...p.bed) === BID.cama) S = p.bed; else { p.bed = null; this.say('Tu cama ya no está. Vuelves al inicio.', null, '#ffc845'); } } p.x = S[0] * TS + 8; p.y = S[1] * TS + (S === p.bed ? 16 : 8); while (W.solid(S[0], Math.floor((p.y - 1) / TS)) && p.y > 32) p.y -= TS; p.vx = p.vy = 0; p.hp = 20; p.fall = 0; p.hurt = 1.5; this.snapCam(); } return; }
    if (p.zz) { p.zz.t += dt; p.an = 'dormir'; p.af = 0; p.sw = -1; p.hk = null; if (I.x || I.jumpNow || this.boss || this.esDia() || W.get(Math.floor(p.x / TS), Math.floor(p.y / TS) - 1) !== BID.cama_pie) this.despertar(); return; }
    const feet = W.at(p.x, p.y - 4), mid = W.at(p.x, p.y - 14), lad = mid && mid.ladder || feet && feet.ladder, liq = p.inl, sp = 88 * Q.velocidad / 100 * (liq ? .6 : 1), ice = p.on && p.on.ice && p.ground;
    p.vx = lerp(p.vx, I.x * sp, 1 - Math.exp(-dt * (ice ? 2 : p.ground ? 16 : 8))); if (I.x) p.face = I.x > 0 ? 1 : -1;
    const gr = 760 * Q.gravedad / 100, fly = this.mode === 'crea' && this.fly;
    if (fly) { p.vy = lerp(p.vy, (I.down ? 130 : I.jump || I.up ? -130 : 0), dt * 12); p.fall = 0; }
    else if (lad) { p.vy = I.jump || I.up ? -72 : I.down ? 72 : 0; p.fall = 0; if (I.jump && !(mid && mid.ladder)) p.vy = -150; } else if (liq) { p.vy = lerp(p.vy, I.jump ? -90 : 46, dt * 6); p.fall = 0; if (I.jump && !W.at(p.x, p.y - 30)?.liquid) p.vy = -190; } else p.vy += gr * dt;
    p.coy = p.ground ? .1 : (p.coy || 0) - dt; if (I.jumpNow) p.buf = .12; else p.buf = (p.buf || 0) - dt; if (!fly && p.buf > 0 && p.coy > 0) { p.vy = -262 * Math.sqrt(Q.salto / 100 * Math.min(1.6, Math.max(.6, Q.gravedad / 100)) / 1); p.buf = p.coy = 0; Snd.play('jump'); } if (!I.jump && p.vy < -110 && !p.boost && !liq && !lad) p.vy += gr * dt * 1.2; if (p.vy >= 0) p.boost = 0;
    const pv = p.vy, wasG = p.ground; this.move(p, dt, { step: true, down: I.down }); if (!p.ground && p.vy > 0) p.fall = (p.fall || 0) + p.vy * dt; if (p.ground) { if (p.fall > TS * 6 && !p.suave) this.damage(Math.floor((p.fall / TS - 5) * 1.3 * Math.min(1, Q.gravedad / 100)), 0, true); if (!wasG && pv > 120) { for (let i = 0; i < 5; i++) this.part(p.x + rnd(-6, 6), p.y, rnd(-36, 36), rnd(-30, -5), p.on.cols[i % p.on.cols.length], .35, { s: 1 }); Snd.play(p.on.snd, .4); } p.fall = 0; p.suave = 0; } if (p.suave && p.vy > 130) p.vy = 130;
    if (p.ground && p.on && (p.onx !== p.lx || p.ony !== p.ly)) { p.lx = p.onx; p.ly = p.ony; if (this.host) this.rule(2, p.on.key, p.x, p.y, p.id); else if (ACTIVE.rules.some(r => r.w === 2 && r.a === p.on.key)) Net.up({ t: 'r', w: 2, k: p.on.key, x: p.x, y: p.y }); }
    if (p.ground && Math.abs(p.vx) > 40) { p.stp = (p.stp || 0) + Math.abs(p.vx) * dt; if (p.stp > 26) { p.stp = 0; Snd.play(p.on.snd, .16); if (Math.random() < .6) this.part(p.x, p.y, -p.vx * .2, -20, p.on.cols[0], .3, { s: 1 }); } }
    const hd = W.at(p.x, p.y - 24); if (hd && hd.liquid && hd.key === 'agua') { p.air -= dt; if (p.air < 0) { p.air = 1; this.damage(2, 0, true); } } else p.air = Math.min(10, p.air + dt * 5);
    for (const b of [feet, mid]) if (b) { if (b.key === 'lava') this.damage(5, 0); else if (b.spike) this.damage(b.spike, -p.face); } if (p.on && p.ground && p.on.spike) this.damage(p.on.spike, 0);
    p.reg += dt; if (p.reg > 6 && p.hp < 20) { p.reg = 3.5; p.hp = Math.min(20, p.hp + 1); }
    /* animación */
    p.at += dt; let an = 'quieto', f = p.at * 6; if (lad && !p.ground) { an = 'trepar'; f = p.y / 8; } else if (!p.ground && !liq) { an = p.vy < 0 ? 'saltar' : 'caer'; f = p.at * 8; } else if (Math.abs(p.vx) > 14 || liq) { an = 'andar'; p.wk = (p.wk || 0) + Math.abs(p.vx) * dt / 7.4 + (liq ? dt * 5 : 0); f = p.wk; } p.an = an; p.af = Math.floor(Math.abs(f)) % 8;
    if (p.sw >= 0) { p.sw += dt * 18; if (p.sw >= 6) p.sw = -1; } const s = this.inv[this.sel]; p.mkT = (p.mkT || 0) - dt; p.hk = p.mkT > 0 ? p.mk : s ? s.k : null; p.cd = (p.cd || 0) - dt;
    /* daño por contacto */
    if (p.hurt <= 0) { for (const m of this.mobs.values()) { const d = MOBDEF[m.k]; if (d.dmg && Math.abs(m.x - p.x) < (m.w + p.w) / 2 && m.y > p.y - p.h && m.y - m.h < p.y) { this.damage(d.dmg, Math.sign(p.x - m.x) || 1); break; } } for (const q of this.projs.values()) if (q.foe && Math.abs(q.x - p.x) < 9 && q.y > p.y - 28 && q.y < p.y + 2) { this.damage(q.dmg, Math.sign(q.vx)); if (this.host) q.t = 99; break; } }
    this.tickJefe(p, dt);
  },
  /* rayos tractores, agujero de entrada y de salida, y contacto con el jefe */
  tickJefe(p, dt) {
    const b = this.boss, den = dentro(p), crea = this.mode === 'crea'; if (den) { const [ex, ey] = DEN.salida(); if (!b || b.st === 7 && (Math.hypot(ex - p.x, ey - p.y) < 30 || b.tm > 45) || b.st < 6) return this.salir(); } if (!b || b.tr > 0 && !den) return;
    if (b.st === 6 && !den) { const hx = b.x + BOCA[0], hy = b.y + BOCA[1], dx = hx - p.x, dy = p.y - 14 - hy; if (Math.hypot(dx, dy) < 22) return this.entrar(); if (!p.ground && Math.abs(dx) < 30 && dy > 0 && dy < 210) { if (!crea || !this.fly) { p.vy = Math.max(-115, p.vy - 1600 * dt); p.vx += dx * dt * 9; p.fall = 0; p.ground = false; if (Math.random() < .5) this.part(p.x + rnd(-10, 10), p.y - rnd(0, 26), 0, -90, '#a8f7b8', .5, { g: 0 }); } return; } }
    p.libre = (p.libre || 0) - dt; p.bl = Math.max(0, (p.bl || 0) - dt * .4); if (!crea && b.st < 7 && p.libre <= 0) for (const m of den ? denBeams(b) : bossBeams(b)) if (inBeam(m, p.x, p.y - 14)) { p.vy = Math.max(-95, p.vy - 1050 * dt); p.vx += (m.x - p.x) * dt * 3; p.fall = 0; p.bm = (p.bm || 0) + dt; p.bl = (p.bl || 0) + dt; if (p.bm > 1.2) { p.bm = 0; this.damage(1, 0); } if (p.bl > 2.6) { p.bl = 0; p.libre = 1.8; p.suave = 1; } if (Math.random() < .4) this.part(p.x + rnd(-8, 8), p.y - rnd(0, 26), 0, -60, M[6], .5, { g: 0 }); break; }
    if (den || b.st === 4 || b.st === 7) return; if (b.st < 2 ? Math.hypot(b.x - p.x, b.y - p.y + 14) < 24 : bossHitTest(b, p.x, p.y - 14, -34)) { this.damage(2, Math.sign(p.x - b.x) || 1); p.vy = Math.max(p.vy, 60); p.libre = 1.8; p.suave = 1; }
  },
  entrar() { if (dentro(this.me)) return; const p = this.me, W = this.world, tx = clamp(Math.floor(p.x / TS), 1, W.w - 2); p.ex = [p.x, W.topAt(tx) * TS]; [p.x, p.y] = DEN.entrada(); p.vx = p.vy = p.fall = 0; p.hurt = 1; this.mine = null; this.flash = .4; Snd.play('rugido', .8); this.snapCam(); this.say('Derrota a las cabezas y golpea 4 veces el cubo.', null, '#ffc845'); },
  salir() { const p = this.me, b = this.boss; p.x = b ? clamp(b.x + BOCA[0], 16, this.world.w * TS - 16) : p.ex[0]; p.y = b ? b.y + BOCA[1] + 40 : p.ex[1]; while (p.y > 40 && [1, 14, 26].some(d => this.world.solid(Math.floor(p.x / TS), Math.floor((p.y - d) / TS)))) p.y -= TS; p.vx = p.vy = p.fall = 0; p.suave = 1; p.hurt = 2; this.flash = .5; this.snapCam(); },
  /* lanza la bomba en arco para que llegue justo al punto señalado */
  tirar(tx, ty) {
    const p = this.me; if (p.cd > 0 || !this.boss) { if (!this.boss) this.tip('Guárdala para la Tormenta Umbría'); return; } if (dentro(p)) return this.tip('Aquí dentro no sirve'); p.cd = .6; p.sw = 0; p.face = tx >= p.x ? 1 : -1; const x = p.x + p.face * 8, y = p.y - 20; let dx = tx - x, dy = ty - y; const d = Math.hypot(dx, dy) || 1, k = Math.min(1, 330 / d), t = clamp(d * k / 300, .3, 1.1); dx *= k; dy *= k;
    const o = { x, y, vx: dx / t, vy: dy / t - 300 * t }; this.use1(); Snd.play('swing'); if (this.host) this.addProj(Object.assign({ k: 'bomba', by: p.id }, o)); else Net.up(Object.assign({ t: 'bo' }, o));
  },
  swing(tx, ty) { const p = this.me; if (p.cd > 0) return false; p.sw = 0; p.cd = .32; if (tx !== undefined) p.face = tx >= p.x ? 1 : -1; Snd.play('swing', .5); return true; },
  /* golpe cuerpo a cuerpo hacia un punto */
  attack(tx, ty) {
    const p = this.me, it = this.held(); if (it && it.kind === 'arco') return this.shoot(tx, ty); if (!this.swing(tx, ty)) return; const dmg = it && it.power && ['espada', 'pico', 'hacha'].includes(it.kind) ? it.power : 1; let n = 0;
    for (const m of [...this.mobs.values()]) { const dx = m.x - p.x, dy = m.y - m.h / 2 - (p.y - 14); if (Math.abs(dx) < 34 + m.w / 2 && Math.abs(dy) < 28 + m.h / 2 && (dx * p.face > -10)) { if (this.host) this.hitMob(m.id, dmg, p.face, p.id); else { Net.up({ t: 'h', id: m.id, d: dmg, f: p.face }); m.hurt = .2; } if (++n > 2) break; } }
    if (it && (n || this.boss && (dentro(p) || bossHitTest(this.boss, p.x + p.face * 16, p.y - 16, 26)))) this.gasta(this.inv[this.sel], it.kind === 'espada' ? 1 : it.kind === 'pico' || it.kind === 'hacha' ? 2 : 0);
    if (this.boss) { if (this.host) bossGolpe(p, dmg); else if (dentro(p) || bossHitTest(this.boss, p.x + p.face * 16, p.y - 16, 26)) Net.up({ t: 'bh', d: dmg }); }
    for (const q of this.projs.values()) if (q.k === 'craneo' && Math.hypot(q.x - p.x - p.face * 14, q.y - p.y + 14) < 26) { if (this.host) { q.vx = -q.vx; q.vy = -q.vy; q.foe = 0; } else Net.up({ t: 'pr', id: q.id }); }
  },
  shoot(tx, ty) { const p = this.me, it = this.held(); if (p.cd > 0) return; if (this.mode !== 'crea' && !this.count('flecha')) { this.tip('Necesitas flechas'); p.cd = .6; return; } p.cd = .5; p.face = tx >= p.x ? 1 : -1; const y = p.y - 17, d = Math.hypot(tx - p.x, ty - y) || 1, up = clamp(d * .14, 0, 34), a = Math.atan2(ty - up - y, tx - p.x); p.aim = -(a * p.face) + (p.face < 0 ? Math.PI : 0); p.aimT = .4; if (this.mode !== 'crea') this.take('flecha', 1); const o = { k: 'flecha', x: p.x + p.face * 8, y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, dmg: it.power, by: p.id }; if (this.host) this.addProj(o); else Net.up(Object.assign({ t: 'a' }, o, { k: undefined })); this.gasta(this.inv[this.sel]); Snd.play('bow'); },
  autoTarget() { const p = this.me; if (this.boss && dentro(p)) return denBlanco(this.boss); let b = null, bd = 260; for (const m of this.mobs.values()) { const d = Math.hypot(m.x - p.x, m.y - p.y) + (MOBDEF[m.k].dmg ? 0 : 160); if (d < bd) { bd = d; b = [m.x, m.y - m.h / 2]; } } if (this.boss && Math.hypot(this.boss.x - p.x, this.boss.y - p.y) < 340) b = [this.boss.x, this.boss.y]; return b || [p.x + p.face * 60, p.y - 14]; },
  tip(t) { this.tipT = t; this.tipA = performance.now(); },
  /* interacción con el mundo en un punto: pulsación (press), mantener */
  pointer(wx, wy, press, dt, drag) {
    const p = this.me, W = this.world, tx = Math.floor(wx / TS), ty = Math.floor(wy / TS), it = this.held(), crea = this.mode === 'crea', reach = crea ? 150 : 104, far = Math.hypot(wx - p.x, wy - (p.y - 14)) > reach; if (p.dead > 0 || p.zz || p.esp) return;
    if (it && it.kind === 'arco') { this.shoot(wx, wy); return; } if (it && it.kind === 'bomba') { if (press) this.tirar(wx, wy); this.ptm = 'no'; return; }
    if (dentro(p)) { if (it && it.kind === 'comida') { if (press) this.eat(); } else this.attack(wx, wy); this.ptm = 'no'; return; }
    if (press) {
      for (const m of this.mobs.values()) if (Math.abs(m.x - wx) < m.w / 2 + 7 && wy > m.y - m.h - 7 && wy < m.y + 6 && Math.abs(m.x - p.x) < 60) { this.ptm = 'atk'; break; } else this.ptm = '';
      if (this.boss && bossHitTest(this.boss, wx, wy, 0)) this.ptm = 'atk'; if (this.ptm === 'atk') { this.attack(wx, wy); return; } this.ptm = '';
      const b = BLOCKS[W.get(tx, ty)]; if (it && it.kind === 'comida' && !(b && !b.plant && !far)) { this.eat(); this.ptm = 'no'; return; } if (it && it.kind === 'invoca') { this.useSummon(); this.ptm = 'no'; return; }
      if (b && !far) { if (b.key === 'puerta' || b.key === 'puerta_abierta') { if (this.host) this.toggle(tx, ty); else Net.up({ t: 'tg', x: tx, y: ty }); this.ptm = 'wait'; this.ptw = .35; return; } if (['mesa', 'horno', 'cofre', 'cama', 'cama_pie'].includes(b.key)) { this.ptm = 'open'; this.ptw = .28; this.mineAt = { x: tx, y: ty, k: b.key }; return; } if (b.key === 'dinamita') { this.ptm = 'tnt'; this.ptw = .3; this.mineAt = { x: tx, y: ty }; return; } }
    } else if (this.ptm === 'atk') { this.attack(wx, wy); return; } else if (this.ptm === 'no') return;
    if (this.ptw > 0) { this.ptw -= dt; return; } if (far) { if (press && W.get(tx, ty) && !(it && ['espada', 'invoca'].includes(it.kind))) this.tip('Está lejos: acércate más'); if (press && it && (it.kind === 'espada')) this.attack(wx, wy); return; }
    const L = this.layer, id = L ? W.gbg(tx, ty) : W.get(tx, ty), b = BLOCKS[id], cover = L && W.solid(tx, ty), can = it && it.kind === 'bloque', nb = can && BLOCKS[it.block]; const empty = !b || b.liquid || b.plant && can && (!nb.plant || nb.brote && !b.brote);
    if (press) this.ptm = can && empty && !cover ? 'put' : 'mine';
    if (this.ptm === 'put') {
      if (!empty || !can || p.cd > 0 && !drag || !this.inv[this.sel]) return; if (L && (!nb.solid || nb.door)) { this.tip('Eso no va en el fondo'); this.ptm = 'no'; return; }
      const sup = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => { const q = BLOCKS[W.get(tx + a, ty + c)]; return q && !q.liquid && !q.plant || W.gbg(tx + a, ty + c); }) || (L ? W.get(tx, ty) : W.gbg(tx, ty)); if (!sup) return; if (nb.brote && !this.suelo(tx, ty + 1)) { this.tip('Los brotes se plantan sobre tierra o hierba'); this.ptm = 'no'; return; } if (nb.brote && this.sitio(tx, ty) < 6) this.tip('Necesita más espacio arriba para crecer'); if (nb.plant && !W.solid(tx, ty + 1)) return; if (nb.key === 'cama' && this.huecoCama(tx, ty) === null) { this.tip('La cama necesita dos huecos con suelo'); this.ptm = 'no'; return; }
      if (nb.solid && !L) { const X = tx * TS, Y = ty * TS; for (const q of this.players.values()) if (q.x + 5 > X && q.x - 5 < X + TS && q.y > Y + .1 && q.y - 27 < Y + TS) { if (q === p && p.y - Y <= 16.1 && !W.solid(tx, ty - 1) && !W.solid(tx, ty - 2)) { p.off += p.y - Y; p.y = Y; p.vy = Math.min(0, p.vy); p.fall = 0; continue; } return; } }
      if (this.host) this.placeAt(tx, ty, L, it.key, p.id); else { if (nb.key !== 'cama') W.set(tx, ty, it.block, L); Net.up({ t: 'p', x: tx, y: ty, l: L, k: it.key }); } this.use1(); if (it.key === 'bloque_comandos' && ACTIVE.boss) this.tip('Arena de almas a los lados y debajo; tres calaveras arriba'); p.sw = 2; p.face = wx >= p.x ? 1 : -1; Snd.play('place'); return;
    }
    if (!b || b.liquid || b.hard > 90 || cover) { if (press && it && it.kind === 'espada') this.attack(wx, wy); else if (press && b && b.hard > 90) this.tip('La roca eterna no se puede romper'); return; }
    this.mineTile(tx, ty, L, dt);
  },
  /* herramienta para un bloque: la de la mano si sirve; si no, la mejor de toda la mochila */
  bestSlot(b) { const kind = b.tool === 'hacha' ? 'hacha' : 'pico', h = this.inv[this.sel], hi = h && ITEMS[h.k]; if (hi && hi.kind === kind && (!b.pick || hi.lv >= b.pick)) return h; let t = null; for (const s of this.inv) { const i = s && ITEMS[s.k]; if (i && i.kind === kind && (!t || i.speed > ITEMS[t.k].speed)) t = s; } return t; },
  bestTool(b) { const s = this.bestSlot(b); return s ? ITEMS[s.k] : null; },
  /* bloque que picará el botón de acción: delante, y con bajar o saltar, debajo o encima */
  aimTile(I) {
    const p = this.me, W = this.world, cx = Math.floor(p.x / TS), fx = Math.floor((p.x + p.face * 12) / TS), y = Math.floor((p.y - 1) / TS), L = this.layer, ok = (a, c) => { const b = BLOCKS[L ? (W.solid(a, c) ? 0 : W.gbg(a, c)) : W.get(a, c)]; return b && !b.liquid && !b.brote && b.hard < 90 && !['mesa', 'horno', 'antorcha', 'cofre', 'cama', 'cama_pie', 'cargador'].includes(b.key); };
    const trunk = L ? [] : [cx, fx, cx + p.face, cx + p.face * 2, cx - p.face].flatMap(a => [[a, y], [a, y - 1]]).filter(([a, c]) => BLOCKS[W.get(a, c)]?.trunk);
    const l = I.up || I.jump ? [2, 3, 4, 5].map(n => [cx, y - n]) : I.down ? [[cx, y + 1], [fx, y + 1]] : I.x ? [[fx, y - 1], [fx, y]].concat(trunk) : [[fx, y - 1], [fx, y]].concat(trunk, [[fx, y + 1], [cx, y + 1]]); for (const [a, c] of l) if (ok(a, c)) return [a, c]; return null;
  },
  /* botón de acción: pega si hay una criatura delante; si no, pica */
  action(dt, I) {
    const p = this.me, it = this.held(), foe = [...this.mobs.values()].some(m => Math.abs(m.x - p.x) < 34 + m.w / 2 && Math.abs(m.y - m.h / 2 - p.y + 14) < 28 + m.h / 2 && (m.x - p.x) * p.face > -10); if (foe || dentro(p) || this.boss && bossHitTest(this.boss, p.x + p.face * 16, p.y - 16, 26) || it && it.kind === 'espada') return this.attack();
    const t = this.aimTile(I); if (t) this.mineTile(t[0], t[1], this.layer, dt, true); else this.attack();
  },
  mineTile(tx, ty, L, dt, keep) {
    const p = this.me, W = this.world, crea = this.mode === 'crea', id = L ? W.gbg(tx, ty) : W.get(tx, ty), b = BLOCKS[id], hu = this.bestSlot(b), it = hu ? ITEMS[hu.k] : null, wx = tx * TS + 8, wy = ty * TS + 8; if (it) { p.mk = it.key; p.mkT = .35; }
    const k = tx + ',' + ty + L; if (!this.mine || this.mine.k !== k) this.mine = { k, x: tx, y: ty, t: 0 }; this.mine.idle = 0; const right = it, lv = it && it.kind === 'pico' ? it.lv : 0, ok = !b.pick || lv >= b.pick || crea; let sp = right ? it.speed : 1; if (!ok) { sp = .5; this.tip('Necesitas un pico mejor'); } if (crea) sp = 40;
    this.mine.t += dt * sp / Math.max(.05, b.hard * (L ? .7 : 1)); if (!keep) p.face = wx >= p.x ? 1 : -1; if (p.sw < 0) { p.sw = 1; Snd.play(b.snd, .45); this.part(wx, wy, rnd(-40, 40), rnd(-70, -20), b.cols[irnd(0, b.cols.length - 1)], .4); }
    if (this.mine.t >= 1) { this.mine = null; if (hu && b.hard >= .3) { let n = 1; if (b.trunk && !L) while (BLOCKS[W.get(tx, ty - n)]?.trunk) n++; this.gasta(hu, n); } this.fxLocal('romper', tx * TS + 8, ty * TS + 8, id); if (this.host) { this.breakAt(tx, ty, L, p.id, ok && !crea); if (Net.role === 'host') Net.all({ t: 'fx', a: ['romper', tx * TS + 8, ty * TS + 8, id] }, null, p.id); } else { W.set(tx, ty, 0, L); Net.up({ t: 'k', x: tx, y: ty, l: L, d: ok && !crea ? 1 : 0 }); } }
  },
  release() { if (this.ptm === 'open' && this.ptw > 0) { const { x, y, k } = this.mineAt; if (k === 'cofre') { this.verCofre({ x, y, s: null }); this.cofreDo({ t: 'co', x, y }); UI.go('cofre'); Snd.play('wood', .8); } else if (k === 'cama' || k === 'cama_pie') this.dormir(x, y); else UI.go('inv'); } if (this.ptm === 'tnt' && this.ptw > 0 && this.mineAt) { const { x, y } = this.mineAt; if (this.host) this.ignite(x, y); else Net.up({ t: 'ig', x, y }); } if (this.ptm === 'mine' && this.mine && this.mine.t < .5) this.tip('Mantén pulsado para picar'); this.ptm = ''; this.ptw = 0; },
  eat() { const p = this.me, it = this.held(); if (p.hp >= 20) { this.tip('Ya tienes toda la vida'); return; } p.hp = Math.min(20, p.hp + it.power); this.use1(); this.fxLocal('cura', p.x, p.y - 16); const k = it.key; if (this.host) this.rule(4, k, p.x, p.y, p.id); else Net.up({ t: 'r', w: 4, k, x: p.x, y: p.y }); },
  /* los amuletos de partidas antiguas se cambian por las piezas del jefe */
  useSummon() { this.use1(); for (const [k, n] of PIEZAS) { const l = this.give(k, n); if (l) this.dropItem(k, l); } Snd.play('craft'); this.tip('Arma la T: comandos en el centro, arena a los lados y debajo, calaveras arriba'); },

  /* ----- simulación del anfitrión ----- */
  tickHost(dt) {
    const W = this.world; this.acc += dt; if (this.acc > .12) { this.acc = 0; W.tick((x, y, id, lv) => this.setBlock(x, y, id, 0, lv)); }
    this.time += dt / (600 * ACTIVE.world.dia / 100); if (this.time >= 1) { this.time -= 1; this.day++; } this.wt = (this.wt ?? rnd(120, 260)) - dt; if (this.wt < 0 && !this.boss) { this.wt = rnd(110, 280); this.setWeather(this.weather ? 0 : Math.random() < .55 ? 0 : Math.random() < .65 ? 1 : 2); }
    const fuera = [...this.players.values()].filter(p => !dentro(p)); if (this.weather === 2 && fuera.length && Math.random() < dt * .09) { const l = fuera, p = l[irnd(0, l.length - 1)]; this.bolt(p.x + (Math.random() < .5 ? -1 : 1) * rnd(70, 330), 1e6); }
    for (const m of [...this.mobs.values()]) this.tickMob(m, dt);
    for (const d of [...this.drops.values()]) { d.t += dt; if (d.t > 240) { this.drops.delete(d.id); continue; } const p = d.t > d.hold && this.nearest(d.x, d.y, 44, true); if (p) { const dx = p.x - d.x, dy = p.y - 12 - d.y, q = Math.hypot(dx, dy) || 1; d.vx = dx / q * 170; d.vy = dy / q * 170; d.x += d.vx * dt; d.y += d.vy * dt; if (q < 12) { this.drops.delete(d.id); this.giveTo(p.id, d.k, d.n, d.d); } } else { d.vy += 600 * dt; d.vx *= Math.exp(-dt * 3); if (W.at(d.x, d.y)?.key === 'lava') { this.drops.delete(d.id); continue; } this.move(d, dt); if (d.inl) d.vy = -20; } }
    for (const q of [...this.projs.values()]) this.tickProj(q, dt); if (this.boss) bossThink(this.boss, dt); Bot.tick(dt); this.tickBrotes(dt); this.tickBosque(dt); this.spt = (this.spt || 0) - dt; if (this.spt <= 0) { this.spt = 1.4 * 100 / ACTIVE.world.criaturas; this.trySpawn(); }
    this.sl = this.humanos().some(p => p.hp > 0) && this.humanos().every(p => p.an === 'dormir' || p.hp <= 0) ? this.sl + dt : 0; if (this.sl > 2) { this.sl = 0; this.amanecer(); }
    this.sv = (this.sv || 0) + dt; if (this.sv > 30) { this.sv = 0; this.saveGame(); }
  },
  trySpawn() {
    const W = this.world, day = this.time > .25 && this.time < .77, mod = Object.values(MOBDEF).filter(d => d.mod); for (const p of this.humanos()) {
      if (dentro(p)) continue; let ho = 0, pa = 0; for (const m of this.mobs.values()) if (Math.abs(m.x - p.x) < 700) MOBDEF[m.k].dmg ? ho++ : pa++; const s = Math.random() < .5 ? -1 : 1, x = Math.floor((p.x + s * rnd(300, 460)) / TS); if (!W.in(x, 5)) continue; const under = p.y / TS > W.topAt(Math.floor(p.x / TS)) + 9;
      let y; if (under) { y = Math.floor(p.y / TS) + irnd(-8, 8); let n = 0; while (n++ < 14 && !(W.solid(x, y + 1) && !W.solid(x, y))) y++; if (n > 13) continue; } else { y = W.topAt(x); while (y < W.h && !W.solid(x, y)) y++; y--; } if (W.solid(x, y) || W.solid(x, y - 1) || BLOCKS[W.get(x, y)]?.liquid) continue; const px = x * TS + 8, py = (y + 1) * TS;
      if (under || !day) { let lit = false; for (let j = -5; j <= 5 && !lit; j++) for (let i = -6; i <= 6; i++) { const b = BLOCKS[W.get(x + i, y + j)]; if (b && b.light && b.light[0] > .8 && b.key !== 'lava') { lit = true; break; } } if (lit || ho >= (under ? 5 : 5) || this.boss && ho > 2 || this.mode === 'crea' && ho > 1) continue; const l = ['zombi', 'zombi', 'esqueleto', 'babosa'].concat(under ? ['murcielago', 'murcielago'] : [], mod.filter(d => d.dmg).flatMap(d => [d.key, d.key])); this.spawnMob(l[irnd(0, l.length - 1)], px, py); }
      else if (pa < 6) { const g = BLOCKS[W.get(x, y + 1)]?.key; const l = (g === 'hierba' || g === 'nieve' ? ['oveja', 'cerdo', 'gallina', 'babosa'] : []).concat(mod.map(d => d.key), mod.filter(d => !d.dmg).map(d => d.key)); if (l.length) this.spawnMob(l[irnd(0, l.length - 1)], px, py); }
    }
  },
  tickMob(m, dt) {
    const d = MOBDEF[m.k], W = this.world, T = this.nearest(m.x, m.y - m.h / 2, 260); m.hurt -= dt; m.th -= dt; m.cd -= dt; m.scare = (m.scare || 0) - dt; if (!this.nearest(m.x, m.y, 950)) { this.mobs.delete(m.id); return; }
    let mv = 0; const agg = d.dmg && T && Math.abs(T.y - m.y) < 150;
    if (d.ai === 'volador') { if (m.th <= 0) { m.th = rnd(.5, 1.3); const a = agg && Math.random() < .7 ? Math.atan2(T.y - 16 - m.y, T.x - m.x) : rnd(6.28); m.gx = Math.cos(a) * d.speed; m.gy = Math.sin(a) * d.speed * .8; } m.vx = lerp(m.vx, m.gx || 0, dt * 3); m.vy = lerp(m.vy, (m.gy || 0) + Math.sin(m.an) * 14, dt * 3); this.move(m, dt); if (m.wall || m.ground) m.th = 0; if (m.vx) m.face = m.vx > 0 ? 1 : -1; m.an += dt * 14; return; }
    if (d.ai === 'saltarin') { if (m.ground) { m.vx *= Math.exp(-dt * 10); if (m.th <= 0) { m.th = rnd(.7, 1.7); m.face = agg ? Math.sign(T.x - m.x) || 1 : Math.random() < .5 ? -1 : 1; m.vy = -rnd(190, 260); m.vx = m.face * d.speed * 1.4; m.ground = false; } } }
    else { if (m.scare > 0 && !d.dmg && T) mv = Math.sign(m.x - T.x) * 1.9; else if (agg) { const dx = T.x - m.x; if (d.ai === 'arquero' && Math.abs(dx) < 130) { mv = Math.abs(dx) < 50 ? -Math.sign(dx) : 0; m.face = Math.sign(dx) || 1; if (m.cd <= 0) { m.cd = rnd(1.6, 2.6); m.aim = .5; const y = m.y - 17, a = Math.atan2(T.y - 16 - y - Math.abs(dx) * .1, dx); this.addProj({ k: 'flecha', x: m.x + m.face * 8, y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, dmg: d.dmg, foe: 1 }); this.fx('sfx', m.x, m.y, 'bow'); } } else mv = Math.abs(dx) > 6 ? Math.sign(dx) : 0; } else { if (m.th <= 0) { m.th = rnd(1, 4); m.dir = irnd(-1, 1); } mv = (m.dir || 0) * .6; } m.vx = lerp(m.vx, mv * d.speed, dt * 7); if (mv) { m.face = Math.sign(mv); if (m.wall && m.ground) { m.vy = -245; if (!agg && Math.random() < .3) m.dir = -m.dir; } if (m.ground && !agg && !(m.scare > 0)) { const fx = Math.floor((m.x + m.face * 12) / TS), fy = Math.floor(m.y / TS); if (!W.solid(fx, fy) && !W.solid(fx, fy + 1) && !W.solid(fx, fy + 2)) { m.dir = -m.dir; m.vx = 0; } } } }
    m.aim = (m.aim || 0) - dt; m.vy += 760 * dt * Math.max(.3, ACTIVE.world.gravedad / 100); if (m.inl) m.vy = lerp(m.vy, -40, dt * 6); this.move(m, dt); m.an += (d.ai === 'saltarin' ? m.ground ? 5 : 2 : Math.abs(m.vx) * .16) * dt; if (m.inl && m.inl.key === 'lava' || d.burn && this.time > .28 && this.time < .72 && !this.weather && m.y / TS <= W.topAt(Math.floor(m.x / TS)) + 1) { m.bn = (m.bn || 0) + dt; if (m.bn > .7) { m.bn = 0; m.hp -= 3; m.hurt = .2; this.fx('golpe', m.x, m.y - 14, 3); if (m.hp <= 0) { this.mobs.delete(m.id); this.fx('puf', m.x, m.y - 12); } } }
  },
  tickProj(q, dt) {
    q.t += dt; if (q.t > 6) { this.projs.delete(q.id); return; } if (q.k === 'tnt') { q.w = q.h = 14; q.vy += 700 * dt; q.vx *= Math.exp(-dt * 2); this.move(q, dt); if (q.t > q.fuse) { this.projs.delete(q.id); this.explode(q.x, q.y - 7, 46, 16); } return; }
    if (q.k === 'bomba') { q.vy += 600 * dt; q.x += q.vx * dt; q.y += q.vy * dt; const B = this.boss; if (B && bossHitTest(B, q.x, q.y, 0)) { this.projs.delete(q.id); bossBomba(B, q); } else if (this.world.solid(Math.floor(q.x / TS), Math.floor(q.y / TS))) { this.projs.delete(q.id); this.addDrop('bomba_formidable', 1, q.x - q.vx * .03, q.y - q.vy * .03, 0, -60, 1); } return; }
    if (q.k === 'flecha') q.vy += 260 * dt; q.x += q.vx * dt; q.y += q.vy * dt; const b = this.world.at(q.x, q.y); if (b && b.solid) { this.projs.delete(q.id); if (q.k === 'craneo') { this.fx('boom', q.x, q.y, 14); const x = Math.floor(q.x / TS), y = Math.floor(q.y / TS); if (b.hard < 3) this.setBlock(x, y, 0); } else { this.fx('sfx', q.x, q.y, 'wood'); if (!q.foe) this.addDrop('flecha', 1, q.x - q.vx * .03, q.y - q.vy * .03, 0, 0); } return; }
    if (!q.foe) { for (const m of this.mobs.values()) if (Math.abs(m.x - q.x) < m.w / 2 + 5 && q.y > m.y - m.h - 4 && q.y < m.y + 4) { this.projs.delete(q.id); this.hitMob(m.id, q.dmg, Math.sign(q.vx), q.by); return; } const B = this.boss; if (B && q.t > .08) { if (dentro(q)) { if (denGolpe(B, q.x, q.y, 4, q.dmg)) this.projs.delete(q.id); } else if (bossHitTest(B, q.x, q.y, -6)) { this.projs.delete(q.id); this.fx('golpe', q.x, q.y, 0); bossHurt(B); } } }
  },

  /* ----- paso general ----- */
  update(dt, I) {
    this.now += dt; if (this.mine && (this.mine.idle += dt) > 1.5) this.mine = null; this.aim = V.touch && this.me.dead <= 0 && !this.me.esp && !dentro(this.me) && this.held()?.kind !== 'espada' ? this.aimTile(I) : null; this.tickMe(dt, I); if (this.host) this.tickHost(dt); else { this.time = (this.time + dt / (600 * ACTIVE.world.dia / 100)) % 1; Net.smooth(dt); if (this.boss) { this.boss.bt += dt; this.boss.flash -= dt; } }
    for (const p of this.players.values()) if (p !== this.me) { p.at += dt; p.hurt -= dt; }
    this.wet = lerp(this.wet, this.weather ? this.weather === 2 ? 1 : .7 : 0, 1 - Math.exp(-dt * .8)); this.shake *= Math.exp(-dt * 7); this.flash -= dt * 1.6;
    for (const f of this.flames) f.t -= dt; this.flames = this.flames.filter(f => f.t > 0); if (this.bolts) { this.bolts.forEach(b => b.t -= dt); this.bolts = this.bolts.filter(b => b.t > 0); }
    for (const p of this.parts) { p.l -= dt; if (p.blk) { const k = 1 - p.l / p.m; p.x = lerp(p.ox, p.tx, k * k) + Math.sin(k * 12) * 6; p.y = lerp(p.oy, p.ty, k * k); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.g > 100 && !p.txt && this.world.solid(Math.floor(p.x / TS), Math.floor(p.y / TS))) { p.y -= p.vy * dt; p.vy *= -.3; p.vx *= .6; } } this.parts = this.parts.filter(p => p.l > 0);
    const m = this.me, c = this.cam, tx = m.x + m.face * 14 - V.w / 2, ty = m.y - 26 - V.h / 2 - (this.boss && !dentro(m) ? this.boss.st > 2 ? 52 : 34 : 0); c.fx = lerp(c.fx, tx, 1 - Math.exp(-dt * 5)); c.fy = lerp(c.fy, ty, 1 - Math.exp(-dt * (Math.abs(ty - c.fy) > 60 ? 9 : 5))); this.clampCam();
  },
  snapCam() { this.cam.fx = this.me.x - V.w / 2; this.cam.fy = this.me.y - 26 - V.h / 2; this.clampCam(); },
  clampCam() { const c = this.cam; if (dentro(this.me)) { DEN.camara(c); return; } c.fx = clamp(c.fx, 0, this.world.w * TS - V.w); c.fy = clamp(c.fy, -200, this.world.h * TS - V.h); c.x = Math.round(c.fx); c.y = Math.round(c.fy); },

  /* ----- dibujado ----- */
  render(g) {
    const W = V.w, H = V.h, w = this.world, now = performance.now(), sx = Math.round((Math.random() - .5) * this.shake), sy = Math.round((Math.random() - .5) * this.shake), cx = this.cam.x + sx, cy = this.cam.y + sy;
    if (!this.lay || this.lay.width !== W || this.lay.height !== H) { this.lay = mk(W, H); this.msk = mk(W, H); } const l = c2(this.lay), den = dentro(this.me), S = den ? { L: [1, 1, 1] } : Sky.draw(g, W, H, this.time, this.wet, cx, cy, now); if (den) denFondo(g, cx, cy, this.boss, now); l.imageSmoothingEnabled = false; l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, W, H);
    const x0 = Math.floor(cx / TS), y0 = Math.floor(cy / TS), x1 = Math.floor((cx + W) / TS), y1 = Math.floor((cy + H) / TS), af = Math.floor(now / 140);
    for (let y = y0 >> 4; y <= y1 >> 4; y++) for (let x = x0 >> 4; x <= x1 >> 4; x++) if (y >= 0 && x >= 0 && x * 16 < w.w && y * 16 < w.h) l.drawImage(w.chunk(x, y), x * 256 - cx, y * 256 - cy);
    const torches = []; const drawLiquid = [];
    for (let y = Math.max(0, y0); y <= Math.min(w.h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(w.w - 1, x1); x++) { const b = BLOCKS[w.get(x, y)]; if (!b) continue; const dx = x * TS - cx, dy = y * TS - cy; if (b.liquid) drawLiquid.push([b, x, y, dx, dy]); else if (b.anim) { w.tile(l, b, x, y, dx, dy, b.plant ? Math.floor(now / 420 + x * .6) : af + x); if (b.key === 'antorcha') { torches.push([dx + 8, dy + 5]); if (Math.random() < .015) this.part(x * TS + 8, y * TS + 3, rnd(-5, 5), -18, '#ffc845', .7, { g: -10, s: 1 }); } } if (b.key === 'lampara' || b.key === 'horno') torches.push([dx + 8, dy + 8]); }
    if (this.mine) { const m = this.mine, n = Math.floor(m.t * 6), dx = m.x * TS - cx, dy = m.y * TS - cy; l.fillStyle = 'rgba(12,8,20,.7)'; for (let i = 0; i < n * 3; i++) { const a = hash(i, 1, 9) * 6.28, r = 2 + hash(i, 2, 9) * 5; l.fillRect(dx + 8 + Math.cos(a) * r | 0, dy + 8 + Math.sin(a) * r | 0, 1 + i % 3, 1 + (i + 1) % 2); } l.strokeStyle = 'rgba(255,255,255,.55)'; l.strokeRect(dx + .5, dy + .5, 15, 15); }
    if (this.aim) { const X = this.aim[0] * TS - cx, Y = this.aim[1] * TS - cy; l.fillStyle = 'rgba(255,236,148,.9)'; for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { l.fillRect(X + a * 12, Y + c * 15, 4, 1); l.fillRect(X + a * 15, Y + c * 12, 1, 4); } }
    for (const d of this.drops.values()) { const it = ITEMS[d.k]; if (it) l.drawImage(it.cv, Math.round(d.x - cx - 6), Math.round(d.y - cy - 13 + Math.sin(now / 280 + d.id) * 1.5), 12, 12); }
    for (const m of this.mobs.values()) this.drawMob(l, m, cx, cy, S);
    for (const p of this.players.values()) this.drawPlayer(l, p, cx, cy);
    for (const q of this.projs.values()) { const x = Math.round(q.x - cx), y = Math.round(q.y - cy); if (q.k === 'flecha') { const a = Math.atan2(q.vy, q.vx); for (let i = -6; i <= 5; i++) { l.fillStyle = i > 3 ? R.piedra[5] : i < -4 ? R.rojo[3] : R.madera[4]; l.fillRect(x + Math.cos(a) * i | 0, y + Math.sin(a) * i | 0, i < -4 ? 2 : 1, i < -4 ? 2 : 1); } } else if (q.k === 'bomba') l.drawImage(ITEMS.bomba_formidable.cv, x - 8, y - 8); else if (q.k === 'tnt') { l.drawImage(BLOCKS[BID.dinamita].cvs[0], x - 8, y - 16); if (Math.floor(q.t * 8) & 1) { l.fillStyle = 'rgba(255,255,255,.6)'; l.fillRect(x - 8, y - 16, 16, 16); } } }
    for (const [b, x, y, dx, dy] of drawLiquid) { const up = BLOCKS[w.get(x, y - 1)], top = !up || !up.liquid, v = w.lv[y * w.w + x], hh = top ? 14 - (8 - Math.min(8, v)) * 1.4 | 0 : 16, t = b.cvs[Math.floor(now / 170) & 7]; l.globalAlpha = b.key === 'agua' ? .72 : 1; l.drawImage(t, (x & 1) * 16, (y & 1) * 16 + 16 - hh, 16, hh, dx, dy + 16 - hh, 16, hh); l.globalAlpha = 1; if (top) { l.fillStyle = b.key === 'agua' ? '#a9e0f7' : '#ffe08a'; for (let i = 0; i < 16; i += 2) l.fillRect(dx + i, dy + 16 - hh + (Math.sin(now / 300 + (x * 16 + i) * .35) > .2 ? 1 : 0), 2, 1); } if (b.key === 'lava') { torches.push([dx + 8, dy + 8, 1]); if (top && Math.random() < .004) this.part(x * TS + 8, y * TS, rnd(-20, 20), -70, '#f58a2c', .8, { g: 160 }); } }
    for (const p of this.parts) if (!p.txt) { const x = Math.round(p.x - cx), y = Math.round(p.y - cy); if (p.blk) { l.drawImage(BLOCKS[p.blk]?.cvs[0] || this.lay, 0, 0, 16, 16, x - 5, y - 5, 10, 10); } else if (p.heart) l.drawImage(HEART[0], x, y); else { const s = p.l < p.m * .35 ? Math.max(1, p.s - 1) : p.s; l.fillStyle = p.c; l.fillRect(x, y, s, s); } }
    /* luz */
    const dyn = []; for (const p of this.players.values()) if (p.hk === 'antorcha' || p.hk === 'lampara') dyn.push({ x: p.x, y: p.y - 16, c: [.95, .7, .4] }); else dyn.push({ x: p.x, y: p.y - 16, c: [.34, .32, .36] }); for (const q of this.projs.values()) if (q.k === 'craneo') dyn.push({ x: q.x, y: q.y, c: [.6, .25, .8] }); for (const f of this.flames) dyn.push({ x: f.x, y: f.y, c: [1, .8, .7] }); if (this.boss && !den) for (const m of bossBeams(this.boss)) for (let d = 30; d < m.len; d += 26) dyn.push({ x: m.x + Math.sin(m.a) * d, y: m.y + Math.cos(m.a) * d, c: [.62, .32, .85] });
    const fl = clamp(this.flash, 0, 1), sk = S.L.map((v, i) => Math.min(1, v + fl * [.8, .85, 1][i])); if (!den) w.light(x0 - 11, y0 - 11, (W >> 4) + 24, (H >> 4) + 24, sk, dyn);
    if (!den) { const m = c2(this.msk); m.globalCompositeOperation = 'copy'; m.drawImage(this.lay, 0, 0); const [lc, ox, oy] = w.lightCanvas(cx, cy, W, H); l.globalCompositeOperation = 'multiply'; l.drawImage(lc, ox, oy, lc.width * 4, lc.height * 4); l.globalCompositeOperation = 'destination-in'; l.drawImage(this.msk, 0, 0); l.globalCompositeOperation = 'source-over'; }
    g.drawImage(this.lay, 0, 0); const dark = clamp(1.1 - (S.L[0] + S.L[1]) / 2, .25, 1); for (const [x, y, s] of torches) if (!s || (x + y) % 3 === 0) drawGlow(g, x, y, 26 + Math.sin(now / 110 + x) * 1.5, s ? '#d9481f' : '#e8932a', Math.round(dark * 4) / 4 * .45);
    for (const f of this.flames) drawGlow(g, f.x - cx, f.y - cy, Math.max(4, f.r * (f.t > .2 ? 1 : f.t * 5) / 10 | 0) * 10, f.c, .8);
    if (den) denFrente(g, cx, cy, this.boss, now); else if (this.boss) jefeFuera(g, this.boss, cx, cy, now); for (const q of this.projs.values()) if (q.k === 'craneo') { const c = skull(0, Math.floor(now / 120) & 1 ? 2 : 0, 1); drawGlow(g, q.x - cx, q.y - cy, 20, '#7f43ae', .8); g.drawImage(c, Math.round(q.x - cx - 8), Math.round(q.y - cy - 8), 16, 16); if (Math.random() < .5) this.part(q.x, q.y, rnd(-10, 10), rnd(-10, 10), M[4], .5, { g: 0 }); }
    if (this.bolts) for (const b of this.bolts) { let x = b.x - cx, y = -4; const Y = b.y - cy; let i = 0; while (y < Y) { const ny = Math.min(Y, y + 9 + hash(i, b.s) * 9), nx = ny >= Y ? b.x - cx : b.x - cx + (hash(i, b.s, 3) - .5) * 40 * (1 - ny / (Y + 20)); g.fillStyle = b.t > .18 ? '#ffffff' : '#a9c8ff'; const n = ny - y; for (let k = 0; k < n; k++) g.fillRect(Math.round(lerp(x, nx, k / n)) - 1, Math.round(y + k), b.t > .2 ? 3 : 2, 1); x = nx; y = ny; i++; } drawGlow(g, b.x - cx, Y, 60, '#a9c8ff', .7); }
    if (!den) this.weatherFx(g, cx, cy, now); if (fl > .05) { g.globalAlpha = Math.min(.55, fl); g.fillStyle = '#e8ecff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    for (const p of this.parts) if (p.txt) text(g, p.txt, p.x - cx, p.y - cy, '#ffffff', { a: 'c' }); for (const p of this.players.values()) if (p !== this.me && p.hp > 0) { text(g, p.name, p.x - cx, p.y - cy - 46, p.id === BOT ? '#6fc8ff' : '#ffffff', { a: 'c' }); g.fillStyle = '#12121a'; g.fillRect(Math.round(p.x - cx) - 11, Math.round(p.y - cy) - 36, 22, 3); g.fillStyle = R.rojo[3]; g.fillRect(Math.round(p.x - cx) - 10, Math.round(p.y - cy) - 35, p.hp, 1); }
  },
  drawPlayer(l, p, cx, cy) { if (p.id === BOT && p.hp > 0 && p.ar && p.ar[4]) dibujaCarga(l, p, Math.round(p.x - cx), Math.round(p.y - cy + (p.off || 0))); if (p.hp <= 0 || p.hurt > .62 && Math.floor(p.hurt * 14) & 1) return; if (p === this.me) p.aimT = (p.aimT || 0) - .016; const it = p.hk && ITEMS[p.hk]; const c = p.id === BOT ? robotFrame(p.an, p.af, p.sw >= 0 ? Math.min(5, Math.floor(p.sw)) : -1, p.hk, p.hurt > .32 && p.hurt < .62 ? 'dolor' : '', undefined, (p.ar || '').slice(0, 5)) : heroFrame('heroe', p.shirt, p.an, p.af, p.sw >= 0 ? Math.min(5, Math.floor(p.sw)) : -1, p.hk, p.hurt > .32 && p.hurt < .62 ? 'dolor' : '', it && it.kind === 'arco' && p.aimT > 0 ? Math.round((Math.PI / 2 + p.aim) * 4) / 4 : undefined, p.ar); const x = Math.round(p.x - cx), y = Math.round(p.y - cy + (p.off || 0)); l.save(); if (p.an === 'dormir') { l.translate(x, y); l.rotate(-Math.PI / 2); l.drawImage(c, -20, -29); l.restore(); return; } l.translate(x, y); if (p.face < 0) l.scale(-1, 1); l.drawImage(c, -28, -43); l.restore(); },
  drawMob(l, m, cx, cy) { const d = MOBDEF[m.k]; if (!d) return; const x = Math.round(m.x - cx), y = Math.round(m.y - cy); if (x < -50 || x > V.w + 50) return; let c; if (d.rig) c = heroFrame(d.rig, 0, Math.abs(m.vx) > 5 ? 'andar' : 'quieto', Math.floor(m.an) & 7, -1, d.ai === 'arquero' ? 'arco' : null, m.hurt > .05 ? 'dolor' : '', d.ai === 'arquero' ? 1.35 : undefined); else c = d.frames[Math.floor(d.mod ? m.an * 1.2 : m.an) % d.frames.length]; l.save(); l.translate(x, y); if (m.face < 0) l.scale(-1, 1); if (m.hurt > .05 && !d.rig) l.filter = 'brightness(1.6) saturate(2) hue-rotate(-20deg)'; if (d.rig) l.drawImage(c, -28, -43); else l.drawImage(c, -(c.width >> 1), -c.height + 1); l.restore(); if (m.hp < d.hp && m.hp > 0) { l.fillStyle = '#12121a'; l.fillRect(x - 9, y - m.h - 9, 18, 3); l.fillStyle = '#f5745a'; l.fillRect(x - 8, y - m.h - 8, Math.ceil(16 * m.hp / d.hp), 1); } },
  weatherFx(g, cx, cy, now) {
    if (this.wet < .06) return; const n = Math.round(150 * this.wet * (this.weather === 2 ? 1.5 : 1)), t = now / 1000; for (let i = 0; i < n; i++) { const wx = Math.floor((hash(i, 11) * 700 + cx - cx % 1) / 1), x = ((hash(i, 11) * (V.w + 60) - cx * 1 + (this.weather === 2 ? -t * 90 : -t * 20) * (1)) % (V.w + 60) + V.w + 60) % (V.w + 60) - 30, col = Math.floor((x + cx) / TS), snow = this.world.biome(col) === 2; if (this.world.biome(col) === 1) continue; const sp = snow ? 34 + hash(i, 5) * 20 : 380 + hash(i, 5) * 120, y = ((hash(i, 12) * V.h + t * sp - cy) % (V.h + 20) + V.h + 20) % (V.h + 20) - 10, lim = this.world.topAt(col) * TS - cy; if (y > lim) { if (!snow && y < lim + 14) { g.fillStyle = 'rgba(190,220,250,.6)'; g.fillRect((x | 0) - 1, lim - 1 | 0, 3, 1); } continue; } if (snow) { g.fillStyle = i % 3 ? 'rgba(240,250,255,.85)' : '#ffffff'; g.fillRect(x + Math.sin(t * 2 + i) * 5 | 0, y | 0, i % 4 ? 1 : 2, i % 4 ? 1 : 2); } else { g.fillStyle = i % 3 ? 'rgba(150,190,235,.5)' : 'rgba(200,228,250,.65)'; g.fillRect(x | 0, y | 0, 1, 5); if (this.weather === 2) g.fillRect((x | 0) + 1, (y | 0) - 4, 1, 4); } }
  },
};
