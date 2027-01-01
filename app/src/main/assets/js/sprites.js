'use strict';
/* ---------- Materiales: texturas de 64x64 que encajan sin costuras (4x4 bloques) ---------- */
const TEX = {}, ICON = {};
function voro(n, seed, S = 64) {
  const pts = [], g = Math.ceil(Math.sqrt(n)); for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) pts.push([(i + .15 + hash(i, j, seed) * .7) * S / g, (j + .15 + hash(i, j, seed + 9) * .7) * S / g]);
  return (x, y) => { let a = 1e9, b = 1e9, k = 0, ox = 0, oy = 0; pts.forEach((p, i) => { let dx = x + .5 - p[0], dy = y + .5 - p[1]; dx -= Math.round(dx / S) * S; dy -= Math.round(dy / S) * S; const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; k = i; ox = dx; oy = dy; } else if (d < b) b = d; }); return { d: a, e: b - a, k, ox, oy }; };
}
function mat(f, S = 64) { const p = new Pix(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) p.px(x, y, f(x, y)); return p; }
/* roca: placas con canto iluminado y grieta oscura */
function rock(ramp, n, seed, base = 2, strong = 0) {
  const v = voro(n, seed);
  return mat((x, y) => {
    const c = v(x, y); let i = base + (hash(c.k, 1, seed) > .72 ? 1 : 0) - (strong ? 0 : hash(c.k, 5, seed) > .8 ? 1 : 0);
    if (c.e < (strong ? 1.5 : 1)) i = strong ? base - 2 : (hash(c.k, 3, seed) > .4 ? base - 1 : i);
    else if (c.e < (strong ? 3.2 : 2.4)) { if (c.ox + c.oy * 1.4 < -1) i++; else if (strong && c.ox + c.oy > 3) i--; }
    else if (hash(x, y, seed) > .965) i--;
    return ramp[clamp(i, 0, ramp.length - 1)];
  });
}
/* suelo suelto: base plana con terrones y chinas */
function soil(ramp, seed, base = 2, d = 1) {
  const p = mat(() => ramp[base]), S = 64, w = (x, y, c) => p.px((x + S) % S, (y + S) % S, c);
  for (let i = 0; i < 70 * d; i++) { const x = hash(i, 1, seed) * S | 0, y = hash(i, 2, seed) * S | 0, l = 2 + hash(i, 3, seed) * 4 | 0, c = ramp[hash(i, 4, seed) > .5 ? base - 1 : base + 1]; for (let k = 0; k < l; k++) { w(x + k, y, c); if (k > 0 && k < l - 1) w(x + k, y + 1, c); } }
  for (let i = 0; i < 26 * d; i++) { const x = hash(i, 6, seed) * S | 0, y = hash(i, 7, seed) * S | 0; w(x, y, ramp[base + 2]); w(x + 1, y, ramp[base + 1]); w(x, y + 1, ramp[base - 1]); w(x + 1, y + 1, ramp[base - 1]); }
  return p;
}
function ore(base, ramp, seed) {
  const p = base.clone();
  for (let by = 0; by < 4; by++) for (let bx = 0; bx < 4; bx++) [[3, 3], [10, 4], [5, 10], [11, 11]].forEach(([ox, oy], i) => {
    const x = bx * 16 + ox + (hash(bx, by, seed + i) * 3 | 0) - 1, y = by * 16 + oy + (hash(bx, by, seed + i + 7) * 3 | 0) - 1, big = hash(bx, by, seed + i + 13) > .45;
    p.rect(x - 1, y, big ? 5 : 4, big ? 3 : 2, R.piedra[1]); p.rect(x, y - 1, big ? 3 : 2, big ? 5 : 4, R.piedra[1]);
    p.rect(x, y, big ? 3 : 2, big ? 3 : 2, ramp[2]); p.px(x, y, ramp[4]).px(x + 1, y, ramp[3]).px(x, y + 1, ramp[3]); if (big) p.px(x + 2, y + 2, ramp[1]).px(x + 1, y + 2, ramp[1]).px(x + 2, y + 1, ramp[1]);
  });
  return p;
}
const T16 = (f) => { const p = new Pix(16, 16); f(p); return p; };
const TEX_CARG = p => p.rect(2, 1, 12, 10, R.piedra[2]).rect(2, 1, 12, 1, R.piedra[5]).rect(2, 1, 1, 10, R.piedra[4]).rect(4, 3, 8, 6, '#123a6b').line(8, 3, 6, 6, '#ffec27').line(6, 6, 9, 6, '#ffec27').line(9, 6, 7, 8, '#ffec27').rect(3, 11, 2, 5, R.madera[3]).rect(11, 11, 2, 5, R.madera[2]).rect(7, 11, 2, 5, R.madera[1]).px(12, 2, '#00e436');
function buildTextures() {
  const st = rock(R.piedra, 36, 11);
  Object.assign(TEX, {
    tierra: soil(R.tierra, 3), piedra: st, arena: soil(R.arena, 5, 3, .8), nieve: soil(R.nieve, 8, 3, .5), adoquin: rock(R.piedra, 81, 21, 3, 1),
    carbon_mena: ore(st, ['#12121a', '#1b1b27', '#24242f', '#3a3b49', '#6a6d80'], 1), hierro_mena: ore(st, R.piel, 2), oro_mena: ore(st, R.oro, 3), cristal_mena: ore(st, R.cian, 4), amatista_mena: ore(st, R.morado.slice(2), 5),
    piedra_umbria: rock(R.morado, 49, 31, 2, 1), roca_eterna: rock(R.gris, 64, 41, 2, 1),
    arenisca: mat((x, y) => { const b = (y + (Math.sin(x / 64 * Math.PI * 4) * 1.5 | 0) + 64) % 8; return R.arena[b === 0 ? 1 : b === 1 ? 4 : hash(x >> 2, y, 3) > .85 ? 2 : 3]; }),
    hielo: mat((x, y) => R.azul[(x + y * 2) % 32 < 3 ? 5 : (x + y * 2 + 9) % 32 < 1 ? 5 : hash(x >> 1, y >> 1, 4) > .9 ? 3 : 4]),
  });
  const leaf = (ramp, seed) => { const v = voro(144, seed); return mat((x, y) => { const c = v(x, y); return ramp[clamp(c.e < .9 ? 0 : c.ox + c.oy * 1.5 < -1.6 ? 3 : c.ox + c.oy > 1.8 ? 1 : 2, 0, 5)]; }); };
  TEX.hojas = leaf(R.hierba, 51); TEX.hojas_pino = leaf(['#122a33', '#1d4a4a', '#2c6a5a', '#47916a'], 52);
  const bark = T16(p => { p.rect(0, 0, 16, 16, R.madera[2]); for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) { const k = (x + (Math.sin(y / 16 * 6.283) * 1.2 | 0) + 16) % 5; if (k === 0) p.px(x, y, R.madera[1]); if (k === 1 && hash(x, y, 2) > .3) p.px(x, y, R.madera[3]); } });
  TEX.tronco = bark;
  TEX.tablas = T16(p => { for (let j = 0; j < 4; j++) { p.rect(0, j * 4, 16, 4, R.madera[3]); p.rect(0, j * 4, 16, 1, R.madera[4]); p.rect(0, j * 4 + 3, 16, 1, R.madera[1]); const x = [4, 12, 7, 14][j]; p.rect(x, j * 4, 1, 4, R.madera[1]); p.px(x + 1, j * 4 + 1, R.madera[5]); p.rect((x + 5) % 13, j * 4 + 2, 3, 1, R.madera[2]); } });
  TEX.ladrillo = T16(p => { p.rect(0, 0, 16, 16, R.tierra[4]); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const x = i * 8 + (j & 1) * 4, t = hash(i & 1, j, 5) > .5 ? 1 : 0; p.rect(x, j * 4, 7, 3, R.rojo[2 - t]); p.rect(x, j * 4, 7, 1, R.rojo[3]); p.px(x + 6, j * 4 + 2, R.rojo[1]); } });
  TEX.vidrio = T16(p => { for (let i = 0; i < 16; i++) p.px(i, 0, R.cian[4]).px(0, i, R.cian[4]).px(i, 15, R.cian[1]).px(15, i, R.cian[1]); p.line(3, 7, 7, 3, R.cian[5]).line(4, 9, 9, 4, R.cian[4]).line(9, 12, 12, 9, R.cian[4]); });
  TEX.mesa = T16(p => { p.blit(TEX.tablas, 0, 0); p.rect(0, 0, 16, 4, R.madera[4]); p.rect(0, 0, 16, 1, R.madera[5]); p.rect(0, 4, 16, 1, R.madera[0]); p.rect(0, 5, 2, 11, R.madera[1]).rect(14, 5, 2, 11, R.madera[1]); p.rect(4, 6, 1, 7, R.madera[1]).rect(3, 6, 4, 2, R.piedra[4]); p.line(9, 13, 13, 7, R.piedra[4]).line(9, 14, 10, 12, R.rojo[3], 2); });
  TEX.horno = T16(p => { p.blit(TEX.adoquin, 0, 0); p.rect(3, 6, 10, 8, R.gris[1]).rect(4, 5, 8, 1, R.gris[1]); p.rect(4, 7, 8, 6, R.rojo[1]); p.rect(5, 9, 6, 4, R.oro[2]).rect(6, 10, 4, 3, R.oro[3]).rect(7, 11, 2, 2, R.oro[5]).px(5, 8, R.oro[2]).px(9, 8, R.oro[2]); p.rect(3, 14, 10, 1, R.piedra[5]); });
  TEX.lampara = T16(p => { p.rect(0, 0, 16, 16, R.madera[1]).rect(1, 1, 14, 14, R.madera[3]).rect(2, 2, 12, 12, R.oro[2]).rect(3, 3, 10, 10, R.oro[3]).rect(5, 5, 6, 6, R.oro[4]).rect(6, 6, 3, 3, R.oro[5]); p.rect(7, 1, 2, 14, R.madera[2]).rect(1, 7, 14, 2, R.madera[2]).rect(7, 7, 2, 2, R.madera[4]); });
  TEX.dinamita = T16(p => { p.rect(0, 0, 16, 16, R.rojo[2]); for (let i = 0; i < 4; i++) p.rect(i * 4, 0, 1, 16, R.rojo[4]).rect(i * 4 + 3, 0, 1, 16, R.rojo[1]); p.rect(0, 5, 16, 6, R.hueso[4]).rect(0, 10, 16, 1, R.hueso[2]); p.rect(3, 6, 2, 3, R.gris[1]).rect(7, 6, 2, 3, R.gris[1]).rect(11, 6, 2, 3, R.gris[1]).px(5, 7, R.gris[1]).px(9, 8, R.gris[1]); });
  TEX.cactus = T16(p => { p.rect(2, 0, 12, 16, R.hierba[2]).rect(2, 0, 2, 16, R.hierba[1]).rect(12, 0, 2, 16, R.hierba[1]).rect(5, 0, 2, 16, R.hierba[3]).rect(9, 0, 1, 16, R.hierba[1]); for (let y = 2; y < 16; y += 5) p.px(1, y, R.hueso[4]).px(14, y + 2, R.hueso[4]).px(7, y + 1, R.hueso[5]).px(10, y - 1, R.hueso[5]); });
  TEX.escalera = T16(p => { p.rect(2, 0, 2, 16, R.madera[3]).rect(12, 0, 2, 16, R.madera[3]).rect(2, 0, 1, 16, R.madera[4]).rect(13, 0, 1, 16, R.madera[1]); for (let y = 2; y < 16; y += 5) p.rect(3, y, 10, 1, R.madera[5]).rect(3, y + 1, 10, 1, R.madera[2]); });
  TEX.plataforma = T16(p => { p.rect(0, 0, 16, 1, R.madera[5]).rect(0, 1, 16, 2, R.madera[3]).rect(0, 3, 16, 1, R.madera[1]).rect(2, 4, 2, 2, R.madera[1]).rect(12, 4, 2, 2, R.madera[1]).rect(8, 0, 1, 4, R.madera[1]); });
  TEX.puerta = T16(p => { p.rect(5, 0, 6, 16, R.madera[3]).rect(5, 0, 1, 16, R.madera[5]).rect(10, 0, 1, 16, R.madera[1]).rect(7, 2, 2, 5, R.madera[2]).rect(7, 9, 2, 5, R.madera[2]).px(9, 8, R.oro[3]); });
  TEX.arena_almas = T16(p => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p.px(x, y, R.madera[hash(x, y, 91) > .8 ? 2 : hash(x >> 1, y >> 1, 92) > .6 ? 0 : 1]); for (const [x, y] of [[3, 3], [10, 8], [4, 11]]) p.rect(x, y, 1, 2, R.gris[0]).rect(x + 2, y, 1, 2, R.gris[0]).rect(x, y + 3, 3, 1, R.gris[0]); });
  TEX.calavera_umbria = T16(p => { p.rect(0, 0, 16, 16, R.gris[2]).rect(0, 0, 16, 2, R.gris[4]).rect(0, 0, 1, 16, R.gris[3]).rect(15, 1, 1, 15, R.gris[1]).rect(2, 6, 5, 4, R.gris[0]).rect(9, 6, 5, 4, R.gris[0]).rect(3, 7, 2, 2, R.morado[4]).rect(10, 7, 2, 2, R.morado[4]).rect(7, 10, 2, 2, R.gris[1]).rect(1, 13, 14, 3, R.gris[1]); for (let i = 2; i < 14; i += 3) p.rect(i, 13, 2, 2, R.hueso[4]); });
  TEX.bloque_comandos = T16(p => { p.rect(0, 0, 16, 16, R.oro[2]).rect(0, 0, 16, 1, R.oro[4]).rect(0, 0, 1, 16, R.oro[3]).rect(15, 1, 1, 15, R.oro[1]).rect(1, 15, 15, 1, R.oro[1]).rect(3, 3, 10, 10, R.hueso[5]).rect(3, 12, 10, 1, R.hueso[3]).rect(12, 3, 1, 10, R.hueso[3]).rect(4, 5, 2, 2, R.morado[3]).rect(8, 4, 2, 2, R.gris[1]).rect(9, 8, 2, 2, R.hierba[4]).rect(5, 9, 2, 2, R.morado[4]).rect(7, 7, 1, 1, R.gris[0]); });
  TEX.cofre = T16(p => { p.rect(1, 3, 14, 13, R.madera[2]).rect(2, 4, 12, 4, R.madera[4]).rect(2, 4, 12, 1, R.madera[5]).rect(2, 9, 12, 6, R.madera[3]).rect(2, 14, 12, 1, R.madera[1]).rect(1, 8, 14, 1, R.madera[0]); for (const x of [3, 12]) p.rect(x, 4, 1, 11, R.madera[1]); p.rect(7, 7, 2, 4, R.oro[3]).px(7, 7, R.oro[5]).px(8, 10, R.oro[1]); });
  const manta = (p, x, w) => p.rect(x, 8, w, 4, R.rojo[3]).rect(x, 8, w, 1, R.rojo[4]).rect(x, 11, w, 1, R.rojo[1]);
  TEX.cargador = T16(TEX_CARG);
  TEX.cama = T16(p => { p.rect(0, 4, 2, 12, R.madera[3]).rect(0, 4, 1, 12, R.madera[4]).rect(2, 12, 14, 2, R.madera[2]).rect(2, 12, 14, 1, R.madera[3]); manta(p, 9, 7); p.rect(2, 8, 7, 4, R.hueso[4]).rect(3, 7, 5, 2, R.hueso[5]).rect(2, 11, 7, 1, R.hueso[2]); });
  TEX.cama_pie = T16(p => { p.rect(0, 12, 14, 2, R.madera[2]).rect(0, 12, 14, 1, R.madera[3]).rect(14, 7, 2, 9, R.madera[3]).rect(15, 7, 1, 9, R.madera[1]); manta(p, 0, 14); });
  TEX.puerta_abierta = T16(p => { p.rect(0, 0, 3, 16, R.madera[2]).rect(0, 0, 1, 16, R.madera[4]).px(2, 8, R.oro[3]); });
  const flor = (c1, c2, c3) => T16(p => { p.rect(7, 9, 1, 7, R.hierba[3]).rect(8, 11, 1, 5, R.hierba[1]).line(4, 12, 7, 14, R.hierba[3]).line(11, 11, 8, 14, R.hierba[2]); p.rect(5, 4, 6, 4, c1).rect(6, 3, 4, 6, c1).rect(5, 4, 3, 2, c2).rect(6, 3, 2, 1, c2).rect(7, 5, 2, 2, c3); });
  TEX.flor_roja = flor(R.rojo[3], R.rojo[4], R.oro[4]); TEX.flor_azul = flor(R.azul[3], R.azul[4], R.oro[3]);
  TEX.seta = T16(p => { p.rect(7, 10, 3, 6, R.hueso[4]).rect(9, 10, 1, 6, R.hueso[2]); p.rect(4, 7, 9, 3, R.rojo[3]).rect(5, 5, 7, 2, R.rojo[3]).rect(5, 5, 3, 1, R.rojo[4]).rect(4, 9, 9, 1, R.rojo[1]).px(6, 7, '#ffffff').px(10, 6, '#ffffff').px(11, 8, '#ffffff').px(7, 7, '#ffffff'); });
  TEX.arbusto = T16(p => { p.line(8, 15, 4, 6, R.madera[2]).line(8, 15, 12, 5, R.madera[3]).line(8, 12, 8, 4, R.madera[3]).line(6, 10, 2, 9, R.madera[2]).line(10, 9, 14, 9, R.madera[2]); });
  TEX.antorcha = [0, 1, 2, 3].map(f => T16(p => { p.rect(7, 8, 2, 8, R.madera[3]).rect(8, 8, 1, 8, R.madera[1]); const h = [5, 6, 4, 5][f], dx = [0, 1, 0, -1][f]; p.rect(6, 9 - h, 4, h, R.oro[2]).rect(7 + dx, 8 - h, 2, 2, R.oro[2]).rect(7, 9 - h + 2, 2, h - 2, R.oro[4]).px(7 + dx, 7 - h, R.rojo[4]).px(7, 7, R.oro[5]).px(8, 7, R.oro[5]); }));
  TEX.pasto = [0, 1, 2, 3].map(f => T16(p => { const s = [0, 1, 1, 0][f]; [[3, 7, -2], [5, 5, 0], [8, 6, 1], [10, 4, 0], [12, 7, 2]].forEach(([x, y, l], i) => p.line(x, 15, x + l + s, y + 1, R.hierba[2 + (i & 1)]).px(x + l + s, y, R.hierba[4])); }));
  const vaiven = f => [0, 1, 1, 0].map(s => T16(p => f(p, s))), H1 = R.hierba, H2 = ['#122a33', '#1d4a4a', '#2c6a5a', '#47916a', '#7fbf86'];
  TEX.brote = vaiven((p, s) => { p.rect(7, 10, 2, 6, R.madera[3]).rect(8, 10, 1, 6, R.madera[1]); p.rect(3 + s, 7, 4, 3, H1[3]).rect(3 + s, 7, 3, 1, H1[4]).rect(4 + s, 10, 3, 1, H1[1]); p.rect(9 + s, 5, 4, 3, H1[3]).rect(10 + s, 5, 3, 1, H1[4]).rect(9 + s, 8, 3, 1, H1[1]); p.rect(7 + s, 5, 2, 5, H1[2]).px(7 + s, 4, H1[4]); });
  TEX.brote_pino = vaiven((p, s) => { p.rect(7, 12, 2, 4, R.madera[2]); [[7 + s, 4, 2], [6 + s, 6, 4], [5, 9, 6]].forEach(([x, y, w]) => p.rect(x, y, w, 3, H2[2]).rect(x, y, w >> 1, 1, H2[4]).rect(x, y + 2, w, 1, H2[1])); });
  TEX.arbolito = vaiven((p, s) => { p.rect(7, 8, 3, 8, R.madera[3]).rect(9, 8, 1, 8, R.madera[1]).rect(7, 8, 1, 8, R.madera[4]); p.rect(2 + s, 2, 11, 7, H1[2]).rect(4 + s, 0, 7, 10, H1[2]).rect(3 + s, 2, 6, 3, H1[3]).rect(5 + s, 1, 4, 1, H1[4]).rect(3 + s, 3, 2, 1, H1[4]).rect(5 + s, 8, 7, 1, H1[1]).rect(9 + s, 5, 3, 2, H1[1]).px(6 + s, 6, H1[4]); });
  TEX.arbolito_pino = vaiven((p, s) => { p.rect(7, 12, 2, 4, R.madera[2]).rect(8, 12, 1, 4, R.madera[1]); [[7 + s, 0, 2], [5 + s, 2, 6], [4, 5, 8], [2, 9, 12]].forEach(([x, y, w]) => p.rect(x, y, w, 4, H2[2]).rect(x, y, w >> 1, 1, H2[4]).rect(x, y + 3, w, 1, H2[1])); });
  TEX.pasto_nieve = TEX.pasto.map(t => t.map(c => c === hexInt(R.hierba[4]) ? hexInt(R.nieve[4]) : mixInt(c, hexInt(R.nieve[2]), .45)));
}

/* ---------- Iconos de objetos ---------- */
const mano = art(`
..HH
.Hh.
Hh..`, { H: R.madera[4], h: R.madera[2] });
function toolIcon(kind, m) {
  return T16(p => {
    const L = m[4], M = m[3], D = m[1], K = R.gris[0];
    if (kind !== 'espada') { p.line(3, 13, 11, 5, R.madera[2], 2).line(3, 13, 11, 5, R.madera[4]); }
    if (kind === 'pico') { p.line(5, 3, 10, 3, M, 2).line(12, 6, 12, 10, M, 2).rect(9, 3, 4, 4, M).line(4, 3, 9, 2, L).px(12, 11, L).px(12, 12, D).px(13, 10, D).line(13, 6, 13, 9, D).px(11, 4, L).line(5, 4, 8, 4, D); }
    if (kind === 'hacha') { p.rect(7, 2, 5, 5, M).rect(6, 3, 2, 5, M).rect(9, 2, 5, 3, M).line(6, 2, 10, 1, L).line(5, 3, 5, 7, L).rect(7, 7, 2, 1, D).line(9, 7, 13, 5, D); p.line(8, 8, 12, 4, R.madera[4]); }
    if (kind === 'espada') { p.line(6, 9, 13, 2, M, 3).line(6, 8, 13, 1, L).line(7, 10, 14, 3, D).px(14, 1, L); p.line(4, 7, 8, 11, R.oro[2], 2).line(4, 7, 7, 10, R.oro[3]); p.line(2, 13, 5, 10, R.madera[2], 2).px(2, 13, R.oro[3]).px(1, 14, R.oro[2]); }
    if (kind === 'arco') { p.line(3, 3, 9, 3, R.madera[3], 2).line(9, 3, 13, 7, R.madera[4], 2).line(13, 7, 13, 13, R.madera[3], 2); p.line(3, 4, 12, 13, R.hueso[4]); }
    p.outline(K);
  });
}
function buildIcons() {
  const I = (k, f) => { ICON[k] = T16(p => { f(p); p.outline(R.gris[0]); }); };
  I('cargador', TEX_CARG); I('cama', p => p.rect(1, 4, 2, 9, R.madera[3]).rect(13, 6, 2, 7, R.madera[2]).rect(3, 10, 10, 2, R.madera[2]).rect(3, 7, 10, 3, R.rojo[3]).rect(3, 7, 10, 1, R.rojo[4]).rect(3, 6, 4, 3, R.hueso[5]).rect(3, 9, 4, 1, R.hueso[2]));
  I('palo', p => p.line(4, 12, 11, 4, R.madera[2], 2).line(4, 12, 11, 4, R.madera[4]));
  const lump = (k, r) => I(k, p => { p.ball(8, 8.5, 5.5, 5, r, { lo: 1 }).px(5, 5, r[r.length - 1]).line(8, 11, 11, 8, r[1]).line(5, 9, 7, 7, r[Math.min(4, r.length - 1)]); });
  lump('carbon', ['#12121a', '#1b1b27', '#2b2c3a', '#44475a', '#7b7f94']); lump('hierro', R.piel); lump('oro', R.oro);
  const ing = (k, r) => I(k, p => { for (let i = 0; i < 5; i++) p.rect(3 + i * .7 | 0, 10 - i, 9, 1, r[3]); p.rect(2, 9, 10, 4, r[2]).rect(2, 9, 10, 1, r[4]).rect(12, 7, 2, 5, r[1]).rect(5, 5, 9, 1, r[5]).rect(2, 12, 10, 1, r[1]); });
  ing('lingote_hierro', R.hueso); ing('lingote_oro', R.oro);
  const gem = (k, r) => I(k, p => { p.rect(5, 3, 6, 1, r[4]).rect(4, 4, 8, 2, r[3]).rect(3, 6, 10, 2, r[2]); for (let i = 0; i < 5; i++) p.rect(3 + i, 8 + i, 10 - i * 2, 1, r[i < 2 ? 2 : 1]); p.line(6, 3, 5, 7, r[5]).line(5, 7, 7, 12, r[4]).line(10, 4, 11, 7, r[4]).px(6, 5, '#ffffff'); });
  gem('cristal', R.cian); gem('amatista', R.morado.slice(1));
  const apple = (k, r) => I(k, p => { p.ball(6, 9, 4, 4.5, r).ball(10, 9, 4, 4.5, r).rect(6, 7, 4, 6, r[2]).px(5, 7, r[5]).px(4, 8, r[4]); p.rect(8, 3, 1, 4, R.madera[2]).rect(9, 3, 3, 2, R.hierba[3]).px(11, 3, R.hierba[4]); });
  apple('manzana', R.rojo); apple('manzana_dorada', R.oro);
  const meat = (k, r) => I(k, p => { p.ball(9, 7, 5, 4.5, r).rect(3, 11, 3, 2, R.hueso[4]).rect(2, 12, 2, 2, R.hueso[4]).px(5, 10, R.hueso[3]).px(7, 5, r[5]).line(9, 8, 11, 6, r[4]); });
  meat('carne', R.rosa); meat('carne_asada', R.madera);
  I('lana', p => p.ball(6, 7, 3.5, 3.5, R.hueso, { lo: 2 }).ball(10, 7, 3.5, 3.5, R.hueso, { lo: 2 }).ball(8, 10, 5, 3.5, R.hueso, { lo: 2 }));
  I('pluma', p => p.line(4, 13, 12, 3, R.hueso[3], 3).line(4, 12, 12, 2, R.hueso[5]).line(3, 14, 11, 5, R.hueso[2]));
  I('hueso', p => p.line(5, 11, 11, 5, R.hueso[4], 2).rect(3, 10, 2, 2, R.hueso[4]).rect(5, 12, 2, 2, R.hueso[4]).rect(10, 3, 2, 2, R.hueso[5]).rect(12, 5, 2, 2, R.hueso[4]));
  I('gel', p => p.ball(8, 9, 5.5, 4.5, R.cian, { lo: 1 }).rect(5, 6, 2, 2, R.cian[5]).px(10, 11, R.cian[4]));
  I('flecha', p => p.line(4, 12, 12, 4, R.madera[4]).rect(11, 3, 3, 1, R.piedra[5]).rect(13, 3, 1, 3, R.piedra[4]).line(3, 11, 5, 13, R.hueso[4], 1).line(2, 12, 4, 14, R.rojo[3], 1));
  I('bomba_formidable', p => { p.rect(2, 3, 12, 11, R.morado[3]); for (let i = 0; i < 4; i++) p.rect(3 + i * 3, 3, 1, 11, R.morado[1]); p.rect(2, 2, 12, 2, R.morado[5]).rect(4, 2, 2, 1, R.rojo[3]).rect(9, 2, 2, 1, R.cian[3]).rect(6, 6, 2, 6, '#ffffff').rect(6, 6, 5, 2, '#ffffff').rect(6, 9, 4, 1, '#ffffff'); });
  I('amuleto_umbrio', p => { p.line(4, 2, 8, 5, R.oro[2]).line(12, 2, 8, 5, R.oro[3]); p.ball(8, 10, 4.5, 4.5, R.morado, { lo: 1, hi: 4 }).rect(6, 9, 4, 3, R.morado[0]).rect(7, 9, 2, 2, R.morado[5]).px(7, 9, '#ffffff'); });
  I('nucleo_umbrio', p => { p.rect(3, 3, 10, 10, R.oro[2]).rect(3, 3, 10, 1, R.oro[4]).rect(12, 4, 1, 9, R.oro[1]).rect(5, 5, 6, 6, R.hueso[5]).rect(6, 6, 2, 2, R.rojo[3]).rect(8, 8, 2, 2, '#27c25b').rect(9, 5, 2, 2, R.azul[2]).rect(5, 9, 2, 2, R.azul[3]); });
  const mats = { madera: R.madera, piedra: R.piedra, hierro: R.hueso, cristal: R.cian, umbria: R.morado.slice(1) };
  for (const m in mats) { for (const t of ['pico', 'hacha', 'espada']) ICON[t + '_' + m] = toolIcon(t, mats[m]); }
  ICON.arco = toolIcon('arco', R.madera);
  I('cuero', p => p.rect(4, 3, 8, 10, R.madera[3]).rect(2, 4, 12, 3, R.madera[3]).rect(3, 11, 3, 3, R.madera[3]).rect(10, 11, 3, 3, R.madera[3]).rect(4, 3, 8, 1, R.madera[5]).rect(2, 4, 2, 1, R.madera[5]).rect(11, 6, 1, 6, R.madera[1]).px(6, 7, R.madera[4]).px(8, 9, R.madera[4]).px(7, 11, R.madera[1]));
  for (const m in ARMAD) { const r = MATARM[ARMAD[m][0]];
    I('casco_' + m, p => p.rect(4, 3, 8, 2, r[3]).rect(3, 5, 10, 6, r[3]).rect(3, 11, 3, 2, r[2]).rect(10, 11, 3, 2, r[1]).rect(6, 8, 4, 5, null).rect(5, 3, 5, 1, r[5]).rect(3, 5, 1, 5, r[4]).rect(12, 5, 1, 6, r[1]).rect(5, 7, 6, 1, r[1]));
    I('peto_' + m, p => p.rect(1, 3, 14, 4, r[3]).rect(4, 5, 8, 9, r[3]).rect(6, 3, 4, 2, null).rect(1, 3, 4, 1, r[5]).rect(11, 3, 4, 1, r[4]).rect(1, 6, 3, 1, r[1]).rect(12, 6, 3, 1, r[1]).rect(4, 6, 1, 7, r[4]).rect(11, 7, 1, 7, r[1]).rect(7, 7, 1, 6, r[2]).rect(5, 10, 6, 1, r[2]));
    I('pantalon_' + m, p => p.rect(3, 2, 10, 4, r[3]).rect(3, 6, 4, 8, r[3]).rect(9, 6, 4, 8, r[3]).rect(3, 2, 10, 1, r[5]).rect(3, 3, 1, 10, r[4]).rect(6, 7, 1, 7, r[1]).rect(12, 4, 1, 10, r[1]).rect(7, 3, 2, 1, r[1]));
    I('botas_' + m, p => { for (const x of [2, 9]) p.rect(x, 5, 4, 8, r[3]).rect(x, 10, 6, 3, r[3]).rect(x, 5, 4, 1, r[5]).rect(x, 6, 1, 5, r[4]).rect(x, 12, 6, 1, r[1]).rect(x + 3, 7, 1, 3, r[2]); });
  }
  /* cubos: icono de bloque con luz arriba y sombra a la derecha */
}
function blockIcon(tex) {
  const p = new Pix(16, 16); for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) { let c = tex.get(x + 1, y + 1); if (c < 0) continue; if (y < 1 || x < 1) c = mixInt(c, 0xffffff, .28); if (y > 12 || x > 12) c = mixInt(c, 0x12121a, .4); p.px(x + 1, y + 1, c); }
  p.px(1, 1, null).px(14, 1, null).px(1, 14, null).px(14, 14, null); return p.outline(R.gris[0]);
}

/* ---------- Humanoides: esqueleto de piezas, animado cuadro a cuadro ---------- */
const HEAD = `
....eeeeeee.....
..eefffffeeee...
.eeffggffeeeee..
.effggffeeeeee..
eeffffeeeeeeeed.
eefffeeseeseeed.
deeeesssseessed.
deessssssssssd..
deesskWsskWss...
.desskksskkss...
.ddsskksskkss...
..dtsssssssst...
...tsssmmsst....
....tttsstt.....`;
const SKIN = {
  heroe: { piel: R.piel, pelo: ['#33201f', '#543127', '#784a30', '#9d683d'], camisa: R.rojo, pant: R.azul, bota: ['#33201f', '#543127', '#784a30'], ojo: '#12121a' },
  zombi: { piel: ['#1c3b33', '#2f5c43', '#4f8a4f', '#7fb35c', '#a9cf74', '#d0e693'], pelo: ['#16241f', '#22382c', '#2f5039', '#3f6a45'], camisa: ['#1d2438', '#293a52', '#3d5a72', '#557d8d', '#7ba3a5', '#a9c9bd'], pant: ['#241a35', '#37284d', '#4d3b66', '#66517d', '#8068a0', '#9d86b8'], bota: ['#1b1b27', '#2b2c3a', '#3a3b49'], ojo: '#e23b3b' },
  hueso: { piel: R.hueso, pelo: ['#6a6478', '#9c98a4', '#c9c8c8', '#ebeae0'], camisa: R.hueso, pant: R.hueso, bota: ['#6a6478', '#9c98a4', '#c9c8c8'], ojo: '#12121a', thin: 1 },
};
/* colores de cada material de armadura, por su letra */
const MATARM = { c: R.madera, o: R.oro, h: R.hueso, d: R.cian, u: R.morado.slice(1) };
const SHIRTS = [['#3a0f26', '#a81c34', '#e0333a', '#f8604f', '#ff9478', '#ffc4a8'], R.azul, R.hierba, R.morado.slice(1), R.oro, R.cian, R.rosa, R.hueso];
/* aspecto: un número con camisa + 8·pelo + 64·piel + 512·pantalón; 0 es el personaje de siempre */
const PELOS = ['#6b3f26', '#3a3a3a', '#ffdf5a', '#c8401e', '#c2c3c7', '#29adff', '#00c832', '#ff77a8'], PIELES = ['#ffcca8', '#e0a060', '#ab5236', '#6b3f26', '#5fb03c', '#29adff', '#c2c3c7', '#ffffff'], PANTS = ['#5a6ee1', '#1d2b53', '#1c1c1c', '#008751', '#ab5236', '#ff0000', '#9e9e9e', '#ffffff'];
const aspecto = n => [n & 7, n >> 3 & 7, n >> 6 & 7, n >> 9 & 7], rampa = (c, n) => Array.from({ length: n }, (_, i) => { const t = (i - (n >> 1)) / n; return mix(c, t < 0 ? '#000000' : '#ffffff', Math.abs(t)); });
const SHIRTN = ['Rojo', 'Azul', 'Verde', 'Morado', 'Dorado', 'Turquesa', 'Rosa', 'Blanco'];
/* pose: patas (pie delantero/trasero), brazos (ángulos), balanceo del cuerpo */
function humanoid(sk, pose, held) {
  const p = new Pix(56, 48), cx = 28, gy = 43, b = pose.bob || 0, pi = sk.piel, s = sk.camisa, t = sk.pant, thin = sk.thin;
  const hip = gy - 9 + b, sh = hip - 7;
  const leg = (hx, f, back) => { const fx = Math.round(hx + f[0]), fy = gy - Math.round(f[1]), k = back ? 1 : 2; const mx = Math.round((hx + fx) / 2 + (f[1] > 0 ? 1 : 0)), my = Math.round((hip + fy) / 2); p.line(hx, hip, mx, my, t[k], thin ? 1 : 3).line(mx, my, fx, fy - 2, t[k], thin ? 1 : 3); if (!back && !thin) p.line(hx - 1, hip, mx - 1, my, t[3]); p.rect(fx - 1, fy - 2, 4, 2, sk.bota[back ? 0 : 1]).rect(fx - 1, fy - 2, 2, 1, sk.bota[back ? 1 : 2]); };
  const arm = (ax, ay, a, back) => {
    const L = 8, dx = Math.sin(a), dy = Math.cos(a), hx = ax + dx * L, hy = ay + dy * L; if (!back && held) { const q = held.tool ? [3, 12] : [8, 13]; p.rot(held.pix, q[0], q[1], hx, hy, held.tool ? a * -1 + Math.PI * .75 - .25 + (held.bow ? -.9 : 0) + (held.rest ? -1.15 : 0) : 0); }
    p.line(ax, ay, ax + dx * 6, ay + dy * 6, s[back ? 1 : 2], thin ? 1 : 3); if (!back && !thin) p.line(ax - 1, ay, ax - 1 + dx * 5, ay + dy * 5, s[3]);
    p.rect(Math.round(hx - 1), Math.round(hy - 1), thin ? 2 : 3, thin ? 2 : 3, pi[back ? 2 : 3]); if (!back) p.px(Math.round(hx - 1), Math.round(hy - 1), pi[4]);
  };
  arm(cx + 3, sh + 1, pose.ab, true); leg(cx + 2, pose.fb, true); leg(cx - 1, pose.ff, false);
  if (thin) { p.rect(cx, sh, 2, 8, pi[3]); for (let i = 0; i < 3; i++) p.rect(cx - 3, sh + i * 2 + 1, 8, 1, pi[i === 0 ? 4 : 3]).px(cx + 4, sh + i * 2 + 1, pi[1]); p.rect(cx - 2, hip, 6, 2, pi[2]); }
  else {
    p.rect(cx - 4, sh, 9, 8, s[2]).rect(cx - 4, sh, 2, 7, s[3]).rect(cx + 3, sh + 1, 2, 7, s[1]).rect(cx - 4, hip, 9, 2, t[1]).rect(cx - 3, hip, 5, 1, t[3]);
    p.rect(cx - 1, sh, 5, 1, pi[2]).rect(cx, sh + 1, 3, 1, pi[3]).px(cx + 1, sh + 2, pi[3]).px(cx - 3, sh, s[4]).px(cx - 2, sh + 5, s[1]).px(cx - 1, sh + 6, s[1]);
  }
  const hd = art(HEAD, { d: sk.pelo[0], e: sk.pelo[1], f: sk.pelo[2], g: sk.pelo[3], s: pi[3], t: pi[2], k: pose.blink ? pi[1] : sk.ojo, W: pose.blink ? pi[3] : '#ffffff', m: pose.mouth ? pi[0] : pi[2] });
  if (thin) { hd.map((c) => c); }
  const hx = cx - 8 + (pose.lean || 0), hy = sh - 13 + (pose.head || 0); p.blit(hd, hx, hy);
  if (sk.ar && sk.ar[0]) { const r = sk.ar[0]; p.rect(hx + 2, hy + 5, 12, 1, r[1]).rect(hx + 2, hy + 4, 12, 1, r[5]).rect(hx + 2, hy + 6, 2, 5, r[2]).rect(hx + 7, hy, 2, 4, r[2]); }
  if (sk.ar && sk.ar[1]) { const r = sk.ar[1]; p.rect(cx - 4, sh, 9, 1, r[5]).rect(cx, sh + 1, 1, 6, r[1]).rect(cx - 3, sh + 4, 7, 1, r[1]); }
  arm(cx - 3, sh + 1, pose.af, false);
  return p.outline(sk === SKIN.hueso ? R.gris[1] : '#1a1220');
}
const ANIM = {
  quieto: Array.from({ length: 8 }, (_, i) => ({ ff: [-1, 0], fb: [1, 0], af: -.12 + Math.sin(i / 8 * 6.283) * .06, ab: .18, bob: 0, head: i > 1 && i < 6 ? 1 : 0, blink: i === 7 })),
  andar: Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.283; return { ff: [Math.cos(a) * 5, Math.max(0, -Math.sin(a)) * 4], fb: [-Math.cos(a) * 5, Math.max(0, Math.sin(a)) * 4], af: -Math.cos(a) * .85, ab: Math.cos(a) * .85, bob: [0, 1, 0, -1][i % 4], head: [0, 0, 1, 0][i % 4], lean: 1 }; }),
  saltar: [{ ff: [3, 4], fb: [-3, 1], af: -.7, ab: 2.3, bob: -1, lean: 1 }, { ff: [3, 3], fb: [-4, 0], af: -.9, ab: 2.1, bob: -1, lean: 1 }],
  caer: [{ ff: [2, 2], fb: [-3, 3], af: -2.2, ab: 2.5, bob: 0, head: -1 }, { ff: [3, 1], fb: [-2, 4], af: -2.5, ab: 2.7, bob: 0, head: -1 }],
  dormir: [{ ff: [-1, 0], fb: [1, 0], af: 0, ab: 0, blink: 1 }],
  trepar: [0, 1, 2, 3].map(i => ({ ff: [-1, i < 2 ? 3 : 0], fb: [1, i < 2 ? 0 : 3], af: [2.9, 2.5, 2.1, 2.5][i], ab: [2.1, 2.5, 2.9, 2.5][i] })),
};
const SWING = [2.9, 2.6, 1.9, 1.1, .5, .2];
const heroCache = new Map();
/* Devuelve el lienzo de un humanoide. swing: -1 o cuadro 0..5; aim: ángulo fijo del brazo */
function heroFrame(skin, shirt, anim, f, swing, heldKey, tint, aim, ar = '') {
  const k = skin + shirt + anim + f + '|' + swing + '|' + heldKey + '|' + (tint || '') + '|' + (aim === undefined ? '' : aim) + '|' + ar;
  let c = heroCache.get(k); if (c) return c; if (heroCache.size > 1500) heroCache.clear();
  const sk = Object.assign({}, SKIN[skin]); if (skin === 'heroe') { const [a, b, c, d] = aspecto(shirt); sk.camisa = SHIRTS[a] || R.rojo; if (b) sk.pelo = rampa(PELOS[b], 4); if (c) sk.piel = rampa(PIELES[c], 6); if (d) sk.pant = rampa(PANTS[d], 6); sk.col = [PELOS[b], PIELES[c], PANTS[d]]; }
  /* la armadura tiñe la pieza del cuerpo que cubre */
  if (ar) { const [a, b, c, d] = [...ar].map(q => MATARM[q]); sk.ar = [a, b, c, d]; if (a) sk.pelo = [a[1], a[3], a[4], a[5]]; if (b) sk.camisa = b; if (c) sk.pant = c; if (d) sk.bota = [d[1], d[2], d[4]]; }
  if (skin === 'hueso') SKIN.hueso.thin = 1;
  const pose = Object.assign({}, ANIM[anim][f % ANIM[anim].length]); if (swing >= 0) { pose.af = SWING[swing]; pose.lean = swing > 1 ? 2 : 0; } if (heldKey && swing < 0) pose.af = (ITEMS[heldKey].pose === 'tool' ? .75 : 1.3) + pose.af * .22; if (aim !== undefined) pose.af = aim; if (skin === 'zombi' && swing < 0) { pose.af = 1.45 + (pose.af || 0) * .15; pose.ab = 1.6; } if (tint) pose.mouth = 1;
  const it = heldKey && ITEMS[heldKey]; let p = humanoid(sk, pose, it ? { pix: it.heldPix, tool: it.pose === 'tool', bow: it.kind === 'arco', rest: swing < 0 && it.kind !== 'arco' } : null);
  if (tint === 'dolor') p = p.map(v => mixInt(v, 0xff3040, .5)); if (tint === 'blanco') p = p.map(v => mixInt(v, 0xffffff, .75));
  c = p.canvas(); heroCache.set(k, c); return c;
}

/* ---------- Animales y monstruos ---------- */
const MOBART = {};
function buildMobs() {
  const N = 8, seq = f => Array.from({ length: N }, (_, i) => f(i / N * 6.283, i));
  const leg4 = (p, xs, gy, len, a, c, c2, w = 2) => xs.forEach((x, i) => { const ph = a + (i % 2) * 3.14 + (i > 1 ? .8 : 0), dx = Math.round(Math.cos(ph) * 2), up = Math.round(Math.max(0, Math.sin(ph)) * 2), back = i % 2; p.line(x, gy - len, x + dx, gy - 1 - up, back ? c2 : c, w).rect(x + dx - (w >> 1), gy - 1 - up, w + 1, 1, R.gris[1]); });
  const bobOf = (a) => Math.round(Math.sin(a * 2) * .6);
  MOBART.oveja = seq(a => { const p = new Pix(30, 26), b = bobOf(a); leg4(p, [8, 11, 18, 21], 25, 7, a, R.piel[2], R.piel[0]); const w = { lo: 2, dither: .2 }; [[8, 12, 5], [13, 10, 5.5], [18, 11, 5.5], [20, 14, 4.5], [10, 15, 5], [15, 15, 5]].forEach(([x, y, r]) => p.ball(x, y + b, r, r * .9, R.hueso, w)); p.ball(23.5, 9 + b, 3.8, 4, R.piel, { lo: 1 }).rect(20, 5 + b, 6, 2, R.hueso[4]).rect(19, 7 + b, 2, 3, R.piel[1]).rect(24, 8 + b, 2, 2, '#12121a').px(24, 8 + b, '#ffffff').px(26, 11 + b, R.piel[1]); return p.outline('#2a2233'); });
  MOBART.cerdo = seq(a => { const p = new Pix(28, 22), b = bobOf(a); leg4(p, [7, 10, 17, 20], 21, 6, a, R.rosa[2], R.rosa[1]); p.ball(12.5, 11 + b, 9, 6, R.rosa).ball(20, 9 + b, 5, 4.8, R.rosa, { lo: 1 }).rect(17, 3 + b, 3, 3, R.rosa[2]).rect(22, 3 + b, 2, 3, R.rosa[3]).rect(23, 9 + b, 4, 3, R.rosa[4]).px(24, 10 + b, R.rosa[1]).px(26, 10 + b, R.rosa[1]).rect(20, 7 + b, 2, 2, '#12121a').px(20, 7 + b, '#ffffff'); p.px(3, 8 + b, R.rosa[3]).px(2, 7 + b, R.rosa[2]).px(3, 6 + b, R.rosa[2]); return p.outline('#2d1428'); });
  MOBART.gallina = seq(a => { const p = new Pix(20, 20), b = bobOf(a); const dx = Math.round(Math.cos(a) * 2); p.line(9, 14, 9 + dx, 18, R.oro[2]).line(11, 14, 11 - dx, 18, R.oro[1]).rect(8 + dx, 18, 3, 1, R.oro[2]).rect(10 - dx, 18, 3, 1, R.oro[1]); p.ball(9, 11 + b, 6, 4.5, R.hueso, { lo: 2 }).rect(2, 6 + b, 3, 5, R.hueso[4]).rect(1, 5 + b, 2, 3, R.hueso[3]).ball(14, 6 + b, 3, 3.4, R.hueso, { lo: 3 }).rect(16, 6 + b, 3, 1, R.oro[3]).rect(16, 7 + b, 2, 1, R.oro[2]).rect(13, 1 + b, 3, 2, R.rojo[3]).rect(16, 8 + b, 1, 2, R.rojo[3]).px(14, 5 + b, '#12121a'); const w = Math.sin(a) > 0 ? 0 : 1; p.rect(6, 10 + b - w, 5, 3, R.hueso[2]).rect(6, 10 + b - w, 5, 1, R.hueso[4]); return p.outline('#2a2233'); });
  /* babosa: aplastar y estirar */
  MOBART.babosa = seq((a) => { const p = new Pix(26, 24), s = Math.sin(a), h = 8 + s * 2.2, w = 9.5 - s * 1.6, r = ['#12313e', '#1b6a66', '#2f9f7d', '#5fd08a', '#a4f0a0', '#eaffd0']; for (let y = 0; y < 24; y++) for (let x = 0; x < 26; x++) { const u = (x + .5 - 13) / w, v = (y + .5 - 23) / (h * 1.75); if (v < 0 && Math.abs(u) ** 2.4 + Math.abs(v) ** 2 < 1) { const l = 2.6 - v * 1.6 - u * 1.1 - 1 + (bayer(x, y) - .5) * .5; p.px(x, y, r[clamp(Math.floor(l), 1, 4)]); } } const ey = Math.round(23 - h * .85); p.rect(13, ey, 2, 3, '#12313e').rect(18, ey, 2, 3, '#12313e').px(13, ey, '#fff').px(18, ey, '#fff').rect(15, ey + 4, 3, 1, '#12313e'); p.rect(7, Math.round(23 - h * 1.45), 3, 1, r[5]).rect(6, Math.round(23 - h * 1.45) + 1, 1, 2, r[5]); return p.outline('#0d2530'); });
  MOBART.murcielago = seq(a => { const p = new Pix(30, 20), s = Math.sin(a), r = ['#16111f', '#2c2140', '#463563', '#6a5190', '#9379b8', '#c8b2e0']; for (const d of [-1, 1]) for (let i = 0; i < 11; i++) { const y = 9 - Math.sin(i / 10 * 2.2) * 6 * s, l = 5 - (i % 4) - i * .1; p.line(15 + d * (3 + i), y, 15 + d * (3 + i), y + l, r[i % 4 === 0 ? 3 : d < 0 ? 2 : 1]); } p.ball(15, 10, 4, 4.5, r, { lo: 1 }).rect(12, 4, 2, 3, r[2]).rect(17, 4, 2, 3, r[2]).rect(13, 9, 2, 1, '#ffc845').rect(17, 9, 2, 1, '#ffc845').px(14, 13, '#fff').px(17, 13, '#fff'); return p.outline('#0d0916'); });
}
function modFrames(m) { return m.frames.map(texPix).map(p => { const s = m.size || 1, q = new Pix(16 * s, 16 * s); for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) q.d[y * q.w + x] = p.get(x / s | 0, y / s | 0); return q; }); }
