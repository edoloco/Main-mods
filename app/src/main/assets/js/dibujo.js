'use strict';
/* ---------- Estilo DIBUJOS: el juego con el aspecto de los dibujos originales ----------
   Colores planos, píxeles grandes y nada de sombreado. Sustituye sólo la parte visual;
   con el estilo DETALLADO (Opciones) este archivo no cambia nada. */
const ICD = new Map();
function trazo(k, only) { const [w, h, pal, d] = TRAZO[k], p = new Pix(w, h); let i = 0; for (const [, c, n] of d.matchAll(/([a-z.])(\d*)/g)) { const q = +n || 1; if (pal[c] && (!only || only(c, i))) { const v = hexInt(pal[c]); for (let j = 0; j < q; j++) p.d[i + j] = v; } i += q; } return p; }
/* celda a celda, para poder filtrar por posición */
function trazoCeldas(k) { const [w, , , d] = TRAZO[k], o = []; for (const [, c, n] of d.matchAll(/([a-z.])(\d*)/g)) for (let j = +n || 1; j > 0; j--) o.push(c); return { w, c: o }; }
function escala(p, k) { const q = new Pix(p.w * k, p.h * k); for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) q.d[y * q.w + x] = p.d[(y / k | 0) * p.w + (x / k | 0)]; return q; }
const x2 = f => (w, h) => { const p = new Pix(w, h); f(p); return escala(p, 2); };

if (DIBUJO) {
  const P = { negro: '#000000', blanco: '#ffffff', gris: '#c2c3c7', gris2: '#9e9e9e', gris3: '#5f574f', rojo: '#ff0000', naranja: '#ffa300', amarillo: '#ffec27', verde: '#00e436', verde2: '#008751', verde3: '#004a2b', azul: '#29adff', azul2: '#5a6ee1', noche: '#1d2b53', pelo: '#6b3f26', tierra: '#ab5236', tierra2: '#8a3f2a', piel: '#ffcca8', umbra: '#1f1629', morado: '#8c4bc9' };
  BAYER.fill(.5); /* sin tramado */

  /* ----- bloques: 8x8 píxeles grandes ----- */
  const plano = (base, motas) => { const p = new Pix(32, 32); p.rect(0, 0, 32, 32, base); motas.forEach(([c, n, w, h], k) => { for (let i = 0; i < n; i++) { const x = hash(i, k, 31) * 32 | 0, y = hash(i, k, 77) * 32 | 0; for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) p.px((x + a) % 32, (y + b) % 32, c); } }); return escala(p, 2); };
  const mena = (c, l) => { const p = plano(P.gris2, [['#8a8a8a', 26, 2, 1], [P.gris, 14, 1, 1]]), q = new Pix(64, 64); for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) [[1, 1], [5, 2], [2, 5], [5, 6]].forEach(([x, y], i) => { const X = (a * 8 + x) * 2, Y = (b * 8 + y - (hash(a, b, i) > .5 ? 1 : 0)) * 2; q.rect(X, Y, 4, 4, c).rect(X, Y, 2, 2, l); }); return p.blit(q, 0, 0); };
  const D = (s, m) => escala(art(s, m), 2), C = { k: P.negro, w: P.blanco, g: P.gris, e: P.gris2, r: P.rojo, o: P.naranja, y: P.amarillo, v: P.verde, V: P.verde2, b: P.azul, B: P.azul2, t: P.pelo, T: '#4a2a19', m: P.tierra, M: P.tierra2, p: P.morado, c: '#e0a060' };
  const buildTextures0 = buildTextures; buildTextures = () => {
    buildTextures0(); const V8 = '........\n', cu = (a, b) => D(a.trim(), b || C);
    Object.assign(TEX, {
      tierra: plano(P.tierra, [[P.tierra2, 34, 2, 1], ['#c4694a', 16, 1, 1]]), piedra: plano(P.gris2, [['#8a8a8a', 30, 3, 1], [P.gris, 22, 2, 1]]), arena: plano('#ffdf8a', [['#f0c463', 30, 2, 1], ['#fff1c2', 14, 1, 1]]), nieve: plano(P.blanco, [[P.gris, 20, 2, 1]]),
      adoquin: cu('eeegeeee\neeegeeee\ngggggggg\neeeeeege\neeeeeege\ngggggggg\neegeeeee\ngggggggg', { e: P.gris2, g: '#747474' }), carbon_mena: mena(P.negro, P.gris3), hierro_mena: mena('#e0a060', P.piel), oro_mena: mena(P.naranja, P.amarillo), cristal_mena: mena(P.azul, P.blanco), amatista_mena: mena(P.morado, '#bf9ce0'),
      piedra_umbria: plano(P.umbra, [['#2b1240', 34, 3, 2], [P.negro, 16, 1, 1]]), roca_eterna: plano(P.gris3, [[P.negro, 34, 2, 1], [P.gris2, 12, 1, 1]]), arenisca: cu('yyyyyyyy\nyyyyyyyy\nssssssss\nyyyyyyyy\nyyysyyyy\nyyyyyyyy\nssssssss\nyysyyyyy', { y: '#ffdf8a', s: '#e6b85c' }), hielo: plano('#9fdcff', [[P.blanco, 16, 3, 1]]),
      hojas: plano(P.verde2, [[P.verde, 30, 1, 1], ['#006b3f', 40, 2, 1]]), hojas_pino: plano('#006b4a', [['#00a36a', 24, 1, 1], ['#004a36', 40, 2, 1]]),
      tronco: cu('tttTtttt\ntttTtttT\nTtttttTt\nTtttttTt\nttTttttt\nttTtttTt\nttttttTt\ntttTtttt'), tablas: cu('mmmmmmmm\nmmmmmmmM\nMMMMMMMM\nmmmMmmmm\nmmmMmmmm\nMMMMMMMM\nmmmmmmMm\nMMMMMMMM', { m: '#c98a54', M: '#9a6238' }), ladrillo: cu('rrrgrrrr\nrrrgrrrr\ngggggggg\nrrrrrrrg\nrrrrrrrg\ngggggggg\nrrrgrrrr\ngggggggg', { r: '#c0392b', g: P.gris }),
      vidrio: cu('bbbbbbbb\nb..w...b\nb.w....b\nbw.....b\nb.....wb\nb....w.b\nb...w..b\nbbbbbbbb'), mesa: cu('oooooooo\ntttttttt\nccgcccgc\nccgccggg\ncccccccc\ntc....ct\ntc....ct\ntc....ct', { ...C, o: '#e0a060', c: '#9a6238' }), horno: cu('eeeeeeee\neggggggE\neeeeeeee\nekkkkkke\nekrookke\nekroyoke\nekryyoke\neeeeeeee'.replace('E', 'e')),
      lampara: cu('tttttttt\ntyyooyyt\ntywyyyyt\ntoyyyyot\ntoyyyyot\ntyyyyyyt\ntyyooyyt\ntttttttt'), dinamita: cu('rRrrRrrR\nrRrrRrrR\nwwwwwwww\nwkkwkwkw\nwwkwkkkw\nwwwwwwww\nrRrrRrrR\nrRrrRrrR', { ...C, R: '#ca0000' }), cactus: cu('.VvVvVV.\n.VvVvVV.\nwVvVvVV.\n.VvVvVVw\n.VvVvVV.\n.VvVvVV.\nwVvVvVV.\n.VvVvVVw'),
      escalera: cu('.m....m.\n.mmmmmm.\n.m....m.\n.m....m.\n.mmmmmm.\n.m....m.\n.m....m.\n.mmmmmm.'), plataforma: cu('cccccccc\nmmmmmmmm\n.m....m.' + '\n........'.repeat(5)), puerta: cu('..mmmm..\n..mccm..\n..mccm..\n..mmmm..\n..mmym..\n..mccm..\n..mccm..\n..mmmm..'), puerta_abierta: cu('mm......\n'.repeat(8)),
      arena_almas: plano(P.pelo, [['#4a2a19', 34, 2, 1], [P.tierra2, 18, 1, 1]]), calavera_umbria: cu('gggggggg\ngeeeeeeg\ngeeeeeeg\ngkkeekkg\ngkkeekkg\ngeekkeeg\ngkwkwkwg\neeeeeeee', { ...C, g: '#747474', e: '#5f5f5f' }), bloque_comandos: cu('oooooooo\nowwwwwwo\nowkwpwwo\nowwwwvwo\nowwpkwwo\nowvwwpwo\nowwwwwwo\noooooooo'),
      cargador: cu('gggggggg\ngbbbybbg\ngbbyybbg\ngbyyyybg\ngbbyybbg\ngbbybbbg\ngggggggg\n.tt..tt.', { ...C, b: '#1d5fa8' }), cofre: cu('........\n.tttttt.\ntccccccT\ntccccccT\nTTTyyTTT\ntccyyccT\ntccccccT\nTTTTTTTT'), cama: cu('........\n........\nt.......\ntwww....\ntwwwrrrr\ntgggRRRR\ntttttttt\nt.......', { ...C, R: '#ca0000' }), cama_pie: cu('........\n........\n........\n.......t\nrrrrrrrt\nRRRRRRRt\ntttttttt\n.......t', { ...C, R: '#ca0000' }),
      flor_roja: cu('..rr....\n.ryyr...\n.ryyr...\n..rr....\n..V.....\n.VV.V...\n..VV....\n..V.....'), flor_azul: cu('....bb..\n...bwwb.\n...bwwb.\n....bb..\n....V...\n..V.V...\n...VV...\n....V...'), seta: cu(V8.repeat(3) + '..rrrr..\n.rwrrwr.\n.rrrrrr.\n...ww...\n...ww...'), arbusto: cu(V8.repeat(2) + 't..t..t.\n.t.t.t..\n..ttt..t\nt..t.tt.\n.ttttt..\n...t....'),
      antorcha: ['...y....\n..yyo...\n..yoo...', '....y...\n...yy...\n..yoo...', '........\n...yo...\n..yyo...', '..y.....\n..yy....\n...oo...'].map(s => cu(s + '\n...oo...\n...tt...\n...tt...\n...tt...\n...tt...')),
      brote: [0, 1, 1, 0].map(s => cu(V8.repeat(2) + (s ? '.....vv.\n.vv.vvV.\n.vVvV...' : '....vv..\nvv.vvV..\nvVvV....') + '\n...t....\n...t....\n...t....')),
      brote_pino: [0, 1, 1, 0].map(s => cu(V8.repeat(2) + (s ? '....V...\n...VV...' : '...V....\n...VV...') + '\n..VVVV..\n..aVVa..\n.VVVVVV.\n...tt...', { V: '#006b4a', a: '#00a36a', t: P.pelo })),
      arbolito: [0, 1, 1, 0].map(s => cu((s ? '...VVV..\n..VvVVV.\n..VVVvV.\n..VVVVV.' : '..VVV...\n.VvVVV..\n.VVVvV..\n.VVVVV..') + '\n...tV...\n...tT...\n...tT...\n...tT...')),
      arbolito_pino: [0, 1, 1, 0].map(s => cu((s ? '....V...\n...VVV..' : '...V....\n..VVV...') + '\n..aVVV..\n.VVVVVV.\n..VVVa..\n.aVVVVV.\nVVVVVVVV\n...tt...', { V: '#006b4a', a: '#00a36a', t: P.pelo })),
      pasto: [0, 1, 1, 0].map(s => cu(V8.repeat(4) + (s ? '..v..v.v\n.v..v.v.\n.V.vV.V.\n.VVVVVV.' : '.v..v.v.\n.v..v.v.\n.V.vV.V.\n.VVVVVV.'))),
    });
    TEX.pasto_nieve = TEX.pasto.map(t => t.map(c => c === hexInt(P.verde) ? 0xffffff : hexInt(P.gris)));
  };
  liquidTex = k => { const r = k === 'agua' ? [P.azul, '#6fc8ff', '#1c94e6'] : ['#ff6a00', P.amarillo, '#ff2a00']; return [0, 1, 2, 3, 4, 5, 6, 7].map(f => { const p = new Pix(16, 16); p.rect(0, 0, 16, 16, r[0]); for (let i = 0; i < 9; i++) { const x = (hash(i, 1, 5) * 16 + f * 2) % 16 | 0, y = hash(i, 2, 5) * 16 | 0, c = r[1 + (i & 1)]; for (let a = 0; a < 3; a++) p.px((x + a) % 16, y, c); } return escala(p, 2); }); };
  blockIcon = t => { const p = new Pix(16, 16); p.d.forEach((_, i) => { p.d[i] = t.get(i % 16, i / 16 | 0); }); return p; };
  World.prototype.paint = function (g, X, Y) {
    const F = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, op = (a, c) => { const o = BLOCKS[this.get(a, c)]; return o && o.solid && !o.clear; };
    for (let j = 0; j < CHK; j++) for (let i = 0; i < CHK; i++) {
      const x = X + i, y = Y + j, w = BLOCKS[this.gbg(x, y)], b = BLOCKS[this.get(x, y)], dx = i * TS, dy = j * TS; if (w && !this.opaque(x, y)) { this.tile(g, w, x, y, dx, dy); F('rgba(12,8,30,.72)', dx, dy, TS, TS); if (this.opaque(x, y - 1)) F('rgba(0,0,0,.25)', dx, dy, TS, 4); }
      if (!b || b.liquid || b.anim) continue;
      if (b.trunk) { if (!this.solid(x, y + 1)) g.drawImage(b.cvs[0], 4, 0, 8, 16, dx + 4, dy, 8, 16); else g.drawImage(b.cvs[0], 2, 0, 12, 16, dx + 2, dy, 12, 16); continue; }
      this.tile(g, b, x, y, dx, dy); if (b.leaf) { for (const [a, c, ex, ey] of [[-1, -1, 0, 0], [1, -1, 12, 0], [-1, 1, 0, 12], [1, 1, 12, 12]]) { const L = (u, v) => { const o = BLOCKS[this.get(u, v)]; return o && (o.leaf || o.trunk); }; if (!L(x + a, y) && !L(x, y + c)) g.clearRect(dx + ex, dy + ey, 4, 4); } if (b.key === 'hojas' && hash(x, y, 77) > .93) F(P.rojo, dx + 6, dy + 6, 4, 4); continue; }
      if (b.cover && !op(x, y - 1)) { const q = b.cover === 'nieve' ? [P.blanco, P.gris] : [P.verde, P.verde2]; F(q[0], dx, dy, TS, 4); for (let p = 0; p < 8; p++) { const h = hash(x * 8 + p, y, 3); if (h > .35) F(q[1], dx + p * 2, dy + 4, 2, h > .75 ? 4 : 2); } }
    }
  };

  /* ----- cielo de los iconos DÍA y NOCHE ----- */
  [[0, '#101a3a', '#1d2b53', '#1d2b53'], [.2, '#101a3a', '#1d2b53', '#3a3a78'], [.26, '#5a6ee1', '#ff9d7a', '#ffcc7a'], [.33, '#29adff', '#29adff', '#6cc8ff'], [.66, '#29adff', '#29adff', '#6cc8ff'], [.74, '#7e4aa0', '#ff7a4a', '#ffa300'], [.8, '#1d2b53', '#5a2f7a', '#ab5236'], [.87, '#101a3a', '#1d2b53', '#1d2b53'], [1.01, '#101a3a', '#1d2b53', '#1d2b53']].forEach((q, i) => SKY[i].splice(1, 3, ...q.slice(1)));
  Sky.grad = (W, H, c) => { const o = mk(W, H), g = c2(o), n = 9; for (let i = 0; i < n; i++) { const t = i / (n - 1), y = Math.round(H * i / n / 4) * 4; g.fillStyle = t < .5 ? mix(c[0], c[1], t * 2) : mix(c[1], c[2], t * 2 - 1); g.fillRect(0, y, W, H - y); } return o; };
  Sky.bakeHills = s => [0, 1, 2].map(L => {
    const c = mk(512, 150), g = c2(c), k = clamp(s.lum, .22, 1), v = mix('#06140f', [mix('#3f9f9a', s.c[2], .35), '#1f9a6a', '#008751'][L], k); g.fillStyle = v;
    for (let x = 0; x < 512; x += 4) { const f = x / 512 * 6.283, h = Math.round((L === 0 ? 78 + Math.abs(((x * 4 / 512) % 1) - .5) * 60 : L === 1 ? 56 + Math.sin(f * 3) * 14 + Math.sin(f * 8) * 5 : 34 + Math.sin(f * 2 + 2) * 10 + Math.sin(f * 9) * 4) / 4) * 4; g.fillRect(x, 150 - h, 4, h); if (L && hash(x, L, 6) > .86) { g.fillRect(x, 150 - h - 12, 4, 12); g.fillRect(x - 8, 150 - h - 24, 20, 12); g.fillRect(x - 4, 150 - h - 28, 12, 4); } } return c;
  });
  cloudPix = i => { const p = new Pix(25, 8), w = 12 + hash(i, 1) * 10 | 0; p.rect(1, 4, w, 3, 3).rect(3 + (hash(i, 2) * 4 | 0), 2, w >> 1, 2, 3).rect(1, 6, w, 1, 2); return escala(p, 4); };
  Sky.disc = (g, x, y, moon) => { if (!moon) { g.fillStyle = P.amarillo; g.fillRect(x - 12, y - 12, 24, 24); return; } const m = Sky.lu || (Sky.lu = D('..wwww..\n...wwww.\n.....www\n......ww\nw.....ww\nww...www\n.wwwwww.\n..wwww..', C).canvas()); g.drawImage(m, x - 12, y - 12, 24, 24); };
  /* halos de tres escalones, sin degradado */
  glow = (r, col, a = .5) => { const k = 'd' + r + col + a; if (glowCache[k]) return glowCache[k]; const c = mk(r * 2, r * 2), g = c2(c); g.fillStyle = col; g.globalAlpha = a * .2; for (const q of [.85, .6, .35]) for (let y = -r; y < r; y += 4) { const w = Math.floor(Math.sqrt(Math.max(0, (r * q) ** 2 - (y + 2) ** 2)) / 4) * 4; if (w) g.fillRect(r - w, r + y, w * 2, 4); } return glowCache[k] = c; };

  /* ----- personaje: el del dibujo, con cada parte móvil ----- */
  SHIRTS.forEach((s, i) => { const q = SHIRTS[i] = s.slice(); q[2] = [P.rojo, P.azul2, P.verde2, P.morado, P.naranja, P.azul, '#ff77a8', P.gris][i]; q[1] = mix(q[2], '#000000', .22); });
  const PLANO = new Map([[SKIN.heroe, [P.pelo, P.piel, P.azul2, P.negro]], [SKIN.zombi, [P.verde3, '#5fb03c', '#4d2a6e', P.negro]], [SKIN.hueso, [P.gris, P.gris, P.gris, P.negro]]]);
  const CARA = '..aaaaa..\n.aaaaaaa.\naaaaaaaaa\naabbabbaa\naabkbkb..\n.abbbbb..\n..bbbbb..', CRANEO = '.........\n..aaaaaa.\n..aaaaaa.\n..akkakk.\n..akkakk.\n..aaaaaa.\n...wkwkw.';
  humanoid = (sk, pose, held) => {
    const hu = sk.thin, [pelo, piel, pant0, ojo] = sk.col ? [...sk.col, P.negro] : PLANO.get(sk) || PLANO.get([...PLANO.keys()].find(q => q.piel === sk.piel)), pant = sk.ar && sk.ar[2] ? sk.ar[2][3] : pant0, ar = sk.ar || [], cam = hu ? P.gris : sk.camisa === SKIN.zombi.camisa ? '#306182' : ar[1] ? ar[1][3] : sk.camisa[2], cam2 = mix(cam, '#000000', .2), S = () => new Pix(28, 24), b = (pose.bob || 0) < 0 ? -1 : 0, sh = 12 + b, w = hu ? 1 : 2;
    const pierna = (p, f, x, c) => { const d = f[0] / 2, up = Math.round(f[1] / 2); for (let k = 0; k < 3; k++) p.rect(Math.round(x + d * k / 2), 18 + k - (k ? up : 0) + (k < 1 ? b : 0), w, k < 1 ? 1 - b : 1, k === 2 && ar[3] ? ar[3][3] : c); };
    const brazo = (p, a, x, c) => { for (let k = 0; k < 5; k++) p.rect(Math.round(x + Math.sin(a) * k), Math.round(sh + Math.cos(a) * k), w, k === 4 ? 1 + (Math.abs(Math.sin(a)) > .5 ? 1 : 0) : 2, k === 4 ? piel : c); };
    const quieto = Math.abs(pose.ff[0]) < 2, A = S(), B = S(); brazo(A, pose.ab, 11, cam2); pierna(A, pose.fb, 14, quieto ? pant : mix(pant, '#000000', .25)); pierna(A, quieto ? pose.ff : pose.ff, 13, pant);
    if (hu) { A.rect(14, sh, 1, 6, P.gris); for (const y of [0, 2, 4]) A.rect(12, sh + y, 5, 1, P.gris2); } else A.rect(12, sh, 5, 4, cam).rect(13, sh + 4, 3, 2 - b, cam).rect(13, sh, 3, 1, piel).px(14, sh + 1, piel);
    const cab = art(hu ? CRANEO : CARA, { a: hu ? P.gris : pelo, b: piel, k: pose.blink ? piel : ojo, w: P.blanco }); const hx = 10 + (pose.lean > 1 ? 1 : 0); A.blit(cab, hx, sh - 7);
    if (ar[1]) A.rect(12, sh, 5, 1, ar[1][5]).rect(14, sh + 1, 1, 4, ar[1][1]); if (ar[0]) A.blit(art('..aaaaa..\n.accaaaa.\naaaaaaaaa\nbbbbbbbbb\naa.......\n.a.......', { a: ar[0][3], b: ar[0][1], c: ar[0][5] }), hx, sh - 7);
    brazo(B, pose.af, 16, cam); const out = new Pix(56, 48).blit(escala(A, 2), 0, 1); if (held) { const a = pose.af, hx = 34 + Math.sin(a) * 8, hy = sh * 2 + 3 + Math.cos(a) * 8, q = held.tool ? [3, 12] : [8, 13]; out.rot(held.pix, q[0], q[1], hx, hy, held.tool ? -a + Math.PI * .75 - .25 + (held.bow ? -.9 : 0) + (held.rest ? -1.15 : 0) : 0); }
    return out.blit(escala(B, 2), 0, 1);
  };

  /* ----- criaturas ----- */
  buildMobs = () => {
    const seq = (w, h, f) => Array.from({ length: 8 }, (_, i) => x2(p => f(p, i / 8 * 6.283, i))(w, h)), pasos = (p, xs, y, a, c) => xs.forEach((x, i) => { const s = Math.sin(a + (i & 1) * 3.14); p.rect(x + (s > .5 ? 1 : s < -.5 ? -1 : 0), y, 1, s > .5 ? 2 : 3, c); });
    MOBART.oveja = seq(15, 13, (p, a) => { const b = Math.sin(a * 2) > .5 ? 1 : 0; pasos(p, [3, 5, 8, 10], 10, a, P.piel); p.rect(1, 3 + b, 11, 7, P.blanco).rect(2, 2 + b, 9, 1, P.blanco).rect(2, 9 + b, 9, 1, P.gris).rect(10, 2 + b, 5, 5, P.piel).rect(10, 1 + b, 4, 2, P.blanco).px(11, 4 + b, P.negro).px(13, 4 + b, P.negro).rect(12, 6 + b, 2, 1, '#ff77a8'); });
    MOBART.cerdo = seq(14, 11, (p, a) => { const b = Math.sin(a * 2) > .5 ? 1 : 0; pasos(p, [3, 5, 7, 9], 8, a, '#e0608a'); p.rect(1, 3 + b, 10, 5, '#ff9dbf').px(0, 3 + b, '#e0608a').rect(9, 1 + b, 5, 5, '#ff9dbf').px(9, b, '#e0608a').px(12, b, '#e0608a').px(10, 2 + b, P.negro).px(12, 2 + b, P.negro).rect(11, 4 + b, 3, 2, '#e0608a').px(11, 4 + b, P.negro).px(13, 4 + b, P.negro); });
    MOBART.gallina = seq(10, 10, (p, a) => { const b = Math.sin(a * 2) > .5 ? 1 : 0; pasos(p, [3, 5], 7, a, P.naranja); p.rect(1, 4 + b, 6, 3, P.blanco).rect(0, 3 + b, 2, 2, P.blanco).rect(5, 1 + b, 3, 4, P.blanco).rect(5, b, 2, 1, P.rojo).px(6, 2 + b, P.negro).rect(8, 2 + b, 2, 1, P.naranja).px(8, 3 + b, P.rojo).rect(2, 5 + b, 3, 1, P.gris); });
    MOBART.babosa = seq(13, 12, (p, a) => { const s = Math.round(Math.sin(a)), h = 7 + s * 2, w = 9 - s * 2, x = (13 - w) >> 1, y = 12 - h; p.rect(x, y + 1, w, h - 1, P.verde).rect(x + 1, y, w - 2, 1, P.verde).rect(x, 11, w, 1, P.verde2).rect(x + w - 6, y + 2, 1, 2, P.negro).rect(x + w - 3, y + 2, 1, 2, P.negro).px(x + 1, y + 1, P.blanco); });
    MOBART.murcielago = seq(15, 10, (p, a) => { const s = Math.round(Math.sin(a) * 3); for (const d of [-1, 1]) for (let i = 0; i < 5; i++) p.rect(7 + d * (2 + i), 4 - Math.round(s * i / 4), 1, 3 - (i & 1), '#4d2a6e'); p.rect(5, 3, 5, 5, P.umbra).px(5, 2, P.umbra).px(9, 2, P.umbra).px(6, 4, P.morado).px(8, 4, P.morado).px(6, 6, P.blanco).px(8, 6, P.blanco); });
  };

  /* ----- el jefe, a partir de cada dibujo ----- */
  const HAZ = P.morado, E = 4, CV = {}, una = (k, f) => CV[k] || (CV[k] = f()), roja = p => p.map(c => mixInt(c, 0xff4a70, .5));
  /* ojo y placa negra de cada cabeza, en la foto (800x800): [ojo x, ojo y, x, y, ancho, alto, giro] */
  const FOTO = {
    2: [[375, 250, 300, 150, 150, 150, 0]],
    3: [[230, 381, 208, 313, 100, 99, -.6], [416, 466, 366, 404, 99, 96, 0], [616, 389, 558, 333, 98, 97, .5]],
    5: [[444, 322, 391, 268, 93, 80, 0], [144, 439, 123, 400, 53, 54, -.7], [696, 468, 655, 431, 55, 57, .6]],
    6: [[277, 211, 243, 153, 90, 97, -.7], [561, 208, 491, 144, 98, 101, .65], [446, 321, 393, 269, 91, 81, 0], [145, 438, 125, 400, 51, 53, -.6], [227, 443, 199, 411, 54, 51, 0], [314, 449, 269, 416, 60, 54, .55], [548, 471, 526, 433, 50, 53, -.35], [619, 466, 595, 433, 50, 53, 0], [699, 468, 659, 431, 55, 55, .7]],
  };
  const ESC = { 2: [128 / 800, 64, 64], 3: [200 / 800, 98, 104], 5: [200 / 800, 98, 94], 6: [210 / 800, 105, 100] }; BODY[2] = [118, 112]; BODY[3] = [188, 180]; BODY[5] = [190, 176]; BODY[6] = [200, 196]; BOCA[0] = 10; BOCA[1] = 32;
  for (const st in FOTO) { const [k, cx, cy] = ESC[st], [w, h] = BODY[st], dy = st === '6' ? 12 : 0; HEADS[st] = FOTO[st].map((q, i) => [(q[0] * k - cx) / w, (q[1] * k + dy - cy) / h, i < { 2: 1, 3: 3, 5: 1, 6: 3 }[st] ? 1 : 0, q[6]]); }
  const cabeza = (st, i, open, bl, hurt) => una(['cb', st, i, open, bl, hurt].join(), () => {
    const q = FOTO[st][i], k = ESC[st][0]; if (st === 2) { const p = new Pix(8, 13); p.rect(1, 0, 6, 6, P.negro); for (let x = 0; x < 6; x++) p.px(1 + x, 6, x & 1 ? P.negro : P.blanco).px(1 + x, 7 + open, x & 1 ? P.blanco : P.negro); if (open) p.rect(1, 7, 6, open, P.negro); if (!bl) p.rect(3, 3, 2, 2, HAZ); else p.rect(3, 4, 2, 1, HAZ); return { c: (hurt ? roja(p) : p).canvas(), k: E, x: 4 * E, y: 4 * E }; }
    const w = Math.round(q[4] * k), h = Math.round(q[5] * k), big = w > 18, jh = big ? 9 + open * 2 : 5 + open, p = new Pix(w + 4, h + jh + 6), X = 2; p.rect(X, 0, w, h, P.negro);
    for (let j = 0; j < jh; j++) { const s = Math.floor((j / jh) ** 2 * w * .28); p.rect(X + s, h + j, w - s * 2, 1, P.negro); }
    const paso = big ? 4 : 3, d = (x, y) => p.rect(x, y, 2, 2, P.blanco); for (let x = 0; x < w; x += paso) d(X + x, h - 1); const n = big ? 8 : 5; for (let m = 0; m <= n; m++) { const a = Math.PI * m / n; d(Math.round(X + w / 2 - 1 - Math.cos(a) * (w / 2 - 1)), Math.round(h + 3 + Math.sin(a) * (jh - 3))); }
    const e = big ? 7 : 4, ex = Math.round((q[0] - q[2]) * k + X - e / 2), ey = Math.round((q[1] - q[3]) * k - e / 2); p.rect(ex - 1, ey + 1, e + 2, e - 1, '#4d2a6e'); if (bl) p.rect(ex, ey + e - 2, e, 2, HAZ); else p.rect(ex, ey, e, e, HAZ); return { c: (hurt ? roja(p) : p).canvas(), k: 1, x: ex + e / 2, y: ey + e / 2 };
  });
  /* dibuja por franjas que se mecen; amp en píxeles */
  const mecer = (g, c, x, y, s, t, amp, f) => { const n = s * f; for (let i = 0; i * f < c.height; i++) { const hh = Math.min(f, c.height - i * f); g.drawImage(c, 0, i * f, c.width, hh, Math.round(x + Math.sin(t * 2 + i * f * s * .045) * amp * (.4 + i * f / c.height)), Math.round(y + i * n), c.width * s, hh * s); } };
  const CAB = [[13, 7, 4, 4], [7, 9, 3, 3], [20, 9, 3, 3]], enCab = i => CAB.findIndex(([x, y, w, h]) => i % 32 >= x && i % 32 < x + w && (i / 32 | 0) >= y && (i / 32 | 0) < y + h);
  /* forma intermedia entre dos dibujos; capa -1 infección, 3 cuerpo, 0..2 cabezas */
  const G4 = ['g1', 'g2', 'g3', 'g4']; let CEL = null; const guardian = (paso, capa, hurt) => una(['gu', paso, capa, hurt].join(), () => {
    CEL = CEL || G4.map(k => trazoCeldas(k).c); const v = Math.min(paso / 4, 2.999), a = v | 0, f = v - a, p = new Pix(32, 32); for (let i = 0; i < 1024; i++) { const c = CEL[hash(i, 3) < f ? a + 1 : a][i], z = enCab(i); if (c === '.' || (c === 'a' && capa !== -1) || (c !== 'a' && capa !== (z < 0 ? 3 : z))) continue; p.d[i] = hexInt((c === 'a' ? TRAZO.g4 : TRAZO.g1)[2][c]); } return (hurt ? roja(p) : p).canvas();
  });
  const capa = (k, hurt) => una(k + hurt, () => { const p = trazo(k); return (hurt ? roja(p) : p).canvas(); });
  const motas = (g, X, Y, t, r, n, s) => { g.fillStyle = P.umbra; for (let i = 0; i < n; i++) { const a = hash(i, 5) * 6.28 + t * (.25 + hash(i, 6) * .35), d = r * (.95 + hash(i, 7) * .3 + Math.sin(t + i) * .05); g.fillRect(Math.round((X + Math.cos(a) * d) / 2) * 2, Math.round((Y + Math.sin(a) * d * .85) / 2) * 2, s, s); } };
  drawBoss = (g, b, cx, cy, now) => {
    const t = b.bt, hurt = b.flash > 0 ? 1 : 0, X = Math.round(b.x - cx) + (b.tr > 0 ? Math.round(Math.sin(now / 20) * 2) : 0), Y = Math.round(b.y - cy); g.imageSmoothingEnabled = false; if (b.st > 1) drawGlow(g, X, Y, b.st === 2 ? 100 : 150, HAZ, .6);
    if (b.st < 2) {
      const n = b.st ? clamp(Math.floor(b.com / COMIDA * 11) + 1, 1, 11) : 0, x = X - 60, y = Y - 64 + Math.round(Math.sin(t * 2) * 2); if (n) { mecer(g, guardian(n, -1, hurt), x, y, E, t, 2, 1); motas(g, X, Y, t, 58, 3 + n, 4); }
      g.drawImage(guardian(n, 3, hurt), x, y, 128, 128); for (let i = 0; i < 3; i++) g.drawImage(guardian(n, i, hurt), x + Math.round(Math.sin(t * 1.3 + i) * 2), y + Math.round(Math.sin(t * 2.4 + i * 1.9) * 3), 128, 128); return;
    }
    if (b.st === 4) {
      const P5 = (k, x, y, i) => { const c = capa(k, hurt); mecer(g, c, X + x + Math.round(Math.sin(t * .9 + i * 2) * 3), Y + y + Math.round(Math.sin(t * 1.4 + i * 1.7) * 4), 1, t + i, 2, 2); }; motas(g, X, Y, t, 92, 14, 4);
      P5('n1', -146, -42, 0); P5('n3', 38, -96, 1); P5('n4', 6, 26, 2); g.drawImage(capa('n2', hurt), X - 58, Y - 41); const s = 1.5 + Math.sin(t * 6) * .15; drawGlow(g, X, Y + 8, 36, P.naranja, .9); g.drawImage(capa('nu', hurt), Math.round(X - 8 * s), Math.round(Y + 8 - 7.5 * s), Math.round(16 * s), Math.round(15 * s)); return;
    }
    const [, ox, oy] = ESC[b.st]; motas(g, X, Y, t, BODY[b.st][0] * .52, b.st * 3, 4); if (b.st === 2) mecer(g, capa(b.com < COMIDA / 2 ? 't1' : 't2', hurt), X - ox, Y - oy, E, t, 2, 1); else mecer(g, capa({ 3: 'c3', 5: 'c5', 6: 'c4' }[b.st], hurt), X - ox, Y - oy, 1, t, 3, 2);
    if (b.st === 6) { g.fillStyle = P.azul; for (const [a, c, w, h] of [[-23, -64, 4, 5], [4, -48, 8, 4], [-6, -24, 3, 3]]) g.fillRect(X + a, Y + c, w, h); }
    for (const q of bossHeads(b)) { const open = b.tr > 0 ? 3 : Math.round((Math.sin(t * 2.2 + q.i * 1.4) * .5 + .5) * (b.st === 2 ? 1 : 3)), h = cabeza(b.st, q.i, open, (t * .4 + q.i * .23) % 1 > .95 ? 1 : 0, hurt); g.drawImage(h.c, Math.round(q.x - cx - h.x) + X - Math.round(b.x - cx), Math.round(q.y - cy - h.y), h.c.width * h.k, h.c.height * h.k); }
  };
  /* rayos planos y translúcidos */
  drawBeams = (g, b, cx, cy, l) => { g.fillStyle = l ? '#d9b8ff' : HAZ; for (const m of l || bossBeams(b)) { const x = m.x - cx, y = m.y - cy, L = a => [x + Math.sin(a) * m.len, y + Math.cos(a) * m.len], r = m.i < 3 ? 3 : 2; g.globalAlpha = l ? .3 : .55; poly(g, [[x - r, y], [x + r, y], L(m.a + m.w), L(m.a - m.w)]); } g.globalAlpha = 1; };
  skull = (s, open) => una('sk' + open, () => D('.gggggg.\n.gggggg.\n.pggpgg.\n.pggpgg.\n.gggggg.\n' + (open ? '.kkkkkk.\n' : '') + '.wkwkwk.\n' + (open ? '........' : '........\n........'), C).canvas());

  /* ----- interfaz: gris, negro y blanco, como el chat y la tienda dibujados ----- */
  Object.assign(STY, { gris: [P.gris, P.gris, P.gris2, P.negro], verde: [P.verde, P.verde, P.verde2, P.negro], rojo: [P.rojo, P.rojo, '#a00000', P.blanco], morado: [P.morado, P.morado, '#4d2a6e', P.blanco], madera: [P.tierra, P.tierra, P.tierra2, P.blanco], oscuro: [P.negro, P.negro, '#3a3a3a', P.blanco] });
  const oscurecer = c => { let o = ICD.get(c); if (!o) { o = mk(c.width, c.height); const g = c2(o); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = P.negro; g.fillRect(0, 0, o.width, o.height); ICD.set(c, o); } return o; }, LISOS = new Set(['izq', 'der', 'arr', 'aba', 'menu', 'chat', 'bajar', 'ok']);
  Object.assign(UI, {
    box(x, y, w, h, st = 'oscuro', press) { x |= 0; y |= 0; w |= 0; h |= 0; const g = V.g, s = STY[st]; g.fillStyle = st === 'oscuro' ? P.gris : P.negro; g.fillRect(x, y, w, h); g.fillStyle = press ? s[2] : s[1]; g.fillRect(x + 1, y + 1, w - 2, h - 2); },
    panel(x, y, w, h) { x |= 0; y |= 0; const g = V.g; g.fillStyle = P.gris; g.fillRect(x, y, w, h); g.fillStyle = P.negro; g.fillRect(x + 2, y + 2, w - 4, h - 4); },
    btn(id, label, x, y, w, h, st = 'gris', o = {}) { x |= 0; y |= 0; w |= 0; const p = this.held(id), g = V.g; this.zone(id, x, y, w, h); this.box(x, y, w, h, o.off ? 'oscuro' : st, p); if (o.icon) { const s = o.is || 16, liso = !o.off && STY[st][3] === P.negro && Object.keys(IC).some(k => LISOS.has(k) && IC[k] === o.icon); g.drawImage(liso ? oscurecer(o.icon) : o.icon, label ? x + 4 : x + (w - s >> 1), y + (h - s >> 1), s, s); } if (label) text(g, label, o.icon ? x + 8 + (o.is || 16) + (w - 12 - (o.is || 16)) / 2 : x + w / 2, y + (h - 7) / 2, o.off ? P.gris2 : STY[st][3], { a: 'c', s: o.s, sh: null }); if (this.hit(id) && !o.off) { Snd.play('ui'); return true; } return false; },
    close(id, x, y) { const g = V.g, p = this.held(id); this.zone(id, x - 4, y - 4, 34, 28); g.fillStyle = p ? P.gris : P.blanco; g.fillRect(x, y, 26, 18); g.drawImage(una('equis', () => D('rr....rr\nrrr..rrr\n.rrrrrr.\n..rrrr..\n.rrrrrr.\nrrr..rrr\nrr....rr', C).canvas()), x + 5, y + 2); if (this.hit(id)) { Snd.play('ui'); return true; } return false; },
    slot(id, x, y, s, sel, sz = 20) { const g = V.g; if (id) this.zone(id, x, y, sz, sz); g.fillStyle = sel ? P.blanco : P.gris; g.fillRect(x, y, sz, sz); g.fillStyle = sel ? P.gris2 : '#4a4a4a'; const e = sel ? 2 : 1; g.fillRect(x + e, y + e, sz - e * 2, sz - e * 2); if (s && ITEMS[s.k]) { g.drawImage(ITEMS[s.k].cv, x + (sz - 16 >> 1), y + (sz - 16 >> 1)); if (s.n > 1) text(g, s.n, x + sz - 1, y + sz - 8, P.blanco, { a: 'r' }); barraDur(g, s, x, y, sz); } return id && this.hit(id); },
    title(t, y = 10) { text(V.g, t, V.w / 2, y, P.blanco, { a: 'c', s: 2, sh: P.negro }); },
  });
  const buildUI0 = buildUI; buildUI = () => { buildUI0(); for (const k of ['dia', 'noche', 'sol', 'lluvia', 'tormenta']) IC[k] = trazo('ic_' + k).canvas(); };
  storePic = (w, h) => { if (UI.pic && UI.pic.width === w) return UI.pic; const c = mk(w, h), g = c2(c), t = trazo('carta').canvas(); g.fillStyle = P.tierra; g.fillRect(0, 0, w, h); g.imageSmoothingEnabled = false; const s = h / t.height; g.drawImage(t, Math.round((w - t.width * s) / 2), 0, Math.round(t.width * s), h); return UI.pic = c; };
  scrChat = g => {
    const W = V.w, H = V.h, L = V.l + 6; g.fillStyle = P.negro; g.fillRect(0, 0, W, H); UI.zone('cbg', 0, 0, W, H); const live = UI.edit && UI.edit.live, kb = live ? UI.kb : 0; if (UI.close('cx', L, 5)) { UI.endEdit(); UI.over = null; return; } const day = G.time > .25 && G.time < .78, crea = G.mode === 'crea';
    const grupo = (y, l) => { const hs = l.map(q => IC[q[0]].height + 5), h = hs.reduce((a, b) => a + b, 5); g.fillStyle = P.gris; g.fillRect(L, y, 92, h); let Y = y + 5; l.forEach(([k, n, on, f], i) => { const z = 'c' + k; UI.zone(z, L, Y - 2, 92, hs[i]); if (on || UI.held(z)) { g.fillStyle = on ? P.verde : P.blanco; g.fillRect(L + 1, Y - 2, 90, hs[i] - 1); } g.drawImage(IC[k], L + 4, Y); letrero(g, n, L + 24, Y + (IC[k].height - 9 >> 1), P.negro, { w: 66 }); if (UI.hit(z)) { Snd.play('ui'); f(); } Y += hs[i]; }); return y + h + 5; };
    if (crea) { const y2 = grupo(28, [['dia', 'DÍA', day, () => G.envRequest({ h: .36 })], ['noche', 'NOCHE', !day, () => G.envRequest({ h: .86 })]]); grupo(y2, [['sol', 'SOLEADO', G.weather === 0, () => G.envRequest({ w: 0 })], ['lluvia', 'LLUVIA', G.weather === 1, () => G.envRequest({ w: 1 })], ['tormenta', 'TORMENTA', G.weather === 2, () => G.envRequest({ w: 2 })]]); }
    const mx = crea ? L + 104 : L + 2, by = Math.min(H - 32, H - kb - 32), mw = W - mx - 8 - V.r, top = kb ? 4 : 38; if (!kb) g.drawImage(una('chat', () => trazo('chat').canvas()), mx + (mw - 90 >> 1), 4); const rows = []; for (const m of G.msgs) wrap((m.who ? '<' + m.who + '> ' : '') + m.t, mw - 34).forEach((t, i) => rows.push({ t, m, first: i === 0 }));
    const n = Math.max(1, Math.floor((by - top) / 12)); rows.slice(-n).forEach((r, i, a) => { const y = by - 13 - (a.length - 1 - i) * 12; if (r.first && r.m.who) { const w = r.m.who; letrero(g, '<', mx, y - 1, P.amarillo); const x = mx + 11 + letrero(g, w, mx + 9, y - 1, P.gris2); letrero(g, '>', x, y - 1, P.amarillo); text(g, r.t.slice(w.length + 3), x + 11, y); } else text(g, r.t, mx, y, r.m.col || P.blanco); });
    g.fillStyle = P.gris; g.fillRect(mx - 2, by, mw + 4, 28); const v = live ? document.getElementById('txt').value : '', p = UI.held('csend'); UI.zone('csend', mx - 2, by, 36, 28); if (p) { g.fillStyle = P.verde; g.fillRect(mx - 2, by, 34, 28); } g.fillStyle = P.negro; for (let i = 0; i < 8; i++) { g.fillRect(mx + 14 - i, by + 9 + i, 2, 2); g.fillRect(mx + 15 + i, by + 9 + i, 2, 2); } if (UI.hit('csend') && live) UI.commit();
    g.fillRect(mx + 34, by + 5, mw - 42, 18); UI.zone('cin', mx + 34, by, mw - 36, 28); let s = v; while (textW(s) > mw - 58) s = s.slice(1); if (live) text(g, s + (performance.now() % 900 < 500 ? '|' : ''), mx + 39, by + 11); else letrero(g, '| ESCRIBE AQUÍ', mx + 39, by + 10, P.gris2); if (UI.hit('cin') && !live) UI.begin('', 120, '', null, true);
  };
  scrTienda = g => {
    const W = V.w, H = V.h, L = V.l + 10; g.fillStyle = P.negro; g.fillRect(0, 0, W, H); if (UI.close('sx', L, 8)) return UI.go('titulo'); const rot = una('tienda', () => trazo('tienda').canvas()); if (UI.btn('simp', 'PEGAR CÓDIGO', W - V.r - 98, 8, 90, 20)) pasteMod();
    const cw = Math.min(158, (W - L - V.r - 30) / 3 | 0), ch = 92, n = Math.max(2, Math.floor((W - L - V.r) / (cw + 8))), all = allMods(), cells = [all[0], null].concat(all.slice(1)), top = 66, y0 = UI.scroll('sh', L - 2, top, W - L - V.r - 2, H - top - 2, Math.ceil(cells.length / n) * (ch + 20)); g.restore(); g.drawImage(rot, W / 2 - 92 | 0, 3); g.save(); g.beginPath(); g.rect(L - 2, top, W - L - V.r - 2, H - top - 2); g.clip();
    cells.forEach((m, i) => {
      const x = L + (i % n) * (cw + 8), y = y0 + 2 + (i / n | 0) * (ch + 20), id = m ? 'sm' + m.id : 'snew', p = UI.held(id); UI.zone(id, x, y, cw, ch); g.fillStyle = P.blanco; g.fillRect(x, y, cw, ch);
      if (!m) { g.fillStyle = p ? P.verde2 : P.verde; g.fillRect(x + 1, y + 1, cw - 2, ch - 2); g.drawImage(una('crear', () => trazo('crear').canvas()), x + (cw - 54 >> 1) + 6, y + 6); const cx = x + (cw >> 1), cy = y + 57; g.fillStyle = P.blanco; g.fillRect(cx - 24, cy - 3, 48, 6); g.fillRect(cx - 3, cy - 24, 6, 48); if (UI.hit(id)) Ed.create(); return; }
      const on = modOn(m.id), ph = 51; g.fillStyle = P.negro; g.fillRect(x + 1, y + 1, cw - 2, ch - 2); g.drawImage(m.boss ? storePic(cw - 2, ph) : modPic(m, cw - 2, ph), x + 1, y + 1); g.fillStyle = P.blanco; g.fillRect(x, y + ph + 1, cw, 1); UI.nombre(m.name, x + 6, y + ph + 8, cw - 36, m.boss ? '#b57be6' : P.blanco);
      if (on ? UI.btn(id + 'on', '', x + cw - 26, y + ch - 24, 22, 20, 'gris', { icon: IC.ok }) : UI.verde(id + 'on', IC.bajar, x + cw - 26, y + ch - 24)) toggleMod(m); if (UI.hit(id)) { Snd.play('ui'); modInfo(m); } letrero(g, i === 0 ? 'MOD INICIAL' : m.builtin ? 'DE MINE-MODS' : 'POR ' + (m.author || 'TI'), x + 2, y + ch + 5, P.blanco, { w: on ? cw - 66 : cw - 4 }); if (on) letrero(g, 'ACTIVADO', x + cw - 2, y + ch + 5, P.verde, { a: 'r', w: 60 });
    }); UI.endScroll();
  };
  /* portada: mismas luces, con franjas planas en vez de bruma */
  Title.haze = () => { }; Title.vignette = () => { };
}
