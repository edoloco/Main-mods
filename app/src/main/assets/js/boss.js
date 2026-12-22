'use strict';
/* ---------- La Tormenta Umbría, basada en los dibujos originales ----------
   0 guardián de huesos · 1 infectado · 2 un ojo · 3 tres cabezas · 4 destrozada · 5 renacida · 6 nueve cabezas · 7 muriendo
   En 0, 1, 2 y 5 evoluciona al comer COMIDA bloques; en 3 hay que tirarle la bomba; en 6 se entra por la boca. */
const M = R.morado, COMIDA = 480, COME = { 0: 8, 1: 9, 2: 10, 3: 2, 5: 12, 6: 2 };
const BOSS_NAME = ['GUARDIÁN DE HUESOS', 'GUARDIÁN INFECTADO', 'TORMENTA NACIENTE', 'TORMENTA UMBRÍA', 'TORMENTA DESTROZADA', 'TORMENTA RENACIDA', 'TORMENTA DE NUEVE CABEZAS', 'TORMENTA MORIBUNDA'];
const BODY = [null, null, [118, 112], [196, 164], [150, 130], [196, 164], [236, 190]], BOCA = [0, 54];
const HEADS = {
  2: [[0, -.12, 1, 0]],
  3: [[-.27, -.12, 1, -.55], [.02, .12, 1, 0], [.28, -.06, 1, .55]],
  5: [[.02, -.08, 1, 0], [-.4, .2, 0, -.7], [.4, .24, 0, .6]],
  6: [[-.2, -.24, 1, -.6], [.2, -.25, 1, .6], [.0, .0, 1, 0], [-.44, .2, 0, -.75], [-.31, .24, 0, -.2], [-.17, .27, 0, .3], [.18, .28, 0, -.3], [.31, .27, 0, .15], [.45, .24, 0, .75]],
};
const forma = b => b.st === 7 ? 6 : b.st;
const BA = { bodies: {}, heads: {}, balls: {} };
/* tabla de 128x128 para no repetir el cálculo en cada cuadro */
const VT = {}; function voroTab(n, seed) { const k = n + ',' + seed; if (!VT[k]) { const v = voro(n, seed, 128), t = VT[k] = []; for (let i = 0; i < 16384; i++) t.push(v(i & 127, i >> 7)); } const t = VT[k]; return (x, y) => t[(y & 127) << 7 | x & 127]; }
function bossBody(st) {
  if (BA.bodies[st]) return BA.bodies[st]; const [w, h] = BODY[st], out = [], v = voroTab(st > 2 ? 100 : 64, 70 + st);
  for (let f = 0; f < 6; f++) {
    const p = new Pix(w + 16, h + 16), ph = f / 6 * 6.283, cx = p.w / 2, cy = p.h / 2;
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      const u = (x + .5 - cx) / (w / 2), q = (y + .5 - cy) / (h / 2), a = Math.atan2(q, u), wide = st === 6 ? 1 - .22 * Math.exp(-((q - .12) ** 2) * 14) : 1, r = Math.hypot(u / wide, q); const e = .9 + .035 * Math.sin(a * 5 + ph) + .03 * Math.sin(a * 8 - ph) + .035 * Math.sin(a * 13 + 2 * ph + st); if (r > e || st === 4 && Math.abs(u) < .24 + .07 * Math.sin(q * 9 + u * 3 * Math.sign(u)) + hash(y >> 2, u > 0 ? 1 : 2, 5) * .07) continue;
      const z = Math.sqrt(Math.max(0, 1 - (r / e) ** 2)), fold = Math.sin(u * 7 + Math.sin(q * 5 + ph) * 1.2 + q * 3) * .5 + .5, c = v((x + (Math.sin(ph + y / 14) * 1.5 | 0) + 128) & 127, y & 127);
      let l = 1.15 + (-u * .35 - q * .85) * .95 * (1 - z * .55) + z * .35 + (fold - .5) * .55 + (bayer(x, y) - .5) * .55; if (c.e < 1.1) l -= .8; else if (c.ox + c.oy < -3) l += .35; if (hash(c.k, 3) > .86 && c.d < 1.6) l = -1; if (r > e - .05 && q < .1) l += 1.1;
      p.px(x, y, M[clamp(Math.floor(l + .6), 0, 3)]);
    }
    out.push(p.outline('#07040d').canvas());
  }
  return BA.bodies[st] = out;
}
/* cabeza: placa oscura, ojo morado, mandíbula con dientes; abre 0..4 */
function bossHead(big, open, dir, hurt) {
  const k = [big, open, dir, hurt].join(); if (BA.heads[k]) return BA.heads[k]; const W = big ? 36 : 22, w = big ? 28 : 16, h = big ? 22 : 13, p = new Pix(W, big ? 46 : 30), x0 = (W - w) / 2, jy = h + 1 + open * (big ? 1.7 : 1) | 0, jh = big ? 9 : 6;
  /* mandíbula */
  for (let j = 0; j < jh; j++) { const s = Math.floor(j * j / jh * .7); p.rect(x0 + 1 + s, jy + j, w - 2 - s * 2, 1, j > jh - 3 ? M[1] : M[0]); } if (open) p.rect(x0 + 3, h - 1, w - 6, jy - h + 3, '#2a0f2e'); const T = R.hueso;
  const stp = big ? 4 : 3; for (let i = 0; i * stp < w - 6; i++) { const x = x0 + 3 + i * stp; p.rect(x, jy - (big ? 1 : 0), 2, big ? 3 : 2, T[4]).px(x + 1, jy + (big ? 1 : 1), T[2]); }
  p.rect(x0, jy, 1, jh - 3, M[2]).rect(x0 + w - 1, jy, 1, jh - 3, M[2]);
  /* cráneo */
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if ((x === 0 || x === w - 1) && (y === 0 || y === h - 1)) continue; let c = 0; if (y < 2) c = 3; else if (y < (big ? 5 : 3)) c = 2; else if (x < 2) c = 2; else if (x > w - 3) c = 1; else if (y > h - 3) c = 1; p.px(x0 + x, y, M[c]); }
  if (big) { p.line(x0 + 4, 6, x0 + 11, 8, M[3]).line(x0 + w - 5, 6, x0 + w - 12, 8, M[3]).rect(x0 + 3, 15, 4, 1, M[1]).rect(x0 + w - 7, 15, 4, 1, M[1]); }
  const ex = W / 2 + dir * (big ? 4 : 2), ey = big ? 12 : 7, r = big ? 4 : 2; p.rect(ex - r - 1, ey - r, r * 2 + 2, r * 2 + 1, M[3]).rect(ex - r, ey - r, r * 2, r * 2, M[4]).rect(ex - r + 1, ey - r + 1, r * 2 - 2, r * 2 - 2, M[5]).rect(ex - 1, ey - 1, 2, 2, '#ffffff'); if (big) p.px(ex - r + 1, ey - r + 1, M[6]).px(ex + 1, ey + 1, M[6]);
  for (let i = 0; i * stp < w - 4; i++) { const x = x0 + 2 + i * stp; p.rect(x, h - 1, 2, big ? 3 : 2, T[5]).px(x + 1, h + (big ? 1 : 0), T[3]); }
  let q = p.outline('#07040d'); if (hurt) q = q.map(c => mixInt(c, 0xff4a70, .5)); return BA.heads[k] = q.canvas();
}
function ballSprite(r, k = 0) { const key = r + ',' + k; if (BA.balls[key]) return BA.balls[key]; const p = new Pix(r * 2 + 2, r * 2 + 2); p.ball(r + 1, r + 1, r, r, k ? M.slice(0, 5) : M.slice(0, 4), { dither: .6 }); return BA.balls[key] = p.canvas(); }
function tentacle(g, x, y, a, n, r0, curl, t, i) {
  const pts = []; for (let k = 0; k < n; k++) { const r = Math.max(2, Math.round(r0 * (1 - k / n * .85))); pts.push([x, y, r]); a += curl * (k / n) * 1.5 + Math.sin(t * 1.7 + i * 2 - k * .45) * .1; x += Math.sin(a) * r * .95; y += Math.cos(a) * r * .95; }
  g.fillStyle = '#07040d'; for (const [a1, b1, r] of pts) { const c = ballSprite(r); g.fillRect(Math.round(a1 - r) - 1, Math.round(b1 - r * .7), r * 2 + 2, Math.round(r * 1.4)); g.fillRect(Math.round(a1 - r * .7), Math.round(b1 - r) - 1, Math.round(r * 1.4), r * 2 + 2); }
  for (const [a1, b1, r] of pts) g.drawImage(ballSprite(r), Math.round(a1 - r - 1), Math.round(b1 - r - 1));
}
/* guardián: columna, costillas y núcleo naranja con piedras de colores */
function guardianBody(f) {
  const k = 'g' + f; if (BA.bodies[k]) return BA.bodies[k]; const p = new Pix(76, 78), H = R.hueso, c = 38, O = R.oro;
  p.rect(c - 3, 2, 7, 14, H[2]).rect(c - 3, 2, 2, 14, H[4]).rect(c + 3, 2, 1, 14, H[1]); for (let y = 4; y < 14; y += 4) p.rect(c - 3, y, 7, 1, H[1]);
  p.rect(6, 12, 64, 6, H[3]).rect(6, 12, 64, 2, H[4]).rect(6, 17, 64, 1, H[1]).rect(5, 5, 6, 12, H[3]).rect(65, 5, 6, 12, H[3]).rect(5, 5, 2, 12, H[4]).rect(70, 5, 1, 12, H[1]).rect(65, 5, 2, 12, H[4]); p.rect(20, 14, 1, 3, H[1]).rect(54, 14, 1, 3, H[1]);
  const g = [2, 3, 4, 3][f]; p.rect(c - 14, 19, 29, 27, O[1]).rect(c - 13, 20, 27, 25, O[2]).rect(c - 13, 20, 27, 1, O[4]).rect(c - 13, 20, 1, 25, O[3]).rect(c - 9, 22, 19, 21, H[4]).rect(c - 8, 23, 17, 19, g > 3 ? '#ffffff' : H[5]);
  const jew = (x, y, r) => p.rect(x, y, 5, 5, r[2]).rect(x, y, 5, 1, r[3 + (g > 3)]).rect(x, y, 1, 5, r[3]).rect(x + 4, y + 1, 1, 4, r[1]).px(x + 1, y + 1, r[5]); jew(c - 6, 24, R.rojo); jew(c + 3, 24, R.azul); jew(c, 30, ['#0c3a2a', '#107a40', '#1fbf5a', '#5be584', '#a8f7b8', '#eafff0']); jew(c - 7, 36, R.cian); jew(c + 3, 36, R.madera);
  for (const y of [21, 30, 39]) { for (const s of [-1, 1]) { const x = s < 0 ? c - 21 : c + 10; p.rect(x, y, 12, 4, H[3]).rect(x, y, 12, 1, H[5]).rect(x, y + 3, 12, 1, H[1]).rect(s < 0 ? x : x + 9, y + 2, 3, 4, H[2]); } }
  for (let i = 0; i < 6; i++) { const w = 8 - i; p.rect(c - (w >> 1), 46 + i * 5, w, 4, H[3]).rect(c - (w >> 1), 46 + i * 5, w, 1, H[5]).rect(c - (w >> 1), 49 + i * 5, w, 1, H[1]); }
  return BA.bodies[k] = p.outline('#171320').canvas();
}
function skull(s, open, hot) {
  const k = 'k' + s + open + hot; if (BA.heads[k]) return BA.heads[k]; const w = s ? 24 : 18, h = s ? 19 : 14, p = new Pix(w + 2, h + 9), H = R.hueso; const jy = h - 2 + open * 1.5 | 0; p.rect(4, jy, w - 6, s ? 6 : 5, H[2]).rect(4, jy + (s ? 5 : 4), w - 6, 1, H[1]).rect(6, jy, w - 10, 2, '#1a0f1c'); for (let i = 6; i < w - 5; i += 3) p.rect(i, jy + 1, 2, 2, H[5]);
  p.ball(w / 2 + 1, h / 2 + .5, w / 2, h / 2 + .5, H, { lo: 1, hi: 4, dither: .5 }).rect(2, 4, w - 2, h - 7, H[3]).rect(2, 4, 2, h - 7, H[4]).rect(w - 2, 4, 2, h - 7, H[2]).rect(4, 1, w - 8, 2, H[4]); const e = s ? 6 : 4, ey = s ? 7 : 5; for (const x of [4, w - 2 - e]) { p.rect(x, ey, e, e - 1, '#1a0f1c').rect(x + 1, ey + 1, e - 2, e - 3, hot ? M[5] : '#bfefff').px(x + 1, ey + 1, '#ffffff'); }
  p.rect(w / 2, ey + e - 1, 2, 2, H[0]); for (let i = 5; i < w - 4; i += 3) p.rect(i, h - 2, 2, 2, H[5]).px(i + 1, h - 1, H[2]); return BA.heads[k] = p.outline('#171320').canvas();
}
/* materia umbría creciendo sobre el guardián */
function infection(f) { const k = 'i' + f; if (BA.bodies[k]) return BA.bodies[k]; const S = 150, p = new Pix(S, S), v = voroTab(144, 90); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = (x - 75) / 75, q = (y - 72) / 75, a = Math.atan2(q, u), r = Math.hypot(u, q) * (1 + .12 * Math.sin(a * 7 + 1) + .08 * Math.sin(a * 13)), c = v(x & 127, y & 127), lim = .18 + f * .1; if (r + (hash(c.k, 2) - .5) * .5 > lim) { if (hash(x >> 1, y >> 1, 6) > .994 && r < lim + .4) p.px(x, y, M[2]); continue; } p.px(x, y, M[c.e < 1 ? 0 : c.ox + c.oy < -3 ? 2 : 1]); } return BA.bodies[k] = p.outline('#07040d').canvas(); }

/* posición de cada cabeza y su ojo */
function bossHeads(b) { const st = forma(b), l = HEADS[st]; if (!l) return []; const [w, h] = BODY[st]; return l.map((q, i) => ({ i, x: b.x + q[0] * w + Math.sin(b.bt * 1.1 + i * 1.7) * 3, y: b.y + q[1] * h + Math.sin(b.bt * 1.6 + i) * 3, big: q[2], a: q[3] })); }
/* los rayos tractores no se apagan: sólo desaparecen con su cabeza, cuando el jefe muere */
function bossBeams(b) {
  const out = []; for (const h of bossHeads(b)) { if (b.st === 7 && b.mu > .8 + h.i * .9) continue; const ey = h.y + (h.big ? 1 : 0), ta = Math.atan2(b.tx - h.x, Math.max(30, b.ty - ey)); out.push({ x: h.x, y: ey, a: clamp(h.a * .55 + ta * .4 + Math.sin(b.bt * .5 + h.i) * .16, -1.1, 1.1), w: h.big ? .21 : .12, len: h.big ? 300 : 230, i: h.i }); } return out;
}
function inBeam(m, x, y) { const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy); if (d > m.len || d < 8) return false; let a = Math.atan2(dx, dy) - m.a; return Math.abs(a) < m.w; }
function bossHitTest(b, x, y, r) {
  if (b.st < 2) return Math.abs(x - b.x) < 42 + r && Math.abs(y - b.y) < 46 + r; const [w, h] = BODY[forma(b)]; return ((x - b.x) / (w / 2 + r)) ** 2 + ((y - b.y) / (h / 2 + r)) ** 2 < 1;
}
function drawBeams(g, b, cx, cy, l) {
  for (const m of l || bossBeams(b)) { const X = m.x - cx, Y = m.y - cy, L = (a, k) => [X + Math.sin(a) * m.len * k, Y + Math.cos(a) * m.len * k]; const r = 2;
    for (const [k, al, c] of [[1, .24, M[4]], [.62, .16, M[5]], [.25, .16, M[6]]]) { g.fillStyle = c; g.globalAlpha = al; poly(g, [[X - r, Y], [X + r, Y], L(m.a + m.w * k, 1), L(m.a - m.w * k, 1)]); }
    g.fillStyle = M[6]; for (let i = 0; i < 9; i++) { const q = 1 - ((b.bt * .5 + i / 9 + m.i * .13) % 1), a = m.a + (hash(i, m.i) - .5) * 1.7 * m.w, z = L(a, q); g.globalAlpha = .75 * Math.min(1, (1 - q) * 3); g.fillRect(z[0] | 0, z[1] | 0, 2, 2); } g.globalAlpha = 1; drawGlow(g, X, Y, m.i < 3 ? 20 : 13, '#b26ce2', .7); }
}
function drawBoss(g, b, cx, cy, now) {
  const x = Math.round(b.x - cx), y = Math.round(b.y - cy), t = b.bt, hurt = b.flash > 0 ? 1 : 0, sh = b.tr > 0 ? Math.round(Math.sin(now / 20) * 2) : 0; const X = x + sh; drawGlow(g, x, y, b.st < 2 ? 80 : 150, '#532d76', .55);
  if (b.st < 2) {
    const grow = b.com / COMIDA; if (b.st === 1) { const f = clamp(Math.floor(grow * 6), 0, 6); g.drawImage(infection(f), X - 75, y - 72 + Math.round(Math.sin(t * 2) * 2)); }
    const sway = Math.round(Math.sin(t * 2) * 2); g.drawImage(guardianBody(Math.floor(t * 6) & 3), X - 38, y - 22 + sway); drawGlow(g, X, y + 11 + sway, 26, '#e8932a', .5);
    [[-34, -34, 0], [0, -46, 1], [34, -34, 0]].forEach(([dx, dy, s], i) => { const op = Math.max(0, Math.sin(t * 3 + i * 2)) * 3 | 0, c = skull(s, op, b.st); g.drawImage(c, X + dx - (c.width >> 1) + Math.round(Math.sin(t * 1.3 + i) * 2), y + dy - 12 + Math.round(Math.sin(t * 2.4 + i * 1.9) * 3)); });
    if (b.st === 1) { const f = clamp(Math.floor(grow * 6) - 3, 0, 6); g.globalAlpha = .85; g.drawImage(infection(f), X - 75, y - 44); g.globalAlpha = 1; }
    if (hurt) { drawGlow(g, X, y, 60, '#ff4a70', .5); } return;
  }
  const [w, h] = BODY[b.st], F = Math.floor(t * 7) % 6;
  if (b.st === 4) {
    const o = 34 + Math.sin(t * 2) * 5; tentacle(g, X - o - 20, y - 26, -2.4, 14, 11, .5, t, 1); tentacle(g, X + o + 20, y - 26, 2.4, 14, 11, -.5, t, 2); tentacle(g, X - o - 14, y + 34, -.5, 13, 10, -.35, t, 3); tentacle(g, X + o + 14, y + 34, .5, 13, 10, .35, t, 4); const c = bossBody(4)[F], hw = c.width >> 1; g.drawImage(c, 0, 0, hw, c.height, X - o - hw + 14, y - (c.height >> 1), hw, c.height); g.drawImage(c, hw, 0, hw, c.height, X + o - 14, y - (c.height >> 1), hw, c.height);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const r = 20 + i * 6; for (let q = 0; q < 26; q++) { const a = -1.15 + q / 25 * 2.3, px = X + s * (10 + Math.cos(a) * r), py = y + Math.sin(a) * (r * .95); g.fillStyle = R.hueso[1]; g.fillRect(px | 0, (py | 0) + 1, 4, 3); } for (let q = 0; q < 26; q++) { const a = -1.15 + q / 25 * 2.3, px = X + s * (10 + Math.cos(a) * r), py = y + Math.sin(a) * (r * .95); g.fillStyle = R.hueso[a < -.2 ? 5 : a < .5 ? 4 : 3]; g.fillRect(px | 0, py | 0, 3, 2); } }
    drawGlow(g, X, y, 44 + Math.sin(t * 6) * 6, '#ffc845', .75); const n = ICON.nucleo_umbrio._c || (ICON.nucleo_umbrio._c = ICON.nucleo_umbrio.canvas()); g.drawImage(n, X - 16, y - 16, 32, 32); if (hurt) drawGlow(g, X, y, 40, '#ffffff', .8); return;
  }
  const T = b.st === 2 ? [[-.34, -.3, -2.5, 11, 8, .5], [.34, -.3, 2.5, 11, 8, -.5], [-.3, .36, -.5, 12, 8, -.3], [.3, .36, .5, 12, 8, .3], [0, .42, 0, 11, 7, .25]] : b.st === 3 ? [[-.4, -.3, -2.3, 17, 14, .62], [.36, -.36, 2.4, 13, 11, -.6], [-.38, .34, -.7, 16, 12, -.32], [.38, .34, .7, 16, 12, .34], [-.12, .44, -.1, 14, 10, .3], [.16, .44, .2, 14, 10, -.3]] : [[-.36, -.36, -2.3, 18, 15, .55], [.36, -.36, 2.3, 18, 15, -.55], [-.46, .16, -1.4, 18, 13, -.3], [.46, .16, 1.4, 18, 13, .3], [-.3, .4, -.5, 17, 12, .33], [.3, .4, .5, 17, 12, -.33], [0, .44, .1, 16, 11, .3]];
  T.forEach((q, i) => tentacle(g, X + q[0] * w, y + q[1] * h, q[2], q[3], q[4], q[5], t, i)); const c = bossBody(b.st)[F]; g.drawImage(c, X - (c.width >> 1), y - (c.height >> 1));
  for (const q of bossHeads(b)) { const open = b.tr > 0 ? 4 : Math.round((Math.sin(t * 2.2 + q.i * 1.4) * .5 + .5) * 4), c = bossHead(q.big, open, clamp(Math.round((b.tx - q.x) / 60), -1, 1), hurt); g.drawImage(c, Math.round(q.x - cx - c.width / 2) + sh, Math.round(q.y - cy - (q.big ? 12 : 7))); }
}
function newBoss(x, y, n) { return { x, y, vx: 0, vy: 0, st: 0, k: 1 + .5 * (n - 1), com: 0, ce: 0, ca: [0, 0].map(() => 60 * (1 + .5 * (n - 1))), cu: 0, cv: 0, tm: 0, mu: 0, bt: 0, tr: 2.5, tx: x, ty: y, sh: 3, flash: 0 }; }
const FASES = [0, '¡La oscuridad infecta al guardián!', '¡Ha despertado la tormenta!', '¡TRES CABEZAS! Tírale la Bomba formidable.', '¡La has destrozado! Pero algo se mueve...', '¡HA REVIVIDO!', '¡NUEVE CABEZAS! Entra por el agujero del centro.'];
function evoluciona(b) { b.st++; b.com = b.ce = b.tm = 0; b.tr = 2.4; b.sh = 3; G.fx('evo', b.x, b.y, b.st); G.sys(FASES[b.st]); }
/* se come un bloque: a veces lo que tocan sus rayos y, si no, lo más alto que tenga cerca. No rompe la orilla del agua, para no inundarlo todo */
function comer(b) {
  const W = G.world, moja = (x, y) => { const B = BLOCKS[W.get(x, y)]; return B && B.liquid; }, vale = (x, y, agua) => { const B = BLOCKS[W.get(x, y)]; return B && !B.liquid && B.hard < 90 && !['cofre', 'cama', 'cama_pie'].includes(B.key) && (agua || !moja(x - 1, y) && !moja(x + 1, y) && !moja(x, y - 1)); }, traga = (x, y, m) => { const id = W.get(x, y); G.setBlock(x, y, 0); for (let q = Math.max(0, y - 14), n = Math.min(W.topAt(x), y + 1); q < n; q++) if (W.gbg(x, q)) G.setBlock(x, q, 0, 1); G.fx('rip', x * TS + 8, y * TS + 8, id, m.x, m.y); return true; }, ms = bossBeams(b);
  if (ms.length && Math.random() < .3) { const m = ms[irnd(0, ms.length - 1)], a = m.a + rnd(-m.w, m.w); for (let d = 20; d < m.len; d += 8) { const x = Math.floor((m.x + Math.sin(a) * d) / TS), y = Math.floor((m.y + Math.cos(a) * d) / TS), B = BLOCKS[W.get(x, y)]; if (!B || !W.in(x, y)) continue; if (vale(x, y)) return traga(x, y, m); break; } }
  const cx = Math.floor(b.x / TS); let X = -1, Y = 1e3; const mira = (x, agua) => { if (x < 1 || x > W.w - 2) return; let y = W.topAt(x); while (y < W.h && y < Y && !vale(x, y, agua)) { if (!agua && moja(x, y)) return; y++; } if (y < W.h && y < Y) { X = x; Y = y; } };
  for (let i = 0; i < 6; i++) mira(cx + irnd(-44, 44)); for (const agua of [0, 1]) if (X < 0) for (let x = cx - 60; x <= cx + 60; x++) mira(x, agua);
  return X >= 0 && traga(X, Y, ms.length ? ms[irnd(0, ms.length - 1)] : { x: b.x + irnd(-1, 1) * 34, y: b.y - 24 });
}
function bossThink(b, dt) {
  const P = [...G.players.values()], den = P.some(dentro); let T = null, td = 3000; for (const p of P) { const d = Math.hypot(p.x - b.x, p.y - 14 - b.y); if (p.hp > 0 && !dentro(p) && d < td) { td = d; T = p; } }
  b.bt += dt; b.flash -= dt; b.cv = Math.max(0, b.cv - dt); if (T) { b.tx = lerp(b.tx, T.x, dt * 2); b.ty = lerp(b.ty, T.y - 14, dt * 2); }
  if (T || den || b.st === 7) b.away = 0; else { b.away = (b.away || 0) + dt; if (b.away > 14) { G.boss = null; G.sys('La Tormenta Umbría se ha marchado...'); G.setWeather(0); return; } }
  const W = G.world, suelo = W.topAt(Math.floor(b.x / TS)) * TS, come = b.st in COME && b.com < COMIDA, vaga = b.st === 5 || b.st < 3 ? 210 : b.st === 4 || b.st === 7 ? 0 : 50; let gx = b.tx + Math.sin(b.bt * .3) * vaga, gy = b.ty - [70, 70, 112, 146, 110, 140, 158, 0][b.st] + Math.sin(b.bt * .9) * 10;
  if (b.st < 6) gy = Math.min(gy, suelo - 60); if (b.st === 4) gx = b.x; if (b.st === 7) { gx = b.x; gy = b.mu > 0 ? suelo - 130 + b.mu * 6 : b.y; }
  const sp = b.st < 2 ? 1.5 : .8; b.vx = lerp(b.vx, clamp((gx - b.x) * sp, -110, 110), dt * 2); b.vy = lerp(b.vy, clamp((gy - b.y) * sp * 1.4, -120, 120), dt * 2.4); b.x = clamp(b.x + b.vx * dt, 60, W.w * TS - 60); b.y += b.vy * dt;
  if (b.st === 7) return morir(b, dt, den); if (b.tr > 0) { b.tr -= dt; return; } if (b.st === 4) { b.tm += dt; if (b.tm > 11) evoluciona(b); return; } if (!T) return;
  if (come) { b.ce += dt * COME[b.st]; while (b.ce >= 1) { b.ce--; if (comer(b)) b.com++; } if (b.com >= COMIDA) { b.com = COMIDA; if (b.st !== 3 && b.st !== 6) return evoluciona(b); } }
  for (const m of bossBeams(b)) for (const c of G.mobs.values()) if (inBeam(m, c.x, c.y - 8)) { c.vy = -95; c.vx = lerp(c.vx, clamp((m.x - c.x) * 2, -90, 90), .3); if (Math.hypot(m.x - c.x, m.y - c.y + 8) < 34) { G.mobs.delete(c.id); G.fx('puf', c.x, c.y - 8); } }
  b.sh -= dt; if (b.sh <= 0) { b.sh = [2, 1.8, 2.8, 2.8, 9, 2.6, 2.8][b.st]; const o = b.st < 2 ? [[-34, -30], [0, -40], [34, -30]][irnd(0, 2)] : [rnd(-30, 30), 0], x = b.x + o[0], y = b.y + o[1], a = Math.atan2(T.y - 14 - y, T.x - x); G.addProj({ k: 'craneo', x, y, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, dmg: b.st < 2 ? 3 : 4, foe: 1 }); G.fx('sfx', x, y, 'craneo'); }
  if (b.st >= 3 && Math.random() < dt * .1 && G.mobs.size < 14) G.spawnMob('murcielago', b.x, b.y);
}
/* espera a que salgan los jugadores y luego se deshace poco a poco */
function morir(b, dt, den) {
  b.tm += dt; if (den && b.tm < 48) return; b.mu += dt; if (Math.random() < dt * 3) G.fx(Math.random() < .3 ? 'trozo' : 'puf', b.x + rnd(-90, 90), b.y + rnd(-70, 70)); if (b.mu < 16) return;
  G.fx('muerte', b.x, b.y); for (let i = 0; i < 3; i++) G.addDrop('nucleo_umbrio', 1, b.x + rnd(-20, 20), b.y); G.addDrop('cristal', 8, b.x, b.y); G.addDrop('lingote_oro', 6, b.x, b.y); G.addDrop('manzana_dorada', 2, b.x, b.y); G.boss = null; G.sys('¡HAS DERROTADO A LA TORMENTA UMBRÍA!'); G.setWeather(0); G.rule(3, 'tormenta_umbria', b.x, b.y);
}
/* por fuera los golpes no le quitan vida: avisa de lo que hay que hacer */
function bossHurt(b) {
  if (b.st === 7) return; b.flash = .12; if (b.tr > 0 || G.now < (b.av || 0)) return; b.av = G.now + 9; G.sys(b.st === 3 ? 'Los golpes no bastan: tírale la Bomba formidable.' : b.st === 4 ? 'Está destrozada... ¡prepárate!' : b.st === 6 ? 'Por fuera es invencible: entra por el agujero.' : 'Los golpes no le afectan. Evoluciona al comer ' + COMIDA + ' bloques.');
}
/* la bomba sólo estalla en la fase de tres cabezas; en las demás rebota y se recupera */
function bossBomba(b, q) {
  if (b.st === 3 && b.tr <= 0) { G.fx('muerte', b.x, b.y); evoluciona(b); return true; } b.flash = .12; G.sys(b.st > 3 ? 'La bomba ya no le hace efecto.' : 'Todavía no: tírasela cuando tenga tres cabezas.'); G.addDrop('bomba_formidable', 1, q.x, q.y, 0, 60, 1); return false;
}
/* golpe de un jugador, por fuera o por dentro */
function bossGolpe(p, dmg) { const b = G.boss, x = p.x + p.face * 16, y = p.y - 16; if (!b) return; if (dentro(p)) denGolpe(b, x, y, 26, dmg); else if (bossHitTest(b, x, y, 26)) { bossHurt(b); G.fx('golpe', p.x + p.face * 22, p.y - 22, 0); } }
