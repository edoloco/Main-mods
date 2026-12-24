'use strict';
/* ---------- Mundo: generación, luz, agua y dibujado por trozos ---------- */
const TS = 16, CHK = 16;
const enc = a => { const o = []; for (let i = 0; i < a.length;) { let n = 1; while (n < 255 && a[i + n] === a[i]) n++; o.push(n, a[i]); i += n; } let s = ''; for (let i = 0; i < o.length; i += 4096) s += String.fromCharCode.apply(null, o.slice(i, i + 4096)); return btoa(s); };
const dec = (s, n) => { const b = atob(s), a = new Uint8Array(n); let k = 0; for (let i = 0; i < b.length && k < n; i += 2) { const c = b.charCodeAt(i), v = b.charCodeAt(i + 1); for (let j = 0; j < c && k < n; j++) a[k++] = v; } return a; };
class World {
  constructor(w, h) { this.w = w; this.h = h; this.fg = new Uint8Array(w * h); this.bg = new Uint8Array(w * h); this.lv = new Uint8Array(w * h); this.chunks = new Map(); this.top = new Int16Array(w).fill(-1); this.queue = new Set(); this.cofres = {}; this.brotes = {}; this.spawn = [w / 2 | 0, 40]; this.lw = 0; }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  get(x, y) { return x >= this.w + 40 ? DEN.get(x - this.w, y) : x < 0 || x >= this.w || y >= this.h ? BID.roca_eterna : y < 0 ? 0 : this.fg[y * this.w + x]; }
  gbg(x, y) { return this.in(x, y) ? this.bg[y * this.w + x] : 0; }
  solid(x, y) { const b = BLOCKS[this.get(x, y)]; return !!(b && b.solid); }
  opaque(x, y) { const b = BLOCKS[this.get(x, y)]; return !!(b && b.solid && !b.clear); }
  at(px, py) { return BLOCKS[this.get(Math.floor(px / TS), Math.floor(py / TS))]; }
  set(x, y, id, layer = 0, lv = 0) {
    if (!this.in(x, y)) return; const i = y * this.w + x; (layer ? this.bg : this.fg)[i] = id; if (!layer) { this.lv[i] = BLOCKS[id] && BLOCKS[id].liquid ? lv || 8 : 0; this.top[x] = -1; }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) this.dirty(x + dx, y + dy);
    if (!layer) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, -1], [0, 1]]) this.queue.add((y + dy) * this.w + x + dx);
  }
  dirty(x, y) { const c = this.chunks.get((x >> 4) + ',' + (y >> 4)); if (c) c.dirty = true; }
  topAt(x) { x = clamp(x, 0, this.w - 1); if (this.top[x] < 0) { let y = 0; while (y < this.h && !this.fg[y * this.w + x]) y++; this.top[x] = y; } return this.top[x]; }
  biome(x) { return this.bio ? this.bio[clamp(x | 0, 0, this.w - 1)] : 0; }
  save() { const keys = {}; BLOCKS.forEach((b, i) => { if (b) keys[i] = b.key; }); return { w: this.w, h: this.h, fg: enc(this.fg), bg: enc(this.bg), lv: enc(this.lv), bio: enc(this.bio), keys, spawn: this.spawn, cofres: this.cofres, brotes: this.brotes }; }
  static load(o) {
    const w = clamp(o.w | 0, 32, 2048), h = clamp(o.h | 0, 32, 512), W = new World(w, h), n = w * h, m = new Uint8Array(256);
    for (let i = 1; i < 256; i++) m[i] = o.keys[i] ? (BID[o.keys[i]] ?? BID.adoquin) : 0;
    W.fg = dec(o.fg, n).map(v => m[v]); W.bg = dec(o.bg, n).map(v => m[v]); W.lv = dec(o.lv, n); W.bio = dec(o.bio, w); W.spawn = o.spawn; if (o.cofres && typeof o.cofres === 'object') W.cofres = o.cofres; if (o.brotes && typeof o.brotes === 'object') W.brotes = o.brotes; return W;
  }
  /* forma de la copa: casillas de hojas respecto a la punta del tronco */
  static copa(x, pine) {
    const l = []; if (pine) { for (let i = 0; i < 6; i++) { const r = [0, 1, 1, 2, 2, 3][i]; for (let dx = -r; dx <= r; dx++) l.push([dx, i - 2]); } }
    else for (let dy = -4; dy <= 1; dy++) for (let dx = -3; dx <= 3; dx++) if (dx * dx * .95 + (dy + 1.3) * (dy + 1.3) * 1.25 < 7.2 + hash(dx, dy, x) * 2.2) l.push([dx, dy]);
    return l;
  }
  static make(seed) {
    const W = new World(480, 128), { w, h } = W, B = BID, S = (x, s, f) => { x *= f; const i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t); return lerp(hash(i, s, seed), hash(i + 1, s, seed), u); };
    const N = (x, y, s, f) => { x *= f; y *= f; const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return lerp(lerp(hash(i, j, seed + s), hash(i + 1, j, seed + s), u), lerp(hash(i, j + 1, seed + s), hash(i + 1, j + 1, seed + s), u), v); };
    const H = []; W.bio = new Uint8Array(w);
    const order = [[2, 1, 0, 3, 0, 1], [1, 3, 0, 0, 2, 3], [3, 2, 0, 3, 1, 0]][hash(1, 1, seed) * 3 | 0];
    for (let x = 0; x < w; x++) { W.bio[x] = order[clamp((x + S(x, 9, .1) * 10 - 5) / w * 6 | 0, 0, 5)]; const flat = clamp(Math.abs(x - w / 2) / 24, .25, 1); H[x] = Math.round(46 + (S(x, 1, .02) - .5) * 22 * flat + (S(x, 2, .07) - .5) * 9 * flat + (S(x, 3, .22) - .5) * 2.5); }
    for (let x = 0; x < w; x++) {
      const bi = W.bio[x], g = H[x], ds = 4 + (S(x, 4, .2) * 4 | 0);
      for (let y = g; y < h; y++) {
        const d = y - g, i = y * w + x; let b = d < ds ? (bi === 1 ? (d < ds - 1 ? B.arena : B.arenisca) : d === 0 ? (bi === 2 ? B.nieve : B.hierba) : B.tierra) : bi === 1 && d < ds + 7 ? B.arenisca : B.piedra; const wall = b === B.hierba || b === B.nieve ? B.tierra : b === B.arena ? B.arenisca : b;
        if (d > 2) W.bg[i] = wall; else if (d > 0) W.bg[i] = wall;
        if (b === B.piedra) { if (N(x, y, 40, .16) > .74) b = B.tierra; const o = (s, f, t, k, mn) => { if (d > mn && N(x, y, s, f) > t) b = B[k]; }; o(50, .36, .82, 'carbon_mena', 6); o(51, .38, .83, 'hierro_mena', 12); o(52, .4, .87, 'oro_mena', 30); o(53, .42, .885, 'cristal_mena', 46); o(54, .4, .87, 'amatista_mena', 22); }
        const c = Math.abs(N(x, y * 1.5, 60, .055) - .5), c22 = N(x, y * 1.35, 61, .1);
        if (d > 5 && y < h - 4 && (c < .035 + Math.min(d, 50) * .0007 || c22 > .77) || d <= 5 && d >= 0 && c < .022 && S(x, 7, .05) > .62) b = y > h - 18 ? B.lava : 0;
        if (y >= h - 2 || y === h - 3 && hash(x, y, seed) > .5) b = B.roca_eterna;
        W.fg[i] = b; if (BLOCKS[b] && BLOCKS[b].liquid) W.lv[i] = 8;
      }
    }
    /* lagos */
    for (let k = 0; k < 9; k++) {
      const cx = 20 + hash(k, 70, seed) * (w - 40) | 0, r = 5 + hash(k, 71, seed) * 7 | 0; if (Math.abs(cx - w / 2) < 22 || W.bio[cx] === 1) continue; let lvl = 0; for (let x = cx - r - 1; x <= cx + r + 1; x++) lvl = Math.max(lvl, H[x]);
      for (let x = cx - r; x <= cx + r; x++) { const dep = Math.round(Math.sqrt(1 - ((x - cx) / (r + .5)) ** 2) * 5); for (let y = H[x]; y < lvl + dep; y++) { const i = y * w + x; W.fg[i] = y >= lvl ? B.agua : 0; if (y >= lvl) W.lv[i] = 8; W.bg[i] = y > lvl ? B.tierra : 0; } for (let y = lvl + dep; y < lvl + dep + 3; y++) if (!W.fg[y * w + x] || W.fg[y * w + x] === B.lava) W.fg[y * w + x] = B.tierra; const u = (lvl + dep) * w + x; if (W.fg[u] !== B.piedra) W.fg[u] = B.arena; H[x] = lvl + dep; if (W.bio[x] === 2) W.fg[lvl * w + x] = B.hielo; }
      for (const x of [cx - r - 1, cx + r + 1]) for (let y = lvl; y < lvl + 6; y++) if (!W.fg[y * w + x]) W.fg[y * w + x] = B.tierra;
    }
    const at = (x, y) => W.in(x, y) ? W.fg[y * w + x] : 1, put = (x, y, b) => { if (W.in(x, y) && !W.fg[y * w + x]) W.fg[y * w + x] = b; };
    /* árboles y plantas */
    let last = 0; for (let x = 4; x < w - 4; x++) {
      const y = H[x], s = at(x, y), bi = W.bio[x], q = hash(x, 80, seed); if (at(x, y - 1)) continue;
      const treeP = bi === 3 ? .3 : bi === 2 ? .16 : .1;
      if ((s === B.hierba || s === B.nieve) && x - last > 4 && Math.abs(x - w / 2) > 4 && q < treeP) {
        last = x; const pine = s === B.nieve || bi === 3 && q < .08, t = 5 + hash(x, 81, seed) * (pine ? 5 : 4) | 0; for (let i = 1; i <= t; i++) { W.fg[(y - i) * w + x] = B.arbol; } const ty = y - t;
        for (const [dx, dy] of World.copa(x, pine)) put(x + dx, ty + dy, pine ? B.hojas_pino : B.hojas);
      } else if (bi === 1 && s === B.arena) { if (q < .07 && x - last > 3) { last = x; for (let i = 1; i <= 2 + hash(x, 82, seed) * 3; i++) W.fg[(y - i) * w + x] = B.cactus; } else if (q > .93) put(x, y - 1, B.arbusto); }
      else if (s === B.hierba) { if (q > .5) put(x, y - 1, q > .96 ? B.flor_roja : q > .92 ? B.flor_azul : q > .9 ? B.seta : B.pasto); } else if (s === B.nieve && q > .7) put(x, y - 1, B.pasto_nieve);
    }
    /* cabañas abandonadas y luces de cueva */
    for (let k = 0; k < 4; k++) { const x = 40 + hash(k, 90, seed) * (w - 90) | 0; if (Math.abs(x - w / 2) < 20) continue; let y = 0; for (let i = 0; i < 9; i++) y = Math.max(y, H[x + i]); let wet = false; for (let i = 0; i < 9; i++) if (BLOCKS[at(x + i, H[x + i] - 1)]?.liquid) wet = true; if (wet) continue;
      for (let i = -1; i < 10; i++) for (let j = 0; j < 8; j++) W.fg[(y - 1 - j) * w + clamp(x + i, 0, w - 1)] = 0;
      for (let i = 0; i < 9; i++) { for (let j = 0; j < 5; j++) { const wl = i === 0 || i === 8, i2 = (y - 1 - j) * w + x + i; W.bg[i2] = j === 2 && (i === 3 || i === 5) ? B.vidrio : B.tablas; W.fg[i2] = wl && j > 1 ? (hash(i, j, k) > .15 ? B.tablas : 0) : 0; } W.fg[y * w + x + i] = B.adoquin; for (let q = y + 1; q < H[x + i] + 1; q++) W.fg[q * w + x + i] = B.adoquin; }
      for (let r = 0; r < 4; r++) for (let i = -1 + r; i < 10 - r; i++) W.fg[(y - 6 - r) * w + x + i] = r === 0 || i === -1 + r || i === 9 - r ? B.ladrillo : B.ladrillo;
      W.fg[(y - 1) * w + x + 2] = B.mesa; W.fg[(y - 1) * w + x + 6] = B.horno; W.fg[(y - 3) * w + x + 4] = B.antorcha; }
    for (let x = 2; x < w - 2; x++) for (let y = H[x] + 8; y < h - 20; y++) if (!at(x, y) && W.solid(x, y + 1) && hash(x, y, seed + 5) > .975) W.fg[y * w + x] = B.seta;
    const sx = w / 2 | 0; W.spawn = [sx, H[sx] - 1]; for (let i = 0; i < 4; i++) for (let dx = -1; dx <= 1; dx++) { const j = (H[sx] - 1 - i) * w + sx + dx; if (W.fg[j] === B.arbol || BLOCKS[W.fg[j]]?.solid) W.fg[j] = 0; }
    return W;
  }
  /* agua, lava y arena que cae: sólo lo calcula quien aloja la partida */
  tick(setf) {
    const q = [...this.queue]; this.queue.clear();
    for (const i of q.slice(0, 260)) {
      const x = i % this.w, y = i / this.w | 0; if (!this.in(x, y) || i < 0) continue; const b = BLOCKS[this.fg[i]]; if (!b) continue;
      const free = (a, c) => { const o = BLOCKS[this.get(a, c)]; return !o || o.plant || o.anim && !o.liquid; };
      if (b.fall && y + 1 < this.h) { const u = BLOCKS[this.get(x, y + 1)]; if (!u || u.plant || u.liquid) { setf(x, y, 0); setf(x, y + 1, b.id); } }
      if (b.liquid) { const l = this.lv[i], u = this.get(x, y + 1), hot = BLOCKS[u] && BLOCKS[u].liquid && u !== b.id; if (hot) { setf(x, y + 1, BID.piedra_umbria); continue; } if (free(x, y + 1)) setf(x, y + 1, b.id, 7); else if (u !== b.id && l > (b.key === 'lava' ? 4 : 1)) for (const d of [-1, 1]) if (free(x + d, y)) setf(x + d, y, b.id, l - (b.key === 'lava' ? 2 : 1)); }
      if (b.plant && !this.solid(x, y + 1)) setf(x, y, 0);
    }
    for (const i of q.slice(260)) this.queue.add(i);
  }

  /* ---------- luz por casillas, propagada en 8 direcciones ---------- */
  light(x0, y0, w, h, sky, dyn) {
    const n = w * h; if (this.lw !== w || this.lh !== h) { this.lw = w; this.lh = h; this.L = [new Float32Array(n), new Float32Array(n), new Float32Array(n)]; this.A = new Float32Array(n); }
    const [r, g, b] = this.L, A = this.A;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, wx = clamp(x0 + x, 0, this.w - 1), wy = y0 + y, id = this.get(wx, wy), B = BLOCKS[id]; const op = B && B.solid && !B.clear;
      A[i] = op ? .68 : B && B.liquid ? .8 : B && B.leaf ? .84 : .9; r[i] = g[i] = b[i] = .02; if (!op && (wy < 0 || !this.gbg(wx, wy)) && wy < 90) { r[i] = sky[0]; g[i] = sky[1]; b[i] = sky[2]; }
      if (B && B.light) { const f = B.key === 'antorcha' || B.key === 'lava' || B.key === 'horno' ? .93 + .07 * Math.sin(performance.now() / 90 + wx * 5 + wy) : 1; r[i] = Math.max(r[i], B.light[0] * f); g[i] = Math.max(g[i], B.light[1] * f); b[i] = Math.max(b[i], B.light[2] * f); }
    }
    for (const d of dyn) { const x = Math.floor(d.x / TS) - x0, y = Math.floor(d.y / TS) - y0; if (x >= 0 && y >= 0 && x < w && y < h) { const i = y * w + x; r[i] = Math.max(r[i], d.c[0]); g[i] = Math.max(g[i], d.c[1]); b[i] = Math.max(b[i], d.c[2]); } }
    for (const C of this.L) for (let p = 0; p < 2; p++) {
      for (let y = 1; y < h; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) { const a = A[i], v = Math.max(C[i - 1], C[i - w]) * a, u = Math.max(C[i - w - 1], C[i - w + 1]) * a * (a > .8 ? .955 : .84), m = v > u ? v : u; if (m > C[i]) C[i] = m; }
      for (let y = h - 2; y >= 0; y--) for (let x = w - 2, i = y * w + x; x > 0; x--, i--) { const a = A[i], v = Math.max(C[i + 1], C[i + w]) * a, u = Math.max(C[i + w + 1], C[i + w - 1]) * a * (a > .8 ? .955 : .84), m = v > u ? v : u; if (m > C[i]) C[i] = m; }
    }
    this.lx = x0; this.ly = y0;
  }
  lightAt(px, py) { const x = Math.floor(px / TS) - this.lx, y = Math.floor(py / TS) - this.ly; if (!this.L || x < 0 || y < 0 || x >= this.lw || y >= this.lh) return 1; const i = y * this.lw + x; return Math.max(this.L[0][i], this.L[1][i], this.L[2][i]); }
  /* mapa de luz en bloques de 4 px con escalones y tramado: mantiene el aspecto de pixel art */
  lightCanvas(cx, cy, W, H) {
    const w = (W >> 2) + 3, h = (H >> 2) + 3; if (!this.lc || this.lc.width !== w || this.lc.height !== h) { this.lc = mk(w, h); this.li = c2(this.lc).createImageData(w, h); }
    const d = this.li.data, X0 = Math.floor(cx / 4), Y0 = Math.floor(cy / 4), lw = this.lw, [r, g, b] = this.L; let k = 0;
    for (let y = 0; y < h; y++) {
      const fy = (Y0 + y + .5) / 4 - .5 - this.ly, iy = clamp(Math.floor(fy), 0, this.lh - 2), ty = clamp(fy - iy, 0, 1);
      for (let x = 0; x < w; x++, k += 4) {
        const fx = (X0 + x + .5) / 4 - .5 - this.lx, ix = clamp(Math.floor(fx), 0, lw - 2), tx = clamp(fx - ix, 0, 1), i = iy * lw + ix, a = (1 - tx) * (1 - ty), e = tx * (1 - ty), f = (1 - tx) * ty, q = tx * ty, dt = (BAYER[((X0 + x) & 3) + (((Y0 + y) & 3) << 2)] - .5) * .5;
        const s = v => { v = v > 1 ? 1 : v; v = Math.sqrt(v) * .35 + v * .65; return Math.floor(v * 20 + .5 + dt) * 12.75; };
        d[k] = s(r[i] * a + r[i + 1] * e + r[i + lw] * f + r[i + lw + 1] * q); d[k + 1] = s(g[i] * a + g[i + 1] * e + g[i + lw] * f + g[i + lw + 1] * q); d[k + 2] = s(b[i] * a + b[i + 1] * e + b[i + lw] * f + b[i + lw + 1] * q); d[k + 3] = 255;
      }
    }
    c2(this.lc).putImageData(this.li, 0, 0); return [this.lc, X0 * 4 - cx, Y0 * 4 - cy];
  }

  /* ---------- dibujado de un trozo de 16x16 casillas ---------- */
  chunk(cx, cy) {
    const k = cx + ',' + cy; let c = this.chunks.get(k); if (c && !c.dirty) { c.t = performance.now(); return c.cv; }
    if (!c) { if (this.chunks.size > 48) { let o = null, ok; for (const [kk, v] of this.chunks) if (!o || v.t < o.t) { o = v; ok = kk; } this.chunks.delete(ok); c = { cv: o.cv }; } else c = { cv: mk(CHK * TS, CHK * TS) }; this.chunks.set(k, c); }
    c.dirty = false; c.t = performance.now(); const g = c2(c.cv); g.clearRect(0, 0, 256, 256); this.paint(g, cx * CHK, cy * CHK); return c.cv;
  }
  tile(g, b, x, y, dx, dy, f = 0) { const t = b.cvs[f % b.cvs.length]; g.drawImage(t, (x * TS) % t.width, (y * TS) % t.height, TS, TS, dx, dy, TS, TS); }
  paint(g, X, Y) {
    const F = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, O = 'rgba(22,14,30,.85)';
    for (let j = 0; j < CHK; j++) for (let i = 0; i < CHK; i++) {
      const x = X + i, y = Y + j, bid = this.gbg(x, y), b = BLOCKS[bid], dx = i * TS, dy = j * TS; if (!b || this.opaque(x, y)) continue;
      this.tile(g, b, x, y, dx, dy); F('rgba(16,12,34,.5)', dx, dy, TS, TS);
      if (!this.gbg(x, y - 1)) F('rgba(255,255,255,.12)', dx, dy, TS, 1); if (!this.gbg(x - 1, y)) F(O, dx, dy, 1, TS); if (!this.gbg(x + 1, y)) F(O, dx + 15, dy, 1, TS); if (!this.gbg(x, y + 1)) F(O, dx, dy + 15, TS, 1);
      /* sombra que proyectan los bloques sobre la pared */
      const S1 = 'rgba(8,5,20,.42)', S2 = 'rgba(8,5,20,.24)'; if (this.opaque(x, y - 1)) { F(S1, dx, dy, TS, 3); F(S2, dx, dy + 3, TS, 3); for (let q = 0; q < 16; q += 2) F(S2, dx + q, dy + 6, 1, 1); } if (this.opaque(x - 1, y)) { F(S1, dx, dy, 2, TS); F(S2, dx + 2, dy, 2, TS); } if (this.opaque(x + 1, y)) F(S2, dx + 14, dy, 2, TS); if (this.opaque(x, y + 1)) F(S2, dx, dy + 13, TS, 3);
    }
    for (let j = 0; j < CHK; j++) for (let i = 0; i < CHK; i++) {
      const x = X + i, y = Y + j, b = BLOCKS[this.get(x, y)], dx = i * TS, dy = j * TS; if (!b || b.liquid || b.anim || b.leaf) continue;
      if (b.trunk) {
        g.drawImage(b.cvs[0], 4, 0, 8, 16, dx + 4, dy, 8, 16); F('rgba(255,220,150,.16)', dx + 5, dy, 2, 16); F('rgba(20,10,30,.34)', dx + 9, dy, 3, 16); F(O, dx + 3, dy, 1, 16); F(O, dx + 12, dy, 1, 16);
        if (this.solid(x, y + 1)) { F(R.madera[2], dx + 2, dy + 12, 2, 4); F(R.madera[1], dx + 12, dy + 13, 2, 3); F(O, dx + 1, dy + 13, 1, 3); F(O, dx + 14, dy + 14, 1, 2); } else if (hash(x, y, 7) > .72) { const s = hash(x, y, 8) > .5; F(R.madera[2], s ? dx + 12 : dx, dy + 6, 4, 2); F(O, s ? dx + 12 : dx, dy + 8, 4, 1); F(R.hierba[3], s ? dx + 15 : dx, dy + 4, 2, 2); } continue;
      }
      if (b.mod && b.pix.w === 16 || !b.solid || b.clear) { this.tile(g, b, x, y, dx, dy); if (b.key === 'vidrio') F('rgba(190,240,255,.1)', dx, dy, 16, 16); continue; }
      this.tile(g, b, x, y, dx, dy); const op = (a, c) => { const o = BLOCKS[this.get(a, c)]; return o && o.solid && !o.clear; }, u = op(x, y - 1), d = op(x, y + 1), l = op(x - 1, y), r = op(x + 1, y);
      if (!l) { F('rgba(255,255,255,.13)', dx + 1, dy, 1, TS); F(O, dx, dy, 1, TS); } if (!r) { F('rgba(10,6,24,.3)', dx + 13, dy, 2, TS); F(O, dx + 15, dy, 1, TS); } if (!d) { F('rgba(10,6,24,.32)', dx, dy + 12, TS, 3); F(O, dx, dy + 15, TS, 1); }
      if (!u && !b.cover) { F('rgba(255,255,255,.26)', dx, dy + 1, TS, 1); F('rgba(255,255,255,.1)', dx, dy + 2, TS, 1); F(O, dx, dy, TS, 1); }
      if (b.cover) { const q = R[b.cover]; if (!u) { for (let p = 0; p < 16; p++) { const hh = 5 + (hash(x * 16 + p >> 1, y, 3) * 5 | 0); F(q[1], dx + p, dy + hh, 1, 1); F(q[2], dx + p, dy + 3, 1, hh - 3); F(q[3], dx + p, dy + 1, 1, hh > 7 ? 4 : 3); F(q[4], dx + p, dy, 1, hash(x * 16 + p, y, 4) > .6 ? 2 : 1); } F('rgba(20,12,26,.35)', dx, dy + 10, 16, 1); } for (const [o, ex, w] of [[l, 0, 1], [r, 14, -1]]) if (!o && !u) { F(q[3], dx + ex, dy + 1, 2, 7); F(q[1], dx + (w > 0 ? 0 : 15), dy + 2, 1, 8); F(q[4], dx + ex, dy, 2, 2); } }
      const wall = this.gbg(x, y), cr = (px, py) => wall ? F('#120c1c', px, py, 1, 1) : g.clearRect(px, py, 1, 1); if (!b.cover) { if (!u && !l) cr(dx, dy); if (!u && !r) cr(dx + 15, dy); } if (!d && !l) cr(dx, dy + 15); if (!d && !r) cr(dx + 15, dy + 15);
      /* rincones interiores */
      if (u && l && !op(x - 1, y - 1)) F(O, dx, dy, 1, 1); if (u && r && !op(x + 1, y - 1)) F(O, dx + 15, dy, 1, 1);
    }
    /* follaje con borde irregular; se incluye un margen para que no se corte entre trozos */
    for (let j = -1; j <= CHK; j++) for (let i = -1; i <= CHK; i++) {
      const x = X + i, y = Y + j, id = this.get(x, y), b = BLOCKS[id]; if (!b || !b.leaf || !this.in(x, y)) continue; const dx = i * TS, dy = j * TS, C = b.key === 'hojas' ? R.hierba : ['#122a33', '#1d4a4a', '#2c6a5a', '#47916a', '#7fbf86']; const lf = (a, c) => { const o = BLOCKS[this.get(a, c)]; return o && o.leaf; };
      const u = lf(x, y - 1), d = lf(x, y + 1), l = lf(x - 1, y), r = lf(x + 1, y), blob = (px, py, c, w, h) => { F(c, px + 1, py, w - 2, h); F(c, px, py + 1, w, h - 2); };
      for (const pass of [0, 1]) { const e = pass ? 0 : 1, q = c => pass ? c : C[0]; for (let p = 0; p < 16; p += 5) { const z = hash(x * 16 + p, y, 6) * 3 | 0, A = p < 5, Z = p > 9; if (!u && !(A && !l) && !(Z && !r)) blob(dx + p - 1 - e, dy - 2 - z - e, q(C[3]), 7 + e * 2, 6 + e * 2); if (!l && !(A && !u) && !(Z && !d)) blob(dx - 2 - z - e, dy + p - 1 - e, q(C[2]), 6 + e * 2, 7 + e * 2); if (!r && !(A && !u) && !(Z && !d)) blob(dx + 12 + z - e, dy + p - 1 - e, q(C[1]), 6 + e * 2, 7 + e * 2); if (!d && !(A && !l) && !(Z && !r)) blob(dx + p - 1 - e, dy + 12 + z - e, q(C[1]), 7 + e * 2, 5 + e * 2); }
        for (const [on, X0, Y0, c] of [[!u && !l, 2, 2, C[3]], [!u && !r, 8, 2, C[2]], [!d && !l, 2, 8, C[2]], [!d && !r, 8, 8, C[1]]]) if (on) blob(dx + X0 - e, dy + Y0 - e, q(c), 7 + e * 2, 7 + e * 2); }
    }
    for (let j = -1; j <= CHK; j++) for (let i = -1; i <= CHK; i++) {
      const x = X + i, y = Y + j, b = BLOCKS[this.get(x, y)]; if (!b || !b.leaf || !this.in(x, y)) continue; const dx = i * TS, dy = j * TS, lf = (a, c) => { const o = BLOCKS[this.get(a, c)]; return o && o.leaf; }; const tu = lf(x, y - 1), td = lf(x, y + 1), tl = lf(x - 1, y), tr = lf(x + 1, y), tx = b.cvs[0], IN = [6, 4, 3, 2, 1, 1]; for (let p = 0; p < 16; p++) { const n = p < 6 && !tu ? IN[p] : p > 9 && !td ? IN[15 - p] : 0, a = tl ? 0 : n, z = 16 - (tr ? 0 : n); g.drawImage(tx, (x * TS) % tx.width + a, (y * TS) % tx.height + p, z - a, 1, dx + a, dy + p, z - a, 1); }
      if (!lf(x, y - 1)) for (let p = tl ? 0 : 5; p < (tr ? 16 : 11); p += 3) F(b.key === 'hojas' ? R.hierba[4] : '#7fbf86', dx + p + (hash(x, p) * 2 | 0), dy - 1 + (hash(p, y, x) * 3 | 0), 2, 1); if (!lf(x, y + 1)) F('rgba(12,10,40,.3)', dx + (tl ? 0 : 3), dy + 10, 16 - (tl ? 0 : 3) - (tr ? 0 : 3), 4); if (!lf(x + 1, y)) F('rgba(12,10,40,.18)', dx + 11, dy + (tu ? 0 : 3), 4, 16 - (tu ? 0 : 3) - (td ? 0 : 3));
      if (b.key === 'hojas' && hash(x, y, 77) > .93) { F(R.rojo[1], dx + 6, dy + 7, 4, 4); F(R.rojo[3], dx + 6, dy + 6, 3, 4); F(R.rojo[5], dx + 6, dy + 7, 1, 1); }
    }
  }
}

/* ---------- Cielo ---------- */
const SKY = [ /* hora(0-1), arriba, medio, horizonte, luz */
  [0, '#0b0d24', '#141a40', '#263262', [.17, .2, .36]], [.2, '#0d1030', '#1c2350', '#3a3f78', [.2, .22, .4]], [.26, '#3a3f86', '#b0628e', '#ffb07a', [.72, .55, .55]], [.33, '#3f86d6', '#7dbcec', '#d6f0f4', [1, .97, .92]],
  [.66, '#3f86d6', '#7dbcec', '#d6f0f4', [1, .98, .92]], [.74, '#4a3f8c', '#d2607a', '#ffb45c', [.92, .62, .46]], [.8, '#17194a', '#4a2f6e', '#96507e', [.38, .3, .45]], [.87, '#0b0d24', '#141a40', '#263262', [.17, .2, .36]], [1.01, '#0b0d24', '#141a40', '#263262', [.17, .2, .36]]];
function skyAt(t, w = 0) { let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= t) i++; const a = SKY[i], b = SKY[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), m = j => mix(a[j], b[j], k), L = [0, 1, 2].map(j => lerp(a[4][j], b[4][j], k)); const lum = (L[0] + L[1] + L[2]) / 3, gr = mix('#10131f', '#6f7c8e', clamp(lum, 0, 1)), g = ['', 1, 2, 3].map((_, j) => j ? mix(m(j), gr, w * .72) : 0); return { c: g.slice(1), L: L.map((v, j) => lerp(v, lum * .62 + (j === 2 ? .04 : 0), w)), lum }; }
const Sky = {
  key: '', cv: null, hills: null, hk: '',
  grad(W, H, cols) { /* degradado por franjas con tramado */ const c = mk(W, H), g = c2(c), n = 14, im = g.createImageData(W, H), pal = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return hexInt(t < .55 ? mix(cols[0], cols[1], t / .55) : mix(cols[1], cols[2], (t - .55) / .45)); }); let k = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++, k += 4) { const v = pal[clamp(Math.floor(y / H * n + (bayer(x >> 1, y >> 1) - .5) * .8 + .5), 0, n)]; im.data[k] = v >> 16; im.data[k + 1] = v >> 8 & 255; im.data[k + 2] = v & 255; im.data[k + 3] = 255; } g.putImageData(im, 0, 0); return c; },
  bakeHills(s) {
    const out = []; for (let L = 0; L < 3; L++) { const c = mk(512, 150), g = c2(c), a = mix(s.c[2], ['#5a6fa0', '#3d5f80', '#23463f'][L], [.42, .62, .78][L] * clamp(s.lum + .25, .4, 1)), base = mix(a, '#0a0c1e', (1 - clamp(s.lum, 0, 1)) * .5), hi = mix(base, s.c[2], .35), dk = mix(base, '#0d0f26', .25), sn = mix('#eaf6ff', base, .45);
      for (let x = 0; x < 512; x++) { const f = x / 512 * 6.283; let h; if (L === 0) { h = 74 + 22 * Math.abs(((x * 5 / 512 + .2) % 1) - .5) * 2 + 18 * Math.abs(((x * 11 / 512) % 1) - .5) * 2 + Math.sin(f * 40) * 1.5; } else if (L === 1) h = 54 + Math.sin(f * 3) * 13 + Math.sin(f * 7 + 1) * 6 + Math.sin(f * 23) * 1.5; else h = 34 + Math.sin(f * 2 + 2) * 9 + Math.sin(f * 9) * 3;
        h = Math.round(h); const y = 150 - h, slope = L === 0 ? (((x * 5 / 512 + .2) % 1) < .5) : false; g.fillStyle = base; g.fillRect(x, y, 1, h); if (L === 0) { g.fillStyle = slope ? dk : hi; for (let q = y; q < 150; q += 1) if (bayer(x, q) > (q - y) / 60) g.fillRect(x, q, 1, 1); if (h > 92) { g.fillStyle = sn; g.fillRect(x, y, 1, Math.max(1, (h - 90) * .7 + hash(x, 1) * 3)); } } else { g.fillStyle = hi; g.fillRect(x, y, 1, 2); }
        if (L && x % (L === 1 ? 9 : 14) === 0) { const z = (L === 1 ? 7 : 14) + hash(x, L) * 7 | 0; g.fillStyle = dk; for (let q = 0; q < z; q++) { const w = Math.floor((q % (L === 1 ? 4 : 5)) * .7 + q * .28) + 1; g.fillRect(x - w, y - z + q + 3, w * 2 + 1, 1); } g.fillStyle = hi; for (let q = 1; q < z; q += 2) g.fillRect(x - Math.floor(q * .3) - 1, y - z + q + 3, 1, 1); } } out.push(c); }
    return out;
  },
  clouds: null,
  draw(g, W, H, t, wet, camx, camy, now) {
    const q = Math.round(t * 240) / 240, w = Math.round(wet * 8) / 8, s = skyAt(q, w), key = W + 'x' + H + '|' + q + '|' + w; if (key !== this.key) { this.key = key; this.cv = this.grad(W, H, s.c); } g.drawImage(this.cv, 0, 0);
    const hk = Math.round(q * 60) + '|' + w; if (hk !== this.hk) { this.hk = hk; this.hills = this.bakeHills(s); }
    const night = clamp(1 - s.lum * 1.7, 0, 1) * (1 - w); if (night > .05) for (let i = 0; i < 90; i++) { const x = hash(i, 1, 5) * W, y = hash(i, 2, 5) * H * .7, tw = Math.sin(now / 500 + i * 7); if (tw < -.75) continue; g.globalAlpha = night * (i % 3 ? .55 : 1); g.fillStyle = i % 5 ? '#cdd8ff' : '#ffe9b8'; g.fillRect(x | 0, y | 0, 1, 1); if (i % 11 === 0 && tw > .3) { g.globalAlpha *= .5; g.fillRect((x | 0) - 1, y | 0, 3, 1); g.fillRect(x | 0, (y | 0) - 1, 1, 3); } } g.globalAlpha = 1;
    const body = (p, moon) => { const a = Math.PI * p, x = Math.round(W * .5 - Math.cos(a) * W * .46), y = Math.round(H * .72 - Math.sin(a) * H * .58); if (w < .9) drawGlow(g, x, y, moon ? 34 : 56, moon ? '#7f9be8' : '#ffc870', moon ? .4 : .6); this.disc(g, x, y, moon); };
    if (t > .22 && t < .82) body((t - .22) / .6, false); else body(((t + 1 - .78) % 1) / .48, true);
    if (!this.clouds) this.clouds = [0, 1, 2, 3, 4].map(i => cloudPix(i)); const cc = mix(s.c[2], '#ffffff', .55 * clamp(s.lum + .1, 0, 1)), cd = mix(s.c[1], s.c[2], .5); this.tint(cc, cd);
    const n = 7 + w * 9; for (let i = 0; i < n; i++) { const c = this.ct[i % 5], sp = 3 + (i % 3) * 2, x = ((hash(i, 3) * (W + 160) + now / 1000 * sp - camx * .06 * (1 + i % 3 * .4)) % (W + 160) + W + 160) % (W + 160) - 100; g.globalAlpha = .55 + (i % 3) * .15; g.drawImage(c, x | 0, (10 + hash(i, 4) * H * .36) | 0); } g.globalAlpha = 1;
    this.hills.forEach((c, L) => { const o = -Math.round(camx * [.08, .18, .32][L]), y = Math.round(H - 150 + [-6, 10, 24][L] - (camy - 560) * [.05, .1, .17][L]); for (let x = ((o % 512) + 512) % 512 - 512; x < W; x += 512) g.drawImage(c, x, y); if (y + 150 < H) { g.fillStyle = c._b || (c._b = '#' + [...c2(c).getImageData(3, 149, 1, 1).data].slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join('')); g.fillRect(0, y + 150, W, H - y - 150); } });
    return s;
  },
  disc(g, x, y, moon) { const k = moon ? 'mo' : 'su'; if (!this[k]) { const p = new Pix(26, 26); if (moon) { p.ball(13, 13, 10, 10, ['#8f9cc8', '#b9c6e4', '#dfe8f5', '#f6fbff'], { dither: .8 }); [[9, 10, 2], [16, 15, 3], [14, 7, 1.5], [9, 17, 1.5]].forEach(([a, b, r]) => p.ball(a, b, r, r, ['#8f9cc8', '#a5b2d6'])); } else { p.ball(13, 13, 12, 12, ['#ffd566', '#ffe48a', '#fff2b8'], { dither: 1 }); p.ball(13, 13, 8.5, 8.5, ['#fff4c0', '#fffbe6', '#ffffff']); } this[k] = p.canvas(); } g.drawImage(this[k], x - 13, y - 13); },
  tk: '', ct: null, tint(a, b) { if (this.tk === a + b) return; this.tk = a + b; this.ct = this.clouds.map(p => p.map(v => v === 3 ? hexInt(mix(a, '#ffffff', .35)) : v === 2 ? hexInt(a) : hexInt(mix(a, b, .6))).canvas()); },
};
function cloudPix(i) { const p = new Pix(100, 34), n = 7; for (let k = 0; k < n; k++) { const x = 16 + k * 11, r = 6 + hash(i, k) * 8 * Math.sin((k + .8) / n * 3); p.ball(x, 26 - r * .55, r * 1.25, r, [1, 2, 2, 3], { dither: .7 }); } p.rect(0, 28, 100, 6, null); return p; }
