'use strict';
/* ---------- Un jugador, Cargando, Multijugador, Vestidor y Ajustes, calcados de sus dibujos ----------
   Se pintan en la misma cuadrícula en que él dibujó (320x180): cada celda del dibujo es un píxel del lienzo. Lo que sobra a los lados se rellena con el fondo. */
const CALCADAS = new Set(['mundos', 'multi', 'opciones', 'vestidor']), calcada = () => !!UI.loading || CALCADAS.has(UI.scr);
let scrVestidor = () => UI.go('titulo'), scrCarga = null;
if (DIBUJO) {
  const P = { k: '#000000', w: '#ffffff', g: '#c2c3c7', e: '#9e9e9e', E: '#a8a8a8', r: '#ff0000', y: '#ffec27', v: '#00e436', V: '#008751', m: '#ab5236', t: '#6b3f26', T: '#8f563b', b: '#5a6ee1' }, CV = {};
  const pz = (n, c) => CV[n + (c || '')] || (CV[n + (c || '')] = (c ? trazo(n).map(() => hexInt(c)) : trazo(n)).canvas()), R4 = (c, x, y, w, h) => { V.g.fillStyle = c; V.g.fillRect(x, y, w, h); }, pon = (n, x, y, c) => V.g.drawImage(pz(n, c), PZ[n][0] + x, PZ[n][1] + y);
  const caja = (x, y, w, h, b, f) => { R4(b, x, y, w, h); R4(f, x + 1, y + 1, w - 2, h - 2); }, toca = id => UI.hit(id) ? (Snd.play('ui'), true) : false, zona = (id, x, y, w, h) => { UI.zone(id, x, y, w, h); return !!UI.held(id); };
  const equis = (id, x, y) => { if (zona(id, x - 6, y - 6, 28, 28)) R4(P.w, x, y, 14, 15); V.g.drawImage(pz('c_x'), x, y); return toca(id); }, mundos = () => store.get('worlds') || [];

  /* ----- Un jugador ----- */
  const UJ = { tab: 0, abre: true, modo: 'crea' }, PIEZA = { crea: 'u_crea', surv: 'u_surv', extr: 'u_extr', espe: 'u_espe' };
  scrMundos = g => {
    const W = V.w, H = V.h, x = W - 320 >> 1, y = H - 180 >> 1, tab = UJ.tab; R4(P.m, 0, 0, W, H); if (equis('mx', Math.max(V.l + 5, x + 7), y + 7)) return UI.go(UI.grupo ? 'multi' : 'titulo');
    if (UI.grupo) pon('mu_tit', x + 80, y + 3); else pon('u_tit', x, y); R4(P.g, x + 29, y + 36, 267, 126); R4(P.e, x + 33, y + 40, 259, 118); R4(P.g, x + 35, y + 40, 210, 25);
    zona('uj0', x + 35, y + 38, 111, 27); zona('uj1', x + 147, y + 38, 98, 27); if (toca('uj0')) UJ.tab = 0; if (toca('uj1')) UJ.tab = 1;
    R4(tab ? P.E : P.v, x + 39, y + 41, 105, 20); R4(tab ? P.v : P.E, x + 148, y + 40, 93, 21); pon('u_crear', x, y, tab ? P.k : undefined); pon('u_tus', x, y, tab ? P.w : undefined); { const X = x + (tab ? 146 : 37), w = tab ? 97 : 108; R4(P.y, X, y + 38, w, 1); R4(P.y, X, y + 62, w, 1); R4(P.y, X, y + 38, 1, 25); R4(P.y, X + w - 1, y + 38, 1, 25); }
    if (!tab) {
      if (zona('umod', x + 40, y + 81, 118, 22)) caja(x + 40, y + 81, 118, 22, P.y, P.g); else caja(x + 40, y + 81, 118, 22, P.g, P.E); pon('u_modo', x, y); const m = PZ[PIEZA[UJ.modo]], ancho = UJ.modo === 'surv'; V.g.drawImage(pz(PIEZA[UJ.modo]), x + (ancho ? 83 : 86), y + (UJ.modo === 'crea' ? m[1] : 88)); if (!ancho) pon('u_v', x, y); if (toca('umod')) UJ.abre = !UJ.abre;
      /* la lista enseña los otros tres modos */
      if (UJ.abre) { R4(P.g, x + 77, y + 103, 81, 59); const l = ['surv', 'extr', 'espe'].map(k => k === UJ.modo ? 'crea' : k); l.forEach((k, i) => { const Y = y + 105 + i * 13, id = 'um' + k; if (zona(id, x + 77, Y - 2, 81, 14)) R4(P.w, x + 77, Y - 2, 81, 14); const q = PZ[PIEZA[k]]; V.g.drawImage(pz(PIEZA[k]), x + (k === 'crea' ? 83 : q[0]), y + (k === 'crea' ? 105 + i * 13 : q[1])); if (toca(id)) { UJ.modo = k; UJ.abre = false; } }); }
      if (zona('wn', x + 169, y + 85, 112, 30)) caja(x + 169, y + 85, 112, 30, P.y, P.V); else caja(x + 169, y + 85, 112, 30, P.g, P.v); pon('u_gran', x, y); if (toca('wn')) { const M = mundos(); let n = M.length + 1; while (M.some(e => e.name === 'Mundo ' + n)) n++; NW.name = 'Mundo ' + n; NW.mode = UJ.modo; NW.seed = ''; crearMundo(); }
      return;
    }
    const M = mundos(), X = x + 40, h = 86, y0 = UI.scroll('wl', X, y + 69, 250, h, M.length * 24); M.forEach((e, i) => { const Y = y0 + i * 24, id = 'wp' + e.id; if (Y > y + 156 || Y < y + 44) return; const p = zona(id, X, Y, 222, 22); caja(X, Y, 243, 22, p ? P.y : P.g, P.E); letrero(g, e.name, X + 6, Y + 6, P.k, { w: 92 }); letrero(g, MODOS[e.mode] || MODOS.surv, X + 103, Y + 6, e.mode === 'extr' ? P.r : P.k, { w: 74 }); letrero(g, 'DÍA ' + (e.day || 1), X + 184, Y + 6, P.k, { w: 38 }); if (toca(id)) startWorld(e.id, UI.grupo); const d = 'wd' + e.id; if (zona(d, X + 223, Y, 20, 22)) R4(P.w, X + 226, Y + 4, 14, 14); g.fillStyle = P.r; for (let j = 0; j < 8; j++) { g.fillRect(X + 228 + j, Y + 7 + j, 2, 1); g.fillRect(X + 235 - j, Y + 7 + j, 2, 1); } if (toca(d)) UI.ask('¿Borrar "' + e.name + '" para siempre?', 'BORRAR', () => { store.del('w_' + e.id); store.set('worlds', mundos().filter(q => q.id !== e.id)); }); }); UI.endScroll();
    const s = UI.scrolls.wl; if (s.max) { R4(P.g, X + 246, y + 69, 4, h); R4(P.y, X + 246, y + 69 + Math.round(s.v / (M.length * 24) * h), 4, Math.max(10, Math.round(h * h / (M.length * 24)))); }
  };
  scrNuevo = scrMundos;

  /* ----- Cargando: el cuadrito verde da vueltas dentro del blanco mientras sube el número ----- */
  const carga = pc => { const W = V.w, H = V.h, x = W - 320 >> 1, y = H - 180 >> 1, n = String(Math.min(99, Math.max(1, Math.floor(pc)))).padStart(2, '0'); R4(P.t, 0, 0, W, H); pon('c_tit', x, y); [...n].forEach((d, i) => { const X = x + (i ? 187 : 178); if (d === '0') V.g.drawImage(pz('c_0'), X - (i ? 1 : 0), y + 57); else if (d === '1') V.g.drawImage(pz('c_1'), X - 1, y + 55); else letrero(V.g, d, X, y + 57, P.w, { h: 11 }); }); pon('c_p', x, y);
    R4(P.k, x + 152, y + 71, 80, 81); R4(P.v, x + 173, y + 93, 38, 37); R4(P.w, x + 174, y + 94, 36, 35); const t = pc / 100 * 4 * 2 % 4, q = t % 1, l = Math.floor(t), a = [q, 1, 1 - q, 0][l], b = [0, q, 1, 1 - q][l], X = x + 176 + Math.round(a * 12), Y = y + 96 + Math.round(b * 15); R4(P.b, X, Y, 20, 16); R4(P.v, X + 1, Y + 1, 18, 14); return equis('cgx', x + 234, y + 13); };
  scrCarga = (g, dt) => { UI.frame(); UI.cp = (UI.cp || 0) + Math.min(dt, .1) * 130; if (carga(UI.cp)) { UI.loading = null; UI.cp = 0; } else if (UI.cp >= 100) { const f = UI.loading; UI.loading = null; UI.cp = 0; UI.clicks.clear(); f(); } UI.clicks.clear(); };

  /* ----- Multijugador ----- */
  scrMulti = g => {
    const W = V.w, H = V.h, x = V.l, y = H - 180 >> 1, yb = H - 180, now = performance.now(); if (Net.role === 'client') { if (!UI.ct) UI.ct = now; if (carga(96 * (1 - Math.exp((UI.ct - now) / 2500)))) Net.stop(); return; } UI.ct = 0; buscaPartidas(now);
    R4(P.t, 0, 0, W, H); R4(P.T, 0, 0, W - 76, 26); R4(P.T, 0, yb + 139, W, 41); pon('mu_tit', x, 0); const f = Math.floor(now / 450) % 4; [[86, 62, 10, 16], [99, 53, 9, 25], [113, 45, 9, 34]].forEach((b, i) => R4(f === 3 || i <= f ? P.w : P.T, b[0] + x, b[1] + y, b[2], b[3])); for (const n of ['mu_bus', 'mu_gru', 'mu_int']) pon(n, x, y);
    const B = (id, bx, by, w, h, c, n) => { const p = zona(id, bx + x - 2, by + yb - 2, w + 4, h + 4); caja(bx + x, by + yb, w, h, P.k, p ? P.g : c); if (n) pon(n, x, yb); return toca(id); };
    if (B('ugr', 14, 147, 93, 15, P.e, 'mu_crear')) { UI.go('mundos'); UI.grupo = true; return; } if (B('ux', 15, 166, 91, 12, P.r, 'mu_sal')) return UI.back(); if (B('ufb', 115, 166, 89, 13, P.e, 'mu_for')) { Net.state = ''; Net.scan(true); UI.forz = now; }
    /* los grupos encontrados salen a la derecha, en el hueco del dibujo */
    const F = [...Net.found.values()].filter(q => now - q.at < 6000), X = x + 152, w = W - X - V.r - 8; F.slice(0, 4).forEach((q, i) => { const Y = y + 34 + i * 25, id = 'fj' + q.ip, p = zona(id, X, Y, w, 21); caja(X, Y, w, 21, P.k, p ? P.g : P.e); letrero(g, q.name, X + 6, Y + 6, P.k, { w: w - 12 }); if (toca(id)) { UI.ct = 0; Net.connect(q.ip); } });
    if (Net.state) wrap(Net.state, W - x - 20).slice(0, 2).forEach((t, i) => text(g, t, x + 10, y + 121 + i * 9, P.y));
    /* sólo si forzar la búsqueda no encuentra nada: escribir la dirección a mano */
    if (!F.length && UI.forz && now - UI.forz > 5000) { if (B('uip', 212, 166, 92, 13, P.e)) UI.begin(MU.ip, 40, 'IP DEL ANFITRIÓN', v => { MU.ip = v; store.set('ip', v); if (v) Net.connect(v); }); letrero(g, 'ESCRIBIR IP', x + 258, yb + 168, P.k, { a: 'c', w: 84 }); }
  };

  /* ----- Vestidor ----- */
  const hacer = (camisa, pelo, piel, pant) => camisa + pelo * 8 + piel * 64 + pant * 512, CAMISAS = [P.r, P.b, P.V, '#8c4bc9', '#ffa300', '#29adff', '#ff77a8', P.g];
  const guarda = () => store.set('perfil', PROF), elige = i => { PROF.sel = i; PROF.name = PROF.per[i].n; PROF.shirt = PROF.per[i].c; guarda(); };
  if (!Array.isArray(PROF.per)) { PROF.per = [{ n: 'Víctor', c: 0 }, { n: 'Esteban', c: hacer(5, 1, 2, 0) }]; PROF.sel = 0; if (PROF.name !== 'Jugador' || PROF.shirt) { PROF.per.push({ n: PROF.name, c: PROF.shirt, mio: 1 }); PROF.sel = 2; } guarda(); } else if (PROF.per[PROF.sel] && PROF.shirt !== PROF.per[PROF.sel].c) { if (PROF.per[PROF.sel].mio) PROF.per[PROF.sel].c = PROF.shirt; else PROF.shirt = PROF.per[PROF.sel].c; guarda(); }
  const muneco = n => { const k = 'mu' + n; if (CV[k]) return CV[k]; const [a, b, c, d] = aspecto(n), M = new Map([['#6b3f26', PELOS[b]], ['#ffcca8', PIELES[c]], ['#ff0000', CAMISAS[a]], ['#5a6ee1', PANTS[d]]].map(q => q.map(hexInt))); return CV[k] = trazo('v_victor').map(v => M.has(v) ? M.get(v) : v).canvas(); };
  let ed = -1; scrVestidor = g => {
    const W = V.w, H = V.h, x = W - 320 >> 1, y = H - 180 >> 1, L = PROF.per; R4(P.e, 0, 0, W, H); R4(P.k, 0, y + 49, W, 97); pon('v_tit', x, y); if (equis('vx', Math.max(V.l + 5, x + 7), y + 7)) { if (ed >= 0) { ed = -1; return; } return UI.go('titulo'); }
    const boton = (id, t, bx, by, w, c = P.g) => { const p = zona(id, bx, by - 2, w, 14); R4(p ? P.y : c, bx, by, w, 10); if (t) letrero(g, t, bx + w / 2, by + 1, P.w, { a: 'c', h: 8, w: w - 4 }); return toca(id); };
    if (ed >= 0 && L[ed]) { const e = L[ed], A = aspecto(e.c), c = muneco(e.c); caja(x + 78, y + 53, 60, 74, P.y, P.e); g.drawImage(c, x + 108 - Math.round(c.width * 2), y + 60, c.width * 4, c.height * 4); zona('vn', x + 66, y + 128, 84, 16); letrero(g, e.n, x + 108, y + 131, P.w, { a: 'c', w: 84 }); if (toca('vn')) UI.begin(e.n, 14, 'NOMBRE', v => { e.n = v || e.n; elige(ed < 0 ? PROF.sel : ed); });
      [['PELO', 1, PELOS], ['PIEL', 2, PIELES], ['CAMISA', 0, CAMISAS], ['PANTALÓN', 3, PANTS]].forEach(([t, i, l], j) => { const Y = y + 54 + j * 18, id = 'vc' + i, p = zona(id, x + 156, Y, 96, 17); R4(p ? P.y : P.g, x + 156, Y, 96, 14); letrero(g, t, x + 162, Y + 3, P.w, { h: 8, w: 64 }); caja(x + 234, Y + 2, 14, 10, P.k, l[A[i]]); if (toca(id)) { A[i] = (A[i] + 1) % 8; e.c = hacer(...A); elige(ed); } });
      if (boton('vok', 'LISTO', x + 156, y + 129, 46, P.v)) ed = -1; if (boton('vbo', 'BORRAR', x + 206, y + 129, 46, P.r)) { L.splice(ed, 1); ed = -1; elige(0); } return; }
    const n = L.length, paso = n > 2 ? 48 : 34, x0 = x + (n > 2 ? 160 - (n * 48 - 22) / 2 : 127) | 0; L.forEach((e, i) => { const X = x0 + i * paso, on = PROF.sel === i, id = 'vp' + i, h = i === 1 ? 23 : 22; zona(id, X - 4, y + 86, 34, 38); caja(X, y + 90, 26, h, on ? P.y : P.g, P.e); if (i === 1) g.drawImage(pz('v_este'), X + 2, y + 92); else g.drawImage(muneco(e.c), X + 8, y + 96); if (on) { R4(P.y, X + 21, y + 91, 4, 4); R4(P.w, X + 23, y + 91, 2, 1); R4(P.w, X + 23, y + 92, 1, 1); R4(P.w, X + 22, y + 93, 2, 1); }
      if (i === 0) g.drawImage(pz('v_vic'), X - (n > 2 ? 4 : 0), y + 112); else letrero(g, e.n, n > 2 ? X + 13 : X + 7, y + 115, P.w, { a: n > 2 ? 'c' : undefined, h: 8, w: n > 2 ? 42 : 60 }); if (toca(id)) { if (on && e.mio) ed = i; else elige(i); } });
    if (n < 6) { const p = zona('vcr', x + 118, y + 126, 78, 18); R4(p ? P.y : P.g, x + 122, y + 130, 70, 10); pon('v_crear', x, y); if (toca('vcr')) { const r = () => Math.random() * 8 | 0; L.push({ n: 'Jugador ' + (n + 1), c: hacer(r(), r(), r() % 4, r()), mio: 1 }); elige(n); ed = n; } }
  };
  /* al vestidor se entra tocando al personaje de la portada: así el menú principal no cambia */
  const tit = scrTitulo; scrTitulo = g => { if (Title.heroe) { const [a, b] = Title.heroe; zona('tves', a - 16, b - 44, 32, 46); if (toca('tves')) { ed = -1; return UI.go('vestidor'); } } tit(g); };

  /* ----- Ajustes: sonido, mods y packs ----- */
  const AJ = { s: 1, p: 0 }, conMarco = (ic, f = P.m) => { const k = ic.width + f + (ic._n || (ic._n = ++idn)); if (CV[k]) return CV[k]; const c = mk(29, 26), g = c2(c); g.imageSmoothingEnabled = false; g.fillStyle = P.k; g.fillRect(0, 0, 29, 26); g.fillStyle = f; g.fillRect(1, 1, 27, 24); g.drawImage(ic, 14 - (ic.width >> 1), 13 - (ic.height >> 1)); return CV[k] = c; }; let idn = 0;
  const mini = m => { if (m.boss) return pz('a_tor'); if (m.icon === 'horror') return pz('a_hor'); const t = [...m.mobs.map(q => q.frames[0]), ...m.blocks.map(q => q.tex), ...m.items.map(q => q.tex)][0]; return conMarco(t ? texC(t) : ITEMS[m.icon === 'luna' ? 'cristal' : 'mesa'].cv); };
  const fichas = s => {
    if (s === 0) { const l = [['SONIDO', conMarco(UI.IM.son), Snd.on, () => { Snd.on = !Snd.on; store.set('snd', Snd.on); }], ['MÚSICA', conMarco(UI.IM.mus), Snd.mus, () => { Snd.mus = !Snd.mus; store.set('mus', Snd.mus); }]]; if (NB && NB.pickBossMusic) l.push(['MÚSICA JEFE', pz('a_tor'), !!Snd.propia, () => Snd.propia ? menuCancion() : NB.pickBossMusic()]); return l; }
    if (s === 2) return [['DIBUJOS', conMarco(muneco(0), P.e), true, () => { }], ['DETALLADO', conMarco(ITEMS.hierba.cv, '#29adff'), false, () => { store.set('estilo', 'detallado'); location.reload(); }]];
    return allMods().filter(m => !m.builtin || m.boss || m.icon === 'horror' || modOn(m.id)).sort((a, b) => (b.boss ? 2 : b.icon === 'horror' ? 1 : 0) - (a.boss ? 2 : a.icon === 'horror' ? 1 : 0)).map(m => [m.boss ? 'TORMENTA UMBRÍA' : m.name, mini(m), modOn(m.id), () => toggleMod(m), m.icon === 'horror']);
  };
  scrOpciones = g => {
    const W = V.w, H = V.h, x = V.l, cab = pz('a_cab'), izq = pz('a_izq'); R4(P.e, 0, 0, W, H); if (x) { g.drawImage(cab, 0, 0, 1, 49, 0, 0, x, 49); g.drawImage(izq, 0, 0, 1, 131, 0, 49, x, 131); } g.drawImage(cab, x, 0); if (W > 320 + x) g.drawImage(cab, 319, 0, 1, 49, 320 + x, 0, W - 320 - x, 49); R4(P.k, x + 92, 49, W, 20); R4(P.g, x + 92, 69, W, 1); g.drawImage(izq, x, 49); if (H > 180) g.drawImage(izq, 0, 130, 92, 1, x, 180, 92, H - 180);
    zona('ox', x, 0, 32, 32); if (toca('ox')) return UI.go('titulo'); [[49, 41], [94, 40], [138, 42]].forEach(([Y, h], i) => { zona('as' + i, 0, Y, x + 57, h); if (toca('as' + i)) { AJ.s = i; AJ.p = 0; } }); const [Y, h] = [[51, 38], [97, 34], [141, 36]][AJ.s]; R4(P.y, x + 3, Y, 51, 1); R4(P.y, x + 3, Y + h - 1, 51, 1); R4(P.y, x + 3, Y, 1, h); R4(P.y, x + 53, Y, 1, h); pon('a_fle', x, [-46, 0, 43][AJ.s]);
    const l = fichas(AJ.s), nc = Math.max(1, Math.floor((W - x - V.r - 98) / 80)), pp = nc * 2, pgs = Math.max(1, Math.ceil(l.length / pp)); AJ.p = Math.min(AJ.p, pgs - 1); pon('a_men', x, 0); pon('a_may', x, 0); if (AJ.p) letrero(g, String(AJ.p + 1), x + 172, 57, P.e, { a: 'c', h: 11 }); else pon('a_uno', x, 0); zona('ap-', x + 142, 48, 26, 24); zona('ap+', x + 176, 48, 26, 24); if (toca('ap-')) AJ.p = Math.max(0, AJ.p - 1); if (toca('ap+')) AJ.p = Math.min(pgs - 1, AJ.p + 1);
    const bh = pgs > 1 ? (H - 76) / pgs : 34; R4(P.y, x + 84, 72 + Math.round(AJ.p * bh), 4, Math.round(bh));
    l.slice(AJ.p * pp, AJ.p * pp + pp).forEach(([n, pic, on, fn, tr], i) => { const f = i & 1, X = x + 98 - f + (i >> 1) * 80, Y = f ? 129 : 88, ch = f ? 41 : 35, id = 'af' + (AJ.p * pp + i), p = zona(id, X - 2, Y - 2, 78, ch + 4); caja(X, Y, 74, ch, p ? P.y : P.g, P.e); g.drawImage(pic, X + (pic.height > 28 ? 2 : 3), Y + (f ? pic.height > 28 ? 6 : 7 : pic.height > 28 ? 3 : 5) ); if (tr) g.drawImage(pz('a_nhor'), X + 36, Y + 6); else { const u = n.toUpperCase().split(' '), r = [u[0], u.slice(1).join(' ')]; r.forEach((t, j) => t && letrero(g, t, X + 35, Y + 4 + j * 10, P.w, { h: 7, w: 38, q: .5 })); }
      const a = on ? 'a_si' : 'a_no', tx = X + (on ? 34 : 39), ty = Y + (f ? 25 : 24); g.drawImage(pz(a), tx, ty); g.drawImage(pz(on ? 'a_on' : 'a_off'), tx + (on ? 18 : 20), ty + 1); if (toca(id)) fn(); });
  };
}
