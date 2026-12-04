// Plantilla «Arcano»: círculo mágico con doble cerradura, cuatro llaves, ojo en triángulo, lunas y campo de estrellas.
const { PI, cos, sin, hyp, r2, HW, HH, P, B, dist, base, poly, line, circ, ring, rect, arcPts, star, ribbon, layer, mkdoc, segDist, save } = require('./kit');
const D = PI / 180;
// ---- glifos antiguos (planetas y elementos) en coordenadas unitarias
const moonPts = (cx, cy, s, flip = 1) => arcPts(0, 0, 0.85, -53.7 * D, -306.3 * D, 22).concat(arcPts(0.36, 0, 0.7, 78.2 * D, 281.8 * D, 18)).map(p => [cx + flip * p[0] * s, cy + p[1] * s]);
const GLY = {
  sol: [{ c: [0, 0, 0.78] }, { c: [0, 0, 0.2], f: 1 }], luna: [{ moon: 1 }],
  venus: [{ c: [0, -0.38, 0.42] }, { l: [[0, 0.04], [0, 0.95]] }, { l: [[-0.34, 0.55], [0.34, 0.55]] }],
  marte: [{ c: [-0.18, 0.22, 0.5] }, { l: [[0.18, -0.14], [0.82, -0.78]] }, { l: [[0.38, -0.8], [0.82, -0.78], [0.8, -0.34]] }],
  mercurio: [{ c: [0, -0.12, 0.38] }, { a: [0, -0.86, 0.36, 0, PI] }, { l: [[0, 0.26], [0, 0.95]] }, { l: [[-0.3, 0.62], [0.3, 0.62]] }],
  jupiter: [{ l: [[-0.75, -0.72], [-0.38, -0.9], [-0.05, -0.62], [-0.22, -0.2], [-0.75, 0.3]], sm: 1 }, { l: [[-0.75, 0.3], [0.75, 0.3]] }, { l: [[0.35, -0.5], [0.35, 0.95]] }],
  saturno: [{ l: [[-0.3, -0.95], [-0.3, 0.5]] }, { l: [[-0.65, -0.6], [0.05, -0.6]] }, { l: [[-0.3, -0.05], [0.05, -0.3], [0.4, -0.15], [0.5, 0.2], [0.3, 0.55], [0.35, 0.85], [0.6, 0.95]], sm: 1 }],
  fuego: [{ l: [[0, -0.85], [0.8, 0.7], [-0.8, 0.7]], cl: 1 }], agua: [{ l: [[0, 0.85], [0.8, -0.7], [-0.8, -0.7]], cl: 1 }],
  aire: [{ l: [[0, -0.85], [0.8, 0.7], [-0.8, 0.7]], cl: 1 }, { l: [[-0.62, 0.02], [0.62, 0.02]] }], tierra: [{ l: [[0, 0.85], [0.8, -0.7], [-0.8, -0.7]], cl: 1 }, { l: [[-0.62, -0.02], [0.62, -0.02]] }],
  estrella: [{ l: [[0, -0.85], [0, 0.85]] }, { l: [[-0.74, -0.42], [0.74, 0.42]] }, { l: [[-0.74, 0.42], [0.74, -0.42]] }],
  sal: [{ c: [0, 0, 0.75] }, { l: [[-0.75, 0], [0.75, 0]] }], azufre: [{ l: [[0, -0.9], [0.6, 0.05], [-0.6, 0.05]], cl: 1 }, { l: [[0, 0.05], [0, 0.95]] }, { l: [[-0.38, 0.55], [0.38, 0.55]] }] };
function glyph(name, x, y, s, rot = 0, sw = 0.2) { const c = cos(rot), sn = sin(rot), T = p => [x + s * (p[0] * c - p[1] * sn), y + s * (p[0] * sn + p[1] * c)], out = [];
  for (const g of GLY[name]) {
    if (g.c) { const q = T(g.c); out.push(g.f ? circ(q[0], q[1], g.c[2] * s) : ring(q[0], q[1], g.c[2] * s, sw)); }
    else if (g.l) out.push(base({ t: 'path', pts: g.l.map(p => { const q = T(p); return [r2(q[0]), r2(q[1])]; }), closed: !!g.cl, smooth: !!g.sm, round: 0, stroke: P, fill: null, sw, join: 'round' }));
    else if (g.a) out.push(base({ t: 'path', pts: arcPts(g.a[0], g.a[1], g.a[2], g.a[3], g.a[4], 8).map(p => { const q = T(p); return [r2(q[0]), r2(q[1])]; }), closed: false, smooth: true, round: 0, stroke: P, fill: null, sw }));
    else if (g.moon) out.push(poly(moonPts(0, 0, 1).map(T), { stroke: null, fill: P })); }
  return out; }

// =============== CENEFA: inscripción de glifos entre puntos (cuarto, 4 esquinas) ===============
const bx = -24.15, by = -36.85, band = [];
{ const topSeq = ['fuego', 'sol', 'venus', 'aire', 'luna', 'marte', 'agua'], sideSeq = ['tierra', 'mercurio', 'estrella', 'jupiter', 'azufre', 'saturno', 'sal', 'fuego', 'sol', 'venus', 'aire'];
  const x0 = -21.3, px = 21.3 / 7, y0 = -34.0, py = 34.0 / 11, dia = (x, y, r = 0.36) => star(x, y, r, r, 2, 0, {});
  topSeq.forEach((g, k) => { band.push(...glyph(g, x0 + px * (k + 0.5), by, 1.05, 0, 0.19)); band.push(dia(x0 + px * (k + 1), by)); });
  sideSeq.forEach((g, k) => { band.push(...glyph(g, bx, y0 + py * (k + 0.5), 1.05, 0, 0.19)); band.push(dia(bx, y0 + py * (k + 1))); });
  // líneas finas que encierran la inscripción
  band.push(line([[x0 - 0.2, by - 1.9], [0, by - 1.9]], 0.11), line([[x0 - 0.2, by + 1.9], [0, by + 1.9]], 0.11), line([[bx - 1.9, y0 - 0.2], [bx - 1.9, 0]], 0.11), line([[bx + 1.9, y0 - 0.2], [bx + 1.9, 0]], 0.11));
  // esquina: hexagrama dentro de un doble aro
  band.push(ring(bx, by, 2.55, 0.3), ring(bx, by, 2.05, 0.11));
  for (const r0 of [0, PI]) band.push(poly([0, 1, 2].map(i => [bx + 1.85 * sin(r0 + i * 2 * PI / 3), by - 1.85 * cos(r0 + i * 2 * PI / 3)]), { fill: null, stroke: P, sw: 0.2, join: 'miter' }));
  band.push(circ(bx, by, 0.32)); }

// =============== LLAVE (cuarto superior izquierdo, apunta al centro) ===============
const keyW = [], keyB = [], K0 = [-15.6, -26.8], KT = [-9.2, -14.6], KL = dist(K0, KT), kd = [(KT[0] - K0[0]) / KL, (KT[1] - K0[1]) / KL], kn = [-kd[1], kd[0]];
const KP = (x, y) => [K0[0] + x * kd[0] + y * kn[0], K0[1] + x * kd[1] + y * kn[1]];
{ // ojo de la llave: cuadrifolio calado
  for (const [u, v] of [[1.55, 0], [-1.55, 0], [0, 1.55], [0, -1.55]]) { const q = KP(u, v); keyW.push(circ(q[0], q[1], 1.4)); keyB.push(circ(q[0], q[1], 0.62, { fill: B })); }
  { const q = KP(0, 0); keyW.push(circ(q[0], q[1], 1.25)); keyB.push(circ(q[0], q[1], 0.5, { fill: B })); keyB.push(circ(q[0], q[1], 0.2)); }
  // tija, anillos y remate
  keyW.push(ribbon([KP(2.4, 0), KP(5, 0), KP(9, 0), KP(KL - 0.3, 0)], [1.05, 0.95, 0.85, 0.8], {}));
  for (const x of [3.35, 4.45]) keyW.push(poly([KP(x - 0.3, -1.2), KP(x + 0.3, -1.2), KP(x + 0.3, 1.2), KP(x - 0.3, 1.2)], { }));
  { const q = KP(KL + 0.2, 0); keyW.push(circ(q[0], q[1], 0.68)); }
  keyB.push(line([KP(5.4, 0), KP(KL - 4.6, 0)], 0.16, B));
  // paletón con dientes y guarda calada
  const L = KL, bit = [[L - 4.3, 0.3], [L - 4.3, 3.35], [L - 3.4, 3.35], [L - 3.4, 2.4], [L - 2.8, 2.4], [L - 2.8, 3.35], [L - 1.2, 3.35], [L - 1.2, 2.1], [L - 1.85, 2.1], [L - 1.85, 1.4], [L - 1.2, 1.4], [L - 1.2, 0.3]];
  keyW.push(poly(bit.map(p => KP(p[0], p[1])), {})); { const q = KP(L - 3.2, 1.3); keyB.push(circ(q[0], q[1], 0.4, { fill: B })); } }

// =============== OJO EN TRIÁNGULO (eje vertical; capa con espejo arriba/abajo) ===============
const eye = [], TA = [0, -31.0], TL = [-7.0, -18.9], TR = [7.0, -18.9], TC = [0, -22.93];
{ eye.push(poly([TA, TR, TL], { fill: B, stroke: P, sw: 0.5, join: 'miter' }));
  const sc = 0.8; eye.push(poly([TA, TR, TL].map(p => [TC[0] + (p[0] - TC[0]) * sc, TC[1] + (p[1] - TC[1]) * sc]), { fill: null, stroke: P, sw: 0.13, join: 'miter' }));
  // resplandor: rayos cortos perpendiculares a los tres lados
  const rays = (a, b) => { const L = dist(a, b), e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; let n = [-e[1], e[0]]; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if ((m[0] - TC[0]) * n[0] + (m[1] - TC[1]) * n[1] < 0) n = [-n[0], -n[1]];
    const N = Math.round(L / 0.82); for (let i = 1; i < N; i++) { const q = [a[0] + e[0] * L * i / N, a[1] + e[1] * L * i / N], l = i % 2 ? 1.75 : 1.05; eye.push(line([[q[0] + n[0] * 0.6, q[1] + n[1] * 0.6], [q[0] + n[0] * (0.6 + l), q[1] + n[1] * (0.6 + l)]], 0.12)); } };
  rays(TA, TL); rays(TA, TR); rays(TL, TR);
  // ojo: párpados, iris y pupila
  const ey = -23.6, lid = (s) => arcPts(0, ey + s * 3.1, 4.45, (s > 0 ? -90 - 46 : 90 - 46) * D, (s > 0 ? -90 + 46 : 90 + 46) * D, 14);
  eye.push(base({ t: 'path', pts: lid(1).concat(lid(-1)).map(p => [r2(p[0]), r2(p[1])]), closed: true, smooth: false, round: 0, fill: P, stroke: null }));
  eye.push(circ(0, ey, 1.28, { fill: B }), circ(0, ey, 0.92), circ(0, ey, 0.46, { fill: B }));
  eye.push(base({ t: 'path', pts: arcPts(0, ey + 3.1, 5.25, (-90 - 40) * D, (-90 + 40) * D, 10).map(p => [r2(p[0]), r2(p[1])]), closed: false, smooth: true, round: 0, stroke: P, fill: null, sw: 0.16 }));
  for (const x of [-1.5, 0, 1.5]) eye.push(circ(x, ey + 2.75 - Math.abs(x) * 0.25, 0.2)); }

// =============== LUNAS LATERALES (eje horizontal; capa con espejo izquierda/derecha) ===============
const moons = [poly(moonPts(-17.0, 0, 3.0, 1), {})]; moons.push(star(-18.3, 0, 0.95, 0.36, 4, 0, {}));

// =============== CÍRCULO MÁGICO ===============
const R0 = 13.6, disc = [circ(0, 0, R0, { fill: B, stroke: P, sw: 0.45 }), ring(0, 0, 13.0, 0.13), ring(0, 0, 10.6, 0.3), ring(0, 0, 10.2, 0.12), ring(0, 0, 8.0, 0.3)];
const P8 = k => [7.75 * sin(k * PI / 4), -7.75 * cos(k * PI / 4)];
disc.push(poly([0, 3, 6, 1, 4, 7, 2, 5].map(P8), { fill: null, stroke: P, sw: 0.3, join: 'miter' }), poly([0, 2, 4, 6].map(P8), { fill: null, stroke: P, sw: 0.13, join: 'miter' }), poly([1, 3, 5, 7].map(P8), { fill: null, stroke: P, sw: 0.13, join: 'miter' }));
disc.push(circ(0, 0, 4.45, { fill: B, stroke: P, sw: 0.32 }), ring(0, 0, 3.95, 0.12));
// doble cerradura en el centro
disc.push(circ(0, 0, 1.3), poly([[-0.5, -0.9], [-1.0, -3.2], [1.0, -3.2], [0.5, -0.9]], {}), poly([[-0.5, 0.9], [-1.0, 3.2], [1.0, 3.2], [0.5, 0.9]], {}), circ(-2.75, 0, 0.26), circ(2.75, 0, 0.26));
const glyphRing = []; ['sol', 'venus', 'mercurio', 'luna', 'marte', 'jupiter'].forEach((g, k) => { const a = k * PI / 6; glyphRing.push(...glyph(g, 11.8 * sin(a), -11.8 * cos(a), 0.92, a, 0.2)); });
const seps = [star(11.8 * sin(PI / 12), -11.8 * cos(PI / 12), 0.42, 0.42, 2, PI / 12, {})];
const ticks = [line([[0, -8.3], [0, -9.9]], 0.16), ...[5, 10].map(d => line([[8.85 * sin(d * D), -8.85 * cos(d * D)], [9.9 * sin(d * D), -9.9 * cos(d * D)]], 0.11))];
const tips = [circ(0, -7.75, 0.4)];

// =============== CAMPO DE ESTRELLAS: rellena cada hueco del cuarto ===============
const sky = [], XMIN = -20.55, YMIN = -33.25, placed = [];
{ const bitC = KP(KL - 2.75, 1.85), inTri = q => { const s = (a, b) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); const d1 = s(TA, TR), d2 = s(TR, TL), d3 = s(TL, TA); return (d1 >= 0 && d2 >= 0 && d3 >= 0) || (d1 <= 0 && d2 <= 0 && d3 <= 0); };
  const clr = q => { let m = Math.min(q[0] - XMIN, q[1] - YMIN, -0.3 - q[0], -0.3 - q[1], hyp(q[0], q[1]) - R0 - 0.5);
    m = Math.min(m, inTri(q) ? -1 : Math.min(segDist(q, TA, TL), segDist(q, TA, TR), segDist(q, TL, TR)) - 2.75);
    m = Math.min(m, segDist(q, K0, KP(KL + 0.6, 0)) - 1.0, dist(q, K0) - 3.25, dist(q, bitC) - 2.45, dist(q, [-17.0, 0]) - 3.3);
    for (const o of placed) m = Math.min(m, dist(q, o.p) - o.r - 0.22); return m; };
  const cells = []; for (let x = XMIN + 0.4; x < -0.4; x += 0.4) for (let y = YMIN + 0.4; y < -0.4; y += 0.4) cells.push([x, y, 0]); for (const c of cells) c[2] = clr(c);
  for (let it = 0; it < 260; it++) { let best = null; for (const c of cells) if (!best || c[2] > best[2]) best = c; if (!best || best[2] < 0.32) break; const cl = Math.min(best[2], 2.3), q = [best[0], best[1]]; let rad;
    if (cl >= 1.6) { const c2 = Math.min(cl, 2.0), kind = it % 5; rad = c2 * 0.92;
      if (kind === 0) sky.push(ring(q[0], q[1], rad, 0.16), star(q[0], q[1], rad * 0.78, rad * 0.26, 8, 0, {}), circ(q[0], q[1], rad * 0.16, { fill: B }));
      else if (kind === 3) sky.push(poly(moonPts(q[0], q[1], rad * 0.95, it % 2 ? 1 : -1), {}), circ(q[0] + (it % 2 ? -1 : 1) * rad * 0.2, q[1], rad * 0.14));
      else if (kind === 2) sky.push(ring(q[0], q[1], rad * 0.62, 0.16), circ(q[0], q[1], rad * 0.2), line([[q[0] - rad, q[1] + rad * 0.3], [q[0] + rad, q[1] - rad * 0.3]], 0.14));
      else sky.push(star(q[0], q[1], rad, rad * 0.2, 8, (it % 2) * PI / 8, {}), circ(q[0], q[1], rad * 0.13, { fill: B })); }
    else if (cl >= 1.05) { rad = cl * 0.9; sky.push(star(q[0], q[1], rad, rad * 0.3, it % 3 ? 4 : 6, (it % 4) * 0.35, {})); }
    else if (cl >= 0.6) { rad = cl * 0.85; sky.push(star(q[0], q[1], rad, rad * 0.32, 4, (it % 2) * PI / 4, {})); }
    else { rad = cl * 0.6; sky.push(circ(q[0], q[1], rad)); }
    placed.push({ p: q, r: rad }); for (const c of cells) c[2] = Math.min(c[2], dist(c, q) - rad - 0.22); } }

const doc = mkdoc({ name: 'Negro violeta', hex: '#1d1733', cmyk: [82, 82, 38, 72] }, [
  layer('Fondo', 'none', null, [rect(3.2, { r: 2, fill: B, stroke: null })], { locked: true }),
  layer('Marcos', 'none', null, [rect(4.1, { r: 1.3, sw: 0.4 }), rect(4.7, { r: 0.9, sw: 0.13 }), rect(10.3, { sw: 0.32 }), rect(10.8, { sw: 0.12 })]),
  layer('Cenefa de glifos', 'quad', null, band), layer('Estrellas', 'quad', null, sky),
  layer('Llaves', 'quad', null, keyW.concat(keyB)), layer('Lunas', 'long', null, moons), layer('Ojo en triángulo', 'trans', null, eye),
  layer('Círculo, base', 'none', null, disc), layer('Círculo, glifos', 'none', { n: 2, mirror: false }, glyphRing), layer('Círculo, separadores', 'none', { n: 12, mirror: false }, seps),
  layer('Círculo, limbo', 'none', { n: 24, mirror: false }, ticks), layer('Círculo, puntas', 'none', { n: 8, mirror: false }, tips) ]);
save('arcano.json', doc);
