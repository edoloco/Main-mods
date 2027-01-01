'use strict';
/* ---------- Catálogo de bloques y objetos ---------- */
/* hard: segundos con la mano; pick: nivel de pico necesario; tool: herramienta que acelera */
const BLOCKS = [null], BID = {}, ITEMS = {};
const DEF_BLOCKS = [
  ['hierba', 'Hierba', { hard: .7, tex: 'tierra', drop: 'tierra', cover: 'hierba', snd: 'soft' }], ['tierra', 'Tierra', { hard: .6, snd: 'soft' }], ['piedra', 'Piedra', { hard: 2.2, pick: 1, drop: 'adoquin' }],
  ['arena', 'Arena', { hard: .5, fall: 1, snd: 'soft' }], ['nieve', 'Tierra nevada', { hard: .6, tex: 'tierra', cover: 'nieve', drop: 'tierra', snd: 'soft' }], ['tronco', 'Tronco', { hard: 1.4, tool: 'hacha', snd: 'wood' }],
  ['hojas', 'Hojas', { hard: .2, solid: 0, leaf: 1, snd: 'soft' }], ['tablas', 'Tablas', { hard: 1.2, tool: 'hacha', snd: 'wood' }], ['adoquin', 'Adoquín', { hard: 2.2, pick: 1 }],
  ['carbon_mena', 'Mena de carbón', { hard: 2.6, pick: 1, drop: 'carbon' }], ['hierro_mena', 'Mena de hierro', { hard: 3, pick: 2, drop: 'hierro' }], ['oro_mena', 'Mena de oro', { hard: 3.2, pick: 3, drop: 'oro' }],
  ['cristal_mena', 'Mena de cristal', { hard: 3.8, pick: 3, drop: 'cristal', light: [.1, .4, .38] }], ['amatista_mena', 'Mena de amatista', { hard: 3.4, pick: 2, drop: 'amatista', light: [.3, .14, .42] }],
  ['antorcha', 'Antorcha', { hard: .05, solid: 0, anim: 1, light: [1, .72, .4], snd: 'wood' }], ['mesa', 'Mesa de trabajo', { hard: 1.4, tool: 'hacha', solid: 0, snd: 'wood' }], ['horno', 'Horno', { hard: 2.4, pick: 1, solid: 0, light: [.62, .36, .14] }],
  ['vidrio', 'Vidrio', { hard: .3, clear: 1, snd: 'glass' }], ['ladrillo', 'Ladrillo', { hard: 2.4, pick: 1 }], ['agua', 'Agua', { solid: 0, liquid: 1, noitem: 1 }], ['lava', 'Lava', { solid: 0, liquid: 1, light: [1, .42, .12], noitem: 1 }],
  ['piedra_umbria', 'Piedra umbría', { hard: 6, pick: 3 }], ['flor_roja', 'Amapola', { hard: .05, solid: 0, plant: 1, snd: 'soft' }], ['flor_azul', 'Campanilla', { hard: .05, solid: 0, plant: 1, snd: 'soft' }], ['pasto', 'Pasto', { hard: .05, solid: 0, plant: 1, anim: 1, drop: null, snd: 'soft' }],
  ['seta', 'Seta', { hard: .05, solid: 0, plant: 1, snd: 'soft', light: [.16, .07, .06] }], ['cactus', 'Cactus', { hard: .5, solid: 0, spike: 1, snd: 'soft' }], ['escalera', 'Escalera', { hard: .5, solid: 0, ladder: 1, tool: 'hacha', snd: 'wood' }], ['dinamita', 'Dinamita', { hard: .3, snd: 'soft' }],
  ['roca_eterna', 'Roca eterna', { hard: Infinity }], ['arenisca', 'Arenisca', { hard: 1.6, pick: 1 }], ['lampara', 'Lámpara', { hard: .5, light: [1, .85, .55], snd: 'glass' }], ['hojas_pino', 'Hojas de pino', { hard: .2, solid: 0, leaf: 1, snd: 'soft' }],
  ['hielo', 'Hielo', { hard: .6, ice: 1, snd: 'glass' }], ['puerta', 'Puerta', { hard: .8, tool: 'hacha', door: 1, clear: 1, snd: 'wood' }], ['puerta_abierta', 'Puerta', { hard: .8, solid: 0, drop: 'puerta', noitem: 1, snd: 'wood' }], ['plataforma', 'Plataforma', { hard: .4, solid: 0, plat: 1, snd: 'wood' }],
  ['arbol', 'Árbol', { hard: 1.5, solid: 0, tex: 'tronco', tool: 'hacha', drop: 'tronco', noitem: 1, trunk: 1, snd: 'wood' }], ['arbusto', 'Arbusto seco', { hard: .05, solid: 0, plant: 1, drop: 'palo', snd: 'wood' }], ['pasto_nieve', 'Pasto nevado', { hard: .05, solid: 0, plant: 1, anim: 1, drop: null, noitem: 1, snd: 'soft' }],
  ['cofre', 'Cofre', { hard: 1.4, tool: 'hacha', solid: 0, snd: 'wood' }], ['cama', 'Cama', { hard: .6, tool: 'hacha', solid: 0, icon: 'cama', snd: 'wood' }], ['cama_pie', 'Cama', { hard: .6, tool: 'hacha', solid: 0, drop: 'cama', noitem: 1, snd: 'wood' }],
  /* cargador de rebotyck-lova: de noche se apaga a su lado */
  ['cargador', 'Cargador', { hard: 1.2, solid: 0, icon: 'cargador', light: [.12, .34, .5], snd: 'wood' }],
  ['arena_almas', 'Arena de almas', { hard: .7, snd: 'soft' }], ['calavera_umbria', 'Calavera umbría', { hard: .6 }], ['bloque_comandos', 'Bloque de comandos', { hard: 1.2, light: [.5, .35, .15] }],
  /* brote: 1 recién plantado, 2 arbolito; con el tiempo se vuelve árbol (G.tickBrotes) */
  ['brote', 'Brote de árbol', { hard: .05, solid: 0, plant: 1, anim: 1, brote: 1, snd: 'soft' }], ['brote_pino', 'Brote de pino', { hard: .05, solid: 0, plant: 1, anim: 1, brote: 1, pino: 1, snd: 'soft' }],
  ['arbolito', 'Arbolito', { hard: .3, solid: 0, plant: 1, anim: 1, brote: 2, drop: 'brote', noitem: 1, snd: 'wood' }], ['arbolito_pino', 'Arbolito de pino', { hard: .3, solid: 0, plant: 1, anim: 1, brote: 2, pino: 1, drop: 'brote_pino', noitem: 1, snd: 'wood' }],
];
const DEF_ITEMS = [
  ['palo', 'Palo'], ['carbon', 'Carbón'], ['hierro', 'Hierro crudo'], ['oro', 'Oro crudo'], ['lingote_hierro', 'Lingote de hierro'], ['lingote_oro', 'Lingote de oro'], ['cristal', 'Cristal'], ['amatista', 'Amatista'],
  ['manzana', 'Manzana', { kind: 'comida', power: 4 }], ['manzana_dorada', 'Manzana dorada', { kind: 'comida', power: 20 }], ['carne', 'Carne cruda', { kind: 'comida', power: 3 }], ['carne_asada', 'Carne asada', { kind: 'comida', power: 8 }],
  ['lana', 'Lana'], ['pluma', 'Pluma'], ['hueso', 'Hueso'], ['gel', 'Gel de babosa'], ['flecha', 'Flecha'], ['cuero', 'Cuero'], ['arco', 'Arco', { kind: 'arco', power: 6, max: 1, dur: 384 }],
  ['amuleto_umbrio', 'Amuleto umbrío', { kind: 'invoca', power: 0, desc: 'Úsalo para sacar las piezas del jefe y la bomba.' }], ['bomba_formidable', 'Bomba formidable', { kind: 'bomba', power: 0, max: 9, desc: 'Tírasela al jefe cuando tenga tres cabezas.' }], ['nucleo_umbrio', 'Núcleo umbrío'],
];
/* dur: usos que aguanta; los mismos valores que en los juegos de este tipo */
const DUR = { madera: 59, piedra: 131, hierro: 250, cristal: 1561, umbria: 2031 };
const TIER = { madera: [1, 'de madera', 2.2, 4], piedra: [2, 'de piedra', 3.4, 5], hierro: [3, 'de hierro', 5, 7], cristal: [4, 'de cristal', 7.5, 10], umbria: [5, 'umbría', 10, 18] };
for (const m in TIER) { const [lv, n, sp, dm] = TIER[m], dur = DUR[m]; DEF_ITEMS.push(['pico_' + m, 'Pico ' + n.replace('umbría', 'umbrío'), { kind: 'pico', lv, speed: sp, power: Math.ceil(dm / 2), max: 1, dur }], ['hacha_' + m, 'Hacha ' + n, { kind: 'hacha', lv, speed: sp, power: Math.ceil(dm * .8), max: 1, dur }], ['espada_' + m, 'Espada ' + n, { kind: 'espada', power: dm, max: 1, dur }]); }
/* armaduras: [letra, nombre, protección y aguante de casco, peto, pantalón y botas, dureza] */
const PARTES = [['casco', 'Casco', 5], ['peto', 'Peto', 8], ['pantalon', 'Pantalón', 7], ['botas', 'Botas', 4]];
const ARMAD = { cuero: ['c', 'de cuero', [1, 3, 2, 1], [55, 80, 75, 65], 0], oro: ['o', 'de oro', [2, 5, 3, 1], [77, 112, 105, 91], 0], hierro: ['h', 'de hierro', [2, 6, 5, 2], [165, 240, 225, 195], 0], cristal: ['d', 'de cristal', [3, 8, 6, 3], [363, 528, 495, 429], 2], umbria: ['u', 'umbrío', [3, 8, 6, 3], [407, 592, 555, 481], 3] };
for (const m in ARMAD) { const [mi, n, def, dur, ten] = ARMAD[m]; PARTES.forEach(([k, q], i) => DEF_ITEMS.push([k + '_' + m, q + ' ' + (m === 'umbria' && k === 'botas' ? 'umbrías' : n), { kind: 'armadura', parte: i, mi, def: def[i], ten, dur: dur[i], max: 1 }])); }

/* receta: [resultado, cantidad, ingredientes, estación] */
const RECIPES = [
  ['tablas', 4, { tronco: 1 }], ['palo', 4, { tablas: 2 }], ['mesa', 1, { tablas: 4 }], ['antorcha', 4, { palo: 1, carbon: 1 }], ['antorcha', 2, { palo: 1, gel: 1 }],
  ['pico_madera', 1, { tablas: 3, palo: 2 }, 'mesa'], ['espada_madera', 1, { tablas: 2, palo: 1 }, 'mesa'], ['hacha_madera', 1, { tablas: 3, palo: 2 }, 'mesa'],
  ['pico_piedra', 1, { adoquin: 3, palo: 2 }, 'mesa'], ['espada_piedra', 1, { adoquin: 2, palo: 1 }, 'mesa'], ['hacha_piedra', 1, { adoquin: 3, palo: 2 }, 'mesa'], ['horno', 1, { adoquin: 8 }, 'mesa'], ['cofre', 1, { tablas: 8 }, 'mesa'], ['cama', 1, { lana: 3, tablas: 3 }, 'mesa'], ['cargador', 1, { lingote_hierro: 4, palo: 3 }, 'mesa'],
  ['lingote_hierro', 1, { hierro: 1, carbon: 1 }, 'horno'], ['lingote_oro', 1, { oro: 1, carbon: 1 }, 'horno'], ['carne_asada', 1, { carne: 1 }, 'horno'], ['vidrio', 2, { arena: 2 }, 'horno'], ['ladrillo', 4, { tierra: 4, carbon: 1 }, 'horno'], ['piedra', 1, { adoquin: 1 }, 'horno'],
  ['pico_hierro', 1, { lingote_hierro: 3, palo: 2 }, 'mesa'], ['espada_hierro', 1, { lingote_hierro: 2, palo: 1 }, 'mesa'], ['hacha_hierro', 1, { lingote_hierro: 3, palo: 2 }, 'mesa'],
  ['pico_cristal', 1, { cristal: 3, palo: 2 }, 'mesa'], ['espada_cristal', 1, { cristal: 2, palo: 1 }, 'mesa'], ['hacha_cristal', 1, { cristal: 3, palo: 2 }, 'mesa'],
  ['arco', 1, { palo: 3, lana: 2 }, 'mesa'], ['flecha', 8, { palo: 2, adoquin: 1, pluma: 1 }, 'mesa'], ['flecha', 6, { palo: 2, hueso: 1 }, 'mesa'], ['puerta', 2, { tablas: 4 }, 'mesa'], ['escalera', 4, { palo: 5 }], ['plataforma', 4, { tablas: 2 }],
  ['arenisca', 4, { arena: 4 }], ['lampara', 1, { vidrio: 2, antorcha: 1 }, 'mesa'], ['dinamita', 2, { arena: 2, carbon: 2, gel: 1 }, 'mesa'], ['manzana_dorada', 1, { manzana: 1, lingote_oro: 2 }, 'mesa'],
  ['pico_umbria', 1, { nucleo_umbrio: 1, amatista: 3 }, 'mesa'], ['espada_umbria', 1, { nucleo_umbrio: 1, cristal: 3 }, 'mesa'], ['hacha_umbria', 1, { nucleo_umbrio: 1, lingote_hierro: 3 }, 'mesa'],
];
for (const [m, k] of [['cuero', 'cuero'], ['oro', 'lingote_oro'], ['hierro', 'lingote_hierro'], ['cristal', 'cristal']]) for (const [p, , n] of PARTES) RECIPES.push([p + '_' + m, 1, { [k]: n }, 'mesa']);
for (const [p] of PARTES) RECIPES.push([p + '_umbria', 1, { nucleo_umbrio: 1, [p + '_cristal']: 1 }, 'mesa']);
const BOSS_RECIPES = [['arena_almas', 3, { arena: 3, hueso: 1 }, 'mesa'], ['calavera_umbria', 1, { hueso: 2, carbon: 1 }, 'mesa'], ['bloque_comandos', 1, { lingote_oro: 1, amatista: 2 }, 'mesa'], ['bomba_formidable', 1, { dinamita: 2, amatista: 2 }, 'mesa']], PIEZAS = [['arena_almas', 3], ['bloque_comandos', 1], ['calavera_umbria', 3], ['bomba_formidable', 1]];

/* criaturas de base: w,h = caja de choque */
const MOBS = {
  oveja: { name: 'Oveja', hp: 8, w: 18, h: 18, speed: 22, ai: 'pasivo', drop: [['lana', 1, 2], ['carne', 1, 1]] }, cerdo: { name: 'Cerdito', hp: 8, w: 18, h: 16, speed: 24, ai: 'pasivo', drop: [['carne', 1, 3], ['cuero', 1, 2]] }, gallina: { name: 'Gallina', hp: 4, w: 12, h: 14, speed: 20, ai: 'pasivo', drop: [['pluma', 1, 2], ['carne', 1, 1]] },
  zombi: { name: 'Zombi', hp: 16, w: 10, h: 28, speed: 32, dmg: 3, ai: 'agresivo', rig: 'zombi', burn: 1, drop: [['hueso', 0, 1], ['carbon', 0, 1]] }, esqueleto: { name: 'Esqueleto', hp: 13, w: 10, h: 28, speed: 28, dmg: 2, ai: 'arquero', rig: 'hueso', burn: 1, drop: [['hueso', 1, 2], ['flecha', 0, 3]] },
  babosa: { name: 'Babosa', hp: 9, w: 18, h: 14, speed: 50, dmg: 2, ai: 'saltarin', drop: [['gel', 1, 2]] }, murcielago: { name: 'Murciélago', hp: 5, w: 12, h: 10, speed: 46, dmg: 1, ai: 'volador', drop: [] },
};
const MOBDEF = {};

/* ---------- Mods: datos puros, nunca código, para poder compartirlos sin riesgo ---------- */
const WHEN = ['Al romper', 'Al colocar', 'Al pisar', 'Al derrotar', 'Al usar'], THEN = ['Explotar', 'Crear criatura', 'Dar objeto', 'Gran salto', 'Curar', 'Lanzar rayo', 'Cambiar clima', 'Mostrar mensaje'];
const DEF_WORLD = { gravedad: 100, salto: 100, velocidad: 100, dia: 100, dano: 100, criaturas: 100 };
const BUILTIN = [
  { id: 'tormenta_umbria', name: 'COMBATE: TORMENTA UMBRÍA', author: 'Mine-Mods', desc: 'Trae al jefe final: ponlo en forma de T: bloque de comandos en el centro, arena de almas a los lados y debajo, y tres calaveras arriba. Crece comiendo bloques. Con tres cabezas, tírale la Bomba formidable; con nueve, entra por su agujero, derrota a las cabezas y golpea cuatro veces el cubo.', builtin: 1, boss: 1, blocks: [], items: [], mobs: [], rules: [], world: {} },
  { id: 'luna_saltarina', name: 'LUNA SALTARINA', author: 'Mine-Mods', desc: 'Gravedad de luna: saltas muy alto y caes flotando.', builtin: 1, icon: 'luna', blocks: [], items: [], mobs: [], rules: [], world: { gravedad: 45, salto: 110 } },
  { id: 'fiesta_babosas', name: 'FIESTA DE BABOSAS', author: 'Mine-Mods', desc: 'Al derrotar una babosa aparecen dos murciélagos y al colocar una flor cae un rayo. Un ejemplo para aprender a hacer reglas.', builtin: 1, icon: 'babosa', blocks: [], items: [], mobs: [], rules: [{ w: 3, a: 'babosa', t: 1, b: 'murcielago' }, { w: 3, a: 'babosa', t: 1, b: 'murcielago' }, { w: 1, a: 'flor_roja', t: 5, b: '' }], world: { criaturas: 180 } },
  /* la cara es la de su dibujo de Ajustes */
  { id: 'horror', name: 'HORROR', author: 'Mine-Mods', desc: 'Una criatura que sonríe y te persigue. De noche no aparece cerca de las luces.', builtin: 1, icon: 'horror', blocks: [], items: [], mobs: [{ id: 'horror_sonrisa', name: 'Sonrisa', frames: ['00000000000000000000000000000000000055000055000000005500005500000000550000550000050000000000005005500000000005500505000000005050050055000055005000500055550005000050000050000500000500005000500000005555555500000000000000000000.000........000..000........000.', '00000000000000000000550000550000000055000055000000005500005500000000000000000000050000000000005005500000000005500505000000005050050055000055005000500055550005000050000050000500000500005000500000005555555500000000000000000000...000....000......000....000...'], ai: 'agresivo', hp: 24, dmg: 3, speed: 38, size: 2, drop: 'carbon' }], rules: [], world: { dia: 130 } },
];
const MODS = { on: store.get('mods_on') || [], mine: (store.get('mods_mine') || []).map(m => cleanMod(m)).filter(Boolean) };
const allMods = () => BUILTIN.concat(MODS.mine);
const modOn = id => MODS.on.includes(id);
const saveMods = () => { store.set('mods_on', MODS.on); store.set('mods_mine', MODS.mine); };
let ACTIVE = { mods: [], rules: [], world: Object.assign({}, DEF_WORLD), boss: false };

/* limpia un mod recibido por red o importado: recorta textos y limita números */
function cleanMod(m) {
  try {
    if (!m || typeof m !== 'object') return null;
    const S = (v, n) => String(v ?? '').replace(/[\n\r\t]/g, ' ').slice(0, n), N = (v, a, b, d) => { v = Number(v); return Number.isFinite(v) ? clamp(v, a, b) : d; }, T = t => { t = String(t || '').slice(0, 256).padEnd(256, '.'); return t.replace(/[^0-9a-v.]/g, '.'); }, ID = v => S(v, 40).toLowerCase().replace(/[^a-z0-9_]/g, '_'), A = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
    const w = {}; for (const k in DEF_WORLD) if (m.world && m.world[k] !== undefined) w[k] = N(m.world[k], 20, 300, 100);
    const id = ID(m.id) || 'mod'; if (BUILTIN.some(b => b.id === id)) return BUILTIN.find(b => b.id === id);
    return { id, name: S(m.name, 26) || 'MI MOD', author: S(m.author, 16), desc: S(m.desc, 160), world: w,
      blocks: A(m.blocks, 12).map(b => ({ id: ID(b.id), name: S(b.name, 20) || 'Bloque', tex: T(b.tex), hard: N(b.hard, 0, 8, 1), light: N(b.light, 0, 10, 0), bounce: N(b.bounce, 0, 10, 0), hurt: N(b.hurt, 0, 10, 0), solid: b.solid ? 1 : 0 })),
      items: A(m.items, 12).map(b => ({ id: ID(b.id), name: S(b.name, 20) || 'Objeto', tex: T(b.tex), kind: ['espada', 'pico', 'arco', 'comida'].includes(b.kind) ? b.kind : 'espada', power: N(b.power, 1, 50, 6) })),
      mobs: A(m.mobs, 8).map(b => ({ id: ID(b.id), name: S(b.name, 20) || 'Criatura', frames: A(b.frames, 4).map(T).concat(b.frames && b.frames.length ? [] : [T('')]), ai: ['pasivo', 'agresivo', 'saltarin', 'volador'].includes(b.ai) ? b.ai : 'pasivo', hp: N(b.hp, 1, 200, 10), dmg: N(b.dmg, 0, 20, 2), speed: N(b.speed, 5, 120, 30), size: Math.round(N(b.size, 1, 3, 1)), drop: ID(b.drop) })),
      rules: A(m.rules, 16).map(r => ({ w: Math.round(N(r.w, 0, WHEN.length - 1, 0)), a: ID(r.a), t: Math.round(N(r.t, 0, THEN.length - 1, 0)), b: S(r.b, 40) })) };
  } catch (e) { return null; }
}
function addItem(k, name, o, pix) { ITEMS[k] = Object.assign({ key: k, name, max: 99 }, o, { pix, cv: pix.canvas(), heldPix: ['pico', 'hacha', 'espada', 'arco'].includes(o.kind) || k === 'antorcha' ? pix : shrink(pix), pose: ['pico', 'hacha', 'espada', 'arco'].includes(o.kind) ? 'tool' : 'hold' }); }
function shrink(p) { const q = new Pix(16, 16); for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const v = p.get(x * 16 / 9 | 0, y * 16 / 9 | 0); if (v >= 0) q.px(x + 4, y + 6, v); } return q; }
function addBlock(k, name, o, tex) {
  const id = BLOCKS.length, t = Array.isArray(tex) ? tex : [tex], b = Object.assign({ id, key: k, name, hard: 1, solid: 1, drop: k, snd: 'stone' }, o, { cvs: t.map(p => p.canvas()), pix: t[0] });
  const m = {}; for (let i = 0; i < t[0].d.length; i++) if (t[0].d[i] >= 0) m[t[0].d[i]] = (m[t[0].d[i]] || 0) + 1; b.cols = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 4).map(e => '#' + (+e[0]).toString(16).padStart(6, '0'));
  if (b.cover) b.cols = R[b.cover].slice(2, 5).concat(b.cols.slice(0, 1));
  BLOCKS.push(b); BID[k] = id;
  if (!o.noitem) { let ic; if (o.icon) ic = ICON[o.icon]; else if (b.solid && !b.door || b.leaf || k === 'mesa' || k === 'horno') { let src = t[0]; if (b.cover) { src = new Pix(16, 16).blit(t[0], 0, 0); const r = R[b.cover]; for (let x = 0; x < 16; x++) { const h = 5 + (hash(x, 1) * 3 | 0); src.rect(x, 0, 1, h, r[3]).rect(x, 0, 1, 3, r[4]).px(x, h, r[1]); } } ic = blockIcon(src); } else ic = t[0].clone().outline(R.gris[0]); addItem(k, name, { block: id, kind: 'bloque' }, ic); }
  return id;
}
/* Reconstruye el catálogo con los mods activos (se llama al entrar en un mundo) */
function applyMods(mods) {
  BLOCKS.length = 1; for (const o of [BID, ITEMS, MOBDEF]) for (const k in o) delete o[k]; heroCache.clear();
  DEF_BLOCKS.forEach(([k, n, o]) => addBlock(k, n, o, k === 'agua' || k === 'lava' ? liquidTex(k) : TEX[o.tex || k]));
  DEF_ITEMS.forEach(([k, n, o]) => addItem(k, n, o || { kind: 'material' }, ICON[k]));
  for (const k in MOBS) MOBDEF[k] = Object.assign({ key: k, frames: MOBART[k] ? MOBART[k].map(p => p.canvas()) : null }, MOBS[k]);
  const w = Object.assign({}, DEF_WORLD), rules = []; let boss = false;
  mods.forEach(m => {
    if (m.boss) boss = true; for (const k in m.world) w[k] = clamp(w[k] * m.world[k] / 100, 10, 600); m.rules.forEach(r => rules.push(r));
    m.blocks.forEach(b => { const l = b.light / 10; addBlock(b.id, b.name, { hard: b.hard, solid: b.solid, bounce: b.bounce, spike: b.hurt, light: l ? [l, l * .9, l * .75] : undefined, mod: 1, clear: b.solid && texPix(b.tex).d.some(v => v < 0) }, texPix(b.tex)); });
    m.items.forEach(b => addItem(b.id, b.name, { kind: b.kind, power: b.power, lv: b.kind === 'pico' ? 5 : 0, speed: b.power, max: b.kind === 'comida' ? 99 : 1, dur: b.kind === 'comida' ? 0 : 250, mod: 1 }, texPix(b.tex).outline(R.gris[0])));
    m.mobs.forEach(b => { const s = b.size; MOBDEF[b.id] = { key: b.id, name: b.name, hp: b.hp, dmg: b.ai === 'pasivo' ? 0 : b.dmg, w: 12 * s, h: 14 * s, speed: b.speed, ai: b.ai, mod: 1, drop: b.drop ? [[b.drop, 1, 2]] : [], frames: modFrames(b).map(p => p.canvas()) }; });
  });
  ACTIVE = { mods, rules, world: w, boss };
}
function liquidTex(k) { const r = k === 'agua' ? ['#2f56a8', '#3f6fc4', '#5a94de', '#a9e0f7'] : ['#a92a1d', '#d9481f', '#f58a2c', '#ffe08a']; return [0, 1, 2, 3, 4, 5, 6, 7].map(f => mat((x, y) => { const v = Math.sin((x + f * 2) / 16 * 6.283) + Math.sin((y * 2 + x + f * 4) / 32 * 6.283 * 1); return r[y < 1 ? 1 : v > 1.45 ? 2 : v < -1.1 ? 0 : 1]; }, 32)); }
const recipes = () => RECIPES.concat(ACTIVE.boss ? BOSS_RECIPES : [], ACTIVE.mods.flatMap(m => m.blocks.map(b => [b.id, 4, { adoquin: 2, tierra: 2 }]).concat(m.items.map(b => [b.id, 1, b.kind === 'comida' ? { manzana: 1 } : { palo: 2, adoquin: 4 }]))));
