'use strict';
/* ---------- rebotyck-lova: por dónde ir ----------
   Busca un camino casilla a casilla (A*) con lo que puede hacer un jugador: andar, saltar, bajar, trepar,
   nadar, abrir puertas y, bajo tierra, abrirse paso con el pico. Una casilla (x, y) es la de los pies. */
const NATURAL = new Set(['hierba', 'tierra', 'piedra', 'arena', 'nieve', 'arenisca', 'hielo', 'carbon_mena', 'hierro_mena', 'oro_mena', 'cristal_mena', 'amatista_mena']);
Object.assign(Bot, {
  tx() { return Math.floor(this.p.x / TS); }, ty() { return Math.floor((this.p.y - 1) / TS); },
  bl(x, y) { return BLOCKS[G.world.get(x, y)]; },
  libre(x, y) { const b = this.bl(x, y); return !b || (!b.solid || !!b.door) && b.key !== 'lava' && !b.spike; },
  pasa(x, y) { return this.libre(x, y) && this.libre(x, y - 1); },
  firme(x, y) { const b = this.bl(x, y); return !!b && (b.solid && !b.door || !!b.plat); },
  apoyo(x, y) { const b = this.bl(x, y); return this.firme(x, y + 1) || !!b && (b.ladder || b.key === 'agua'); },
  /* sólo pica terreno natural: tiene pared de fondo y nada encima que se pueda romper o caer; nunca lo que construye alguien */
  cavable(x, y) {
    const W = G.world, b = this.bl(x, y), u = this.bl(x, y - 1), t = this.mejor('pico', 'lv'); if (b && b.key === 'cactus') return true; if (!b || !NATURAL.has(b.key) || !W.gbg(x, y) && !W.gbg(x, y + 1) || (b.pick || 0) > (t ? ITEMS[t.k].lv : 0)) return false;
    if (u && (u.trunk || !u.solid && !u.plant && !u.liquid && !u.leaf || u.brote)) return false; return ![[1, 0], [-1, 0], [0, -1], [0, 1]].some(([a, c]) => this.bl(x + a, y + c)?.liquid);
  },
  /* ¿se ve la casilla (a, b) desde la (x, y)? */
  ve(x, y, a, b) { const n = Math.max(Math.abs(a - x), Math.abs(b - y)) * 2; for (let i = 1; i < n; i++) { const u = Math.round(x + (a - x) * i / n), v = Math.round(y + (b - y) * i / n); if ((u !== a || v !== b) && !this.libre(u, v)) return false; } return true; },
  /* ¿llega con la mano o el pico a la casilla (a, b) estando en (x, y)? */
  alcanza(x, y, a, b) { return Math.abs(a - x) <= 2 && b >= y - 3 && b <= y + 1 && !(a === x && b === y + 1) && this.ve(x, y - 1, a, b); },
  vecinos(x, y, cavar, f) {
    const L = (a, b) => this.bl(a, b), C = [], agua = L(x, y)?.key === 'agua';
    for (const s of [1, -1]) {
      const n = x + s;
      if (this.pasa(n, y)) {
        if (this.apoyo(n, y)) f(n, y, 1); else {
          for (let k = 1; k <= 16 && this.libre(n, y + k); k++) if (this.apoyo(n, y + k)) { if (k <= 5 || L(n, y + k)?.key === 'agua') f(n, y + k, 1 + k * .4); else if (cavar && k <= 9) f(n, y + k, 8 + k * 2); break; }
          if (cavar && this.firme(x, y + 1)) for (let d = 2; d <= 9 && this.pasa(x + s * d, y); d++) if (this.firme(x + s * d, y + 1)) { f(x + s * d, y, 4 + d * 2.2, { pue: s }); break; }
          if (!agua && this.firme(x, y + 1) && this.libre(x, y - 2)) for (let d = 1; d <= 3; d++) { const a = x + s * d; if (!this.pasa(a, y) || !this.libre(a, y - 2)) { if (d > 1 && this.pasa(a, y - 1) && this.firme(a, y)) f(a, y - 1, 3 + d, { g: s }); break; } if (d > 1 && this.apoyo(a, y)) { f(a, y, 2 + d, { g: s }); break; } }
        }
      }
      if (L(n, y)?.spike && this.firme(x, y + 1) && this.libre(x, y - 2) && this.pasa(n, y - 1) && this.libre(n, y - 2) && this.pasa(n + s, y) && this.apoyo(n + s, y)) f(n + s, y, 4, { g: s });
      for (let h = 1; h <= (agua || !this.firme(x, y + 1) ? 1 : 2); h++) if (this.libre(x, y - 1 - h) && this.pasa(n, y - h) && this.firme(n, y - h + 1)) f(n, y - h, 1 + h * .7, { h });
      if (cavar && !agua && this.firme(x, y + 1) && this.libre(x, y - 2)) for (let h = 2; h <= 9 && this.libre(x, y - 1 - h); h++) if (this.pasa(n, y - h) && this.firme(n, y - h + 1)) { f(n, y - h, 4 + h * 2.5, { tor: 1 }); break; }
      if (cavar) for (const [d, l] of [[0, [[n, y - 1], [n, y]]], [-1, [[x, y - 2], [n, y - 2], [n, y - 1]]], [1, [[n, y - 1], [n, y], [n, y + 1]]]]) {
        if (!this.firme(n, y + d + 1)) continue; const q = l.filter(([a, b]) => !this.libre(a, b)); if (!q.length || !q.every(([a, b]) => this.cavable(a, b))) continue; f(n, y + d, 3 + q.reduce((v, [a, b]) => v + 1.5 + L(a, b).hard, 0), { cv: q, h: d < 0 ? 1 : 0 });
      }
    }
    const b = L(x, y), u = L(x, y - 1), d = L(x, y + 1);
    if (this.libre(x, y - 2)) { if ((b?.ladder || agua) && (this.apoyo(x, y - 1) || u?.ladder)) f(x, y - 1, 1.3); if (!agua) for (let h = 1; h <= 2; h++) if (this.pasa(x, y - h) && L(x, y - h + 1)?.plat) f(x, y - h, 1 + h * .7, { h: 2 }); if (this.firme(x, y + 1)) for (let h = 1; h <= 2; h++) if (L(x, y - h)?.ladder && this.pasa(x, y - h)) { f(x, y - h, 1 + h, { h: 2 }); break; } }
    if (d && (d.ladder || d.key === 'agua')) f(x, y + 1, 1.2); else if (d?.plat || !d && (b?.ladder || agua)) for (let k = 1; k <= 6 && this.libre(x, y + k); k++) if (this.apoyo(x, y + k)) { f(x, y + k, 1 + k * .4); break; }
    if (cavar && this.cavable(x, y + 1) && this.firme(x, y + 2)) f(x, y + 1, 5 + d.hard, { cv: [[x, y + 1]] });
  },
  /* camino hasta una casilla que cumpla meta(x, y); si no hay, el que más se acerca (parcial) */
  ruta(gx, gy, meta, cavar, max = cavar ? 3500 : 2600) {
    const W = G.world, w = W.w, sx = this.tx(), y0 = this.ty(), sy = !this.apoyo(sx, y0) && this.apoyo(sx, y0 + 1) && this.libre(sx, y0 + 1) ? y0 + 1 : y0, K = (x, y) => y * w + x, e = cavar ? 2 : 1, h = (x, y) => (Math.abs(gx - x) + Math.abs(gy - y) * 1.1) * e, N = new Map(), H = [], x0 = Math.min(sx, gx) - 40, x1 = Math.max(sx, gx) + 40;
    const mete = n => { let i = H.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (H[p].f <= n.f) break; H[i] = H[p]; i = p; } H[i] = n; }, saca = () => { const r = H[0], n = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1].f < H[c].f) c++; if (H[c].f >= n.f) break; H[i] = H[c]; i = c; } H[i] = n; } return r; };
    const s = { x: sx, y: sy, c: 0, f: h(sx, sy), p: null }; N.set(K(sx, sy), s); mete(s); let b = s, bh = s.f, fin = null, k = 0;
    while (H.length && k++ < max) {
      const n = saca(); if (n.z) continue; n.z = 1; if (meta(n.x, n.y)) { fin = n; break; } const q = h(n.x, n.y); if (q < bh) { bh = q; b = n; }
      this.vecinos(n.x, n.y, cavar, (x, y, c, o) => { if (x < x0 || x > x1 || x < 1 || x >= w - 1 || y < 2) return; const i = K(x, y), v = N.get(i); if ((this.malo[i] || 0) > G.now) c += 25; c += n.c; if (v && (v.z || v.c <= c)) return; if (v) v.z = 1; const m = { x, y, c, f: c + h(x, y), p: n, ...o }; N.set(i, m); mete(m); });
    }
    const l = []; for (let n = fin || b; n.p; n = n.p) l.unshift(n); return { l, i: 0, todo: !!fin, gx, gy };
  },
  /* ¿puede llegar sin aparecer por arte de magia? */
  llega(gx, gy, meta, cavar) { return this.ruta(gx, gy, meta, cavar).todo; },

  olvida() { this.rt = null; this.atas = 0; this.pt = 0; this.fallos = 0; },
  /* va hacia el punto (gx, gy); devuelve true si ha llegado. o.meta: casillas que valen; si no, basta con estar cerca y a la vista */
  ir(gx, gy, cerca, dt, o = {}) {
    const p = this.p, W = G.world, cx = this.tx(), cy = this.ty(), ax = Math.floor(gx / TS); let ay = Math.floor((gy - 1) / TS);
    if (o.meta ? o.meta(cx, cy) && (p.ground || p.inl) : Math.abs(gx - p.x) < cerca && Math.abs(gy - p.y) < 30 && this.ve(cx, cy - 1, ax, ay - 1)) { this.olvida(); return true; }
    for (let k = 0; k < 5 && !this.apoyo(ax, ay); k++) ay++; const quieto = p.ground || p.inl || this.enEsc(); this.rtT -= dt; let r = this.rt; if (r) r.e += dt;
    if (quieto && this.rtT <= 0 && !(this.cv && G.now - this.cv.T < .2) && (!r || r.i >= r.l.length || Math.abs(r.gx - ax) + Math.abs(r.gy - ay) > 2 || r.cav !== !!o.cavar || r.e > 5)) {
      this.rtT = .5; const m = o.meta || ((x, y) => Math.abs(x - ax) <= 1 && Math.abs(y - ay) <= 1 && this.ve(x, y - 1, ax, ay - 1)); r = this.ruta(ax, ay, m, false); if (!r.todo && o.cavar) { const q = this.ruta(ax, ay, m, true); if (q.todo) r = q; } r.cav = !!o.cavar; r.e = 0; this.rt = r;
    }
    if (!r || r.i >= r.l.length) { this.atas += dt; if (r && r.todo && !o.meta && Math.abs(gx - p.x) > 5) this.mv = Math.sign(gx - p.x) * .6; return false; }
    if (!r.todo && r.l.length < 3) this.atas += dt; this.sigue(r, cx, cy, quieto, dt); return false;
  },
  enEsc() { const W = G.world, p = this.p; return !!(W.at(p.x, p.y - 4)?.ladder || W.at(p.x, p.y - 14)?.ladder); },
  sigue(r, cx, cy, quieto, dt) {
    const p = this.p, W = G.world; if (quieto) for (let k = Math.min(r.i + 3, r.l.length - 1); k >= r.i; k--) { const q = r.l[k], v = r.l[k + 1]; if (q.x !== cx || q.y !== cy || v && (v.x === cx || v.cv || v.h > 1) && Math.abs(p.x - q.x * TS - 8) > 5 && !(v.x !== cx && Math.sign(v.x - cx) === Math.sign(p.x - q.x * TS - 8))) continue; r.i = k + 1; this.pt = 0; if (r.todo) this.atas = 0; this.fallos = 0; break; }
    for (const b of [cy - 1, cy]) if (p.ground && !this.libre(cx, b) && this.cavable(cx, b)) { this.pica(cx, b, dt); return; }
    const n = r.l[r.i]; if (!n) return; const X = n.x * TS + 8, dx = X - p.x, s = Math.sign(dx); if (n.cv) for (const [a, b] of n.cv) if (!this.libre(a, b)) { if (!p.ground && !p.inl) return; this.pt = 0; if (!this.pica(a, b, dt)) return; }
    for (const b of [n.y, n.y - 1, cy, cy - 1]) for (const a of [n.x, cx + s]) { const q = this.bl(a, b); if (q?.door && Math.abs(a * TS + 8 - p.x) < 24) { G.toggle(a, b); this.puertas.push({ x: a, y: b, t: 0 }); } }
    this.mv = Math.abs(dx) < 2 ? 0 : clamp(dx / 7, -1, 1); const esc = this.enEsc(); this.sube = n.y < cy ? -1 : n.y > cy ? 1 : 0;
    if (n.tor && n.y < cy) this.torre(cx, cy); else if (n.pue && p.ground && !this.firme(cx + n.pue, cy + 1) && n.x !== cx) { if (Math.abs(p.x - cx * TS - 8) < 4) this.pone(cx + n.pue, cy + 1); else this.mv = clamp((cx * TS + 8 - p.x) / 7, -1, 1); }
    if (n.g) { const fr = Math.floor((p.x + n.g * 5) / TS); if (p.ground) { this.mv = n.g; if (!this.firme(fr, cy + 1) || p.wall || this.bl(Math.floor((p.x + n.g * 12) / TS), cy)?.spike) this.jump = true; } else if (Math.sign(dx) !== n.g) this.mv = clamp(dx / 7, -1, 1); }
    else if (n.tor && n.y < cy) { /* subiendo por su torre */ } else if (n.y < cy && p.ground && !esc) { if (n.h > 1 || p.wall) { this.jump = true; } } else if (n.y < cy && !p.ground && !esc && n.x !== cx && !p.inl) this.mv = s;
    if (n.x === cx && n.y > cy && Math.abs(dx) < 5) this.baja = true;
    if ((this.pt += dt) > 1.7) { this.malo[n.y * W.w + n.x] = G.now + 25; this.pt = 0; this.rt = null; this.rtT = 0; if (++this.fallos > 3) this.atas += 2; if (p.ground) this.jump = true; }
    else if (quieto && (Math.abs(cx - n.x) > 4 || Math.abs(cy - n.y) > 5 && n.y < cy) && !n.tor && !n.pue) this.rt = null;
  },
  /* andamios de tierra: los pone para subir o cruzar y los recoge al alejarse */
  pone(x, y) { if (G.world.get(x, y) && !this.bl(x, y)?.plant) return; G.setBlock(x, y, BID.tierra); this.and.push({ x, y, t: 0 }); this.p.sw = 0; this.pt = 0; G.fx('sfx', x * TS, y * TS, 'place'); },
  torre(cx, cy) { const p = this.p, dx = cx * TS + 8 - p.x; this.mv = Math.abs(dx) < 2 ? 0 : clamp(dx / 7, -1, 1); if (p.ground) { if (Math.abs(dx) < 5) { this.jump = true; this.base = [cx, cy]; } } else if (this.base && this.base[0] === cx && p.y <= this.base[1] * TS && p.vy > -120) { this.pone(...this.base); this.base = null; } },
  recoge(dt) { this.and = this.and.filter(a => { a.t += dt; if (G.world.get(a.x, a.y) !== BID.tierra || a.t > 90) return false; const X = a.x * TS + 8, Y = a.y * TS; if (a.t < 3 || [...G.players.values()].some(p => Math.abs(p.x - X) < 40 && Math.abs(p.y - Y) < 60) || this.rt && this.rt.i < this.rt.l.length && Math.hypot(this.p.x - X, this.p.y - Y) < 150) return true; G.setBlock(a.x, a.y, 0); return false; }); },
  /* pica una casilla y guarda lo que suelta; true cuando ya está rota */
  pica(x, y, dt) {
    const p = this.p, b = this.bl(x, y); if (this.libre(x, y)) return true; if (!this.cv || this.cv.x !== x || this.cv.y !== y) this.cv = { x, y, m: 0 }; this.cv.T = G.now; const s = this.mejor('pico', 'speed'); p.face = x * TS + 8 >= p.x ? 1 : -1; p.hk = s ? s.k : null; if (p.sw < 0) { p.sw = 0; G.fx('sfx', x * TS, y * TS, b.snd); }
    if ((this.cv.m += dt * (s ? ITEMS[s.k].speed : 1) / Math.max(.2, b.hard)) < 1) return false; this.cv = null; G.fx('romper', x * TS + 8, y * TS + 8, G.world.get(x, y)); G.breakAt(x, y, 0, BOT, false); if (s && b.hard >= .3 && this.job?.t === 'picar') this.gasta(s, 1); /* abrirse paso no gasta el pico */ if (b.drop && ITEMS[b.drop] && G.mode !== 'crea') this.bolsa[b.drop] = (this.bolsa[b.drop] || 0) + 1; return true;
  },
  /* cierra las puertas que abrió cuando ya no pasa nadie */
  cierra(dt) { this.puertas = this.puertas.filter(q => { if ((q.t += dt) > 20 || G.world.get(q.x, q.y) !== BID.puerta_abierta) return false; if (q.t < .6 || [...G.players.values()].some(p => Math.abs(p.x - q.x * TS - 8) < 26 && Math.abs(p.y - q.y * TS) < 48)) return true; G.toggle(q.x, q.y); return false; }); },
});
