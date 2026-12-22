'use strict';
/* ---------- El interior de la Tormenta Umbría, calcado del dibujo original ----------
   Vive a la derecha del mundo, fuera de su borde: así jugadores, flechas y red usan las mismas coordenadas.
   Medidas en casillas: 32x28; el dibujo tiene 256x224 celdas y se pinta al doble. */
const DEN = {
  w: 32, h: 28, dx: 60, dy: 8, t: null, gfx: null,
  /* cuelgan entre los montículos y la columna del cubo */
  repisas: [[9, 19], [6, 17], [9, 15], [6, 13], [9, 11], [25, 18], [28, 16], [26, 14], [28, 12], [26, 10]],
  px() { return (G.world.w + this.dx) * TS; }, py() { return this.dy * TS; },
  mapa() {
    const { w, c } = trazoCeldas('dentro'), t = Array.from({ length: this.h }, () => Array(this.w).fill(0)); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { let n = 0; for (let b = 0; b < 8; b++) for (let a = 0; a < 8; a++) if (c[(y * 8 + b) * w + x * 8 + a] === 'a') n++; if (n > 31 || y === this.h - 1) t[y][x] = 1; }
    for (const [x, y] of this.repisas) for (const a of [0, 1]) if (!t[y][x + a]) t[y][x + a] = 2; return t;
  },
  get(x, y) { x -= this.dx; y -= this.dy; this.t = this.t || this.mapa(); return x < 0 || y < 0 || x >= this.w || y >= this.h || this.t[y][x] === 1 ? BID.roca_eterna : this.t[y][x] ? BID.plataforma : 0; },
  entrada() { return [this.px() + 56, this.py() + 20 * TS]; }, salida() { return [this.px() + 312, this.py() + 420]; },
  camara(c) { const f = (v, a, s, t) => t >= s ? a - (t - s) / 2 : clamp(v, a, a + s - t); c.fx = f(c.fx, this.px(), this.w * TS, V.w); c.fy = f(c.fy, this.py(), this.h * TS, V.h); c.x = Math.round(c.fx); c.y = Math.round(c.fy); },
};
const dentro = e => !!G.world && e.x > (G.world.w + 40) * TS;
/* ojo, placa y zona de golpe de cada cabeza; y el cubo */
const DCAB = [{ ojo: [73, 121], caja: [0, 64, 82, 238], a: .65, k: 'cab_i', en: [0, 62] }, { ojo: [444, 141], caja: [438, 66, 512, 282], a: -.65, k: 'cab_d', en: [436, 64] }], CUBO = [268, 90, 66, 52];
function denBeams(b) { const X = DEN.px(), Y = DEN.py(); return DCAB.map((q, i) => ({ x: X + q.ojo[0], y: Y + q.ojo[1], a: q.a + Math.sin(b.bt * .45 + i * 2) * .13, w: .19, len: 640, i })).filter(m => b.ca[m.i] > 0); }
function denBlanco(b) { const X = DEN.px(), Y = DEN.py(), i = b.ca.findIndex(v => v > 0), cubo = [X + CUBO[0] + 33, Y + CUBO[1] + 26]; if (i < 0) return cubo; const l = DCAB.filter((_, j) => b.ca[j] > 0).map(q => [X + q.ojo[0], Y + q.ojo[1]]); if (!b.cv && b.cu < 3) l.push(cubo); return l.sort((a, c) => Math.hypot(a[0] - G.me.x, a[1] - G.me.y) - Math.hypot(c[0] - G.me.x, c[1] - G.me.y))[0]; }
/* sólo el anfitrión: el cubo aguanta cuatro golpes, uno cada diez segundos, y el último pide las cabezas derrotadas */
function denGolpe(b, x, y, r, dmg) {
  if (b.st !== 6) return false; const X = DEN.px(), Y = DEN.py(), toca = (x0, y0, x1, y1) => x > X + x0 - r && x < X + x1 + r && y > Y + y0 - r && y < Y + y1 + r, avisa = t => { if (G.now > (b.av || 0)) { b.av = G.now + 4; G.sys(t); } };
  if (toca(CUBO[0], CUBO[1], CUBO[0] + CUBO[2], CUBO[1] + CUBO[3])) {
    if (b.cv > 0) { G.fx('sfx', x, y, 'stone'); return true; } if (b.cu === 3 && b.ca.some(v => v > 0)) { avisa('Para el último golpe, derrota antes a las cabezas.'); G.fx('sfx', x, y, 'stone'); return true; }
    b.cu++; b.cv = 10; b.flash = .2; G.fx('cubo', X + CUBO[0] + 33, Y + CUBO[1] + 26, b.cu); if (b.cu < 4) { G.sys('¡Golpe ' + b.cu + ' de 4! Vuelve a ser vulnerable en 10 segundos.'); return true; }
    b.st = 7; b.tm = b.mu = b.tr = 0; G.sys('¡La tormenta empieza a morir! ¡Sal por el agujero!'); return true;
  }
  const i = DCAB.findIndex((q, j) => b.ca[j] > 0 && toca(...q.caja)); if (i < 0) return false; b.ca[i] = Math.max(0, b.ca[i] - dmg); G.fx('golpe', x, y, Math.round(dmg)); if (!b.ca[i]) { G.fx('trozo', X + DCAB[i].ojo[0], Y + DCAB[i].ojo[1]); G.fx('puf', X + DCAB[i].ojo[0], Y + DCAB[i].ojo[1]); G.sys(b.ca.some(v => v > 0) ? '¡Una cabeza menos!' : '¡Las dos cabezas han caído!'); } return true;
}

/* ----- dibujo ----- */
/* con el estilo DETALLADO las mismas siluetas llevan volumen y textura */
function denVestir(k) {
  const p = trazo(k); if (DIBUJO) return p; const q = new Pix(p.w, p.h), v = voroTab(64, 77), H = R.hueso; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const c = p.get(x, y); if (c < 0) continue; const up = p.get(x, y - 2) < 0, iz = p.get(x - 2, y) < 0, de = p.get(x + 2, y) < 0, ab = p.get(x, y + 2) < 0; let o; if (k === 'costillas') o = de || ab ? H[2] : iz || up ? H[5] : H[bayer(x, y) > .6 ? 3 : 4]; else if (c === 0xffffff) o = H[5]; else { const e = v(x & 127, y & 127); o = up ? M[3] : iz ? M[2] : M[e.e < 1 ? 0 : e.ox + e.oy < -3 ? 2 : 1]; if (k !== 'dentro') o = up || iz ? M[2] : M[0]; } q.px(x, y, o);
  } return q;
}
function denGfx() { return DEN.gfx || (DEN.gfx = { suelo: denVestir('dentro').canvas(), cost: denVestir('costillas').canvas(), cab: DCAB.map(q => denVestir(q.k).canvas()) }); }
function denFondo(g, cx, cy, b, now) {
  const X = DEN.px() - cx, Y = DEN.py() - cy, A = denGfx(), t = now / 1000, W = V.w, H = V.h; g.imageSmoothingEnabled = false; g.fillStyle = '#000000'; g.fillRect(0, 0, W, H); g.fillStyle = DIBUJO ? '#8c4bc9' : M[3]; g.fillRect(X, Y, 512, 448);
  /* latido: manchas que suben por la pared */
  g.fillStyle = DIBUJO ? '#7e40b8' : M[2]; for (let i = 0; i < 26; i++) { const s = 4 + (hash(i, 3) * 3 | 0) * 4, x = hash(i, 1) * 500, y = 448 - (hash(i, 2) * 448 + t * (8 + hash(i, 4) * 14)) % 460; g.fillRect(X + (x >> 2) * 4, Y + (y >> 2) * 4, s, s); }
  const c = b ? b.cv : 0, late = Math.sin(t * 6) > 0 ? 2 : 0, [x, y, w, h] = CUBO; if (!c) drawGlow(g, X + x + w / 2, Y + y + h / 2, 60, '#ffa300', .7);
  if (!b || b.cu < 4) { const e = c ? 0 : late; g.fillStyle = c ? '#7a5a2a' : '#ffa300'; g.fillRect(X + x - e, Y + y - e, w + e * 2, h + e * 2); g.fillStyle = c ? '#9e9e9e' : '#ffffff'; g.fillRect(X + x + 18, Y + y + 14, 32, 24); if (c) { g.fillStyle = '#ffa300'; const n = Math.round((1 - c / 10) * h / 4) * 4; g.fillRect(X + x, Y + y + h - n, 4, n); } if (b) for (let i = 0; i < 4; i++) { g.fillStyle = i < b.cu ? '#ff0000' : '#1f1629'; g.fillRect(X + x + 21 + i * 7, Y + y + 24, 5, 5); } }
  g.drawImage(A.suelo, X, Y, 512, 448); g.fillStyle = DIBUJO ? '#1f1629' : M[1]; g.fillRect(X + 196, Y + 432, 220, 16);
  for (const [a, f] of DEN.repisas) if (DEN.get(a + DEN.dx, f + DEN.dy) === BID.plataforma) { g.fillStyle = DIBUJO ? '#1f1629' : M[1]; g.fillRect(X + a * TS - 2, Y + f * TS, 36, 6); g.fillRect(X + a * TS + 6, Y + f * TS + 6, 20, 4); g.fillStyle = DIBUJO ? '#ffffff' : R.hueso[4]; for (let i = 0; i < 4; i++) g.fillRect(X + a * TS + 2 + i * 9, Y + f * TS, 4, 2); }
  DCAB.forEach((q, i) => {
    const vivo = b && b.ca[i] > 0, dy = vivo ? Math.round(Math.sin(t * 2 + i * 2)) * 2 : 14, im = A.cab[i]; g.globalAlpha = vivo ? 1 : .55; g.drawImage(im, X + q.en[0], Y + q.en[1] + dy, im.width * 2, im.height * 2); g.globalAlpha = 1; const ex = X + q.ojo[0] - (i ? 0 : 12), ey = Y + q.ojo[1] - 18 + dy, cierra = !vivo || (t * .4 + i * .4) % 1 > .95;
    g.fillStyle = '#4d2a6e'; g.fillRect(ex - 2, ey, 24, 36); g.fillStyle = '#a066d6'; if (cierra) g.fillRect(ex, ey + 28, 20, 4); else g.fillRect(ex, ey + 2, 20, 32);
    if (vivo) { const m = 60 * b.k, n = Math.max(2, Math.round(40 * Math.min(1, b.ca[i] / m))), bx = X + (i ? 456 : 14); g.fillStyle = '#000000'; g.fillRect(bx - 1, Y + 50, 42, 6); g.fillStyle = '#ff0000'; g.fillRect(bx, Y + 51, n, 4); }
  });
  if (b && b.st === 7) { const [sx, sy] = DEN.salida(); drawBoca(g, sx - cx, sy - cy, now, 1); }
}
/* por delante de los jugadores: costillas y rayos */
function denFrente(g, cx, cy, b, now) { g.imageSmoothingEnabled = false; g.drawImage(denGfx().cost, DEN.px() - cx, DEN.py() - cy, 512, 448); if (b) { drawBeams(g, b, cx, cy, denBeams(b)); if (b.st === 7) { g.fillStyle = '#ff0000'; g.globalAlpha = .1 + .08 * Math.sin(now / 160); g.fillRect(0, 0, V.w, V.h); g.globalAlpha = 1; } } }
/* el agujero: luz morada con el círculo verde que lo señala en el dibujo */
function drawBoca(g, x, y, now, marca) {
  x = Math.round(x); y = Math.round(y); const s = Math.round(Math.sin(now / 250)) * 2; drawGlow(g, x, y, 40, '#d9b8ff', .8); g.fillStyle = '#a066d6'; g.fillRect(x - 14 - s, y - 8, 28 + s * 2, 16); g.fillStyle = '#c99cf0'; g.fillRect(x - 10, y - 4 - (s >> 1), 20, 10 + s); if (!marca) return;
  g.fillStyle = '#00e436'; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; g.fillRect(Math.round((x + Math.cos(a) * 25) / 2) * 2 - 1, Math.round((y + Math.sin(a) * 19) / 2) * 2 - 1, 3, 3); } const f = y + 26 + (Math.floor(now / 260) & 1) * 3; for (let i = 0; i < 5; i++) g.fillRect(x - i * 2 - 1, f + i * 2, i * 4 + 2, 2);
}
/* el jefe visto desde el mundo; al morir se deshace por trozos */
function jefeFuera(g, b, cx, cy, now) {
  if (b.st !== 7) { drawBoss(g, b, cx, cy, now); drawBeams(g, b, cx, cy); if (b.st === 6 && b.tr <= 0) drawBoca(g, b.x + BOCA[0] - cx, b.y + BOCA[1] - cy, now, 1); return; }
  const S = 420, c = jefeFuera.c || (jefeFuera.c = mk(S, S)), d = c2(c), k = clamp((b.mu - 1) / 15, 0, 1), X = Math.round(b.x) - S / 2, Y = Math.round(b.y) - S / 2; d.clearRect(0, 0, S, S); drawBoss(d, Object.assign({}, b, { st: 6, tr: 0, flash: 0 }), X, Y, now);
  if (k) for (let y = 0; y < S; y += 10) for (let x = 0; x < S; x += 10) if (hash(x, y, 8) * .8 + y / S * .2 < k) d.clearRect(x, y, 10, 10); g.drawImage(c, X - cx, Y - cy); drawBeams(g, b, cx, cy);
}
