import TPL_LACERIA_JSON from './data/laceria.json';
import TPL_ARCANO_JSON from './data/arcano.json';
import TPL_BARROCO_JSON from './data/barroco.json';
import LIB_JSON from './data/lib.json';
import { clone, uid } from './util.js';
import { doc, ui } from './state.js';
import { geom, rectCmds } from './geometry.js';
import { commit } from './history.js';
import { T } from './i18n.js';

/* ---------- documento ---------- */
export const PAT0 = { on: false, mode: 'grid', dx: 6, dy: 6, off: 50, jit: 60, seed: 1, rot: 'none', rotAmt: 180, scl: 0, skip: 0, area: 'bleed', clip: true, ox: 0, oy: 0 }, MAXC = 6000;
export function baseDoc() {
  return { v: 1, card: { preset: 'poker', w: 63.5, h: 88.9, r: 3.18, bleed: 3, safe: 3 }, bg: 'paper',
    swatches: [ { id: 'paper', name: T('Papel'), hex: '#ffffff', cmyk: [0,0,0,0], auto: false },
                { id: 'ink1', name: T('Azul'), hex: '#1f3a93', cmyk: [100,88,0,8], auto: false },
                { id: 'ink2', name: T('Rojo'), hex: '#c0272d', cmyk: [0,95,85,12], auto: false } ],
    layers: [] };
}
export function mkLayer(name, card = 'none', radial = null, shapes = [], extra = {}) {
  return Object.assign({ id: uid(), name: T(name), visible: true, locked: false,
    sym: { card, radial: Object.assign({ on: !!radial, n: 8, mirror: true, cx: 0, cy: 0 }, radial || {}) }, pat: Object.assign({}, PAT0), mask: { area: null, inv: false }, shapes }, extra);
}
export function blankDoc() {
  const d = baseDoc();
  d.layers = [mkLayer('Fondo y marcos'), mkLayer('Esquinas', 'quad'), mkLayer('Centro', 'none', { n: 8, mirror: true })];
  return d;
}
export function sampleDoc() {
  const d = baseDoc(); d.sample = true;
  const P = 'paper', B = 'ink1', hw = 31.75, hh = 44.45;
  const S = (t, o) => Object.assign({ id: uid(), t, stroke: P, fill: null, sw: 0.3, cap: 'round', join: 'round' }, o);
  const R = (inset, o) => S('rect', Object.assign({ x: -hw + inset, y: -hh + inset, w: 63.5 - 2*inset, h: 88.9 - 2*inset, r: 0 }, o));
  const C = (cx, cy, r, o) => S('ell', Object.assign({ cx, cy, rx: r, ry: r }, o));
  const D = (cx, cy) => S('poly', { cx, cy, r: 1.25, rot: 0, n: 4, star: false, inner: 50, round: 0, sw: 0.22 });
  const dot = (cx, cy) => C(cx, cy, 0.38, { fill: P, stroke: null });
  const bx = -22.4, by = -35.1;
  const esq = [S('poly', { cx: bx, cy: by, r: 2.4, rot: 0, n: 8, star: true, inner: 48, round: 0, sw: 0.22 }), C(bx, by, 0.55, { fill: P, stroke: null })];
  for (let i = 0; i < 4; i++) esq.push(dot(-18 + i*6, by));
  for (let i = 0; i < 3; i++) esq.push(D(-15 + i*6, by));
  for (let i = 0; i < 6; i++) esq.push(dot(bx, -30 + i*6));
  for (let i = 0; i < 5; i++) esq.push(D(bx, -27 + i*6));
  const med = [
    S('path', { pts: [[0,-3.6],[1.75,-7.6],[0,-12.8],[-1.75,-7.6]], closed: true, smooth: true, round: 0, sw: 0.25 }),
    S('path', { pts: [[0,-5.6],[0,-10.6]], closed: false, smooth: false, round: 0, sw: 0.15 }),
    S('path', { pts: [[1.32,-4.93],[2.95,-11.01]], closed: false, smooth: false, round: 0, sw: 0.15 }),
    C(3.39, -12.65, 0.36, { fill: P, stroke: null }) ];
  d.layers = [
    mkLayer('Fondo', 'none', null, [R(3.6, { r: 1.8, stroke: null, fill: B })], { locked: true }),
    mkLayer('Trama', 'none', null, [S('lat', { x: -19.4, y: -32.1, w: 38.8, h: 64.2, gap: 2.4, ang: 55, cross: true, sw: 0.12 }), S('rect', { x: -19.4, y: -32.1, w: 38.8, h: 64.2, r: 0, sw: 0.3 })]),
    mkLayer('Marcos', 'none', null, [R(5.35, { r: 1, sw: 0.4 }), R(6.35, { r: 0.4, sw: 0.15 })]),
    mkLayer('Cenefa y esquinas', 'quad', null, esq),
    mkLayer('Medallón, base', 'none', null, [C(0, 0, 15, { fill: B, sw: 0.35 }), C(0, 0, 14.05, { sw: 0.15 }), C(0, 0, 2.6, { sw: 0.25 }), C(0, 0, 0.9, { fill: P, stroke: null })]),
    mkLayer('Medallón', 'none', { n: 12, mirror: true }, med) ];
  return d;
}
export const LIB = LIB_JSON;
export const GL = (id, cx, cy, r, ink, o) => { const m = LIB.find(x => x.id === id); return Object.assign({ id: uid(), t: 'glyph', d: m.d, cx, cy, r, rot: 0, flip: false, stroke: m.fill ? null : ink, fill: m.fill ? ink : null, sw: 0.25, cap: 'round', join: 'round' }, o); };
export function tplKit(ink) { const hw = 31.75, hh = 44.45, S = (t, o) => Object.assign({ id: uid(), t, stroke: ink, fill: null, sw: 0.3, cap: 'round', join: 'round' }, o);
  return { S, R: (inset, o) => S('rect', Object.assign({ x: -hw + inset, y: -hh + inset, w: 63.5 - 2*inset, h: 88.9 - 2*inset, r: 0 }, o)), C: (cx, cy, r, o) => S('ell', Object.assign({ cx, cy, rx: r, ry: r }, o)) }; }
export function tplJardin() {
  const d = baseDoc(); d.sample = true; const P = 'paper', B = 'ink2', { S, R, C } = tplKit(P), bx = -23.475, by = -36.175;
  const pat = mkLayer('Patrón de cuadrifolios', 'none', null, [GL('cuadrifolio', 0, 0, 1.5, P, { sw: 0.18 })]);
  Object.assign(pat.pat, { on: true, mode: 'brick', dx: 4.6, dy: 4, off: 50, area: { cmds: rectCmds(-21.5, -34.2, 43, 68.4, 0) }, clip: true });
  const esq = [GL('margarita', bx, by, 1.5, P, { sw: 0.16 })];
  for (let i = 0; i < 5; i++) esq.push(GL('destello', -18.4 + i*4.6, by, 0.6, P));
  for (let i = 0; i < 9; i++) esq.push(GL('destello', bx, -32 + i*4, 0.6, P));
  d.layers = [
    mkLayer('Fondo', 'none', null, [R(3.6, { r: 1.8, stroke: null, fill: B })], { locked: true }), pat,
    mkLayer('Marcos', 'none', null, [R(5.3, { r: 1, sw: 0.4 }), R(6.3, { r: 0.4, sw: 0.15 }), S('rect', { x: -21.5, y: -34.2, w: 43, h: 68.4, r: 0, sw: 0.3 })]),
    mkLayer('Cenefa y esquinas', 'quad', null, esq),
    mkLayer('Medallón, base', 'none', null, [C(0, 0, 13.5, { fill: B, sw: 0.35 }), C(0, 0, 12.6, { sw: 0.15 }), GL('roseta8', 0, 0, 3.3, P, { sw: 0.22 })]),
    mkLayer('Medallón', 'none', { n: 8, mirror: true }, [GL('capullo', 0, -8.3, 3.5, P, { sw: 0.22 }), C(4.13, -9.98, 0.34, { fill: P, stroke: null })]) ];
  return d;
}
export function tplGreca() {
  const d = baseDoc(); d.sample = true; const B = 'ink1', W0 = 'paper', { S, R, C } = tplKit(B);
  const top = mkLayer('Greca, arriba y abajo', 'rot2', null, [GL('greca', 1.5, -37.85, 1.5, B, { sw: 0.28, join: 'miter', cap: 'square' })]);
  Object.assign(top.pat, { on: true, mode: 'grid', dx: 3, dy: 12, ox: 1.5, oy: -37.85, area: { cmds: rectCmds(-21, -39.4, 42, 3.1, 0) }, clip: true });
  const side = mkLayer('Greca, lados', 'rot2', null, [GL('greca', -25.2, 1.5, 1.5, B, { sw: 0.28, join: 'miter', cap: 'square', rot: -Math.PI / 2 })]);
  Object.assign(side.pat, { on: true, mode: 'grid', dx: 12, dy: 3, ox: -25.2, oy: 1.5, area: { cmds: rectCmds(-26.75, -33, 3.1, 66, 0) }, clip: true });
  const stars = mkLayer('Destellos al azar', 'rot2', null, [GL('destello', 0, -16.6, 0.75, B)]);
  Object.assign(stars.pat, { on: true, mode: 'jitter', dx: 5, dy: 5, jit: 70, seed: 4, rot: 'rand', rotAmt: 45, scl: 45, ox: 0, oy: -16.6, area: { cmds: rectCmds(-20.5, -33.2, 41, 33.2, 0) }, clip: false });
  d.layers = [
    mkLayer('Marcos', 'none', null, [R(3.6, { r: 1.8, sw: 0.5 }), R(4.4, { r: 1.1, sw: 0.18 }), R(9.2, { sw: 0.3 })]), top, side,
    mkLayer('Esquinas', 'quad', null, [GL('nudo', -25.2, -37.85, 1.3, B, { sw: 0.25, join: 'miter' })]), stars,
    mkLayer('Centro', 'none', null, [C(0, 0, 15.5, { fill: W0, sw: 0.4 }), C(0, 0, 14.6, { sw: 0.15 }), GL('sol', 0, 0, 13.6, B, { sw: 0.2 }), C(0, 0, 6.6, { fill: W0, sw: 0.3 }), GL('estrella8', 0, 0, 5.9, B, { sw: 0.25 })]) ];
  return d;
}
export function tplCielo() {
  const d = baseDoc(); d.sample = true; d.bg = 'ink1'; const P = 'paper', B = 'ink1', { R, C } = tplKit(P);
  const stars = mkLayer('Estrellas al azar', 'rot2', null, [GL('destello', 0, -18.65, 0.8, P)]);
  Object.assign(stars.pat, { on: true, mode: 'scatter', dx: 4.4, seed: 7, rot: 'rand', rotAmt: 45, scl: 55, ox: 0, oy: -18.65, area: { cmds: rectCmds(-24.5, -37.3, 49, 37.3, 0) }, clip: false });
  d.layers = [
    mkLayer('Marcos', 'none', null, [R(4.2, { r: 1.6, sw: 0.4 }), R(5.1, { r: 1, sw: 0.15 })]), stars,
    mkLayer('Órbita', 'none', null, [C(0, 0, 13, { sw: 0.15 }), C(0, 0, 6.4, { fill: B, sw: 0.35 }), GL('sol', 0, 0, 5.4, P, { sw: 0.2 })]),
    mkLayer('Lunas', 'rot2', null, [C(0, -13, 6.6, { fill: B, stroke: null }), GL('luna', 0, -13, 5, P)]) ];
  return d;
}
export function tplFiligrana() {
  const d = baseDoc(); d.sample = true; const P = 'paper', B = 'ink1', { S, R, C } = tplKit(P), bx = -23.825, by = -36.525, dot = (cx, cy, r) => C(cx, cy, r, { fill: P, stroke: null });
  const band = (name, motif, pat) => { const L = mkLayer(name, 'rot2', null, [motif]); Object.assign(L.pat, { on: true, mode: 'grid', clip: true }, pat); return L; };
  const stip = mkLayer('Punteado', 'none', null, [dot(0, 0, 0.12)]);
  Object.assign(stip.pat, { on: true, mode: 'hex', dx: 1.1, area: { cmds: rectCmds(-20.3, -33, 40.6, 66, 0) }, clip: true });
  const petals = [
    S('path', { pts: [[0,-4.5],[1.25,-6.6],[0,-9],[-1.25,-6.6]], closed: true, smooth: true, round: 0, sw: 0.22 }),
    S('path', { pts: [[0,-5.3],[0,-8.2]], closed: false, smooth: false, round: 0, sw: 0.12 }),
    S('path', { pts: [[1.165,-4.347],[2.097,-5.702],[1.967,-7.341],[1.035,-5.986]], closed: true, smooth: true, round: 0, sw: 0.15 }),
    dot(2.174, -8.114, 0.2) ];
  d.layers = [
    mkLayer('Fondo', 'none', null, [R(3.4, { r: 2, stroke: null, fill: B })], { locked: true }), stip,
    mkLayer('Marcos', 'none', null, [R(4.5, { r: 1.3, sw: 0.45 }), R(5.25, { r: 0.8, sw: 0.15 }), R(10.6, { sw: 0.35 }), R(11.45, { sw: 0.15 })]),
    band('Cenefa de volutas, arriba y abajo', GL('voluta', 2.05, by, 2.2, P, { sw: 0.24 }), { dx: 4.1, dy: 12, rot: 'altmirror', ox: 2.05, oy: by, area: { cmds: rectCmds(-20.5, by - 2.4, 41, 4.8, 0) } }),
    band('Cenefa de volutas, lados', GL('voluta', bx, 0, 2.2, P, { sw: 0.24, rot: -Math.PI / 2 }), { dx: 12, dy: 4.1, rot: 'altmirror', ox: bx, oy: 0, area: { cmds: rectCmds(bx - 2.4, -30.75, 4.8, 61.5, 0) } }),
    band('Perlas, arriba y abajo', dot(0, -33.425, 0.2), { dx: 0.9, dy: 6, ox: 0, oy: -33.425, area: { cmds: rectCmds(-20.25, -33.8, 40.5, 0.75, 0) } }),
    band('Perlas, lados', dot(-20.725, 0, 0.2), { dx: 6, dy: 0.9, ox: -20.725, oy: 0, area: { cmds: rectCmds(-21.1, -32.85, 0.75, 65.7, 0) } }),
    mkLayer('Esquinas', 'quad', null, [C(bx, by, 2.35, { sw: 0.3 }), GL('roseta8', bx, by, 1.85, P, { sw: 0.15 }), GL('destello', bx, -32.3, 0.7, P),
      GL('esquina', -14.4, -27.1, 5.2, P, { sw: 0.26 })]),
    mkLayer('Florón', 'quad', null, [GL('gancho', -4.3, -22.4, 3.1, P, { sw: 0.22 }), GL('capullo', 0, -27.4, 3.1, P, { sw: 0.2 }), GL('ramita', -9.4, -23.6, 3.1, P, { sw: 0.18, rot: -0.6 }),
      dot(0, -18.6, 0.3), GL('destello', -18.35, 0, 1, P), GL('hoja', -18.2, -4.6, 1.6, P, { sw: 0.15 })]),
    mkLayer('Medallón, base', 'none', null, [C(0, 0, 16.4, { fill: B, sw: 0.45 }), C(0, 0, 15.5, { sw: 0.15 }), C(0, 0, 13.2, { sw: 0.2 }), C(0, 0, 9.7, { sw: 0.3 }), C(0, 0, 9.2, { sw: 0.12 }), C(0, 0, 4.1, { sw: 0.3 }), GL('roseta12', 0, 0, 3.5, P, { sw: 0.16 })]),
    mkLayer('Medallón, perlas', 'none', { n: 64, mirror: false }, [dot(0, -15.95, 0.24)]),
    mkLayer('Medallón, festones', 'none', { n: 32, mirror: false }, [GL('feston', 0, -13.3, 1.35, P, { sw: 0.16, rot: Math.PI })]),
    mkLayer('Medallón, rayos', 'none', { n: 36, mirror: true }, [S('path', { pts: [[0,-10.1],[0,-12.9]], closed: false, smooth: false, round: 0, sw: 0.15 }), S('path', { pts: [[0.88,-10.062],[1.037,-11.855]], closed: false, smooth: false, round: 0, sw: 0.12 })]),
    mkLayer('Medallón, pétalos', 'none', { n: 12, mirror: true }, petals) ];
  return d;
}
export const TPL_BARROCO = TPL_BARROCO_JSON;
export const TPL_ARCANO = TPL_ARCANO_JSON;
export const TPL_LACERIA = TPL_LACERIA_JSON;
export const TEMPLATES = [['barroco', 'Barroco', () => clone(TPL_BARROCO)], ['arcano', 'Arcano', () => clone(TPL_ARCANO)], ['laceria', 'Lacería', () => clone(TPL_LACERIA)], ['clasica', 'Trama y medallón', sampleDoc], ['filigrana', 'Filigrana', tplFiligrana], ['jardin', 'Jardín', tplJardin], ['greca', 'Greca', tplGreca], ['cielo', 'Cielo', tplCielo]];
export const validDoc = d => !!(d && d.v === 1 && d.card && Array.isArray(d.layers) && d.layers.length && Array.isArray(d.swatches) && d.swatches.length);
export const byId = id => doc.layers.find(l => l.id === id);
export const layer = () => byId(ui.layerId) || doc.layers[doc.layers.length - 1];
export function findShape(id) { if (!id) return null; for (const L of doc.layers) { const i = L.shapes.findIndex(s => s.id === id); if (i >= 0) return { L, s: L.shapes[i], i }; } return null; }
/* selección múltiple: ui.sel es la principal y ui.multi las demás (solo valen mientras ui.multiFor sea la principal) */
export const selIds = () => ui.sel ? [ui.sel, ...(ui.multiFor === ui.sel ? ui.multi : [])].filter((id, i, a) => a.indexOf(id) === i && findShape(id)) : [];
export const selShapes = () => selIds().map(findShape);
export const groupMembers = sh => sh.g ? doc.layers.flatMap(L => L.shapes.filter(x => x.g === sh.g)) : [sh];
export function setSel(ids, primary) { ids = ids.filter((x, i) => ids.indexOf(x) === i); ui.sel = primary && ids.includes(primary) ? primary : ids[ids.length - 1] || null; ui.multi = ids.filter(x => x !== ui.sel); ui.multiFor = ui.sel; ui.selNode = -1; }
export function eachSel(fn) { const ids = selIds(), p = ui.sel; ui.multiFor = null; ui.batch = true; try { ids.forEach(id => { ui.sel = id; fn(); }); } finally { ui.batch = false; } setSel(ids, p); commit(); }
export function selBox(cs) { const bb = [1e9, 1e9, -1e9, -1e9]; cs.forEach(c => { const g = geom(c.s).bb; bb[0] = Math.min(bb[0], g[0]); bb[1] = Math.min(bb[1], g[1]); bb[2] = Math.max(bb[2], g[2]); bb[3] = Math.max(bb[3], g[3]); }); return bb; }
export const nodeOn = () => { const c = findShape(ui.sel); return !!(c && c.s.t === 'path' && ui.nodeFor === ui.sel && selIds().length === 1); };   // edición de nodos: Intro o doble clic en un trazado
export function arrangeSel(kind) {
  const cs = selShapes().filter(c => !c.L.locked); if (!cs.length) return; const ids = new Set(cs.map(c => c.s.id));
  for (const L of new Set(cs.map(c => c.L))) { const a = L.shapes, pk = a.filter(x => ids.has(x.id)), rest = a.filter(x => !ids.has(x.id));
    if (kind === 'front') a.splice(0, a.length, ...rest, ...pk); else if (kind === 'back') a.splice(0, a.length, ...pk, ...rest);
    else if (kind === 'raise') { for (let i = a.length - 2; i >= 0; i--) if (ids.has(a[i].id) && !ids.has(a[i + 1].id)) [a[i], a[i + 1]] = [a[i + 1], a[i]]; }
    else { for (let i = 1; i < a.length; i++) if (ids.has(a[i].id) && !ids.has(a[i - 1].id)) [a[i], a[i - 1]] = [a[i - 1], a[i]]; } }
  commit();
}
export function layerTargets(id) { const set = new Set([ui.layerId, ...ui.layerSel]); return (set.has(id) && set.size > 1 ? [...set] : [id]).map(byId).filter(Boolean); }
export const swatch = id => doc.swatches.find(s => s.id === id);
export const colorOf = id => { const s = id && swatch(id); return s ? s.hex : 'none'; };
export function hexToCmyk(hex) { const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255)/255, g = (n >> 8 & 255)/255, b = (n & 255)/255, k = 1 - Math.max(r, g, b);
  if (k > 0.999) return [0, 0, 0, 100]; return [(1-r-k)/(1-k), (1-g-k)/(1-k), (1-b-k)/(1-k), k].map(v => Math.round(v * 100)); }
export const cmykOf = s => (s.auto || !s.cmyk) ? hexToCmyk(s.hex) : s.cmyk;
