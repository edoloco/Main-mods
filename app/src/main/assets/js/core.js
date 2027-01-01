'use strict';
/* Núcleo: paleta maestra, utilidades de píxel, fuente propia. Todo el arte del juego sale de estos colores. */
const RAMP = {
  hierba: ['#16302e', '#23503a', '#3a7a3e', '#62a644', '#9bcc50', '#d6ee86'],
  tierra: ['#2a1a22', '#46292b', '#683e33', '#8a573e', '#ad7a52', '#cfa574'],
  piedra: ['#1f2030', '#353850', '#515870', '#727c90', '#98a4ae', '#c6d0cd'],
  arena:  ['#5e3a34', '#99683f', '#c99b58', '#e6c57c', '#f7e5a9', '#fffbdc'],
  madera: ['#33201f', '#543127', '#784a30', '#9d683d', '#c28d52', '#e2b777'],
  rojo:   ['#3a0f26', '#741630', '#b0233a', '#dd3f40', '#f5745a', '#ffb18c'],
  azul:   ['#181c44', '#293a7e', '#3f63b6', '#5a94de', '#88c8f2', '#cdf1fb'],
  morado: ['#0d0916', '#1f162b', '#33204c', '#532d76', '#7f43ae', '#b26ce2', '#e2b2fa'],
  piel:   ['#6e3638', '#a85d4c', '#d98f6c', '#f7c397', '#ffe2bd', '#fff3dc'],
  oro:    ['#5f2a1d', '#a9571d', '#e8932a', '#ffc845', '#ffec94', '#fffbe0'],
  cian:   ['#0f3646', '#18686f', '#2aa59c', '#66dcc0', '#c0f8e0', '#f0fff8'],
  hueso:  ['#3b3548', '#6a6478', '#9c98a4', '#c9c8c8', '#ebeae0', '#ffffff'],
  nieve:  ['#56699a', '#7f9cc4', '#abcbe2', '#d5ebf4', '#f3fcff', '#ffffff'],
  gris:   ['#12121a', '#24242f', '#3a3b49', '#5b5d6c', '#8a8d99', '#c0c2ca'],
  rosa:   ['#4a1c3c', '#87345c', '#c65f83', '#ee96a4', '#ffc9c6', '#fff0ea'],
};
const R = RAMP;
/* Paleta del editor de mods: 32 colores sacados de las rampas */
const EDPAL = ['#12121a','#3a3b49','#5b5d6c','#8a8d99','#c0c2ca','#ffffff','#33201f','#543127','#784a30','#9d683d','#c28d52','#e6c57c',
  '#741630','#dd3f40','#f5745a','#ffb18c','#e8932a','#ffc845','#ffec94','#23503a','#3a7a3e','#62a644','#9bcc50','#18686f',
  '#2aa59c','#66dcc0','#293a7e','#5a94de','#88c8f2','#532d76','#b26ce2','#ee96a4'];
const CH = '0123456789abcdefghijklmnopqrstuv';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const irnd = (a, b) => Math.floor(rnd(a, b + 1));
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
const c2 = c => c.getContext('2d');
const hexInt = c => c.length === 4 ? parseInt(c[1] + c[1] + c[2] + c[2] + c[3] + c[3], 16) : parseInt(c.slice(1), 16);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const bayer = (x, y) => BAYER[(x & 3) + ((y & 3) << 2)];

/* Lienzo de píxeles: cada celda es -1 (vacía) o 0xRRGGBB */
class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Int32Array(w * h).fill(-1); }
  px(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c === null ? -1 : typeof c === 'string' ? hexInt(c) : c; return this; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : -1; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); return this; }
  line(x0, y0, x1, y1, c, t = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + (x1 - x0) * i / n - (t - 1) / 2), Math.round(y0 + (y1 - y0) * i / n - (t - 1) / 2), t, t, c);
    return this;
  }
  /* elipse con volumen: luz arriba a la izquierda, rampa de colores con tramado leve */
  ball(cx, cy, rx, ry, ramp, o = {}) {
    const n = ramp.length, lo = o.lo ?? 0, hi = o.hi ?? n - 1, dit = o.dither ?? .35;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry, q = u * u + v * v; if (q > 1) continue;
      const z = Math.sqrt(1 - q); let l = (-u * .5 - v * .68 + z * .54) * .5 + .5;
      l = l * (hi - lo + 1) + lo + (bayer(x, y) - .5) * dit;
      this.px(x, y, ramp[clamp(Math.floor(l), lo, hi)]);
    } return this;
  }
  /* contorno oscuro alrededor de la silueta */
  outline(c, corners = false) {
    const s = this.d.slice(), g = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && s[y * this.w + x] >= 0;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!g(x, y) && (g(x - 1, y) || g(x + 1, y) || g(x, y - 1) || g(x, y + 1) ||
      corners && (g(x - 1, y - 1) || g(x + 1, y - 1) || g(x - 1, y + 1) || g(x + 1, y + 1)))) this.px(x, y, c);
    return this;
  }
  blit(p, ox, oy, flip) { for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const c = p.d[y * p.w + (flip ? p.w - 1 - x : x)]; if (c >= 0) this.px(ox + x, oy + y, c); } return this; }
  /* rotación con vecino más próximo, alrededor de (px,py) hacia (ox,oy) */
  rot(p, px, py, ox, oy, a) {
    const s = Math.sin(a), c = Math.cos(a), r = Math.ceil(Math.hypot(p.w, p.h));
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const u = Math.floor(px + x * c + y * s + .5), v = Math.floor(py - x * s + y * c + .5), k = p.get(u, v); if (k >= 0) this.px(Math.round(ox + x), Math.round(oy + y), k); }
    return this;
  }
  map(f) { const p = new Pix(this.w, this.h); for (let i = 0; i < this.d.length; i++) p.d[i] = this.d[i] < 0 ? -1 : f(this.d[i], i % this.w, i / this.w | 0); return p; }
  clone() { const p = new Pix(this.w, this.h); p.d.set(this.d); return p; }
  canvas() {
    const c = mk(this.w, this.h), g = c2(c), im = g.createImageData(this.w, this.h), a = im.data;
    for (let i = 0; i < this.d.length; i++) { const v = this.d[i]; if (v >= 0) { a[i * 4] = v >> 16; a[i * 4 + 1] = v >> 8 & 255; a[i * 4 + 2] = v & 255; a[i * 4 + 3] = 255; } }
    g.putImageData(im, 0, 0); return c;
  }
}
/* arte en texto: cada letra es un color del mapa */
function art(rows, map) { rows = rows.trim().split('\n').map(r => r.trim()); const p = new Pix(Math.max(...rows.map(r => r.length)), rows.length); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (map[ch]) p.px(x, y, map[ch]); })); return p; }
const mixInt = (a, b, t) => (lerp(a >> 16, b >> 16, t) << 16) | (lerp(a >> 8 & 255, b >> 8 & 255, t) << 8) | lerp(a & 255, b & 255, t);
const mix = (a, b, t) => '#' + mixInt(hexInt(a), hexInt(b), clamp(t, 0, 1)).toString(16).padStart(6, '0');
/* textura de 16x16 dibujada en el editor <-> texto */
const texPix = s => { const p = new Pix(16, 16); for (let i = 0; i < 256; i++) { const k = CH.indexOf(s[i]); if (k >= 0 && s[i]) p.d[i] = hexInt(EDPAL[k]); } return p; };
const nearestPal = {};
const pixTex = p => { let s = ''; for (let i = 0; i < 256; i++) { const v = p.d[i]; if (v < 0) { s += '.'; continue; } if (nearestPal[v] === undefined) { let b = 0, bd = 1e9; EDPAL.forEach((c, k) => { const q = hexInt(c), d = ((q >> 16) - (v >> 16)) ** 2 + ((q >> 8 & 255) - (v >> 8 & 255)) ** 2 * 1.4 + ((q & 255) - (v & 255)) ** 2; if (d < bd) { bd = d; b = k; } }); nearestPal[v] = CH[b]; } s += nearestPal[v]; } return s; };

/* halo de luz con anillos tramados (se dibuja sumando) */
const glowCache = {};
function glow(r, col, a = .5) {
  const k = r + col + a; if (glowCache[k]) return glowCache[k];
  const c = mk(r * 2, r * 2), g = c2(c), im = g.createImageData(r * 2, r * 2), v = hexInt(col);
  for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) {
    const d = Math.hypot(x + .5 - r, y + .5 - r) / r; if (d >= 1) continue;
    const q = Math.floor((1 - d) ** 1.6 * 7 + bayer(x, y)) / 7, i = (y * r * 2 + x) * 4;
    im.data[i] = v >> 16; im.data[i + 1] = v >> 8 & 255; im.data[i + 2] = v & 255; im.data[i + 3] = 255 * a * clamp(q, 0, 1);
  }
  g.putImageData(im, 0, 0); return glowCache[k] = c;
}
function drawGlow(g, x, y, r, col, a) { g.globalCompositeOperation = 'lighter'; g.drawImage(glow(Math.round(r), col, a), Math.round(x - r), Math.round(y - r)); g.globalCompositeOperation = 'source-over'; }
/* polígono convexo sin suavizado, fila a fila */
function poly(g, pts) {
  let y0 = Infinity, y1 = -Infinity; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  y0 = Math.max(-1, Math.floor(y0)); y1 = Math.min(g.canvas.height, Math.ceil(y1));
  for (let y = y0; y < y1; y++) {
    let a = Infinity, b = -Infinity; const Y = y + .5;
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; if ((p[1] <= Y) !== (q[1] <= Y)) { const x = p[0] + (Y - p[1]) / (q[1] - p[1]) * (q[0] - p[0]); a = Math.min(a, x); b = Math.max(b, x); } }
    if (b > a) { a = Math.round(a); b = Math.round(b); if (b > a) g.fillRect(a, y, b - a, 1); }
  }
}

/* ---------- Fuente de píxeles 5x7 con tildes ---------- */
const FONT = {};
(() => {
  const F = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0000070000 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 ' +
    '3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 ' +
    '3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E ' +
    '7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43 007F414141 0204081020 004141417F 0402010204 4040404040 ' +
    '0003070800 2054547840 7F28444438 3844444428 384444287F 3854545418 00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438 ' +
    'FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C 4428102844 4C9090907C 4464544C44 0008364100 0000770000 0041360800 0201020402';
  F.split(' ').forEach((h, i) => { const cols = h.match(/../g).map(x => parseInt(x, 16)); FONT[String.fromCharCode(32 + i)] = trim(cols, i); });
  function trim(cols, i) { if (i === 0) return { c: [0, 0, 0], up: 0 }; let a = 0, b = cols.length; while (a < b && !cols[a]) a++; while (b > a && !cols[b - 1]) b--; return { c: cols.slice(a, b), up: 0 }; }
  const acc = (ch, base, pts) => { const lower = base === base.toLowerCase(); let c = FONT[base].c.slice(); if (base === 'i') c = [0x44, 0x7C, 0x40]; FONT[ch] = { c, acc: pts, lower }; };
  [['á', 'a'], ['é', 'e'], ['í', 'i'], ['ó', 'o'], ['ú', 'u'], ['Á', 'A'], ['É', 'E'], ['Í', 'I'], ['Ó', 'O'], ['Ú', 'U']].forEach(([a, b]) => acc(a, b, 'a'));
  acc('ñ', 'n', 't'); acc('Ñ', 'N', 't'); acc('ü', 'u', 'd'); acc('Ü', 'U', 'd');
  FONT['¡'] = { c: [0x7D] }; FONT['¿'] = { c: [0x30, 0x48, 0x4D, 0x40, 0x20] }; FONT['·'] = { c: [0x18, 0x18] }; FONT['×'] = { c: [0x22, 0x14, 0x08, 0x14, 0x22] };
  FONT['»'] = FONT['>']; FONT['«'] = FONT['<'];
})();
const textW = (s, k = 1) => { let w = 0; for (const ch of String(s)) w += (FONT[ch] || FONT['?']).c.length + 1; return (w - 1) * k; };
const txtCache = new Map();
function textCanvas(s, col) {
  const key = col + s; let c = txtCache.get(key); if (c) return c;
  if (txtCache.size > 900) txtCache.clear();
  c = mk(textW(s) + 1, 11); const g = c2(c); g.fillStyle = col; let x = 0;
  for (const ch of s) {
    const f = FONT[ch] || FONT['?'];
    f.c.forEach((b, i) => { for (let j = 0; j < 8; j++) if (b >> j & 1) g.fillRect(x + i, j + 2, 1, 1); });
    if (f.acc) { const y = f.lower ? 1 : 0, m = f.c.length >> 1; if (f.acc === 'a') { g.fillRect(x + m + 1, y, 1, 1); g.fillRect(x + m, y + (f.lower ? 1 : 0), 1, 1); } if (f.acc === 't') { g.fillRect(x + 1, y, 1, 1); g.fillRect(x + 2, y, 1, 1); g.fillRect(x + 4, y, 1, 1); if (f.lower) g.fillRect(x, y + 1, 1, 1), g.fillRect(x + 3, y + 1, 1, 1); } if (f.acc === 'd') { g.fillRect(x + 1, y + (f.lower ? 1 : 0), 1, 1); g.fillRect(x + 3, y + (f.lower ? 1 : 0), 1, 1); } }
    x += f.c.length + 1;
  }
  txtCache.set(key, c); return c;
}
/* o: {s: escala, a: 'c'|'r', sh: color de sombra o null} ; y = borde superior de las mayúsculas */
function text(g, s, x, y, col = '#ffffff', o = {}) {
  s = String(s); if (!s) return; const k = o.s || 1, w = textW(s, k); if (o.a === 'c') x -= w / 2; else if (o.a === 'r') x -= w; x = Math.round(x); y = Math.round(y) - 2 * k;
  if (o.sh !== null) { const c = textCanvas(s, o.sh || '#12121a'); g.drawImage(c, x + k, y + k, c.width * k, c.height * k); }
  const c = textCanvas(s, col); g.drawImage(c, x, y, c.width * k, c.height * k);
}
function wrap(s, w) { const out = []; let l = ''; for (let t of String(s).split(' ')) { while (textW(t) > w) { let n = t.length; while (n > 1 && textW(t.slice(0, n)) > w) n--; if (l) { out.push(l); l = ''; } out.push(t.slice(0, n)); t = t.slice(n); } if (textW(l ? l + ' ' + t : t) > w) { out.push(l); l = t; } else l = l ? l + ' ' + t : t; } if (l) out.push(l); return out; }

/* modos de juego: 'extr' es supervivencia con una sola vida; 'espe' mira sin tocar nada */
const MODOS = { crea: 'CREATIVO', surv: 'SUPERVIVENCIA', extr: 'EXTREMO', espe: 'ESPECTADOR' };

/* Puente nativo (Android) con alternativa para navegador */
const NB = window.Native || null;
const store = {
  get(k) { try { const v = NB ? NB.load(k) : localStorage.getItem('mm_' + k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
  set(k, v) { try { const s = JSON.stringify(v); NB ? NB.save(k, s) : localStorage.setItem('mm_' + k, s); return true; } catch (e) { console.error('guardar', e); return false; } },
  del(k) { NB ? NB.del(k) : localStorage.removeItem('mm_' + k); },
};

/* Estilo visual: DIBUJOS (por defecto, como los dibujos originales) o DETALLADO. Se elige en Opciones. */
const DIBUJO = store.get('estilo') !== 'detallado';
if (DIBUJO) Object.assign(R, {
  hierba: ['#004a2b', '#006b3f', '#008751', '#00c832', '#00e436', '#8cff8c'], tierra: ['#4a2a19', '#742f29', '#8a3f2a', '#ab5236', '#c4694a', '#e0a060'], piedra: ['#3a3a3a', '#5f574f', '#747474', '#9e9e9e', '#c2c3c7', '#ffffff'],
  arena: ['#8a5a2a', '#c98a3a', '#e6b85c', '#ffdf8a', '#fff1c2', '#ffffff'], madera: ['#2e1a10', '#4a2a19', '#6b3f26', '#9a6238', '#c98a54', '#e0a060'], rojo: ['#5a0000', '#a00000', '#ca0000', '#ff0000', '#ff4d4d', '#ff9a9a'],
  azul: ['#1d2b53', '#306182', '#5a6ee1', '#29adff', '#6fc8ff', '#c4e8ff'], morado: ['#000000', '#1f1629', '#2b1240', '#4d2a6e', '#8c4bc9', '#bf9ce0', '#e6d3f7'], piel: ['#8a4a30', '#c07850', '#e0a060', '#ffcca8', '#ffe0c8', '#fff3e6'],
  oro: ['#8a4a00', '#c97a00', '#ffa300', '#ffec27', '#fff58a', '#ffffff'], cian: ['#0a4a7a', '#1c7ac0', '#29adff', '#7fd4ff', '#c4f0ff', '#ffffff'], hueso: ['#4a4a4a', '#747474', '#9e9e9e', '#c2c3c7', '#e4e4e8', '#ffffff'],
  nieve: ['#747474', '#9e9e9e', '#c2c3c7', '#e4e4e8', '#ffffff', '#ffffff'], gris: ['#000000', '#1c1c1c', '#4a4a4a', '#747474', '#9e9e9e', '#c2c3c7'], rosa: ['#7e2553', '#b03a6a', '#e0608a', '#ff77a8', '#ff9dbf', '#ffd6e4'],
});
