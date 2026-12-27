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
  const pieza = B({}), T = M4[1] ? { g: M4[1][2], h: M4[1][3] } : {}, P = M4[2] ? { j: M4[2][2], e: M4[2][3], g: M4[2][1] } : {}, H = M4[0] ? { a: M4[0][2], b: M4[0][4], c: ROBOT_C.c } : {}, ojo = ar && ar[4]; if (ojo === 'o') { H.e = '#3a3a44'; H.f = '#282828'; } else if (ojo) { H.e = '#7a0c14'; H.f = '#a8141c'; }
  const brazo = (x, a) => { const s = B(M4[1] ? { c: M4[1][3], a: M4[1][1] } : {})(x, 12, 3, 13); if (Math.abs(a) < .2) p.blit(s, X + x, Y + 12); else p.rot(s, 1, 1, X + x + 1, Y + 13, -a); };
  const pierna = (x, d) => { const s = B(P)(x, 22, 2, 6); if (M4[3]) s.rect(0, 4, 2, 2, M4[3][3]); const up = Math.round(d[1] * .6); for (let j = 0; j < 6; j++) { const dx = Math.round(d[0] * .6 * j / 5), y = 37 + j - (j > 2 ? up : 0); for (let i = 0; i < 2; i++) p.px(X + x + i + dx, y, s.d[j * 2 + i]); } };
  const anda = anim === 'andar', d0 = anim === 'quieto' || anim === 'dormir' ? [0, 0] : null, front = swing >= 0 ? SWING[swing] : aim !== undefined ? aim : it ? .75 + q.af * .2 : q.af * (anda ? .45 : .75), back = q.ab * (anda ? .45 : .75);
  brazo(1, back); pierna(4, d0 || q.fb); pierna(7, d0 || q.ff); p.blit(B(T)(4, 12, 5, 10), X + 4, Y + 12);
  const hy = Y + (ojo === 'o' ? 1 : 0) + (q.head || 0) * (q.bob ? 0 : 1); p.blit(B(H)(3, 3, 7, 9, s => { if (q.blink) for (let i = 2; i < 6; i++) s.px(i, 4, ROBOT_C.d).px(i, 5, ROBOT_C.c); }), X + 3, hy + 3); p.blit(pieza(3, 0, 8, 3), X + 3 + (f % 8 > 4 && anim !== 'dormir' ? 1 : 0), hy);
  if (it) { const a = front, t = it.pose === 'tool', bow = it.kind === 'arco'; p.rot(it.heldPix, t ? 3 : 8, t ? 12 : 13, X + 10 + Math.sin(a) * 10, Y + 13 + Math.cos(a) * 10, t ? -a + Math.PI * .75 - .25 + (bow ? -.9 : swing < 0 ? -1.15 : 0) : 0); }
  brazo(9, front); let o = DIBUJO ? p : p.outline('#1a1220'); if (tint === 'dolor') o = o.map(v => mixInt(v, 0xff3040, .5)); c = o.canvas(); heroCache.set(k, c); return c;
}

const ORDEN = /^(sigueme|ven|ven aqui|vamos|quieto|quedate|quedate aqui|para|tala|dame tus cosas|adios|chao|chau|vete|ayuda|pica|no piques|cargate)$/, respuestaFloja = s => /\b(si|no|se|tal vez|quizas?|depende|mm+|eh+|puede|creo)\b/.test(s);
/* panel solar y hámster en su rueda, con el cable hasta el robot */
const HAMSTER = ['....nn...\n..nooon..\n.oooookn.\n.owwoooor\n..wwwoo..', '\n..n..n..', '\n.n....n.', '\n...nn...'], propCache = new Map();
function propRobot(k, f, giro) {
  const id = k + f + ',' + giro; let c = propCache.get(id); if (c) return c; const p = new Pix(34, 34), N = '#282828', G1 = '#9e9e9e', G2 = '#c2c3c7';
  if (k === 'p') { p.rect(15, 22, 3, 11, G1).rect(15, 22, 1, 11, G2).rect(10, 32, 13, 2, N); for (let y = 0; y < 13; y++) for (let x = 0; x < 24; x++) { const X = 4 + x + (12 - y) * .35, e = !x || x === 23 || !y || y === 12; p.px(X, 10 + y, e ? G2 : x % 6 === 0 || y % 4 === 0 ? '#8fa0ff' : (x + y + f * 5) % 34 < 3 ? '#ffffff' : y < 6 ? '#3c62d8' : '#2b46a8'); } }
  else {
    const X = 17, Y = 17, r = 13; for (let a = 0; a < 200; a++) { const t = a / 200 * 6.283; p.px(X + Math.cos(t) * r, Y + Math.sin(t) * r, G2).px(X + Math.cos(t) * (r - 1), Y + Math.sin(t) * (r - 1), G1); } for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283 + giro * .2618; p.line(X, Y, X + Math.cos(t) * (r - 2), Y + Math.sin(t) * (r - 2), '#b8bac4'); } p.rect(X - 1, Y - 1, 3, 3, '#ffec27');
    p.line(X, Y, X - 9, 33, N, 2).line(X, Y, X + 9, 33, N, 2).rect(4, 32, 27, 2, N); p.blit(art(HAMSTER[0] + HAMSTER[1 + f % 3], { n: '#a0612f', o: '#e0a060', w: '#fff1e0', k: '#000000', r: '#ff8fa3' }), 13, 22 + (f & 1));
  }
  c = (DIBUJO ? p : p.outline('#1a1220')).canvas(); if (propCache.size > 300) propCache.clear(); propCache.set(id, c); return c;
}
function dibujaCarga(l, p, x, y) {
  const e = p.ar[4], now = performance.now(), s = p.face < 0 ? 1 : -1; if (e === 'p' || e === 'h') { const f = Math.floor(now / 90) % 24, c = propRobot(e, e === 'p' ? f : f % 3, e === 'p' ? 0 : f % 4), X = x + s * 27; l.strokeStyle = '#282828'; l.fillStyle = '#282828'; for (let i = 0; i <= 14; i++) l.fillRect(Math.round(x + s * (4 + i)), Math.round(y - 12 + Math.sin(i / 14 * 3.14) * 6 + i * .5), 1, 1); l.drawImage(c, X - 17, y - 34); }
  const n = +p.ar[5] || 0, k = y - 56; if (e === 'r' && Math.floor(now / 400) & 1) return; l.fillStyle = '#12121a'; l.fillRect(x - 8, k, 15, 8); l.fillRect(x + 7, k + 2, 2, 4); const lleno = e === 'r' ? Math.max(1, n) : Math.max(n, Math.floor(now / 350) % 6); for (let i = 0; i < 5; i++) { l.fillStyle = i < lleno ? (e === 'r' ? '#ff3040' : '#00e436') : '#3a3a48'; l.fillRect(x - 7 + i * 3 - (i > 4 ? 1 : 0), k + 1, 2, 6); }
}

const Bot = {
  nada() { Object.assign(this, { malo: {}, and: [], base: null, nopic: false, rt: null, rtT: 0, pt: 0, cv: null, fallos: 0, puertas: [], bat: 100, off: false, carg: null, cgT: 0, cg: null, noc: undefined, av: 0, ce: {}, prox: 0, dichas: [], vi: { char: 0 }, ob: 0, obT: 0, obN: 0, pc: { t: -99, n: 0, x: 0, y: 0 }, inv: [], arm: [null, null, null, null], bolsa: {}, own: null, quieto: false, q: null, job: null, no: {}, cq: 8, cola: [], ct: 0, atas: 0, tArbol: 60, tMena: 25, mira: 0, foeNo: 0 }); G.preg = null; },
  get p() { return G.players.get(BOT); },
  guarda() { const p = this.p; return p ? { x: Math.round(p.x), y: Math.round(p.y), hp: p.hp, inv: this.inv, arm: this.arm, bolsa: this.bolsa, own: this.own, quieto: this.quieto, bat: Math.round(this.bat), off: this.off } : null; },
  carga(o) { this.nada(); if (!o) return; const v = s => s && ITEMS[s.k]; this.inv = (o.inv || []).filter(v); this.arm = [0, 1, 2, 3].map(i => v(o.arm?.[i]) ? o.arm[i] : null); for (const k in o.bolsa) if (ITEMS[k]) this.bolsa[k] = o.bolsa[k]; this.own = o.own; this.quieto = !!o.quieto; if (o.bat >= 0) this.bat = +o.bat; this.off = !!o.off; this.nace(o.x, o.y, o.hp || 20); },
  nace(x, y, hp = 20) { const p = G.newPlayer(BOT, BOT_N, 0, x, y); p.hp = hp; G.players.set(BOT, p); return p; },
  dueno() { const d = G.players.get(this.own); return d && d.id !== BOT ? d : G.me; },

  /* ----- chat ----- */
  dice(t) { this.cola.push(t); },
  habla(t) { G.say(t, BOT_N); if (Net.role === 'host') Net.all({ t: 'c', m: t, who: BOT_N }); },
  pregunta(t, si, no) { this.q = { si, no, t: 45, m: t, v: 0 }; this.habla(t); this.aviso(t); },
  aviso(t) { G.preg = t; if (Net.role === 'host') Net.all({ t: 'rq', m: t || '' }); },
  oye(t, pid) {
    const n = String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    if (/^\/ *com+and +you +player\W*$/.test(n)) return this.invoca(pid); if (n[0] === '/') return G.sys('No conozco ese comando. Prueba con /commmand you player');
    if (!this.p || this.p.dead > 0) return; const nombrado = /rebotyck/.test(n), s = n.replace(/^@?rebotyck(-lova)?[ ,:]*/, '').replace(/[,: ]*rebotyck(-lova)?\W*$/, '').replace(/^\W+/, '');
    if (this.off) { if (nombrado || G.humanos().length < 2) G.sys(BOT_N + ' está apagado, cargando la batería hasta la mañana.'); return; }
    if (this.q) {
      const q = this.q, v = respuesta(t); if (v !== 'nose') { this.q = null; this.aviso(null); this.cq = 14; (v === 'si' ? q.si : q.no)(); return; }
      if (!ORDEN.test(s.replace(/\W+$/, ''))) { if (!nombrado && pid !== this.dueno().id && !respuestaFloja(s)) return; if (++q.v > 3) { this.q = null; this.aviso(null); this.cq = 60; return this.dice('Como no estoy seguro, mejor no hago nada. Después te pregunto otra vez.'); } q.t = 45; this.dice(['No te entendí bien. ¿Sí o no? ', 'Perdón, ¿eso es un sí o un no? ', 'No me quedó claro. Dime sí o no: '][q.v - 1] + q.m); this.aviso(q.m); return; }
    }
    const o = s.replace(/\W+$/, '');
    if (/^(sigueme|ven|ven aqui|vamos)$/.test(o)) { this.own = pid; this.quieto = false; this.job = null; this.dice('¡Voy contigo!'); }
    else if (/^(quieto|quedate|quedate aqui|espera|para)$/.test(o)) { this.quieto = true; this.job = null; this.dice('Me quedo aquí. Dime "sígueme" cuando quieras.'); }
    else if (/^(dame|dame todo|dame tus cosas)$/.test(o)) this.suelta(G.players.get(pid));
    else if (/^(tala|tala un arbol|corta un arbol)$/.test(o)) { const a = this.arbol(); a ? this.tala(a) : this.dice('No veo ningún árbol cerca.'); }
    else if (/^(carga|cargate|ve a cargarte|recargate)$/.test(o)) { this.bat = Math.min(this.bat, 20); this.dice('Buena idea, voy a recargar.'); }
    else if (/^(no piques|deja de picar|no mines)$/.test(o)) { this.nopic = true; this.job = null; this.dice('Vale, dejo de picar. Dime "pica" si quieres ayuda.'); }
    else if (/^(pica|mina|ayudame a (minar|picar)|pica conmigo)$/.test(o)) { this.nopic = false; this.quieto = false; this.dice('¡Vamos! Empieza a picar y te ayudo.'); }
    else if (/^(adios|chao|chau|vete)$/.test(o)) { this.suelta(G.players.get(pid), true); this.habla('¡Hasta pronto!'); this.va(); }
    else if (/^(ayuda|que sabes hacer|comandos)$/.test(o)) this.dice('Dime: sígueme, quieto, tala, pica, no piques, cárgate, dame tus cosas o adiós. También podemos conversar.');
    else this.charla(s, String(t), pid, nombrado);
  },
  va() { const p = this.p; G.fx('puf', p.x, p.y - 14); G.players.delete(BOT); this.nada(); },
  invoca(pid) {
    const d = G.players.get(pid) || G.me; if (dentro(d)) return G.sys('Aquí dentro no puede aparecer.'); this.own = d.id; this.quieto = false; if (this.p) { if (this.p.dead > 0) return; if (this.off) return G.sys(BOT_N + ' está apagado, cargando la batería hasta la mañana.'); this.job = null; this.salta(d); return this.dice('¡Aquí estoy!'); }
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
  /* ayuda a picar: menas a la vista y las casillas de al lado de las que rompe su amigo */
  mano(x, y) { return (a, b) => this.alcanza(a, b, x, y); }, junto(x, y) { return (a, b) => Math.abs(a - x) <= 1 && Math.abs(b - y) <= 1 && this.ve(a, b, x, y); },
  tunel() {
    const v = this.pc, W = G.world, cx = this.tx(); if (v.y > v.py || v.x === v.px) return null; const s = Math.sign(v.x - v.px); let b = null, bd = 1e9;
    for (let x = v.x - s * 2; x !== v.x + s * 3; x += s) for (let y = v.py; y >= v.py - 2; y--) { if (!this.cavable(x, y) || this.no[x + ',' + y] || ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => this.libre(x + a, y + c))) continue; const e = Math.abs(x - cx) + (v.py - y) * .4 + (x === v.x && y === v.y ? 9 : 0); if (e < bd) { bd = e; b = { x, y }; } } return b;
  },
  tala(a) { this.job = { t: 'talar', x: a.x, y: a.y, T: 0 }; this.dice('¡A talar!'); },
  piensa(dt) {
    const pic = !this.nopic && !this.quieto && !this.job && !this.q && G.mode !== 'crea' && this.pc.n > 2 && G.now - this.pc.t < 8; if (pic && (this.pcT = (this.pcT || 0) - dt) <= 0) { this.pcT = .3; const m = this.mena(), t = m && this.llega(m.x, m.y, this.mano(m.x, m.y), true) ? m : (m && (this.no[m.x + ',' + m.y] = 1), this.tunel()); if (t) { this.comenta('minar', 200, undefined, true); this.job = { t: 'picar', x: t.x, y: t.y, T: 0, ay: t !== m }; return; } }
    if (!this.job && !this.q && !this.quieto && Object.keys(this.bolsa).length && G.now - this.pc.t > 7) { this.job = { t: 'dar', x: 0, y: 0, T: 0 }; this.olvida(); return; }
    this.cq -= dt; this.tArbol -= dt; this.tMena -= dt; if (this.q) { if ((this.q.t -= dt) <= 0) { this.q = null; this.aviso(null); this.cq = 40; this.dice('Bueno, te lo pregunto otro rato.'); } return; } if (this.cq > 0 || this.job || this.cola.length) return; this.cq = 2; const p = this.p, d = this.dueno(); if (d.hp <= 0 || dentro(d) || Math.hypot(d.x - p.x, d.y - p.y) > 220) return;
    const w = this.deseo(), hasta = k => { this.no[k] = G.now + 600; this.dice('Vale, no lo toco.'); }, nom = (k, n) => (n > 1 ? n + ' ' : '') + ITEMS[k].name;
    if (w && !this.llega(w.x, w.y, this.junto(w.x, w.y))) { this.no[w.k] = G.now + 60; return; }
    if (w) return this.pregunta('¿Puedo usar ' + nom(w.k, w.n) + ' del cofre?', () => { this.job = { t: 'cofre', x: w.x, y: w.y, k: w.k, n: w.n, T: 0 }; this.dice('¡Gracias! Voy a sacarlo.'); }, () => hasta(w.k));
    if (G.mode === 'crea') return; const c = this.comida(); if (c && d.hp <= 8 && !this.no.dar) return this.pregunta('Te veo mal. ¿Quieres ' + nom(c.k, 1) + '?', () => { if (this.inv.includes(c)) { this.resta(c); G.giveTo(this.dueno().id, c.k, 1); this.dice('Toma, cómetela.'); } }, () => { this.cq = 60; this.dice('Vale, me la guardo.'); });
    if (this.quieto) return; const m = this.tMena <= 0 && this.mena(); if (m && !this.llega(m.x, m.y, this.mano(m.x, m.y))) this.no[m.x + ',' + m.y] = 1; else if (m) { this.tMena = 45; return this.pregunta('¿Pico esa ' + BLOCKS[BID[m.k]].name + ' y te la doy?', () => { this.job = { t: 'picar', x: m.x, y: m.y, T: 0 }; this.dice('¡Voy!'); }, () => { this.no[m.x + ',' + m.y] = 1; this.tMena = 120; this.dice('Vale, la dejo ahí.'); }); }
    const a = this.tArbol <= 0 && this.arbol(); if (a && !this.llega(a.x, a.y, this.junto(a.x, a.y))) this.tArbol = 30; else if (a) { this.tArbol = 150; this.pregunta('¿Talo ese árbol y te doy la madera?', () => this.tala(a), () => { this.tArbol = 400; this.dice('Vale, no lo corto.'); }); }
  },

  /* ----- cuerpo ----- */
  cabe(x, y) { const W = G.world, a = Math.floor(x / TS); return [1, 14, 26].every(q => !W.solid(a, Math.floor((y - q) / TS))) && [0, 1, 2].some(q => W.solid(a, Math.floor((y + 1) / TS) + q)); },
  salta(d) { const p = this.p; G.fx('puf', p.x, p.y - 14); p.x = d.x; p.y = d.y; for (const s of [18, -18]) if (this.cabe(d.x + s, d.y)) { p.x = d.x + s; break; } p.vx = p.vy = p.fall = 0; this.olvida(); G.fx('puf', p.x, p.y - 14); },
  dano(n, kx, puro) {
    const p = this.p; if (p.hurt > 0 || p.hp <= 0 || G.mode === 'crea' || n <= 0 || this.off) return; n = Math.max(1, Math.round(n * ACTIVE.world.dano / 100)); if (!puro) { const g = Math.max(1, Math.floor(n / 4)); n = G.reduce(n, this.arm); for (const s of this.arm.slice()) this.gasta(s, g); }
    p.hp = Math.round((p.hp - n) * 10) / 10; p.hurt = .6; p.reg = 0; p.vx = (kx || 0) * 150; if (p.vy > -80) p.vy = -120; G.fx('sfx', p.x, p.y, 'hurt'); if (p.hp <= 0) { p.hp = 0; p.dead = 8; this.job = null; if (this.q) { this.q = null; this.aviso(null); } G.fx('puf', p.x, p.y - 14); this.habla('¡Me han desarmado! Ahora vuelvo.'); }
  },
  romper(x, y, dt) {
    const p = this.p, b = BLOCKS[G.world.get(x, y)], s = this.mejor(b.tool === 'hacha' ? 'hacha' : 'pico', 'speed'), j = this.job; p.face = x * TS + 8 >= p.x ? 1 : -1; p.hk = s ? s.k : null; if (p.sw < 0) { p.sw = 0; G.fx('sfx', x * TS, y * TS, b.snd); } let n = 1; if (b.trunk) while (BLOCKS[G.world.get(x, y - n)]?.trunk) n++;
    j.m = (j.m || 0) + dt * (s ? ITEMS[s.k].speed : 1) / Math.max(.2, b.hard); if (j.m < 1) return false; G.fx('romper', x * TS + 8, y * TS + 8, G.world.get(x, y)); G.breakAt(x, y, 0, BOT, true); this.gasta(s, n); return true;
  },
  trabaja(dt) {
    const j = this.job, W = G.world, p = this.p, gx = j.x * TS + 8, gy = (j.y + 1) * TS; j.T += dt; const fin = t => { this.job = null; if (t) this.dice(t); };
    if (j.t === 'cofre') {
      const c = W.get(j.x, j.y) === BID.cofre && W.cofres[j.x + ',' + j.y], i = c ? c.findIndex(s => s && s.k === j.k) : -1; if (i < 0) return fin('Ya no está. No importa.'); if (this.atas > 2.5) this.salta({ x: gx, y: gy }); if (!this.ir(gx, gy, 22, dt, { meta: this.junto(j.x, j.y) })) return; j.w = (j.w || 0) + dt; p.face = gx >= p.x ? 1 : -1; if (j.w < .7) return;
      const s = c[i], n = Math.min(j.n, s.n), d = s.d; s.n -= n; if (!s.n) c[i] = null; if (Net.role === 'host') Net.all({ t: 'cf', x: j.x, y: j.y, s: c }); G.fx('sfx', gx, gy, 'wood'); p.sw = 0; this.recibe(j.k, n, d); return fin('Listo, ya tengo ' + (n > 1 ? n + ' ' : '') + ITEMS[j.k].name + '.');
    }
    if (j.t === 'talar' || j.t === 'picar') {
      const b = BLOCKS[W.get(j.x, j.y)], tr = j.t === 'talar'; if (!b || !(tr ? b.trunk : NATURAL.has(b.key))) return fin(j.ay ? null : 'Ya no está. No importa.'); if (this.atas > 3 || j.T > (j.ay ? 6 : 40)) { if (tr && j.T < 40) this.salta({ x: gx, y: gy }); else { this.no[j.x + ',' + j.y] = 1; return fin(j.ay ? null : 'No llego hasta ahí.'); } }
      if (!this.ir(gx, gy, 26, dt, { meta: tr ? this.junto(j.x, j.y) : this.mano(j.x, j.y), cavar: !tr })) return; if (!tr) { if (this.pica(j.x, j.y, dt)) fin(); return; } if (this.romper(j.x, j.y, dt)) this.job = { t: 'recoger', x: j.x, y: j.y, T: 0, brote: true }; return;
    }
    if (j.t === 'recoger') {
      let b = null, bd = 130; for (const d of [...G.drops.values()]) { const q = Math.hypot(d.x - gx, d.y - gy), e = Math.hypot(d.x - p.x, d.y - p.y + 12); if (q > 130 || d.t < .5 || d.d) continue; if (e < 24) { G.drops.delete(d.id); this.bolsa[d.k] = (this.bolsa[d.k] || 0) + d.n; continue; } if (e < bd) { bd = e; b = d; } }
      if (j.T < 1.5 || b && j.T < 9) { if (b) { this.ir(b.x, b.y + 6, 12, dt); if (Math.abs(b.x - p.x) < 20 && b.y < p.y - 30) this.jump = true; } return; }
      if (j.brote) for (const k of ['brote', 'brote_pino']) if (this.bolsa[k] && !W.get(j.x, j.y) && G.suelo(j.x, j.y + 1)) { G.placeAt(j.x, j.y, 0, k, BOT); if (!--this.bolsa[k]) delete this.bolsa[k]; break; } this.job = { t: 'dar', x: 0, y: 0, T: 0 }; this.olvida(); return;
    }
    const d = this.dueno(), L = Object.entries(this.bolsa); if (!L.length) return fin(); if (dentro(d) || d.hp <= 0) return; if (this.atas > 3 && d.id === G.me.id && d.ground) this.salta(d); if (!this.ir(d.x, d.y, 34, dt, { cavar: true }) && j.T < 25) return;
    for (const [k, n] of L) G.addDrop(k, n, p.x, p.y - 18, (d.x > p.x ? 1 : -1) * 70, -90, .4); this.bolsa = {}; p.sw = 0; fin('Toma: ' + L.map(([k, n]) => n + ' ' + ITEMS[k].name).join(', ') + '.');
  },
  /* ----- batería: de día se gasta y de noche queda poca; con cargador se apaga a su lado hasta la mañana,
     y si no hay ninguno saca un panel solar o, sin sol, un hámster en su rueda ----- */
  cargador() { if (this.cgT > G.now) return this.cg; this.cgT = G.now + 3; const W = G.world, p = this.p; let b = null, bd = 150 * TS; for (let i = W.fg.indexOf(BID.cargador); i >= 0; i = W.fg.indexOf(BID.cargador, i + 1)) { const x = i % W.w, y = i / W.w | 0, e = Math.hypot(x * TS + 8 - p.x, (y + 1) * TS - p.y); if (e < bd) { bd = e; b = { x, y }; } } return this.cg = b; },
  sol() { const x = this.tx(); return G.esDia() && !G.weather && G.world.topAt(x) >= this.ty(); },
  energia(dt) {
    const p = this.p, d = this.dueno(), noche = !G.esDia(), v = 100 / ACTIVE.world.dia; if (this.noc === undefined) this.noc = this.off || noche;
    if (G.boss) { this.off = false; this.carg = null; return ''; } if (noche !== this.noc) { this.noc = noche; if (noche) { this.bat = Math.min(this.bat, 20); this.av = 0; } else if (this.off) { this.off = false; this.bat = 100; p.hp = 20; this.olvida(); G.fx('cura', p.x, p.y - 16); this.prox = G.now + 15; this.dice('Bip... ¡Batería al 100 %! ¡Buenos días!'); } }
    const c = noche && this.cargador();
    if (c) {
      const gx = c.x * TS + 8, gy = (c.y + 1) * TS; this.carg = null; if (this.off && Math.abs(p.x - gx) < 26 && Math.abs(p.y - gy) < 40) { this.bat = Math.min(100, this.bat + dt * v * .6); if (p.hp < 20 && (p.reg += dt) > 2) { p.reg = 0; p.hp = Math.min(20, p.hp + 1); } return 'off'; } this.off = false;
      if (this.q) { this.q = null; this.aviso(null); } if (!this.av) { this.av = 1; this.vaT = 0; this.olvida(); this.job = null; this.dice('Me queda poca batería. Me voy al cargador, ¡hasta mañana!'); } this.vaT += dt; if (this.vaT > 30 || this.atas > 3) { this.salta({ x: gx, y: gy }); this.vaT = 0; }
      if (this.ir(gx, gy, 20, dt, { meta: this.junto(c.x, c.y) })) { const lado = [1, -1].find(s => this.pasa(c.x + s, this.ty()) && this.firme(c.x + s, this.ty() + 1)), X = lado ? gx + lado * 15 : gx; if (Math.abs(p.x - X) > 3 && this.vaT < 28) this.mv = clamp((X - p.x) / 7, -1, 1); else if (p.ground) { this.off = true; p.face = gx >= p.x ? 1 : -1; p.vx = 0; this.dice('Zzz... modo reposo.'); } } return 'va';
    }
    this.off = false; this.bat = Math.max(0, this.bat - dt * v * (noche ? .45 : .25)); const k = this.sol() ? 'p' : 'h', C = this.carg;
    if (C) { if (Math.hypot(d.x - p.x, d.y - p.y) > 420 && this.bat > 8) { this.carg = null; this.olvida(); return ''; } if (C.k !== k) { C.k = k; this.dice(k === 'p' ? '¡Salió el sol! Cambio al panel solar.' : 'Se fue el sol. ¡Te toca, hámster!'); } this.bat = Math.min(100, this.bat + dt * 3.4 * (k === 'p' ? 1.2 : 1)); if (this.bat >= (k === 'p' ? 100 : 65)) { this.carg = null; this.olvida(); this.dice(k === 'p' ? '¡Cargado con energía solar! Sigamos.' : '¡Listo! Gracias, hámster. Sigamos.'); } return ''; }
    if (this.bat > 20 || !p.ground || p.inl || this.enEsc() || this.job || this.q || dentro(d) || d.hp <= 0 || [...G.mobs.values()].some(m => MOBDEF[m.k].dmg && Math.hypot(m.x - p.x, m.y - p.y) < 110) || Math.hypot(d.x - p.x, d.y - p.y) > 130 && this.bat > 6) return '';
    this.carg = { k }; this.dice(k === 'p' ? 'Me queda poca batería y no veo un cargador. ¡Saco mi panel solar!' : 'Poca batería, sin cargador y sin sol... ¡Sal, hámster, a correr en la rueda!'); if ((this.ce.hazme || 0) < G.now) { this.ce.hazme = G.now + 900; this.dice('Si me haces un cargador (4 lingotes de hierro y 3 palos, en la mesa) duermo enchufado.'); } return '';
  },
  tick(dt) {
    const p = this.p; if (!p) return; const W = G.world, d = this.dueno(); if (this.cola.length && (this.ct += dt) > .5 + Math.min(1.6, this.cola[0].length * .022)) { this.ct = 0; this.habla(this.cola.shift()); }
    if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) { if (dentro(d) || d.hp <= 0) { p.dead = 1; return; } p.dead = 0; p.hp = 20; p.hurt = 1.5; this.salta(d); this.dice('Ya estoy reparado.'); } return; }
    this.mv = 0; this.jump = this.baja = false; this.sube = 0; p.hk = null; if (this.puertas.length) this.cierra(dt); if (this.and.length) this.recoge(dt); this.observa(dt); const en = this.energia(dt); this.foeNo -= dt; const lejos = Math.hypot(d.x - p.x, d.y - p.y);
    /* enemigo más cercano, sin alejarse de quien acompaña */
    let foe = null, fd = 130; if (this.foeNo <= 0) for (const m of G.mobs.values()) { if (!MOBDEF[m.k].dmg) continue; const e = Math.hypot(m.x - p.x, m.y - p.y); if (e < fd && Math.abs(m.y - p.y) < 56 && (this.quieto ? e < 60 : Math.hypot(m.x - d.x, m.y - d.y) < 240)) { fd = e; foe = m; } }
    if (en === 'off') { /* apagado junto al cargador */ } else if (en === 'va' && !(foe && fd < 40)) { /* camino del cargador */ } else if (foe) { if (!foe.av) { foe.av = 1; this.comenta('enemigo', 50); } const s = this.arma(); p.hk = s ? s.k : null; this.ir(foe.x, foe.y, 24, dt); if (foe.y - foe.h / 2 < p.y - 34) this.jump = true; p.cd = (p.cd || 0) - dt; if (Math.abs(foe.x - p.x) < 30 + foe.w / 2 && Math.abs(foe.y - foe.h / 2 - p.y + 14) < 28 + foe.h / 2) { p.face = foe.x >= p.x ? 1 : -1; if (p.cd <= 0) { p.cd = .5; p.sw = 0; G.fx('sfx', p.x, p.y, 'swing'); G.hitMob(foe.id, s ? ITEMS[s.k].power : 2, p.face, BOT); if (!G.mobs.has(foe.id)) this.comenta('gane', 35); this.gasta(s, s && ITEMS[s.k].kind !== 'espada' ? 2 : 1); } } if (this.atas > 4) { this.olvida(); this.foeNo = 5; } }
    else if (this.carg) { if (Math.abs(d.x - p.x) > 4) p.face = d.x > p.x ? 1 : -1; /* cargando: quieto y mirando a su amigo */ } else if (this.job) this.trabaja(dt);
    else if (!this.quieto && !dentro(d) && d.hp > 0) {
      this.sep = lejos > 90 ? (this.sep || 0) + dt : 0; if (lejos > 620 || this.atas > 3 && lejos > 60 || this.sep > 20) { if (d.id !== G.me.id || d.ground || d.inl) this.salta(d); } else if (lejos > (this.va2 ? 34 : 62) || !this.ve(this.tx(), this.ty() - 1, Math.floor(d.x / TS), Math.floor((d.y - 14) / TS))) { this.va2 = !this.ir(d.x, d.y, 30, dt, { cavar: true }); } else { this.va2 = false; this.olvida(); if ((this.mira -= dt) < 0) { this.mira = rnd(2, 6); p.pas = Math.random() < .45 ? [rnd(.25, .7), Math.random() < .5 ? -1 : 1] : null; if (!p.pas) p.face = d.x >= p.x ? 1 : -1; } if (p.pas && p.pas[0] > 0) { p.pas[0] -= dt; const a = Math.floor((p.x + p.pas[1] * 14) / TS), y = Math.floor(p.y / TS); if (this.firme(a, y) && this.pasa(a, y - 1)) this.mv = p.pas[1] * .5; } }
    }
    const f = this.comida(); if (f && p.hp <= 10 && p.hurt <= 0 && !foe) { this.resta(f); p.hp = Math.min(20, p.hp + ITEMS[f.k].power); G.fx('cura', p.x, p.y - 16); } if (!p.hk && !G.esDia() && this.inv.some(s => s.k === 'antorcha')) p.hk = 'antorcha';
    /* movimiento, con las mismas medidas que un jugador */
    const Q = ACTIVE.world, liq = p.inl, gr = 760 * Q.gravedad / 100, lad = this.enEsc(); p.vx = lerp(p.vx, this.mv * (liq ? 52 : this.bat <= 20 && !G.boss ? 64 : lejos > 150 ? 100 : 90) * Q.velocidad / 100, 1 - Math.exp(-dt * (p.ground ? 14 : 8))); if (Math.abs(this.mv) > .1 && p.sw < 0) p.face = Math.sign(this.mv);
    if (lad && !(this.jump && p.ground)) { p.vy = this.sube * 72; p.fall = 0; if (this.sube < 0 && !W.at(p.x, p.y - 14)?.ladder) p.vy = -150; } else if (liq) { p.vy = lerp(p.vy, this.sube > 0 ? 70 : -80, dt * 6); p.fall = 0; if (this.sube <= 0 && !W.at(p.x, p.y - 26)?.liquid && this.mv) p.vy = -190; } else p.vy += gr * dt; if (this.jump && p.ground) { p.vy = -262 * Math.sqrt(Q.salto / 100 * Math.min(1.6, Math.max(.6, Q.gravedad / 100))); G.fx('sfx', p.x, p.y, 'jump'); }
    G.move(p, dt, { step: true, down: this.baja }); p.off = (p.off || 0) * Math.exp(-dt * 16); if (!p.ground && p.vy > 0) p.fall = (p.fall || 0) + p.vy * dt; if (p.ground) { if (p.fall > TS * 6) this.dano(Math.floor((p.fall / TS - 5) * 1.3 * Math.min(1, Q.gravedad / 100)), 0, true); p.fall = 0; }
    for (const y of [4, 14]) { const b = W.at(p.x, p.y - y); if (b) { if (b.key === 'lava') this.dano(5, 0); else if (b.spike) this.dano(b.spike, -p.face); } } for (const m of G.mobs.values()) { const q = MOBDEF[m.k]; if (q.dmg && Math.abs(m.x - p.x) < (m.w + p.w) / 2 && m.y > p.y - p.h && m.y - m.h < p.y) { this.dano(q.dmg, Math.sign(p.x - m.x) || 1); break; } } for (const q of G.projs.values()) if (q.foe && Math.abs(q.x - p.x) < 9 && q.y > p.y - 28 && q.y < p.y + 2) { this.dano(q.dmg, Math.sign(q.vx)); q.t = 99; break; } if (p.hp <= 0) return;
    p.reg += dt; if (p.reg > 6 && p.hp < 20) { p.reg = 3.5; p.hp = Math.min(20, p.hp + 1); }
    p.ar = this.arm.some(s => s) ? this.arm.map(s => s ? ITEMS[s.k].mi : '-').join('') : ''; const es = this.off ? 'o' : this.carg ? this.carg.k : this.bat <= 20 && !G.boss ? 'r' : ''; if (es) p.ar = (p.ar || '----') + es + clamp(Math.round(this.bat / 20), 0, 5); if (p.sw >= 0) { p.sw += dt * 18; if (p.sw >= 6) p.sw = -1; } let an = 'quieto', fr = p.at * 6; if (lad && !p.ground) { an = 'trepar'; fr = p.y / 8; } else if (!p.ground && !liq) { an = p.vy < 0 ? 'saltar' : 'caer'; fr = p.at * 8; } else if (Math.abs(p.vx) > 10 || liq) { an = 'andar'; p.wk = (p.wk || 0) + Math.abs(p.vx) * dt / 7.4 + (liq ? dt * 5 : 0); fr = p.wk; } p.an = an; p.af = Math.floor(Math.abs(fr)) % 8;
    if (!en && !this.carg) this.piensa(dt);
  },
};
Bot.nada();
/* botones SÍ y NO mientras el robot espera respuesta */
function hudPregunta(g) {
  if (!G.preg) return; const W = V.w, l = wrap(G.preg, 210), w = Math.max(150, Math.max(...l.map(t => textW(t))) + 24), h = 37 + l.length * 11, x = (W - w) / 2 | 0, y = G.boss ? 44 : 34; UI.panel(x, y, w, h); l.forEach((t, i) => text(g, t, W / 2, y + 8 + i * 11, '#ffffff', { a: 'c' }));
  if (UI.btn('rsi', 'SÍ', W / 2 - 66, y + h - 26, 62, 20, 'verde')) { G.preg = null; sendChat('Sí'); } if (UI.btn('rno', 'NO', W / 2 + 4, y + h - 26, 62, 20, 'rojo')) { G.preg = null; sendChat('No'); }
}
