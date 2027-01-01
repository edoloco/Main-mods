'use strict';
/* ---------- Menús como los dibujos del chat y la tienda (estilo DIBUJOS): fondo negro, letra a mano, bloques grises y tarjetas de borde blanco.
   El menú principal no cambia: mientras se dibuja, los botones son los de siempre ---------- */
if (DIBUJO) {
  const P = { negro: '#000000', blanco: '#ffffff', gris: '#c2c3c7', gris2: '#9e9e9e', amarillo: '#ffec27', verde: '#00e436', verde2: '#008751', azul: '#29adff', noche: '#1d2b53', tierra: '#ab5236', lila: '#b57be6' };
  const btn0 = UI.btn, titulo0 = scrTitulo; let portada = false; scrTitulo = g => { portada = true; titulo0(g); portada = false; };
  const fondo = (g, c = P.negro) => { g.fillStyle = c; g.fillRect(0, 0, V.w, V.h); };
  const D = s => { const l = s.trim().split('\n'), c = mk(16, 16), g = c2(c); l.forEach((f, y) => [...f].forEach((q, x) => { if (q !== '.') { g.fillStyle = { k: P.negro, w: P.blanco, r: '#ff0000', y: P.amarillo, t: P.tierra, g: P.gris2 }[q]; g.fillRect(x * 2, y * 2, 2, 2); } })); return c; };
  const IM = { son: D('...k....\n..kk..k.\nkkkk...k\nkkkk.k.k\nkkkk.k.k\nkkkk...k\n..kk..k.\n...k....'), mus: D('..kkkkkk\n..kkkkkk\n..k....k\n..k....k\n..k....k\n.kk...kk\nkkk..kkk\n.k....k.'), sal: D('.tttttt.\n.tttttt.\n.tttttt.\n.tttttt.\n.ttttyt.\n.tttttt.\n.tttttt.\n.tttttt.'), est: D('......kk\n.....kyk\n....kyk.\n...kyk..\n..kyk...\n.kwk....\n.kk.....\nk.......'), wifi: D('........\n.kkkkkk.\nk......k\n..kkkk..\n.k....k.\n...kk...\n...kk...\n........') };
  UI.IM = IM;
  rotulo = (g, s, x, y, col, o = {}) => { letrero(g, s, x, y - 1, col === '#ffc845' ? P.gris : col === '#b26ce2' ? P.lila : col, { a: o.a, h: o.s > 1 ? 18 : 9, w: o.a === 'c' ? V.w - 30 : Math.min(250, V.w - 60) }); };
  Object.assign(UI, {
    title(t, y = 10) { letrero(V.g, t, V.w / 2, y - 4, P.gris, { a: 'c', h: 20, w: V.w - 220 }); },
    btn(id, label, x, y, w, h, st = 'gris', o = {}) { if (portada || !label) return btn0.call(this, id, label, x, y, w, h, st, o); const r = btn0.call(this, id, '', x, y, w, h, st, Object.assign({}, o, { icon: null })), g = V.g, s = o.is || 16, i = o.icon ? s + 6 : 0; if (o.icon) g.drawImage(o.icon, (x | 0) + 4, (y | 0) + (h - s >> 1), s, s); const al = h >= 24 ? 11 : 9; letrero(g, label, (x | 0) + i + ((w | 0) - i) / 2, (y | 0) + (h - al >> 1), o.off ? P.gris2 : STY[st][3], { a: 'c', h: al, w: w - i - 3 }); return r; },
    /* casilla negra dentro de una barra gris */
    field(id, x, y, w, v, o = {}) { const g = V.g; this.zone(id, x, y, w, 18); g.fillStyle = P.gris; g.fillRect(x - 3, y - 3, w + 6, 24); g.fillStyle = P.negro; g.fillRect(x, y, w, 18); if (v) { let s = v; while (textW(s) > w - 10) s = s.slice(0, -1); text(g, s, x + 5, y + 6); } else letrero(g, '| ' + (o.ph || ''), x + 5, y + 5, P.gris2, { w: w - 10 }); if (this.hit(id)) this.begin(v || '', o.max || 20, o.title || '', o.ok); },
    panel(x, y, w, h) { x |= 0; y |= 0; const g = V.g; g.fillStyle = P.blanco; g.fillRect(x, y, w, h); g.fillStyle = P.negro; g.fillRect(x + 1, y + 1, w - 2, h - 2); },
    /* nombre a mano en una o dos líneas */
    nombre(s, x, y, w, col) { s = s.toUpperCase(); const ok = MANO.sabe(s), an = t => ok ? MANO.ancho(t, 9) : textW(t), l = []; for (const p of s.split(' ')) { const u = l[l.length - 1]; if (u !== undefined && an(u + ' ' + p) <= w) l[l.length - 1] = u + ' ' + p; else l.push(p); } if (l.length > 2) l.splice(1, 9, l.slice(1).join(' ')); l.forEach((t, j) => letrero(V.g, t, x, y + j * 14, col, { w })); },
    /* botoncito verde con dibujo blanco */
    verde(id, ic, x, y) { const g = V.g, p = this.held(id); this.zone(id, x - 3, y - 3, 28, 26); g.fillStyle = p ? P.verde2 : P.verde; g.fillRect(x, y, 22, 20); g.drawImage(ic, x + 3, y + 2); if (this.hit(id)) { Snd.play('ui'); return true; } return false; },
    /* bloques grises con dibujo enmarcado y letra negra. grupos: [[id, letrero, dibujo, {on, off, bg}], …]; devuelve el id tocado */
    lista(x, y, w, grupos, al = 25) { const g = V.g; let r = null; for (const l of grupos) { g.fillStyle = P.gris; g.fillRect(x, y, w, l.length * al + 4); y += 2; for (const [id, t, ic, o = {}] of l) { const p = this.held(id); this.zone(id, x, y, w, al); if (!o.off && (o.on || p)) { g.fillStyle = o.on ? P.verde : P.blanco; g.fillRect(x + 1, y, w - 2, al); } const Y = y + (al - 20 >> 1); this.marco(ic, x + 4, Y, o.bg); letrero(g, t, x + 29, y + (al - 9 >> 1), o.off ? '#747474' : P.negro, { w: w - 34 }); if (this.hit(id) && !o.off) { Snd.play('ui'); r = id; } y += al; } y += 6; } return r; },
    marco(ic, x, y, bg = P.blanco) { const g = V.g; g.fillStyle = P.negro; g.fillRect(x, y, 20, 20); g.fillStyle = bg; g.fillRect(x + 1, y + 1, 18, 18); if (ic) g.drawImage(ic, x + 2, y + 2, 16, 16); },
  });
  const mundos = () => store.get('worlds') || [];
  /* ----- pausa: bloques grises a la izquierda, como el chat ----- */
  scrPausa = g => {
    const W = V.w, L = V.l + 10; fondo(g); UI.zone('pbg', 0, 0, W, V.h); if (UI.close('px0', L, 8)) { UI.over = null; return; } const w = 196, x = L, mx = x + w + 14, mw = W - mx - V.r - 10, cx = mx + mw / 2, H0 = Net.role === 'host';
    const r = UI.lista(x, 34, w, [[['p1', 'SEGUIR JUGANDO', ITEMS.pico_cristal.cv, { bg: P.azul }], ['p2', H0 ? 'IP: ' + (Net.ip || 'SIN WIFI') : Net.role ? 'CONECTADO' : 'ABRIR A OTROS', IM.wifi, { off: !!Net.role }]], [['p3', 'SONIDO: ' + (Snd.on ? 'SÍ' : 'NO'), IM.son], ['p4', 'MÚSICA: ' + (Snd.mus ? 'SÍ' : 'NO'), IM.mus]], [['p5', 'GUARDAR AHORA', ITEMS.cofre.cv, { bg: P.azul, off: !G.host }], ['p6', G.host ? 'GUARDAR Y SALIR' : 'SALIR', IM.sal]]], 26);
    letrero(g, 'PAUSA', cx, 12, P.gris, { a: 'c', h: 26, w: mw }); letrero(g, (mundos().find(e => e.id === G.slot) || { name: 'PARTIDA DE OTRO' }).name, cx, 64, P.lila, { a: 'c', h: 11, w: mw }); letrero(g, MODOS[G.mode] + ' · DÍA ' + G.day, cx, 84, P.blanco, { a: 'c', w: mw }); if (H0) wrap('En el otro móvil, conectado al mismo wifi: MULTIJUGADOR. Si no sale la partida, escribe allí esta IP.', Math.min(mw, 220)).forEach((t, i) => text(g, t, cx, 112 + i * 11, P.gris2, { a: 'c' }));
    if (r === 'p1') UI.over = null; if (r === 'p2' && !H0) { Net.startHost(); G.say('Partida abierta. En el otro móvil: Multijugador. IP ' + Net.ip, null, '#a9f0c0'); } if (r === 'p3') { Snd.on = !Snd.on; store.set('snd', Snd.on); } if (r === 'p4') { Snd.mus = !Snd.mus; store.set('mus', Snd.mus); } if (r === 'p5') { G.saveGame(); G.tip('Guardado'); UI.over = null; } if (r === 'p6') { G.saveGame(); Net.stop(); G.world = null; UI.go('titulo'); }
  };
}
