'use strict';
/* ---------- Letra a mano para los letreros (estilo DIBUJOS): trazos de un píxel, copiados de las mayúsculas de sus dibujos ----------
   Cada letra es una lista de trazos; cada trazo, parejas x,y en una cuadrícula de 8 de alto (0 arriba, 8 abajo). */
const MANO = (() => {
  const L = {
    A: '083068 0555', B: '0008 0040523404 3455574808', C: '602002062868', D: '0008 003052563808', E: '50000858 0444', F: '500008 0444', G: '60200206285855 5535', H: '0008 5058 0454', I: '0308 0000', J: '205056381806', K: '0008 500458', L: '000858', M: '0810355068', N: '08005850',
    O: '301002061848565230', P: '0008 0040523505', Q: '301002061848565230 3669', R: '0008 0040523404 2458', S: '5010021344564808', T: '0060 3038', U: '000618485650', V: '003860', W: '0028436880', X: '0058 5008', Y: '003460 3438', Z: '00500858',
    0: '20100206183846423020', 1: '022028', 2: '01103042430848', 3: '00402445473808', 4: '300555 4348', 5: '4000033446473808', 6: '401002061838463404', 7: '005018', 8: '103041433414030110 1405071838474534', 9: '42130210304238',
    '¡': '0000 0309', '!': '0005 0808', '¿': '3030 333506184857', '?': '011040523435 3838', '<': '500458', '>': '005408', '|': '0009', '.': '0808', ',': '1709', ':': '0303 0707', '-': '0545', '+': '0545 2327', '(': '20020628', ')': '00222608', '"': '0002 2022', "'": '0002', '/': '5008', '·': '0404', '%': '5008 0101 5757', '…': '0808 2828 4848', '=': '0353 0656', '×': '0347 4307',
  };
  const P = {}; for (const k in L) { const t = L[k].split(' ').map(s => s.match(/\d\d/g).map(q => [+q[0], +q[1]])); P[k] = { t, w: Math.max(...t.flat().map(q => q[0])) }; }
  const TILDE = { Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U' };
  for (const k in TILDE) { const b = P[TILDE[k]], m = b.w / 2; P[k] = { t: (k === 'Í' ? b.t.slice(0, 1) : b.t).concat([[[m + 1.6, k === 'Í' ? -1 : -3], [m, k === 'Í' ? 1 : -1.5]]]), w: k === 'Í' ? 1.6 : b.w }; }
  P.Ñ = { t: P.N.t.concat([[[1, -1.5], [2, -2.6], [3, -1.6], [4.4, -2.6]]]), w: P.N.w }; P.Ü = { t: P.U.t.concat([[[1, -2], [1, -2]], [[4, -2], [4, -2]]]), w: P.U.w };
  const AIRE = 2.4, HUECO = 4, guarda = new Map(), az = (a, b, c) => hash(a * 7 + b, b * 13 + c, 41 + c) - .5;
  return {
    sabe: s => { for (const c of s) if (c !== ' ' && !P[c]) return false; return true; },
    ancho: (s, h, q = 1) => { let w = 0; for (const c of s) w += (c === ' ' ? HUECO : P[c].w + AIRE) * h / 8 * q; return Math.ceil(w - AIRE * h / 8 * q + 1); },
    dibujo(s, h, col, q = 1) {
      const key = h + col + q + s; let r = guarda.get(key); if (r) return r; if (guarda.size > 500) guarda.clear();
      const u = h / 8, top = Math.ceil(h * .55), c = mk(this.ancho(s, h, q) + 4, Math.ceil(h * 1.25) + top + 2), g = c2(c); g.fillStyle = col; let x = 1, i = 0;
      for (const ch of s) {
        i++; if (ch === ' ') { x += HUECO * u * q; continue; }
        /* nunca salen dos letras iguales: cambian un poco de altura y de tamaño */
        const k = ch.charCodeAt(0), e = 1 + az(k, i, 1) * (h > 14 ? .22 : .12), dy = Math.round(az(k, i, 2) * h * (h > 14 ? .2 : .17)), y = top + dy + h * (1 - e), tb = h > 14 ? .55 : 0;
        for (const tr of P[ch].t) { const p = tr.map(([a, b], j) => [Math.round(x + (a + (tb && a ? az(k + j, i, 3) * tb : 0)) * u * q), Math.round(y + (b + (tb ? az(k + j, i, 4) * tb : 0)) * u * e)]); for (let j = 0; j < Math.max(1, p.length - 1); j++) { const [a, b] = p[j], [d, f] = p[j + 1] || p[j], n = Math.max(Math.abs(d - a), Math.abs(f - b), 1); for (let m = 0; m <= n; m++) g.fillRect(Math.round(a + (d - a) * m / n), Math.round(b + (f - b) * m / n), 1, 1); } }
        x += (P[ch].w + AIRE) * u * q;
      }
      r = { c, top }; guarda.set(key, r); return r;
    },
  };
})();
/* escribe a mano; y = borde de arriba de las mayúsculas. o: {h: alto, a: 'c'|'r', w: ancho máximo}. Si no cabe o falta una letra, usa la letra normal. Devuelve el ancho */
function letrero(g, s, x, y, col = '#ffffff', o = {}) {
  s = String(s).toUpperCase(); let h = o.h || 9, q = 1; const T = o.w || 9999; if (!s) return 0;
  if (MANO.sabe(s)) {
    while (h > 9 && MANO.ancho(s, h) > T) h--; if (MANO.ancho(s, h) > T) q = Math.max(.01, Math.floor(T / MANO.ancho(s, h) * 20) / 20);
    if (q >= (o.q || .7)) { const w = MANO.ancho(s, h, q), d = MANO.dibujo(s, h, col, q); g.drawImage(d.c, Math.round(x - (o.a === 'c' ? w / 2 : o.a === 'r' ? w : 0)) - 1, Math.round(y + ((o.h || 9) - h) / 2) - d.top); return w; }
  }
  let t = s; while (t.length > 1 && textW(t) > T) t = t.slice(0, -1); text(g, t, x, y + Math.max(0, (o.h || 9) - 7 >> 1), col, { a: o.a, sh: null }); return textW(t);
}
