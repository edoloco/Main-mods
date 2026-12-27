'use strict';
/* ---------- rebotyck-lova: compañero robot que juega como uno más ----------
   Es un jugador que mueve el anfitrión; a los invitados les llega como cualquier otro.
   Se invoca en el chat con «/commmand you player» y pide permiso antes de tocar cofres, árboles o menas. */
const BOT = 'bot', BOT_N = 'rebotyck-lova';

/* el dibujo original, píxel a píxel; cada pieza se mueve por separado */
const ROBOT = `
...aaa..aaa...
...a.a.a..a...
.....aaa......
....abbca.....
....abcca.....
...aaaaaaa....
...accddda....
...aceedea....
...acefdfa....
...acdddda....
...accddda....
...aaaaaaa....
.cccgghghccc..
.cfcghhggcfc..
.cccgghhhccc..
.aaaaaaaaaaa..
.aaaagghaaaa..
.aaaagghaaaa..
.aaaaaaaaaaa..
.aaagghghaaa..
.aaagghhhaaa..
.diiaaaaadii..
.di.je.jedii..
.c.cje.jec.c..
.c.cje.jec.c..
....gg.gg.....
....je.je.....
....aa.aa.....`.trim().split('\n');
const ROBOT_C = { a: '#282828', b: '#868686', c: '#9e9e9e', d: '#c2c3c7', e: '#5a6ee1', f: '#29adff', g: '#424c91', h: '#505cb5', i: '#ffffff', j: '#3c50c0' };
function robotFrame(anim, f, swing, heldKey, tint, aim, ar) {
  const k = 'R' + anim + f + '|' + swing + '|' + heldKey + '|' + (tint || '') + '|' + ar; let c = heroCache.get(k); if (c) return c; if (heroCache.size > 1500) heroCache.clear();
  const q = ANIM[anim][f % ANIM[anim].length], it = heldKey && ITEMS[heldKey], p = new Pix(56, 48), M4 = ar ? [...ar].map(m => MATARM[m]) : [], X = 22, Y = 15 + (q.bob || 0), B = C => (x, y, w, h, m) => { const s = new Pix(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = ROBOT[y + j][x + i]; if (C[v] || ROBOT_C[v]) s.px(i, j, C[v] || ROBOT_C[v]); } if (m) m(s); return s; };
  const pieza = B({}), T = M4[1] ? { g: M4[1][2], h: M4[1][3] } : {}, P = M4[2] ? { j: M4[2][2], e: M4[2][3], g: M4[2][1] } : {}, H = M4[0] ? { a: M4[0][2], b: M4[0][4], c: ROBOT_C.c } : {};
  const brazo = (x, a) => { const s = B(M4[1] ? { c: M4[1][3], a: M4[1][1] } : {})(x, 12, 3, 13); if (Math.abs(a) < .2) p.blit(s, X + x, Y + 12); else p.rot(s, 1, 1, X + x + 1, Y + 13, -a); };
  const pierna = (x, d) => { const s = B(P)(x, 22, 2, 6); if (M4[3]) s.rect(0, 4, 2, 2, M4[3][3]); const up = Math.round(d[1] * .6); for (let j = 0; j < 6; j++) { const dx = Math.round(d[0] * .6 * j / 5), y = 37 + j - (j > 2 ? up : 0); for (let i = 0; i < 2; i++) p.px(X + x + i + dx, y, s.d[j * 2 + i]); } };
  const anda = anim === 'andar', d0 = anim === 'quieto' || anim === 'dormir' ? [0, 0] : null, front = swing >= 0 ? SWING[swing] : aim !== undefined ? aim : it ? .75 + q.af * .2 : q.af * (anda ? .45 : .75), back = q.ab * (anda ? .45 : .75);
  brazo(1, back); pierna(4, d0 || q.fb); pierna(7, d0 || q.ff); p.blit(B(T)(4, 12, 5, 10), X + 4, Y + 12);
  const hy = Y + (q.head || 0) * (q.bob ? 0 : 1); p.blit(B(H)(3, 3, 7, 9, s => { if (q.blink) for (let i = 2; i < 6; i++) s.px(i, 4, ROBOT_C.d).px(i, 5, ROBOT_C.c); }), X + 3, hy + 3); p.blit(pieza(3, 0, 8, 3), X + 3 + (f % 8 > 4 && anim !== 'dormir' ? 1 : 0), hy);
  if (it) { const a = front, t = it.pose === 'tool', bow = it.kind === 'arco'; p.rot(it.heldPix, t ? 3 : 8, t ? 12 : 13, X + 10 + Math.sin(a) * 10, Y + 13 + Math.cos(a) * 10, t ? -a + Math.PI * .75 - .25 + (bow ? -.9 : swing < 0 ? -1.15 : 0) : 0); }
  brazo(9, front); let o = DIBUJO ? p : p.outline('#1a1220'); if (tint === 'dolor') o = o.map(v => mixInt(v, 0xff3040, .5)); c = o.canvas(); heroCache.set(k, c); return c;
}

const Bot = {
  nada() { Object.assign(this, { inv: [], arm: [null, null, null, null], bolsa: {}, own: null, quieto: false, q: null, job: null, no: {}, cq: 8, cola: [], ct: 0, atas: 0, best: 1e9, tArbol: 60, tMena: 25, mira: 0, foeNo: 0 }); G.preg = null; },
  get p() { return G.players.get(BOT); },
  guarda() { const p = this.p; return p ? { x: Math.round(p.x), y: Math.round(p.y), hp: p.hp, inv: this.inv, arm: this.arm, bolsa: this.bolsa, own: this.own, quieto: this.quieto } : null; },
  carga(o) { this.nada(); if (!o) return; const v = s => s && ITEMS[s.k]; this.inv = (o.inv || []).filter(v); this.arm = [0, 1, 2, 3].map(i => v(o.arm?.[i]) ? o.arm[i] : null); for (const k in o.bolsa) if (ITEMS[k]) this.bolsa[k] = o.bolsa[k]; this.own = o.own; this.quieto = !!o.quieto; this.nace(o.x, o.y, o.hp || 20); },
  nace(x, y, hp = 20) { const p = G.newPlayer(BOT, BOT_N, 0, x, y); p.hp = hp; G.players.set(BOT, p); return p; },
  dueno() { const d = G.players.get(this.own); return d && d.id !== BOT ? d : G.me; },

  /* ----- chat ----- */
  dice(t) { this.cola.push(t); },
  habla(t) { G.say(t, BOT_N); if (Net.role === 'host') Net.all({ t: 'c', m: t, who: BOT_N }); },
  pregunta(t, si, no) { this.q = { si, no, t: 45 }; this.habla(t); this.aviso(t); },
  aviso(t) { G.preg = t; if (Net.role === 'host') Net.all({ t: 'rq', m: t || '' }); },
  oye(t, pid) {
    const n = String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    if (/^\/ *com+and +you +player\W*$/.test(n)) return this.invoca(pid); if (n[0] === '/') return G.sys('No conozco ese comando. Prueba con /commmand you player');
    if (!this.p || this.p.dead > 0) return; const s = n.replace(/^@?rebotyck(-lova)?[ ,:]*/, '').replace(/[,: ]*rebotyck(-lova)?\W*$/, '').replace(/^\W+/, '');
    if (this.q) { const si = /^(s+i+p?|dale|ok|okey|okay|bueno|claro|ya|obvio|puedes|usal[oa]|yes)(\W|$)/.test(s), no = /^(n+o+p?|nunca|para nada|jamas)(\W|$)/.test(s); if (si || no) { const q = this.q; this.q = null; this.aviso(null); this.cq = 14; (si ? q.si : q.no)(); return; } }
    const o = s.replace(/\W+$/, '');
    if (/^(sigueme|ven|ven aqui|vamos)$/.test(o)) { this.own = pid; this.quieto = false; this.job = null; this.dice('¡Voy contigo!'); }
    else if (/^(quieto|quedate|quedate aqui|espera|para)$/.test(o)) { this.quieto = true; this.job = null; this.dice('Me quedo aquí. Dime "sígueme" cuando quieras.'); }
    else if (/^(dame|dame todo|dame tus cosas)$/.test(o)) this.suelta(G.players.get(pid));
    else if (/^(tala|tala un arbol|corta un arbol)$/.test(o)) { const a = this.arbol(); a ? this.tala(a) : this.dice('No veo ningún árbol cerca.'); }
    else if (/^(adios|chao|chau|vete)$/.test(o)) { this.suelta(G.players.get(pid), true); this.habla('¡Hasta pronto!'); this.va(); }
    else if (/^(ayuda|que haces|que sabes hacer)$/.test(o)) this.dice('Dime: sígueme, quieto, tala, dame tus cosas o adiós.');
  },
  va() { const p = this.p; G.fx('puf', p.x, p.y - 14); G.players.delete(BOT); this.nada(); },
  invoca(pid) {
    const d = G.players.get(pid) || G.me; if (dentro(d)) return G.sys('Aquí dentro no puede aparecer.'); this.own = d.id; this.quieto = false; if (this.p) { if (this.p.dead > 0) return; this.job = null; this.salta(d); return this.dice('¡Aquí estoy!'); }
    this.nada(); this.own = d.id; this.nace(d.x, d.y); const p = this.p; for (const s of [22, -22]) if (this.cabe(d.x + s, d.y)) { p.x = d.x + s; break; } p.face = p.x > d.x ? -1 : 1; this.inv = ['espada_madera', 'pico_madera', 'hacha_madera'].map(k => ({ k, n: 1 })); G.fx('puf', p.x, p.y - 14); G.sys(BOT_N + ' se ha unido.'); this.dice('¡Hola, ' + d.name + '! Soy ' + BOT_N + '. Voy contigo.');
  },
  suelta(d, callado) { const L = this.inv.concat(this.arm.filter(s => s), Object.entries(this.bolsa).map(([k, n]) => ({ k, n }))); d = d || this.dueno(); for (const s of L) { G.addDrop(s.k, s.n, d.x, d.y - 24, rnd(-30, 30), -60, .3, s.d); this.no[s.k] = G.now + 600; } this.inv = []; this.arm = [null, null, null, null]; this.bolsa = {}; if (!callado) this.dice(L.length ? 'Ahí tienes todo lo que llevaba.' : 'No llevo nada.'); },

  /* ----- mochila ----- */
  recibe(k, n, d) { const it = ITEMS[k], s = d ? { k, n, d } : { k, n }; if (it.kind === 'armadura') { const v = this.arm[it.parte]; this.arm[it.parte] = s; if (v) this.inv.push(v); return; } const o = it.max > 1 && this.inv.find(q => q.k === k); if (o) o.n += n; else this.inv.push(s); },
  mejor(kind, por) { let b = null; for (const s of this.inv) if (ITEMS[s.k].kind === kind && (!b || ITEMS[s.k][por] > ITEMS[b.k][por])) b = s; return b; },
  arma() { return this.mejor('espada', 'power') || this.mejor('hacha', 'power') || this.mejor('pico', 'power'); },
  comida() { return this.inv.find(s => ITEMS[s.k].kind === 'comida' && s.k !== 'manzana_dorada'); },
  resta(s, n = 1) { if ((s.n -= n) <= 0) this.inv = this.inv.filter(q => q !== s); },
  gasta(s, n = 1) { const it = s && ITEMS[s.k]; if (!it || !it.dur || G.mode === 'crea') return; s.d = (s.d || 0) + n; if (s.d < it.dur) return; this.inv = this.inv.filter(q => q !== s); this.arm = this.arm.map(q => q === s ? null : q); G.fx('sfx', this.p.x, this.p.y, 'romper'); this.dice('Se me ha roto: ' + it.name + '.'); },

  /* ----- lo que le interesa ----- */
  /* objeto de un cofre cercano que le vendría bien: armadura, armas, herramientas, comida o antorchas */
  deseo() {
    const p = this.p, W = G.world, w = this.arma(), pi = this.mejor('pico', 'lv'), noche = !G.esDia(); let b = null;
    for (const c in W.cofres) { const [x, y] = c.split(',').map(Number), dx = Math.abs(x * TS + 8 - p.x), dy = Math.abs((y + 1) * TS - p.y); if (dx > 150 || dy > 50 || W.get(x, y) !== BID.cofre) continue;
      for (const s of W.cofres[c]) { const it = s && ITEMS[s.k]; if (!it || (this.no[s.k] || 0) > G.now) continue; let v = 0, n = 1;
        if (it.kind === 'armadura') { const a = this.arm[it.parte]; if (!a || ITEMS[a.k].def < it.def) v = 40 + it.def; } else if (it.kind === 'espada') { if (!w || ITEMS[w.k].power < it.power) v = 50 + it.power; } else if (it.kind === 'pico') { if (!pi || ITEMS[pi.k].lv < it.lv) v = 30 + it.lv; }
        else if (it.kind === 'hacha') { if (!this.mejor('hacha', 'lv')) v = 30; } else if (it.kind === 'comida') { if (p.hp < 15 && !this.comida() && s.k !== 'manzana_dorada') { v = 90; n = Math.min(2, s.n); } } else if (s.k === 'antorcha' && noche && !this.inv.some(q => q.k === 'antorcha')) { v = 45; n = Math.min(4, s.n); }
        if (v && (!b || v > b.v)) b = { v, x, y, k: s.k, n }; } }
    return b;
  },
  arbol() { const p = this.p, W = G.world, cx = Math.floor(p.x / TS), cy = Math.floor((p.y - 1) / TS); let b = null; for (let i = -12; i <= 12; i++) for (let j = -3; j <= 3; j++) { const x = cx + i, y = cy + j; if (BLOCKS[W.get(x, y)]?.trunk && W.solid(x, y + 1) && BLOCKS[W.get(x, y - 2)]?.trunk && (!b || Math.abs(i) < Math.abs(b.x - cx))) b = { x, y }; } return b; },
  mena() {
    const p = this.p, W = G.world, cx = Math.floor(p.x / TS), cy = Math.floor((p.y - 1) / TS), t = this.mejor('pico', 'lv'), lv = t ? ITEMS[t.k].lv : 0; let b = null;
    for (let i = -7; i <= 7; i++) for (let j = -2; j <= 1; j++) { const x = cx + i, y = cy + j, q = BLOCKS[W.get(x, y)]; if (!q || !q.key.endsWith('_mena') || q.pick > lv || this.no[x + ',' + y]) continue; if ([[1, 0], [-1, 0], [0, -1]].some(([a, c]) => !W.solid(x + a, y + c)) && (!b || Math.abs(i) < Math.abs(b.x - cx))) b = { x, y, k: q.key }; } return b;
  },
  tala(a) { this.job = { t: 'talar', x: a.x, y: a.y, T: 0 }; this.dice('¡A talar!'); },
  piensa(dt) {
    this.cq -= dt; this.tArbol -= dt; this.tMena -= dt; if (this.q) { if ((this.q.t -= dt) <= 0) { this.q = null; this.aviso(null); this.cq = 40; this.dice('Bueno, te lo pregunto otro rato.'); } return; } if (this.cq > 0 || this.job || this.cola.length) return; this.cq = 2; const p = this.p, d = this.dueno(); if (d.hp <= 0 || dentro(d) || Math.hypot(d.x - p.x, d.y - p.y) > 220) return;
    const w = this.deseo(), hasta = k => { this.no[k] = G.now + 600; this.dice('Vale, no lo toco.'); }, nom = (k, n) => (n > 1 ? n + ' ' : '') + ITEMS[k].name;
    if (w) return this.pregunta('¿Puedo usar ' + nom(w.k, w.n) + ' del cofre?', () => { this.job = { t: 'cofre', x: w.x, y: w.y, k: w.k, n: w.n, T: 0 }; this.dice('¡Gracias! Voy a sacarlo.'); }, () => hasta(w.k));
    if (G.mode === 'crea') return; const c = this.comida(); if (c && d.hp <= 8 && !this.no.dar) return this.pregunta('Te veo mal. ¿Quieres ' + nom(c.k, 1) + '?', () => { if (this.inv.includes(c)) { this.resta(c); G.giveTo(this.dueno().id, c.k, 1); this.dice('Toma, cómetela.'); } }, () => { this.cq = 60; this.dice('Vale, me la guardo.'); });
    if (this.quieto) return; const m = this.tMena <= 0 && this.mena(); if (m) { this.tMena = 45; return this.pregunta('¿Pico esa ' + BLOCKS[BID[m.k]].name + ' y te la doy?', () => { this.job = { t: 'picar', x: m.x, y: m.y, T: 0 }; this.dice('¡Voy!'); }, () => { this.no[m.x + ',' + m.y] = 1; this.tMena = 120; this.dice('Vale, la dejo ahí.'); }); }
    const a = this.tArbol <= 0 && this.arbol(); if (a) { this.tArbol = 150; this.pregunta('¿Talo ese árbol y te doy la madera?', () => this.tala(a), () => { this.tArbol = 400; this.dice('Vale, no lo corto.'); }); }
  },

  /* ----- cuerpo ----- */
  cabe(x, y) { const W = G.world, a = Math.floor(x / TS); return [1, 14, 26].every(q => !W.solid(a, Math.floor((y - q) / TS))) && [0, 1, 2].some(q => W.solid(a, Math.floor((y + 1) / TS) + q)); },
  salta(d) { const p = this.p; G.fx('puf', p.x, p.y - 14); p.x = d.x; p.y = d.y; for (const s of [18, -18]) if (this.cabe(d.x + s, d.y)) { p.x = d.x + s; break; } p.vx = p.vy = p.fall = 0; this.atas = 0; this.best = 1e9; G.fx('puf', p.x, p.y - 14); },
  dano(n, kx, puro) {
    const p = this.p; if (p.hurt > 0 || p.hp <= 0 || G.mode === 'crea' || n <= 0) return; n = Math.max(1, Math.round(n * ACTIVE.world.dano / 100)); if (!puro) { const g = Math.max(1, Math.floor(n / 4)); n = G.reduce(n, this.arm); for (const s of this.arm.slice()) this.gasta(s, g); }
    p.hp = Math.round((p.hp - n) * 10) / 10; p.hurt = .6; p.reg = 0; p.vx = (kx || 0) * 150; if (p.vy > -80) p.vy = -120; G.fx('sfx', p.x, p.y, 'hurt'); if (p.hp <= 0) { p.hp = 0; p.dead = 8; this.job = null; if (this.q) { this.q = null; this.aviso(null); } G.fx('puf', p.x, p.y - 14); this.habla('¡Me han desarmado! Ahora vuelvo.'); }
  },
  /* camina hacia gx; devuelve true si ha llegado */
  ir(gx, gy, cerca, dt) {
    const p = this.p, W = G.world, dx = gx - p.x, dist = Math.abs(dx); if (dist < cerca && Math.abs(gy - p.y) < 44) { this.atas = 0; this.best = 1e9; return true; } const s = dist < 5 ? 0 : Math.sign(dx), fx = Math.floor((p.x + s * 13) / TS), fy = Math.floor((p.y - 1) / TS); this.mv = s;
    const ahead = [0, 1].some(q => ['lava', 'cactus'].includes(BLOCKS[W.get(fx, fy + q)]?.key)), hoyo = p.ground && s && ![1, 2, 3, 4, 5].some(q => W.solid(fx, fy + q) || BLOCKS[W.get(fx, fy + q)]?.plat || BLOCKS[W.get(fx, fy + q)]?.key === 'agua');
    if (ahead || hoyo) { const ok = [1, 2, 3].some(q => W.solid(fx + s * q, fy + 1) && !W.solid(fx + s * q, fy)); if (ok) this.jump = true; else this.mv = 0; } if (p.wall || gy < p.y - 20 && dist < 40) this.jump = true;
    const D = dist + Math.abs(gy - p.y) * .7; if (D < this.best - 6) { this.best = D; this.atas = 0; } else this.atas += dt; return false;
  },
  romper(x, y, dt) {
    const p = this.p, b = BLOCKS[G.world.get(x, y)], s = this.mejor(b.tool === 'hacha' ? 'hacha' : 'pico', 'speed'), j = this.job; p.face = x * TS + 8 >= p.x ? 1 : -1; p.hk = s ? s.k : null; if (p.sw < 0) { p.sw = 0; G.fx('sfx', x * TS, y * TS, b.snd); } let n = 1; if (b.trunk) while (BLOCKS[G.world.get(x, y - n)]?.trunk) n++;
    j.m = (j.m || 0) + dt * (s ? ITEMS[s.k].speed : 1) / Math.max(.2, b.hard); if (j.m < 1) return false; G.fx('romper', x * TS + 8, y * TS + 8, G.world.get(x, y)); G.breakAt(x, y, 0, BOT, true); this.gasta(s, n); return true;
  },
  trabaja(dt) {
    const j = this.job, W = G.world, p = this.p, gx = j.x * TS + 8, gy = (j.y + 1) * TS; j.T += dt; const fin = t => { this.job = null; if (t) this.dice(t); };
    if (j.t === 'cofre') {
      const c = W.get(j.x, j.y) === BID.cofre && W.cofres[j.x + ',' + j.y], i = c ? c.findIndex(s => s && s.k === j.k) : -1; if (i < 0) return fin('Ya no está. No importa.'); if (this.atas > 2.5) this.salta({ x: gx, y: gy }); if (!this.ir(gx, gy, 22, dt)) return; j.w = (j.w || 0) + dt; p.face = gx >= p.x ? 1 : -1; if (j.w < .7) return;
      const s = c[i], n = Math.min(j.n, s.n), d = s.d; s.n -= n; if (!s.n) c[i] = null; if (Net.role === 'host') Net.all({ t: 'cf', x: j.x, y: j.y, s: c }); G.fx('sfx', gx, gy, 'wood'); p.sw = 0; this.recibe(j.k, n, d); return fin('Listo, ya tengo ' + (n > 1 ? n + ' ' : '') + ITEMS[j.k].name + '.');
    }
    if (j.t === 'talar' || j.t === 'picar') {
      const b = BLOCKS[W.get(j.x, j.y)]; if (!b || !(j.t === 'talar' ? b.trunk : b.key.endsWith('_mena'))) return fin('Ya no está. No importa.'); if (this.atas > 3) { if (j.t === 'talar') this.salta({ x: gx, y: gy }); else return fin('No llego hasta ahí.'); }
      if (this.ir(gx, gy, 26, dt) && this.romper(j.x, j.y, dt)) this.job = { t: 'recoger', x: j.x, y: j.y, T: 0, brote: j.t === 'talar' }; return;
    }
    if (j.t === 'recoger') {
      let b = null, bd = 130; for (const d of [...G.drops.values()]) { const q = Math.hypot(d.x - gx, d.y - gy), e = Math.hypot(d.x - p.x, d.y - p.y + 12); if (q > 130 || d.t < .5 || d.d) continue; if (e < 24) { G.drops.delete(d.id); this.bolsa[d.k] = (this.bolsa[d.k] || 0) + d.n; continue; } if (e < bd) { bd = e; b = d; } }
      if (j.T < 1.5 || b && j.T < 9) { if (b) { this.ir(b.x, p.y, 6, dt); if (Math.abs(b.x - p.x) < 20 && b.y < p.y - 30) this.jump = true; } return; }
      if (j.brote) for (const k of ['brote', 'brote_pino']) if (this.bolsa[k] && !W.get(j.x, j.y) && G.suelo(j.x, j.y + 1)) { G.placeAt(j.x, j.y, 0, k, BOT); if (!--this.bolsa[k]) delete this.bolsa[k]; break; } this.job = { t: 'dar', x: 0, y: 0, T: 0 }; this.atas = 0; this.best = 1e9; return;
    }
    const d = this.dueno(), L = Object.entries(this.bolsa); if (!L.length) return fin(); if (dentro(d) || d.hp <= 0) return; if (this.atas > 3 && d.id === G.me.id && d.ground) this.salta(d); if (!this.ir(d.x, d.y, 34, dt) && j.T < 20) return;
    for (const [k, n] of L) G.addDrop(k, n, p.x, p.y - 18, (d.x > p.x ? 1 : -1) * 70, -90, .4); this.bolsa = {}; p.sw = 0; fin('Toma: ' + L.map(([k, n]) => n + ' ' + ITEMS[k].name).join(', ') + '.');
  },
  tick(dt) {
    const p = this.p; if (!p) return; const W = G.world, d = this.dueno(); if (this.cola.length && (this.ct += dt) > .7) { this.ct = 0; this.habla(this.cola.shift()); }
    if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) { if (dentro(d) || d.hp <= 0) { p.dead = 1; return; } p.dead = 0; p.hp = 20; p.hurt = 1.5; this.salta(d); this.dice('Ya estoy reparado.'); } return; }
    this.mv = 0; this.jump = false; p.hk = null; this.foeNo -= dt; const lejos = Math.hypot(d.x - p.x, d.y - p.y);
    /* enemigo más cercano, sin alejarse de quien acompaña */
    let foe = null, fd = 130; if (this.foeNo <= 0) for (const m of G.mobs.values()) { if (!MOBDEF[m.k].dmg) continue; const e = Math.hypot(m.x - p.x, m.y - p.y); if (e < fd && Math.abs(m.y - p.y) < 56 && (this.quieto ? e < 60 : Math.hypot(m.x - d.x, m.y - d.y) < 240)) { fd = e; foe = m; } }
    if (foe) { const s = this.arma(); p.hk = s ? s.k : null; this.ir(foe.x, p.y, 24, dt); if (foe.y - foe.h / 2 < p.y - 34) this.jump = true; p.cd = (p.cd || 0) - dt; if (Math.abs(foe.x - p.x) < 30 + foe.w / 2 && Math.abs(foe.y - foe.h / 2 - p.y + 14) < 28 + foe.h / 2) { p.face = foe.x >= p.x ? 1 : -1; if (p.cd <= 0) { p.cd = .5; p.sw = 0; G.fx('sfx', p.x, p.y, 'swing'); G.hitMob(foe.id, s ? ITEMS[s.k].power : 2, p.face, BOT); this.gasta(s, s && ITEMS[s.k].kind !== 'espada' ? 2 : 1); } } if (this.atas > 4) { this.atas = 0; this.best = 1e9; this.foeNo = 5; } }
    else if (this.job) this.trabaja(dt);
    else if (!this.quieto && !dentro(d) && d.hp > 0) {
      if (lejos > 620 || this.atas > 3.5 && lejos > 70) { if (d.id !== G.me.id || d.ground || d.inl) this.salta(d); } else if (lejos > (this.va2 ? 34 : 62)) { this.va2 = true; this.ir(d.x, d.y, 30, dt); } else { this.va2 = false; this.atas = 0; this.best = 1e9; if ((this.mira -= dt) < 0) { this.mira = rnd(2, 6); p.pas = Math.random() < .45 ? [rnd(.25, .7), Math.random() < .5 ? -1 : 1] : null; if (!p.pas) p.face = d.x >= p.x ? 1 : -1; } if (p.pas && p.pas[0] > 0) { p.pas[0] -= dt; const a = Math.floor((p.x + p.pas[1] * 14) / TS), y = Math.floor(p.y / TS); if (W.solid(a, y) && !W.solid(a, y - 1)) this.mv = p.pas[1] * .5; } }
    }
    const f = this.comida(); if (f && p.hp <= 10 && p.hurt <= 0 && !foe) { this.resta(f); p.hp = Math.min(20, p.hp + ITEMS[f.k].power); G.fx('cura', p.x, p.y - 16); } if (!p.hk && !G.esDia() && this.inv.some(s => s.k === 'antorcha')) p.hk = 'antorcha';
    /* movimiento, con las mismas medidas que un jugador */
    const Q = ACTIVE.world, liq = p.inl, gr = 760 * Q.gravedad / 100, lad = W.at(p.x, p.y - 14)?.ladder; p.vx = lerp(p.vx, this.mv * (liq ? 52 : 90) * Q.velocidad / 100, 1 - Math.exp(-dt * (p.ground ? 14 : 8))); if (Math.abs(this.mv) > .1 && p.sw < 0) p.face = Math.sign(this.mv);
    if (lad && !dentro(d) && Math.abs(d.y - p.y) > 24) { p.vy = d.y < p.y ? -72 : 72; p.fall = 0; } else if (liq) { p.vy = lerp(p.vy, -80, dt * 6); p.fall = 0; if (!W.at(p.x, p.y - 26)?.liquid && this.mv) p.vy = -190; } else p.vy += gr * dt; if (this.jump && p.ground) { p.vy = -262 * Math.sqrt(Q.salto / 100 * Math.min(1.6, Math.max(.6, Q.gravedad / 100))); G.fx('sfx', p.x, p.y, 'jump'); }
    G.move(p, dt, { step: true }); p.off = (p.off || 0) * Math.exp(-dt * 16); if (!p.ground && p.vy > 0) p.fall = (p.fall || 0) + p.vy * dt; if (p.ground) { if (p.fall > TS * 6) this.dano(Math.floor((p.fall / TS - 5) * 1.3 * Math.min(1, Q.gravedad / 100)), 0, true); p.fall = 0; }
    for (const y of [4, 14]) { const b = W.at(p.x, p.y - y); if (b) { if (b.key === 'lava') this.dano(5, 0); else if (b.spike) this.dano(b.spike, -p.face); } } for (const m of G.mobs.values()) { const q = MOBDEF[m.k]; if (q.dmg && Math.abs(m.x - p.x) < (m.w + p.w) / 2 && m.y > p.y - p.h && m.y - m.h < p.y) { this.dano(q.dmg, Math.sign(p.x - m.x) || 1); break; } } for (const q of G.projs.values()) if (q.foe && Math.abs(q.x - p.x) < 9 && q.y > p.y - 28 && q.y < p.y + 2) { this.dano(q.dmg, Math.sign(q.vx)); q.t = 99; break; } if (p.hp <= 0) return;
    p.reg += dt; if (p.reg > 6 && p.hp < 20) { p.reg = 3.5; p.hp = Math.min(20, p.hp + 1); }
    p.ar = this.arm.some(s => s) ? this.arm.map(s => s ? ITEMS[s.k].mi : '-').join('') : ''; if (p.sw >= 0) { p.sw += dt * 18; if (p.sw >= 6) p.sw = -1; } let an = 'quieto', fr = p.at * 6; if (lad && !p.ground) { an = 'trepar'; fr = p.y / 8; } else if (!p.ground && !liq) { an = p.vy < 0 ? 'saltar' : 'caer'; fr = p.at * 8; } else if (Math.abs(p.vx) > 10 || liq) { an = 'andar'; p.wk = (p.wk || 0) + Math.abs(p.vx) * dt / 7.4 + (liq ? dt * 5 : 0); fr = p.wk; } p.an = an; p.af = Math.floor(Math.abs(fr)) % 8;
    this.piensa(dt);
  },
};
Bot.nada();
/* botones SÍ y NO mientras el robot espera respuesta */
function hudPregunta(g) {
  if (!G.preg) return; const W = V.w, l = wrap(G.preg, 210), w = Math.max(150, Math.max(...l.map(t => textW(t))) + 24), h = 37 + l.length * 11, x = (W - w) / 2 | 0, y = G.boss ? 44 : 34; UI.panel(x, y, w, h); l.forEach((t, i) => text(g, t, W / 2, y + 8 + i * 11, '#ffffff', { a: 'c' }));
  if (UI.btn('rsi', 'SÍ', W / 2 - 66, y + h - 26, 62, 20, 'verde')) { G.preg = null; sendChat('Sí'); } if (UI.btn('rno', 'NO', W / 2 + 4, y + h - 26, 62, 20, 'rojo')) { G.preg = null; sendChat('No'); }
}
