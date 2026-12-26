'use strict';
/* Sonido sintetizado: no hay archivos de audio. La música del jefe puede ser una canción del teléfono, que reproduce Android */
const Snd = {
  ac: null, on: store.get('snd') !== false, mus: store.get('mus') !== false, last: {},
  init() { if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; } try { const A = window.AudioContext || window.webkitAudioContext; this.ac = new A(); this.out = this.ac.createGain(); this.out.gain.value = .5; this.out.connect(this.ac.destination); const n = this.ac.sampleRate, b = this.ac.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.nb = b; this.next = this.ac.currentTime + 1; } catch (e) { this.on = false; } },
  tone(f, f2, t, v = .15, type = 'square', at = 0) { const a = this.ac, s = a.currentTime + at, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), s + t); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + t); o.connect(g); g.connect(this.out); o.start(s); o.stop(s + t); },
  noise(t, v, f, q = 1, f2) { const a = this.ac, s = a.currentTime, n = a.createBufferSource(), g = a.createGain(), b = a.createBiquadFilter(); n.buffer = this.nb; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, s); if (f2) b.frequency.exponentialRampToValueAtTime(f2, s + t); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + t); n.connect(b); b.connect(g); g.connect(this.out); n.start(s, Math.random() * .5, t); },
  play(k, vol = 1) {
    if (!this.on || !this.ac || vol < .04) return; const n = performance.now(); if (n - (this.last[k] || 0) < 45) return; this.last[k] = n; const r = rnd(.92, 1.08), T = (a, b, c, d, e, f) => this.tone(a * r, b * r, c, d * vol, e, f), N = (a, b, c, d, e) => this.noise(a, b * vol, c * r, d, e);
    switch (k) {
      case 'soft': N(.12, .5, 420, .8); break; case 'stone': N(.09, .5, 1500, 1.4); T(190, 90, .06, .08); break; case 'wood': N(.08, .4, 700, 3); T(230, 130, .07, .1, 'triangle'); break; case 'glass': T(1900, 2600, .1, .06, 'triangle'); N(.14, .3, 4200, 2); break;
      case 'metal': T(1500, 900, .08, .06, 'triangle'); N(.05, .25, 3600, 3); break; case 'romper': N(.16, .6, 1900, 1, 500); T(620, 150, .18, .12, 'square'); break;
      case 'place': T(260, 170, .07, .12, 'triangle'); N(.05, .3, 600, 1); break; case 'pick': T(520, 980, .09, .08, 'square'); break; case 'swing': N(.12, .22, 900, 1, 2200); break; case 'hit': N(.1, .5, 500, 1); T(240, 80, .1, .14); break; case 'hurt': T(420, 130, .2, .18, 'sawtooth'); break;
      case 'jump': T(220, 420, .1, .05, 'triangle'); break; case 'ui': T(620, 760, .05, .07); break; case 'craft': T(520, 520, .07, .08); T(780, 780, .1, .08, 'square', .07); break; case 'eat': N(.08, .4, 900, 2); T(180, 220, .1, .06, 'triangle', .08); break; case 'bow': T(700, 220, .12, .08, 'triangle'); N(.1, .2, 2400, 1); break;
      case 'boom': N(.8, 1.1, 260, .5, 50); T(110, 30, .6, .3, 'sawtooth'); break; case 'trueno': N(1.7, .9, 180, .4, 45); break; case 'craneo': T(300, 90, .3, .08, 'sawtooth'); break; case 'rugido': T(90, 38, 1.5, .28, 'sawtooth'); T(140, 50, 1.3, .16, 'square'); N(1.4, .5, 300, .7, 80); break; case 'muerte': T(300, 60, .6, .15, 'square'); break; case 'chat': T(900, 1200, .06, .06, 'triangle'); break; case 'win': [523, 659, 784, 1047].forEach((f, i) => T(f, f, .22, .1, 'square', i * .13)); break;
    }
  },
  propia: !!(NB && NB.hasBossMusic && NB.hasBossMusic()), suena: false,
  /* avisa a Android sólo cuando cambia; true si la canción elegida sustituye a la melodía */
  jefe(hay) { const si = hay && this.propia && this.mus && this.on; if (si !== this.suena) { this.suena = si; NB.bossMusic(si); } return si; },
  /* melodía tranquila generada sobre una escala pentatónica */
  music(mood) {
    if (this.jefe(mood === 'jefe')) return; if (!this.mus || !this.on || !this.ac || this.ac.state !== 'running') return; const a = this.ac; if (this.next < a.currentTime) this.next = a.currentTime + .1; if (this.next - a.currentTime > .3) return;
    this.st = (this.st || 0) + 1; const boss = mood === 'jefe', beat = boss ? .2 : .42, sc = boss ? [0, 1, 5, 7, 8] : mood === 'noche' ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9], root = boss ? 98 : mood === 'noche' ? 196 : 220, at = this.next - a.currentTime, f = (i, o = 0) => root * 2 ** ((sc[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5) + o) / 12), bar = this.st >> 3;
    if (boss) { this.tone(f(0, -12), f(0, -12), .16, .1, 'sawtooth', at); if (this.st % 4 === 2) this.tone(f([4, 3, 2, 1][bar % 4]), f([4, 3, 2, 1][bar % 4]), .3, .06, 'square', at); }
    else if (bar % 6 < 4) { if (hash(this.st % 16, bar >> 2, 3) > .45) { const n = Math.floor(hash(this.st % 16, bar >> 2, 4) * 8); this.tone(f(n), f(n), 1.1, .05, 'triangle', at); this.tone(f(n) * 2, f(n) * 2, .5, .012, 'sine', at); } if (this.st % 8 === 0) { const n = [0, 3, 1, 2][bar % 4]; this.tone(f(n, -12), f(n, -12), 3, .05, 'sine', at); this.tone(f(n + 2, -12), f(n + 2, -12), 3, .035, 'sine', at); } }
    this.next += beat;
  },
};
