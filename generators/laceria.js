// Plantilla «Lacería»: red de estrellas de ocho y cruces, roseta de dieciséis y cenefa trenzada.
const { PI, cos, sin, hyp, r2, HW, HH, P, B, dist, base, poly, line, circ, ring, rect, arcPts, star, layer, mkdoc, save } = require('./kit');
const a = 6.35, rho = a / 2, PW = 22.225, PH = 34.925;
const strap = (mk, w, g) => [mk({ fill: null, stroke: P, sw: w, join: 'miter' }), mk({ fill: null, stroke: B, sw: g, join: 'miter' })];
// ---- motivo del patrón: una estrella de ocho en el centro de la celda y una cruz en su esquina
const motif = [...strap(o => star(0, 0, rho, rho * 0.7654, 8, 0, o), 0.46, 0.15), star(0, 0, 1.78, 0.8, 8, PI / 8, {}), circ(0, 0, 0.42, { fill: B }), circ(0, 0, 0.17), star(rho, rho, 2.0, 0.6, 4, 0, {}), circ(rho, rho, 0.3, { fill: B })];
const lattice = layer('Red de estrellas', 'none', null, motif);
Object.assign(lattice.pat, { on: true, mode: 'grid', dx: a, dy: a, ox: 0, oy: 0, clip: true, area: { cmds: [['M', -PW, -PH], ['L', PW, -PH], ['L', PW, PH], ['L', -PW, PH], ['Z']] } });
// ---- roseta central de dieciséis
const RM = 12.7, Q = (k, r = 11.6) => [r * sin(k * PI / 8), -r * cos(k * PI / 8)], sp = (step, r) => Array.from({ length: 16 }, (_, i) => Q(i * step % 16, r));
const med = [circ(0, 0, RM, { fill: B, stroke: P, sw: 0.6 }), ring(0, 0, RM, 0.2, { stroke: B }), ring(0, 0, 11.95, 0.12),
  poly(sp(3, 11.6), { fill: null, stroke: P, sw: 0.16, join: 'miter' }), poly(sp(5, 11.6), { fill: null, stroke: P, sw: 0.22, join: 'miter' }),
  ...strap(o => poly(sp(7, 11.6), o), 0.52, 0.17),
  star(0, 0, 6.3, 3.3, 16, 0, {}), star(0, 0, 5.1, 2.9, 16, 0, { fill: B }), star(0, 0, 3.9, 2.3, 16, PI / 16, {}),
  circ(0, 0, 2.2, { fill: B, stroke: P, sw: 0.26 }), star(0, 0, 1.75, 0.78, 8, 0, {}), circ(0, 0, 0.42, { fill: B }), circ(0, 0, 0.17)];
const pearls = [circ(0, -12.33, 0.15)], gems = [star(0, -10.45, 0.55, 0.55, 2, 0, {})];
// ---- cenefa trenzada (cuarto superior izquierdo)
const by = -(HH - 6.98), bx = -(HW - 6.98), A = 1.2, braid = [], rails = [], k = 2 * PI / a;
const strand = (fn, n) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
for (const s of [1, -1]) { const top = strand(t => { const x = -PW + PW * t; return [x, by + s * A * sin(k * x)]; }, 42), side = strand(t => { const y = -PH + PH * t; return [bx + s * A * sin(k * y), y]; }, 66);
  for (const pts of [top, side]) { braid.push(base({ t: 'path', pts: pts.map(p => [r2(p[0]), r2(p[1])]), closed: false, smooth: true, round: 0, stroke: P, fill: null, sw: 0.62, cap: 'butt' })); rails.push(base({ t: 'path', pts: pts.map(p => [r2(p[0]), r2(p[1])]), closed: false, smooth: true, round: 0, stroke: B, fill: null, sw: 0.2, cap: 'butt' })); } }
const beads = [];
for (let i = 0; i < 7; i++) { const x = -PW + a / 4 + i * a / 2; beads.push(circ(x, by, 0.44), circ(x, by, 0.17, { fill: B })); }
for (let i = 0; i < 11; i++) { const y = -PH + a / 4 + i * a / 2; beads.push(circ(bx, y, 0.44), circ(bx, y, 0.17, { fill: B })); }
for (let i = 0; i <= 7; i++) { const x = -PW + i * a / 2; if (x < -0.01) beads.push(circ(x, by - 1.62, 0.2), circ(x, by + 1.62, 0.2)); }
for (let i = 0; i <= 11; i++) { const y = -PH + i * a / 2; if (y < -0.01) beads.push(circ(bx - 1.62, y, 0.2), circ(bx + 1.62, y, 0.2)); }
beads.push(circ(0, by - 1.62, 0.2), circ(0, by + 1.62, 0.2), circ(bx - 1.62, 0, 0.2), circ(bx + 1.62, 0, 0.2));
const corner = [...strap(o => star(bx, by, 1.95, 1.95 * 0.7654, 8, 0, o), 0.4, 0.13), star(bx, by, 1.05, 0.48, 8, PI / 8, {}), circ(bx, by, 0.24, { fill: B })];
const doc = mkdoc({ name: 'Almagre', hex: '#9a3324', cmyk: [22, 88, 90, 22] }, [
  layer('Fondo', 'none', null, [rect(3.2, { r: 2, fill: B, stroke: null })], { locked: true }),
  layer('Marcos', 'none', null, [rect(4.0, { r: 1.3, sw: 0.42 }), rect(4.6, { r: 0.9, sw: 0.13 }), rect(9.0, { sw: 0.12 })]),
  lattice, layer('Marco del panel', 'none', null, [rect(9.525, { sw: 0.55, join: 'miter' }), rect(9.525, { sw: 0.18, stroke: B, join: 'miter' })]),
  layer('Trenza', 'quad', null, braid), layer('Trenza, raíles', 'quad', null, rails), layer('Trenza, perlas', 'quad', null, beads), layer('Esquinas', 'quad', null, corner),
  layer('Roseta', 'none', null, med), layer('Roseta, perlas', 'none', { n: 64, mirror: false }, pearls), layer('Roseta, rombos', 'none', { n: 16, mirror: false }, gems) ]);
save('laceria.json', doc);
